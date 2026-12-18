import {
    createBatches, getAvailableBatches, getMyBatches, getBatchDetails,
    acceptBatch, startBatch, completeOrderInBatch
} from "../services/batch.service.js"
import { parseId, sendError } from "../utils/errors.js";

export const createBatchController = async (req, res) => {
    try {
        res.status(201).json(await createBatches());
    } catch (err) {
        sendError(res, err);
    }
};

export const getAvailableBatchesController = async (req, res) => {
    try {
        res.status(200).json({ success: true, batches: await getAvailableBatches() });
    } catch (err) {
        sendError(res, err);
    }
};

export const getMyBatchesController = async (req, res) => {
    try {
        res.status(200).json({ success: true, batches: await getMyBatches(req.user.id) });
    } catch (err) {
        sendError(res, err);
    }
};

export const getBatchDetailsController = async (req, res) => {
    try {
        const batch = await getBatchDetails(parseId(req.params.batchId, "Batch ID"));
        res.status(200).json({ success: true, batch });
    } catch (err) {
        sendError(res, err);
    }
};

// deliverer is the authenticated user (body delivererId is ignored)
export const acceptBatchController = async (req, res) => {
    try {
        const batch = await acceptBatch(parseId(req.params.batchId, "Batch ID"), req.user.id);
        res.status(200).json({ success: true, batch });
    } catch (err) {
        sendError(res, err);
    }
};

export const startBatchController = async (req, res) => {
    try {
        const batch = await startBatch(parseId(req.params.batchId, "Batch ID"), req.user.id);
        res.status(200).json({ success: true, batch });
    } catch (err) {
        sendError(res, err);
    }
};

export const completeOrderInBatchController = async (req, res) => {
    try {
        const order = await completeOrderInBatch(parseId(req.params.orderId, "Order ID"), req.user.id);
        res.status(200).json({ success: true, order });
    } catch (err) {
        sendError(res, err);
    }
};
