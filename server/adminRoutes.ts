import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { SERVICE_CATALOG, ORDER_ADDONS, DURATIONS } from '../shared/catalog.js';
import { config } from './config.js';
import {
  DUMMY_PASSWORD_HASH,
  constantTimeEqualText,
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from './crypto.js';
import {
  deleteSessionsByUserId,
  findOrderByCode,
  findUserByEmail,
  listAllOrders,
  recordMidtransWebhookAndAdvanceOrder,
  updateOrderAdmin,
  updateUserPasswordHash,
  withDbLock,
} from './db.js';
import {
  DEVICE_BAN_DURATION_MS,
  accountReference,
} from './deviceAuth.js';
import {
  SCENARIOS,
  evaluateRun,
  labelFor,
  parseWazuhTimestamp,
  scenarioById,
  summarize,
  type AlertInput,
  type BlockInput,
  type RunInput,
} from './effectiveness.js';
import {
  buildIpControlExternalId,
  getIpControlConfiguration,
  isPublicIpv4,
} from './ipControl.js';
import {
  checkMidtransTransactionStatus,
  isConfirmedMidtransPayment,
  verifyMidtransSignature,
} from './midtrans.js';
import {
  consumePasswordResetToken,
  createEffectivenessRun,
  createPasswordResetToken,
  createVoucherAdmin,
  deleteAdminSessionById,
  deleteEffectivenessRun,
  findActiveAdminSession,
  findAdminByEmail,
  getCurrentlyBlockedIps,
  insertAdminSession,
  insertAuditLog,
  listAuditLogs,
  listEffectivenessRuns,
  listEffectivenessVersions,
  listIpControlActions,
  listPenalties,
  listSecurityEvents,
  listVouchers,
  listWazuhAlertRecords,
  revokePenaltyById,
  toggleVoucherActive,
  updateAdminPassword,
  updateEffectivenessRun,
  upsertIpControlAction,
  upsertPenalty,
  upsertWazuhAlertRecord,
  type StoredAdmin,
} from './securityDb.js';
import { emitSecurityEvent, extractClientIp } from './telemetry.js';
import { getTurnstileConfigurationStatus, verifyTurnstileToken } from './turnstile.js';
import {
  sendAdminOrderPaidEmail,
  sendCustomerOrderDeliveredEmail,
  sendPasswordResetEmail,
} from './email.js';

export const ADMIN_SESSION_COOKIE_NAME = 'serupai_admin_session';
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface AdminAuthedRequest extends Request {
  adminSessionId?: number;
  adminCsrfToken?: string;
  adminUser?: StoredAdmin;
  deviceId?: string | null;
  deviceRef?: string | null;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = Object.create(null) as Record<string, string>;
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key && !(key in out)) out[key] = val;
  }
  return out;
}

function isSecureCookieMode(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] ?? '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return (
    config.isProduction ||
    config.publicBaseUrl.startsWith('https://') ||
    proto === 'https' ||
    req.secure
  );
}

