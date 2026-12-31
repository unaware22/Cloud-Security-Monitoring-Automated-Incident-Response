import crypto from 'node:crypto';
import { config } from './config.js';
import { constantTimeEqualText, generateSecureToken } from './crypto.js';
import { canonicalizeEmail, cleanSingleLine } from './validation.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/certs';
const VALID_GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

export const GOOGLE_OAUTH_COOKIE_NAME = 'serupai_google_oauth';
const OAUTH_TX_TTL_MS = 10 * 60 * 1000;

export interface GoogleOauthTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  exp: number;
}

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  name: string;
}

interface GoogleJwk extends crypto.JsonWebKey {
  kid?: string;
  kty?: string;
  alg?: string;
  use?: string;
}

interface JwksCache {
  keys: GoogleJwk[];
  expiresAtMs: number;
}

let jwksCache: JwksCache | null = null;

function base64UrlEncode(buf: Buffer | string): string {
  const raw = typeof buf === 'string' ? Buffer.from(buf, 'utf8') : buf;
  return raw.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str: string): Buffer {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

function signPayload(payloadB64: string, secret: string): string {
  return base64UrlEncode(crypto.createHmac('sha256', secret).update(payloadB64).digest());
}

export function createSignedOauthCookieValue(
  tx: GoogleOauthTransaction,
  secret = config.googleOauthStateSecret,
): string {
  const payloadB64 = base64UrlEncode(JSON.stringify(tx));
  const sig = signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export function verifySignedOauthCookie(
  rawCookie: string | undefined,
  queryState: string | undefined,
  secret = config.googleOauthStateSecret,
):
  | { ok: true; tx: GoogleOauthTransaction }
  | { ok: false; reason: 'MISSING_COOKIE' | 'MISSING_STATE' | 'INVALID_FORMAT' | 'INVALID_SIGNATURE' | 'EXPIRED' | 'STATE_MISMATCH' } {
  if (!rawCookie) return { ok: false, reason: 'MISSING_COOKIE' };
  if (!queryState || queryState.length < 16 || queryState.length > 128) {
    return { ok: false, reason: 'MISSING_STATE' };
  }
  const parts = rawCookie.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }
  const [payloadB64, providedSig] = parts;
  const expectedSig = signPayload(payloadB64, secret);
  if (!constantTimeEqualText(providedSig, expectedSig)) {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(base64UrlDecode(payloadB64).toString('utf8'));
  } catch {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof (parsed as GoogleOauthTransaction).state !== 'string' ||
    typeof (parsed as GoogleOauthTransaction).nonce !== 'string' ||
    typeof (parsed as GoogleOauthTransaction).codeVerifier !== 'string' ||
    typeof (parsed as GoogleOauthTransaction).exp !== 'number'
  ) {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }

  const tx = parsed as GoogleOauthTransaction;
  if (Date.now() > tx.exp) {
    return { ok: false, reason: 'EXPIRED' };
  }
  if (!constantTimeEqualText(queryState, tx.state)) {
    return { ok: false, reason: 'STATE_MISMATCH' };
  }

  return { ok: true, tx };
}

export function buildGoogleAuthorizationRequest(): {
  authorizationUrl: string;
  signedCookieValue: string;
  maxAgeSec: number;
} {
  const state = generateSecureToken(32);
  const nonce = generateSecureToken(32);
  const codeVerifier = generateSecureToken(32);
  const codeChallenge = base64UrlEncode(crypto.createHash('sha256').update(codeVerifier).digest());

  const tx: GoogleOauthTransaction = {
    state,
    nonce,
    codeVerifier,
    exp: Date.now() + OAUTH_TX_TTL_MS,
  };

  const redirectUri = `${config.publicBaseUrl}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: config.googleClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return {
    authorizationUrl: `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`,
    signedCookieValue: createSignedOauthCookieValue(tx),
    maxAgeSec: Math.floor(OAUTH_TX_TTL_MS / 1000),
  };
}

async function fetchGoogleJwks(forceRefresh = false): Promise<GoogleJwk[]> {
  if (!forceRefresh && jwksCache && Date.now() < jwksCache.expiresAtMs) {
    return jwksCache.keys;
  }
  const res = await fetch(GOOGLE_JWKS_ENDPOINT, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`GOOGLE_JWKS_HTTP_${res.status}`);
  }
  const body = (await res.json()) as { keys?: unknown };
  if (!Array.isArray(body.keys)) {
    throw new Error('GOOGLE_JWKS_INVALID');
  }

  let ttlMs = 60 * 60 * 1000;
  const cc = res.headers.get('cache-control') ?? '';
  const match = /max-age=(\d+)/i.exec(cc);
  if (match) {
    const parsedSec = Number.parseInt(match[1], 10);
    if (Number.isInteger(parsedSec) && parsedSec > 60) {
      ttlMs = Math.min(parsedSec * 1000, 6 * 60 * 60 * 1000);
    }
  }

  const keys = body.keys as GoogleJwk[];
  jwksCache = { keys, expiresAtMs: Date.now() + ttlMs };
  return keys;
}

export function verifyGoogleIdTokenWithKeys(input: {
  idToken: string;
  keys: readonly GoogleJwk[];
  expectedClientId: string;
  expectedNonce: string;
  nowSec?: number;
}): VerifiedGoogleIdentity {
  const segments = input.idToken.split('.');
  if (segments.length !== 3) {
    throw new Error('GOOGLE_ID_TOKEN_MALFORMED');
  }
  const [headerB64, payloadB64, sigB64] = segments;

  let header: { alg?: unknown; kid?: unknown; typ?: unknown };
  let claims: Record<string, unknown>;
  try {
    header = JSON.parse(base64UrlDecode(headerB64).toString('utf8')) as {
      alg?: unknown;
      kid?: unknown;
      typ?: unknown;
    };
    claims = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as Record<string, unknown>;
  } catch {
    throw new Error('GOOGLE_ID_TOKEN_PARSE_FAILED');
  }

  // Strictly pin algorithm to RS256 (blocks alg=none and HS256 confusion attacks)
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.length === 0) {
    throw new Error('GOOGLE_ID_TOKEN_UNSUPPORTED_ALG');
  }

  const jwk = input.keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) {
    throw new Error('GOOGLE_ID_TOKEN_UNKNOWN_KID');
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signature = base64UrlDecode(sigB64);
  const sigOk = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);
  if (!sigOk) {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_SIGNATURE');
  }

  const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000);
  if (typeof claims.iss !== 'string' || !VALID_GOOGLE_ISSUERS.has(claims.iss)) {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_ISSUER');
  }
  if (claims.aud !== input.expectedClientId) {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_AUDIENCE');
  }
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) {
    throw new Error('GOOGLE_ID_TOKEN_EXPIRED');
  }
  if (typeof claims.iat !== 'number' || claims.iat > nowSec + 60) {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_IAT');
  }
  if (typeof claims.nonce !== 'string' || !constantTimeEqualText(claims.nonce, input.expectedNonce)) {
    throw new Error('GOOGLE_ID_TOKEN_NONCE_MISMATCH');
  }
  if (claims.email_verified !== true) {
    throw new Error('GOOGLE_ID_TOKEN_EMAIL_UNVERIFIED');
  }
  if (typeof claims.sub !== 'string' || claims.sub.trim().length < 4 || claims.sub.length > 128) {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_SUB');
  }
  if (typeof claims.email !== 'string') {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_EMAIL');
  }

  const email = canonicalizeEmail(claims.email);
  if (!email.includes('@') || email.length > 120) {
    throw new Error('GOOGLE_ID_TOKEN_INVALID_EMAIL');
  }

  const rawName = typeof claims.name === 'string' ? cleanSingleLine(claims.name) : '';
  const fallbackName = email.split('@')[0]?.slice(0, 40) || 'Pengguna';
  const name = (rawName.length >= 2 ? rawName : fallbackName).slice(0, 60);

  return {
    sub: claims.sub.trim(),
    email,
    name,
  };
}

export async function exchangeCodeAndVerifyGoogleIdToken(input: {
  code: string;
  codeVerifier: string;
  expectedNonce: string;
}): Promise<VerifiedGoogleIdentity> {
  const redirectUri = `${config.publicBaseUrl}/api/auth/google/callback`;
  const form = new URLSearchParams({
    code: input.code,
    client_id: config.googleClientId,
    client_secret: config.googleClientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: input.codeVerifier,
  });

  const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });

  if (!tokenRes.ok) {
    throw new Error(`GOOGLE_TOKEN_EXCHANGE_HTTP_${tokenRes.status}`);
  }

  const tokenBody = (await tokenRes.json()) as { id_token?: unknown };
  if (typeof tokenBody.id_token !== 'string' || tokenBody.id_token.length < 32) {
    throw new Error('GOOGLE_TOKEN_MISSING_ID_TOKEN');
  }

  let keys = await fetchGoogleJwks(false);
  try {
    return verifyGoogleIdTokenWithKeys({
      idToken: tokenBody.id_token,
      keys,
      expectedClientId: config.googleClientId,
      expectedNonce: input.expectedNonce,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'GOOGLE_ID_TOKEN_UNKNOWN_KID') {
      // Handle Google key rotation once automatically
      keys = await fetchGoogleJwks(true);
      return verifyGoogleIdTokenWithKeys({
        idToken: tokenBody.id_token,
        keys,
        expectedClientId: config.googleClientId,
        expectedNonce: input.expectedNonce,
      });
    }
    throw err;
  }
}
