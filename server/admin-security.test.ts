import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Isolated temp DB + security log + Midtrans & n8n automation secrets BEFORE importing config/app
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'serupai-admin-sec-'));
const dbPath = path.join(tmpDir, 'test.sqlite');
const logPath = path.join(tmpDir, 'security_events.log');
const automationToken = 'auto_tok_' + 'a'.repeat(40);
const midtransKey = 'SB-Mid-server-TestKey1234567890';
const seedAdminEmail = 'admin@serupai.my.id';
const seedAdminPass = 'SuperStrongAdmin#2027!';

process.env.NODE_ENV = 'test';
process.env.PORT = '4099';
process.env.TRUST_PROXY = '1';
process.env.APP_ORIGIN = 'http://127.0.0.1:5173';
process.env.PUBLIC_BASE_URL = 'http://127.0.0.1:5173';
process.env.DB_PATH = dbPath;
process.env.SECURITY_LOG_PATH = logPath;
process.env.ALLOW_XENDIT_SANDBOX_SIMULATOR = 'true';
process.env.MIDTRANS_IS_PRODUCTION = 'false';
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
process.env.SECURITY_AUTOMATION_TOKEN = automationToken;
process.env.SEED_ADMIN_EMAIL = seedAdminEmail;
process.env.SEED_ADMIN_PASSWORD = seedAdminPass;
process.env.ADMIN_JWT_SECRET = 'f'.repeat(64);
process.env.DEVICE_COOKIE_SECRET = 'e'.repeat(64);

function extractCookie(setCookies: string[], name: string): string {
  for (const c of setCookies) {
    const first = c.split(';')[0];
    const idx = first.indexOf('=');
    if (idx > 0 && first.slice(0, idx).trim() === name) {
      return first.slice(idx + 1).trim();
    }
  }
  return '';
}

function getSetCookies(res: Response): string[] {
  const anyHeaders = res.headers as unknown as { getSetCookie?: () => string[] };
  if (typeof anyHeaders.getSetCookie === 'function') {
    return anyHeaders.getSetCookie();
  }
  const single = res.headers.get('set-cookie');
  return single ? [single] : [];
}

