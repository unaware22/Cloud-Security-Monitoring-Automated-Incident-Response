import crypto from 'node:crypto';
import { config } from './config.js';

export interface CreateSnapTransactionParams {
  orderId: string;
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  productName: string;
  paymentMethod?: string;
}

export interface SnapTransactionResponse {
  token: string;
  redirectUrl: string;
  orderId: string;
}

export interface MidtransStatusResponse {
  status_code: string;
  status_message: string;
  transaction_id: string;
  order_id: string;
  gross_amount: string;
  payment_type: string;
  transaction_time: string;
  transaction_status:
    | 'capture'
    | 'settlement'
    | 'pending'
    | 'deny'
    | 'cancel'
    | 'expire'
    | 'refund'
    | 'chargeback';
  fraud_status?: 'accept' | 'challenge' | 'deny';
  signature_key?: string;
}

export function isConfirmedMidtransPayment(
  status: MidtransStatusResponse,
  orderId: string,
  amount: number,
): boolean {
  if (
    status.order_id !== orderId ||
    status.status_code !== '200' ||
    !Number.isFinite(Number(status.gross_amount)) ||
    Math.round(Number(status.gross_amount)) !== Math.round(amount) ||
    status.fraud_status === 'deny' ||
    status.fraud_status === 'challenge'
  ) {
    return false;
  }
  return status.transaction_status === 'settlement' || status.transaction_status === 'capture';
}

function getMidtransUrls() {
  const isProduction = config.midtransIsProduction;
  return {
    isProduction,
    snapUrl: isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    apiUrl: isProduction
      ? 'https://api.midtrans.com/v2'
      : 'https://api.sandbox.midtrans.com/v2',
  };
}

export async function createMidtransSnapTransaction(
  params: CreateSnapTransactionParams,
): Promise<SnapTransactionResponse> {
  const serverKey = config.midtransServerKey;
  if (!serverKey || serverKey.includes('REPLACE_ME')) {
    throw new Error('MIDTRANS_UNCONFIGURED');
  }

  const { snapUrl } = getMidtransUrls();
  const baseUrl = config.publicBaseUrl;
  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

  const payload = {
    transaction_details: {
      order_id: params.orderId,
      gross_amount: Math.round(params.grossAmount),
    },
    customer_details: {
      first_name: params.customerName.slice(0, 60),
      email: params.customerEmail,
      phone: params.customerPhone || undefined,
    },
    item_details: [
      {
        id: 'serupai-video-pack',
        price: Math.round(params.grossAmount),
        quantity: 1,
        name: params.productName.slice(0, 50),
      },
    ],
    expiry: {
      unit: 'minute',
      duration: 15,
    },
    callbacks: {
      finish: `${baseUrl}/?order=${encodeURIComponent(params.orderId)}&payment=finish`,
      unfinish: `${baseUrl}/?order=${encodeURIComponent(params.orderId)}&payment=pending`,
      error: `${baseUrl}/?order=${encodeURIComponent(params.orderId)}&payment=error`,
    },
  };

  const res = await fetch(snapUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    throw new Error(`Midtrans Snap HTTP ${res.status}`);
  }

  const data = (await res.json()) as { token?: string; redirect_url?: string };
  if (!data.token || !data.redirect_url) {
    throw new Error('Midtrans Snap returned incomplete response');
  }

  return {
    token: data.token,
    redirectUrl: data.redirect_url,
    orderId: params.orderId,
  };
}

export async function checkMidtransTransactionStatus(
  orderId: string,
): Promise<MidtransStatusResponse | null> {
  const serverKey = config.midtransServerKey;
  if (!serverKey || serverKey.includes('REPLACE_ME')) return null;

  const { apiUrl } = getMidtransUrls();
  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

  try {
    const res = await fetch(`${apiUrl}/${encodeURIComponent(orderId)}/status`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    return (await res.json()) as MidtransStatusResponse;
  } catch {
    return null;
  }
}

export function verifyMidtransSignatureWithKey(
  params: {
    orderId: string;
    statusCode: string;
    grossAmount: string;
    signatureKey: string;
  },
  serverKey: string,
): boolean {
  if (!serverKey || serverKey.includes('REPLACE_ME')) return false;
  if (
    typeof params.signatureKey !== 'string' ||
    typeof params.orderId !== 'string' ||
    typeof params.statusCode !== 'string' ||
    typeof params.grossAmount !== 'string'
  ) {
    return false;
  }

  const rawPayload = `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`;
  const expected = Buffer.from(crypto.createHash('sha512').update(rawPayload).digest('hex'));
  const supplied = Buffer.from(params.signatureKey.toLowerCase());
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  return verifyMidtransSignatureWithKey(params, config.midtransSignatureKey || config.midtransServerKey);
}
