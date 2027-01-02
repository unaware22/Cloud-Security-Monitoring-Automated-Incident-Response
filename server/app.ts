import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import {
  DURATIONS,
  ORDER_ADDONS,
  SERVICE_CATALOG,
  TURNAROUND_HOURS,
  TURNAROUND_LABEL,
} from '../shared/catalog.js';
import { config } from './config.js';
import {
  DUMMY_PASSWORD_HASH,
  constantTimeEqualText,
  generateOrderCode,
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from './crypto.js';
import {
  ORDER_PAYMENT_TTL_MS,
  countPendingOrdersByUserId,
  createVerifiedReviewAtomic,
  deleteSessionById,
  findActiveSessionByTokenHash,
  findOrderByCode,
  findUserByEmail,
  findUserByGoogleSub,
  insertOrder,
  insertSession,
  insertUser,
  linkGoogleSubToUser,
  listOrdersByUserId,
  listPublicReviews,
  recordWebhookAndAdvanceOrder,
  withDbLock,
  type StoredOrder,
  type StoredSession,
  type StoredUser,
} from './db.js';
import {
  GOOGLE_OAUTH_COOKIE_NAME,
  buildGoogleAuthorizationRequest,
  exchangeCodeAndVerifyGoogleIdToken,
  verifySignedOauthCookie,
} from './googleAuth.js';
import { PricingError, computeAuthoritativeQuote } from './pricing.js';
import { emitSecurityEvent, extractClientIp } from './telemetry.js';
import {
  createOrderSchema,
  createReviewSchema,
  loginSchema,
  orderCodeOnlySchema,
  registerSchema,
  reviewQuerySchema,
  xenditWebhookSchema,
} from './validation.js';
import { createPaymentInvoice, verifyInvoiceWithXenditApi } from './xendit.js';
import { createMidtransSnapTransaction } from './midtrans.js';
import { sendAdminOrderPaidEmail, verifyEmailDomainDeliverable } from './email.js';
import { inspectQueryString } from './queryInspection.js';
import { getTurnstileConfigurationStatus, verifyTurnstileToken } from './turnstile.js';
import {
  DEVICE_BAN_DURATION_MS,
  DEVICE_COOKIE_MAX_AGE_SECONDS,
  DEVICE_COOKIE_NAME,
  accountReference,
  deviceReference,
  issueDeviceCookie,
  verifyDeviceCookie,
} from './deviceAuth.js';
import {
  ensureSecurityTablesSync,
  findActivePenalty,
  findVoucherByCode,
  hasUserRedeemedVoucher,
  recordPenaltyRejection,
  recordVoucherRedemption,
  registerSecurityDbModule,
  upsertPenalty,
} from './securityDb.js';
import { createSecurityAndAdminRouter } from './adminRoutes.js';

const SESSION_COOKIE_NAME = 'serupai_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_ORDERS_PER_USER = 3;
const LOGIN_LOCKOUT_THRESHOLD = 5;
const LOGIN_LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOCKOUT_ENTRIES = 10_000;

interface AuthedRequest extends Request {
  authSession?: StoredSession;
  authUser?: StoredUser;
  deviceId?: string | null;
  deviceRef?: string | null;
}

interface LoginFailureRecord {
  failures: number;
  firstAt: number;
  lockedUntil: number;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = Object.create(null) as Record<string, string>;
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key && !(key in out)) {
      out[key] = val;
    }
  }
  return out;
}

function appendSetCookie(res: Response, cookieLine: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieLine);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieLine]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieLine]);
  }
}

function prependSetCookie(res: Response, cookieLine: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieLine);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [cookieLine, ...existing]);
  } else {
    res.setHeader('Set-Cookie', [cookieLine, String(existing)]);
  }
}

function isSecureCookieMode(): boolean {
  return config.isProduction || config.publicBaseUrl.startsWith('https://');
}

function setSessionCookie(res: Response, rawToken: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const secureFlag = isSecureCookieMode() ? '; Secure' : '';
  prependSetCookie(
    res,
    `${SESSION_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secureFlag}`,
  );
}

function clearSessionCookie(res: Response): void {
  const secureFlag = isSecureCookieMode() ? '; Secure' : '';
  appendSetCookie(
    res,
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
  );
}

function setGoogleOauthCookie(res: Response, signedValue: string, maxAgeSec: number): void {
  const secureFlag = isSecureCookieMode() ? '; Secure' : '';
  appendSetCookie(
    res,
    `${GOOGLE_OAUTH_COOKIE_NAME}=${signedValue}; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secureFlag}`,
  );
}

