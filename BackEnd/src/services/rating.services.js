import { pool } from '../DB/index.js';
import { HttpError } from '../utils/errors.js';

export const addRatingService = async (reviewer_id, { order_id, score, feedback }) => {
    const orderId = Number(order_id);
    const scoreNum = Number(score);

    if (!Number.isInteger(orderId) || orderId <= 0 || !reviewer_id || score === undefined || score === null || score === '') {
        throw new HttpError(400, "Missing required fields");
    }
    if (!Number.isInteger(scoreNum) || scoreNum < 1 || scoreNum > 5) {
        throw new HttpError(400, "Score must be a whole number between 1 and 5");
    }
    if (feedback && String(feedback).length > 100) {
        throw new HttpError(400, "Feedback must be 100 characters or fewer");
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const orderRes = await client.query(
            `SELECT order_id, customer_id, deliverer_id, status FROM orders WHERE order_id = $1`, [orderId]);
        const order = orderRes.rows[0];
        if (!order) throw new HttpError(404, "Order not found");
        if (order.status !== 'delivered') throw new HttpError(409, "Only delivered orders can be rated");

        // Reviewee is always the other party of the order
        let reviewee_id;
        if (order.customer_id === reviewer_id) reviewee_id = order.deliverer_id;
        else if (order.deliverer_id === reviewer_id) reviewee_id = order.customer_id;
        else throw new HttpError(403, "You were not part of this order");
        if (!reviewee_id) throw new HttpError(409, "Order has no counterpart to rate");

        let rating;
        try {
            const ins = await client.query(`
                INSERT INTO rating (order_id, reviewer_id, reviewee_id, score, feedback)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *
            `, [orderId, reviewer_id, reviewee_id, scoreNum, feedback || null]);
            rating = ins.rows[0];
        } catch (err) {
            if (err.code === '23505') throw new HttpError(409, "You have already rated this order");
            throw err;
        }

        // Recompute reviewee's average rating & trust score
        const agg = await client.query(
            `SELECT AVG(score)::float AS avg, COUNT(*)::int AS cnt FROM rating WHERE reviewee_id = $1`, [reviewee_id]);
        const avg = Math.round(agg.rows[0].avg * 100) / 100;
        const trust = Math.round((avg / 5) * 100);
        await client.query(
            `UPDATE users SET rating = $2, rating_count = $3, trust_score = $4 WHERE user_id = $1`,
            [reviewee_id, avg.toFixed(2), agg.rows[0].cnt, trust]);

        await client.query('COMMIT');
        return rating;
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
};
