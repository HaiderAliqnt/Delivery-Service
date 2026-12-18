import {
    getOpenOrdersService, assignDelivererService, updateOrderStatusService
} from "../services/orders.services.js";
import {
    setAvailabilityService, getMyAvailabilityService, listAvailableDeliverersService
} from "../services/deliverer.service.js";
import { parseId, sendError } from "../utils/errors.js";

export const getFeedController = async (req, res) => {
    try {
        res.json(await getOpenOrdersService(req.query.location));
    } catch (err) {
        sendError(res, err, 400);
    }
};

// 409 Conflict is returned when someone else claimed the order first
export const claimOrderController = async (req, res) => {
    try {
        const order = await assignDelivererService(parseId(req.params.orderId, "Order ID"), req.user.id);
        res.json({
            success: true,
            order_id: order.order_id,
            status: order.status,
            message: 'Order claimed successfully'
        });
    } catch (err) {
        sendError(res, err, 400);
    }
};

export const updateOrderStatusController = async (req, res) => {
    try {
        const order = await updateOrderStatusService(
            parseId(req.params.orderId, "Order ID"), req.body?.status, req.user.id);
        res.json({
            success: true,
            order_id: order.order_id,
            status: order.status,
            message: 'Status updated successfully'
        });
    } catch (err) {
        sendError(res, err, 400);
    }
};

export const setAvailabilityController = async (req, res) => {
    try {
        const availability = await setAvailabilityService(req.user.id, req.body || {});
        res.json({ success: true, availability });
    } catch (err) {
        sendError(res, err, 400);
    }
};

export const getMyAvailabilityController = async (req, res) => {
    try {
        res.json({ success: true, availability: await getMyAvailabilityService(req.user.id) });
    } catch (err) {
        sendError(res, err);
    }
};

export const listAvailableDeliverersController = async (req, res) => {
    try {
        res.json({ success: true, deliverers: await listAvailableDeliverersService(req.query.hostel) });
    } catch (err) {
        sendError(res, err);
    }
};
