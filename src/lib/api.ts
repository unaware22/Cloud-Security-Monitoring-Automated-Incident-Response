import type {
  DurationSec,
  OrderStatus,
  ServiceId,
  VideoAspectRatio,
} from '../../shared/catalog';

export interface AuthUserDto {
  id: number;
  name: string;
  email: string;
  whatsapp: string;
  authProvider?: 'local' | 'google';
  createdAt: string;
}

export interface OrderLineItemDto {
  serviceId: ServiceId;
  serviceName: string;
  styleId: string;
  styleLabel: string;
  durationSec: DurationSec;
  aspectRatio?: VideoAspectRatio;
  quantity: number;
  unitPriceIdr: number;
  lineTotalIdr: number;
}

export interface OrderReceiptDto {
  orderCode: string;
  status: OrderStatus;
  paymentMode: 'xendit_live' | 'sandbox_demo';
  paymentProvider?: 'midtrans_sandbox' | 'midtrans_production' | 'xendit_live' | 'sandbox_demo';
  paymentMethod: string | null;
  xenditInvoiceId: string;
  xenditInvoiceUrl: string | null;
  midtransToken?: string | null;
  midtransRedirectUrl?: string | null;
  paymentUrl?: string | null;
  voucherCode?: string | null;
  discountIdr?: number;
  deliveryUrl?: string | null;
  customerName: string;
  customerEmailMasked: string;
  items: OrderLineItemDto[];
  addons: { id: string; label: string; priceIdr: number }[];
  serviceSummary: string;
  subtotalIdr: number;
  addonsTotalIdr: number;
  totalIdr: number;
  currency: 'IDR';
  turnaroundHours: number;
  turnaroundLabel: string;
  paidAt: string | null;
  estimatedDeliveryAt: string | null;
  expiresAt?: string | null;
  reviewSubmitted: boolean;
  canSubmitReview: boolean;
  createdAt: string;
}

export interface AuthSessionResponseDto {
  user: AuthUserDto | null;
  csrfToken: string | null;
  orders: OrderReceiptDto[];
  googleAuthEnabled?: boolean;
  turnstileSiteKey?: string;
}

export interface CreateOrderRequestDto {
  items: {
    serviceId: ServiceId;
    styleId: string;
    durationSec: DurationSec;
    aspectRatio?: VideoAspectRatio;
    quantity: number;
  }[];
  addonIds: string[];
  voucherCode?: string;
  turnstileToken?: string;
  customer: {
    name: string;
    email: string;
    whatsapp: string;
    brief: string;
    referenceUrl?: string;
  };
}

export interface PublicReviewDto {
  id: number;
  displayName: string;
  rating: number;
  comment: string;
  serviceIds: ServiceId[];
  serviceSummary: string;
  verified: true;
  createdAt: string;
}

export interface ReviewStatsDto {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const ALLOWED_PAYMENT_HOSTS = new Set([
  'checkout.xendit.co',
  'checkout-staging.xendit.co',
  'app.sandbox.midtrans.com',
  'app.midtrans.com',
]);

export function isSafeXenditCheckoutUrl(rawUrl: string | null | undefined): rawUrl is string {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.username === '' &&
      parsed.password === '' &&
      parsed.port === '' &&
      ALLOWED_PAYMENT_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error ?? `Permintaan gagal (${res.status}).`);
  }
  return data;
}

// --- Auth API (HttpOnly session cookie + session-bound X-CSRF-Token) ---

export async function fetchSession(): Promise<AuthSessionResponseDto> {
  const res = await fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<AuthSessionResponseDto>(res);
}

export async function registerAccount(payload: {
  name: string;
  email: string;
  whatsapp: string;
  password: string;
}): Promise<AuthSessionResponseDto> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<AuthSessionResponseDto>(res);
}

export async function loginAccount(payload: {
  email: string;
  password: string;
  turnstileToken?: string;
}): Promise<AuthSessionResponseDto> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<AuthSessionResponseDto>(res);
}

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email }),
  });
  return parseJsonResponse<{ ok: boolean; message: string }>(res);
}

export async function confirmPasswordReset(
  token: string,
  password: string,
  turnstileToken?: string,
): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/auth/reset-password', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      token,
      password,
      ...(turnstileToken ? { turnstileToken } : {}),
    }),
  });
  return parseJsonResponse<{ ok: boolean; message: string }>(res);
}

export async function logoutAccount(csrfToken: string): Promise<void> {
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-CSRF-Token': csrfToken, Accept: 'application/json' },
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

// --- Orders API ---

export async function fetchMyOrders(): Promise<{ orders: OrderReceiptDto[] }> {
  const res = await fetch('/api/orders/mine', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<{ orders: OrderReceiptDto[] }>(res);
}

export interface ValidateVoucherResponseDto {
  ok: true;
  code: string;
  discountPercent: number;
  originalTotalIdr: number;
  discountIdr: number;
  finalTotalIdr: number;
}

export async function validateVoucher(
  payload: {
    code: string;
    items: CreateOrderRequestDto['items'];
    addonIds: string[];
  },
  csrfToken: string,
): Promise<ValidateVoucherResponseDto> {
  const res = await fetch('/api/vouchers/validate', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<ValidateVoucherResponseDto>(res);
}

export async function createOrder(
  payload: CreateOrderRequestDto,
  csrfToken: string,
): Promise<{ order: OrderReceiptDto; invoiceExpiresAt: string }> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ order: OrderReceiptDto; invoiceExpiresAt: string }>(res);
}

export async function simulateSandboxPayment(
  orderCode: string,
  csrfToken: string,
): Promise<{ simulated: boolean; duplicate: boolean; order: OrderReceiptDto }> {
  const res = await fetch('/api/sandbox/simulate-payment', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json',
    },
    body: JSON.stringify({ orderCode }),
  });
  return parseJsonResponse<{ simulated: boolean; duplicate: boolean; order: OrderReceiptDto }>(res);
}

// --- Reviews API ---

export async function fetchReviews(
  service: 'all' | ServiceId = 'all',
): Promise<{ reviews: PublicReviewDto[]; stats: ReviewStatsDto }> {
  const params = new URLSearchParams({ service, limit: '24' });
  const res = await fetch(`/api/reviews?${params.toString()}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<{ reviews: PublicReviewDto[]; stats: ReviewStatsDto }>(res);
}

export async function submitVerifiedReview(
  payload: {
    orderCode: string;
    serviceId?: ServiceId;
    rating: number;
    displayName: string;
    comment: string;
  },
  csrfToken: string,
): Promise<{ review: PublicReviewDto; stats: ReviewStatsDto }> {
  const res = await fetch('/api/reviews', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ review: PublicReviewDto; stats: ReviewStatsDto }>(res);
}
