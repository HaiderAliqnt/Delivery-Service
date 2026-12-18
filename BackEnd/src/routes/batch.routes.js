import express from "express";
import {
    createBatchController, getAvailableBatchesController, getMyBatchesController,
    getBatchDetailsController, acceptBatchController, startBatchController,
    completeOrderInBatchController
} from "../controller/batch.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const Batchrouter = express.Router();

Batchrouter.use(authMiddleware);

Batchrouter.post("/create", createBatchController);
Batchrouter.get("/available", getAvailableBatchesController);
Batchrouter.get("/mine", getMyBatchesController);
Batchrouter.post("/orders/:orderId/complete", completeOrderInBatchController);
Batchrouter.get("/:batchId", getBatchDetailsController);
Batchrouter.post("/:batchId/accept", acceptBatchController);
Batchrouter.post("/:batchId/start", startBatchController);

export default Batchrouter;
