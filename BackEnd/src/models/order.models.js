import { pool } from '../DB/index.js'

// NOTE: the `batch` table must exist before this runs (orders.batch_id references it).
export const createOrdersTable = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
            order_id SERIAL PRIMARY KEY,
            customer_id INT REFERENCES users(user_id) ON DELETE CASCADE,
            deliverer_id INT REFERENCES users(user_id) ON DELETE SET NULL,
            pickup_location VARCHAR(255) NOT NULL ,
            delivery_hostel VARCHAR(255) NOT NULL,
            delivery_room VARCHAR(255),
            special_instructions TEXT,
            total_price NUMERIC(10,2) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','claimed','picked_up','delivered','cancelled')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            batch_id INT REFERENCES batch(batch_id) ON DELETE SET NULL,
            delivery_sequence INT,
            batch_status VARCHAR(20),
            is_batched BOOLEAN DEFAULT FALSE
        );
    `)

    // Idempotent migration for databases created before batching existed
    await pool.query(`
        ALTER TABLE orders
            ADD COLUMN IF NOT EXISTS batch_id INT REFERENCES batch(batch_id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS delivery_sequence INT,
            ADD COLUMN IF NOT EXISTS batch_status VARCHAR(20),
            ADD COLUMN IF NOT EXISTS is_batched BOOLEAN DEFAULT FALSE
    `)

    // itemised instructions can exceed 255 chars
    await pool.query(`ALTER TABLE orders ALTER COLUMN special_instructions TYPE TEXT`)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS order_items (
            item_id SERIAL PRIMARY KEY,
            order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
            unit_price NUMERIC(10,2) NOT NULL DEFAULT 0
        );
    `)
}

//FUNCTION TO CREATE ORDER (+ optional itemised receipt, in one transaction)
export const createOrder = async (customer_id, deliverer_id, pickup_location, delivery_hostel, delivery_room, special_instructions, total_price, status, items = []) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await client.query(`
            INSERT INTO orders(customer_id , deliverer_id , pickup_location ,delivery_hostel,delivery_room ,special_instructions,total_price,status)
            VALUES($1 , $2 , $3 , $4 , $5 ,$6 ,$7, $8)
            RETURNING *
        `, [customer_id, deliverer_id, pickup_location, delivery_hostel, delivery_room, special_instructions, total_price, status]);
        const order = result.rows[0];

        for (const it of items) {
            await client.query(`
                INSERT INTO order_items(order_id, name, quantity, unit_price)
                VALUES ($1, $2, $3, $4)
            `, [order.order_id, it.name, it.quantity, it.unit_price]);
        }
        await client.query('COMMIT');
        return order;
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
}

export const getOrderItems = async (order_id) => {
    const result = await pool.query(
        `SELECT item_id, name, quantity, unit_price FROM order_items WHERE order_id = $1 ORDER BY item_id`,
        [order_id]);
    return result.rows;
}

export const displayAllOrders = async () => {
    const result = await pool.query(`SELECT * FROM orders`)
    return result.rows;
};

// Feed for deliverers: open, un-batched orders for a pickup location.
// Batched orders are only claimable through their batch (no double claims).
export const getOpenOrders = async (location) => {
    const result = await pool.query(`
        SELECT o.*, u.name as customer_name
        FROM orders o
        LEFT JOIN users u ON o.customer_id = u.user_id
        WHERE o.status = 'open'
          AND o.batch_id IS NULL
          AND o.pickup_location ILIKE $1
        ORDER BY o.created_at DESC
    `, [`%${location}%`]);

    return result.rows;
};

// Atomic guarded transition: only the assigned deliverer, only from `from`.
export const transitionOrderStatus = async (order_id, deliverer_id, from, to) => {
    const result = await pool.query(`
        UPDATE orders
        SET status = $4
        WHERE order_id = $1
          AND deliverer_id = $2
          AND status = $3
        RETURNING *
    `, [order_id, deliverer_id, from, to]);

    return result.rows[0];
}

// Customer cancellation: only while still 'open' (BR-02) and only the owner.
export const cancelOpenOrder = async (order_id, customer_id) => {
    const result = await pool.query(`
        UPDATE orders
        SET status = 'cancelled'
        WHERE order_id = $1
          AND customer_id = $2
          AND status = 'open'
        RETURNING *
    `, [order_id, customer_id]);

    return result.rows[0];
}

export const getOrderStatus = async (order_id) => {
    const result = await pool.query(`
        SELECT o.*, d.name AS deliverer_name, c.name AS customer_name
        FROM orders o
        LEFT JOIN users d ON o.deliverer_id = d.user_id
        LEFT JOIN users c ON o.customer_id = c.user_id
        WHERE o.order_id = $1
    `, [order_id]);

    return result.rows[0];
}

export const getOrderById = async (order_id) => {
    const result = await pool.query(`SELECT o.* FROM orders o WHERE o.order_id = $1`, [order_id])
    return result.rows[0]
}

// Atomic claim: exactly one concurrent caller can flip open -> claimed.
export const assignDeliverer = async (order_id, deliverer_id) => {
    const result = await pool.query(`
        UPDATE orders
        SET deliverer_id = $2,
            status ='claimed'
        WHERE order_id = $1
            AND status = 'open'
            AND batch_id IS NULL
            AND customer_id <> $2
        RETURNING *
    `, [order_id, deliverer_id]);

    return result.rows[0];
}

export const getDelivererInfo = async (order_id) => {
    const result = await pool.query(`
        SELECT
            o.order_id,
            o.status,
            o.customer_id,
            o.deliverer_id,
            u.name AS deliverer_name,
            u.rating AS deliverer_rating,
            u.phone_number AS deliverer_phone
        FROM orders o
        LEFT JOIN users u
            ON o.deliverer_id = u.user_id
        WHERE o.order_id = $1
    `, [order_id]);

    return result.rows[0];
};

export const getMyOpenOrders = async (user_id) => {
    return await pool.query(`
        SELECT o.*
        FROM orders o
        WHERE customer_id = $1
        AND status NOT IN ('delivered', 'cancelled')
        ORDER BY created_at DESC
    `, [user_id])
}

export const getMyOpenDeliveries = async (user_id) => {
    return await pool.query(`
        SELECT o.*
        FROM orders o
        WHERE deliverer_id = $1
        AND status NOT IN ('delivered', 'cancelled')
        ORDER BY created_at DESC
    `, [user_id])
}
