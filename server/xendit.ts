import { config } from './config.js';
import { generateSandboxInvoiceId } from './crypto.js';
import type { ComputedQuote } from './pricing.js';

const XENDIT_INVOICE_ENDPOINT = 'https://api.xendit.co/v2/invoices';

const ALLOWED_XENDIT_CHECKOUT_HOSTS = new Set([
  'checkout.xendit.co',
  'checkout-staging.xendit.co',
]);

export function isAllowedXenditCheckoutUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.username === '' &&
      parsed.password === '' &&
      parsed.port === '' &&
      ALLOWED_XENDIT_CHECKOUT_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export interface CreatedInvoiceResult {
  invoiceId: string;
  invoiceUrl: string | null;
  expiresAt: string;
  paymentMode: 'xendit_live' | 'sandbox_demo';
}

export interface CreateInvoiceInput {
  orderCode: string;
  quote: ComputedQuote;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
}

export async function createPaymentInvoice(input: CreateInvoiceInput): Promise<CreatedInvoiceResult> {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  if (config.paymentMode === 'sandbox_demo') {
    return {
      invoiceId: generateSandboxInvoiceId(),
      invoiceUrl: null,
      expiresAt,
      paymentMode: 'sandbox_demo',
    };
  }

  if (config.paymentMode !== 'xendit_live' || !config.xenditSecretKey) {
    throw new Error('XENDIT_UNCONFIGURED');
  }

  const basicAuth = Buffer.from(`${config.xenditSecretKey}:`, 'utf8').toString('base64');
  // Fixed configured authority — never derived from client Host headers
  const successRedirectUrl = `${config.publicBaseUrl}/?payment=success&order=${encodeURIComponent(input.orderCode)}`;
  const failureRedirectUrl = `${config.publicBaseUrl}/?payment=failed&order=${encodeURIComponent(input.orderCode)}`;

  const payload = {
    external_id: input.orderCode,
    amount: input.quote.totalIdr,
    currency: 'IDR',
    payer_email: input.customerEmail,
    should_send_email: false,
    description: `SerupAI — ${input.quote.serviceSummary} (Pengerjaan 1 Hari)`,
    invoice_duration: 86400,
    customer: {
      given_names: input.customerName,
      email: input.customerEmail,
      mobile_number: input.customerWhatsapp,
    },
    items: [
      ...input.quote.items.map((item) => ({
        name: `${item.serviceName} - ${item.styleLabel} (${item.durationSec} detik)`,
        quantity: item.quantity,
        price: item.unitPriceIdr,
      })),
      ...input.quote.addons.map((addon) => ({
        name: `Add-on: ${addon.label}`,
        quantity: 1,
        price: addon.priceIdr,
      })),
    ],
    success_redirect_url: successRedirectUrl,
    failure_redirect_url: failureRedirectUrl,
  };

  const response = await fetch(XENDIT_INVOICE_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`XENDIT_API_ERROR_${response.status}`);
  }

  const body = (await response.json()) as {
    id?: unknown;
    invoice_url?: unknown;
    expiry_date?: unknown;
  };

  if (
    typeof body.id !== 'string' ||
    typeof body.invoice_url !== 'string' ||
    !isAllowedXenditCheckoutUrl(body.invoice_url)
  ) {
    throw new Error('XENDIT_INVALID_RESPONSE');
  }

  return {
    invoiceId: body.id,
    invoiceUrl: body.invoice_url,
    expiresAt: typeof body.expiry_date === 'string' ? body.expiry_date : expiresAt,
    paymentMode: 'xendit_live',
  };
}

export interface XenditLiveInvoiceVerification {
  id: string;
  externalId: string;
  status: string;
  amount: number;
  paidAmount: number | null;
  currency: string;
  paymentMethod: string | null;
  paidAt: string | null;
}

/**
 * Defense-in-depth server-to-server invoice verification against Xendit's live API.
 * Even if an attacker ever leaked the webhook callback token, they cannot spoof a PAID
 * order because we independently re-fetch the authoritative invoice record from Xendit.
 */
export async function verifyInvoiceWithXenditApi(
  invoiceId: string,
): Promise<XenditLiveInvoiceVerification> {
  if (!config.xenditSecretKey) {
    throw new Error('XENDIT_UNCONFIGURED');
  }
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(invoiceId)) {
    throw new Error('XENDIT_INVALID_INVOICE_ID');
  }

  const basicAuth = Buffer.from(`${config.xenditSecretKey}:`, 'utf8').toString('base64');
  const response = await fetch(`${XENDIT_INVOICE_ENDPOINT}/${encodeURIComponent(invoiceId)}`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      Accept: 'application/json',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`XENDIT_VERIFY_HTTP_${response.status}`);
  }

  const body = (await response.json()) as {
    id?: unknown;
    external_id?: unknown;
    status?: unknown;
    amount?: unknown;
    paid_amount?: unknown;
    currency?: unknown;
    payment_method?: unknown;
    paid_at?: unknown;
  };

  if (
    typeof body.id !== 'string' ||
    typeof body.external_id !== 'string' ||
    typeof body.status !== 'string' ||
    typeof body.amount !== 'number' ||
    typeof body.currency !== 'string'
  ) {
    throw new Error('XENDIT_VERIFY_INVALID_BODY');
  }

  return {
    id: body.id,
    externalId: body.external_id,
    status: body.status.trim().toUpperCase(),
    amount: Math.round(body.amount),
    paidAmount: typeof body.paid_amount === 'number' ? Math.round(body.paid_amount) : null,
    currency: body.currency.trim().toUpperCase(),
    paymentMethod: typeof body.payment_method === 'string' ? body.payment_method : null,
    paidAt: typeof body.paid_at === 'string' ? body.paid_at : null,
  };
}
