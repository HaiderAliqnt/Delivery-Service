import { pool } from '../DB/index.js';

export const createRatingTable = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS rating(
            rating_id SERIAL PRIMARY KEY,
            order_id INT REFERENCES orders(order_id) NOT NULL,
            reviewer_id INT REFERENCES users(user_id) NOT NULL,
            reviewee_id INT REFERENCES users(user_id) NOT NULL,
            score INT CHECK (score BETWEEN 1 AND 5),
            feedback VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `)
    await pool.query(`ALTER TABLE rating ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`)

    // REQ-RAT-002: one rating per reviewer per order
    await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS rating_order_reviewer_key ON rating(order_id, reviewer_id)`)
}