function clearGoogleOauthCookie(res: Response): void {
  const secureFlag = isSecureCookieMode() ? '; Secure' : '';
  appendSetCookie(
    res,
    `${GOOGLE_OAUTH_COOKIE_NAME}=; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
  );
}

function toSafeUserView(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    whatsapp: user.whatsapp,
    authProvider: user.authProvider,
    createdAt: user.createdAt,
  };
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  return `${local.slice(0, Math.min(2, local.length))}***@${domain}`;
}

function toOrderReceiptView(order: StoredOrder) {
  const isPaid =
    order.status === 'PAID' || order.status === 'IN_PRODUCTION' || order.status === 'DELIVERED';
  const createdMs = Date.parse(order.createdAt);
  const expiresAt = Number.isFinite(createdMs)
    ? new Date(createdMs + ORDER_PAYMENT_TTL_MS).toISOString()
    : null;
  return {
    orderCode: order.orderCode,
    status: order.status,
    paymentMode: order.paymentMode,
    paymentProvider: order.paymentProvider,
    paymentMethod: order.paymentMethod,
    xenditInvoiceId: order.xenditInvoiceId,
    xenditInvoiceUrl: order.xenditInvoiceUrl,
    midtransToken: order.midtransToken,
    midtransRedirectUrl: order.midtransRedirectUrl,
    paymentUrl: order.midtransRedirectUrl ?? order.xenditInvoiceUrl,
    voucherCode: order.voucherCode,
    discountIdr: order.discountIdr,
    deliveryUrl: order.deliveryUrl,
    customerName: order.customerName,
    customerEmailMasked: maskEmail(order.customerEmail),
    items: order.items,
    addons: order.addons,
    serviceSummary: order.serviceSummary,
    subtotalIdr: order.subtotalIdr,
    addonsTotalIdr: order.addonsTotalIdr,
    totalIdr: order.totalIdr,
    currency: order.currency,
    turnaroundHours: order.turnaroundHours,
    turnaroundLabel: TURNAROUND_LABEL,
    paidAt: order.paidAt,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    expiresAt,
    reviewSubmitted: order.reviewSubmitted,
    canSubmitReview: isPaid && !order.reviewSubmitted,
    createdAt: order.createdAt,
  };
}

function requireJsonContentType(req: Request, res: Response, next: NextFunction): void {
  if (!req.is('application/json')) {
    res.status(415).json({ error: 'Content-Type harus application/json.' });
    return;
  }
  next();
}

function verifyAllowedOriginIfPresent(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (origin && origin !== config.appOrigin && origin !== config.publicBaseUrl) {
    emitSecurityEvent({
      event: 'origin_violation',
      severity: 'high',
      req,
      statusCode: 403,
      reason: 'DISALLOWED_ORIGIN',
      meta: { origin },
    });
    res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
    return;
  }
  next();
}

function resolveSession(req: AuthedRequest): { session: StoredSession; user: StoredUser } | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 24 || rawToken.length > 128) return null;
  const found = findActiveSessionByTokenHash(sha256Hex(rawToken));
  if (!found) return null;
  req.authSession = found.session;
  req.authUser = found.user;
  return found;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const found = resolveSession(req);
  if (!found) {
    res.status(401).json({ error: 'Silakan masuk ke akun kamu terlebih dahulu.' });
    return;
  }
  if (req.path !== '/api/auth/logout') {
    const acctRef = accountReference(found.user.email);
    const activeAcctBan = findActivePenalty('account', acctRef);
    if (activeAcctBan) {
      const clientIp = extractClientIp(req);
      await withDbLock(() => recordPenaltyRejection(activeAcctBan.id, clientIp));
      emitSecurityEvent({
        event: 'banned_account_request',
        severity: 'high',
        req,
        statusCode: 403,
        userId: found.user.id,
        deviceRef: req.deviceRef ?? null,
        accountRef: acctRef,
        payloadSnippet: `reason=${activeAcctBan.reason}`,
      });
      res.status(403).json({
        error: 'Akun ini dibatasi sementara karena aktivitas mencurigakan.',
      });
      return;
    }
  }
  next();
}

// Constant-time session-bound CSRF token verification for every cookie-authenticated mutation
function requireCsrf(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = req.authSession;
  if (!session) {
    res.status(401).json({ error: 'Silakan masuk ke akun kamu terlebih dahulu.' });
    return;
  }
  const headerToken = req.headers['x-csrf-token'];
  if (
    typeof headerToken !== 'string' ||
    headerToken.length === 0 ||
    !constantTimeEqualText(headerToken, session.csrfToken)
  ) {
    emitSecurityEvent({
      event: 'csrf_violation',
      severity: 'high',
      req,
      statusCode: 403,
      userId: req.authUser?.id ?? null,
      reason: 'INVALID_OR_MISSING_CSRF_TOKEN',
    });
    res.status(403).json({ error: 'Token keamanan sesi tidak valid. Muat ulang halaman lalu coba lagi.' });
    return;
  }
  next();
}

export function createApp(): express.Express {
  registerSecurityDbModule();
  ensureSecurityTablesSync();
  const app = express();
  const loginFailures = new Map<string, LoginFailureRecord>();
  const ipDistinctFailedEmails = new Map<string, { emails: Set<string>; firstAt: number }>();
  const bolaMissCounter = new Map<string, { count: number; firstAt: number }>();
  const botOrderMissCounter = new Map<string, { count: number; firstAt: number }>();

  function getLockoutKey(req: Request, canonicalEmail: string): string {
    return `${req.ip ?? 'unknown'}|${sha256Hex(canonicalEmail).slice(0, 16)}`;
  }

  function isLoginLocked(key: string): boolean {
    const rec = loginFailures.get(key);
    if (!rec) return false;
    const now = Date.now();
    if (rec.lockedUntil > now) return true;
    if (now - rec.firstAt > LOGIN_LOCKOUT_WINDOW_MS) {
      loginFailures.delete(key);
    }
    return false;
  }

  function recordLoginFailure(req: Request, key: string): boolean {
    const now = Date.now();
    if (loginFailures.size >= MAX_LOCKOUT_ENTRIES) {
      for (const [k, v] of loginFailures.entries()) {
        if (now - v.firstAt > LOGIN_LOCKOUT_WINDOW_MS && v.lockedUntil <= now) {
          loginFailures.delete(k);
        }
      }
      if (loginFailures.size >= MAX_LOCKOUT_ENTRIES) {
        loginFailures.clear();
      }
    }
    const existing = loginFailures.get(key);
    if (!existing || now - existing.firstAt > LOGIN_LOCKOUT_WINDOW_MS) {
      loginFailures.set(key, { failures: 1, firstAt: now, lockedUntil: 0 });
      return false;
    }
    existing.failures += 1;
    if (existing.failures >= LOGIN_LOCKOUT_THRESHOLD) {
      existing.lockedUntil = now + LOGIN_LOCKOUT_WINDOW_MS;
      emitSecurityEvent({
        event: 'auth_bruteforce_detected',
        severity: 'high',
        req,
        statusCode: 429,
        reason: 'CONSECUTIVE_LOGIN_FAILURES',
        meta: { failures: existing.failures },
      });
      return true;
    }
    return false;
  }

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            'https://challenges.cloudflare.com',
            'https://app.sandbox.midtrans.com',
            'https://app.midtrans.com',
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          mediaSrc: ["'self'", 'blob:'],
          frameSrc: [
            "'self'",
            'https://challenges.cloudflare.com',
            'https://app.sandbox.midtrans.com',
            'https://app.midtrans.com',
          ],
          connectSrc: [
            "'self'",
            'https://challenges.cloudflare.com',
            'https://app.sandbox.midtrans.com',
            'https://app.midtrans.com',
          ],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      frameguard: { action: 'deny' },
      noSniff: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );

  // Strict explicit-origin CORS allowing same-origin credentials ONLY for configured origin
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (origin === config.appOrigin || origin === config.publicBaseUrl) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      credentials: true,
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: '32kb', strict: true }));

  // --- Device identity (sv_did), device ban enforcement (111102), & SQLi/XSS query inspection (110100/110800) ---
  app.use(async (req: AuthedRequest, res, next) => {
    const cookies = parseCookies(req.headers.cookie);
    let deviceId = verifyDeviceCookie(cookies[DEVICE_COOKIE_NAME]);
    const hasExistingCookie = Boolean(deviceId);
    if (!deviceId) {
      const issued = issueDeviceCookie();
      deviceId = issued.deviceId;
      const fwdProto = String(req.headers['x-forwarded-proto'] ?? '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      const secure =
        isSecureCookieMode() || fwdProto === 'https' || req.secure ? '; Secure' : '';
      appendSetCookie(
        res,
        `${DEVICE_COOKIE_NAME}=${issued.cookieValue}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DEVICE_COOKIE_MAX_AGE_SECONDS}${secure}`,
      );
    }
    const devRef = deviceReference(deviceId);
    req.deviceId = deviceId;
    req.deviceRef = devRef;

    const p = req.path;
    const isExemptFromBan =
      p.startsWith('/api/admin') ||
      p.startsWith('/api/internal') ||
      p.startsWith('/api/payments/midtrans/webhook') ||
      p.startsWith('/api/webhooks/xendit') ||
      p === '/api/health' ||
      p === '/favicon.ico' ||
      p.startsWith('/media/serupai-icon') ||
      p.startsWith('/media/favicon') ||
      p.startsWith('/admin') ||
      p.startsWith('/assets/');

    // Enforce active device ban on public storefront & customer endpoints
    if (!isExemptFromBan && hasExistingCookie) {
      const activeBan = findActivePenalty('device', devRef);
      if (activeBan) {
        const clientIp = extractClientIp(req);
        await withDbLock(() => recordPenaltyRejection(activeBan.id, clientIp));
        if (clientIp !== activeBan.initialIp) {
          emitSecurityEvent({
            event: 'banned_device_request',
            severity: 'critical',
            req,
            statusCode: 403,
            deviceRef: devRef,
            payloadSnippet: `initial_ip=${activeBan.initialIp} new_ip=${clientIp} reason=${activeBan.reason}`,
          });
        }
        res.status(403).json({
          error: 'Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan.',
        });
        return;
      }
    }

    // Inspect query string for SQLi (S01 / 110100) and XSS (S08 / 110800)
    const isExemptFromQueryScan =
      p.startsWith('/api/admin') ||
      p.startsWith('/api/internal') ||
      p.startsWith('/api/auth/google/callback');
    const qIdx = req.originalUrl.indexOf('?');
    if (!isExemptFromQueryScan && qIdx >= 0) {
      const rawSearch = req.originalUrl.slice(qIdx);
      const attack = inspectQueryString(rawSearch);
      if (attack) {
        const clientIp = extractClientIp(req);
        emitSecurityEvent({
          event: attack,
          severity: 'critical',
          req,
          statusCode: 400,
          deviceRef: devRef,
          payloadSnippet: rawSearch.slice(0, 180),
        });
        const { isNew } = await withDbLock(() =>
          upsertPenalty({
            targetType: 'device',
            targetRef: devRef,
            reason: attack,
            initialIp: clientIp,
            durationMs: DEVICE_BAN_DURATION_MS,
          }),
        );
        if (isNew) {
          emitSecurityEvent({
            event: 'device_banned',
            severity: 'high',
            req,
            statusCode: 403,
            deviceRef: devRef,
            payloadSnippet: `reason=${attack}`,
          });
        }
        res.status(400).json({
          error: 'Permintaan ditolak karena terindikasi pola serangan keamanan.',
        });
        return;
      }
    }

    next();
  });

  // Mount Admin Portal, n8n Workflow 1/2 internal routes, Midtrans webhook, and S10 reset endpoints
  app.use(createSecurityAndAdminRouter());

  const createRateLimitHandler =
    (scope: string, errorMessage: string) => (req: Request, res: Response) => {
      emitSecurityEvent({
        event: 'rate_limit_exceeded',
        severity: 'medium',
        req,
        statusCode: 429,
        reason: `RATE_LIMIT_${scope.toUpperCase()}`,
      });
      res.status(429).json({ error: errorMessage });
    };

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 25,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: createRateLimitHandler(
      'auth',
      'Terlalu banyak percobaan login/daftar. Coba beberapa menit lagi.',
    ),
  });

  const ordersLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 25,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: createRateLimitHandler(
      'orders',
      'Terlalu banyak permintaan order. Coba lagi beberapa menit lagi.',
    ),
  });

  const reviewsLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: createRateLimitHandler(
      'reviews',
      'Terlalu banyak percobaan kirim ulasan. Tunggu beberapa menit.',
    ),
  });

  const webhookLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => {
      const tokenHeader = req.headers['x-callback-token'];
      const isAuthWebhook =
        Boolean(config.xenditWebhookToken) &&
        typeof tokenHeader === 'string' &&
        tokenHeader.length > 0 &&
        constantTimeEqualText(tokenHeader, config.xenditWebhookToken);
      return `${req.ip ?? 'unknown'}:${isAuthWebhook ? 'xendit_auth' : 'unauth'}`;
    },
    handler: createRateLimitHandler('webhook', 'Rate limit exceeded'),
  });

  // --- Public health & catalog ---
  app.get('/api/health', (_req, res) => {
    const ts = getTurnstileConfigurationStatus();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      paymentMode: config.paymentMode,
      googleAuthEnabled: config.googleAuthEnabled,
      turnstileSiteKey: ts.enabled ? ts.siteKey : '',
      turnaroundHours: TURNAROUND_HOURS,
      turnaroundLabel: TURNAROUND_LABEL,
    });
  });

  app.get('/api/catalog', (_req, res) => {
    const ts = getTurnstileConfigurationStatus();
    res.json({
      services: SERVICE_CATALOG,
      addons: ORDER_ADDONS,
      durations: DURATIONS,
      turnaroundHours: TURNAROUND_HOURS,
      turnaroundLabel: TURNAROUND_LABEL,
      paymentMode: config.paymentMode,
      googleAuthEnabled: config.googleAuthEnabled,
      turnstileSiteKey: ts.enabled ? ts.siteKey : '',
    });
  });

  // --- Auth endpoints (Register / Login / Google OAuth 2.0 + PKCE + OIDC / Me / Logout) ---
  app.post('/api/auth/register', authLimiter, verifyAllowedOriginIfPresent, requireJsonContentType, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message ?? 'Data pendaftaran tidak valid.' });
      return;
    }

    const existing = findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk ke akun kamu.' });
      return;
    }

    const emailCheck = await verifyEmailDomainDeliverable(parsed.data.email);
    if (!emailCheck.ok) {
      res.status(400).json({ error: emailCheck.reason ?? 'Alamat email tidak dapat diverifikasi.' });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const oldSession = resolveSession(req as AuthedRequest);
    const rawSessionToken = generateSecureToken(32);
    const csrfToken = generateSecureToken(32);

    const { user } = await withDbLock(() => {
      if (findUserByEmail(parsed.data.email)) {
        throw new Error('EMAIL_EXISTS');
      }
      if (oldSession) {
        deleteSessionById(oldSession.session.id);
      }
      const createdUser = insertUser({
        email: parsed.data.email,
        name: parsed.data.name,
        whatsapp: parsed.data.whatsapp,
        passwordHash,
        authProvider: 'local',
      });
      insertSession({
        tokenHash: sha256Hex(rawSessionToken),
        userId: createdUser.id,
        csrfToken,
        ttlMs: SESSION_TTL_MS,
      });
      return { user: createdUser };
    }).catch((err: unknown) => {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        return { user: null };
      }
      throw err;
    });

    if (!user) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk ke akun kamu.' });
      return;
    }

    emitSecurityEvent({
      event: 'auth_register_success',
      severity: 'info',
      req,
      statusCode: 201,
      userId: user.id,
    });

    setSessionCookie(res, rawSessionToken);
    res.status(201).json({
      user: toSafeUserView(user),
      csrfToken,
      orders: [],
      googleAuthEnabled: config.googleAuthEnabled,
    });
  });

  app.post('/api/auth/login', authLimiter, verifyAllowedOriginIfPresent, requireJsonContentType, async (req: AuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Email atau password salah.' });
      return;
    }

    const clientIp = extractClientIp(req);
    const acctRef = accountReference(parsed.data.email);

    // Enforce Cloudflare Turnstile when configured (S03/S04 scripted login detection: 110304 -> 110306 / 110402)
    const tsStatus = getTurnstileConfigurationStatus();
    if (tsStatus.enabled) {
      const verify = await verifyTurnstileToken(parsed.data.turnstileToken ?? '', clientIp, ['login', 'user_login']);
      if (!verify.success) {
        emitSecurityEvent({
          event: 'user_login_bot_attempt',
          severity: 'high',
          req,
          statusCode: 403,
          deviceRef: req.deviceRef ?? null,
          accountRef: acctRef,
          payloadSnippet: `turnstile_failed=${verify.errorCodes.join(',')}`,
        });
        res.status(403).json({
          error: 'Verifikasi Cloudflare Turnstile diperlukan untuk masuk.',
        });
        return;
      }
    }

    // Account ban check (rule 111103)
    const activeAcctBan = findActivePenalty('account', acctRef);
    if (activeAcctBan) {
      await withDbLock(() => recordPenaltyRejection(activeAcctBan.id, clientIp));
      emitSecurityEvent({
        event: 'banned_account_request',
        severity: 'high',
        req,
        statusCode: 403,
        deviceRef: req.deviceRef ?? null,
        accountRef: acctRef,
        payloadSnippet: `reason=${activeAcctBan.reason}`,
      });
      res.status(403).json({
        error: 'Akun ini dibatasi sementara karena aktivitas mencurigakan.',
      });
      return;
    }

    const lockKey = getLockoutKey(req, parsed.data.email);
    if (isLoginLocked(lockKey)) {
      emitSecurityEvent({
        event: 'auth_bruteforce_detected',
        severity: 'high',
        req,
        statusCode: 429,
        deviceRef: req.deviceRef ?? null,
        accountRef: acctRef,
        reason: 'ACCOUNT_LOCKED_WINDOW',
      });
      res.status(429).json({
        error: 'Terlalu banyak percobaan login gagal. Tunggu 15 menit lalu coba lagi.',
      });
      return;
    }

    const user = findUserByEmail(parsed.data.email);
    const targetHash = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
    const valid = await verifyPassword(parsed.data.password, targetHash);

    if (!user || !valid) {
      const justLocked = recordLoginFailure(req, lockKey);
      // Track distinct emails failing from one IP (credential stuffing S04 -> 110400)
      const nowMs = Date.now();
      const ipRec = ipDistinctFailedEmails.get(clientIp);
      if (!ipRec || nowMs - ipRec.firstAt > 15 * 60 * 1000) {
        ipDistinctFailedEmails.set(clientIp, { emails: new Set([acctRef]), firstAt: nowMs });
      } else {
        ipRec.emails.add(acctRef);
        if (ipRec.emails.size === 5) {
          emitSecurityEvent({
            event: 'credential_stuffing_attempt',
            severity: 'high',
            req,
            statusCode: 429,
            deviceRef: req.deviceRef ?? null,
            accountRef: acctRef,
            payloadSnippet: `distinct_accounts=${ipRec.emails.size}`,
          });
        }
      }
      emitSecurityEvent({
        event: 'auth_login_failed',
        severity: justLocked ? 'high' : 'medium',
        req,
        statusCode: justLocked ? 429 : 401,
        userId: user?.id ?? null,
        deviceRef: req.deviceRef ?? null,
        accountRef: acctRef,
        reason: 'INVALID_CREDENTIALS',
      });
      if (justLocked) {
        res.status(429).json({
          error: 'Terlalu banyak percobaan login gagal. Tunggu 15 menit lalu coba lagi.',
        });
        return;
      }
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    loginFailures.delete(lockKey);

    // Rotate any existing session cookie on login (prevents session fixation)
    const oldSession = resolveSession(req as AuthedRequest);
    const rawSessionToken = generateSecureToken(32);
    const csrfToken = generateSecureToken(32);

    await withDbLock(() => {
      if (oldSession) {
        deleteSessionById(oldSession.session.id);
      }
      insertSession({
        tokenHash: sha256Hex(rawSessionToken),
        userId: user.id,
        csrfToken,
        ttlMs: SESSION_TTL_MS,
      });
    });

    emitSecurityEvent({
      event: 'auth_login_success',
      severity: 'info',
      req,
      statusCode: 200,
      userId: user.id,
    });

    const userOrders = listOrdersByUserId(user.id).map(toOrderReceiptView);
    setSessionCookie(res, rawSessionToken);
    res.json({
      user: toSafeUserView(user),
      csrfToken,
      orders: userOrders,
      googleAuthEnabled: config.googleAuthEnabled,
    });
  });

  // --- Google OAuth 2.0 + PKCE (S256) + OIDC RS256 JWKS Verification ---
  app.get('/api/auth/google/start', authLimiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!config.googleAuthEnabled) {
      if (req.accepts(['html', 'json']) === 'html') {
        res.redirect(302, `${config.appOrigin}/?auth_error=google_not_configured`);
        return;
      }
      res.status(503).json({
        error: 'Login Google belum dikonfigurasi di server (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).',
      });
      return;
    }

    const { authorizationUrl, signedCookieValue, maxAgeSec } = buildGoogleAuthorizationRequest();
    setGoogleOauthCookie(res, signedCookieValue, maxAgeSec);
    res.redirect(302, authorizationUrl);
  });

  app.get('/api/auth/google/callback', authLimiter, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    // Immediately invalidate single-use OAuth transaction cookie
    clearGoogleOauthCookie(res);

    if (!config.googleAuthEnabled) {
      res.status(503).json({ error: 'Login Google belum dikonfigurasi di server.' });
      return;
    }

    const rawError = typeof req.query.error === 'string' ? req.query.error : '';
    if (rawError) {
      emitSecurityEvent({
        event: 'auth_google_callback_rejected',
        severity: 'low',
        req,
        statusCode: 302,
        reason: `GOOGLE_OAUTH_ERROR_${rawError.slice(0, 32)}`,
      });
      res.redirect(302, `${config.appOrigin}/?auth_error=google_cancelled`);
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    const queryState = typeof req.query.state === 'string' ? req.query.state : undefined;
    const queryCode = typeof req.query.code === 'string' ? req.query.code : undefined;

    const txCheck = verifySignedOauthCookie(cookies[GOOGLE_OAUTH_COOKIE_NAME], queryState);
    if (!txCheck.ok) {
      emitSecurityEvent({
        event: 'auth_google_callback_rejected',
        severity: 'high',
        req,
        statusCode: 403,
        reason: `OAUTH_STATE_${txCheck.reason}`,
      });
      res.status(403).json({ error: 'Sesi verifikasi Google tidak valid atau kedaluwarsa.' });
      return;
    }

    if (!queryCode || queryCode.length < 12 || queryCode.length > 512) {
      emitSecurityEvent({
        event: 'auth_google_callback_rejected',
        severity: 'high',
        req,
        statusCode: 400,
        reason: 'OAUTH_MISSING_CODE',
      });
      res.status(400).json({ error: 'Kode otorisasi Google tidak valid.' });
      return;
    }

    try {
      const identity = await exchangeCodeAndVerifyGoogleIdToken({
        code: queryCode,
        codeVerifier: txCheck.tx.codeVerifier,
        expectedNonce: txCheck.tx.nonce,
      });

      const oldSession = resolveSession(req as AuthedRequest);
      const rawSessionToken = generateSecureToken(32);
      const csrfToken = generateSecureToken(32);
      const unguessableHash = await hashPassword(generateSecureToken(48));

      const linkedUser = await withDbLock(() => {
        let account = findUserByGoogleSub(identity.sub);
        if (!account) {
          const existingByEmail = findUserByEmail(identity.email);
          if (existingByEmail) {
            if (existingByEmail.googleSub && existingByEmail.googleSub !== identity.sub) {
              throw new Error('GOOGLE_SUB_CONFLICT');
            }
            account = linkGoogleSubToUser(existingByEmail.id, identity.sub);
          } else {
            account = insertUser({
              email: identity.email,
              name: identity.name,
              whatsapp: '',
              passwordHash: unguessableHash,
              googleSub: identity.sub,
              authProvider: 'google',
            });
          }
        }
        if (!account) throw new Error('GOOGLE_ACCOUNT_FAILED');

        if (oldSession) {
          deleteSessionById(oldSession.session.id);
        }
        insertSession({
          tokenHash: sha256Hex(rawSessionToken),
          userId: account.id,
          csrfToken,
          ttlMs: SESSION_TTL_MS,
        });
        return account;
      });

      emitSecurityEvent({
        event: 'auth_google_login_success',
        severity: 'info',
        req,
        statusCode: 302,
        userId: linkedUser.id,
      });

      setSessionCookie(res, rawSessionToken);
      res.redirect(302, `${config.appOrigin}/?auth=google_ok`);
    } catch (err) {
      const reason = err instanceof Error ? err.message.slice(0, 64) : 'GOOGLE_VERIFY_FAILED';
      emitSecurityEvent({
        event: 'auth_google_callback_rejected',
        severity: 'high',
        req,
        statusCode: 403,
        reason,
      });
      if (req.accepts(['html', 'json']) === 'html') {
        res.redirect(302, `${config.appOrigin}/?auth_error=google_failed`);
        return;
      }
      res.status(403).json({ error: 'Verifikasi akun Google gagal.' });
    }
  });

  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    const ts = getTurnstileConfigurationStatus();
    res.setHeader('Cache-Control', 'no-store');
    const found = resolveSession(req);
    if (!found) {
      res.json({
        user: null,
        csrfToken: null,
        orders: [],
        googleAuthEnabled: config.googleAuthEnabled,
        turnstileSiteKey: ts.enabled ? ts.siteKey : '',
      });
      return;
    }
    const orders = listOrdersByUserId(found.user.id).map(toOrderReceiptView);
    res.json({
      user: toSafeUserView(found.user),
      csrfToken: found.session.csrfToken,
      orders,
      googleAuthEnabled: config.googleAuthEnabled,
      turnstileSiteKey: ts.enabled ? ts.siteKey : '',
    });
  });

  app.post(
    '/api/auth/logout',
    verifyAllowedOriginIfPresent,
    requireAuth,
    requireCsrf,
    async (req: AuthedRequest, res) => {
      res.setHeader('Cache-Control', 'no-store');
      if (req.authSession) {
        const sid = req.authSession.id;
        await withDbLock(() => deleteSessionById(sid));
      }
      emitSecurityEvent({
        event: 'auth_logout',
        severity: 'info',
        req,
        statusCode: 200,
        userId: req.authUser?.id ?? null,
      });
      clearSessionCookie(res);
      res.json({ ok: true });
    },
  );

  // --- Orders (Authenticated, Account-Bound, Anti-Tampering & Anti-Spam Cap!) ---
  app.get('/api/orders/mine', requireAuth, (req: AuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orders = listOrdersByUserId(req.authUser!.id).map(toOrderReceiptView);
    res.json({ orders });
  });

  // Single-order lookup enforcing strict ownership (S05 BOLA -> rule 110500 / 110501 + device/account ban)
  app.get('/api/user/orders/:orderCode', requireAuth, async (req: AuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const code = String(req.params.orderCode ?? '').trim().toUpperCase();
    const order = findOrderByCode(code);
    if (!order || order.userId !== req.authUser!.id) {
      const clientIp = extractClientIp(req);
      const acctRef = accountReference(req.authUser!.email);
      emitSecurityEvent({
        event: 'unauthorized_object_access_attempt',
        severity: 'high',
        req,
        statusCode: 404,
        userId: req.authUser!.id,
        orderCode: code,
        deviceRef: req.deviceRef ?? null,
        accountRef: acctRef,
        payloadSnippet: `target_order=${code}`,
      });
      const key = `${clientIp}:${acctRef}`;
      const nowMs = Date.now();
      const rec = bolaMissCounter.get(key);
      const count = !rec || nowMs - rec.firstAt > 10 * 60 * 1000 ? 1 : rec.count + 1;
      if (bolaMissCounter.size >= 10_000) bolaMissCounter.clear();
      bolaMissCounter.set(key, { count, firstAt: count === 1 ? nowMs : rec!.firstAt });
      // Match Wazuh rule 110501 (frequency=3) & SALADINSHOP device-ban threshold (3x)
      if (count >= 3) {
        if (req.deviceRef) {
          const { isNew } = await withDbLock(() =>
            upsertPenalty({
              targetType: 'device',
              targetRef: req.deviceRef!,
              reason: 'unauthorized_object_access_attempt',
              initialIp: clientIp,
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
              accountRef: acctRef,
              payloadSnippet: 'reason=bola_s05',
            });
          }
        }
        const { isNew: isNewAcct } = await withDbLock(() =>
          upsertPenalty({
            targetType: 'account',
            targetRef: acctRef,
            reason: 'unauthorized_object_access_attempt',
            initialIp: clientIp,
            durationMs: DEVICE_BAN_DURATION_MS,
          }),
        );
        if (isNewAcct) {
          emitSecurityEvent({
            event: 'account_banned',
            severity: 'high',
            req,
            statusCode: 403,
            deviceRef: req.deviceRef ?? null,
            accountRef: acctRef,
            payloadSnippet: 'reason=bola_s05',
          });
        }
      }
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    res.json({ order: toOrderReceiptView(order) });
  });

  // --- Interactive Voucher Validation ("Tukar Voucher" before checkout) ---
  app.post(
    '/api/vouchers/validate',
    ordersLimiter,
    verifyAllowedOriginIfPresent,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    (req: AuthedRequest, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const acctRef = accountReference(req.authUser!.email);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawCode = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
      if (!rawCode || rawCode.length > 32 || !/^[A-Z0-9_-]+$/.test(rawCode)) {
        res.status(400).json({ error: 'Masukkan kode voucher yang valid.' });
        return;
      }

      let baseTotalIdr = 0;
      if (Array.isArray(body.items) && body.items.length > 0) {
        try {
          const parsedQuote = createOrderSchema.shape.items.safeParse(body.items);
          const parsedAddons = createOrderSchema.shape.addonIds.safeParse(body.addonIds ?? []);
          if (parsedQuote.success && parsedAddons.success) {
            baseTotalIdr = computeAuthoritativeQuote(parsedQuote.data, parsedAddons.data).totalIdr;
          }
        } catch {
          baseTotalIdr = 0;
        }
      }

      const voucher = findVoucherByCode(rawCode);
      if (!voucher || !voucher.active) {
        emitSecurityEvent({
          event: 'voucher_abuse_attempt',
          severity: 'medium',
          req,
          statusCode: 400,
          userId: req.authUser!.id,
          deviceRef: req.deviceRef ?? null,
          accountRef: acctRef,
          payloadSnippet: `code=${rawCode} reason=invalid_voucher`,
        });
        res.status(400).json({ error: 'Kode voucher tidak valid atau tidak aktif.' });
        return;
      }
      if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) {
        emitSecurityEvent({
          event: 'voucher_abuse_attempt',
          severity: 'medium',
          req,
          statusCode: 400,
          userId: req.authUser!.id,
          deviceRef: req.deviceRef ?? null,
          accountRef: acctRef,
          payloadSnippet: `code=${rawCode} reason=quota_exhausted`,
        });
        res.status(400).json({ error: 'Kuota kode voucher sudah habis.' });
        return;
      }
      if (voucher.singleUsePerUser && hasUserRedeemedVoucher(voucher.id, req.authUser!.id)) {
        emitSecurityEvent({
          event: 'voucher_abuse_attempt',
          severity: 'high',
          req,
          statusCode: 400,
          userId: req.authUser!.id,
          deviceRef: req.deviceRef ?? null,
          accountRef: acctRef,
          payloadSnippet: `code=${rawCode} reason=reuse`,
        });
        res.status(400).json({ error: 'Kode voucher ini hanya dapat digunakan 1 kali per akun.' });
        return;
      }

      const discountIdr =
        baseTotalIdr > 0 ? Math.round((baseTotalIdr * voucher.discountPercent) / 100) : 0;
      const finalTotalIdr = baseTotalIdr > 0 ? Math.max(1000, baseTotalIdr - discountIdr) : 0;

      res.json({
        ok: true,
        code: voucher.code,
        discountPercent: voucher.discountPercent,
        originalTotalIdr: baseTotalIdr,
        discountIdr,
        finalTotalIdr,
      });
    },
  );

  app.post(
    '/api/orders',
    ordersLimiter,
    verifyAllowedOriginIfPresent,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    async (req: AuthedRequest, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const clientIp = extractClientIp(req);
      const acctRef = accountReference(req.authUser!.email);

      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        const hasTamperField = parsed.error.issues.some((i) => i.code === 'unrecognized_keys');
        if (hasTamperField) {
          emitSecurityEvent({
            event: 'order_tampering_detected',
            severity: 'critical',
            req,
            statusCode: 400,
            userId: req.authUser!.id,
            deviceRef: req.deviceRef ?? null,
            accountRef: acctRef,
            reason: 'UNEXPECTED_ORDER_FIELDS',
          });
          if (req.deviceRef) {
            const { isNew } = await withDbLock(() =>
              upsertPenalty({
                targetType: 'device',
                targetRef: req.deviceRef!,
                reason: 'checkout_tampering_attempt',
                initialIp: clientIp,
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
                accountRef: acctRef,
              });
            }
          }
          const { isNew: isNewAcct } = await withDbLock(() =>
            upsertPenalty({
              targetType: 'account',
              targetRef: acctRef,
              reason: 'checkout_tampering_attempt',
              initialIp: clientIp,
              durationMs: DEVICE_BAN_DURATION_MS,
            }),
          );
          if (isNewAcct) {
            emitSecurityEvent({
              event: 'account_banned',
              severity: 'high',
              req,
              statusCode: 403,
              deviceRef: req.deviceRef ?? null,
              accountRef: acctRef,
            });
          }
        }
        res.status(400).json({
          error: firstIssue?.message ?? 'Data pesanan tidak valid.',
          field: firstIssue?.path.join('.') ?? undefined,
        });
        return;
      }

      // Enforce Cloudflare Turnstile on checkout when configured (S06 bot_order_attempt -> 110602 / 110603 + 3x device/account ban)
      const tsStatus = getTurnstileConfigurationStatus();
      if (tsStatus.enabled) {
        const verify = await verifyTurnstileToken(parsed.data.turnstileToken ?? '', clientIp, ['checkout', 'order']);
        if (!verify.success) {
          emitSecurityEvent({
            event: 'bot_order_attempt',
            severity: 'high',
            req,
            statusCode: 403,
            userId: req.authUser!.id,
            deviceRef: req.deviceRef ?? null,
            accountRef: acctRef,
            payloadSnippet: `turnstile_failed=${verify.errorCodes.join(',')}`,
          });
          const botKey = `${clientIp}:${acctRef}`;
          const nowMs = Date.now();
          const prevBot = botOrderMissCounter.get(botKey);
          const botCount = !prevBot || nowMs - prevBot.firstAt > 5 * 60 * 1000 ? 1 : prevBot.count + 1;
          if (botOrderMissCounter.size >= 10_000) botOrderMissCounter.clear();
          botOrderMissCounter.set(botKey, {
            count: botCount,
            firstAt: botCount === 1 ? nowMs : prevBot!.firstAt,
          });
          if (botCount >= 3) {
            if (req.deviceRef) {
              const { isNew } = await withDbLock(() =>
                upsertPenalty({
                  targetType: 'device',
                  targetRef: req.deviceRef!,
                  reason: 'bot_order_attempt',
                  initialIp: clientIp,
                  durationMs: DEVICE_BAN_DURATION_MS,
                }),
              );
              if (isNew) {
                emitSecurityEvent({
                  event: 'device_banned',
                  severity: 'high',
                  req,
                  statusCode: 403,
                  userId: req.authUser!.id,
                  deviceRef: req.deviceRef,
                  accountRef: acctRef,
                  payloadSnippet: 'reason=checkout_bot_s06',
                });
              }
            }
            const { isNew: isNewAcct } = await withDbLock(() =>
              upsertPenalty({
                targetType: 'account',
                targetRef: acctRef,
                reason: 'bot_order_attempt',
                initialIp: clientIp,
                durationMs: DEVICE_BAN_DURATION_MS,
              }),
            );
            if (isNewAcct) {
              emitSecurityEvent({
                event: 'account_banned',
                severity: 'high',
                req,
                statusCode: 403,
                userId: req.authUser!.id,
                deviceRef: req.deviceRef ?? null,
                accountRef: acctRef,
                payloadSnippet: 'reason=checkout_bot_s06',
              });
            }
          }
          res.status(403).json({
            error: 'Verifikasi Cloudflare Turnstile diperlukan sebelum membuat pesanan.',
          });
          return;
        }
      }

      // Verify buyer email domain is active/deliverable (used for Google Drive sharing & completion alert)
      const buyerEmailCheck = await verifyEmailDomainDeliverable(parsed.data.customer.email);
      if (!buyerEmailCheck.ok) {
        res.status(400).json({
          error: buyerEmailCheck.reason ?? 'Alamat email invoice tidak valid atau tidak aktif.',
          field: 'customer.email',
        });
        return;
      }

      // Anti-fake-order spam cap: limit unpaid PENDING_PAYMENT orders per account (S06 checkout_abuse -> 110600)
      const pendingCount = countPendingOrdersByUserId(req.authUser!.id);
      if (pendingCount >= MAX_PENDING_ORDERS_PER_USER) {
        emitSecurityEvent({
          event: 'order_spam_blocked',
          severity: 'medium',
          req,
          statusCode: 429,
          userId: req.authUser!.id,
          deviceRef: req.deviceRef ?? null,
          accountRef: acctRef,
          reason: 'MAX_PENDING_ORDERS_REACHED',
          meta: { pendingCount, maxPending: MAX_PENDING_ORDERS_PER_USER },
        });
        res.status(429).json({
          error: `Kamu masih memiliki ${pendingCount} pesanan menunggu pembayaran. Selesaikan pembayaran terlebih dahulu sebelum membuat pesanan baru.`,
        });
        return;
      }

      try {
        const quote = computeAuthoritativeQuote(parsed.data.items, parsed.data.addonIds);

        // Optional voucher validation (S07 voucher_abuse_attempt -> 110700 / 110701)
        let appliedVoucherId: number | null = null;
        let appliedVoucherCode: string | null = null;
        let discountIdr = 0;
        const rawVoucher = (parsed.data.voucherCode ?? '').trim().toUpperCase();
        if (rawVoucher) {
          const voucher = findVoucherByCode(rawVoucher);
          if (!voucher || !voucher.active) {
            emitSecurityEvent({
              event: 'voucher_abuse_attempt',
              severity: 'medium',
              req,
              statusCode: 400,
              userId: req.authUser!.id,
              deviceRef: req.deviceRef ?? null,
              accountRef: acctRef,
              payloadSnippet: `code=${rawVoucher} reason=invalid_voucher`,
            });
            res.status(400).json({ error: 'Kode voucher tidak valid atau tidak aktif.' });
            return;
          }
          if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) {
            emitSecurityEvent({
              event: 'voucher_abuse_attempt',
              severity: 'medium',
              req,
              statusCode: 400,
              userId: req.authUser!.id,
              deviceRef: req.deviceRef ?? null,
              accountRef: acctRef,
              payloadSnippet: `code=${rawVoucher} reason=quota_exhausted`,
            });
            res.status(400).json({ error: 'Kuota kode voucher sudah habis.' });
            return;
          }
          if (voucher.singleUsePerUser && hasUserRedeemedVoucher(voucher.id, req.authUser!.id)) {
            emitSecurityEvent({
              event: 'voucher_abuse_attempt',
              severity: 'high',
              req,
              statusCode: 400,
              userId: req.authUser!.id,
              deviceRef: req.deviceRef ?? null,
              accountRef: acctRef,
              payloadSnippet: `code=${rawVoucher} reason=reuse`,
            });
            res.status(400).json({ error: 'Kode voucher ini hanya dapat digunakan 1 kali per akun.' });
            return;
          }
          appliedVoucherId = voucher.id;
          appliedVoucherCode = voucher.code;
          discountIdr = Math.round((quote.totalIdr * voucher.discountPercent) / 100);
        }

        const finalTotalIdr = Math.max(1000, quote.totalIdr - discountIdr);
        const orderCode = generateOrderCode();
        const accessToken = generateSecureToken(32);
        const accessTokenHash = sha256Hex(accessToken);

        let storedPaymentMode: 'xendit_live' | 'sandbox_demo' = 'xendit_live';
        let storedProvider: StoredOrder['paymentProvider'] = 'xendit_live';
        let invoiceId = `MID-${orderCode}`;
        let invoiceUrl: string | null = null;
        let midtransToken: string | null = null;
        let midtransRedirectUrl: string | null = null;
        let invoiceExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

        if (config.midtransConfigured) {
          const snap = await createMidtransSnapTransaction({
            orderId: orderCode,
            grossAmount: finalTotalIdr,
            customerName: parsed.data.customer.name,
            customerEmail: parsed.data.customer.email,
            customerPhone: parsed.data.customer.whatsapp,
            productName: quote.serviceSummary,
          });
          storedPaymentMode = 'xendit_live';
          storedProvider = config.midtransIsProduction ? 'midtrans_production' : 'midtrans_sandbox';
          invoiceId = `MID-${orderCode}`;
          midtransToken = snap.token;
          midtransRedirectUrl = snap.redirectUrl;
          invoiceUrl = snap.redirectUrl;
        } else {
          const invoice = await createPaymentInvoice({
            orderCode,
            quote: { ...quote, totalIdr: finalTotalIdr },
            customerName: parsed.data.customer.name,
            customerEmail: parsed.data.customer.email,
            customerWhatsapp: parsed.data.customer.whatsapp,
          });
          storedPaymentMode = invoice.paymentMode;
          storedProvider = invoice.paymentMode;
          invoiceId = invoice.invoiceId;
          invoiceUrl = invoice.invoiceUrl;
          invoiceExpiresAt = invoice.expiresAt;
        }

        const stored = await withDbLock(() => {
          if (countPendingOrdersByUserId(req.authUser!.id) >= MAX_PENDING_ORDERS_PER_USER) {
            throw new Error('ORDER_SPAM_CAP');
          }
          const created = insertOrder({
            userId: req.authUser!.id,
            orderCode,
            accessTokenHash,
            customerName: parsed.data.customer.name,
            customerEmail: parsed.data.customer.email,
            customerWhatsapp: parsed.data.customer.whatsapp,
            brief: parsed.data.customer.brief,
            referenceUrl: parsed.data.customer.referenceUrl,
            items: quote.items,
            addons: quote.addons,
            serviceIds: quote.serviceIds,
            serviceSummary: quote.serviceSummary,
            subtotalIdr: quote.subtotalIdr,
            addonsTotalIdr: quote.addonsTotalIdr,
            totalIdr: finalTotalIdr,
            paymentMode: storedPaymentMode,
            paymentProvider: storedProvider,
            xenditInvoiceId: invoiceId,
            xenditInvoiceUrl: invoiceUrl,
            midtransToken,
            midtransRedirectUrl,
            voucherCode: appliedVoucherCode,
            discountIdr,
          });
          if (appliedVoucherId !== null) {
            recordVoucherRedemption(appliedVoucherId, req.authUser!.id, orderCode);
          }
          return created;
        });

        emitSecurityEvent({
          event: 'order_created',
          severity: 'info',
          req,
          statusCode: 201,
          userId: req.authUser!.id,
          orderCode: stored.orderCode,
          deviceRef: req.deviceRef ?? null,
          accountRef: acctRef,
          meta: { totalIdr: stored.totalIdr, paymentMode: stored.paymentProvider },
        });

        res.status(201).json({
          order: toOrderReceiptView(stored),
          invoiceExpiresAt,
        });
      } catch (err) {
        if (err instanceof Error && err.message === 'ORDER_SPAM_CAP') {
          emitSecurityEvent({
            event: 'order_spam_blocked',
            severity: 'medium',
            req,
            statusCode: 429,
            userId: req.authUser!.id,
            reason: 'CONCURRENT_PENDING_CAP',
          });
          res.status(429).json({
            error: `Maksimal ${MAX_PENDING_ORDERS_PER_USER} pesanan menunggu pembayaran per akun.`,
          });
          return;
        }
        if (err instanceof PricingError) {
          emitSecurityEvent({
            event: 'order_tampering_detected',
            severity: 'high',
            req,
            statusCode: 400,
            userId: req.authUser!.id,
            reason: 'PRICING_CATALOG_MISMATCH',
          });
          res.status(400).json({ error: err.message });
          return;
        }
        if (err instanceof Error && err.message === 'XENDIT_UNCONFIGURED') {
          res.status(503).json({
            error: 'Gateway pembayaran belum dikonfigurasi di server.',
          });
          return;
        }
        res.status(502).json({
          error: 'Gagal membuat invoice pembayaran. Silakan coba beberapa saat lagi.',
        });
      }
    },
  );

  // --- Xendit Webhook (Constant-Time Auth + Live API Cross-Check + Strict Binding) ---
  app.post('/api/webhooks/xendit', webhookLimiter, requireJsonContentType, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!config.xenditWebhookToken) {
      res.status(503).json({ error: 'Webhook verification token is not configured.' });
      return;
    }

    const callbackTokenHeader = req.headers['x-callback-token'];
    if (
      typeof callbackTokenHeader !== 'string' ||
      callbackTokenHeader.length === 0 ||
      !constantTimeEqualText(callbackTokenHeader, config.xenditWebhookToken)
    ) {
      emitSecurityEvent({
        event: 'payment_webhook_unauthorized',
        severity: 'critical',
        req,
        statusCode: 401,
        reason: 'INVALID_OR_MISSING_X_CALLBACK_TOKEN',
      });
      res.status(401).json({ error: 'Unauthorized webhook callback.' });
      return;
    }

    const parsed = xenditWebhookSchema.safeParse(req.body);
    if (!parsed.success) {
      emitSecurityEvent({
        event: 'payment_tampering_detected',
        severity: 'high',
        req,
        statusCode: 400,
        reason: 'MALFORMED_WEBHOOK_PAYLOAD',
      });
      res.status(400).json({ error: 'Invalid webhook payload.' });
      return;
    }

    const payload = parsed.data;
    const isPaidEvent = payload.status === 'PAID' || payload.status === 'SETTLED';
    let effectiveAmount = isPaidEvent ? (payload.paid_amount ?? payload.amount) : payload.amount;
    let verifiedCurrency = payload.currency;
    let verifiedMethod = payload.payment_method;
    let verifiedPaidAt = payload.paid_at;

    // Defense-in-depth in live Xendit mode: independently verify PAID invoices against Xendit API
    if (config.paymentMode === 'xendit_live' && isPaidEvent) {
      try {
        const liveInvoice = await verifyInvoiceWithXenditApi(payload.id);
        const liveIsPaid = liveInvoice.status === 'PAID' || liveInvoice.status === 'SETTLED';
        const livePaidAmount = liveInvoice.paidAmount ?? liveInvoice.amount;
        if (
          !liveIsPaid ||
          liveInvoice.id !== payload.id ||
          liveInvoice.externalId !== payload.external_id ||
          liveInvoice.currency !== 'IDR' ||
          livePaidAmount !== effectiveAmount
        ) {
          emitSecurityEvent({
            event: 'payment_tampering_detected',
            severity: 'critical',
            req,
            statusCode: 422,
            orderCode: payload.external_id,
            reason: 'XENDIT_LIVE_API_MISMATCH',
          });
          res.status(422).json({ error: 'Live payment verification failed.' });
          return;
        }
        effectiveAmount = livePaidAmount;
        verifiedCurrency = liveInvoice.currency;
        verifiedMethod = liveInvoice.paymentMethod ?? verifiedMethod;
        verifiedPaidAt = liveInvoice.paidAt ?? verifiedPaidAt;
      } catch {
        emitSecurityEvent({
          event: 'payment_tampering_detected',
          severity: 'high',
          req,
          statusCode: 502,
          orderCode: payload.external_id,
          reason: 'XENDIT_LIVE_API_VERIFY_ERROR',
        });
        res.status(502).json({ error: 'Unable to verify invoice with payment provider.' });
        return;
      }
    }

    const eventKey = `xendit:${payload.id}:${payload.status}`;

    const result = await withDbLock(() =>
      recordWebhookAndAdvanceOrder({
        provider: 'xendit',
        eventKey,
        orderCode: payload.external_id,
        invoiceId: payload.id,
        incomingStatus: payload.status,
        amountIdr: effectiveAmount,
        currency: verifiedCurrency,
        expectedPaymentMode: config.paymentMode === 'xendit_live' ? 'xendit_live' : undefined,
        paymentMethod: verifiedMethod,
        paidAt: verifiedPaidAt,
      }),
    );

    if (result.reason === 'ORDER_NOT_FOUND') {
      emitSecurityEvent({
        event: 'payment_tampering_detected',
        severity: 'medium',
        req,
        statusCode: 404,
        orderCode: payload.external_id,
        reason: 'ORDER_NOT_FOUND',
      });
      res.status(404).json({ error: 'Order reference not found.' });
      return;
    }
    if (
      result.reason === 'INVOICE_MISMATCH' ||
      result.reason === 'AMOUNT_MISMATCH' ||
      result.reason === 'CURRENCY_MISMATCH' ||
      result.reason === 'PAYMENT_MODE_MISMATCH'
    ) {
      emitSecurityEvent({
        event: 'payment_tampering_detected',
        severity: 'critical',
        req,
        statusCode: 422,
        orderCode: payload.external_id,
        reason: result.reason,
        meta: { incomingAmount: effectiveAmount, currency: verifiedCurrency },
      });
      res.status(422).json({ error: 'Payment binding verification failed.' });
      return;
    }

    if (isPaidEvent && !result.duplicate) {
      emitSecurityEvent({
        event: 'payment_verified_paid',
        severity: 'info',
        req,
        statusCode: 200,
        userId: result.order?.userId ?? null,
        orderCode: payload.external_id,
        meta: { amountIdr: effectiveAmount },
      });
      if (result.order) {
        void sendAdminOrderPaidEmail(result.order);
      }
    }

    res.status(200).json({
      received: true,
      duplicate: result.duplicate,
      status: result.order?.status ?? null,
    });
  });

  // --- Sandbox Simulator (strictly local allowlist + owner auth + CSRF) ---
  if (config.isSandboxSimulatorEnabled) {
    app.post(
      '/api/sandbox/simulate-payment',
      ordersLimiter,
      verifyAllowedOriginIfPresent,
      requireJsonContentType,
      requireAuth,
      requireCsrf,
      async (req: AuthedRequest, res) => {
        res.setHeader('Cache-Control', 'no-store');
        const parsed = orderCodeOnlySchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Kode order tidak valid.' });
          return;
        }

        const order = findOrderByCode(parsed.data.orderCode);
        if (!order || order.userId !== req.authUser!.id || order.paymentMode !== 'sandbox_demo') {
          res.status(404).json({ error: 'Order sandbox tidak ditemukan.' });
          return;
        }

        const result = await withDbLock(() =>
          recordWebhookAndAdvanceOrder({
            provider: 'xendit_sandbox_demo',
            eventKey: `sandbox:${order.xenditInvoiceId}:PAID`,
            orderCode: order.orderCode,
            invoiceId: order.xenditInvoiceId,
            incomingStatus: 'PAID',
            amountIdr: order.totalIdr,
            currency: 'IDR',
            paymentMethod: 'QRIS_XENDIT_SANDBOX',
            paidAt: new Date().toISOString(),
          }),
        );

        if (!result.duplicate && result.order) {
          void sendAdminOrderPaidEmail(result.order);
        }

        res.json({
          simulated: true,
          duplicate: result.duplicate,
          order: result.order ? toOrderReceiptView(result.order) : null,
        });
      },
    );
  }

  // --- Public Verified Reviews Wall (zero PII) ---
  app.get('/api/reviews', (req, res) => {
    const parsed = reviewQuerySchema.safeParse(req.query);
    const service = parsed.success ? parsed.data.service : 'all';
    const limit = parsed.success ? parsed.data.limit : 24;
    const { reviews, stats } = listPublicReviews(service, limit);
    res.json({ reviews, stats });
  });

  // --- Submit Verified Review (MUST be Logged In + Own the Order + Order PAID + Product Purchased + Strictly 1x) ---
  app.post(
    '/api/reviews',
    reviewsLimiter,
    verifyAllowedOriginIfPresent,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    async (req: AuthedRequest, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const parsed = createReviewSchema.safeParse(req.body);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        res.status(400).json({
          error: firstIssue?.message ?? 'Data ulasan tidak valid.',
          field: firstIssue?.path.join('.') ?? undefined,
        });
        return;
      }

      const order = findOrderByCode(parsed.data.orderCode);
      if (!order || order.userId !== req.authUser!.id) {
        emitSecurityEvent({
          event: 'review_unauthorized_attempt',
          severity: 'medium',
          req,
          statusCode: 403,
          userId: req.authUser!.id,
          orderCode: parsed.data.orderCode,
          reason: 'ORDER_NOT_OWNED',
        });
        res.status(403).json({
          error: 'Order tidak ditemukan pada akun kamu. Hanya pemesan yang sudah login dan membayar yang dapat memberi ulasan.',
        });
        return;
      }

      const eligibleStatuses = new Set(['PAID', 'IN_PRODUCTION', 'DELIVERED']);
      if (!eligibleStatuses.has(order.status)) {
        emitSecurityEvent({
          event: 'review_unauthorized_attempt',
          severity: 'medium',
          req,
          statusCode: 403,
          userId: req.authUser!.id,
          orderCode: order.orderCode,
          reason: 'ORDER_UNPAID',
        });
        res.status(403).json({
          error: 'Ulasan baru terbuka setelah pembayaran terverifikasi lunas.',
        });
        return;
      }

      if (order.reviewSubmitted) {
        res.status(409).json({
          error: 'Order ini sudah pernah mengirimkan ulasan terverifikasi.',
        });
        return;
      }

      if (parsed.data.serviceId && !order.serviceIds.includes(parsed.data.serviceId)) {
        emitSecurityEvent({
          event: 'review_unauthorized_attempt',
          severity: 'medium',
          req,
          statusCode: 403,
          userId: req.authUser!.id,
          orderCode: order.orderCode,
          reason: 'PRODUCT_NOT_PURCHASED',
        });
        res.status(403).json({
          error: 'Kamu hanya bisa mengulas produk yang pernah kamu beli pada pesanan ini.',
        });
        return;
      }

      try {
        const review = await withDbLock(() =>
          createVerifiedReviewAtomic({
            order,
            userId: req.authUser!.id,
            serviceId: parsed.data.serviceId,
            rating: parsed.data.rating,
            displayName: parsed.data.displayName,
            comment: parsed.data.comment,
          }),
        );

        emitSecurityEvent({
          event: 'review_created',
          severity: 'info',
          req,
          statusCode: 201,
          userId: req.authUser!.id,
          orderCode: order.orderCode,
        });

        const updated = listPublicReviews('all', 24);
        res.status(201).json({
          review,
          stats: updated.stats,
        });
      } catch (err) {
        if (err instanceof Error && err.message === 'PRODUCT_NOT_PURCHASED_IN_ORDER') {
          res.status(403).json({
            error: 'Kamu hanya bisa mengulas produk yang pernah kamu beli pada pesanan ini.',
          });
          return;
        }
        if (err instanceof Error && err.message === 'REVIEW_NOT_ELIGIBLE_OR_ALREADY_SUBMITTED') {
          res.status(409).json({
            error: 'Order ini sudah mengirimkan ulasan atau belum memenuhi syarat.',
          });
          return;
        }
        res.status(500).json({ error: 'Gagal menyimpan ulasan. Silakan coba lagi.' });
      }
    },
  );

  // Serve external mounted media assets (portfolio/media) so Docker images stay slim
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(path.join(publicDir, 'portfolio'))) {
    app.use('/portfolio', express.static(path.join(publicDir, 'portfolio'), { dotfiles: 'deny' }));
  }
  if (fs.existsSync(path.join(publicDir, 'media'))) {
    app.use('/media', express.static(path.join(publicDir, 'media'), { dotfiles: 'deny' }));
    app.get('/favicon.ico', (_req, res) => {
      const ico = path.join(publicDir, 'media', 'favicon.ico');
      if (fs.existsSync(ico)) {
        res.sendFile(ico);
        return;
      }
      res.status(404).end();
    });
  }

  // Serve built client static files when dist/ exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: 'index.html', dotfiles: 'deny' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const errObj = err as { type?: string; status?: number };
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      res.status(413).json({ error: 'Ukuran payload melebihi batas maksimal 32 KB.' });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Format JSON tidak valid.' });
      return;
    }
    res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
  });

  return app;
}
