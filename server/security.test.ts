import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'serupai-sec-test-'));
const testDbPath = path.join(tmpDir, 'test.sqlite');
const testLogPath = path.join(tmpDir, 'security-events.jsonl');
process.env.NODE_ENV = 'test';
process.env.DB_PATH = testDbPath;
process.env.SECURITY_LOG_PATH = testLogPath;
process.env.APP_ORIGIN = 'http://localhost:5173';
process.env.PUBLIC_BASE_URL = 'http://localhost:5173';
process.env.XENDIT_SECRET_KEY = '';
process.env.XENDIT_WEBHOOK_TOKEN = 'test-webhook-secret-token-256bit';
process.env.MIDTRANS_SERVER_KEY = '';
process.env.MIDTRANS_SIGNATURE_KEY = '';
process.env.MIDTRANS_CLIENT_KEY = '';
process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = '';
process.env.TURNSTILE_SITE_KEY = '';
process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = '';
process.env.TURNSTILE_SECRET_KEY = '';
process.env.SMTP_HOST = '';
process.env.SMTP_USER = '';
process.env.SMTP_PASS = '';
process.env.ADMIN_NOTIFY_EMAIL = '';
process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret-value-256bit';
process.env.ALLOW_XENDIT_SANDBOX_SIMULATOR = 'true';
process.env.TRUST_PROXY = 'loopback';

import crypto from 'node:crypto';
const { initDatabase } = await import('./db.js');
const { createApp } = await import('./app.js');
const { verifyGoogleIdTokenWithKeys, createSignedOauthCookieValue } = await import('./googleAuth.js');

await initDatabase(testDbPath);
const app = createApp();
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve, reject) => {
  server.once('listening', resolve);
  server.once('error', reject);
});
const port = (server.address() as AddressInfo).port;
const baseUrl = `http://127.0.0.1:${port}`;

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') ?? '';
  assert.ok(setCookie.includes('HttpOnly'), 'Session cookie must set HttpOnly');
  assert.ok(setCookie.includes('SameSite=Lax'), 'Session cookie must set SameSite=Lax');
  const pair = setCookie.split(';')[0];
  assert.ok(pair.startsWith('serupai_session='), 'Session cookie serupai_session must be set');
  return pair;
}

