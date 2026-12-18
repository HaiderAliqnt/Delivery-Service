import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const generateToken = (user) => {
    return jwt.sign(
        { id: user.user_id, role: user.role },
        env.jwtSecret,
        { expiresIn: "1d" }
    );
};

export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);
