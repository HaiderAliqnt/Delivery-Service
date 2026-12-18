import express from "express";
import {
    estimateOrder, assignDelivererController, cancelOrderController, createOrderController,
    getDelivererInfoController, getOrdersController, getOrderStatusController,
    updateOrderStatusController, getMyOpenOrdersController, getMyOpenDeliveriesController
} from "../controller/order.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const orderRouter = express.Router();

// every order route requires a valid JWT
orderRouter.use(authMiddleware);

orderRouter.get("/browse", getOrdersController)
orderRouter.post("/create", createOrderController)
orderRouter.post('/estimate', estimateOrder);
orderRouter.post("/cancel/:orderId", cancelOrderController)
orderRouter.get('/open/deliveries/:user_id', getMyOpenDeliveriesController)
orderRouter.get('/open/:user_id', getMyOpenOrdersController)
orderRouter.put("/:orderId/status", updateOrderStatusController)
orderRouter.post("/:orderId/assign-deliverer", assignDelivererController)
orderRouter.get("/:orderId/deliverer", getDelivererInfoController);
orderRouter.get("/:orderId", getOrderStatusController)

export default orderRouter