function setAdminSessionCookie(req: Request, res: Response, rawToken: string): void {
  const maxAge = Math.floor(ADMIN_SESSION_TTL_MS / 1000);
  const secure = isSecureCookieMode(req) ? '; Secure' : '';
  res.append(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`,
  );
}

function clearAdminSessionCookie(req: Request, res: Response): void {
  const secure = isSecureCookieMode(req) ? '; Secure' : '';
  res.append(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
  );
}

function isAutomationAuthorized(req: Request): boolean {
  const expected = config.securityAutomationToken;
  const supplied = req.headers['x-security-automation-token'];
  if (!expected || expected.length < 32 || typeof supplied !== 'string') return false;
  return constantTimeEqualText(supplied, expected);
}

function requireAdminAuth(req: AdminAuthedRequest, res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[ADMIN_SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 24 || rawToken.length > 128) {
    res.status(401).json({ error: 'Silakan login sebagai administrator.' });
    return;
  }
  const found = findActiveAdminSession(sha256Hex(rawToken));
  if (!found) {
    res.status(401).json({ error: 'Sesi administrator berakhir.' });
    return;
  }
  req.adminSessionId = found.sessionId;
  req.adminCsrfToken = found.csrfToken;
  req.adminUser = found.admin;
  next();
}

const optionalText = (max: number) =>
  z.preprocess((v) => {
    if (v === null || v === undefined) return undefined;
    if (typeof v === 'number') return String(v);
    return typeof v === 'string' && v.trim() === '' ? undefined : v;
  }, z.string().trim().max(max).optional());

const emptyStringAsNull = (v: unknown) =>
  typeof v === 'string' && v.trim() === '' ? null : v;

const AlertRecordSchema = z.object({
  alert_id: z.coerce.string().trim().min(1).max(240),
  rule_id: z.coerce.string().trim().min(1).max(32),
  rule_level: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.coerce.number().int().min(0).max(16).optional(),
  ),
  description: optionalText(500),
  event_type: optionalText(100),
  source_ip: optionalText(45),
  request_id: optionalText(120),
  agent: optionalText(120),
  event_at: optionalText(64),
  alert_at: z.coerce.string().trim().min(10).max(64),
  telegram_ok: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().toLowerCase() === 'true' : v),
    z.boolean(),
  ),
  telegram_message_id: optionalText(64),
});

const IpControlEventSchema = z.object({
  action: z.string().trim().pipe(z.enum(['block', 'unblock'])),
  status: z
    .string()
    .trim()
    .pipe(
      z.enum([
        'pending',
        'blocked',
        'already_blocked',
        'unblocked',
        'already_unblocked',
        'rejected',
        'failed',
      ]),
    ),
  ip_address: z.string().trim().min(7).max(45),
  actor: z.string().trim().min(1).max(160),
  alert_id: z.string().trim().min(1).max(240),
  source: z.string().trim().min(1).max(100).default('n8n'),
  reason: z.string().trim().max(240).optional(),
  rule_id: z.string().trim().max(32).optional(),
  detail: z.string().trim().max(1500).optional(),
  block_mode: z.preprocess(
    emptyStringAsNull,
    z.union([z.string().trim().pipe(z.enum(['temporary', 'permanent'])), z.null()]).optional(),
  ),
  timeout_seconds: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(0).max(86400 * 30).nullable().optional(),
  ),
  expires_at: z.preprocess(emptyStringAsNull, z.string().trim().max(64).nullable().optional()),
});

export function createSecurityAndAdminRouter(): express.Router {
  const router = express.Router();

  // In-memory brute-force & password-reset abuse counters
  const adminFailMap = new Map<string, { count: number; firstAt: number; lockedUntil: number }>();
  const forgotRateMap = new Map<string, { count: number; firstAt: number }>();
  const resetFailMap = new Map<string, { count: number; firstAt: number }>();

  // =========================================================================
  // 1. MIDTRANS WEBHOOK (S09 — rules 110900 / 110901)
  // =========================================================================
  router.post('/api/payments/midtrans/webhook', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const orderId = String(body.order_id ?? '').trim();
    const statusCode = String(body.status_code ?? '').trim();
    const grossAmount = String(body.gross_amount ?? '').trim();
    const signatureKey = String(body.signature_key ?? '').trim();
    const txStatus = String(body.transaction_status ?? '').trim().toLowerCase();
    const fraudStatus = String(body.fraud_status ?? '').trim().toLowerCase();
    const paymentType = String(body.payment_type ?? 'midtrans').trim();

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      emitSecurityEvent({
        event: 'invalid_payment_callback',
        severity: 'high',
        req,
        statusCode: 400,
        orderCode: orderId || null,
        payloadSnippet: `missing_fields order_id=${orderId}`,
      });
      res.status(400).json({ error: 'Invalid webhook payload' });
      return;
    }

    const sigOk = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!sigOk) {
      emitSecurityEvent({
        event: 'invalid_payment_callback',
        severity: 'critical',
        req,
        statusCode: 403,
        orderCode: orderId,
        payloadSnippet: `invalid_signature order_id=${orderId} status=${txStatus}`,
      });
      res.status(403).json({ error: 'Invalid signature' });
      return;
    }

    if (fraudStatus === 'deny' || fraudStatus === 'challenge') {
      res.status(200).json({ received: true, ignored: fraudStatus });
      return;
    }

    const parsedAmount = Number(grossAmount);
    const eventKey = `midtrans:${orderId}:${txStatus}:${statusCode}`;
    const result = await withDbLock(() =>
      recordMidtransWebhookAndAdvanceOrder({
        eventKey,
        orderCode: orderId,
        incomingStatus: txStatus,
        amountIdr: parsedAmount,
        paymentMethod: paymentType,
        paidAt: typeof body.settlement_time === 'string' ? body.settlement_time : undefined,
      }),
    );

    if (result.reason === 'AMOUNT_MISMATCH') {
      emitSecurityEvent({
        event: 'invalid_payment_callback',
        severity: 'critical',
        req,
        statusCode: 422,
        orderCode: orderId,
        payloadSnippet: `gross_amount=${grossAmount} expected=${result.order?.totalIdr ?? 'unknown'}`,
      });
      res.status(422).json({ error: 'Amount mismatch' });
      return;
    }
    if (result.reason === 'ORDER_NOT_FOUND') {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (result.updated && result.order?.status === 'PAID') {
      emitSecurityEvent({
        event: 'payment_verified_paid',
        severity: 'info',
        req,
        statusCode: 200,
        orderCode: orderId,
        meta: { amountIdr: parsedAmount, paymentType },
      });
      void sendAdminOrderPaidEmail(result.order);
    }

    res.status(200).json({
      received: true,
      duplicate: result.duplicate,
      status: result.order?.status ?? null,
    });
  });

  // =========================================================================
  // 2. FORGOT & RESET PASSWORD (S10 — rules 111000..111003)
  // =========================================================================
  router.post('/api/auth/forgot-password', async (req: AdminAuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = extractClientIp(req);
    const now = Date.now();
    const rec = forgotRateMap.get(ip);
    if (!rec || now - rec.firstAt > 10 * 60 * 1000) {
      if (forgotRateMap.size >= 10_000) forgotRateMap.clear();
      forgotRateMap.set(ip, { count: 1, firstAt: now });
    } else {
      rec.count += 1;
      if (rec.count > 5) {
        emitSecurityEvent({
          event: 'user_password_reset_abuse',
          severity: 'high',
          req,
          statusCode: 429,
          deviceRef: req.deviceRef ?? null,
          payloadSnippet: 'Exceeded rate limit for forgot_password',
        });
        res.status(429).json({
          error: 'Terlalu banyak permintaan reset kata sandi. Tunggu 10 menit.',
        });
        return;
      }
    }

    const email = String((req.body as { email?: unknown })?.email ?? '')
      .trim()
      .toLowerCase();
    if (email && email.includes('@')) {
      const user = findUserByEmail(email);
      if (user) {
        const rawToken = generateSecureToken(32);
        await withDbLock(() => createPasswordResetToken(user.id, sha256Hex(rawToken)));
        // Always derive reset URL from config.publicBaseUrl (immune to Host header poisoning)
        const resetUrl = `${config.publicBaseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
        void sendPasswordResetEmail(user.email, user.name, resetUrl);
      }
    }

    res.status(200).json({
      ok: true,
      message: 'Jika email terdaftar, tautan reset kata sandi telah dikirim.',
    });
  });

  router.post('/api/auth/reset-password', async (req: AdminAuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = extractClientIp(req);
    const body = (req.body ?? {}) as {
      token?: unknown;
      password?: unknown;
      newPassword?: unknown;
      new_password?: unknown;
      turnstileToken?: unknown;
      turnstile_token?: unknown;
    };

    // Enforce Cloudflare Turnstile BEFORE token DB lookup (blocks scripted/automated token guessing with 403)
    const tsStatus = getTurnstileConfigurationStatus();
    if (tsStatus.enabled) {
      const tsToken = String(body.turnstileToken ?? body.turnstile_token ?? '').trim();
      const verify = await verifyTurnstileToken(tsToken, ip, ['reset_password', 'reset']);
      if (!verify.success) {
        res.status(403).json({
          error: 'Verifikasi anti-bot gagal. Muat ulang halaman.',
        });
        return;
      }
    }

    const token = String(body.token ?? '').trim();
    const password = String(body.password ?? body.newPassword ?? body.new_password ?? '');

    if (!token || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Token atau kata sandi baru tidak valid (minimal 8 karakter).' });
      return;
    }

    const result = await withDbLock(() => consumePasswordResetToken(sha256Hex(token)));
    if (result.status !== 'ok' || !result.userId) {
      const now = Date.now();
      const key = req.deviceRef ? `dev:${req.deviceRef}` : `ip:${ip}`;
      const rec = resetFailMap.get(key);
      const count = !rec || now - rec.firstAt > 15 * 60 * 1000 ? 1 : rec.count + 1;
      if (resetFailMap.size >= 10_000) resetFailMap.clear();
      resetFailMap.set(key, { count, firstAt: count === 1 ? now : rec!.firstAt });

      emitSecurityEvent({
        event: 'user_password_reset_abuse',
        severity: 'high',
        req,
        statusCode: 400,
        deviceRef: req.deviceRef ?? null,
        payloadSnippet: `reason=${result.status}`,
      });

      // On 3rd forged reset token within 15m, ban device for 30 minutes (matching rule 111003)
      if (result.status === 'unknown_token' && count >= 3 && req.deviceRef) {
        const { isNew } = await withDbLock(() =>
          upsertPenalty({
            targetType: 'device',
            targetRef: req.deviceRef!,
            reason: 'user_password_reset_abuse',
            initialIp: ip,
            durationMs: DEVICE_BAN_DURATION_MS,
          }),
        );
        if (isNew) {
          emitSecurityEvent({
            event: 'device_banned',
            severity: 'high',
            req,
            statusCode: 403,
            deviceRef: req.deviceRef,
            payloadSnippet: 'reason=user_password_reset_abuse',
          });
        }
      }

      res.status(400).json({
        error: 'Tautan reset kata sandi tidak valid atau telah digunakan sebelumnya.',
      });
      return;
    }

    const newHash = await hashPassword(password);
    await withDbLock(() => {
      updateUserPasswordHash(result.userId!, newHash);
      deleteSessionsByUserId(result.userId!);
    });
    res.status(200).json({ ok: true, message: 'Kata sandi berhasil diperbarui. Silakan masuk.' });
  });

  // =========================================================================
  // 3. INTERNAL n8n WORKFLOW 1 ENDPOINTS (100% compatible with SALADINSHOP!)
  // =========================================================================
  router.post('/api/internal/security/alert-records', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isAutomationAuthorized(req)) {
      res.status(404).json({ error: 'Not Found' });
      return;
    }
    const parsed = AlertRecordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Bad Request', fields: parsed.error.flatten().fieldErrors });
      return;
    }
    const a = parsed.data;
    const alertAt = parseWazuhTimestamp(a.alert_at);
    if (!alertAt) {
      res.status(400).json({ error: 'Invalid alert_at timestamp' });
      return;
    }
    const eventAt = parseWazuhTimestamp(a.event_at);

    await withDbLock(() => {
      upsertWazuhAlertRecord({
        alertId: a.alert_id,
        ruleId: a.rule_id,
        ruleLevel: a.rule_level,
        description: a.description,
        eventType: a.event_type,
        sourceIp: a.source_ip,
        requestId: a.request_id,
        agent: a.agent,
        eventAt: eventAt ? eventAt.toISOString() : null,
        alertAt: alertAt.toISOString(),
        telegramOk: a.telegram_ok,
        telegramMessageId: a.telegram_message_id,
      });

      // Auto-close any running effectiveness run whose target rule & IP match
      const openRuns = listEffectivenessRuns().filter((r) => !r.endedAt && r.label === 'attack');
      for (const run of openRuns) {
        const sc = scenarioById(run.scenario);
        if (!sc) continue;
        if (!sc.alertRules.includes(a.rule_id)) continue;
        if (!sc.ipless && run.testerIp && a.source_ip && run.testerIp !== a.source_ip) continue;
        const startMs = Date.parse(run.startedAt);
        if (alertAt.getTime() >= startMs - 5_000) {
          updateEffectivenessRun(run.id, { endedAt: alertAt.toISOString() });
        }
      }
    });

    res.status(200).json({ ok: true, alert_id: a.alert_id });
  });

  router.post('/api/internal/security/ip-control-events', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isAutomationAuthorized(req)) {
      res.status(404).json({ error: 'Not Found' });
      return;
    }
    const parsed = IpControlEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Bad Request', fields: parsed.error.flatten().fieldErrors });
      return;
    }
    const ev = parsed.data;
    if (!isPublicIpv4(ev.ip_address)) {
      res.status(400).json({ error: 'Invalid public IPv4 address' });
      return;
    }
    const externalId = buildIpControlExternalId(ev.action, ev.alert_id);
    const saved = await withDbLock(() =>
      upsertIpControlAction({
        externalId,
        ipAddress: ev.ip_address,
        action: ev.action,
        status: ev.status,
        actor: ev.actor,
        source: ev.source,
        reason: ev.reason,
        ruleId: ev.rule_id ?? null,
        detail: ev.detail ?? null,
        blockMode: ev.block_mode ?? null,
        timeoutSeconds: ev.timeout_seconds ?? null,
        expiresAt: ev.expires_at ?? null,
      }),
    );

    res.status(200).json({ ok: true, id: saved.id, status: saved.status });
  });

  // =========================================================================
  // 4. ADMIN AUTHENTICATION (/api/admin/login, /logout, /me, /security/password)
  // =========================================================================
  router.post('/api/admin/login', async (req: AdminAuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = extractClientIp(req);
    const body = (req.body ?? {}) as {
      email?: unknown;
      password?: unknown;
      turnstileToken?: unknown;
    };
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const turnstileToken = String(body.turnstileToken ?? '').trim();

    // Enforce Turnstile when configured (missing token = admin_login_bot_attempt -> rule 110305/110307)
    const tsStatus = getTurnstileConfigurationStatus();
    if (tsStatus.enabled) {
      const verify = await verifyTurnstileToken(turnstileToken, ip, ['admin_login', 'login']);
      if (!verify.success) {
        emitSecurityEvent({
          event: 'admin_login_bot_attempt',
          severity: 'high',
          req,
          statusCode: 403,
          accountRef: email ? accountReference(email) : null,
          deviceRef: req.deviceRef ?? null,
          payloadSnippet: `turnstile_failed=${verify.errorCodes.join(',')}`,
        });
        res.status(403).json({
          error: 'Verifikasi Cloudflare Turnstile gagal. Muat ulang dan coba lagi.',
        });
        return;
      }
    }

    // Lockout check (5 failures in 15 min -> 110303)
    const now = Date.now();
    const failRec = adminFailMap.get(ip);
    if (failRec && failRec.lockedUntil > now) {
      res.status(429).json({
        error: 'Login admin dibatasi sementara selama 15 menit karena terlalu banyak percobaan gagal.',
      });
      return;
    }

    const admin = email ? findAdminByEmail(email) : null;
    const valid = await verifyPassword(password, admin ? admin.passwordHash : DUMMY_PASSWORD_HASH);

    if (!admin || !valid) {
      const count = !failRec || now - failRec.firstAt > 15 * 60 * 1000 ? 1 : failRec.count + 1;
      const lockedUntil = count >= 5 ? now + 15 * 60 * 1000 : 0;
      adminFailMap.set(ip, {
        count,
        firstAt: count === 1 ? now : failRec!.firstAt,
        lockedUntil,
      });

      emitSecurityEvent({
        event: 'admin_login_failed',
        severity: count >= 5 ? 'high' : 'medium',
        req,
        statusCode: count >= 5 ? 429 : 401,
        accountRef: email ? accountReference(email) : null,
        deviceRef: req.deviceRef ?? null,
        payloadSnippet: `failures=${count}`,
      });
      if (count >= 5) {
        emitSecurityEvent({
          event: 'admin_bruteforce_attempt',
          severity: 'high',
          req,
          statusCode: 429,
          accountRef: email ? accountReference(email) : null,
          deviceRef: req.deviceRef ?? null,
          payloadSnippet: 'admin_login_locked_15m',
        });
        res.status(429).json({
          error: 'Login admin dibatasi sementara selama 15 menit.',
        });
        return;
      }
      res.status(401).json({ error: 'Email atau password administrator salah.' });
      return;
    }

    adminFailMap.delete(ip);
    const rawToken = generateSecureToken(32);
    const csrfToken = generateSecureToken(32);
    await withDbLock(() => {
      insertAdminSession({
        tokenHash: sha256Hex(rawToken),
        adminId: admin.id,
        csrfToken,
        ttlMs: ADMIN_SESSION_TTL_MS,
      });
      insertAuditLog({
        actor: `admin:${admin.email}`,
        action: 'ADMIN_LOGIN',
        target: 'admin_portal',
        detail: 'Administrator berhasil masuk ke Portal Admin SERUPAI',
        ipAddress: ip,
      });
    });

    setAdminSessionCookie(req, res, rawToken);
    res.json({
      admin: { id: admin.id, email: admin.email, name: admin.name },
      csrfToken,
    });
  });

  router.post('/api/admin/logout', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.adminSessionId) {
      await withDbLock(() => deleteAdminSessionById(req.adminSessionId!));
    }
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  });

  router.get('/api/admin/me', (req: AdminAuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[ADMIN_SESSION_COOKIE_NAME];
    const found = rawToken ? findActiveAdminSession(sha256Hex(rawToken)) : null;
    const ts = getTurnstileConfigurationStatus();
    if (!found) {
      res.json({ admin: null, turnstileSiteKey: ts.enabled ? ts.siteKey : '' });
      return;
    }
    res.json({
      admin: { id: found.admin.id, email: found.admin.email, name: found.admin.name },
      csrfToken: found.csrfToken,
      turnstileSiteKey: ts.enabled ? ts.siteKey : '',
    });
  });

  router.post('/api/admin/security/password', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    const body = (req.body ?? {}) as { currentPassword?: string; newPassword?: string };
    const currentPassword = String(body.currentPassword ?? '');
    const newPassword = String(body.newPassword ?? '');
    if (newPassword.length < 10) {
      res.status(400).json({ error: 'Kata sandi baru minimal 10 karakter.' });
      return;
    }
    const ok = await verifyPassword(currentPassword, req.adminUser!.passwordHash);
    if (!ok) {
      res.status(400).json({ error: 'Kata sandi saat ini tidak cocok.' });
      return;
    }
    const hash = await hashPassword(newPassword);
    await withDbLock(() => {
      updateAdminPassword(req.adminUser!.id, hash);
      insertAuditLog({
        actor: `admin:${req.adminUser!.email}`,
        action: 'ADMIN_PASSWORD_CHANGED',
        target: req.adminUser!.email,
        ipAddress: extractClientIp(req),
      });
    });
    res.json({ ok: true, message: 'Kata sandi administrator berhasil diperbarui.' });
  });

  // =========================================================================
  // 5. ADMIN OPERATIONAL APIS (Dashboard, Products/Vouchers, Orders, Payments)
  // =========================================================================
  router.get('/api/admin/dashboard', requireAdminAuth, (_req, res) => {
    const orders = listAllOrders(500);
    const events = listSecurityEvents(500);
    const blockedIps = getCurrentlyBlockedIps();
    const penalties = listPenalties(200);
    const nowMs = Date.now();
    const activePenalties = penalties.filter(
      (p) => !p.revokedAt && Date.parse(p.expiresAt) > nowMs,
    );
    const paidOrders = orders.filter((o) =>
      ['PAID', 'IN_PRODUCTION', 'DELIVERED'].includes(o.status),
    );
    const totalRevenue = paidOrders.reduce((s, o) => s + o.totalIdr, 0);

    res.json({
      stats: {
        totalOrders: orders.length,
        paidOrders: paidOrders.length,
        pendingOrders: orders.filter((o) => o.status === 'PENDING_PAYMENT').length,
        totalRevenueIdr: totalRevenue,
        securityEventsCount: events.length,
        blockedIpsCount: blockedIps.length,
        activePenaltiesCount: activePenalties.length,
        paymentMode: config.paymentMode,
      },
      recentOrders: orders.slice(0, 8),
      recentSecurityEvents: events.slice(0, 8),
    });
  });

  router.get('/api/admin/products', requireAdminAuth, (_req, res) => {
    res.json({
      services: SERVICE_CATALOG,
      addons: ORDER_ADDONS,
      durations: DURATIONS,
      vouchers: listVouchers(),
    });
  });

  router.post('/api/admin/vouchers', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    const body = (req.body ?? {}) as {
      action?: string;
      id?: number;
      active?: boolean;
      code?: string;
      discountPercent?: number;
      maxUses?: number | null;
      singleUsePerUser?: boolean;
    };

    if (body.action === 'toggle' && typeof body.id === 'number') {
      await withDbLock(() => {
        toggleVoucherActive(body.id!, Boolean(body.active));
        insertAuditLog({
          actor: `admin:${req.adminUser!.email}`,
          action: 'VOUCHER_TOGGLED',
          target: String(body.id),
          detail: `active=${Boolean(body.active)}`,
          ipAddress: extractClientIp(req),
        });
      });
      res.json({ ok: true, vouchers: listVouchers() });
      return;
    }

    const code = String(body.code ?? '').trim().toUpperCase();
    const pct = Number(body.discountPercent ?? 0);
    if (!/^[A-Z0-9_-]{3,24}$/.test(code) || !Number.isInteger(pct) || pct < 1 || pct > 90) {
      res.status(400).json({ error: 'Kode voucher (3-24 huruf/angka) atau diskon (1-90%) tidak valid.' });
      return;
    }
    try {
      const created = await withDbLock(() => {
        const v = createVoucherAdmin({
          code,
          discountPercent: pct,
          maxUses: body.maxUses ? Number(body.maxUses) : null,
          singleUsePerUser: Boolean(body.singleUsePerUser),
        });
        insertAuditLog({
          actor: `admin:${req.adminUser!.email}`,
          action: 'VOUCHER_CREATED',
          target: v.code,
          detail: `${v.discountPercent}%`,
          ipAddress: extractClientIp(req),
        });
        return v;
      });
      res.status(201).json({ voucher: created, vouchers: listVouchers() });
    } catch {
      res.status(409).json({ error: 'Kode voucher sudah ada.' });
    }
  });

  router.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    res.json({ orders: listAllOrders(200) });
  });

  router.patch('/api/admin/orders/:code', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    const body = (req.body ?? {}) as {
      status?: string;
      deliveryUrl?: string | null;
      action?: string;
    };

    if (body.action === 'verify_midtrans') {
      const order = findOrderByCode(code);
      if (!order) {
        res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
        return;
      }
      const mtStatus = await checkMidtransTransactionStatus(code);
      if (!mtStatus) {
        res.status(404).json({ error: 'Transaksi belum ditemukan di Midtrans API.' });
        return;
      }
      if (isConfirmedMidtransPayment(mtStatus, code, order.totalIdr)) {
        const updated = await withDbLock(() => {
          const u = updateOrderAdmin(code, {
            status: 'PAID',
            paymentMethod: mtStatus.payment_type || 'midtrans',
            paidAt: mtStatus.transaction_time || new Date().toISOString(),
          });
          insertAuditLog({
            actor: `admin:${req.adminUser!.email}`,
            action: 'PAYMENT_VERIFIED_MIDTRANS',
            target: code,
            detail: `status=${mtStatus.transaction_status}`,
            ipAddress: extractClientIp(req),
          });
          return u;
        });
        if (updated && order.status !== 'PAID') {
          void sendAdminOrderPaidEmail(updated);
        }
        res.json({ ok: true, order: updated, midtrans: mtStatus });
        return;
      }
      res.json({ ok: false, order, midtrans: mtStatus });
      return;
    }

    const allowed = new Set([
      'PENDING_PAYMENT',
      'PAID',
      'IN_PRODUCTION',
      'DELIVERED',
      'EXPIRED',
      'FAILED',
    ]);
    if (body.status && !allowed.has(body.status)) {
      res.status(400).json({ error: 'Status pesanan tidak valid.' });
      return;
    }

    const prevOrder = findOrderByCode(code);
    const updated = await withDbLock(() => {
      const u = updateOrderAdmin(code, {
        status: body.status as
          | 'PENDING_PAYMENT'
          | 'PAID'
          | 'IN_PRODUCTION'
          | 'DELIVERED'
          | 'EXPIRED'
          | 'FAILED'
          | undefined,
        deliveryUrl: body.deliveryUrl !== undefined ? (body.deliveryUrl || null) : undefined,
      });
      if (u) {
        insertAuditLog({
          actor: `admin:${req.adminUser!.email}`,
          action: 'ORDER_UPDATED',
          target: code,
          detail: `status=${u.status}${u.deliveryUrl ? ' +deliveryUrl' : ''}`,
          ipAddress: extractClientIp(req),
        });
      }
      return u;
    });

    if (!updated) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    if (prevOrder && prevOrder.status !== 'PAID' && updated.status === 'PAID') {
      void sendAdminOrderPaidEmail(updated);
    }
    if (
      updated.status === 'DELIVERED' &&
      (!prevOrder ||
        prevOrder.status !== 'DELIVERED' ||
        (updated.deliveryUrl && updated.deliveryUrl !== prevOrder.deliveryUrl))
    ) {
      void sendCustomerOrderDeliveredEmail(updated);
    }

    res.json({ ok: true, order: updated });
  });

  // =========================================================================
  // 6. SECURITY EVENTS, IP RESPONSE, DEVICE/ACCOUNT BAN, EFFECTIVENESS, AUDIT
  // =========================================================================
  router.get('/api/admin/security-events', requireAdminAuth, (req, res) => {
    const filterType = typeof req.query.event_type === 'string' ? req.query.event_type.trim() : '';
    const events = listSecurityEvents(200, filterType || undefined);
    res.json({ events });
  });

  router.get('/api/admin/security/ip-control', requireAdminAuth, (_req, res) => {
    const history = listIpControlActions(150);
    const activeBlocks = getCurrentlyBlockedIps();
    const nowMs = Date.now();
    const pendingCount = history.filter(
      (h) => h.status === 'pending' && Date.parse(h.updatedAt) >= nowMs - 3600_000,
    ).length;
    const failureCount = history.filter(
      (h) =>
        (h.status === 'failed' || h.status === 'rejected') &&
        Date.parse(h.updatedAt) >= nowMs - 86_400_000,
    ).length;

    res.json({
      configured: Boolean(getIpControlConfiguration()),
      summary: {
        activeBlocks: activeBlocks.length,
        pendingCount,
        failureCount,
      },
      activeBlocks,
      history,
    });
  });

  router.post('/api/admin/security/ip-control', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    const body = (req.body ?? {}) as { action?: string; ipAddress?: string; reason?: string };
    const action = body.action === 'unblock' ? 'unblock' : body.action === 'block' ? 'block' : null;
    const ipAddress = String(body.ipAddress ?? '').trim();
    const reason = String(body.reason ?? 'Tindakan manual oleh administrator').trim().slice(0, 200);

    if (!action || !isPublicIpv4(ipAddress)) {
      res.status(400).json({ error: 'Hanya IPv4 publik yang valid yang diizinkan.' });
      return;
    }

    const cfg = getIpControlConfiguration();
    if (!cfg) {
      res.status(503).json({
        error: 'Webhook n8n (N8N_IP_CONTROL_WEBHOOK_URL / TOKEN) belum dikonfigurasi.',
      });
      return;
    }

    const alertId = `manual-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const externalId = buildIpControlExternalId(action, alertId);
    const actor = `admin:${req.adminUser!.email}`;

    await withDbLock(() =>
      upsertIpControlAction({
        externalId,
        ipAddress,
        action,
        status: 'pending',
        actor,
        source: 'admin_dashboard',
        reason,
        blockMode: action === 'block' ? 'permanent' : null,
      }),
    );

    try {
      const response = await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Control-Token': cfg.webhookToken,
        },
        body: JSON.stringify({
          action,
          ip_address: ipAddress,
          actor,
          alert_id: alertId,
          reason,
        }),
        signal: AbortSignal.timeout(15_000),
      });

      const responseText = await response.text();
      if (!response.ok) {
        await withDbLock(() =>
          upsertIpControlAction({
            externalId,
            ipAddress,
            action,
            status: 'failed',
            actor,
            source: 'admin_dashboard',
            reason,
            detail: `HTTP ${response.status}: ${responseText.slice(0, 300)}`,
          }),
        );
        res.status(502).json({ error: `n8n menolak perintah (HTTP ${response.status}).` });
        return;
      }

      await withDbLock(() => {
        upsertIpControlAction({
          externalId,
          ipAddress,
          action,
          status: action === 'block' ? 'blocked' : 'unblocked',
          actor,
          source: 'admin_dashboard',
          reason,
          blockMode: action === 'block' ? 'permanent' : null,
          detail: responseText.slice(0, 500),
        });
        insertAuditLog({
          actor,
          action: action === 'block' ? 'MANUAL_IP_BLOCK' : 'MANUAL_IP_UNBLOCK',
          target: ipAddress,
          detail: reason,
          ipAddress: extractClientIp(req),
        });
      });

      res.json({
        ok: true,
        message:
          action === 'block'
            ? `IP ${ipAddress} berhasil diblokir permanen.`
            : `IP ${ipAddress} berhasil dibuka kembali.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi n8n';
      await withDbLock(() =>
        upsertIpControlAction({
          externalId,
          ipAddress,
          action,
          status: 'failed',
          actor,
          source: 'admin_dashboard',
          reason,
          detail: msg.slice(0, 300),
        }),
      );
      res.status(502).json({ error: `Gagal mengirim perintah ke n8n: ${msg}` });
    }
  });

  router.get('/api/admin/security/penalties', requireAdminAuth, (_req, res) => {
    const all = listPenalties(150);
    const nowMs = Date.now();
    const active = all.filter((p) => !p.revokedAt && Date.parse(p.expiresAt) > nowMs);
    res.json({ active, history: all });
  });

  router.post('/api/admin/security/penalties', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    const body = (req.body ?? {}) as { id?: number; action?: string };
    if (body.action !== 'revoke' || typeof body.id !== 'number') {
      res.status(400).json({ error: 'Permintaan revoke penalty tidak valid.' });
      return;
    }
    const actor = `admin:${req.adminUser!.email}`;
    const updated = await withDbLock(() => {
      const p = revokePenaltyById(body.id!, actor);
      if (p) {
        insertAuditLog({
          actor,
          action: 'PENALTY_REVOKED',
          target: `${p.targetType}:${p.targetRef}`,
          detail: p.reason,
          ipAddress: extractClientIp(req),
        });
      }
      return p;
    });
    if (!updated) {
      res.status(404).json({ error: 'Penalty tidak ditemukan.' });
      return;
    }
    res.json({ ok: true, penalty: updated });
  });

  router.get('/api/admin/effectiveness', requireAdminAuth, (req, res) => {
    const version = typeof req.query.version === 'string' && req.query.version.trim()
      ? req.query.version.trim()
      : 'V1';
    const format = typeof req.query.format === 'string' ? req.query.format : 'json';

    const runs = listEffectivenessRuns(version);
    const alertRecs = listWazuhAlertRecords(1000);
    const ipActs = listIpControlActions(1000);

    const alertInputs: AlertInput[] = alertRecs.map((a) => ({
      alertId: a.alertId,
      ruleId: a.ruleId,
      sourceIp: a.sourceIp,
      eventAt: a.eventAt ? new Date(a.eventAt) : null,
      alertAt: new Date(a.alertAt),
      telegramOk: a.telegramOk,
      notifiedAt: a.notifiedAt ? new Date(a.notifiedAt) : null,
    }));

    const blockInputs: BlockInput[] = ipActs.map((b) => ({
      ipAddress: b.ipAddress,
      action: b.action,
      status: b.status,
      createdAt: new Date(b.createdAt),
      completedAt: b.completedAt ? new Date(b.completedAt) : null,
    }));

    const now = new Date();
    const evaluated = runs.map((r) => {
      const input: RunInput = {
        id: r.id,
        scenario: r.scenario,
        label: r.label,
        testerIp: r.testerIp,
        startedAt: new Date(r.startedAt),
        endedAt: r.endedAt ? new Date(r.endedAt) : null,
        dashboardMatch: r.dashboardMatch,
      };
      return { run: r, eval: evaluateRun(input, alertInputs, blockInputs, now) };
    });

    if (format === 'csv') {
      const header = [
        'id',
        'version',
        'scenario',
        'label',
        'tester_ip',
        'started_at',
        'ended_at',
        'classification',
        'rule_id',
        'telegram_ok',
        'block_ok',
        'dashboard_match',
        'mttd_sec',
        'mttr_sec',
        'notif_sec',
        'note',
      ].join(',');
      const csvRows = evaluated.map(({ run, eval: ev }) =>
        [
          run.id,
          run.version,
          run.scenario,
          run.label,
          run.testerIp ?? '',
          run.startedAt,
          run.endedAt ?? '',
          ev.classification,
          ev.alert?.ruleId ?? '',
          ev.notifRequired ? (ev.notifOk ? 'true' : 'false') : '-',
          ev.blockRequired ? (ev.blockOk ? 'true' : 'false') : '-',
          run.dashboardMatch === null ? '-' : run.dashboardMatch ? 'true' : 'false',
          ev.detectionSeconds ?? '',
          ev.responseSeconds ?? '',
          ev.notificationSeconds ?? '',
          `"${run.note.replace(/"/g, '""')}"`,
        ].join(','),
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="laporan-efektivitas-serupai-${version}.csv"`,
      );
      res.send([header, ...csvRows].join('\n'));
      return;
    }

    const byScenario = SCENARIOS.map((sc) =>
      summarize(
        sc.id,
        evaluated.filter((e) => e.run.scenario === sc.id).map((e) => e.eval),
      ),
    );
    const total = summarize(
      'TOTAL',
      evaluated.map((e) => e.eval),
    );

    res.json({
      version,
      versions: listEffectivenessVersions(),
      scenarios: SCENARIOS,
      total,
      byScenario,
      runs: evaluated.map(({ run, eval: ev }) => ({
        ...run,
        classification: ev.classification,
        ruleId: ev.alert?.ruleId ?? null,
        telegramOk: ev.notifRequired ? ev.notifOk : null,
        blockOk: ev.blockRequired ? ev.blockOk : null,
        detectionSeconds: ev.detectionSeconds,
        responseSeconds: ev.responseSeconds,
        notificationSeconds: ev.notificationSeconds,
      })),
    });
  });

  router.post('/api/admin/effectiveness', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
    const body = (req.body ?? {}) as {
      action?: string;
      id?: string;
      version?: string;
      scenario?: string;
      testerIp?: string;
      note?: string;
      dashboardMatch?: boolean | null;
    };

    if (body.action === 'start') {
      const sc = scenarioById(String(body.scenario ?? ''));
      if (!sc) {
        res.status(400).json({ error: 'Skenario tidak valid.' });
        return;
      }
      const version = String(body.version ?? 'V1').trim().slice(0, 20) || 'V1';
      const testerIp = String(body.testerIp ?? '').trim() || null;
      const note = String(body.note ?? '').trim().slice(0, 200);
      const created = await withDbLock(() =>
        createEffectivenessRun({
          version,
          scenario: sc.id,
          label: labelFor(sc.id),
          testerIp,
          note,
        }),
      );
      res.status(201).json({ ok: true, run: created });
      return;
    }

    if (body.action === 'finish' && body.id) {
      const updated = await withDbLock(() =>
        updateEffectivenessRun(body.id!, { endedAt: new Date().toISOString() }),
      );
      if (!updated) {
        res.status(404).json({ error: 'Percobaan tidak ditemukan.' });
        return;
      }
      res.json({ ok: true, run: updated });
      return;
    }

    if (body.action === 'dashboard_match' && body.id) {
      const updated = await withDbLock(() =>
        updateEffectivenessRun(body.id!, {
          dashboardMatch: body.dashboardMatch === undefined ? null : body.dashboardMatch,
        }),
      );
      if (!updated) {
        res.status(404).json({ error: 'Percobaan tidak ditemukan.' });
        return;
      }
      res.json({ ok: true, run: updated });
      return;
    }

    if (body.action === 'delete' && body.id) {
      await withDbLock(() => deleteEffectivenessRun(body.id!));
      res.json({ ok: true });
      return;
    }

    res.status(400).json({ error: 'Aksi efektivitas tidak dikenal.' });
  });

  router.get('/api/admin/audit-logs', requireAdminAuth, (_req, res) => {
    res.json({ logs: listAuditLogs(200) });
  });

  return router;
}