function readLogEntries(): Array<Record<string, unknown>> {
  if (!fs.existsSync(logPath)) return [];
  return fs
    .readFileSync(logPath, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

async function run(): Promise<void> {
  // Set Midtrans server key ONLY for signature tests? Actually config is frozen on import,
  // so let's import with sandbox_demo first (to create orders without calling external Midtrans network),
  // AND test Midtrans webhook signature verification cleanly via unit + route check!
  const { expireStalePendingOrders, initDatabase } = await import('./db.js');
  const { registerSecurityDbModule } = await import('./securityDb.js');
  const { createApp } = await import('./app.js');
  const { verifyMidtransSignatureWithKey } = await import('./midtrans.js');
  const { verifyEmailDomainDeliverable } = await import('./email.js');

  registerSecurityDbModule();
  await initDatabase();
  const app = createApp();

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  assert(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  let passed = 0;
  const check = async (name: string, fn: () => Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`  PASS [${passed}] ${name}`);
  };

  try {
    // 1. S01 SQL Injection -> 400 + sv_did issued + device banned + VPN IP change emits 111102
    let bannedSvDid = '';
    await check('S01 SQLi blocks with 400, emits sql_injection_attempt + device_banned', async () => {
      const r = await fetch(`${baseUrl}/api/catalog?q=1+UNION+SELECT+password+FROM+users`, {
        headers: { 'X-Forwarded-For': '114.10.78.65' },
      });
      assert.equal(r.status, 400);
      bannedSvDid = extractCookie(getSetCookies(r), 'sv_did');
      assert(bannedSvDid.includes('.'), 'sv_did signed cookie must be issued');

      const logs = readLogEntries();
      assert(
        logs.some((e) => e.event_type === 'sql_injection_attempt' && e.ip_address === '114.10.78.65'),
        'Must emit canonical sql_injection_attempt for Wazuh rule 110100',
      );
      assert(
        logs.some((e) => e.event_type === 'device_banned'),
        'Must emit device_banned for Wazuh rule 111100',
      );
    });

    await check('Banned device returning from VPN IP emits banned_device_request (111102) & 403', async () => {
      const r = await fetch(`${baseUrl}/api/catalog`, {
        headers: {
          Cookie: `sv_did=${bannedSvDid}`,
          'X-Forwarded-For': '91.242.241.58',
        },
      });
      assert.equal(r.status, 403);
      const logs = readLogEntries();
      assert(
        logs.some(
          (e) =>
            e.event_type === 'banned_device_request' &&
            e.ip_address === '91.242.241.58' &&
            typeof e.payload_snippet === 'string' &&
            e.payload_snippet.includes('initial_ip=114.10.78.65'),
        ),
        'Must emit banned_device_request (111102) on VPN IP change',
      );
    });

    await check('Banned device can still access /api/health and /api/admin/me (exempt)', async () => {
      const r1 = await fetch(`${baseUrl}/api/health`, {
        headers: { Cookie: `sv_did=${bannedSvDid}`, 'X-Forwarded-For': '91.242.241.58' },
      });
      assert.equal(r1.status, 200);
      const r2 = await fetch(`${baseUrl}/api/admin/me`, {
        headers: { Cookie: `sv_did=${bannedSvDid}`, 'X-Forwarded-For': '91.242.241.58' },
      });
      assert.equal(r2.status, 200);
    });

    // 2. S08 XSS -> 400 + xss_attempt
    await check('S08 XSS blocks with 400 and emits xss_attempt (110800)', async () => {
      const r = await fetch(`${baseUrl}/api/catalog?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E`, {
        headers: { 'X-Forwarded-For': '114.10.78.66' },
      });
      assert.equal(r.status, 400);
      const logs = readLogEntries();
      assert(
        logs.some((e) => e.event_type === 'xss_attempt' && e.ip_address === '114.10.78.66'),
        'Must emit canonical xss_attempt for Wazuh rule 110800',
      );
    });

    // 3. Admin Login + Dashboard + Voucher creation
    let adminCookie = '';
    await check('Admin login succeeds with seeded credentials and loads dashboard', async () => {
      const r = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '103.10.10.1' },
        body: JSON.stringify({ email: seedAdminEmail, password: seedAdminPass }),
      });
      assert.equal(r.status, 200);
      adminCookie = extractCookie(getSetCookies(r), 'serupai_admin_session');
      assert(adminCookie.length >= 24, 'Admin session cookie must be issued');

      const dash = await fetch(`${baseUrl}/api/admin/dashboard`, {
        headers: { Cookie: `serupai_admin_session=${adminCookie}` },
      });
      assert.equal(dash.status, 200);
      const dashJson = (await dash.json()) as { stats: { securityEventsCount: number } };
      assert(dashJson.stats.securityEventsCount >= 2);
    });

    await check('Admin creates single-use voucher UJI10 (10%) and rejects duplicate', async () => {
      const dup = await fetch(`${baseUrl}/api/admin/vouchers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `serupai_admin_session=${adminCookie}`,
        },
        body: JSON.stringify({
          code: 'SERUPAI10',
          discountPercent: 10,
          maxUses: 10,
          singleUsePerUser: true,
        }),
      });
      assert.equal(dup.status, 409);

      const r = await fetch(`${baseUrl}/api/admin/vouchers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `serupai_admin_session=${adminCookie}`,
        },
        body: JSON.stringify({
          code: 'UJI10',
          discountPercent: 10,
          maxUses: 10,
          singleUsePerUser: true,
        }),
      });
      assert.equal(r.status, 201);
    });

    // 4. Register User A & User B, test S07 voucher + reuse + price tampering, and S05 BOLA
    const registerUser = async (email: string, name: string, ip: string) => {
      const r = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          'X-Forwarded-For': ip,
        },
        body: JSON.stringify({
          name,
          email,
          whatsapp: '081234567890',
          password: 'UserPass#12345',
        }),
      });
      assert.equal(r.status, 201);
      const setCookies = getSetCookies(r);
      const sess = extractCookie(setCookies, 'serupai_session');
      const did = extractCookie(setCookies, 'sv_did');
      const data = (await r.json()) as { csrfToken: string };
      return { cookie: `serupai_session=${sess}; sv_did=${did}`, csrf: data.csrfToken };
    };

    const userA = await registerUser('usera@example.com', 'User Alpha', '114.10.78.70');
    const userB = await registerUser('userb@example.com', 'User Beta', '114.10.78.71');

    let userAOrderCode = '';
    await check('S07 valid voucher applies 10% server-side discount; reuse emits 110701', async () => {
      const payload = {
        items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
        addonIds: [],
        voucherCode: 'UJI10',
        customer: {
          name: 'User Alpha',
          email: 'usera@example.com',
          whatsapp: '081234567890',
          brief: 'Video UGC produk skincare 15 detik untuk TikTok Ads.',
          referenceUrl: '',
        },
      };
      const r1 = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          Cookie: userA.cookie,
          'X-CSRF-Token': userA.csrf,
          'X-Forwarded-For': '114.10.78.70',
        },
        body: JSON.stringify(payload),
      });
      assert.equal(r1.status, 201);
      const d1 = (await r1.json()) as {
        order: { orderCode: string; subtotalIdr: number; discountIdr: number; totalIdr: number };
      };
      userAOrderCode = d1.order.orderCode;
      assert.equal(d1.order.discountIdr, Math.round(d1.order.subtotalIdr * 0.1));
      assert.equal(d1.order.totalIdr, d1.order.subtotalIdr - d1.order.discountIdr);

      // Reuse same single-use voucher
      const r2 = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          Cookie: userA.cookie,
          'X-CSRF-Token': userA.csrf,
          'X-Forwarded-For': '114.10.78.70',
        },
        body: JSON.stringify(payload),
      });
      assert.equal(r2.status, 400);
      const logs = readLogEntries();
      assert(
        logs.some(
          (e) =>
            e.event_type === 'voucher_abuse_attempt' &&
            typeof e.payload_snippet === 'string' &&
            e.payload_snippet.includes('reason=reuse'),
        ),
        'Must emit voucher_abuse_attempt with reason=reuse (rule 110701)',
      );
    });

    await check('S07 price tampering (forged totalIdr) emits checkout_tampering_attempt (110702)', async () => {
      const r = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          Cookie: userB.cookie,
          'X-CSRF-Token': userB.csrf,
          'X-Forwarded-For': '114.10.78.71',
        },
        body: JSON.stringify({
          items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
          addonIds: [],
          totalIdr: 100,
          customer: {
            name: 'User Beta',
            email: 'userb@example.com',
            whatsapp: '081234567890',
            brief: 'Coba ubah harga ke 100 rupiah di request checkout.',
            referenceUrl: '',
          },
        }),
      });
      assert.equal(r.status, 400);
      const logs = readLogEntries();
      assert(
        logs.some((e) => e.event_type === 'checkout_tampering_attempt'),
        'Must emit canonical checkout_tampering_attempt (110702)',
      );
    });

    // 5. S05 BOLA -> User C tries accessing User A's order 3x -> 404 + emits 110500 + bans device/account; 4th -> 403
    const userC = await registerUser('userc@example.com', 'User Charlie', '114.10.78.72');
    await check('S05 BOLA denies cross-account order lookup and bans device/account on 3rd miss', async () => {
      for (let i = 1; i <= 3; i++) {
        const r = await fetch(`${baseUrl}/api/user/orders/${encodeURIComponent(userAOrderCode)}`, {
          headers: { Cookie: userC.cookie, 'X-Forwarded-For': '114.10.78.72' },
        });
        assert.equal(r.status, 404);
      }
      const fourth = await fetch(`${baseUrl}/api/user/orders/${encodeURIComponent(userAOrderCode)}`, {
        headers: { Cookie: userC.cookie, 'X-Forwarded-For': '114.10.78.72' },
      });
      assert.equal(fourth.status, 403, '4th attempt must be blocked 403 by active device/account ban');

      const logs = readLogEntries();
      const bolaCount = logs.filter(
        (e) => e.event_type === 'unauthorized_object_access_attempt' && e.ip_address === '114.10.78.72',
      ).length;
      assert(bolaCount >= 3, `Expected >=3 BOLA events, got ${bolaCount}`);
      assert(
        logs.some((e) => e.event_type === 'device_banned' && e.ip_address === '114.10.78.72'),
        'Must emit device_banned after 3 BOLA attempts',
      );
      assert(
        logs.some((e) => e.event_type === 'account_banned' && e.ip_address === '114.10.78.72'),
        'Must emit account_banned after 3 BOLA attempts',
      );
    });

    // 6. S09 Midtrans Webhook forged signature -> 403 + invalid_payment_callback (110900)
    await check('S09 Midtrans forged webhook rejected with invalid_payment_callback (110900)', async () => {
      const r = await fetch(`${baseUrl}/api/payments/midtrans/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '114.10.78.73' },
        body: JSON.stringify({
          order_id: userAOrderCode,
          status_code: '200',
          gross_amount: '100000.00',
          transaction_status: 'settlement',
          fraud_status: 'accept',
          payment_type: 'qris',
          signature_key: '0'.repeat(128),
        }),
      });
      assert.equal(r.status, 403);
      const logs = readLogEntries();
      assert(
        logs.some((e) => e.event_type === 'invalid_payment_callback' && e.ip_address === '114.10.78.73'),
        'Must emit invalid_payment_callback (110900)',
      );

      // Verify SHA-512 cryptographic helper directly
      const expectedSig = crypto
        .createHash('sha512')
        .update(`${userAOrderCode}200100000.00${midtransKey}`)
        .digest('hex');
      assert.equal(
        verifyMidtransSignatureWithKey(
          {
            orderId: userAOrderCode,
            statusCode: '200',
            grossAmount: '100000.00',
            signatureKey: expectedSig,
          },
          midtransKey,
        ),
        true,
      );
      assert.equal(
        verifyMidtransSignatureWithKey(
          {
            orderId: userAOrderCode,
            statusCode: '200',
            grossAmount: '100.00',
            signatureKey: expectedSig,
          },
          midtransKey,
        ),
        false,
      );
    });

    // 7. S10 Forged password reset tokens (3x) -> 111002 + device_banned
    await check('S10 3 forged reset tokens emit user_password_reset_abuse (reason=unknown_token) + device ban', async () => {
      let s10Did = '';
      for (let i = 1; i <= 3; i++) {
        const r = await fetch(`${baseUrl}/api/auth/reset-password`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': '114.10.78.74',
            ...(s10Did ? { Cookie: `sv_did=${s10Did}` } : {}),
          },
          body: JSON.stringify({
            token: `forged_token_attempt_${i}_aaaaaaaaaaaa`,
            newPassword: 'NewPassword#2027',
          }),
        });
        assert.equal(r.status, 400);
        if (!s10Did) s10Did = extractCookie(getSetCookies(r), 'sv_did');
      }
      const logs = readLogEntries();
      const s10Events = logs.filter(
        (e) =>
          e.event_type === 'user_password_reset_abuse' &&
          e.ip_address === '114.10.78.74' &&
          typeof e.payload_snippet === 'string' &&
          e.payload_snippet.includes('reason=unknown_token'),
      );
      assert(s10Events.length >= 3, 'Must emit >=3 unknown_token events for rule 111003');
      assert(
        logs.some((e) => e.event_type === 'device_banned' && e.ip_address === '114.10.78.74'),
        'Must emit device_banned on 3rd forged reset token',
      );

      // Forgot-password flood (6th request within 10m -> 429 + rule 111001 event)
      for (let i = 1; i <= 5; i++) {
        const fr = await fetch(`${baseUrl}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '114.10.78.79' },
          body: JSON.stringify({ email: 'korban@example.com' }),
        });
        assert.equal(fr.status, 200);
      }
      const flood = await fetch(`${baseUrl}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '114.10.78.79' },
        body: JSON.stringify({ email: 'korban@example.com' }),
      });
      assert.equal(flood.status, 429);
    });

    // 8. n8n Internal Endpoints (Workflow 1 -> alert-records & ip-control-events) + Admin Effectiveness & CSV
    await check('n8n internal endpoints ingest alert + IP block and feed Effectiveness CSV', async () => {
      // Unauthorized call hidden with 404 (matching SALADINSHOP)
      const unauth = await fetch(`${baseUrl}/api/internal/security/alert-records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(unauth.status, 404);

      // Start an S01 effectiveness run
      const startRes = await fetch(`${baseUrl}/api/admin/effectiveness`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `serupai_admin_session=${adminCookie}`,
        },
        body: JSON.stringify({
          action: 'start',
          version: 'V1',
          scenario: 'S01',
          testerIp: '114.10.78.65',
          note: 'Automated verification run',
        }),
      });
      assert.equal(startRes.status, 201);
      const { run } = (await startRes.json()) as { run: { id: string } };

      const nowIso = new Date().toISOString();
      const alertRes = await fetch(`${baseUrl}/api/internal/security/alert-records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-security-automation-token': automationToken,
        },
        body: JSON.stringify({
          alert_id: '1799000001.1001',
          rule_id: '110100',
          rule_level: 12,
          description: 'SERUPAI: SQL injection attempt from 114.10.78.65',
          event_type: 'sql_injection_attempt',
          source_ip: '114.10.78.65',
          event_at: nowIso,
          alert_at: nowIso,
          telegram_ok: true,
          telegram_message_id: '9001',
        }),
      });
      assert.equal(alertRes.status, 200);

      const ipRes = await fetch(`${baseUrl}/api/internal/security/ip-control-events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-security-automation-token': automationToken,
        },
        body: JSON.stringify({
          action: 'block',
          status: 'blocked',
          ip_address: '114.10.78.65',
          actor: 'wazuh:auto',
          alert_id: '1799000001.1001',
          source: 'wazuh-active-response',
          rule_id: '110100',
          block_mode: 'temporary',
          timeout_seconds: 1800,
        }),
      });
      assert.equal(ipRes.status, 200);

      // Finish run
      const finishRes = await fetch(`${baseUrl}/api/admin/effectiveness`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `serupai_admin_session=${adminCookie}`,
        },
        body: JSON.stringify({ action: 'finish', id: run.id }),
      });
      assert.equal(finishRes.status, 200);

      // Verify effectiveness report classifies S01 run as TP with Telegram OK & Block OK
      const effRes = await fetch(`${baseUrl}/api/admin/effectiveness?version=V1`, {
        headers: { Cookie: `serupai_admin_session=${adminCookie}` },
      });
      assert.equal(effRes.status, 200);
      const effData = (await effRes.json()) as {
        total: { tp: number; notification: { num: number; den: number }; blocking: { num: number; den: number } };
      };
      assert.equal(effData.total.tp, 1);
      assert.equal(effData.total.notification.num, 1);
      assert.equal(effData.total.blocking.num, 1);

      // Verify CSV export
      const csvRes = await fetch(`${baseUrl}/api/admin/effectiveness?version=V1&format=csv`, {
        headers: { Cookie: `serupai_admin_session=${adminCookie}` },
      });
      assert.equal(csvRes.status, 200);
      const csvText = await csvRes.text();
      assert(csvText.includes('S01') && csvText.includes(',TP,110100,true,true'));

      // Verify IP control dashboard shows 1 active block
      const ipDash = await fetch(`${baseUrl}/api/admin/security/ip-control`, {
        headers: { Cookie: `serupai_admin_session=${adminCookie}` },
      });
      assert.equal(ipDash.status, 200);
      const ipDashData = (await ipDash.json()) as { summary: { activeBlocks: number } };
      assert.equal(ipDashData.summary.activeBlocks, 1);
    });

    // 9. Admin Order update (status + deliveryUrl) & Audit Logs
    await check('Admin updates order status & deliveryUrl and writes Audit Log', async () => {
      const r = await fetch(`${baseUrl}/api/admin/orders/${encodeURIComponent(userAOrderCode)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `serupai_admin_session=${adminCookie}`,
        },
        body: JSON.stringify({
          status: 'DELIVERED',
          deliveryUrl: 'https://drive.google.com/file/d/serupai-demo-video',
        }),
      });
      assert.equal(r.status, 200);
      const d = (await r.json()) as { order: { status: string; deliveryUrl: string } };
      assert.equal(d.order.status, 'DELIVERED');
      assert.equal(d.order.deliveryUrl, 'https://drive.google.com/file/d/serupai-demo-video');

      const audits = await fetch(`${baseUrl}/api/admin/audit-logs`, {
        headers: { Cookie: `serupai_admin_session=${adminCookie}` },
      });
      assert.equal(audits.status, 200);
      const auditData = (await audits.json()) as { logs: Array<{ action: string }> };
      assert(auditData.logs.some((l) => l.action === 'ORDER_UPDATED'));
    });

    // 10. Unpaid order automatically expires/cancels after 15 minutes
    await check('Unpaid order exposes 15m expiresAt and auto-cancels to EXPIRED after 15 minutes', async () => {
      const userD = await registerUser('userd@example.com', 'User Delta', '114.10.78.75');
      const createRes = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          Cookie: userD.cookie,
          'X-CSRF-Token': userD.csrf,
          'X-Forwarded-For': '114.10.78.75',
        },
        body: JSON.stringify({
          items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
          addonIds: [],
          customer: {
            name: 'User Delta',
            email: 'userd@example.com',
            whatsapp: '081234567890',
            brief: 'Tes pembatalan otomatis pesanan belum dibayar setelah 15 menit.',
            referenceUrl: '',
          },
        }),
      });
      assert.equal(createRes.status, 201);
      const created = (await createRes.json()) as {
        order: { orderCode: string; status: string; expiresAt?: string };
      };
      assert.equal(created.order.status, 'PENDING_PAYMENT');
      assert(Boolean(created.order.expiresAt), 'expiresAt must be included in order receipt');

      // Simulate 16 minutes elapsed -> auto-expiry transitions PENDING_PAYMENT -> EXPIRED
      const expiredCount = expireStalePendingOrders(Date.now() + 16 * 60 * 1000);
      assert(expiredCount >= 1, 'Expected at least 1 stale pending order to auto-expire');

      const mineRes = await fetch(`${baseUrl}/api/orders/mine`, {
        headers: { Cookie: userD.cookie, 'X-Forwarded-For': '114.10.78.75' },
      });
      assert.equal(mineRes.status, 200);
      const mine = (await mineRes.json()) as {
        orders: Array<{ orderCode: string; status: string }>;
      };
      const target = mine.orders.find((o) => o.orderCode === created.order.orderCode);
      assert.equal(target?.status, 'EXPIRED');
    });

    // 11. Email domain deliverability validation (anti-typo, anti-disposable, valid TLD)
    await check('verifyEmailDomainDeliverable blocks typos/disposable domains and accepts valid email domains', async () => {
      const typo = await verifyEmailDomainDeliverable('pembeli@gmai.com', { forceCheck: true, skipDns: true });
      assert.equal(typo.ok, false);
      assert(typo.reason?.includes('gmail.com'), 'Typo rejection should suggest gmail.com');

      const fake = await verifyEmailDomainDeliverable('test@mailinator.com', { forceCheck: true, skipDns: true });
      assert.equal(fake.ok, false);

      const badTld = await verifyEmailDomainDeliverable('user@domain.123', { forceCheck: true, skipDns: true });
      assert.equal(badTld.ok, false);

      const valid = await verifyEmailDomainDeliverable('klien@gmail.com', { forceCheck: true, skipDns: true });
      assert.equal(valid.ok, true);
    });

    // 12. Interactive voucher validation endpoint ("Tukar" button before checkout)
    await check('POST /api/vouchers/validate previews discount on valid code & rejects invalid code', async () => {
      const userE = await registerUser('usere@example.com', 'User Echo', '114.10.78.76');
      const okRes = await fetch(`${baseUrl}/api/vouchers/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          Cookie: userE.cookie,
          'X-CSRF-Token': userE.csrf,
          'X-Forwarded-For': '114.10.78.76',
        },
        body: JSON.stringify({
          code: 'UJI10',
          items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 30, quantity: 1 }],
          addonIds: [],
        }),
      });
      assert.equal(okRes.status, 200);
      const okData = (await okRes.json()) as {
        ok: boolean;
        code: string;
        discountPercent: number;
        discountIdr: number;
        finalTotalIdr: number;
      };
      assert.equal(okData.ok, true);
      assert.equal(okData.code, 'UJI10');
      assert.equal(okData.discountPercent, 10);
      assert.equal(okData.discountIdr, 7500);
      assert.equal(okData.finalTotalIdr, 67500);

      const badRes = await fetch(`${baseUrl}/api/vouchers/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:5173',
          Cookie: userE.cookie,
          'X-CSRF-Token': userE.csrf,
          'X-Forwarded-For': '114.10.78.76',
        },
        body: JSON.stringify({
          code: 'KODEPALSU99',
          items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 30, quantity: 1 }],
          addonIds: [],
        }),
      });
      assert.equal(badRes.status, 400);
    });

    console.log(`\nALL ${passed} SERUPAI ADMIN & WAZUH SECURITY TESTS PASSED!`);
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('ADMIN SECURITY TEST FAILED:', err);
  process.exit(1);
});
