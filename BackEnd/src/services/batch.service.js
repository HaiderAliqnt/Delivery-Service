import { pool } from "../DB/index.js"
import deliveryGroups from "../config/deliveryGroups.js";
import { HttpError } from "../utils/errors.js";
import { emitEvent } from "../realtime/index.js";

// HELPERS

const norm = (s) => s?.trim().toUpperCase();

export const findGroupForBuilding = (building) => {
    const normalized = norm(building);

    for (const [groupName, groupData] of Object.entries(deliveryGroups)) {
        if (groupData.buildings.some((b) => norm(b) === normalized)) {
            return groupName;
        }
    }
    return null;
};

export const sortOrdersByRoute = (groupName, orders) => {
    const routeOrder = deliveryGroups[groupName].routeOrder.map(norm);
    const rank = (o) => {
        const i = routeOrder.indexOf(norm(o.delivery_hostel));
        return i === -1 ? Number.MAX_SAFE_INTEGER : i;
    };
    return [...orders].sort((a, b) => rank(a) - rank(b));
};

// createBatches can be triggered by every new order; serialise it in-process so
// two concurrent calls never put the same order into two batches.
let batchLock = Promise.resolve();
const exclusive = (fn) => {
    const run = batchLock.then(fn, fn);
    batchLock = run.catch(() => {});
    return run;
};

// CREATE BATCHES (zone batching: orders for hostels in the same group, >= 2)

export const createBatches = () => exclusive(async () => {
    const client = await pool.connect();
    const created = [];
    try {
        await client.query('BEGIN');

        const pending = await client.query(`
            SELECT * FROM orders
            WHERE batch_id IS NULL AND status = 'open'
            ORDER BY created_at ASC
        `);

        const grouped = {};
        for (const order of pending.rows) {
            const groupName = findGroupForBuilding(order.delivery_hostel);
            if (!groupName) continue;
            (grouped[groupName] ||= []).push(order);
        }

        for (const [groupName, orders] of Object.entries(grouped)) {
            if (orders.length < 2) continue;

            const sorted = sortOrdersByRoute(groupName, orders);
            const totalPrice = sorted.reduce((sum, o) => sum + Number(o.total_price), 0);

            const newBatch = await client.query(`
                INSERT INTO batch (groupName, status, total_price)
                VALUES ($1, 'pending', $2)
                RETURNING *
            `, [groupName, totalPrice]);
            const batchId = newBatch.rows[0].batch_id;

            for (let i = 0; i < sorted.length; i++) {
                await client.query(`
                    UPDATE orders
                    SET batch_id = $1, delivery_sequence = $2, is_batched = true, batch_status = 'pending'
                    WHERE order_id = $3
                `, [batchId, i + 1, sorted[i].order_id]);
            }
            created.push({ batch: newBatch.rows[0], orders: sorted });
        }

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        console.error("Create batches error:", err);
        throw err;
    } finally {
        client.release();
    }

    for (const { batch, orders } of created) {
        emitEvent("batch:updated", { batch_id: batch.batch_id, status: batch.status }, {
            feed: true,
            users: orders.map((o) => o.customer_id),
        });
    }
    return { success: true, message: "Batches created successfully", created: created.length };
});

// QUERIES

export const getAvailableBatches = async () => {
    const batches = await pool.query(`
        SELECT * FROM batch
        WHERE status = 'pending'
        ORDER BY created_at DESC
    `);
    return batches.rows;
};

export const getMyBatches = async (delivererId) => {
    const batches = await pool.query(`
        SELECT * FROM batch
        WHERE deliverer_id = $1 AND status IN ('assigned', 'in_progress')
        ORDER BY created_at DESC
    `, [delivererId]);
    return batches.rows;
};

export const getBatchDetails = async (batchId) => {
    const batch = await pool.query(`SELECT * FROM batch WHERE batch_id = $1`, [batchId]);
    if (!batch.rows[0]) throw new HttpError(404, "Batch not found");

    const orders = await pool.query(`
        SELECT * FROM orders
        WHERE batch_id = $1
        ORDER BY delivery_sequence ASC
    `, [batchId]);

    return { ...batch.rows[0], orders: orders.rows };
};

// Remove an order from its batch (cancellation). A pending batch left with
// fewer than 2 orders is dissolved so the survivor returns to the open feed.
// Pass an existing transaction client.
export const detachOrderFromBatch = async (client, order) => {
    if (!order.batch_id) return;

    await client.query(`
        UPDATE orders
        SET batch_id = NULL, delivery_sequence = NULL, is_batched = false, batch_status = NULL
        WHERE order_id = $1
    `, [order.order_id]);

    const left = await client.query(
        `SELECT order_id, total_price FROM orders WHERE batch_id = $1`, [order.batch_id]);

    if (left.rows.length < 2) {
        await client.query(`
            UPDATE orders
            SET batch_id = NULL, delivery_sequence = NULL, is_batched = false, batch_status = NULL
            WHERE batch_id = $1
        `, [order.batch_id]);
        await client.query(`DELETE FROM batch WHERE batch_id = $1 AND status = 'pending'`, [order.batch_id]);
    } else {
        const total = left.rows.reduce((s, o) => s + Number(o.total_price), 0);
        await client.query(`UPDATE batch SET total_price = $2 WHERE batch_id = $1`, [order.batch_id, total]);
    }
};

