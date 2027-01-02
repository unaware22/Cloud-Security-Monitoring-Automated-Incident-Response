import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import type { OrderStatus, ServiceId } from '../shared/catalog.js';
import { config } from './config.js';
import type { PricedAddon, PricedLineItem } from './pricing.js';

export interface StoredUser {
  id: number;
  email: string;
  name: string;
  whatsapp: string;
  passwordHash: string;
  googleSub: string | null;
  authProvider: 'local' | 'google';
  createdAt: string;
}

export interface StoredSession {
  id: number;
  tokenHash: string;
  userId: number;
  csrfToken: string;
  expiresAt: string;
  createdAt: string;
}

export interface StoredOrder {
  id: number;
  userId: number | null;
  orderCode: string;
  accessTokenHash: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  brief: string;
  referenceUrl: string;
  items: PricedLineItem[];
  addons: PricedAddon[];
  serviceIds: ServiceId[];
  serviceSummary: string;
  subtotalIdr: number;
  addonsTotalIdr: number;
  totalIdr: number;
  currency: 'IDR';
  turnaroundHours: number;
  status: OrderStatus;
  paymentMode: 'xendit_live' | 'sandbox_demo';
  paymentProvider: 'midtrans_sandbox' | 'midtrans_production' | 'xendit_live' | 'sandbox_demo';
  xenditInvoiceId: string;
  xenditInvoiceUrl: string | null;
  midtransToken: string | null;
  midtransRedirectUrl: string | null;
  voucherCode: string | null;
  discountIdr: number;
  deliveryUrl: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  estimatedDeliveryAt: string | null;
  reviewSubmitted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicReview {
  id: number;
  displayName: string;
  rating: number;
  comment: string;
  serviceIds: ServiceId[];
  serviceSummary: string;
  verified: true;
  createdAt: string;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  google_sub TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'local',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  order_code TEXT NOT NULL UNIQUE,
  access_token_hash TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_whatsapp TEXT NOT NULL,
  brief TEXT NOT NULL,
  reference_url TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  addons_json TEXT NOT NULL,
  service_ids_json TEXT NOT NULL,
  service_summary TEXT NOT NULL,
  subtotal_idr INTEGER NOT NULL CHECK(subtotal_idr > 0),
  addons_total_idr INTEGER NOT NULL CHECK(addons_total_idr >= 0),
  total_idr INTEGER NOT NULL CHECK(total_idr > 0),
  currency TEXT NOT NULL CHECK(currency = 'IDR'),
  turnaround_hours INTEGER NOT NULL DEFAULT 24 CHECK(turnaround_hours = 24),
  status TEXT NOT NULL CHECK(status IN ('PENDING_PAYMENT', 'PAID', 'IN_PRODUCTION', 'DELIVERED', 'EXPIRED', 'FAILED')),
  payment_mode TEXT NOT NULL CHECK(payment_mode IN ('xendit_live', 'sandbox_demo')),
  xendit_invoice_id TEXT NOT NULL UNIQUE,
  xendit_invoice_url TEXT,
  payment_method TEXT,
  paid_at TEXT,
  estimated_delivery_at TEXT,
  review_submitted INTEGER NOT NULL DEFAULT 0 CHECK(review_submitted IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL,
  event_key TEXT NOT NULL UNIQUE,
  order_code TEXT NOT NULL,
  status_received TEXT NOT NULL,
  amount_idr INTEGER NOT NULL,
  processed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  order_code TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  service_ids_json TEXT NOT NULL,
  service_summary TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 1 CHECK(is_verified = 1),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_invoice ON orders(xendit_invoice_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews(created_at DESC);
`;

const STARTER_VERIFIED_REVIEWS: ReadonlyArray<{
  orderCode: string;
  displayName: string;
  rating: number;
  comment: string;
  serviceIds: ServiceId[];
  serviceSummary: string;
  createdAt: string;
}> = [
  {
    orderCode: 'SR-261221-A4K9P2',
    displayName: 'Nadia Kartika — Brand Skincare Lokal',
    rating: 5,
    comment:
      'Pesan paket UGC Realistic gaya Vlog 30 detik, besoknya belum 24 jam sudah dikirim. Ekspresi wajah & lip-sync bahasa Indonesianya natural banget, langsung naik CTR iklan TikTok kami.',
    serviceIds: ['ugc'],
    serviceSummary: 'Video Kreator (UGC) (Vlog 30d)',
    createdAt: '2026-12-21T09:15:00.000Z',
  },
  {
    orderCode: 'SR-261223-M7R2W8',
    displayName: 'Bima Saputra — Owner Coffee Roastery',
    rating: 5,
    comment:
      'Order Ganti Karakter (Motion Control) 30 detik buat ganti talent joget jadi maskot gelas kopi kami. Gerakannya mulus, bayangan di lantai nyatu, harganya jauh lebih hemat dibanding bikin 3D manual.',
    serviceIds: ['motion_control'],
    serviceSummary: 'Ganti Karakter (Motion Control) (Maskot Brand 30d)',
    createdAt: '2026-12-23T14:40:00.000Z',
  },
  {
    orderCode: 'SR-261225-Q3V8N5',
    displayName: 'Raka Pratama — Agensi UMKM Digital',
    rating: 5,
    comment:
      'Animasi Iklan (Motion Graphics) 30 detik untuk promo flash sale rapi dan punchy. Transisinya halus 60fps, warna pas ikut brand guideline kami, dan pengerjaan beneran 1 hari selesai.',
    serviceIds: ['motion_graphics'],
    serviceSummary: 'Animasi Iklan (Motion Graphics) (Promo Produk 30d)',
    createdAt: '2026-12-25T11:20:00.000Z',
  },
  {
    orderCode: 'SR-261227-T6H4C9',
    displayName: 'Salsa & Co. Fashion Studio',
    rating: 4,
    comment:
      'Ambil bundle Video Kreator (UGC) OOTD 45 detik + Promosi Produk 15 detik. Kualitas cahaya & tekstur kain kelihatan real. Sempat minta revisi kecil di subtitle dan langsung beres di hari yang sama.',
    serviceIds: ['ugc'],
    serviceSummary: 'Video Kreator (UGC) (OOTD 45d) + Video Kreator (UGC) (Promosi Produk 15d)',
    createdAt: '2026-12-27T16:05:00.000Z',
  },
];

let dbInstance: Database | null = null;
let dbFilePath = config.dbPath;
let writeChain: Promise<void> = Promise.resolve();

type DbInitHook = (db: Database, persist: () => void) => Promise<void> | void;
const onInitHooks: DbInitHook[] = [];

export function registerDbInitHook(hook: DbInitHook): void {
  onInitHooks.push(hook);
}

export function getDbHandle(): Database {
  return requireDb();
}

export function persistDbNow(): void {
  persistDatabase();
}

export function withDbLock<T>(task: () => Promise<T> | T): Promise<T> {
  const next = writeChain.then(() => task());
  writeChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function persistDatabase(): void {
  if (!dbInstance) return;
  const dir = path.dirname(dbFilePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const data = dbInstance.export();
  const tempPath = `${dbFilePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data), { mode: 0o600 });
  fs.renameSync(tempPath, dbFilePath);
}

function ensureColumnExists(db: Database, table: string, column: string, ddl: string): void {
  const res = db.exec(`PRAGMA table_info(${table});`);
  const cols = new Set((res[0]?.values ?? []).map((row) => String(row[1])));
  if (!cols.has(column)) {
    db.run(`ALTER TABLE ${table} ADD COLUMN ${ddl};`);
  }
}

export async function initDatabase(customPath?: string): Promise<void> {
  if (customPath) {
    dbFilePath = customPath;
  }
  const SQL = await initSqlJs();
  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }
  dbInstance.run('PRAGMA foreign_keys = ON;');
  dbInstance.run(SCHEMA_SQL);

  // Safe forward migration for existing local DB files created before auth/Google columns existed
  ensureColumnExists(dbInstance, 'users', 'google_sub', 'google_sub TEXT');
  ensureColumnExists(dbInstance, 'users', 'auth_provider', "auth_provider TEXT NOT NULL DEFAULT 'local'");
  dbInstance.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL');
  ensureColumnExists(dbInstance, 'orders', 'user_id', 'user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
  ensureColumnExists(dbInstance, 'orders', 'payment_provider', "payment_provider TEXT NOT NULL DEFAULT 'xendit_live'");
  ensureColumnExists(dbInstance, 'orders', 'midtrans_token', 'midtrans_token TEXT');
  ensureColumnExists(dbInstance, 'orders', 'midtrans_redirect_url', 'midtrans_redirect_url TEXT');
  ensureColumnExists(dbInstance, 'orders', 'voucher_code', 'voucher_code TEXT');
  ensureColumnExists(dbInstance, 'orders', 'discount_idr', 'discount_idr INTEGER NOT NULL DEFAULT 0');
  ensureColumnExists(dbInstance, 'orders', 'delivery_url', 'delivery_url TEXT');
  ensureColumnExists(dbInstance, 'reviews', 'user_id', 'user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');

  for (const hook of onInitHooks) {
    await hook(dbInstance, persistDatabase);
  }

  // Seed demo starter reviews ONLY in local sandbox/dev mode
  if (config.isSandboxSimulatorEnabled) {
    const countRes = dbInstance.exec('SELECT COUNT(*) AS cnt FROM reviews');
    const existingCount = Number(countRes[0]?.values[0]?.[0] ?? 0);
    if (existingCount === 0) {
      const stmt = dbInstance.prepare(
        `INSERT INTO reviews (order_id, user_id, order_code, display_name, rating, comment, service_ids_json, service_summary, is_verified, created_at)
         VALUES (NULL, NULL, ?, ?, ?, ?, ?, ?, 1, ?)`,
      );
      try {
        for (const seed of STARTER_VERIFIED_REVIEWS) {
          stmt.run([
            seed.orderCode,
            seed.displayName,
            seed.rating,
            seed.comment,
            JSON.stringify(seed.serviceIds),
            seed.serviceSummary,
            seed.createdAt,
          ]);
        }
      } finally {
        stmt.free();
      }
    }
  }

  persistDatabase();
}

function requireDb(): Database {
  if (!dbInstance) throw new Error('Database not initialized');
  return dbInstance;
}

function queryOne<T extends Record<string, SqlValue>>(sql: string, params: SqlValue[]): T | null {
  const db = requireDb();
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    if (!stmt.step()) return null;
    return stmt.getAsObject() as T;
  } finally {
    stmt.free();
  }
}

function queryAll<T extends Record<string, SqlValue>>(sql: string, params: SqlValue[] = []): T[] {
  const db = requireDb();
  const stmt = db.prepare(sql);
  const rows: T[] = [];
  try {
    stmt.bind(params);
    while (stmt.step()) rows.push(stmt.getAsObject() as T);
    return rows;
  } finally {
    stmt.free();
  }
}

function mapRowToUser(row: Record<string, SqlValue>): StoredUser {
  return {
    id: Number(row.id),
    email: String(row.email),
    name: String(row.name),
    whatsapp: String(row.whatsapp),
    passwordHash: String(row.password_hash),
    googleSub: row.google_sub ? String(row.google_sub) : null,
    authProvider: String(row.auth_provider ?? 'local') === 'google' ? 'google' : 'local',
    createdAt: String(row.created_at),
  };
}

function mapRowToSession(row: Record<string, SqlValue>): StoredSession {
  return {
    id: Number(row.id),
    tokenHash: String(row.token_hash),
    userId: Number(row.user_id),
    csrfToken: String(row.csrf_token),
    expiresAt: String(row.expires_at),
    createdAt: String(row.created_at),
  };
}

function mapRowToOrder(row: Record<string, SqlValue>): StoredOrder {
  return {
    id: Number(row.id),
    userId: row.user_id === null || row.user_id === undefined ? null : Number(row.user_id),
    orderCode: String(row.order_code),
    accessTokenHash: String(row.access_token_hash),
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerWhatsapp: String(row.customer_whatsapp),
    brief: String(row.brief),
    referenceUrl: String(row.reference_url ?? ''),
    items: JSON.parse(String(row.items_json)) as PricedLineItem[],
    addons: JSON.parse(String(row.addons_json)) as PricedAddon[],
    serviceIds: JSON.parse(String(row.service_ids_json)) as ServiceId[],
    serviceSummary: String(row.service_summary),
    subtotalIdr: Number(row.subtotal_idr),
    addonsTotalIdr: Number(row.addons_total_idr),
    totalIdr: Number(row.total_idr),
    currency: 'IDR',
    turnaroundHours: Number(row.turnaround_hours),
    status: String(row.status) as OrderStatus,
    paymentMode: String(row.payment_mode) as 'xendit_live' | 'sandbox_demo',
    paymentProvider: String(
      row.payment_provider || row.payment_mode || 'xendit_live',
    ) as StoredOrder['paymentProvider'],
    xenditInvoiceId: String(row.xendit_invoice_id),
    xenditInvoiceUrl: row.xendit_invoice_url ? String(row.xendit_invoice_url) : null,
    midtransToken: row.midtrans_token ? String(row.midtrans_token) : null,
    midtransRedirectUrl: row.midtrans_redirect_url ? String(row.midtrans_redirect_url) : null,
    voucherCode: row.voucher_code ? String(row.voucher_code) : null,
    discountIdr: Number(row.discount_idr ?? 0),
    deliveryUrl: row.delivery_url ? String(row.delivery_url) : null,
    paymentMethod: row.payment_method ? String(row.payment_method) : null,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    estimatedDeliveryAt: row.estimated_delivery_at ? String(row.estimated_delivery_at) : null,
    reviewSubmitted: Number(row.review_submitted) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

// --- Users & Sessions ---

export function findUserByEmail(email: string): StoredUser | null {
  const row = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  return row ? mapRowToUser(row) : null;
}

export function findUserByGoogleSub(googleSub: string): StoredUser | null {
  const row = queryOne('SELECT * FROM users WHERE google_sub = ?', [googleSub]);
  return row ? mapRowToUser(row) : null;
}

export function findUserById(id: number): StoredUser | null {
  const row = queryOne('SELECT * FROM users WHERE id = ?', [id]);
  return row ? mapRowToUser(row) : null;
}

export function insertUser(input: {
  email: string;
  name: string;
  whatsapp: string;
  passwordHash: string;
  googleSub?: string | null;
  authProvider?: 'local' | 'google';
}): StoredUser {
  const db = requireDb();
  const now = new Date().toISOString();
  db.run(
    `INSERT INTO users (email, name, whatsapp, password_hash, google_sub, auth_provider, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.email,
      input.name,
      input.whatsapp,
      input.passwordHash,
      input.googleSub ?? null,
      input.authProvider ?? 'local',
      now,
    ],
  );
  persistDatabase();
  const created = findUserByEmail(input.email);
  if (!created) throw new Error('User insert failed');
  return created;
}

export function linkGoogleSubToUser(userId: number, googleSub: string): StoredUser | null {
  const db = requireDb();
  db.run('UPDATE users SET google_sub = ? WHERE id = ? AND google_sub IS NULL', [
    googleSub,
    userId,
  ]);
  persistDatabase();
  return findUserById(userId);
}

export const ORDER_PAYMENT_TTL_MS = 15 * 60 * 1000;

export function expireStalePendingOrders(nowMs = Date.now()): number {
  const db = requireDb();
  const cutoffIso = new Date(nowMs - ORDER_PAYMENT_TTL_MS).toISOString();
  const countRow = queryOne<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM orders WHERE status = 'PENDING_PAYMENT' AND created_at <= ?`,
    [cutoffIso],
  );
  const staleCount = Number(countRow?.cnt ?? 0);
  if (staleCount <= 0) return 0;

  const nowIso = new Date(nowMs).toISOString();
  db.run(
    `UPDATE orders SET status = 'EXPIRED', updated_at = ? WHERE status = 'PENDING_PAYMENT' AND created_at <= ?`,
    [nowIso, cutoffIso],
  );
  persistDatabase();
  return staleCount;
}

export function countPendingOrdersByUserId(userId: number): number {
  expireStalePendingOrders();
  const row = queryOne(
    `SELECT COUNT(*) AS cnt FROM orders WHERE user_id = ? AND status = 'PENDING_PAYMENT'`,
    [userId],
  );
  return Number(row?.cnt ?? 0);
}

export function insertSession(input: {
  tokenHash: string;
  userId: number;
  csrfToken: string;
  ttlMs: number;
}): StoredSession {
  const db = requireDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.ttlMs).toISOString();
  // Prune expired sessions opportunistically
  db.run('DELETE FROM sessions WHERE expires_at <= ?', [now.toISOString()]);
  db.run(
    `INSERT INTO sessions (token_hash, user_id, csrf_token, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [input.tokenHash, input.userId, input.csrfToken, expiresAt, now.toISOString()],
  );
  persistDatabase();
  const created = queryOne('SELECT * FROM sessions WHERE token_hash = ?', [input.tokenHash]);
  if (!created) throw new Error('Session creation failed');
  return mapRowToSession(created);
}

export function findActiveSessionByTokenHash(tokenHash: string): {
  session: StoredSession;
  user: StoredUser;
} | null {
  const row = queryOne('SELECT * FROM sessions WHERE token_hash = ?', [tokenHash]);
  if (!row) return null;
  const session = mapRowToSession(row);
  if (Date.parse(session.expiresAt) <= Date.now()) {
    deleteSessionById(session.id);
    return null;
  }
  const user = findUserById(session.userId);
  if (!user) {
    deleteSessionById(session.id);
    return null;
  }
  return { session, user };
}

export function deleteSessionById(sessionId: number): void {
  const db = requireDb();
  db.run('DELETE FROM sessions WHERE id = ?', [sessionId]);
  persistDatabase();
}

export function deleteSessionsByUserId(userId: number): void {
  const db = requireDb();
  db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
  persistDatabase();
}

// --- Orders ---

export interface InsertOrderInput {
  userId: number;
  orderCode: string;
  accessTokenHash: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  brief: string;
  referenceUrl: string;
  items: PricedLineItem[];
  addons: PricedAddon[];
  serviceIds: ServiceId[];
  serviceSummary: string;
  subtotalIdr: number;
  addonsTotalIdr: number;
  totalIdr: number;
  paymentMode: 'xendit_live' | 'sandbox_demo';
  paymentProvider?: StoredOrder['paymentProvider'];
  xenditInvoiceId: string;
  xenditInvoiceUrl: string | null;
  midtransToken?: string | null;
  midtransRedirectUrl?: string | null;
  voucherCode?: string | null;
  discountIdr?: number;
}

export function insertOrder(input: InsertOrderInput): StoredOrder {
  const db = requireDb();
  const now = new Date().toISOString();
  db.run(
    `INSERT INTO orders (
      user_id, order_code, access_token_hash, customer_name, customer_email, customer_whatsapp,
      brief, reference_url, items_json, addons_json, service_ids_json, service_summary,
      subtotal_idr, addons_total_idr, total_idr, currency, turnaround_hours,
      status, payment_mode, payment_provider, xendit_invoice_id, xendit_invoice_url,
      midtrans_token, midtrans_redirect_url, voucher_code, discount_idr, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'IDR', 24, 'PENDING_PAYMENT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.userId,
      input.orderCode,
      input.accessTokenHash,
      input.customerName,
      input.customerEmail,
      input.customerWhatsapp,
      input.brief,
      input.referenceUrl,
      JSON.stringify(input.items),
      JSON.stringify(input.addons),
      JSON.stringify(input.serviceIds),
      input.serviceSummary,
      input.subtotalIdr,
      input.addonsTotalIdr,
      input.totalIdr,
      input.paymentMode,
      input.paymentProvider ?? input.paymentMode,
      input.xenditInvoiceId,
      input.xenditInvoiceUrl,
      input.midtransToken ?? null,
      input.midtransRedirectUrl ?? null,
      input.voucherCode ?? null,
      input.discountIdr ?? 0,
      now,
      now,
    ],
  );
  persistDatabase();
  const created = findOrderByCode(input.orderCode);
  if (!created) throw new Error('Order insert verification failed');
  return created;
}

export function findOrderByCode(orderCode: string): StoredOrder | null {
  expireStalePendingOrders();
  const row = queryOne('SELECT * FROM orders WHERE order_code = ?', [orderCode]);
  return row ? mapRowToOrder(row) : null;
}

export function listOrdersByUserId(userId: number, limit = 25): StoredOrder[] {
  expireStalePendingOrders();
  const rows = queryAll(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?',
    [userId, limit],
  );
  return rows.map(mapRowToOrder);
}

export function listAllOrders(limit = 100): StoredOrder[] {
  expireStalePendingOrders();
  const rows = queryAll(
    'SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT ?',
    [limit],
  );
  return rows.map(mapRowToOrder);
}

export function updateOrderAdmin(
  orderCode: string,
  updates: {
    status?: OrderStatus;
    deliveryUrl?: string | null;
    paymentMethod?: string | null;
    paidAt?: string | null;
  },
): StoredOrder | null {
  const existing = findOrderByCode(orderCode);
  if (!existing) return null;
  const db = requireDb();
  const now = new Date().toISOString();
  const nextStatus = updates.status ?? existing.status;
  const nextDeliveryUrl =
    updates.deliveryUrl !== undefined ? updates.deliveryUrl : existing.deliveryUrl;
  const nextPaymentMethod =
    updates.paymentMethod !== undefined ? updates.paymentMethod : existing.paymentMethod;
  const nextPaidAt =
    updates.paidAt !== undefined
      ? updates.paidAt
      : nextStatus === 'PAID' && !existing.paidAt
        ? now
        : existing.paidAt;
  const nextEstDelivery =
    nextPaidAt && !existing.estimatedDeliveryAt
      ? new Date(Date.parse(nextPaidAt) + 24 * 60 * 60 * 1000).toISOString()
      : existing.estimatedDeliveryAt;

  db.run(
    `UPDATE orders
     SET status = ?, delivery_url = ?, payment_method = ?, paid_at = ?, estimated_delivery_at = ?, updated_at = ?
     WHERE order_code = ?`,
    [
      nextStatus,
      nextDeliveryUrl,
      nextPaymentMethod,
      nextPaidAt,
      nextEstDelivery,
      now,
      orderCode,
    ],
  );
  persistDatabase();
  return findOrderByCode(orderCode);
}

export function updateUserPasswordHash(userId: number, passwordHash: string): void {
  const db = requireDb();
  db.run('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
  persistDatabase();
}

export function recordMidtransWebhookAndAdvanceOrder(params: {
  eventKey: string;
  orderCode: string;
  incomingStatus: string;
  amountIdr: number;
  paymentMethod?: string;
  paidAt?: string;
}): TransitionOrderPaymentResult {
  const db = requireDb();
  const order = findOrderByCode(params.orderCode);
  if (!order) {
    return { duplicate: false, updated: false, reason: 'ORDER_NOT_FOUND', order: null };
  }
  if (!Number.isFinite(params.amountIdr) || Math.round(params.amountIdr) !== order.totalIdr) {
    return { duplicate: false, updated: false, reason: 'AMOUNT_MISMATCH', order };
  }

  const existingEvent = queryOne('SELECT id FROM webhook_events WHERE event_key = ?', [
    params.eventKey,
  ]);
  if (existingEvent) {
    return { duplicate: true, updated: false, order };
  }

  const now = new Date().toISOString();
  const st = params.incomingStatus.toLowerCase();
  let nextStatus: OrderStatus | null = null;
  if ((st === 'settlement' || st === 'capture') && order.status === 'PENDING_PAYMENT') {
    nextStatus = 'PAID';
  } else if (st === 'expire' && order.status === 'PENDING_PAYMENT') {
    nextStatus = 'EXPIRED';
  } else if ((st === 'deny' || st === 'cancel') && order.status === 'PENDING_PAYMENT') {
    nextStatus = 'FAILED';
  }

  db.run('BEGIN IMMEDIATE');
  try {
    db.run(
      `INSERT INTO webhook_events (provider, event_key, order_code, status_received, amount_idr, processed_at)
       VALUES ('midtrans', ?, ?, ?, ?, ?)`,
      [params.eventKey, order.orderCode, st.toUpperCase(), Math.round(params.amountIdr), now],
    );
    if (nextStatus === 'PAID') {
      const paidTs = params.paidAt && !Number.isNaN(Date.parse(params.paidAt)) ? params.paidAt : now;
      const deliveryDeadline = new Date(Date.parse(paidTs) + 24 * 60 * 60 * 1000).toISOString();
      db.run(
        `UPDATE orders
         SET status = 'PAID', payment_method = ?, paid_at = ?, estimated_delivery_at = ?, updated_at = ?
         WHERE id = ? AND status = 'PENDING_PAYMENT'`,
        [params.paymentMethod ?? 'MIDTRANS', paidTs, deliveryDeadline, now, order.id],
      );
    } else if (nextStatus === 'EXPIRED' || nextStatus === 'FAILED') {
      db.run(
        `UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND status = 'PENDING_PAYMENT'`,
        [nextStatus, now, order.id],
      );
    }
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  persistDatabase();
  return { duplicate: false, updated: nextStatus !== null, order: findOrderByCode(order.orderCode) };
}

export interface TransitionOrderPaymentResult {
  duplicate: boolean;
  updated: boolean;
  reason?: string;
  order: StoredOrder | null;
}

export function recordWebhookAndAdvanceOrder(params: {
  provider: string;
  eventKey: string;
  orderCode: string;
  invoiceId: string;
  incomingStatus: string;
  amountIdr: number;
  currency: string;
  expectedPaymentMode?: 'xendit_live' | 'sandbox_demo';
  paymentMethod?: string;
  paidAt?: string;
}): TransitionOrderPaymentResult {
  const db = requireDb();

  const order = findOrderByCode(params.orderCode);
  if (!order) {
    return { duplicate: false, updated: false, reason: 'ORDER_NOT_FOUND', order: null };
  }
  if (params.expectedPaymentMode && order.paymentMode !== params.expectedPaymentMode) {
    return { duplicate: false, updated: false, reason: 'PAYMENT_MODE_MISMATCH', order };
  }
  if (order.xenditInvoiceId !== params.invoiceId) {
    return { duplicate: false, updated: false, reason: 'INVOICE_MISMATCH', order };
  }
  if (params.currency.toUpperCase() !== order.currency) {
    return { duplicate: false, updated: false, reason: 'CURRENCY_MISMATCH', order };
  }
  if (!Number.isSafeInteger(params.amountIdr) || params.amountIdr !== order.totalIdr) {
    return { duplicate: false, updated: false, reason: 'AMOUNT_MISMATCH', order };
  }

  const existingEvent = queryOne('SELECT id FROM webhook_events WHERE event_key = ?', [params.eventKey]);
  if (existingEvent) {
    return { duplicate: true, updated: false, order };
  }

  const now = new Date().toISOString();
  const normalizedStatus = params.incomingStatus.toUpperCase();

  let nextStatus: OrderStatus | null = null;
  if (
    (normalizedStatus === 'PAID' || normalizedStatus === 'SETTLED') &&
    order.status === 'PENDING_PAYMENT'
  ) {
    nextStatus = 'PAID';
  } else if (normalizedStatus === 'EXPIRED' && order.status === 'PENDING_PAYMENT') {
    nextStatus = 'EXPIRED';
  } else if (normalizedStatus === 'FAILED' && order.status === 'PENDING_PAYMENT') {
    nextStatus = 'FAILED';
  }

  db.run('BEGIN IMMEDIATE');
  try {
    db.run(
      `INSERT INTO webhook_events (provider, event_key, order_code, status_received, amount_idr, processed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [params.provider, params.eventKey, order.orderCode, normalizedStatus, params.amountIdr, now],
    );

    if (nextStatus === 'PAID') {
      const paidTimestamp = params.paidAt && !Number.isNaN(Date.parse(params.paidAt)) ? params.paidAt : now;
      const deliveryDeadline = new Date(Date.parse(paidTimestamp) + 24 * 60 * 60 * 1000).toISOString();
      db.run(
        `UPDATE orders
         SET status = 'PAID',
             payment_method = ?,
             paid_at = ?,
             estimated_delivery_at = ?,
             updated_at = ?
         WHERE id = ? AND status = 'PENDING_PAYMENT'`,
        [params.paymentMethod ?? 'XENDIT_INVOICE', paidTimestamp, deliveryDeadline, now, order.id],
      );
    } else if (nextStatus === 'EXPIRED' || nextStatus === 'FAILED') {
      db.run(
        `UPDATE orders
         SET status = ?, updated_at = ?
         WHERE id = ? AND status = 'PENDING_PAYMENT'`,
        [nextStatus, now, order.id],
      );
    }

    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  persistDatabase();
  return {
    duplicate: false,
    updated: nextStatus !== null,
    order: findOrderByCode(order.orderCode),
  };
}

// --- Verified Account+Order-Bound Reviews ---

export function createVerifiedReviewAtomic(params: {
  order: StoredOrder;
  userId: number;
  serviceId?: ServiceId;
  rating: number;
  displayName: string;
  comment: string;
}): PublicReview {
  const db = requireDb();
  const now = new Date().toISOString();

  // Scope review metadata strictly to the purchased product when specified
  let targetServiceIds: ServiceId[] = params.order.serviceIds;
  let targetServiceSummary = params.order.serviceSummary;
  if (params.serviceId) {
    if (!params.order.serviceIds.includes(params.serviceId)) {
      throw new Error('PRODUCT_NOT_PURCHASED_IN_ORDER');
    }
    const matchingItems = params.order.items.filter((item) => item.serviceId === params.serviceId);
    targetServiceIds = [params.serviceId];
    if (matchingItems.length > 0) {
      targetServiceSummary = matchingItems
        .map(
          (i) =>
            `${i.quantity > 1 ? `${i.quantity}x ` : ''}${i.serviceName} (${i.styleLabel} ${i.durationSec}d)`,
        )
        .join(' + ');
    }
  }

  db.run('BEGIN IMMEDIATE');
  try {
    db.run(
      `UPDATE orders
       SET review_submitted = 1, updated_at = ?
       WHERE id = ? AND user_id = ? AND review_submitted = 0 AND status IN ('PAID', 'IN_PRODUCTION', 'DELIVERED')`,
      [now, params.order.id, params.userId],
    );
    const modified = db.getRowsModified();
    if (modified !== 1) {
      throw new Error('REVIEW_NOT_ELIGIBLE_OR_ALREADY_SUBMITTED');
    }

    db.run(
      `INSERT INTO reviews (order_id, user_id, order_code, display_name, rating, comment, service_ids_json, service_summary, is_verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        params.order.id,
        params.userId,
        params.order.orderCode,
        params.displayName,
        params.rating,
        params.comment,
        JSON.stringify(targetServiceIds),
        targetServiceSummary,
        now,
      ],
    );

    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  persistDatabase();

  const row = queryOne(
    'SELECT id, display_name, rating, comment, service_ids_json, service_summary, created_at FROM reviews WHERE order_id = ?',
    [params.order.id],
  );
  if (!row) throw new Error('Review creation lookup failed');

  return {
    id: Number(row.id),
    displayName: String(row.display_name),
    rating: Number(row.rating),
    comment: String(row.comment),
    serviceIds: JSON.parse(String(row.service_ids_json)) as ServiceId[],
    serviceSummary: String(row.service_summary),
    verified: true,
    createdAt: String(row.created_at),
  };
}

export function listPublicReviews(serviceFilter: 'all' | ServiceId, limit: number): {
  reviews: PublicReview[];
  stats: ReviewStats;
} {
  const allRows = queryAll(
    'SELECT id, display_name, rating, comment, service_ids_json, service_summary, created_at FROM reviews ORDER BY created_at DESC, id DESC',
  );

  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;

  const parsedAll: PublicReview[] = allRows.map((row) => {
    const rating = Number(row.rating) as 1 | 2 | 3 | 4 | 5;
    sum += rating;
    distribution[rating] = (distribution[rating] ?? 0) + 1;

    return {
      id: Number(row.id),
      displayName: String(row.display_name),
      rating,
      comment: String(row.comment),
      serviceIds: JSON.parse(String(row.service_ids_json)) as ServiceId[],
      serviceSummary: String(row.service_summary),
      verified: true,
      createdAt: String(row.created_at),
    };
  });

  const filtered =
    serviceFilter === 'all'
      ? parsedAll
      : parsedAll.filter((r) => r.serviceIds.includes(serviceFilter));

  const totalReviews = parsedAll.length;
  const averageRating = totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : 0;

  return {
    reviews: filtered.slice(0, limit),
    stats: {
      averageRating,
      totalReviews,
      distribution,
    },
  };
}
