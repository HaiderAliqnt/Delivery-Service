import { pool } from '../DB/index.js'

//FUNCTION FOR CREATING USER TABLE
export const createUserTable = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            user_id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            password VARCHAR(255) NOT NULL,
            phone_number VARCHAR(20) NOT NULL,
            role VARCHAR(50) NOT NULL CHECK (role IN ('customer', 'deliverer')),
            rating VARCHAR(50),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `)

    // Reputation columns (REQ-RAT-003) - idempotent for existing databases
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS rating_count INT NOT NULL DEFAULT 0`)
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS trust_score INT NOT NULL DEFAULT 100`)

    // REQ-AUTH-003: phone numbers are unique (idempotent; skipped with a warning
    // if legacy duplicate rows already exist)
    try {
        await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS users_phone_number_key ON users(phone_number)`)
    } catch (err) {
        console.warn("Could not add UNIQUE(phone_number) - clean duplicate phone numbers first:", err.message)
    }
}

//FUNCTION FOR CREATING A NEW USER
export const createUser = async (name, password, phone_number, role, rating = 'Basic Deliverer') => {
    const result = await pool.query(`
        INSERT INTO users (name, password, phone_number, role, rating)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `, [name, password, phone_number, role, rating]);
    return result.rows[0];
};

//FUNCTION TO FIND USER BY ID
export const findUserByUserId = async (user_id) => {
    const result = await pool.query(`SELECT * FROM users WHERE user_id = $1`, [user_id]);
    return result.rows[0];
}

//FUNCTION TO FIND USER BY PHONE NUM
export const findUserByPhoneNum = async (phone_number) => {
    const result = await pool.query(`SELECT * FROM users WHERE phone_number = $1`, [phone_number]);
    return result.rows[0];
}

//FUNTION TO FIND USER BY ROLE
export const findUsersByRole = async (role) => {
    const result = await pool.query(`SELECT * FROM users WHERE role = $1`, [role]);
    return result.rows;
}

//FUNCTION TO FIND USER BY RATING
export const findUsersByRating = async (rating) => {
    const result = await pool.query(`SELECT * FROM users WHERE rating = $1`, [rating]);
    return result.rows;
}

//FUNCTION TO UPDATE USER ROLE BY PHONE NUMBER
export const updateUserRole = async (new_role, phone_number) => {
    const result = await pool.query(`
        UPDATE users
        SET role = $1
        WHERE phone_number = $2
        RETURNING *
    `, [new_role, phone_number]);
    return result.rows[0];
}

//PROFILE STATS (orders placed / delivered / earnings / recent activity)
export const getProfileStats = async (user_id) => {
    const stats = await pool.query(`
        SELECT
            (SELECT COUNT(*) FROM orders WHERE customer_id = $1)::int AS orders_placed,
            (SELECT COUNT(*) FROM orders WHERE deliverer_id = $1 AND status = 'delivered')::int AS orders_delivered,
            (SELECT COALESCE(SUM(total_price), 0) FROM orders WHERE deliverer_id = $1 AND status = 'delivered')::float AS delivered_value
    `, [user_id]);

    const recent = await pool.query(`
        SELECT order_id, pickup_location, status, created_at,
               CASE WHEN customer_id = $1 THEN 'order' ELSE 'delivery' END AS kind
        FROM orders
        WHERE customer_id = $1 OR deliverer_id = $1
        ORDER BY created_at DESC
        LIMIT 5
    `, [user_id]);

    return { ...stats.rows[0], recent: recent.rows };
}
