import { pool } from "../DB/index.js";
import {
    getMyOpenOrders, assignDeliverer, createOrder, getOpenOrders, getOrderById,
    getOrderStatus, getDelivererInfo, getMyOpenDeliveries, transitionOrderStatus,
    getOrderItems
} from "../models/order.models.js"
import { detachOrderFromBatch, finalizeBatchIfDone } from "./batch.service.js";
import { HttpError } from "../utils/errors.js";
import { emitEvent } from "../realtime/index.js";

// Allowed deliverer-driven transitions (BR-02): open -> claimed -> picked_up -> delivered
export const STATUS_TRANSITIONS = {
    claimed: 'picked_up',
    picked_up: 'delivered',
};

export const createOrderService = async (customer_id, order_data) => {
    const {
        pickup_location,
        delivery_room,
        delivery_hostel,
        special_instructions,
        total_price,
        items
    } = order_data || {};

    if (!customer_id) throw new HttpError(401, "Customer ID is invalid")
    if (!pickup_location) throw new HttpError(400, "Pickup location is required")
    if (!delivery_hostel) throw new HttpError(400, "Delivery details are required");

    const price = Number(total_price);
    if (!Number.isFinite(price) || price <= 0) throw new HttpError(400, "Invalid total price");

    // Optional itemised receipt (from the order parser)
    const cleanItems = Array.isArray(items)
        ? items
            .map((i) => ({
                name: String(i?.name ?? '').slice(0, 255),
                quantity: Math.floor(Number(i?.quantity ?? i?.qty ?? 1)),
                unit_price: Number(i?.unit_price ?? i?.price ?? 0),
            }))
            .filter((i) => i.name && i.quantity > 0 && Number.isFinite(i.unit_price) && i.unit_price >= 0)
        : [];

    const order = await createOrder(
        customer_id,
        null,               // no deliverer assigned yet
        pickup_location,
        delivery_hostel,
        delivery_room,
        special_instructions,
        price,
        "open",
        cleanItems
    );

    emitEvent("order:created", { order_id: order.order_id, status: order.status, pickup_location }, {
        feed: true, users: [customer_id],
    });
    return order;
}

export const getOrderStatusService = async (order_id) => {
    const order = await getOrderStatus(order_id);
    if (!order) throw new HttpError(404, "Order not found");
    order.items = await getOrderItems(order_id);
    return order;
}

// Deliverer advances their own order along the allowed transitions.
export const updateOrderStatusService = async (order_id, status, user_id) => {
    if (!status) throw new HttpError(400, "Status missing");

    const order = await getOrderById(order_id);
    if (!order) throw new HttpError(404, "Order not found");
    if (order.deliverer_id !== user_id) throw new HttpError(403, "Only the assigned deliverer can update this order");

    if (STATUS_TRANSITIONS[order.status] !== status) {
        throw new HttpError(409, `Invalid status change: ${order.status} -> ${status}`);
    }

    const updated = await transitionOrderStatus(order_id, user_id, order.status, status);
    if (!updated) throw new HttpError(409, "Order status changed concurrently, please refresh");

    if (status === 'delivered' && updated.batch_id) {
        await finalizeBatchIfDone(updated.batch_id);
    }

    emitEvent("order:statusUpdated", { order_id: updated.order_id, status: updated.status }, {
        users: [updated.customer_id, updated.deliverer_id],
    });
    return updated;
}

// Deliverer claims an open order. Exactly one concurrent caller wins (409 otherwise).
export const assignDelivererService = async (order_id, deliverer_id) => {
    if (!deliverer_id) throw new HttpError(401, "Deliverer ID missing");

    const claimed = await assignDeliverer(order_id, deliverer_id);
    if (claimed) {
        emitEvent("order:claimed", { order_id: claimed.order_id, status: claimed.status }, {
            feed: true, users: [claimed.customer_id, deliverer_id],
        });
        return claimed;
    }

    // Work out why, for a meaningful response
    const order = await getOrderById(order_id);
    if (!order) throw new HttpError(404, "Order not found");
    if (order.customer_id === deliverer_id) throw new HttpError(403, "You cannot claim your own order");
    if (order.batch_id && order.status === 'open') throw new HttpError(409, "This order is part of a batch - accept the batch instead");
    throw new HttpError(409, "Order is no longer available");
}

export const getOrderByIdService = async (order_id) => {
    const result = await getOrderById(order_id);
    if (!result) throw new HttpError(404, "Order not found");
    return result;
}

// Customer cancels their own order; only possible while it is still 'open'.
export const cancelOrderService = async (order_id, user_id) => {
    const order = await getOrderById(order_id);
    if (!order) throw new HttpError(404, "Order not found");
    if (order.customer_id !== user_id) throw new HttpError(403, "You can only cancel your own orders");

    const client = await pool.connect();
    let cancelled;
    try {
        await client.query('BEGIN');
        const result = await client.query(`
            UPDATE orders SET status = 'cancelled'
            WHERE order_id = $1 AND customer_id = $2 AND status = 'open'
            RETURNING *
        `, [order_id, user_id]);
        cancelled = result.rows[0];
        if (cancelled) await detachOrderFromBatch(client, cancelled);
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }

    if (!cancelled) {
        throw new HttpError(409, `Order can no longer be cancelled (status: ${order.status})`);
    }

    emitEvent("order:statusUpdated", { order_id: cancelled.order_id, status: 'cancelled' }, {
        feed: true, users: [user_id],
    });
    return cancelled;
}

// Contact hand-off (REQ-MSG): only the two parties of the order can see it.
export const getDelivererInfoService = async (order_id, user_id) => {
    const result = await getDelivererInfo(order_id);
    if (!result) throw new HttpError(404, "Order not found");
    if (result.customer_id !== user_id && result.deliverer_id !== user_id) {
        throw new HttpError(403, "Not allowed to view this order's contact details");
    }
    const { customer_id, deliverer_id, ...safe } = result;
    return safe;
};

export const getMyOpenOrdersService = async (user_id) => {
    const orders = await getMyOpenOrders(user_id);
    return { success: true, orders: orders.rows };
};

export const getMyOpenDeliveriesService = async (user_id) => {
    const orders = await getMyOpenDeliveries(user_id);
    return { success: true, orders: orders.rows };
}

//FOR THE DELIVERER
export const getOpenOrdersService = async (location) => {
    if (!location) throw new HttpError(400, "Location is required")
    return await getOpenOrders(location);
}
