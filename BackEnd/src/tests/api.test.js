import { jest } from '@jest/globals';
import { bootTestApp } from './helpers/testApp.js';

jest.setTimeout(30000);

let t;
beforeAll(async () => { t = await bootTestApp(); });
afterAll(async () => { await t.close(); });

describe('auth (REQ-AUTH, REQ-SEC)', () => {
    test('signup + login return a JWT and role', async () => {
        const s = await t.call('POST', '/user/signup', { body: { name: 'Ali', password: 'secret123', phone_number: '03001234567' } });
        expect(s.status).toBe(201);
        expect(s.body.token).toBeTruthy();
        expect(s.body.role).toBe('customer');

        const l = await t.call('POST', '/user/login', { body: { phone_number: '03001234567', password: 'secret123' } });
        expect(l.status).toBe(200);
        expect(l.body.token).toBeTruthy();
    });

    test('duplicate phone number is rejected', async () => {
        const body = { name: 'Dup', password: 'secret123', phone_number: '03009999999' };
        expect((await t.call('POST', '/user/signup', { body })).status).toBe(201);
        expect((await t.call('POST', '/user/signup', { body })).status).toBe(409);
    });

    test('wrong password and unknown user both give 401', async () => {
        const r1 = await t.call('POST', '/user/login', { body: { phone_number: '03001234567', password: 'nope' } });
        const r2 = await t.call('POST', '/user/login', { body: { phone_number: '00000000000', password: 'nope' } });
        expect(r1.status).toBe(401);
        expect(r2.status).toBe(401);
    });

    test('protected routes need a valid token', async () => {
        expect((await t.call('GET', '/order/browse?location=x')).status).toBe(401);
        expect((await t.call('GET', '/order/browse?location=x', { token: 'garbage' })).status).toBe(401);
        expect((await t.call('POST', '/rate/add', { body: {} })).status).toBe(401);
        expect((await t.call('GET', '/batches/available')).status).toBe(401);
    });
});

describe('order lifecycle (REQ-ORD, REQ-CLM, BR-02)', () => {
    test('open -> claimed -> picked_up -> delivered, with guards', async () => {
        const cust = await t.signup();
        const del = await t.signup();
        const other = await t.signup();

        const created = await t.newOrder(cust.token, 'H7');
        expect(created.status).toBe(201);
        const id = created.body.order.order_id;
        expect(created.body.order.customer_id).toBe(cust.id);

        // customer cannot claim their own order
        expect((await t.call('POST', `/order/${id}/assign-deliverer`, { token: cust.token })).status).toBe(403);

        // cannot skip claim
        expect((await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'picked_up' } })).status).toBe(403);

        const claim = await t.call('POST', `/order/${id}/assign-deliverer`, { token: del.token });
        expect(claim.status).toBe(200);
        expect(claim.body.assigned_deliver.status).toBe('claimed');

        // someone else cannot move it, and invalid jumps are refused
        expect((await t.call('PUT', `/order/${id}/status`, { token: other.token, body: { status: 'picked_up' } })).status).toBe(403);
        expect((await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'delivered' } })).status).toBe(409);

        // cancel after claim is refused
        expect((await t.call('POST', `/order/cancel/${id}`, { token: cust.token })).status).toBe(409);

        expect((await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'picked_up' } })).status).toBe(200);
        expect((await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'delivered' } })).status).toBe(200);
        expect((await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'picked_up' } })).status).toBe(409);

        // contact hand-off only for the two parties
        expect((await t.call('GET', `/order/${id}/deliverer`, { token: cust.token })).status).toBe(200);
        expect((await t.call('GET', `/order/${id}/deliverer`, { token: other.token })).status).toBe(403);
    });

    test('only the owner can cancel, only while open', async () => {
        const cust = await t.signup();
        const other = await t.signup();
        const id = (await t.newOrder(cust.token, 'H7')).body.order.order_id;

        expect((await t.call('POST', `/order/cancel/${id}`, { token: other.token })).status).toBe(403);
        const ok = await t.call('POST', `/order/cancel/${id}`, { token: cust.token });
        expect(ok.status).toBe(200);
        expect(ok.body.order_cancelled.status).toBe('cancelled');
        expect((await t.call('POST', `/order/cancel/${id}`, { token: cust.token })).status).toBe(409);
    });

    test('invalid orders and ids are rejected', async () => {
        const cust = await t.signup();
        expect((await t.newOrder(cust.token, 'H7', { total_price: -5 })).status).toBe(400);
        expect((await t.call('POST', '/order/create', { token: cust.token, body: {} })).status).toBe(400);
        expect((await t.call('GET', '/order/abc', { token: cust.token })).status).toBe(400);
        expect((await t.call('GET', '/order/99999', { token: cust.token })).status).toBe(404);
    });

    test('users can only list their own open orders', async () => {
        const a = await t.signup();
        const b = await t.signup();
        expect((await t.call('GET', `/order/open/${a.id}`, { token: a.token })).status).toBe(200);
        expect((await t.call('GET', `/order/open/${a.id}`, { token: b.token })).status).toBe(403);
    });

    test('itemised receipt is persisted (order_items)', async () => {
        const cust = await t.signup();
        const r = await t.newOrder(cust.token, 'H7', {
            items: [{ name: 'Coke 250ml', quantity: 2, unit_price: 80 }],
        });
        const got = await t.call('GET', `/order/${r.body.order.order_id}`, { token: cust.token });
        expect(got.body.order_status.items).toEqual([
            expect.objectContaining({ name: 'Coke 250ml', quantity: 2 }),
        ]);
    });
});

