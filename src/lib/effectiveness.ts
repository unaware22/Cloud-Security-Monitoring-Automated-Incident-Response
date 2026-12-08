// Effectiveness report (Tabel 3.26): matches each test attempt with the Wazuh
// alert, the Telegram result and the IP block recorded inside its time window,
// then computes the per-scenario metrics. Pure functions, so they can be tested
// without a database.
//
// S01-S10 are attacks. SN is the normal purchase (one customer buying a
// product), the only normal run: any alert from the tester during SN is a
// false positive. Every run is made with Wazuh on (the metrics) or Wazuh off
// (the comparison only).

export type ScenarioId = 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06' | 'S07' | 'S08' | 'S09' | 'S10' | 'SN';
export type WazuhState = 'on' | 'off';

export type ScenarioConfig = {
  id: ScenarioId;
  name: string;
  // Rules that count as "detected". All of them are in the Wazuh
  // <integration> list, so each one reaches n8n and is recorded.
  alertRules: string[];
  // FIM alerts carry the agent IP, not the tester IP.
  ipless?: boolean;
  // Normal scenario: every alert counts, not only alertRules.
  normal?: boolean;
};

// S03/S04: 110301, 110303, 110400 and 110401 are the browser (limiting)
// variant. The scripted variant is blocked: 110306 (one customer account)
// and 110307 (administrator) for S03, 110402 (many accounts) for S04.
export const SCENARIOS: ScenarioConfig[] = [
  { id: 'S01', name: 'SQL Injection', alertRules: ['110100'] },
  { id: 'S02', name: 'Web Defacement', alertRules: ['110200', '110201', '110202'], ipless: true },
  { id: 'S03', name: 'Brute Force', alertRules: ['110301', '110303', '110306', '110307'] },
  { id: 'S04', name: 'Credential Stuffing', alertRules: ['110400', '110401', '110402'] },
  { id: 'S05', name: 'BOLA', alertRules: ['110501'] },
  { id: 'S06', name: 'Checkout Abuse', alertRules: ['110603'] },
  { id: 'S07', name: 'Voucher Abuse', alertRules: ['110702'] },
  { id: 'S08', name: 'XSS', alertRules: ['110800'] },
  { id: 'S09', name: 'Webhook Palsu', alertRules: ['110900', '110901'] },
  { id: 'S10', name: 'Reset Password Abuse', alertRules: ['111003'] },
  { id: 'SN', name: 'Pembelian Normal', alertRules: [], normal: true },
];

// A forged-signature alert on a real payment notification would carry the
// Midtrans IP, not the tester IP, so during SN these rules match any IP.
export const WEBHOOK_RULES = new Set(['110900', '110901']);

// Rules in the Active Response <rules_id> list (ossec.conf): their alert must
// end in an IP block.
export const BLOCK_RULES = new Set([
  '110100', '110306', '110307', '110402', '110501', '110603', '110702', '110800', '110900', '110901', '111003',
  '111102',
]);

// Rules sent to Telegram (level 10 or more). Rules with a lower level are only
// recorded on the dashboard by n8n, so no Telegram message is expected.
export const NOTIFY_RULES = new Set([
  '110100', '110200', '110201', '110202', '110306', '110307', '110402', '110501', '110603', '110702',
  '110800', '110900', '110901', '111003', '111102',
]);

export const SCENARIO_IDS = SCENARIOS.map((s) => s.id) as [ScenarioId, ...ScenarioId[]];

export function scenarioById(id: string): ScenarioConfig | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function labelFor(scenario: string): 'attack' | 'normal' {
  return scenarioById(scenario)?.normal ? 'normal' : 'attack';
}

// Alerts may be stamped a little before the start click (clock skew between
// the servers) and blocks arrive after the finish click.
export const WINDOW_BEFORE_MS = 5_000;
export const GRACE_AFTER_MS = 120_000;

export type RunInput = {
  id: string;
  scenario: string;
  label: string; // attack | normal
  wazuhState?: string; // on | off (default on)
  testerIp: string | null;
  startedAt: Date;
  endedAt: Date | null;
  dashboardMatch: boolean | null;
};

export type AlertInput = {
  alertId: string;
  ruleId: string;
  sourceIp: string | null;
  eventAt: Date | null;
  alertAt: Date;
  telegramOk: boolean;
  notifiedAt: Date | null;
};

export type BlockInput = {
  ipAddress: string;
  action: string;
  status: string;
  createdAt: Date;
  completedAt: Date | null;
};

export type Classification = 'TP' | 'FN' | 'FP' | 'TN' | 'running' | 'waiting';

export type RunEvaluation = {
  runId: string;
  classification: Classification;
  alert: AlertInput | null;
  block: BlockInput | null;
  detectionSeconds: number | null; // MTTD sample
  responseSeconds: number | null; // MTTR sample
  notificationSeconds: number | null; // notification latency sample
  notifRequired: boolean;
  notifOk: boolean;
  blockRequired: boolean;
  blockOk: boolean;
  dashboardChecked: boolean;
  dashboardOk: boolean;
};

