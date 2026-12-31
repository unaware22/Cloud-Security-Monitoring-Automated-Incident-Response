import crypto from 'node:crypto';
import type { Database, SqlValue } from 'sql.js';
import { config } from './config.js';
import { hashPassword } from './crypto.js';
import { getDbHandle, persistDbNow, registerDbInitHook } from './db.js';
import {
  registerSecurityEventDbSink,
  type PersistedSecurityEvent,
} from './telemetry.js';
import { wazuhRulesForEvent } from './wazuhRuleMap.js';

const SECURITY_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vouchers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  discount_percent INTEGER NOT NULL CHECK(discount_percent BETWEEN 1 AND 90),
  max_uses INTEGER,
  single_use_per_user INTEGER NOT NULL DEFAULT 0 CHECK(single_use_per_user IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS voucher_redemptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voucher_id INTEGER NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  order_code TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  method TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  payload_snippet TEXT NOT NULL DEFAULT '',
  status_code INTEGER NOT NULL,
  request_id TEXT NOT NULL,
  device_ref TEXT,
  account_ref TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_penalties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK(target_type IN ('device', 'account')),
  target_ref TEXT NOT NULL,
  reason TEXT NOT NULL,
  initial_ip TEXT NOT NULL,
  last_rejected_ip TEXT,
  rejected_count INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  revoked_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ip_control_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT NOT NULL UNIQUE,
  ip_address TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('block', 'unblock')),
  status TEXT NOT NULL,
  actor TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'n8n',
  reason TEXT NOT NULL DEFAULT '',
  rule_id TEXT,
  detail TEXT,
  block_mode TEXT,
  timeout_seconds INTEGER,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  completed_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wazuh_alert_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alert_id TEXT NOT NULL UNIQUE,
  rule_id TEXT NOT NULL,
  rule_level INTEGER,
  description TEXT,
  event_type TEXT,
  source_ip TEXT,
  request_id TEXT,
  agent TEXT,
  event_at TEXT,
  alert_at TEXT NOT NULL,
  telegram_ok INTEGER NOT NULL DEFAULT 0,
  telegram_message_id TEXT,
  notified_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS effectiveness_runs (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL DEFAULT 'V1',
  scenario TEXT NOT NULL,
  label TEXT NOT NULL,
  tester_ip TEXT,
  note TEXT NOT NULL DEFAULT '',
  started_at TEXT NOT NULL,
  ended_at TEXT,
  dashboard_match INTEGER,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  ip_address TEXT NOT NULL DEFAULT 'unknown',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sec_events_created ON security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_events_type ON security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_penalties_target ON security_penalties(target_type, target_ref);
CREATE INDEX IF NOT EXISTS idx_ip_actions_ip ON ip_control_actions(ip_address, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_wazuh_alerts_time ON wazuh_alert_records(alert_at DESC);
CREATE INDEX IF NOT EXISTS idx_eff_runs_ver ON effectiveness_runs(version, started_at DESC);
`;

function queryOne<T extends Record<string, SqlValue>>(sql: string, params: SqlValue[] = []): T | null {
  const db = getDbHandle();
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
  const db = getDbHandle();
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

let securityHookRegistered = false;

export function ensureSecurityTablesSync(): void {
  try {
    const db = getDbHandle();
    db.run(SECURITY_SCHEMA_SQL);
    const vCnt = db.exec('SELECT COUNT(*) AS cnt FROM vouchers');
    if (Number(vCnt[0]?.values[0]?.[0] ?? 0) === 0) {
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO vouchers (code, discount_percent, max_uses, single_use_per_user, active, created_at)
         VALUES ('SERUPAI10', 10, 100, 0, 1, ?), ('TESTSEKALI', 20, 50, 1, 1, ?)`,
        [now, now],
      );
      persistDbNow();
    }
  } catch {
    // DB not initialized yet
  }
}