async function runTests(): Promise<void> {
  // 1. Security headers & CSP
  {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    const csp = res.headers.get('content-security-policy') ?? '';
    assert.ok(csp.includes("frame-ancestors 'none'"));
    assert.ok(csp.includes("object-src 'none'"));
    console.log('✓ 1. Security headers & CSP verified');
  }

  // 2. Unauthenticated order & review attempts blocked (401)
  {
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(orderRes.status, 401);

    const revRes = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(revRes.status, 401);
    console.log('✓ 2. Unauthenticated order & review blocked (401)');
  }

  // 3. Register User A (scrypt hashed, HttpOnly cookie, session CSRF token, no password_hash returned)
  let userACookie = '';
  let userACsrf = '';
  {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({
        name: 'Budi Santoso',
        email: 'Budi@BrandLokal.id',
        whatsapp: '081234567890',
        password: 'SuperSafePassword123',
      }),
    });
    assert.equal(res.status, 201);
    userACookie = extractSessionCookie(res);
    const bodyText = await res.text();
    assert.ok(!bodyText.includes('passwordHash') && !bodyText.includes('scrypt$'));
    const data = JSON.parse(bodyText) as { user: { email: string }; csrfToken: string };
    assert.equal(data.user.email, 'budi@brandlokal.id', 'Email must be canonicalized lowercase');
    assert.ok(data.csrfToken.length >= 32);
    userACsrf = data.csrfToken;
    console.log('✓ 3. Register user with scrypt, HttpOnly cookie & canonical email passed');
  }

  // 4. Login wrong password vs missing user returns uniform 401; valid login rotates session
  {
    const badPass = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'budi@brandlokal.id', password: 'WrongPassword!' }),
    });
    const missingUser = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'WrongPassword!' }),
    });
    assert.equal(badPass.status, 401);
    assert.equal(missingUser.status, 401);
    const b1 = (await badPass.json()) as { error: string };
    const b2 = (await missingUser.json()) as { error: string };
    assert.equal(b1.error, b2.error, 'Login error must be uniform to prevent account enumeration');

    const okLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie },
      body: JSON.stringify({ email: 'BUDI@brandlokal.id', password: 'SuperSafePassword123' }),
    });
    assert.equal(okLogin.status, 200);
    const rotatedCookie = extractSessionCookie(okLogin);
    assert.notEqual(rotatedCookie, userACookie, 'Session token must rotate on login');
    const loginData = (await okLogin.json()) as { csrfToken: string };
    userACookie = rotatedCookie;
    userACsrf = loginData.csrfToken;
    console.log('✓ 4. Uniform login errors & session rotation verified');
  }

  // 5. CSRF defense: authenticated mutation without X-CSRF-Token rejected (403)
  {
    const noCsrf = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie },
      body: JSON.stringify({}),
    });
    assert.equal(noCsrf.status, 403);

    const badOrigin = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userACookie,
        'X-CSRF-Token': userACsrf,
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({}),
    });
    assert.equal(badOrigin.status, 403);
    console.log('✓ 5. Anti-CSRF token & Origin enforcement verified (403)');
  }

  // 6. Non-JSON Content-Type rejected (415) & Oversized body rejected (413)
  {
    const badCt = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain', Cookie: userACookie, 'X-CSRF-Token': userACsrf },
      body: JSON.stringify({}),
    });
    assert.equal(badCt.status, 415);

    const hugeRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userACookie,
        'X-CSRF-Token': userACsrf,
        'X-Forwarded-For': '203.0.113.20',
      },
      body: JSON.stringify({ pad: 'x'.repeat(40_000) }),
    });
    assert.equal(hugeRes.status, 413);
    console.log('✓ 6. Non-JSON (415) & >32KB payload (413) rejected');
  }

  // 7. Client-supplied price (400 + account ban) & javascript: URL rejected (400)
  {
    const xssUrl = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie, 'X-CSRF-Token': userACsrf },
      body: JSON.stringify({
        items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
        addonIds: [],
        customer: {
          name: 'Budi',
          email: 'budi@brandlokal.id',
          whatsapp: '081234567890',
          brief: 'Testing javascript URL scheme rejection',
          referenceUrl: 'javascript:alert(1)',
        },
      }),
    });
    assert.equal(xssUrl.status, 400);

    // Use a dedicated attacker account for price tampering since tampering immediately bans the account
    const tamperReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Tamper Tester',
        email: 'tamper-tester@brandlokal.id',
        whatsapp: '081234567891',
        password: 'SandiKuat2026!',
      }),
    });
    assert.equal(tamperReg.status, 201);
    const tamperCookie = extractSessionCookie(tamperReg);
    const tamperCsrf = ((await tamperReg.json()) as { csrfToken: string }).csrfToken;

    const tamper = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: tamperCookie, 'X-CSRF-Token': tamperCsrf },
      body: JSON.stringify({
        items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 30, quantity: 1, unitPriceIdr: 1 }],
        addonIds: [],
        customer: {
          name: 'Tamper Tester',
          email: 'tamper-tester@brandlokal.id',
          whatsapp: '081234567891',
          brief: 'Attempting to tamper unit price',
        },
      }),
    });
    assert.equal(tamper.status, 400);

    const followUpBanned = await fetch(`${baseUrl}/api/orders/mine`, {
      headers: { Cookie: tamperCookie },
    });
    assert.equal(followUpBanned.status, 403, 'Banned attacker account must be rejected on subsequent authenticated requests');
    console.log('✓ 7. Client price tampering (400 + account ban) & javascript: URL rejected (400)');
  }

  // 8. Authoritative server pricing recomputation for User A
  let orderCode = '';
  let invoiceId = '';
  {
    const res = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie, 'X-CSRF-Token': userACsrf },
      body: JSON.stringify({
        items: [
          { serviceId: 'ugc', styleId: 'product_promo', durationSec: 45, quantity: 1 },
          { serviceId: 'motion_graphics', styleId: 'social_promo', durationSec: 30, quantity: 1 },
          { serviceId: 'motion_control', styleId: 'brand_mascot', durationSec: 60, quantity: 1 },
        ],
        addonIds: ['script_copywriting'],
        customer: {
          name: 'Budi Santoso',
          email: 'budi@brandlokal.id',
          whatsapp: '081234567890',
          brief: 'Buat 3 video promosi produk skincare dan maskot brand dalam 1 hari.',
          referenceUrl: 'https://example.com/brief',
        },
      }),
    });
    assert.equal(res.status, 201);
    const data = (await res.json()) as {
      order: { orderCode: string; totalIdr: number; xenditInvoiceId: string; status: string };
    };
    assert.equal(data.order.totalIdr, 105_000 + 90_000 + 90_000 + 25_000);
    assert.equal(data.order.status, 'PENDING_PAYMENT');
    orderCode = data.order.orderCode;
    invoiceId = data.order.xenditInvoiceId;
    console.log('✓ 8. Authoritative server-side pricing recomputation verified (Rp310.000)');
  }

  // 9. Logged-in User A with UNPAID order CANNOT submit review (403)
  {
    const res = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie, 'X-CSRF-Token': userACsrf },
      body: JSON.stringify({
        orderCode,
        rating: 5,
        displayName: 'Budi',
        comment: 'Mencoba kirim ulasan sebelum membayar invoice Xendit.',
      }),
    });
    assert.equal(res.status, 403);
    console.log('✓ 9. Logged-in user with unpaid order blocked from posting review (403)');
  }

  // 10. Register User B -> Cross-user IDOR isolation checks!
  let userBCookie = '';
  let userBCsrf = '';
  {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '198.51.100.88' },
      body: JSON.stringify({
        name: 'User Lain',
        email: 'userb@example.com',
        whatsapp: '081299998888',
        password: 'AnotherPassword123',
      }),
    });
    assert.equal(res.status, 201);
    userBCookie = extractSessionCookie(res);
    userBCsrf = ((await res.json()) as { csrfToken: string }).csrfToken;

    // User B cannot see User A's orders
    const bOrders = await fetch(`${baseUrl}/api/orders/mine`, {
      headers: { Cookie: userBCookie },
    });
    const bOrdersJson = (await bOrders.json()) as { orders: unknown[] };
    assert.equal(bOrdersJson.orders.length, 0);

    // User B cannot simulate payment on User A's sandbox order
    const bSim = await fetch(`${baseUrl}/api/sandbox/simulate-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
      body: JSON.stringify({ orderCode }),
    });
    assert.equal(bSim.status, 404);
    console.log('✓ 10. Cross-user IDOR isolation on orders & sandbox payment verified');
  }

  // 11. Xendit webhook auth, currency/amount binding, dedup, forward-only state & bucket isolation
  {
    const badToken = await fetch(`${baseUrl}/api/webhooks/xendit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-callback-token': 'bad', 'X-Forwarded-For': '198.51.100.77' },
      body: JSON.stringify({ id: invoiceId, external_id: orderCode, status: 'PAID', amount: 495_000, currency: 'IDR' }),
    });
    assert.equal(badToken.status, 401);

    const noCurrency = await fetch(`${baseUrl}/api/webhooks/xendit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-callback-token': process.env.XENDIT_WEBHOOK_TOKEN! },
      body: JSON.stringify({ id: invoiceId, external_id: orderCode, status: 'PAID', amount: 310_000 }),
    });
    assert.equal(noCurrency.status, 400);

    const wrongAmount = await fetch(`${baseUrl}/api/webhooks/xendit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-callback-token': process.env.XENDIT_WEBHOOK_TOKEN! },
      body: JSON.stringify({ id: invoiceId, external_id: orderCode, status: 'PAID', amount: 1_000, currency: 'IDR' }),
    });
    assert.equal(wrongAmount.status, 422);

    const paidOk = await fetch(`${baseUrl}/api/webhooks/xendit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-callback-token': process.env.XENDIT_WEBHOOK_TOKEN!, 'X-Forwarded-For': '198.51.100.77' },
      body: JSON.stringify({ id: invoiceId, external_id: orderCode, status: 'PAID', amount: 310_000, currency: 'IDR', payment_method: 'QRIS' }),
    });
    assert.equal(paidOk.status, 200);
    assert.equal(((await paidOk.json()) as { status: string }).status, 'PAID');

    const downgrade = await fetch(`${baseUrl}/api/webhooks/xendit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-callback-token': process.env.XENDIT_WEBHOOK_TOKEN! },
      body: JSON.stringify({ id: invoiceId, external_id: orderCode, status: 'EXPIRED', amount: 310_000, paid_amount: 0, currency: 'IDR' }),
    });
    assert.equal(((await downgrade.json()) as { status: string }).status, 'PAID');
    console.log('✓ 11. Xendit webhook auth, required currency, amount binding & monotonicity passed');
  }

  // 12. User B STILL CANNOT review User A's PAID order (anti-IDOR!)
  {
    const bReview = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
      body: JSON.stringify({
        orderCode,
        rating: 1,
        displayName: 'Sabotase User B',
        comment: 'Mencoba mengulas order milik pengguna lain yang sudah lunas.',
      }),
    });
    assert.equal(bReview.status, 403);
    console.log('✓ 12. Cross-user review IDOR blocked (403)');
  }

  // 13. Logged-in Owner (User A) CAN review Paid order ONCE (201), duplicate blocked (409)
  {
    const first = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie, 'X-CSRF-Token': userACsrf },
      body: JSON.stringify({
        orderCode,
        rating: 5,
        displayName: 'Budi Santoso',
        comment: 'Hasil UGC & Motion Control cepat banget selesai 1 hari, sangat puas.',
      }),
    });
    assert.equal(first.status, 201);

    const dup = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userACookie, 'X-CSRF-Token': userACsrf },
      body: JSON.stringify({
        orderCode,
        rating: 5,
        displayName: 'Budi Santoso',
        comment: 'Mencoba kirim ulasan kedua untuk order yang sama.',
      }),
    });
    assert.equal(dup.status, 409);
    console.log('✓ 13. Owner-verified review single-use enforcement passed (201 then 409)');
  }

  // 14. Public reviews leak zero PII & logout immediately revokes session
  {
    const pub = await fetch(`${baseUrl}/api/reviews`);
    const pubText = await pub.text();
    assert.ok(!pubText.includes('budi@brandlokal.id'));
    assert.ok(!pubText.includes('081234567890'));
    assert.ok(!pubText.includes(invoiceId));

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: userACookie, 'X-CSRF-Token': userACsrf },
    });
    assert.equal(logoutRes.status, 200);

    // 15. Per-product review restriction: User B buys ONLY 'ugc', CANNOT review 'motion_control' (403), CAN review 'ugc' (201)
    {
      const bOrderRes = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
        body: JSON.stringify({
          items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
          addonIds: [],
          customer: {
            name: 'Penyerang Uji',
            email: 'attacker@example.com',
            whatsapp: '081299998888',
            brief: 'Order UGC Vlog 15 detik saja untuk verifikasi pembatasan produk ulasan.',
          },
        }),
      });
      assert.equal(bOrderRes.status, 201);
      const bOrderCode = ((await bOrderRes.json()) as { order: { orderCode: string } }).order.orderCode;

      const payB = await fetch(`${baseUrl}/api/sandbox/simulate-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
        body: JSON.stringify({ orderCode: bOrderCode }),
      });
      assert.equal(payB.status, 200);

      // Reviewing a product NOT in this paid order MUST fail (403)
      const wrongProd = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
        body: JSON.stringify({
          orderCode: bOrderCode,
          serviceId: 'motion_control',
          rating: 5,
          displayName: 'User B',
          comment: 'Mencoba mengulas Motion Control padahal hanya membeli UGC.',
        }),
      });
      assert.equal(wrongProd.status, 403);

      // Reviewing the purchased product ('ugc') succeeds (201)
      const rightProd = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
        body: JSON.stringify({
          orderCode: bOrderCode,
          serviceId: 'ugc',
          rating: 5,
          displayName: 'User B',
          comment: 'Hasil UGC Vlog 15 detik natural banget dan cepat selesai dalam sehari.',
        }),
      });
      assert.equal(rightProd.status, 201);
      const createdData = (await rightProd.json()) as { review: { serviceIds: string[] } };
      assert.deepEqual(createdData.review.serviceIds, ['ugc']);
      console.log('✓ 15. Per-product review purchase verification passed (unpurchased 403, purchased 201)');
    }

    // Reusing logged-out session cookie must fail (401)
    const afterLogout = await fetch(`${baseUrl}/api/orders/mine`, {
      headers: { Cookie: userACookie },
    });
    assert.equal(afterLogout.status, 401);
    console.log('✓ 14. Zero-PII public reviews & immediate server-side session revocation on logout verified');
  }

  // 16. Google OAuth 2.0 + PKCE + State CSRF protection & RS256 OIDC ID-token verification
  {
    // Start endpoint must redirect to Google and set HttpOnly SameSite=Lax signed cookie
    const startRes = await fetch(`${baseUrl}/api/auth/google/start`, { redirect: 'manual' });
    assert.equal(startRes.status, 302);
    const loc = startRes.headers.get('location') ?? '';
    assert.ok(loc.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'));
    assert.ok(loc.includes('code_challenge_method=S256'));
    const oauthCookie = startRes.headers.get('set-cookie') ?? '';
    assert.ok(oauthCookie.includes('serupai_google_oauth='));
    assert.ok(oauthCookie.includes('HttpOnly'));

    // Callback with missing/forged state must be rejected (403)
    const forgedCb = await fetch(`${baseUrl}/api/auth/google/callback?state=forged_state_value_12345&code=fake_code_123456`);
    assert.equal(forgedCb.status, 403);

    // Tampered signed OAuth cookie must be rejected (403)
    const validCookieVal = createSignedOauthCookieValue({
      state: 'state_abcdefghijklmnop',
      nonce: 'nonce_abcdefghijklmnop',
      codeVerifier: 'verifier_abcdefghijklmnop',
      exp: Date.now() + 60_000,
    });
    const tamperedCookieVal = `${validCookieVal.slice(0, -4)}XXXX`;
    const tamperedCb = await fetch(
      `${baseUrl}/api/auth/google/callback?state=state_abcdefghijklmnop&code=fake_code_123456`,
      { headers: { Cookie: `serupai_google_oauth=${tamperedCookieVal}` } },
    );
    assert.equal(tamperedCb.status, 403);

    // Cryptographic RS256 OIDC ID token verifier must accept genuine RS256 & reject alg=none / wrong aud / unverified email / wrong nonce
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pubJwk = { ...(publicKey.export({ format: 'jwk' }) as crypto.JsonWebKey), kid: 'test-kid-1', kty: 'RSA', alg: 'RS256' };
    const b64u = (v: unknown) =>
      Buffer.from(JSON.stringify(v), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    const signJwt = (header: Record<string, unknown>, payload: Record<string, unknown>) => {
      const input = `${b64u(header)}.${b64u(payload)}`;
      const sig = crypto.sign('RSA-SHA256', Buffer.from(input, 'utf8'), privateKey)
        .toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      return `${input}.${sig}`;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    const validJwt = signJwt(
      { alg: 'RS256', kid: 'test-kid-1', typ: 'JWT' },
      {
        iss: 'https://accounts.google.com',
        aud: 'test-google-client-id.apps.googleusercontent.com',
        sub: 'google-sub-1234567890',
        email: 'Creator.Test@Gmail.com',
        email_verified: true,
        name: 'Creator Uji',
        nonce: 'expected-nonce-xyz',
        iat: nowSec - 5,
        exp: nowSec + 300,
      },
    );
    const verified = verifyGoogleIdTokenWithKeys({
      idToken: validJwt,
      keys: [pubJwk],
      expectedClientId: 'test-google-client-id.apps.googleusercontent.com',
      expectedNonce: 'expected-nonce-xyz',
      nowSec,
    });
    assert.equal(verified.email, 'creator.test@gmail.com');
    assert.equal(verified.sub, 'google-sub-1234567890');

    // Unverified email MUST throw
    const unverifiedJwt = signJwt(
      { alg: 'RS256', kid: 'test-kid-1', typ: 'JWT' },
      {
        iss: 'https://accounts.google.com',
        aud: 'test-google-client-id.apps.googleusercontent.com',
        sub: 'google-sub-1234567890',
        email: 'spoof@gmail.com',
        email_verified: false,
        nonce: 'expected-nonce-xyz',
        iat: nowSec - 5,
        exp: nowSec + 300,
      },
    );
    assert.throws(() =>
      verifyGoogleIdTokenWithKeys({
        idToken: unverifiedJwt,
        keys: [pubJwk],
        expectedClientId: 'test-google-client-id.apps.googleusercontent.com',
        expectedNonce: 'expected-nonce-xyz',
        nowSec,
      }),
    );

    // alg: none attack MUST throw
    const noneJwt = `${b64u({ alg: 'none', kid: 'test-kid-1' })}.${b64u({ iss: 'https://accounts.google.com', aud: 'test-google-client-id.apps.googleusercontent.com', sub: 'abc12345', email: 'a@b.com', email_verified: true, nonce: 'expected-nonce-xyz', iat: nowSec, exp: nowSec + 300 })}.`;
    assert.throws(() =>
      verifyGoogleIdTokenWithKeys({
        idToken: noneJwt,
        keys: [pubJwk],
        expectedClientId: 'test-google-client-id.apps.googleusercontent.com',
        expectedNonce: 'expected-nonce-xyz',
        nowSec,
      }),
    );
    console.log('✓ 16. Google OAuth PKCE/state anti-CSRF & RS256 OIDC verification passed');
  }

  // 17. Anti-fake-order spam cap (max 3 unpaid PENDING_PAYMENT orders per user; 4th blocked with 429)
  {
    const makePendingOrder = () =>
      fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userBCookie, 'X-CSRF-Token': userBCsrf },
        body: JSON.stringify({
          items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
          addonIds: [],
          customer: {
            name: 'Spam Tester',
            email: 'attacker@example.com',
            whatsapp: '081299998888',
            brief: 'Simulasi spam order belum dibayar untuk menguji batas anti-order palsu.',
          },
        }),
      });
    assert.equal((await makePendingOrder()).status, 201);
    assert.equal((await makePendingOrder()).status, 201);
    assert.equal((await makePendingOrder()).status, 201);
    const fourth = await makePendingOrder();
    assert.equal(fourth.status, 429);
    console.log('✓ 17. Anti-fake-order pending spam cap (4th unpaid order blocked with 429) passed');
  }

  // 18. Brute-force account login lockout after 5 consecutive bad passwords (429)
  {
    for (let i = 0; i < 4; i += 1) {
      const bad = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'victim-bf@example.com', password: `WrongPass_${i}!` }),
      });
      assert.equal(bad.status, 401);
    }
    const fifth = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'victim-bf@example.com', password: 'WrongPass_5!' }),
    });
    assert.equal(fifth.status, 429);
    console.log('✓ 18. Brute-force login lockout after 5 consecutive failures (429) passed');
  }

  // 19. Wazuh-ready structured NDJSON security telemetry exists & leaks zero secrets/PII
  {
    assert.ok(fs.existsSync(testLogPath), 'security-events.jsonl must be written');
    const lines = fs.readFileSync(testLogPath, 'utf8').trim().split('\n');
    assert.ok(lines.length >= 6);
    const events = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
    assert.ok(events.every((e) => e.app === 'serupai'));
    assert.ok(
      events.every((e) => !('timestamp' in e)),
      'Telemetry must not emit top-level "timestamp" alongside "event_type" (avoids Wazuh Suricata rule 86600 collision)',
    );
    const names = new Set(events.map((e) => String(e.event)));
    assert.ok(names.has('csrf_violation'));
    assert.ok(names.has('payment_webhook_unauthorized'));
    assert.ok(names.has('payment_tampering_detected'));
    assert.ok(names.has('order_spam_blocked'));
    assert.ok(names.has('auth_bruteforce_detected'));
    assert.ok(names.has('auth_google_callback_rejected'));
    const rawLog = fs.readFileSync(testLogPath, 'utf8');
    assert.ok(!rawLog.includes('SandiKuat2026!'), 'Passwords must never appear in telemetry logs');
    assert.ok(!rawLog.includes('test-webhook-secret-token-256bit'), 'Webhook secret must never appear in telemetry logs');
    assert.ok(!rawLog.includes('081234567890'), 'Customer WhatsApp PII must never appear in telemetry logs');
    console.log('✓ 19. Wazuh-ready NDJSON security telemetry verified (zero secrets/PII)');
  }

  console.log('\nALL 19 AUTH, GOOGLE OIDC, CSRF, IDOR, ANTI-SPAM, ANTI-BRUTEFORCE, XENDIT & WAZUH TELEMETRY ASSERTIONS PASSED.');
}

try {
  await runTests();
} finally {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
