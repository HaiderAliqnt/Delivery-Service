import { addRatingService } from '../services/rating.services.js';
import { sendError } from '../utils/errors.js';

export const addRatingController = async (req, res) => {
    try {
        const rating = await addRatingService(req.user.id, req.body || {});
        res.status(201).json({ success: true, message: "Rating added successfully", rating });
    } catch (err) {
        sendError(res, err, 400);
    }
};