describe('double claim (REQ-CLM-002)', () => {
    test('concurrent claims produce exactly one winner and the rest get 409', async () => {
        const cust = await t.signup();
        const riders = await Promise.all([t.signup(), t.signup(), t.signup(), t.signup()]);
        const id = (await t.newOrder(cust.token, 'H7')).body.order.order_id;

        const results = await Promise.all(
            riders.map((r) => t.call('POST', `/order/${id}/assign-deliverer`, { token: r.token })));
        const statuses = results.map((r) => r.status).sort();
        expect(statuses.filter((s) => s === 200)).toHaveLength(1);
        expect(statuses.filter((s) => s === 409)).toHaveLength(3);
    });
});

describe('zone batching (REQ-BAT)', () => {
    test('two GROUP_A orders are batched in route order and accepted atomically', async () => {
        const c1 = await t.signup();
        const c2 = await t.signup();
        const d1 = await t.signup();
        const d2 = await t.signup();

        // route order for GROUP_A is H1, H9, H2, H10 - create out of order
        const o10 = (await t.newOrder(c1.token, 'H10')).body.order.order_id;
        const o1 = (await t.newOrder(c2.token, 'H1')).body.order.order_id;

        const avail = await t.call('GET', '/batches/available', { token: d1.token });
        const batch = avail.body.batches.find((b) => b.groupname === 'GROUP_A');
        expect(batch).toBeTruthy();

        const details = await t.call('GET', `/batches/${batch.batch_id}`, { token: d1.token });
        expect(details.body.batch.orders.map((o) => o.order_id)).toEqual([o1, o10]);
        expect(details.body.batch.orders.map((o) => o.delivery_sequence)).toEqual([1, 2]);

        // batched orders are not claimable individually, nor shown in the open feed
        expect((await t.call('POST', `/order/${o1}/assign-deliverer`, { token: d1.token })).status).toBe(409);
        const feed = await t.call('GET', '/order/browse?location=GEN', { token: d1.token });
        expect(feed.body.find((o) => o.order_id === o1)).toBeUndefined();

        // customer in the batch cannot accept it
        expect((await t.call('POST', `/batches/${batch.batch_id}/accept`, { token: c1.token })).status).toBe(403);

        const accepts = await Promise.all([
            t.call('POST', `/batches/${batch.batch_id}/accept`, { token: d1.token }),
            t.call('POST', `/batches/${batch.batch_id}/accept`, { token: d2.token }),
        ]);
        expect(accepts.map((a) => a.status).sort()).toEqual([200, 409]);
        const winner = accepts[0].status === 200 ? d1 : d2;
        const loser = winner === d1 ? d2 : d1;

        expect((await t.call('POST', `/batches/${batch.batch_id}/start`, { token: loser.token })).status).toBe(403);
        expect((await t.call('POST', `/batches/${batch.batch_id}/start`, { token: winner.token })).status).toBe(200);

        // stops must be completed by the batch deliverer
        expect((await t.call('POST', `/batches/orders/${o1}/complete`, { token: loser.token })).status).toBe(403);
        expect((await t.call('POST', `/batches/orders/${o1}/complete`, { token: winner.token })).status).toBe(200);
        expect((await t.call('POST', `/batches/orders/${o1}/complete`, { token: winner.token })).status).toBe(409);
        expect((await t.call('POST', `/batches/orders/${o10}/complete`, { token: winner.token })).status).toBe(200);

        const done = await t.call('GET', `/batches/${batch.batch_id}`, { token: winner.token });
        expect(done.body.batch.status).toBe('completed');
    });

    test('orders in different groups are not batched; cancel dissolves a 2-order batch', async () => {
        const c1 = await t.signup();
        const c2 = await t.signup();
        const c3 = await t.signup();

        const a = (await t.newOrder(c1.token, 'BB')).body.order.order_id;   // GROUP_C
        const b = (await t.newOrder(c2.token, 'H4')).body.order.order_id;   // GROUP_B
        const before = await t.call('GET', `/order/${a}`, { token: c1.token });
        expect(before.body.order_status.batch_id).toBeNull();
        expect((await t.call('GET', `/order/${b}`, { token: c2.token })).body.order_status.batch_id).toBeNull();

        const x = (await t.newOrder(c1.token, 'GH')).body.order.order_id;   // GROUP_C pairs with BB / GH
        const batched = await t.call('GET', `/order/${x}`, { token: c1.token });
        expect(batched.body.order_status.batch_id).not.toBeNull();

        // cancelling one of two leaves a single order -> batch dissolved, survivor is open again
        expect((await t.call('POST', `/order/cancel/${x}`, { token: c1.token })).status).toBe(200);
        const survivor = await t.call('GET', `/order/${a}`, { token: c1.token });
        expect(survivor.body.order_status.batch_id).toBeNull();
        expect(survivor.body.order_status.status).toBe('open');
        void c3;
    });
});

