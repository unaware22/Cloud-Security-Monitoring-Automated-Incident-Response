// Maps application security events to the Wazuh custom rule IDs (saladinshop_rules.xml).

const BASE_RULES: Record<string, string> = {
  sql_injection_attempt: '110100',
  user_login_failed: '110300',
  user_bruteforce_attempt: '110301',
  admin_login_failed: '110302',
  admin_bruteforce_attempt: '110303',
  user_login_bot_attempt: '110304',
  admin_login_bot_attempt: '110305',
  credential_stuffing_attempt: '110400',
  account_takeover_attempt: '110401',
  unauthorized_object_access_attempt: '110500',
  checkout_abuse: '110600',
  bot_order_attempt: '110602',
  voucher_abuse_attempt: '110700',
  checkout_tampering_attempt: '110702',
  xss_attempt: '110800',
  invalid_payment_callback: '110900',
  user_password_reset_abuse: '111000',
  device_banned: '111100',
  account_banned: '111101',
  banned_device_request: '111102',
  banned_account_request: '111103',
};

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
    (rule) => rule.eventType === eventType && rule.pattern.test(payloadSnippet ?? ''),
  );
  return child ? [base, child.ruleId] : [base];
}
