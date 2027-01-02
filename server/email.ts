import dns from 'node:dns/promises';
import nodemailer, { type Transporter } from 'nodemailer';
import { config } from './config.js';
import type { StoredOrder } from './db.js';

const COMMON_EMAIL_TYPOS: Record<string, string> = {
  'gmai.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gnail.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'iclod.com': 'icloud.com',
};

const BLOCKED_FAKE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'invalid',
  'localhost',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
]);

export interface EmailDeliverabilityResult {
  ok: boolean;
  reason?: string;
}

/**
 * Verifies that the email domain is not an obvious typo/disposable domain
 * and has valid MX (or A) DNS records so Google Drive access & completion emails can be delivered.
 * Skips live DNS checks during automated tests (NODE_ENV=test).
 */
export async function verifyEmailDomainDeliverable(
  email: string,
  opts?: { forceCheck?: boolean; skipDns?: boolean },
): Promise<EmailDeliverabilityResult> {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: 'Format alamat email tidak valid.' };
  }
  const domain = parts[1];

  if (config.nodeEnv === 'test' && !opts?.forceCheck) {
    return { ok: true };
  }

  if (COMMON_EMAIL_TYPOS[domain]) {
    return {
      ok: false,
      reason: `Domain email "${domain}" tampak salah ketik. Maksud kamu "${COMMON_EMAIL_TYPOS[domain]}"?`,
    };
  }

  if (BLOCKED_FAKE_DOMAINS.has(domain) || !domain.includes('.')) {
    return {
      ok: false,
      reason: 'Gunakan alamat email aktif yang valid (contoh: nama@gmail.com) agar notifikasi dan link Google Drive dapat diterima.',
    };
  }

  const tld = domain.split('.').pop() ?? '';
  if (tld.length < 2 || !/^[a-z]{2,24}$/.test(tld)) {
    return {
      ok: false,
      reason: 'Akhiran domain email tidak valid. Periksa kembali alamat email kamu.',
    };
  }

  if (opts?.skipDns) {
    return { ok: true };
  }

  try {
    const mxPromise = dns.resolveMx(domain);
    const timeoutPromise = new Promise<'timeout'>((resolve) =>
      setTimeout(() => resolve('timeout'), 2500),
    );
    const result = await Promise.race([mxPromise, timeoutPromise]);
    if (result === 'timeout') {
      // Fail-open on slow DNS resolver so legitimate buyers aren't blocked
      return { ok: true };
    }
    if (Array.isArray(result) && result.length > 0) {
      return { ok: true };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code ?? '';
    if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'NXDOMAIN') {
      // Fallback: check A record (RFC 5321 allows fallback to A record when MX is absent)
      try {
        const aRecs = await dns.resolve4(domain);
        if (aRecs.length > 0) return { ok: true };
      } catch {
        return {
          ok: false,
          reason: `Domain email "${domain}" tidak ditemukan atau tidak bisa menerima email. Pastikan email kamu aktif dan benar.`,
        };
      }
    }
    // Transient DNS error -> fail-open
    return { ok: true };
  }

  return {
    ok: false,
    reason: `Domain email "${domain}" tidak memiliki server penerima email yang aktif.`,
  };
}

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!config.smtpConfigured) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === 465,
      auth: {
        user: config.smtpUser,
        pass: config.smtpPass,
      },
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 12_000,
    });
  }
  return cachedTransporter;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtIdr(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

export async function sendAdminOrderPaidEmail(order: StoredOrder): Promise<boolean> {
  const transporter = getTransporter();
  const to = config.adminNotifyEmail;
  if (!transporter || !to) return false;

  const waClean = order.customerWhatsapp.replace(/^0/, '62').replace(/[^0-9]/g, '');
  const adminUrl = `${config.publicBaseUrl}/admin/orders`;
  const subject = `[serupai] Pesanan Lunas ${order.orderCode} — ${fmtIdr(order.totalIdr)}`;

  const itemsHtml = order.items
    .map(
      (i) =>
        `<li><strong>${escapeHtml(i.serviceName)}</strong> · ${escapeHtml(i.styleLabel)} (${i.durationSec}d${i.aspectRatio ? `, ${escapeHtml(i.aspectRatio)}` : ''}) × ${i.quantity} — ${fmtIdr(i.lineTotalIdr)}</li>`,
    )
    .join('');

  const html = `
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F6F5F1;padding:24px;color:#141413;">
    <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(20,20,19,0.12);border-radius:16px;padding:28px;">
      <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#8C6F3D;margin-bottom:6px;">Pesanan Baru Lunas · Estimasi 24 Jam</div>
      <h2 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:400;font-size:28px;">${escapeHtml(order.orderCode)}</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#5F5D57;">Pembayaran telah dikonfirmasi lunas. Segera mulai produksi dan bagikan hasil Google Drive ke email pembeli di bawah ini.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
        <tr><td style="padding:6px 0;color:#8A877F;">Nama / Brand</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(order.customerName)}</td></tr>
        <tr><td style="padding:6px 0;color:#8A877F;">Email Pembeli (Share Drive)</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(order.customerEmail)}</td></tr>
        <tr><td style="padding:6px 0;color:#8A877F;">WhatsApp</td><td style="padding:6px 0;"><a href="https://wa.me/${waClean}" style="color:#141413;">${escapeHtml(order.customerWhatsapp)}</a></td></tr>
        <tr><td style="padding:6px 0;color:#8A877F;">Total Lunas</td><td style="padding:6px 0;font-weight:600;color:#065F46;">${fmtIdr(order.totalIdr)} (${escapeHtml(order.paymentMethod ?? order.paymentProvider)})</td></tr>
      </table>
      <div style="background:#F6F5F1;border-radius:12px;padding:14px;margin-bottom:16px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#8A877F;margin-bottom:6px;">Detail Paket</div>
        <ul style="margin:0;padding-left:18px;font-size:13px;">${itemsHtml}</ul>
        <div style="margin-top:10px;font-size:13px;"><strong>Brief:</strong><br/>${escapeHtml(order.brief).replace(/\n/g, '<br/>')}</div>
        ${order.referenceUrl ? `<div style="margin-top:8px;font-size:12px;"><strong>Referensi:</strong> <a href="${escapeHtml(order.referenceUrl)}">${escapeHtml(order.referenceUrl)}</a></div>` : ''}
      </div>
      <a href="${adminUrl}" style="display:inline-block;background:#141413;color:#F6F5F1;text-decoration:none;padding:11px 20px;border-radius:10px;font-size:13px;font-weight:500;">Buka Pesanan di Portal Admin &rarr;</a>
    </div>
  </div>`;

  const text = [
    `Pesanan Lunas serupai: ${order.orderCode}`,
    `Nama: ${order.customerName}`,
    `Email (Share Drive): ${order.customerEmail}`,
    `WhatsApp: ${order.customerWhatsapp}`,
    `Total: ${fmtIdr(order.totalIdr)}`,
    `Paket: ${order.serviceSummary}`,
    `Brief: ${order.brief}`,
    `Portal Admin: ${adminUrl}`,
  ].join('\n');

  try {
    await transporter.sendMail({
      from: config.smtpFrom,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn('[SERUPAI EMAIL] Failed sending admin paid notice:', err instanceof Error ? err.message : 'error');
    return false;
  }
}

export async function sendCustomerOrderDeliveredEmail(order: StoredOrder): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter || !order.customerEmail) return false;

  const siteUrl = config.publicBaseUrl;
  const subject = `[serupai] Pesanan ${order.orderCode} sudah selesai — Hasil video siap!`;

  const driveButton = order.deliveryUrl
    ? `<a href="${escapeHtml(order.deliveryUrl)}" style="display:inline-block;background:#141413;color:#F6F5F1;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:13px;font-weight:500;margin-right:8px;">Buka Link Google Drive &rarr;</a>`
    : '';

  const html = `
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F6F5F1;padding:24px;color:#141413;">
    <div style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(20,20,19,0.12);border-radius:16px;padding:28px;">
      <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#8C6F3D;margin-bottom:6px;">serupai Studio · Pesanan Selesai</div>
      <h2 style="margin:0 0 10px;font-family:Georgia,serif;font-weight:400;font-size:30px;">Video kamu sudah jadi!</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5F5D57;">Halo <strong>${escapeHtml(order.customerName)}</strong>, pesanan <strong>${escapeHtml(order.orderCode)}</strong> (${escapeHtml(order.serviceSummary)}) telah selesai diproduksi.</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#5F5D57;">Silakan akses hasil video melalui tombol di bawah atau buka menu <strong>Riwayat Pesanan</strong> di website serupai (kamu juga bisa langsung memberikan ulasan &amp; bintang di sana).</p>
      <div style="margin-bottom:20px;">
        ${driveButton}
        <a href="${siteUrl}" style="display:inline-block;background:#ECEAE3;color:#141413;text-decoration:none;padding:12px 18px;border-radius:10px;font-size:13px;font-weight:500;">Cek Riwayat Pesanan</a>
      </div>
      <div style="border-top:1px solid rgba(20,20,19,0.1);padding-top:14px;font-size:12px;color:#8A877F;">
        Termasuk 1x revisi. Jika ada pertanyaan atau permintaan revisi, balas email ini atau hubungi WhatsApp serupai Studio.
      </div>
    </div>
  </div>`;

  const text = [
    `Halo ${order.customerName},`,
    `Pesanan serupai ${order.orderCode} (${order.serviceSummary}) sudah selesai!`,
    order.deliveryUrl ? `Link hasil video (Google Drive): ${order.deliveryUrl}` : '',
    `Kamu juga bisa melihatnya kapan saja melalui menu Riwayat Pesanan di ${siteUrl}.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    await transporter.sendMail({
      from: config.smtpFrom,
      to: order.customerEmail,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn('[SERUPAI EMAIL] Failed sending delivery email:', err instanceof Error ? err.message : 'error');
    return false;
  }
}

export async function sendPasswordResetEmail(
  toEmail: string,
  userName: string,
  resetUrl: string,
): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter || !toEmail) return false;

  const subject = '[serupai] Tautan Atur Ulang Kata Sandi (Berlaku 1 Jam)';
  const html = `
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F6F5F1;padding:24px;color:#141413;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(20,20,19,0.12);border-radius:16px;padding:28px;">
      <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#8C6F3D;margin-bottom:6px;">serupai · Keamanan Akun</div>
      <h2 style="margin:0 0 12px;font-family:Georgia,serif;font-weight:400;font-size:28px;">Atur ulang kata sandi</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5F5D57;">Halo <strong>${escapeHtml(userName)}</strong>, kami menerima permintaan untuk mengatur ulang kata sandi akun kamu. Tautan ini hanya berlaku <strong>1 jam</strong> dan hanya bisa dipakai <strong>satu kali</strong>.</p>
      <div style="margin-bottom:20px;">
        <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#141413;color:#F6F5F1;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:13px;font-weight:500;">Atur Ulang Kata Sandi &rarr;</a>
      </div>
      <div style="border-top:1px solid rgba(20,20,19,0.1);padding-top:14px;font-size:12px;color:#8A877F;">
        Jika kamu tidak merasa meminta reset kata sandi, abaikan email ini. Kata sandi akunmu tetap aman.
      </div>
    </div>
  </div>`;

  const text = [
    `Halo ${userName},`,
    'Klik tautan berikut untuk mengatur ulang kata sandi akun serupai (berlaku 1 jam, sekali pakai):',
    resetUrl,
    'Jika kamu tidak merasa meminta ini, abaikan email ini.',
  ].join('\n');

  try {
    await transporter.sendMail({
      from: config.smtpFrom,
      to: toEmail,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn('[SERUPAI EMAIL] Failed sending reset email:', err instanceof Error ? err.message : 'error');
    return false;
  }
}
