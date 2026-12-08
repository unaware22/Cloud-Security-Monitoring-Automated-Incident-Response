import assert from 'node:assert/strict';
import test from 'node:test';
import {
  type AlertInput,
  type BlockInput,
  type RunInput,
  evaluateRun,
  labelFor,
  parseWazuhTimestamp,
  summarize,
} from '../src/lib/effectiveness';

const t = (iso: string) => new Date(iso);
const NOW = t('2026-11-30T13:00:00Z');

const run = (over: Partial<RunInput> = {}): RunInput => ({
  id: 'r1',
  scenario: 'S01',
  label: 'attack',
  testerIp: '114.10.79.49',
  startedAt: t('2026-11-30T11:53:00Z'),
  endedAt: t('2026-11-30T11:54:00Z'),
  dashboardMatch: null,
  ...over,
});

const alert = (over: Partial<AlertInput> = {}): AlertInput => ({
  alertId: 'a1',
  ruleId: '110100',
  sourceIp: '114.10.79.49',
  eventAt: t('2026-11-30T11:53:14.918Z'),
  alertAt: t('2026-11-30T11:53:16.118Z'),
  telegramOk: true,
  notifiedAt: t('2026-11-30T11:53:19.000Z'),
  ...over,
});

const block = (over: Partial<BlockInput> = {}): BlockInput => ({
  ipAddress: '114.10.79.49',
  action: 'block',
  status: 'blocked',
  createdAt: t('2026-11-30T11:53:17.000Z'),
  completedAt: t('2026-11-30T11:53:17.500Z'),
  ...over,
});

test('parses the Wazuh timestamp offset without a colon', () => {
  assert.equal(parseWazuhTimestamp('2026-11-30T11:53:16.118+0000')?.toISOString(), '2026-11-30T11:53:16.118Z');
  assert.equal(parseWazuhTimestamp('2026-11-30T11:53:14.918Z')?.toISOString(), '2026-11-30T11:53:14.918Z');
  assert.equal(parseWazuhTimestamp('bukan waktu'), null);
  assert.equal(parseWazuhTimestamp(''), null);
});

test('attack with alert, Telegram and block is a TP with all timings', () => {
  const e = evaluateRun(run(), [alert()], [block()], NOW);
  assert.equal(e.classification, 'TP');
  assert.equal(e.detectionSeconds, 1.2);
  assert.equal(e.responseSeconds, 1.382);
  assert.equal(e.notificationSeconds, 2.882);
  assert.deepEqual([e.notifRequired, e.notifOk, e.blockRequired, e.blockOk], [true, true, true, true]);
});

test('alert from another IP or another rule does not count', () => {
  assert.equal(evaluateRun(run(), [alert({ sourceIp: '1.2.3.4' })], [], NOW).classification, 'FN');
  assert.equal(evaluateRun(run(), [alert({ ruleId: '110800' })], [], NOW).classification, 'FN');
});

test('alert outside the window plus grace does not count', () => {
  const late = alert({ alertAt: t('2026-11-30T11:56:30Z') });
  assert.equal(evaluateRun(run(), [late], [], NOW).classification, 'FN');
  const inGrace = alert({ alertAt: t('2026-11-30T11:55:30Z') });
  assert.equal(evaluateRun(run(), [inGrace], [], NOW).classification, 'TP');
});

test('normal control: no alert is TN, alert is FP', () => {
  assert.equal(evaluateRun(run({ label: 'normal' }), [], [], NOW).classification, 'TN');
  const e = evaluateRun(run({ label: 'normal' }), [alert()], [], NOW);
  assert.equal(e.classification, 'FP');
});

test('SN is the only normal scenario; S01-S10 are attacks', () => {
  assert.equal(labelFor('SN'), 'normal');
  assert.equal(labelFor('S01'), 'attack');
  assert.equal(labelFor('S10'), 'attack');
});

test('SN: any alert from the tester is FP, whatever the rule', () => {
  const sn = run({ scenario: 'SN', label: 'normal' });
  assert.equal(evaluateRun(sn, [], [], NOW).classification, 'TN');
  assert.equal(evaluateRun(sn, [alert({ ruleId: '110602' })], [], NOW).classification, 'FP');
  assert.equal(evaluateRun(sn, [alert({ ruleId: '110800' })], [], NOW).classification, 'FP');
  // An alert from another visitor during SN does not count against it.
  assert.equal(evaluateRun(sn, [alert({ ruleId: '110100', sourceIp: '1.2.3.4' })], [], NOW).classification, 'TN');
});

