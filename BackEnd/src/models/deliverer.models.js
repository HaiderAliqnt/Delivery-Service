import { pool } from '../DB/index.js'

export const createDelivererAvailabilityTable = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS deliverer_availability (
            availability_id SERIAL PRIMARY KEY,
            deliverer_id INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
            status VARCHAR(10) NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'offline')),
            current_hostel VARCHAR(255),
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `)
}

export const setAvailability = async (deliverer_id, status, current_hostel) => {
    const result = await pool.query(`
        INSERT INTO deliverer_availability (deliverer_id, status, current_hostel, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        ON CONFLICT (deliverer_id) DO UPDATE
            SET status = EXCLUDED.status,
                current_hostel = COALESCE(EXCLUDED.current_hostel, deliverer_availability.current_hostel),
                updated_at = CURRENT_TIMESTAMP
        RETURNING *
    `, [deliverer_id, status, current_hostel ?? null])
    return result.rows[0]
}

export const getAvailability = async (deliverer_id) => {
    const result = await pool.query(
        `SELECT * FROM deliverer_availability WHERE deliverer_id = $1`, [deliverer_id])
    return result.rows[0]
}

// Online deliverers (optionally filtered by hostel/zone), best rated first.
export const listAvailableDeliverers = async (hostel) => {
    const result = await pool.query(`
        SELECT u.user_id, u.name, u.rating, u.trust_score, a.current_hostel, a.updated_at
        FROM deliverer_availability a
        JOIN users u ON u.user_id = a.deliverer_id
        WHERE a.status = 'online'
          AND ($1::text IS NULL OR a.current_hostel ILIKE $1)
        ORDER BY u.trust_score DESC, a.updated_at DESC
    `, [hostel ? `%${hostel}%` : null])
    return result.rows
}
