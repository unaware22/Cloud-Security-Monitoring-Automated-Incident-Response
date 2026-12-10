import assert from 'node:assert/strict';
import test from 'node:test';
import { BAN_EVENT_TYPES, PASSWORD_RESET_TOKEN_GUESSING, reachedThreshold } from '../src/lib/device-ban';

test('S07 price tampering bans the device and account at once', () => {
  assert.ok(BAN_EVENT_TYPES.has('checkout_tampering_attempt'));
});

test('mistakes a real customer can make are never banned', () => {
  for (const eventType of ['voucher_abuse_attempt', 'bot_order_attempt', 'checkout_abuse_attempt', 'user_password_reset_abuse']) {
    assert.ok(!BAN_EVENT_TYPES.has(eventType), eventType);
  }
});

test('S10 bans the device on the third guessed reset token, like Wazuh rule 111003', () => {
  assert.ok(BAN_EVENT_TYPES.has(PASSWORD_RESET_TOKEN_GUESSING));
  const device = 'device-under-test';
  assert.equal(reachedThreshold(PASSWORD_RESET_TOKEN_GUESSING, device), false);
  assert.equal(reachedThreshold(PASSWORD_RESET_TOKEN_GUESSING, device), false);
  assert.equal(reachedThreshold(PASSWORD_RESET_TOKEN_GUESSING, device), true);
  assert.equal(reachedThreshold(PASSWORD_RESET_TOKEN_GUESSING, 'another-device'), false);
});