export function registerSecurityDbModule(): void {
  if (securityHookRegistered) return;
  securityHookRegistered = true;

  registerDbInitHook(async (db: Database, persist: () => void) => {
    db.run(SECURITY_SCHEMA_SQL);

    // Seed initial admin account if none exists
    const adminCnt = db.exec('SELECT COUNT(*) AS cnt FROM admins');
    const hasAdmin = Number(adminCnt[0]?.values[0]?.[0] ?? 0) > 0;
    if (!hasAdmin) {
      const seedPass = config.seedAdminPassword || (!config.isProduction ? 'AdminSerupai2026!' : '');
      if (seedPass) {
        const hash = await hashPassword(seedPass);
        const now = new Date().toISOString();
        db.run(
          `INSERT INTO admins (email, name, password_hash, created_at, updated_at)
           VALUES (?, 'Administrator SERUPAI', ?, ?, ?)`,
          [config.seedAdminEmail, hash, now, now],
        );
      }
    }

    // Seed sample promo vouchers (including single-use voucher for S07 testing)
    const vCnt = db.exec('SELECT COUNT(*) AS cnt FROM vouchers');
    if (Number(vCnt[0]?.values[0]?.[0] ?? 0) === 0) {
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO vouchers (code, discount_percent, max_uses, single_use_per_user, active, created_at)
         VALUES ('SERUPAI10', 10, 100, 0, 1, ?), ('TESTSEKALI', 20, 50, 1, 1, ?)`,
        [now, now],
      );
    }

    persist();
  });

  registerSecurityEventDbSink((ev: PersistedSecurityEvent) => {
    insertSecurityEventRow(ev);
  });
}

export function insertSecurityEventRow(ev: PersistedSecurityEvent): void {
  try {
    const db = getDbHandle();
    db.run(
      `INSERT INTO security_events (
        event_type, severity, ip_address, method, endpoint, user_agent,
        payload_snippet, status_code, request_id, device_ref, account_ref, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ev.eventType,
        ev.severity,
        ev.ipAddress,
        ev.method,
        ev.endpoint,
        ev.userAgent,
        ev.payloadSnippet,
        ev.statusCode,
        ev.requestId,
        ev.deviceRef,
        ev.accountRef,
        ev.createdAt,
      ],
    );
    persistDbNow();
  } catch {
    // Never break request flow if DB isn't ready yet
  }
}

// --- Admins & Sessions ---

export interface StoredAdmin {
  id: number;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

export function findAdminByEmail(email: string): StoredAdmin | null {
  const r = queryOne('SELECT * FROM admins WHERE email = ?', [email.trim().toLowerCase()]);
  if (!r) return null;
  return {
    id: Number(r.id),
    email: String(r.email),
    name: String(r.name),
    passwordHash: String(r.password_hash),
    createdAt: String(r.created_at),
  };
}

export function insertAdminSession(input: {
  tokenHash: string;
  adminId: number;
  csrfToken: string;
  ttlMs: number;
}): void {
  const db = getDbHandle();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.ttlMs).toISOString();
  db.run('DELETE FROM admin_sessions WHERE expires_at <= ?', [now.toISOString()]);
  db.run(
    `INSERT INTO admin_sessions (token_hash, admin_id, csrf_token, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [input.tokenHash, input.adminId, input.csrfToken, expiresAt, now.toISOString()],
  );
  persistDbNow();
}

export function findActiveAdminSession(tokenHash: string): {
  sessionId: number;
  csrfToken: string;
  admin: StoredAdmin;
} | null {
  const r = queryOne('SELECT * FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
  if (!r) return null;
  if (Date.parse(String(r.expires_at)) <= Date.now()) {
    deleteAdminSessionById(Number(r.id));
    return null;
  }
  const adm = queryOne('SELECT * FROM admins WHERE id = ?', [Number(r.admin_id)]);
  if (!adm) return null;
  return {
    sessionId: Number(r.id),
    csrfToken: String(r.csrf_token),
    admin: {
      id: Number(adm.id),
      email: String(adm.email),
      name: String(adm.name),
      passwordHash: String(adm.password_hash),
      createdAt: String(adm.created_at),
    },
  };
}

export function deleteAdminSessionById(id: number): void {
  const db = getDbHandle();
  db.run('DELETE FROM admin_sessions WHERE id = ?', [id]);
  persistDbNow();
}

export function updateAdminPassword(adminId: number, newHash: string): void {
  const db = getDbHandle();
  db.run('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?', [
    newHash,
    new Date().toISOString(),
    adminId,
  ]);
  persistDbNow();
}

// --- Vouchers (S07) ---

export interface StoredVoucher {
  id: number;
  code: string;
  discountPercent: number;
  maxUses: number | null;
  singleUsePerUser: boolean;
  active: boolean;
  usedCount: number;
  createdAt: string;
}

export function listVouchers(): StoredVoucher[] {
  const rows = queryAll(
    `SELECT v.*, (SELECT COUNT(*) FROM voucher_redemptions vr WHERE vr.voucher_id = v.id) AS used_count
     FROM vouchers v ORDER BY v.created_at DESC`,
  );
  return rows.map((r) => ({
    id: Number(r.id),
    code: String(r.code),
    discountPercent: Number(r.discount_percent),
    maxUses: r.max_uses === null ? null : Number(r.max_uses),
    singleUsePerUser: Number(r.single_use_per_user) === 1,
    active: Number(r.active) === 1,
    usedCount: Number(r.used_count ?? 0),
    createdAt: String(r.created_at),
  }));
}

export function findVoucherByCode(code: string): StoredVoucher | null {
  const norm = code.trim().toUpperCase();
  return listVouchers().find((v) => v.code === norm) ?? null;
}

export function hasUserRedeemedVoucher(voucherId: number, userId: number): boolean {
  const r = queryOne(
    'SELECT id FROM voucher_redemptions WHERE voucher_id = ? AND user_id = ? LIMIT 1',
    [voucherId, userId],
  );
  return Boolean(r);
}

export function recordVoucherRedemption(voucherId: number, userId: number, orderCode: string): void {
  const db = getDbHandle();
  db.run(
    'INSERT INTO voucher_redemptions (voucher_id, user_id, order_code, created_at) VALUES (?, ?, ?, ?)',
    [voucherId, userId, orderCode, new Date().toISOString()],
  );
  persistDbNow();
}

export function createVoucherAdmin(input: {
  code: string;
  discountPercent: number;
  maxUses: number | null;
  singleUsePerUser: boolean;
}): StoredVoucher {
  const db = getDbHandle();
  const code = input.code.trim().toUpperCase();
  db.run(
    `INSERT INTO vouchers (code, discount_percent, max_uses, single_use_per_user, active, created_at)
     VALUES (?, ?, ?, ?, 1, ?)`,
    [code, input.discountPercent, input.maxUses, input.singleUsePerUser ? 1 : 0, new Date().toISOString()],
  );
  persistDbNow();
  const found = findVoucherByCode(code);
  if (!found) throw new Error('Voucher creation failed');
  return found;
}

export function toggleVoucherActive(id: number, active: boolean): void {
  const db = getDbHandle();
  db.run('UPDATE vouchers SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
  persistDbNow();
}

// --- Password Reset Tokens (S10) ---

export function createPasswordResetToken(userId: number, tokenHash: string, ttlMs = 15 * 60 * 1000): void {
  const db = getDbHandle();
  const now = new Date();
  db.run(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
    [userId, tokenHash, new Date(now.getTime() + ttlMs).toISOString(), now.toISOString()],
  );
  persistDbNow();
}

export function consumePasswordResetToken(tokenHash: string): {
  status: 'ok' | 'unknown_token' | 'expired' | 'used';
  userId?: number;
} {
  const r = queryOne('SELECT * FROM password_reset_tokens WHERE token_hash = ?', [tokenHash]);
  if (!r) return { status: 'unknown_token' };
  if (r.used_at) return { status: 'used' };
  if (Date.parse(String(r.expires_at)) <= Date.now()) return { status: 'expired' };
  const db = getDbHandle();
  db.run('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?', [
    new Date().toISOString(),
    Number(r.id),
  ]);
  persistDbNow();
  return { status: 'ok', userId: Number(r.user_id) };
}

// --- Device & Account Penalties (111100-111103) ---

export interface StoredPenalty {
  id: number;
  targetType: 'device' | 'account';
  targetRef: string;
  reason: string;
  initialIp: string;
  lastRejectedIp: string | null;
  rejectedCount: number;
  expiresAt: string;
  revokedAt: string | null;
  revokedBy: string | null;
  createdAt: string;
}

function mapPenalty(r: Record<string, SqlValue>): StoredPenalty {
  return {
    id: Number(r.id),
    targetType: String(r.target_type) as 'device' | 'account',
    targetRef: String(r.target_ref),
    reason: String(r.reason),
    initialIp: String(r.initial_ip),
    lastRejectedIp: r.last_rejected_ip ? String(r.last_rejected_ip) : null,
    rejectedCount: Number(r.rejected_count ?? 0),
    expiresAt: String(r.expires_at),
    revokedAt: r.revoked_at ? String(r.revoked_at) : null,
    revokedBy: r.revoked_by ? String(r.revoked_by) : null,
    createdAt: String(r.created_at),
  };
}

export function findActivePenalty(
  targetType: 'device' | 'account',
  targetRef: string,
): StoredPenalty | null {
  const now = new Date().toISOString();
  const r = queryOne(
    `SELECT * FROM security_penalties
     WHERE target_type = ? AND target_ref = ? AND revoked_at IS NULL AND expires_at > ?
     ORDER BY id DESC LIMIT 1`,
    [targetType, targetRef, now],
  );
  return r ? mapPenalty(r) : null;
}

export function upsertPenalty(input: {
  targetType: 'device' | 'account';
  targetRef: string;
  reason: string;
  initialIp: string;
  durationMs?: number;
}): { penalty: StoredPenalty; isNew: boolean } {
  const existing = findActivePenalty(input.targetType, input.targetRef);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (input.durationMs ?? 30 * 60 * 1000)).toISOString();
  const db = getDbHandle();

  if (existing) {
    db.run('UPDATE security_penalties SET expires_at = ?, reason = ? WHERE id = ?', [
      expiresAt,
      input.reason,
      existing.id,
    ]);
    persistDbNow();
    return {
      penalty: { ...existing, expiresAt, reason: input.reason },
      isNew: false,
    };
  }

  db.run(
    `INSERT INTO security_penalties (target_type, target_ref, reason, initial_ip, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.targetType,
      input.targetRef,
      input.reason,
      input.initialIp,
      expiresAt,
      now.toISOString(),
    ],
  );
  persistDbNow();
  const created = findActivePenalty(input.targetType, input.targetRef)!;
  return { penalty: created, isNew: true };
}

export function recordPenaltyRejection(penaltyId: number, currentIp: string): void {
  const db = getDbHandle();
  db.run(
    'UPDATE security_penalties SET rejected_count = rejected_count + 1, last_rejected_ip = ? WHERE id = ?',
    [currentIp, penaltyId],
  );
  persistDbNow();
}

export function revokePenaltyById(penaltyId: number, actor: string): StoredPenalty | null {
  const db = getDbHandle();
  const now = new Date().toISOString();
  db.run('UPDATE security_penalties SET revoked_at = ?, revoked_by = ? WHERE id = ?', [
    now,
    actor,
    penaltyId,
  ]);
  persistDbNow();
  const r = queryOne('SELECT * FROM security_penalties WHERE id = ?', [penaltyId]);
  return r ? mapPenalty(r) : null;
}

export function listPenalties(limit = 100): StoredPenalty[] {
  return queryAll('SELECT * FROM security_penalties ORDER BY id DESC LIMIT ?', [limit]).map(
    mapPenalty,
  );
}

// --- Security Events List ---

export function listSecurityEvents(limit = 150, filterType?: string) {
  const rows = filterType
    ? queryAll(
        'SELECT * FROM security_events WHERE event_type = ? ORDER BY id DESC LIMIT ?',
        [filterType, limit],
      )
    : queryAll('SELECT * FROM security_events ORDER BY id DESC LIMIT ?', [limit]);

  return rows.map((r) => {
    const eventType = String(r.event_type);
    const payloadSnippet = String(r.payload_snippet ?? '');
    return {
      id: Number(r.id),
      eventType,
      severity: String(r.severity),
      ipAddress: String(r.ip_address),
      method: String(r.method),
      endpoint: String(r.endpoint),
      userAgent: String(r.user_agent),
      payloadSnippet,
      statusCode: Number(r.status_code),
      requestId: String(r.request_id),
      deviceRef: r.device_ref ? String(r.device_ref) : null,
      accountRef: r.account_ref ? String(r.account_ref) : null,
      wazuhRules: wazuhRulesForEvent(eventType, payloadSnippet),
      createdAt: String(r.created_at),
    };
  });
}

// --- IP Control Actions (n8n Workflow 1 & 2) ---

export interface StoredIpAction {
  id: number;
  externalId: string;
  ipAddress: string;
  action: 'block' | 'unblock';
  status: string;
  actor: string;
  source: string;
  reason: string;
  ruleId: string | null;
  detail: string | null;
  blockMode: 'temporary' | 'permanent' | null;
  timeoutSeconds: number | null;
  expiresAt: string | null;
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
}

function mapIpAction(r: Record<string, SqlValue>): StoredIpAction {
  return {
    id: Number(r.id),
    externalId: String(r.external_id),
    ipAddress: String(r.ip_address),
    action: String(r.action) as 'block' | 'unblock',
    status: String(r.status),
    actor: String(r.actor),
    source: String(r.source),
    reason: String(r.reason ?? ''),
    ruleId: r.rule_id ? String(r.rule_id) : null,
    detail: r.detail ? String(r.detail) : null,
    blockMode: r.block_mode ? (String(r.block_mode) as 'temporary' | 'permanent') : null,
    timeoutSeconds: r.timeout_seconds === null ? null : Number(r.timeout_seconds),
    expiresAt: r.expires_at ? String(r.expires_at) : null,
    createdAt: String(r.created_at),
    completedAt: r.completed_at ? String(r.completed_at) : null,
    updatedAt: String(r.updated_at),
  };
}

export function upsertIpControlAction(input: {
  externalId: string;
  ipAddress: string;
  action: 'block' | 'unblock';
  status: string;
  actor: string;
  source?: string;
  reason?: string;
  ruleId?: string | null;
  detail?: string | null;
  blockMode?: 'temporary' | 'permanent' | null;
  timeoutSeconds?: number | null;
  expiresAt?: string | null;
  completedAt?: string | null;
}): StoredIpAction {
  const db = getDbHandle();
  const now = new Date().toISOString();
  const existing = queryOne('SELECT * FROM ip_control_actions WHERE external_id = ?', [
    input.externalId,
  ]);
  const isUnblock = input.action === 'unblock';
  const blockMode = isUnblock ? null : (input.blockMode ?? null);
  const timeoutSeconds = isUnblock ? null : (input.timeoutSeconds ?? null);
  const expiresAt = isUnblock ? null : (input.expiresAt ?? null);

  if (existing) {
    db.run(
      `UPDATE ip_control_actions
       SET status = ?, actor = ?, source = ?, reason = ?, rule_id = ?, detail = ?,
           block_mode = ?, timeout_seconds = ?, expires_at = ?, completed_at = ?, updated_at = ?
       WHERE external_id = ?`,
      [
        input.status,
        input.actor,
        input.source ?? String(existing.source),
        input.reason ?? String(existing.reason ?? ''),
        input.ruleId ?? (existing.rule_id ? String(existing.rule_id) : null),
        input.detail ?? (existing.detail ? String(existing.detail) : null),
        blockMode,
        timeoutSeconds,
        expiresAt,
        input.completedAt ?? (existing.completed_at ? String(existing.completed_at) : now),
        now,
        input.externalId,
      ],
    );
  } else {
    db.run(
      `INSERT INTO ip_control_actions (
        external_id, ip_address, action, status, actor, source, reason, rule_id, detail,
        block_mode, timeout_seconds, expires_at, created_at, completed_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.externalId,
        input.ipAddress,
        input.action,
        input.status,
        input.actor,
        input.source ?? 'n8n',
        input.reason ?? '',
        input.ruleId ?? null,
        input.detail ?? null,
        blockMode,
        timeoutSeconds,
        expiresAt,
        now,
        input.completedAt ?? (input.status === 'pending' ? null : now),
        now,
      ],
    );
  }

  persistDbNow();
  const row = queryOne('SELECT * FROM ip_control_actions WHERE external_id = ?', [
    input.externalId,
  ])!;
  return mapIpAction(row);
}

export function listIpControlActions(limit = 150): StoredIpAction[] {
  return queryAll(
    'SELECT * FROM ip_control_actions ORDER BY updated_at DESC, id DESC LIMIT ?',
    [limit],
  ).map(mapIpAction);
}

export function getCurrentlyBlockedIps(): StoredIpAction[] {
  const all = queryAll(
    `SELECT * FROM ip_control_actions
     WHERE status IN ('blocked', 'already_blocked', 'unblocked', 'already_unblocked')
     ORDER BY updated_at DESC, id DESC`,
  ).map(mapIpAction);

  const latestByIp = new Map<string, StoredIpAction>();
  for (const act of all) {
    if (!latestByIp.has(act.ipAddress)) {
      latestByIp.set(act.ipAddress, act);
    }
  }
  const nowMs = Date.now();
  const active: StoredIpAction[] = [];
  for (const act of latestByIp.values()) {
    if (act.action === 'block' && (act.status === 'blocked' || act.status === 'already_blocked')) {
      if (act.expiresAt && Date.parse(act.expiresAt) <= nowMs) continue;
      active.push(act);
    }
  }
  return active;
}

// --- Wazuh Alert Records (n8n Workflow 1) ---

export interface StoredAlertRecord {
  id: number;
  alertId: string;
  ruleId: string;
  ruleLevel: number | null;
  description: string | null;
  eventType: string | null;
  sourceIp: string | null;
  requestId: string | null;
  agent: string | null;
  eventAt: string | null;
  alertAt: string;
  telegramOk: boolean;
  telegramMessageId: string | null;
  notifiedAt: string | null;
  createdAt: string;
}

export function upsertWazuhAlertRecord(input: {
  alertId: string;
  ruleId: string;
  ruleLevel?: number;
  description?: string;
  eventType?: string;
  sourceIp?: string;
  requestId?: string;
  agent?: string;
  eventAt?: string | null;
  alertAt: string;
  telegramOk: boolean;
  telegramMessageId?: string;
}): void {
  const db = getDbHandle();
  const now = new Date().toISOString();
  const notifiedAt = input.telegramOk ? now : null;
  const existing = queryOne('SELECT id FROM wazuh_alert_records WHERE alert_id = ?', [
    input.alertId,
  ]);
  if (existing) {
    db.run(
      `UPDATE wazuh_alert_records
       SET telegram_ok = CASE WHEN telegram_ok = 1 THEN 1 ELSE ? END,
           telegram_message_id = COALESCE(?, telegram_message_id),
           notified_at = COALESCE(notified_at, ?)
       WHERE alert_id = ?`,
      [input.telegramOk ? 1 : 0, input.telegramMessageId ?? null, notifiedAt, input.alertId],
    );
  } else {
    db.run(
      `INSERT INTO wazuh_alert_records (
        alert_id, rule_id, rule_level, description, event_type, source_ip, request_id,
        agent, event_at, alert_at, telegram_ok, telegram_message_id, notified_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.alertId,
        input.ruleId,
        input.ruleLevel ?? null,
        input.description ?? null,
        input.eventType ?? null,
        input.sourceIp ?? null,
        input.requestId ?? null,
        input.agent ?? null,
        input.eventAt ?? null,
        input.alertAt,
        input.telegramOk ? 1 : 0,
        input.telegramMessageId ?? null,
        notifiedAt,
        now,
      ],
    );
  }
  persistDbNow();
}

export function listWazuhAlertRecords(limit = 500): StoredAlertRecord[] {
  return queryAll(
    'SELECT * FROM wazuh_alert_records ORDER BY alert_at DESC, id DESC LIMIT ?',
    [limit],
  ).map((r) => ({
    id: Number(r.id),
    alertId: String(r.alert_id),
    ruleId: String(r.rule_id),
    ruleLevel: r.rule_level === null ? null : Number(r.rule_level),
    description: r.description ? String(r.description) : null,
    eventType: r.event_type ? String(r.event_type) : null,
    sourceIp: r.source_ip ? String(r.source_ip) : null,
    requestId: r.request_id ? String(r.request_id) : null,
    agent: r.agent ? String(r.agent) : null,
    eventAt: r.event_at ? String(r.event_at) : null,
    alertAt: String(r.alert_at),
    telegramOk: Number(r.telegram_ok) === 1,
    telegramMessageId: r.telegram_message_id ? String(r.telegram_message_id) : null,
    notifiedAt: r.notified_at ? String(r.notified_at) : null,
    createdAt: String(r.created_at),
  }));
}

// --- Effectiveness Runs ---

export interface StoredEffectivenessRun {
  id: string;
  version: string;
  scenario: string;
  label: string;
  testerIp: string | null;
  note: string;
  startedAt: string;
  endedAt: string | null;
  dashboardMatch: boolean | null;
  createdAt: string;
}

function mapEffRun(r: Record<string, SqlValue>): StoredEffectivenessRun {
  return {
    id: String(r.id),
    version: String(r.version),
    scenario: String(r.scenario),
    label: String(r.label),
    testerIp: r.tester_ip ? String(r.tester_ip) : null,
    note: String(r.note ?? ''),
    startedAt: String(r.started_at),
    endedAt: r.ended_at ? String(r.ended_at) : null,
    dashboardMatch:
      r.dashboard_match === null || r.dashboard_match === undefined
        ? null
        : Number(r.dashboard_match) === 1,
    createdAt: String(r.created_at),
  };
}

export function createEffectivenessRun(input: {
  version: string;
  scenario: string;
  label: string;
  testerIp: string | null;
  note: string;
}): StoredEffectivenessRun {
  const db = getDbHandle();
  const id = `run-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();
  db.run(
    `INSERT INTO effectiveness_runs (id, version, scenario, label, tester_ip, note, started_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.version, input.scenario, input.label, input.testerIp, input.note, now, now],
  );
  persistDbNow();
  return mapEffRun(queryOne('SELECT * FROM effectiveness_runs WHERE id = ?', [id])!);
}

