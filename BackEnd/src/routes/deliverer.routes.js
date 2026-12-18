import express from "express";
import {
    getFeedController, claimOrderController, updateOrderStatusController,
    setAvailabilityController, getMyAvailabilityController, listAvailableDeliverersController
} from "../controller/deliverer.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const delivererRouter = express.Router();

delivererRouter.use(authMiddleware);

delivererRouter.get("/feed", getFeedController);
delivererRouter.post("/claim/:orderId", claimOrderController);
delivererRouter.put("/order/:orderId/status", updateOrderStatusController);

// availability toggle + "who is online" list (NPC list)
delivererRouter.get("/availability", getMyAvailabilityController);
delivererRouter.put("/availability", setAvailabilityController);
delivererRouter.get("/available", listAvailableDeliverersController);

export default delivererRouter;