test('SN: a webhook alert counts even from the Midtrans IP', () => {
  const sn = run({ scenario: 'SN', label: 'normal' });
  const webhook = alert({ ruleId: '110900', sourceIp: '203.0.113.10' });
  assert.equal(evaluateRun(sn, [webhook], [], NOW).classification, 'FP');
});

test('Wazuh off: no alert reaches the report, so the attack ends as FN', () => {
  const off = evaluateRun(run({ wazuhState: 'off' }), [], [], NOW);
  assert.equal(off.classification, 'FN');
  const s = summarize('S01', [off]);
  assert.deepEqual([s.done, s.alerted, s.blocked, s.notified], [1, 0, 0, 0]);
});

test('running and recently finished runs stay out of the metrics', () => {
  assert.equal(evaluateRun(run({ endedAt: null }), [], [], NOW).classification, 'running');
  const justEnded = run({ endedAt: t('2026-11-30T12:59:30Z'), startedAt: t('2026-11-30T12:59:00Z') });
  assert.equal(evaluateRun(justEnded, [], [], NOW).classification, 'waiting');
});

test('S02 ignores the IP and needs no block; MTTD falls back to the start click', () => {
  const fim = alert({ ruleId: '110200', sourceIp: '172.31.14.94', eventAt: null, alertAt: t('2026-11-30T11:53:05Z') });
  const e = evaluateRun(run({ scenario: 'S02', testerIp: null }), [fim], [], NOW);
  assert.equal(e.classification, 'TP');
  assert.equal(e.blockRequired, false);
  assert.equal(e.detectionSeconds, 5);
});

test('S03 browser limiting needs no Telegram and no block; the scripted variant needs both', () => {
  const limited = evaluateRun(run({ scenario: 'S03' }), [alert({ ruleId: '110301', telegramOk: false })], [], NOW);
  assert.equal(limited.classification, 'TP');
  assert.deepEqual([limited.notifRequired, limited.blockRequired], [false, false]);
  const scripted = evaluateRun(run({ scenario: 'S03' }), [alert({ ruleId: '110306' })], [block()], NOW);
  assert.deepEqual([scripted.notifRequired, scripted.notifOk, scripted.blockRequired, scripted.blockOk], [true, true, true, true]);
});

test('scripted credential stuffing counts for S04 (110402), not the S03 rule 110306', () => {
  const stuffing = evaluateRun(run({ scenario: 'S04' }), [alert({ ruleId: '110402' })], [block()], NOW);
  assert.equal(stuffing.classification, 'TP');
  assert.deepEqual([stuffing.notifRequired, stuffing.blockRequired, stuffing.blockOk], [true, true, true]);
  const bruteForce = evaluateRun(run({ scenario: 'S04' }), [alert({ ruleId: '110306' })], [block()], NOW);
  assert.notEqual(bruteForce.classification, 'TP');
});

test('missing Telegram and block lower the success ratios', () => {
  const e = evaluateRun(run(), [alert({ telegramOk: false })], [], NOW);
  assert.deepEqual([e.notifRequired, e.notifOk, e.blockRequired, e.blockOk], [true, false, true, false]);
});

test('summary computes the Tabel 3.26 ratios and time statistics', () => {
  const rows = [
    evaluateRun(run({ id: 'a' }), [alert()], [block()], NOW),
    evaluateRun(run({ id: 'b', dashboardMatch: true }), [alert()], [block()], NOW),
    evaluateRun(run({ id: 'c' }), [], [], NOW),
    evaluateRun(run({ id: 'd', label: 'normal' }), [], [], NOW),
    evaluateRun(run({ id: 'e', label: 'normal', dashboardMatch: false }), [alert()], [], NOW),
  ];
  const s = summarize('S01', rows);
  assert.deepEqual([s.tp, s.fn, s.fp, s.tn], [2, 1, 1, 1]);
  assert.equal(s.detectionRate.pct, 66.67);
  assert.equal(s.precision.pct, 66.67);
  assert.equal(s.falsePositiveRate.pct, 50);
  assert.deepEqual([s.notification.num, s.notification.den], [3, 3]);
  assert.deepEqual([s.blocking.num, s.blocking.den], [2, 3]);
  assert.deepEqual([s.dashboard.num, s.dashboard.den], [1, 2]);
  assert.deepEqual(s.mttd, { n: 2, mean: 1.2, median: 1.2 });
  assert.deepEqual([s.done, s.alerted, s.blocked, s.notified], [5, 3, 2, 3]);
});
