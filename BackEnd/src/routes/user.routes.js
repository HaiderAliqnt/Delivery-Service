import express from "express";
import { loginController, signupController, profileController } from "../controller/user.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const userRouter = express.Router();

userRouter.post("/login", loginController);
userRouter.post("/signup", signupController);
userRouter.get("/me", authMiddleware, profileController);

export default userRouter;