// ACCEPT BATCH - atomic: only one deliverer can move pending -> assigned
export const acceptBatch = async (batchId, delivererId) => {
    const client = await pool.connect();
    let batch, orders;
    try {
        await client.query('BEGIN');

        const own = await client.query(
            `SELECT 1 FROM orders WHERE batch_id = $1 AND customer_id = $2 LIMIT 1`, [batchId, delivererId]);
        if (own.rows.length) throw new HttpError(403, "You cannot accept a batch containing your own order");

        const updated = await client.query(`
            UPDATE batch
            SET deliverer_id = $1, status = 'assigned'
            WHERE batch_id = $2 AND status = 'pending'
            RETURNING *
        `, [delivererId, batchId]);

        if (!updated.rows[0]) {
            const exists = await client.query(`SELECT 1 FROM batch WHERE batch_id = $1`, [batchId]);
            throw exists.rows.length
                ? new HttpError(409, "Batch was already accepted by someone else")
                : new HttpError(404, "Batch not found");
        }
        batch = updated.rows[0];

        const claimed = await client.query(`
            UPDATE orders
            SET deliverer_id = $1, status = 'claimed', batch_status = 'assigned'
            WHERE batch_id = $2 AND status = 'open'
            RETURNING *
        `, [delivererId, batchId]);
        orders = claimed.rows;

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }

    const users = [delivererId, ...orders.map((o) => o.customer_id)];
    emitEvent("batch:updated", { batch_id: batch.batch_id, status: batch.status }, { feed: true, users });
    for (const o of orders) {
        emitEvent("order:claimed", { order_id: o.order_id, status: o.status }, { feed: true, users: [o.customer_id, delivererId] });
    }
    return batch;
};

// START BATCH - assigned deliverer only; every claimed order becomes picked_up
export const startBatch = async (batchId, delivererId) => {
    const client = await pool.connect();
    let batch, orders;
    try {
        await client.query('BEGIN');

        const updated = await client.query(`
            UPDATE batch
            SET status = 'in_progress', started_at = CURRENT_TIMESTAMP
            WHERE batch_id = $1 AND deliverer_id = $2 AND status = 'assigned'
            RETURNING *
        `, [batchId, delivererId]);

        if (!updated.rows[0]) {
            const b = await client.query(`SELECT deliverer_id, status FROM batch WHERE batch_id = $1`, [batchId]);
            if (!b.rows[0]) throw new HttpError(404, "Batch not found");
            if (b.rows[0].deliverer_id !== delivererId) throw new HttpError(403, "This is not your batch");
            throw new HttpError(409, `Batch cannot be started from status '${b.rows[0].status}'`);
        }
        batch = updated.rows[0];

        const picked = await client.query(`
            UPDATE orders
            SET status = 'picked_up', batch_status = 'in_progress'
            WHERE batch_id = $1 AND deliverer_id = $2 AND status = 'claimed'
            RETURNING *
        `, [batchId, delivererId]);
        orders = picked.rows;

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }

    emitEvent("batch:updated", { batch_id: batch.batch_id, status: batch.status }, {
        users: [delivererId, ...orders.map((o) => o.customer_id)],
    });
    for (const o of orders) {
        emitEvent("order:statusUpdated", { order_id: o.order_id, status: o.status }, { users: [o.customer_id, delivererId] });
    }
    return batch;
};

// Complete the batch once every order is delivered/cancelled. Idempotent.
export const finalizeBatchIfDone = async (batchId, runner = pool) => {
    if (!batchId) return null;
    const remaining = await runner.query(`
        SELECT 1 FROM orders
        WHERE batch_id = $1 AND status NOT IN ('delivered', 'cancelled')
        LIMIT 1
    `, [batchId]);

    if (remaining.rows.length === 0) {
        const done = await runner.query(`
            UPDATE batch SET status = 'completed'
            WHERE batch_id = $1 AND status = 'in_progress'
            RETURNING *
        `, [batchId]);
        await runner.query(`UPDATE orders SET batch_status = 'completed' WHERE batch_id = $1`, [batchId]);
        if (done.rows[0]) {
            emitEvent("batch:updated", { batch_id: batchId, status: 'completed' }, { users: [done.rows[0].deliverer_id] });
        }
        return done.rows[0] || null;
    }
    return null;
};

// COMPLETE ORDER (one stop) inside an in-progress batch
export const completeOrderInBatch = async (orderId, delivererId) => {
    const result = await pool.query(`
        UPDATE orders
        SET status = 'delivered'
        WHERE order_id = $1
          AND deliverer_id = $2
          AND status = 'picked_up'
          AND batch_id IN (SELECT batch_id FROM batch WHERE status = 'in_progress')
        RETURNING *
    `, [orderId, delivererId]);

    const order = result.rows[0];
    if (!order) {
        const o = await pool.query(`SELECT batch_id, deliverer_id, status FROM orders WHERE order_id = $1`, [orderId]);
        if (!o.rows[0]) throw new HttpError(404, "Order not found");
        if (!o.rows[0].batch_id) throw new HttpError(400, "Order is not part of a batch");
        if (o.rows[0].deliverer_id !== delivererId) throw new HttpError(403, "This is not your delivery");
        throw new HttpError(409, `Order cannot be completed from status '${o.rows[0].status}'`);
    }

    await finalizeBatchIfDone(order.batch_id);
    emitEvent("order:statusUpdated", { order_id: order.order_id, status: order.status }, {
        users: [order.customer_id, order.deliverer_id],
    });
    return order;
};
