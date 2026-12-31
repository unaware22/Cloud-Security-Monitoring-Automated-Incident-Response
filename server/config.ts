import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

function parseSafeUrl(raw: string | undefined, fallback: string, label: string): URL {
  const candidate = (raw ?? fallback).trim();
  const parsed = new URL(candidate);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Invalid URL protocol for ${label}: ${parsed.protocol}`);
  }
  return parsed;
}

function parseTrustProxy(raw: string | undefined): false | 'loopback' | number {
  const val = (raw ?? 'false').trim().toLowerCase();
  if (val === '' || val === 'false' || val === '0') return false;
  if (val === 'loopback') return 'loopback';
  const hops = Number.parseInt(val, 10);
  if (Number.isInteger(hops) && hops >= 1 && hops <= 3 && String(hops) === val) {
    return hops;
  }
  throw new Error('Invalid TRUST_PROXY value: use false, loopback, or an integer hop count 1..3.');
}

function assertPathOutsideStaticDirs(resolvedPath: string, label: string): void {
  const distDirPath = path.resolve(process.cwd(), 'dist');
  const publicDirPath = path.resolve(process.cwd(), 'public');
  const lower = resolvedPath.toLowerCase();
  if (
    lower.startsWith(`${distDirPath.toLowerCase()}${path.sep}`) ||
    lower.startsWith(`${publicDirPath.toLowerCase()}${path.sep}`)
  ) {
    throw new Error(`${label} must resolve outside served static directories (dist/ and public/).`);
  }
}

const nodeEnv = (process.env.NODE_ENV ?? 'development').trim().toLowerCase();
const isProduction = nodeEnv === 'production';
const isLocalDevOrTest = nodeEnv === 'development' || nodeEnv === 'test';

const portNum = Number.parseInt(process.env.PORT ?? '4000', 10);
if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
  throw new Error('Invalid PORT environment variable');
}

const appOriginUrl = parseSafeUrl(
  process.env.APP_ORIGIN ?? process.env.APP_BASE_URL,
  'http://localhost:5173',
  'APP_ORIGIN',
);
const publicBaseUrlObj = parseSafeUrl(
  process.env.PUBLIC_BASE_URL ?? process.env.APP_BASE_URL,
  'http://localhost:5173',
  'PUBLIC_BASE_URL',
);
const isLoopbackPublicUrl =
  publicBaseUrlObj.hostname === 'localhost' || publicBaseUrlObj.hostname === '127.0.0.1';

// Midtrans Payment Gateway (primary for SERUPAI production & thesis sandbox)
const midtransIsProduction =
  (process.env.MIDTRANS_IS_PRODUCTION ?? '').trim().toLowerCase() === 'true';
const midtransServerKey = (process.env.MIDTRANS_SERVER_KEY ?? '').trim();
const midtransSignatureKey = (
  process.env.MIDTRANS_SIGNATURE_KEY ??
  process.env.MIDTRANS_SERVER_KEY ??
  ''
).trim();
const midtransClientKey = (
  process.env.MIDTRANS_CLIENT_KEY ??
  process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ??
  ''
).trim();
const midtransConfigured =
  midtransServerKey.length > 0 && !midtransServerKey.includes('REPLACE_ME');

// Legacy Xendit config (kept for backward compatibility with existing security tests)
const xenditSecretKey = (process.env.XENDIT_SECRET_KEY ?? '').trim();
const xenditWebhookToken = (process.env.XENDIT_WEBHOOK_TOKEN ?? '').trim();
const allowSandboxFlag =
  (process.env.ALLOW_XENDIT_SANDBOX_SIMULATOR ?? '').trim().toLowerCase() === 'true';

// Fail closed at startup on dangerous production misconfigurations
if (isProduction && allowSandboxFlag) {
  throw new Error('ALLOW_XENDIT_SANDBOX_SIMULATOR cannot be enabled when NODE_ENV=production.');
}
if (allowSandboxFlag && !isLoopbackPublicUrl) {
  throw new Error(
    'ALLOW_XENDIT_SANDBOX_SIMULATOR is restricted to localhost / 127.0.0.1 PUBLIC_BASE_URL.',
  );
}
if (isProduction && xenditSecretKey.length > 0 && !xenditSecretKey.startsWith('xnd_production_')) {
  throw new Error('Production deployment requires an xnd_production_ XENDIT_SECRET_KEY.');
}
if (isProduction && xenditSecretKey.length > 0 && xenditWebhookToken.length < 16) {
  throw new Error('Production deployment with Xendit requires XENDIT_WEBHOOK_TOKEN (>= 16 chars).');
}

// Google OAuth 2.0 / OIDC configuration
const googleClientId = (
  process.env.GOOGLE_CLIENT_ID ??
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ??
  ''
).trim();
const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET ?? '').trim();
const googleAuthEnabled = googleClientId.length > 0 && googleClientSecret.length > 0;
const rawOauthStateSecret = (process.env.GOOGLE_OAUTH_STATE_SECRET ?? '').trim();
const googleOauthStateSecret =
  rawOauthStateSecret.length >= 32
    ? rawOauthStateSecret
    : googleClientSecret.length > 0
      ? crypto
          .createHmac('sha256', googleClientSecret)
          .update('serupai:google_oauth_state_v1')
          .digest('hex')
      : crypto.randomBytes(32).toString('hex');

// Cloudflare Turnstile bot protection
const turnstileSiteKey = (
  process.env.TURNSTILE_SITE_KEY ??
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ??
  ''
).trim();
const turnstileSecretKey = (process.env.TURNSTILE_SECRET_KEY ?? '').trim();
const turnstileExpectedHostnames = new Set(
  [process.env.TURNSTILE_EXPECTED_HOSTNAMES, process.env.TURNSTILE_EXPECTED_HOSTNAME]
    .filter(Boolean)
    .join(',')
    .split(',')
    .map((h) => h.trim().toLowerCase().replace(/\.$/, ''))
    .filter(Boolean),
);

// Device cookie & Admin secrets
const adminSecretRaw = (process.env.ADMIN_JWT_SECRET ?? '').trim();
const adminSecret =
  adminSecretRaw.length >= 32 ? adminSecretRaw : crypto.randomBytes(32).toString('hex');
const deviceCookieSecretRaw = (
  process.env.DEVICE_COOKIE_SECRET ??
  process.env.ADMIN_JWT_SECRET ??
  ''
).trim();
const deviceCookieSecret =
  deviceCookieSecretRaw.length >= 32 ? deviceCookieSecretRaw : adminSecret;

// n8n & Security Automation integration
const securityAutomationToken = (process.env.SECURITY_AUTOMATION_TOKEN ?? '').trim();
const n8nIpControlWebhookUrl = (process.env.N8N_IP_CONTROL_WEBHOOK_URL ?? '').trim();
const n8nIpControlWebhookToken = (process.env.N8N_IP_CONTROL_WEBHOOK_TOKEN ?? '').trim();

// Initial Admin bootstrap & SMTP email notifications
const seedAdminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@serupai.my.id')
  .trim()
  .toLowerCase();
const seedAdminPassword = (process.env.SEED_ADMIN_PASSWORD ?? '').trim();

const smtpHost = (process.env.SMTP_HOST ?? '').trim();
const smtpPortRaw = Number.parseInt(process.env.SMTP_PORT ?? '587', 10);
const smtpPort = Number.isInteger(smtpPortRaw) && smtpPortRaw > 0 && smtpPortRaw <= 65535 ? smtpPortRaw : 587;
const smtpUser = (process.env.SMTP_USER ?? '').trim();
const smtpPass = (process.env.SMTP_PASS ?? '').trim();
const smtpFrom = (process.env.SMTP_FROM ?? (smtpUser ? `serupai Studio <${smtpUser}>` : '')).trim();
const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);
const adminNotifyEmail = (
  process.env.ADMIN_NOTIFY_EMAIL ??
  (smtpUser.includes('@') ? smtpUser : seedAdminEmail)
)
  .trim()
  .toLowerCase();

// Strict allowlist gate (never fail-open on staging/preview/unset NODE_ENV)
const isSandboxSimulatorEnabled =
  isLocalDevOrTest &&
  allowSandboxFlag &&
  !midtransConfigured &&
  xenditSecretKey.length === 0 &&
  isLoopbackPublicUrl;

const dbPathRaw = (process.env.DB_PATH ?? './data/serupai.sqlite').trim();
const resolvedDbPath = path.resolve(process.cwd(), dbPathRaw);
assertPathOutsideStaticDirs(resolvedDbPath, 'DB_PATH');

const logDirRaw = (process.env.LOG_DIR ?? '').trim();
const securityLogPathRaw = (
  process.env.SECURITY_LOG_PATH ??
  (logDirRaw ? path.join(logDirRaw, 'security_events.log') : './runtime-logs/security_events.log')
).trim();
const resolvedSecurityLogPath = path.resolve(process.cwd(), securityLogPathRaw);
assertPathOutsideStaticDirs(resolvedSecurityLogPath, 'SECURITY_LOG_PATH');

export type PaymentMode =
  | 'midtrans_production'
  | 'midtrans_sandbox'
  | 'xendit_live'
  | 'sandbox_demo'
  | 'unconfigured';

const paymentMode: PaymentMode = midtransConfigured
  ? midtransIsProduction
    ? 'midtrans_production'
    : 'midtrans_sandbox'
  : xenditSecretKey.length > 0
    ? 'xendit_live'
    : isSandboxSimulatorEnabled
      ? 'sandbox_demo'
      : 'unconfigured';

export const config = Object.freeze({
  port: portNum,
  nodeEnv,
  isProduction,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  appOrigin: appOriginUrl.origin,
  publicBaseUrl: publicBaseUrlObj.origin,
  dbPath: resolvedDbPath,
  securityLogPath: resolvedSecurityLogPath,
  midtransIsProduction,
  midtransServerKey,
  midtransSignatureKey,
  midtransClientKey,
  midtransConfigured,
  xenditSecretKey,
  xenditWebhookToken,
  googleClientId,
  googleClientSecret,
  googleAuthEnabled,
  googleOauthStateSecret,
  turnstileSiteKey,
  turnstileSecretKey,
  turnstileExpectedHostnames,
  adminSecret,
  deviceCookieSecret,
  securityAutomationToken,
  n8nIpControlWebhookUrl,
  n8nIpControlWebhookToken,
  seedAdminEmail,
  seedAdminPassword,
  smtpHost,
  smtpPort,
  smtpUser,
  smtpPass,
  smtpFrom,
  smtpConfigured,
  adminNotifyEmail,
  isSandboxSimulatorEnabled,
  paymentMode,
});
