import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationHandler } from '../src/controllers/notifications.js';

test('Activity starts without history and queries only the relevant accounts', async t => {
  const orders = t.mock.fn(async () => [
    { id: 'abcdef1234', createdAt: new Date(1) },
  ]);
  const changes = t.mock.fn(async () => [
    { id: 'event', status: 'AFFECTEE', createdAt: new Date(2), delivery: { trackingCode: 'LV123' } },
  ]);
  const notifications = notificationHandler({ order: { findMany: orders }, statusHistory: { findMany: changes } });
  const request = (role, since) => notifications(
    { user: { id: 'me', role }, query: { since } },
    { set() {}, json: data => data }, error => { throw error; }
  );
  assert.deepEqual((await request('ADMIN')).events, []);
  assert.equal(changes.mock.callCount(), 0);
  const start = Date.now() - 10000;
  const result = await request('ADMIN', start);
  assert.deepEqual(result.events.map(e => e.code), ['CMD-ABCDEF12', 'LV123']);
  const where = index => changes.mock.calls[index].arguments[0].where;
  assert.equal(+where(0).createdAt.lte, result.cursor);
  assert.equal(+where(0).createdAt.gt, start);
  assert.equal(where(0).OR[1].changedById.not, 'me');
  await request('SELLER', start);
  assert.deepEqual(where(1).delivery, { order: { sellerId: 'me' } });
  await request('DELIVERY', start);
  assert.deepEqual(where(2).delivery, { deliveryPersonId: 'me' });
  assert.deepEqual(where(2).status.in, ['AFFECTEE']);
  assert.equal(orders.mock.callCount(), 1);
});