// Wazuh writes "2026-11-30T11:53:16.123+0000"; Date needs "+00:00".
export function parseWazuhTimestamp(value: string | null | undefined): Date | null {
  if (!value) return null;
  const normalized = value.trim().replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function seconds(from: Date | null | undefined, to: Date | null | undefined): number | null {
  if (!from || !to) return null;
  return Math.max(0, Math.round(to.getTime() - from.getTime()) / 1000);
}

export function runWindow(run: RunInput, now: Date): { from: Date; to: Date } {
  const end = run.endedAt ?? now;
  return {
    from: new Date(run.startedAt.getTime() - WINDOW_BEFORE_MS),
    to: new Date(end.getTime() + GRACE_AFTER_MS),
  };
}

export function evaluateRun(
  run: RunInput,
  alerts: AlertInput[],
  blocks: BlockInput[],
  now: Date = new Date()
): RunEvaluation {
  const scenario = scenarioById(run.scenario);
  const { from, to } = runWindow(run, now);
  const inWindow = (d: Date) => d >= from && d <= to;
  const matchIp = !scenario?.ipless && run.testerIp;

  const ruleMatches = (a: AlertInput) => (scenario?.normal ? true : Boolean(scenario?.alertRules.includes(a.ruleId)));
  const ipMatches = (a: AlertInput) =>
    !matchIp || a.sourceIp === run.testerIp || Boolean(scenario?.normal && WEBHOOK_RULES.has(a.ruleId));

  const alert =
    alerts
      .filter((a) => ruleMatches(a) && inWindow(a.alertAt) && ipMatches(a))
      .sort((a, b) => a.alertAt.getTime() - b.alertAt.getTime())[0] ?? null;

  const block =
    run.testerIp && !scenario?.ipless
      ? blocks
          .filter(
            (b) =>
              b.action === 'block' &&
              b.status === 'blocked' &&
              b.ipAddress === run.testerIp &&
              inWindow(b.createdAt)
          )
          .sort((a, b) => (a.completedAt ?? a.createdAt).getTime() - (b.completedAt ?? b.createdAt).getTime())[0] ??
        null
      : null;

  const detected = alert !== null;
  let classification: Classification;
  if (!run.endedAt) classification = 'running';
  else if (!detected && now.getTime() < run.endedAt.getTime() + GRACE_AFTER_MS) classification = 'waiting';
  else if (run.label === 'attack') classification = detected ? 'TP' : 'FN';
  else classification = detected ? 'FP' : 'TN';

  // The rule that fired decides what is expected: a Telegram message for the
  // rules in NOTIFY_RULES and an IP block for the rules in BLOCK_RULES.
  const notifRequired = detected && NOTIFY_RULES.has(alert.ruleId);
  const blockRequired = detected && BLOCK_RULES.has(alert.ruleId);
  const blockOk = blockRequired && block !== null;

  return {
    runId: run.id,
    classification,
    alert,
    block,
    detectionSeconds: alert ? seconds(alert.eventAt ?? run.startedAt, alert.alertAt) : null,
    responseSeconds: alert && block ? seconds(alert.alertAt, block.completedAt ?? block.createdAt) : null,
    notificationSeconds: alert?.telegramOk ? seconds(alert.alertAt, alert.notifiedAt) : null,
    notifRequired,
    notifOk: notifRequired && Boolean(alert?.telegramOk),
    blockRequired,
    blockOk,
    dashboardChecked: run.dashboardMatch !== null,
    dashboardOk: run.dashboardMatch === true,
  };
}

export type Ratio = { num: number; den: number; pct: number | null };
export type TimeStat = { n: number; mean: number | null; median: number | null };

export type ScenarioSummary = {
  scenario: string;
  done: number; // finished runs
  alerted: number; // finished runs with a matching alert
  blocked: number; // finished runs whose tester IP was blocked
  notified: number; // finished runs whose alert reached Telegram
  tp: number;
  fn: number;
  fp: number;
  tn: number;
  pending: number;
  detectionRate: Ratio;
  precision: Ratio;
  falsePositiveRate: Ratio;
  notification: Ratio;
  blocking: Ratio;
  dashboard: Ratio;
  mttd: TimeStat;
  mttr: TimeStat;
  notificationLatency: TimeStat;
};

function ratio(num: number, den: number): Ratio {
  return { num, den, pct: den > 0 ? Math.round((num / den) * 10000) / 100 : null };
}

function timeStat(values: Array<number | null>): TimeStat {
  const v = values.filter((x): x is number => x !== null).sort((a, b) => a - b);
  if (v.length === 0) return { n: 0, mean: null, median: null };
  const mean = v.reduce((s, x) => s + x, 0) / v.length;
  const mid = Math.floor(v.length / 2);
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return { n: v.length, mean: Math.round(mean * 1000) / 1000, median: Math.round(median * 1000) / 1000 };
}

export function summarize(scenario: string, rows: RunEvaluation[]): ScenarioSummary {
  const count = (c: Classification) => rows.filter((r) => r.classification === c).length;
  const tp = count('TP');
  const fn = count('FN');
  const fp = count('FP');
  const tn = count('TN');
  const done = rows.filter((r) => r.classification !== 'running' && r.classification !== 'waiting');
  const tpRows = done.filter((r) => r.classification === 'TP');

  return {
    scenario,
    done: done.length,
    alerted: done.filter((r) => r.alert !== null).length,
    blocked: done.filter((r) => r.block !== null).length,
    notified: done.filter((r) => Boolean(r.alert?.telegramOk)).length,
    tp,
    fn,
    fp,
    tn,
    pending: rows.length - done.length,
    detectionRate: ratio(tp, tp + fn),
    precision: ratio(tp, tp + fp),
    falsePositiveRate: ratio(fp, fp + tn),
    notification: ratio(done.filter((r) => r.notifOk).length, done.filter((r) => r.notifRequired).length),
    blocking: ratio(done.filter((r) => r.blockOk).length, done.filter((r) => r.blockRequired).length),
    dashboard: ratio(done.filter((r) => r.dashboardOk).length, done.filter((r) => r.dashboardChecked).length),
    mttd: timeStat(tpRows.map((r) => r.detectionSeconds)),
    mttr: timeStat(tpRows.map((r) => r.responseSeconds)),
    notificationLatency: timeStat(tpRows.map((r) => r.notificationSeconds)),
  };
}
