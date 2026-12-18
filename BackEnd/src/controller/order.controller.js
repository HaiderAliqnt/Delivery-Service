import {
    getMyOpenOrdersService, assignDelivererService, cancelOrderService, createOrderService,
    getDelivererInfoService, getOpenOrdersService, getOrderStatusService,
    updateOrderStatusService, getMyOpenDeliveriesService
} from "../services/orders.services.js";
import { createBatches } from "../services/batch.service.js";
import { parseOrderText } from '../services/orderParser.service.js';
import { getAllProductsWithAliases } from '../models/product.model.js';
import { HttpError, parseId, sendError } from "../utils/errors.js";

// customer_id always comes from the verified token, never the request body
export const createOrderController = async (req, res) => {
    try {
        const order = await createOrderService(req.user.id, req.body);

        // Batching is best-effort: an order must still be created if it fails
        try { await createBatches(); } catch (e) { console.error("Batching failed:", e.message); }

        res.status(201).json({ success: true, order });
    } catch (err) {
        sendError(res, err, 400);
    }
};

export const getOrderStatusController = async (req, res) => {
    try {
        const order_status = await getOrderStatusService(parseId(req.params.orderId, "Order ID"));
        res.status(200).json({ success: true, order_status });
    } catch (err) {
        sendError(res, err, 400);
    }
}

export const cancelOrderController = async (req, res) => {
    try {
        const order_cancelled = await cancelOrderService(parseId(req.params.orderId, "Order ID"), req.user.id);
        res.status(200).json({ success: true, order_cancelled });
    } catch (err) {
        sendError(res, err, 400);
    }
}

export const updateOrderStatusController = async (req, res) => {
    try {
        const order_updated = await updateOrderStatusService(
            parseId(req.params.orderId, "Order ID"), req.body?.status, req.user.id);
        res.status(200).json({ success: true, order_updated });
    } catch (err) {
        sendError(res, err, 400);
    }
}

// The deliverer is the authenticated user; a body deliverer_id is ignored.
export const assignDelivererController = async (req, res) => {
    try {
        const assigned_deliver = await assignDelivererService(parseId(req.params.orderId, "Order ID"), req.user.id);
        res.status(200).json({ success: true, assigned_deliver });
    } catch (err) {
        sendError(res, err, 400);
    }
}

export const getDelivererInfoController = async (req, res) => {
    try {
        const deliverer_info = await getDelivererInfoService(parseId(req.params.orderId, "Order ID"), req.user.id);
        res.status(200).json({ success: true, deliverer_info });
    } catch (err) {
        sendError(res, err, 400);
    }
};

// Users may only list their own orders
const ownOnly = (req) => {
    const id = parseId(req.params.user_id, "User ID");
    if (id !== req.user.id) throw new HttpError(403, "You can only view your own orders");
    return id;
};

export const getMyOpenOrdersController = async (req, res) => {
    try {
        res.status(200).json(await getMyOpenOrdersService(ownOnly(req)));
    } catch (err) {
        sendError(res, err);
    }
};

export const getMyOpenDeliveriesController = async (req, res) => {
    try {
        res.status(200).json(await getMyOpenDeliveriesService(ownOnly(req)));
    } catch (err) {
        sendError(res, err);
    }
}

export const getOrdersController = async (req, res) => {
    try {
        const { location } = req.query
        if (!location) {
            return res.status(400).json({ success: false, error: "location is required", message: "location is required" })
        }
        res.json(await getOpenOrdersService(location))
    } catch (err) {
        sendError(res, err);
    }
}

export const estimateOrder = async (req, res) => {
    try {
        const { text } = req.body || {};

        if (!text || text.trim() === '') {
            return res.status(400).json({ error: 'Order text is required' });
        }

        const products = await getAllProductsWithAliases();
        res.status(200).json(parseOrderText(text, products));
    } catch (err) {
        console.error('Error estimating order:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};