export function updateEffectivenessRun(
  id: string,
  updates: { endedAt?: string; dashboardMatch?: boolean | null },
): StoredEffectivenessRun | null {
  const existing = queryOne('SELECT * FROM effectiveness_runs WHERE id = ?', [id]);
  if (!existing) return null;
  const db = getDbHandle();
  const nextEnd = updates.endedAt !== undefined ? updates.endedAt : (existing.ended_at as string | null);
  const nextMatch =
    updates.dashboardMatch !== undefined
      ? updates.dashboardMatch === null
        ? null
        : updates.dashboardMatch
          ? 1
          : 0
      : existing.dashboard_match;
  db.run('UPDATE effectiveness_runs SET ended_at = ?, dashboard_match = ? WHERE id = ?', [
    nextEnd,
    nextMatch,
    id,
  ]);
  persistDbNow();
  return mapEffRun(queryOne('SELECT * FROM effectiveness_runs WHERE id = ?', [id])!);
}

export function deleteEffectivenessRun(id: string): void {
  const db = getDbHandle();
  db.run('DELETE FROM effectiveness_runs WHERE id = ?', [id]);
  persistDbNow();
}

export function listEffectivenessRuns(version?: string): StoredEffectivenessRun[] {
  const rows = version
    ? queryAll(
        'SELECT * FROM effectiveness_runs WHERE version = ? ORDER BY started_at DESC',
        [version],
      )
    : queryAll('SELECT * FROM effectiveness_runs ORDER BY started_at DESC');
  return rows.map(mapEffRun);
}

export function listEffectivenessVersions(): string[] {
  const rows = queryAll('SELECT DISTINCT version FROM effectiveness_runs ORDER BY version DESC');
  const versions = rows.map((r) => String(r.version));
  if (!versions.includes('V1')) versions.unshift('V1');
  return versions;
}

// --- Audit Logs ---

export function insertAuditLog(input: {
  actor: string;
  action: string;
  target?: string;
  detail?: string;
  ipAddress?: string;
}): void {
  const db = getDbHandle();
  db.run(
    `INSERT INTO audit_logs (actor, action, target, detail, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.actor,
      input.action,
      input.target ?? '',
      input.detail ?? '',
      input.ipAddress ?? 'unknown',
      new Date().toISOString(),
    ],
  );
  persistDbNow();
}

export function listAuditLogs(limit = 150) {
  return queryAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?', [limit]).map((r) => ({
    id: Number(r.id),
    actor: String(r.actor),
    action: String(r.action),
    target: String(r.target ?? ''),
    detail: String(r.detail ?? ''),
    ipAddress: String(r.ip_address ?? 'unknown'),
    createdAt: String(r.created_at),
  }));
}
