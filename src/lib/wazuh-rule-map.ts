// Maps an application security event to the Wazuh rule(s) configured to match
// it (see konfigurasi-wazuh/saladinshop_rules.xml). This is the configured
// mapping, not proof that Wazuh fired: the admin Security Events page reads the
// app database, not Wazuh alerts.
//
// Rule IDs are grouped per test scenario: 1100xx..1110xx = S01..S10, 1111xx =
// device/account bans used across scenarios, 120000 = agent action results.
// Correlation rules that fire on a series of events (e.g. 110501, 110601) are
// not listed per event, except where the app writes its own event at the same
// moment the correlation fires (the brute-force events below).

const BASE_RULES: Record<string, string> = {
  // S01 SQL injection
  sql_injection_attempt: '110100',
  // S03 brute force: each failure is 110300/110302; the app writes the
  // *_bruteforce_attempt event on the 5th failure, when 110301/110303 fire.
  user_login_failed: '110300',
  user_bruteforce_attempt: '110301',
  admin_login_failed: '110302',
  admin_bruteforce_attempt: '110303',
  // S03/S04 scripted login (no valid Turnstile token); 3 in 5 minutes block
  // the IP: 110306 on one customer account, 110307 on the admin login, and
  // 110402 when the customer accounts differ (credential stuffing).
  user_login_bot_attempt: '110304',
  admin_login_bot_attempt: '110305',
  // S04 credential stuffing
  credential_stuffing_attempt: '110400',
  account_takeover_attempt: '110401',
  // S05 BOLA
  unauthorized_object_access_attempt: '110500',
  // S06 checkout abuse
  checkout_abuse: '110600',
  bot_order_attempt: '110602',
  // S07 voucher abuse and price tampering
  voucher_abuse_attempt: '110700',
  checkout_tampering_attempt: '110702',
  // S08 XSS
  xss_attempt: '110800',
  // S09 payment webhook
  invalid_payment_callback: '110900',
  // S10 reset password abuse
  user_password_reset_abuse: '111000',
  // Device and account bans (across scenarios)
  device_banned: '111100',
  account_banned: '111101',
  banned_device_request: '111102',
  banned_account_request: '111103',
};

// Child rules that refine the base rule from the payload snippet.
const CHILD_RULES: Array<{ eventType: string; pattern: RegExp; ruleId: string }> = [
  { eventType: 'voucher_abuse_attempt', pattern: /reason=reuse/, ruleId: '110701' },
  { eventType: 'invalid_payment_callback', pattern: /gross_amount=/, ruleId: '110901' },
  {
    eventType: 'user_password_reset_abuse',
    pattern: /Exceeded rate limit for forgot_password/,
    ruleId: '111001',
  },
  { eventType: 'user_password_reset_abuse', pattern: /reason=unknown_token/, ruleId: '111002' },
];

export function wazuhRulesForEvent(eventType: string, payloadSnippet?: string | null): string[] {
  const base = BASE_RULES[eventType];
  if (!base) return [];
  const child = CHILD_RULES.find(
    (rule) => rule.eventType === eventType && rule.pattern.test(payloadSnippet || '')
  );
  return child ? [base, child.ruleId] : [base];
}
