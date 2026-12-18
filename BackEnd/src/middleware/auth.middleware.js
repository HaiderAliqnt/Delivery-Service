import { verifyToken } from "../utils/token.js";

export const authMiddleware = (req, res, next) => {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ success: false, message: "No token" });
    }

    try {
        req.user = verifyToken(token);
        next();
    } catch {
        return res.status(401).json({ success: false, message: "Invalid token" });
    }
};

// Optional coarse role gate (JWT carries the account role).
export const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: "Forbidden" });
    }
    next();
};
