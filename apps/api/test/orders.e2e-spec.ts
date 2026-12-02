import { randomUUID } from 'node:crypto';
import { apiErrorSchema, holdSchema, orderResponseSchema, ticketSchema } from '@eps/contracts';
import { count, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { orders } from '../src/database/schema/index.js';
import { PaymentSimulator } from '../src/orders/payment-simulator.js';
import { ageHold, holdStatus, setStock } from './support/inventory.js';
import { startTestApp, type TestApp } from './support/test-app.js';

/** Price 15400 + fee 2700 per ticket in data/generated/tiers.json. */
const TIER = 'galaxia-2027-vip';
const TICKET_TOTAL_CENTS = 18_100;

describe('POST /api/orders and GET /api/tickets/:id', () => {
  let t: TestApp;
  const errorCode = (body: unknown) => apiErrorSchema.parse(body).code;
  /** A hold made long enough ago to pass the minimum time before checkout. */
  const holdFor = async (session: string, qty: number) => {
    const response = await t.visitor(session).post('/api/holds').send({ tierId: TIER, qty });
    const { holdId } = holdSchema.parse(response.body);
    await ageHold(t.db, holdId, 5);
    return holdId;
  };
  const order = (holdId: string, names: string[]) => ({
    holdId,
    holders: names.map((name) => ({ name })),
    paymentPlan: 'full',
    paymentMethod: 'card',
  });
  const orderCount = async (key: string) => {
    const [row] = await t.db
      .select({ n: count() })
      .from(orders)
      .where(eq(orders.idempotencyKey, key));
    return row?.n;
  };

  beforeAll(async () => {
    t = await startTestApp();
    await setStock(t.db, TIER, 50);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    await t.close();
  });

  /** Runs `meanwhile` after the payment is authorized and before the hold is claimed. */
  const duringPayment = (meanwhile: () => Promise<unknown>) => {
    const payments = t.app.get(PaymentSimulator);
    const authorize = payments.authorize.bind(payments);
    vi.spyOn(payments, 'authorize').mockImplementationOnce(async (request) => {
      const authorization = await authorize(request);
      await meanwhile();
      return authorization;
    });
    return { capture: vi.spyOn(payments, 'capture'), voided: vi.spyOn(payments, 'void') };
  };

  it('creates one order for a key sent twice, and refuses the key with another body', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 2);
    const key = randomUUID();
    const body = order(holdId, ['Dan Pop', 'Ana Pop']);
    const send = (payload: object) =>
      t.visitor(session).post('/api/orders').set('Idempotency-Key', key).send(payload);

    const [first, retry] = await Promise.all([send(body), send(body)]);
    expect([first.status, retry.status]).toEqual([201, 201]);
    expect(retry.body).toEqual(first.body);
    const created = orderResponseSchema.parse(first.body);
    expect(created.totalCents).toBe(2 * TICKET_TOTAL_CENTS);
    expect(created.tickets.map((ticket) => ticket.holderName)).toEqual(['Dan Pop', 'Ana Pop']);
    expect(await orderCount(key)).toBe(1);
    expect(await holdStatus(t.db, holdId)).toBe('converted');

    const changed = await send(order(holdId, ['Ana Pop', 'Ion Pop'])).expect(409);
    expect(errorCode(changed.body)).toBe('already_used');
    const stranger = await t.visitor().post('/api/orders').set('Idempotency-Key', key).send(body);
    expect([stranger.status, errorCode(stranger.body)]).toEqual([409, 'already_used']);
  });

  it('refuses a second order on the same hold under a new key', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 1);
    const place = () =>
      t
        .visitor(session)
        .post('/api/orders')
        .set('Idempotency-Key', randomUUID())
        .send(order(holdId, ['Ana Pop']));
    await place().expect(201);
    const again = await place().expect(409);
    expect(errorCode(again.body)).toBe('already_used');
  });

  it('fails on simulateFailure without writing anything, then succeeds on the same key', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 1);
    const key = randomUUID();
    const send = (simulateFailure: boolean) =>
      t
        .visitor(session)
        .post('/api/orders')
        .set('Idempotency-Key', key)
        .send({ ...order(holdId, ['Ana Pop']), simulateFailure });
    const failed = await send(true).expect(402);
    expect(errorCode(failed.body)).toBe('payment_failed');
    expect(await holdStatus(t.db, holdId)).toBe('active');
    expect(await orderCount(key)).toBe(0);
    await send(false).expect(201);
    expect(await orderCount(key)).toBe(1);
    expect(await holdStatus(t.db, holdId)).toBe('converted');
  });

  it('voids the payment when the hold expires during it, and answers the hold error', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 1);
    const { capture, voided } = duringPayment(() => ageHold(t.db, holdId, 11 * 60));
    const key = randomUUID();
    const expired = await t
      .visitor(session)
      .post('/api/orders')
      .set('Idempotency-Key', key)
      .send(order(holdId, ['Ana Pop']))
      .expect(410);
    expect(errorCode(expired.body)).toBe('hold_expired');
    expect(voided).toHaveBeenCalledTimes(1);
    expect(capture).not.toHaveBeenCalled();
    expect(await orderCount(key)).toBe(0);
  });

  it('voids the payment when a concurrent order takes the hold during it', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 1);
    const place = (key: string) =>
      t
        .visitor(session)
        .post('/api/orders')
        .set('Idempotency-Key', key)
        .send(order(holdId, ['Ana Pop']));
    const rivalKey = randomUUID();
    const { capture, voided } = duringPayment(() => place(rivalKey).expect(201));
    const key = randomUUID();
    const lost = await place(key).expect(409);
    expect(errorCode(lost.body)).toBe('already_used');
    expect(voided).toHaveBeenCalledTimes(1);
    expect(capture).toHaveBeenCalledTimes(1);
    expect([await orderCount(key), await orderCount(rivalKey)]).toEqual([0, 1]);
  });

  it('refuses a checkout faster than a person can fill it in', async () => {
    const session = randomUUID();
    const response = await t.visitor(session).post('/api/holds').send({ tierId: TIER, qty: 1 });
    const { holdId } = holdSchema.parse(response.body);
    const rushed = await t
      .visitor(session)
      .post('/api/orders')
      .set('Idempotency-Key', randomUUID())
      .send(order(holdId, ['Ana Pop']))
      .expect(429);
    expect(errorCode(rushed.body)).toBe('rate_limited');
    expect(await holdStatus(t.db, holdId)).toBe('active');
  });

  it('requires the Idempotency-Key header, one holder per ticket and an unexpired hold', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 2);
    const visitor = t.visitor(session);
    const noKey = await visitor
      .post('/api/orders')
      .send(order(holdId, ['A', 'B']))
      .expect(400);
    expect(errorCode(noKey.body)).toBe('validation_failed');
    const withKey = () => visitor.post('/api/orders').set('Idempotency-Key', randomUUID());
    const oneName = await withKey()
      .send(order(holdId, ['Ana Pop']))
      .expect(400);
    expect(errorCode(oneName.body)).toBe('validation_failed');
    await ageHold(t.db, holdId, 11 * 60);
    const expired = await withKey()
      .send(order(holdId, ['A', 'B']))
      .expect(410);
    expect(errorCode(expired.body)).toBe('hold_expired');
  });

  it('serves the live ticket with its event and the organizer theme', async () => {
    const session = randomUUID();
    const holdId = await holdFor(session, 1);
    const placed = await t
      .visitor(session)
      .post('/api/orders')
      .set('Idempotency-Key', randomUUID())
      .send(order(holdId, ['Ana Pop']))
      .expect(201);
    const [created] = orderResponseSchema.parse(placed.body).tickets;
    if (!created) throw new Error('The order has no ticket');
    const response = await t.visitor().get(`/api/tickets/${created.id}`).expect(200);
    const ticket = ticketSchema.parse(response.body);
    expect(ticket).toMatchObject({ holderName: 'Ana Pop', tierName: 'VIP · 4 zile' });
    expect(ticket.event).toMatchObject({
      id: 'galaxia-2027',
      startsAt: '2027-07-15T17:00:00+03:00',
    });
    expect(ticket.theme.id).toBe('nibiru');
    expect(ticket.qrToken.length).toBeGreaterThanOrEqual(32);
  });
});
