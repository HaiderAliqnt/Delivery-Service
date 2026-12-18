import bcrypt from "bcrypt";
import { createUser, findUserByPhoneNum, findUserByUserId, getProfileStats } from "../models/user.model.js";
import { HttpError } from "../utils/errors.js";

export const signupService = async ({ name, password, phone_number } = {}) => {
    if (!name || !password || !phone_number) {
        throw new HttpError(400, "MISSING FIELDS");
    }
    if (String(password).length < 6) {
        throw new HttpError(400, "Password must be at least 6 characters");
    }

    const existing = await findUserByPhoneNum(phone_number);
    if (existing) throw new HttpError(409, "User already exists")

    const hashedpassword = await bcrypt.hash(password, 10);

    try {
        return await createUser(name, hashedpassword, phone_number, 'customer');
    } catch (err) {
        if (err.code === '23505') throw new HttpError(409, "User already exists"); // race on UNIQUE(phone)
        throw err;
    }
};

export const loginService = async ({ phone_number, password } = {}) => {
    if (!phone_number || !password) throw new HttpError(400, "MISSING FIELDS");

    const user = await findUserByPhoneNum(phone_number);
    if (!user) throw new HttpError(401, "Invalid credentials")

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new HttpError(401, "Invalid credentials");

    return user;
}

export const getProfileService = async (user_id) => {
    const user = await findUserByUserId(user_id);
    if (!user) throw new HttpError(404, "User not found");
    const stats = await getProfileStats(user_id);

    return {
        user_id: user.user_id,
        name: user.name,
        role: user.role,
        rating: user.rating_count > 0 ? Number(user.rating) : null,
        trustScore: user.trust_score,
        stats: {
            ordersPlaced: stats.orders_placed,
            ordersDelivered: stats.orders_delivered,
            earnings: stats.delivered_value,
        },
        recentActivity: stats.recent.map((r) => ({
            id: r.order_id,
            type: r.kind,
            label: `${String(r.pickup_location).toUpperCase()} - ${r.status}`,
        })),
    };
};
