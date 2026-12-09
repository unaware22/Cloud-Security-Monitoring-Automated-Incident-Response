import assert from 'node:assert/strict';
import test from 'node:test';
import { BAN_EVENT_TYPES } from '../src/lib/device-ban';

test('S07 price tampering bans the device and account at once', () => {
  assert.ok(BAN_EVENT_TYPES.has('checkout_tampering_attempt'));
});

test('mistakes a real customer can make are never banned', () => {
  for (const eventType of ['voucher_abuse_attempt', 'bot_order_attempt', 'checkout_abuse_attempt']) {
    assert.ok(!BAN_EVENT_TYPES.has(eventType), eventType);
  }
});
