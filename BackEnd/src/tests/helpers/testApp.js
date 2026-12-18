import { jest } from '@jest/globals';
import { newDb } from 'pg-mem';

// Boots the real app + models against an in-memory Postgres (pg-mem).
// Must be awaited from a test file BEFORE anything imports ../DB/index.js.
export const bootTestApp = async () => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.SESSION_SECRET = 'test-session-secret';

    const db = newDb();
    const { Pool } = db.adapters.createPg();
    const pool = new Pool();

    jest.unstable_mockModule('../../DB/index.js', () => ({
        pool,
        checkConnection: async () => {},
    }));

    const users = await import('../../models/user.model.js');
    const batchM = await import('../../models/batch.models.js');
    const orders = await import('../../models/order.models.js');
    const rating = await import('../../models/rating.model.js');
    const deliverer = await import('../../models/deliverer.models.js');
    const { createApp } = await import('../../app.js');

    await users.createUserTable();
    await batchM.createBatchTable();
    await orders.createOrdersTable();
    await rating.createRatingTable();
    await deliverer.createDelivererAvailabilityTable();

    const app = createApp({ withSession: false });
    const server = await new Promise((resolve) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const base = `http://127.0.0.1:${server.address().port}`;

    const call = async (method, path, { token, body } = {}) => {
        const res = await fetch(base + path, {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
        });
        let json = null;
        try { json = await res.json(); } catch { /* empty body */ }
        return { status: res.status, body: json };
    };

    let n = 0;
    // Creates a user through the real signup endpoint and returns { token, id }
    const signup = async (name = `user${++n}`) => {
        const phone = `0300${String(1000000 + ++n)}`;
        const r = await call('POST', '/user/signup', { body: { name, password: 'secret123', phone_number: phone } });
        const payload = JSON.parse(Buffer.from(r.body.token.split('.')[1], 'base64url').toString());
        return { token: r.body.token, id: payload.id, phone };
    };

    const newOrder = (token, hostel = 'H1', extra = {}) =>
        call('POST', '/order/create', {
            token,
            body: {
                pickup_location: 'GEN. STORE', delivery_hostel: hostel, delivery_room: '12',
                special_instructions: '2 coke', total_price: 160, ...extra,
            },
        });

    return {
        pool, call, signup, newOrder,
        close: () => new Promise((r) => server.close(r)),
    };
};