describe('ratings (REQ-RAT)', () => {
    const deliveredOrder = async () => {
        const cust = await t.signup();
        const del = await t.signup();
        const id = (await t.newOrder(cust.token, 'H7')).body.order.order_id;
        await t.call('POST', `/order/${id}/assign-deliverer`, { token: del.token });
        return { cust, del, id };
    };
    const finish = async ({ del, id }) => {
        await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'picked_up' } });
        await t.call('PUT', `/order/${id}/status`, { token: del.token, body: { status: 'delivered' } });
    };

    test('rejects rating before delivery, invalid scores and outsiders', async () => {
        const o = await deliveredOrder();
        const bodyFor = (score) => ({ order_id: o.id, score });
        expect((await t.call('POST', '/rate/add', { token: o.cust.token, body: bodyFor(5) })).status).toBe(409);
        await finish(o);
        expect((await t.call('POST', '/rate/add', { token: o.cust.token, body: bodyFor(0) })).status).toBe(400);
        expect((await t.call('POST', '/rate/add', { token: o.cust.token, body: bodyFor(6) })).status).toBe(400);
        expect((await t.call('POST', '/rate/add', { token: o.cust.token, body: bodyFor(3.5) })).status).toBe(400);
        const outsider = await t.signup();
        expect((await t.call('POST', '/rate/add', { token: outsider.token, body: bodyFor(5) })).status).toBe(403);
    });

    test('one rating per reviewer; deliverer average and trust score update', async () => {
        const o = await deliveredOrder();
        await finish(o);

        const first = await t.call('POST', '/rate/add', { token: o.cust.token, body: { order_id: o.id, score: 4, feedback: 'quick' } });
        expect(first.status).toBe(201);
        expect(first.body.rating.reviewee_id).toBe(o.del.id);

        const dup = await t.call('POST', '/rate/add', { token: o.cust.token, body: { order_id: o.id, score: 1 } });
        expect(dup.status).toBe(409);

        const profile = await t.call('GET', '/user/me', { token: o.del.token });
        expect(profile.body.profile.rating).toBe(4);
        expect(profile.body.profile.trustScore).toBe(80);
        expect(profile.body.profile.stats.ordersDelivered).toBe(1);
    });
});

describe('deliverer availability (T-15)', () => {
    test('toggle online/offline and list online deliverers', async () => {
        const d = await t.signup('Zed');
        expect((await t.call('PUT', '/deliverer/availability', { token: d.token, body: { status: 'maybe' } })).status).toBe(400);
        const on = await t.call('PUT', '/deliverer/availability', { token: d.token, body: { status: 'online', current_hostel: 'H7' } });
        expect(on.status).toBe(200);
        const list = await t.call('GET', '/deliverer/available', { token: d.token });
        expect(list.body.deliverers.map((x) => x.user_id)).toContain(d.id);
        await t.call('PUT', '/deliverer/availability', { token: d.token, body: { status: 'offline' } });
        const after = await t.call('GET', '/deliverer/available', { token: d.token });
        expect(after.body.deliverers.map((x) => x.user_id)).not.toContain(d.id);
    });
});
