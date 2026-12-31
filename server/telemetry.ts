import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';
import { config } from './config.js';

export type SecuritySeverity = 'info' | 'low' | 'medium' | 'high' | 'critical';

export type SecurityEventType =
  // Legacy SERUPAI telemetry events
  | 'auth_register_success'
  | 'auth_login_success'
  | 'auth_login_failed'
  | 'auth_bruteforce_detected'
  | 'auth_google_login_success'
  | 'auth_google_callback_rejected'
  | 'auth_logout'
  | 'csrf_violation'
  | 'origin_violation'
  | 'rate_limit_exceeded'
  | 'order_created'
  | 'order_tampering_detected'
  | 'order_spam_blocked'
  | 'payment_webhook_unauthorized'
  | 'payment_tampering_detected'
  | 'payment_verified_paid'
  | 'review_created'
  | 'review_unauthorized_attempt'
  // Wazuh 36-rule canonical SALADINSHOP/SERUPAI event_type values
  | 'sql_injection_attempt'
  | 'xss_attempt'
  | 'user_login_failed'
  | 'user_bruteforce_attempt'
  | 'admin_login_failed'
  | 'admin_bruteforce_attempt'
  | 'user_login_bot_attempt'
  | 'admin_login_bot_attempt'
  | 'credential_stuffing_attempt'
  | 'account_takeover_attempt'
  | 'unauthorized_object_access_attempt'
  | 'checkout_abuse'
  | 'bot_order_attempt'
  | 'voucher_abuse_attempt'
  | 'checkout_tampering_attempt'
  | 'invalid_payment_callback'
  | 'user_password_reset_abuse'
  | 'device_banned'
  | 'account_banned'
  | 'banned_device_request'
  | 'banned_account_request';

// Maps legacy SERUPAI event names to canonical Wazuh rule event_type values
const LEGACY_TO_WAZUH_EVENT_TYPE: Partial<Record<SecurityEventType, string>> = {
  auth_login_failed: 'user_login_failed',
  auth_bruteforce_detected: 'user_bruteforce_attempt',
  order_tampering_detected: 'checkout_tampering_attempt',
  order_spam_blocked: 'checkout_abuse',
  payment_webhook_unauthorized: 'invalid_payment_callback',
  payment_tampering_detected: 'invalid_payment_callback',
  review_unauthorized_attempt: 'unauthorized_object_access_attempt',
};

const FORBIDDEN_META_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'csrfToken',
  'cookie',
  'secret',
  'whatsapp',
  'email',
  'xenditSecretKey',
  'midtransServerKey',
  'authorization',
]);

function sanitizeMeta(
  meta?: Record<string, unknown>,
): Record<string, string | number | boolean> | undefined {
  if (!meta) return undefined;
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (FORBIDDEN_META_KEYS.has(k)) continue;
    if (typeof v === 'string') {
      clean[k] = v.replace(/[\r\n\u0000-\u001F]/g, ' ').slice(0, 200);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      clean[k] = v;
    } else if (typeof v === 'boolean') {
      clean[k] = v;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function extractClientIp(req?: Request): string {
  if (!req) return 'unknown';
  const raw = req.ip || req.socket?.remoteAddress || 'unknown';
  return raw.replace(/^::ffff:/, '').trim() || 'unknown';
}

export interface PersistedSecurityEvent {
  eventType: string;
  severity: SecuritySeverity;
  ipAddress: string;
  method: string;
  endpoint: string;
  userAgent: string;
  payloadSnippet: string;
  statusCode: number;
  requestId: string;
  deviceRef: string | null;
  accountRef: string | null;
  createdAt: string;
}

type SecurityEventDbSink = (event: PersistedSecurityEvent) => void;
let dbSink: SecurityEventDbSink | null = null;

export function registerSecurityEventDbSink(sink: SecurityEventDbSink): void {
  dbSink = sink;
}

export interface SecurityEventInput {
  event: SecurityEventType;
  severity: SecuritySeverity;
  req?: Request;
  statusCode?: number;
  userId?: number | null;
  orderCode?: string | null;
  reason?: string;
  payloadSnippet?: string;
  deviceRef?: string | null;
  accountRef?: string | null;
  requestId?: string;
  meta?: Record<string, unknown>;
}

/**
 * Emits single-line NDJSON security telemetry structured for Wazuh JSON decoder
 * (`<log_format>json</log_format>`) matching all 36 custom rules (110100-111103)
 * and persists events to SQLite for the Admin Security Events dashboard.
 */
export function emitSecurityEvent(input: SecurityEventInput): string {
  const now = new Date().toISOString();
  const reqId =
    input.requestId ||
    (typeof input.req?.headers['x-request-id'] === 'string' && input.req.headers['x-request-id']) ||
    `req-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const ip = extractClientIp(input.req);
  const endpoint = input.req?.originalUrl?.split('?')[0] ?? input.req?.path ?? '/';
  const method = input.req?.method ?? 'SYSTEM';
  const userAgent =
    typeof input.req?.headers['user-agent'] === 'string'
      ? input.req.headers['user-agent'].replace(/[\r\n]/g, ' ').slice(0, 160)
      : 'Unknown';
  const cleanMeta = sanitizeMeta(input.meta);
  const canonicalEventType = LEGACY_TO_WAZUH_EVENT_TYPE[input.event] ?? input.event;
  const snippetParts = [
    input.payloadSnippet,
    input.reason ? `reason=${input.reason}` : undefined,
    input.orderCode ? `order=${input.orderCode}` : undefined,
  ].filter(Boolean);
  const payloadSnippet = snippetParts
    .join(' | ')
    .replace(/[\r\n\u0000-\u001F]/g, ' ')
    .slice(0, 260);
  const statusCode = input.statusCode ?? 200;

  const entry = {
    // Canonical Wazuh rule fields (matches serupai_rules.xml / saladinshop_rules.xml 100%).
    // IMPORTANT: Do NOT include a top-level `timestamp` key alongside `event_type` —
    // Wazuh built-in Suricata rule 86600 (level 0) matches any JSON containing both
    // `timestamp` + `event_type` and would swallow all custom 110xxx rules!
    event_type: canonicalEventType,
    severity: input.severity,
    ip_address: ip,
    method,
    endpoint,
    user_agent: userAgent,
    payload_snippet: payloadSnippet,
    status_code: statusCode,
    request_id: reqId,
    device_ref: input.deviceRef ?? null,
    account_ref: input.accountRef ?? null,
    created_at: now,
    // Backward-compatible SERUPAI fields (no top-level `timestamp` key)
    app: 'serupai',
    component: 'ecommerce-api',
    env: config.nodeEnv,
    event: input.event,
    ip,
    path: endpoint,
    userId: input.userId ?? null,
    orderCode: input.orderCode ?? null,
    reason: input.reason ?? null,
    meta: cleanMeta,
  };

  try {
    const logPath = config.securityLogPath;
    const dir = path.dirname(logPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.appendFileSync(logPath, `${JSON.stringify(entry)}\n`, { encoding: 'utf8', mode: 0o644 });
  } catch {
    // Telemetry write errors must never interrupt request handling
  }

  try {
    dbSink?.({
      eventType: canonicalEventType,
      severity: input.severity,
      ipAddress: ip,
      method,
      endpoint,
      userAgent,
      payloadSnippet,
      statusCode,
      requestId: reqId,
      deviceRef: input.deviceRef ?? null,
      accountRef: input.accountRef ?? null,
      createdAt: now,
    });
  } catch {
    // DB telemetry errors must never interrupt request handling
  }

  return reqId;
}
