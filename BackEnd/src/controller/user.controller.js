import { signupService, loginService, getProfileService } from "../services/user.services.js";
import { generateToken } from "../utils/token.js";
import { sendError } from "../utils/errors.js";

export const signupController = async (req, res) => {
    try {
        const user = await signupService(req.body);
        res.status(201).json({ success: true, token: generateToken(user), role: user.role });
    } catch (err) {
        sendError(res, err, 400);
    }
};

export const loginController = async (req, res) => {
    try {
        const user = await loginService(req.body);
        res.json({ success: true, token: generateToken(user), role: user.role });
    } catch (err) {
        sendError(res, err, 401);
    }
};

export const profileController = async (req, res) => {
    try {
        res.json({ success: true, profile: await getProfileService(req.user.id) });
    } catch (err) {
        sendError(res, err);
    }
};
