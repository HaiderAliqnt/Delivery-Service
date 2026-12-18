import express from "express";
import { addRatingController } from '../controller/rating.controller.js';
import { authMiddleware } from "../middleware/auth.middleware.js";

const rateRouter = express.Router();

rateRouter.post("/add", authMiddleware, addRatingController)

export default rateRouter;
