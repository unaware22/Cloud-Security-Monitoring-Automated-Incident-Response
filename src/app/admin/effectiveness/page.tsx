'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Gauge,
  Loader2,
  Play,
  RefreshCw,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

type Ratio = { num: number; den: number; pct: number | null };
type TimeStat = { n: number; mean: number | null; median: number | null };
type Summary = {
  scenario: string;
  done: number;
  alerted: number;
  blocked: number;
  notified: number;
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
type Evaluation = {
  classification: 'TP' | 'FN' | 'FP' | 'TN' | 'running' | 'waiting';
  alert: { ruleId: string; alertAt: string; eventAt: string | null; telegramOk: boolean } | null;
  block: { completedAt: string | null; createdAt: string } | null;
  detectionSeconds: number | null;
  responseSeconds: number | null;
  notificationSeconds: number | null;
  notifRequired: boolean;
  notifOk: boolean;
  blockRequired: boolean;
  blockOk: boolean;
};
type Run = {
  id: string;
  version: string;
  scenario: string;
  label: 'attack' | 'normal';
  wazuhState: 'on' | 'off';
  variant: string | null;
  testerIp: string | null;
  startedAt: string;
  endedAt: string | null;
  dashboardMatch: boolean | null;
  evaluation: Evaluation;
};
type Scenario = { id: string; name: string; alertRules: string[]; ipless?: boolean; normal?: boolean };
type Data = {
  version: string;
  versions: string[];
  scenarios: Scenario[];
  runs: Run[];
  summary: { byScenario: Summary[]; total: Summary; byScenarioOff: Summary[] };
  alertsLast24h: number;
};

const pct = (r: Ratio) => (r.pct === null ? '-' : `${r.pct}%`);
const frac = (r: Ratio) => (r.den === 0 ? '-' : `${r.num}/${r.den}`);
const sec = (v: number | null) => (v === null ? '-' : `${v.toFixed(3)} dtk`);
const outOf = (num: number, den: number) => (den === 0 ? '-' : `${num}/${den}`);
const kindLabel = (r: Pick<Run, 'label'>) => (r.label === 'attack' ? 'Serangan' : 'Normal');
const stateLabel = (state: 'on' | 'off') => (state === 'off' ? 'Wazuh mati' : 'Wazuh nyala');

const CLASS_STYLE: Record<Evaluation['classification'], string> = {
  TP: 'bg-emerald-900/60 text-emerald-300 border-emerald-700',
  TN: 'bg-sky-900/60 text-sky-300 border-sky-700',
  FN: 'bg-rose-900/60 text-rose-300 border-rose-700',
  FP: 'bg-amber-900/60 text-amber-300 border-amber-700',
  running: 'bg-neutral-800 text-neutral-300 border-neutral-600',
  waiting: 'bg-neutral-800 text-neutral-400 border-neutral-600',
};
const CLASS_LABEL: Record<Evaluation['classification'], string> = {
  TP: 'TP',
  TN: 'TN',
  FN: 'FN',
  FP: 'FP',
  running: 'Berjalan',
  waiting: 'Menunggu data',
};

export default function AdminEffectivenessPage() {
  const [data, setData] = useState<Data | null>(null);
  const [version, setVersion] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ scenario: 'S01', wazuhState: 'on', variant: '', testerIp: '', version: 'V1' });

  const load = useCallback(
    async (spinner = false) => {
      if (spinner) setLoading(true);
      try {
        const query = version ? `?version=${encodeURIComponent(version)}` : '';
        const response = await fetch(`/api/admin/effectiveness${query}`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Laporan gagal dimuat.');
        setData(result.data);
        setError('');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Laporan gagal dimuat.');
      } finally {
        setLoading(false);
      }
    },
    [version]
  );

  useEffect(() => {
    load(true);
    const timer = window.setInterval(() => load(false), 10_000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (data && !version) setForm((f) => ({ ...f, version: data.version }));
  }, [data, version]);

  const send = async (method: 'POST' | 'PATCH' | 'DELETE', body?: object, id?: string) => {
    setBusy(id || method);
    try {
      const url = method === 'DELETE' ? `/api/admin/effectiveness?id=${id}` : '/api/admin/effectiveness';
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Permintaan gagal.');
      await load(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Permintaan gagal.');
    } finally {
      setBusy(null);
    }
  };

  const start = () => {
    const scenario = data?.scenarios.find((s) => s.id === form.scenario);
    if (!scenario?.ipless && !form.testerIp) {
      setError('Isi IP publik perangkat penguji agar alert dan blokir dapat dicocokkan.');
      return;
    }
    send('POST', { ...form, testerIp: scenario?.ipless ? '' : form.testerIp });
  };

  const exportCsv = () => {
    if (!data) return;
    const head = [
      'versi', 'skenario', 'jenis', 'kondisi_wazuh', 'varian', 'ip_penguji', 'mulai', 'selesai', 'rule_alert', 'waktu_event',
      'waktu_alert', 'klasifikasi', 'telegram', 'blokir', 'dasbor_sesuai', 'deteksi_dtk', 'respons_dtk', 'notifikasi_dtk',
    ];
    const rows = data.runs.map((r) => {
      const e = r.evaluation;
      return [
        r.version, r.scenario, r.label === 'attack' ? 'serangan' : 'normal', r.wazuhState === 'off' ? 'mati' : 'nyala',
        r.variant ?? '', r.testerIp ?? '',
        r.startedAt, r.endedAt ?? '', e.alert?.ruleId ?? '', e.alert?.eventAt ?? '', e.alert?.alertAt ?? '',
        e.classification, e.notifRequired ? (e.notifOk ? 'ya' : 'tidak') : '-',
        e.blockRequired ? (e.blockOk ? 'ya' : 'tidak') : '-',
        r.dashboardMatch === null ? '-' : r.dashboardMatch ? 'ya' : 'tidak',
        e.detectionSeconds ?? '', e.responseSeconds ?? '', e.notificationSeconds ?? '',
      ];
    });
    const csv = [head, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `laporan-efektivitas-${data.version}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const total = data?.summary.total;
  const selectedScenario = data?.scenarios.find((s) => s.id === form.scenario);
  const active = data?.runs.filter((r) => !r.endedAt) ?? [];
  const offByScenario = new Map((data?.summary.byScenarioOff ?? []).map((s) => [s.scenario, s]));
  const comparison = (data?.summary.byScenario ?? []).flatMap((on) => {
    const off = offByScenario.get(on.scenario);
    return off && on.done + off.done > 0 ? [{ on, off }] : [];
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
            <Gauge className="w-6 h-6 text-emerald-400" />
            <span>Laporan Efektivitas</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1 max-w-3xl">
            Setiap percobaan dicocokkan otomatis dengan alert Wazuh, hasil kirim Telegram, dan blokir IP yang
            tercatat di antara tombol Mulai dan Selesai (ditambah 120 detik). Metrik mengikuti rumus pada Tabel 3.26 dan
            hanya dihitung dari percobaan dengan Wazuh nyala; percobaan dengan Wazuh mati masuk ke tabel perbandingan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={version || data?.version || ''}
            onChange={(e) => setVersion(e.target.value)}
            className="px-3 py-2 bg-[#111] border border-neutral-700 text-xs text-white"
          >
            {(data?.versions ?? []).map((v) => (
              <option key={v} value={v}>
                Versi {v}
              </option>
            ))}
          </select>
          <button
            onClick={exportCsv}
            disabled={!data || data.runs.length === 0}
            className="px-3.5 py-2 bg-[#181818] hover:bg-neutral-800 border border-neutral-700 text-xs font-bold text-neutral-300 flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => load(true)}
            disabled={loading}
            className="px-3.5 py-2 bg-[#181818] hover:bg-neutral-800 border border-neutral-700 text-xs font-bold text-neutral-300 flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-950/70 border border-rose-700 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {data && data.alertsLast24h === 0 && (
        <div className="p-3.5 bg-amber-950/60 border border-amber-700 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          Belum ada catatan alert dari n8n dalam 24 jam terakhir. Pastikan node &quot;Record Alert to Dashboard&quot;
          sudah ditambahkan setelah node Telegram pada workflow 1.
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card label="Detection rate" value={total ? pct(total.detectionRate) : '-'} sub={total ? `TP ${frac(total.detectionRate)}` : ''} />
        <Card label="Precision" value={total ? pct(total.precision) : '-'} sub={total ? frac(total.precision) : ''} />
        <Card label="False positive rate" value={total ? pct(total.falsePositiveRate) : '-'} sub={total ? frac(total.falsePositiveRate) : ''} />
        <Card label="Notification success" value={total ? pct(total.notification) : '-'} sub={total ? frac(total.notification) : ''} />
        <Card label="Blocking success" value={total ? pct(total.blocking) : '-'} sub={total ? frac(total.blocking) : ''} />
        <Card label="Kesesuaian dasbor" value={total ? pct(total.dashboard) : '-'} sub={total ? frac(total.dashboard) : ''} />
        <Card label="MTTD (rata-rata)" value={total ? sec(total.mttd.mean) : '-'} sub={total ? `n=${total.mttd.n}, median ${sec(total.mttd.median)}` : ''} />
        <Card label="MTTR (rata-rata)" value={total ? sec(total.mttr.mean) : '-'} sub={total ? `n=${total.mttr.n}, median ${sec(total.mttr.median)}` : ''} />
      </div>

      <section className="p-5 sm:p-6 bg-[#181818] border border-neutral-700 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider">Percobaan Baru</h2>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <select
            value={form.scenario}
            onChange={(e) => setForm({ ...form, scenario: e.target.value })}
            className="md:col-span-2 px-3 py-2.5 bg-[#111] border border-neutral-700 text-xs text-white"
          >
            {(data?.scenarios ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} {s.name} {s.normal ? '(alert apa pun = FP)' : `(rule ${s.alertRules.join(', ')})`}
              </option>
            ))}
          </select>
          <select
            value={form.wazuhState}
            onChange={(e) => setForm({ ...form, wazuhState: e.target.value })}
            className="px-3 py-2.5 bg-[#111] border border-neutral-700 text-xs text-white"
            title="Kondisi Wazuh saat percobaan dijalankan"
          >
            <option value="on">Wazuh nyala</option>
            <option value="off">Wazuh mati</option>
          </select>
          <input
            value={form.testerIp}
            onChange={(e) => setForm({ ...form, testerIp: e.target.value })}
            disabled={selectedScenario?.ipless}
            placeholder={selectedScenario?.ipless ? 'Tidak perlu untuk S02' : 'IP publik penguji'}
            className="px-3 py-2.5 bg-[#111] border border-neutral-700 text-xs font-mono text-white disabled:opacity-50"
          />
          <input
            value={form.variant}
            onChange={(e) => setForm({ ...form, variant: e.target.value })}
            placeholder="Varian / ulangan ke-"
            className="px-3 py-2.5 bg-[#111] border border-neutral-700 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className="w-16 px-2 py-2.5 bg-[#111] border border-neutral-700 text-xs text-white"
              title="Versi konfigurasi"
            />
            <button
              onClick={start}
              disabled={busy !== null}
              className="flex-1 px-3 py-2.5 bg-emerald-800 hover:bg-emerald-700 border-b-2 border-emerald-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              {busy === 'POST' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              Mulai
            </button>
          </div>
        </div>
        <p className="text-[11px] text-neutral-500">
          Tekan Mulai tepat sebelum serangan atau pembelian SN dijalankan, dan pilih kondisi Wazuh yang sedang berlaku.
          Percobaan serangan selesai sendiri begitu alert sasaran tercatat; SN, serangan yang tidak terdeteksi, dan
          seluruh percobaan saat Wazuh mati ditutup dengan tombol Selesai setelah langkah terakhir. Hasil terisi
          sendiri: alert, Telegram, blokir, dan waktu deteksi dari kolom waktu kejadian pada log.
        </p>
        {active.length > 0 && (
          <div className="space-y-2">
            {active.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-3 border border-amber-700 bg-amber-950/30 text-xs">
                <span>
                  <b className="text-amber-300">{r.scenario}</b> {kindLabel(r).toLowerCase()} · {stateLabel(r.wazuhState)}
                  {r.variant ? ` · ${r.variant}` : ''} · {r.testerIp ?? 'tanpa IP'} · mulai {formatDate(r.startedAt)}
                </span>
                <button
                  onClick={() => send('PATCH', { id: r.id, finish: true }, r.id)}
                  disabled={busy !== null}
                  className="px-3 py-1.5 bg-amber-700 hover:bg-amber-600 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  {busy === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Square className="w-3.5 h-3.5" />}
                  Selesai
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="p-5 sm:p-6 bg-[#181818] border border-neutral-700 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider">Rekap per Skenario (Wazuh Nyala)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-neutral-400 border-b border-neutral-700">
              <tr>
                <th className="pb-3">Skenario</th>
                <th className="pb-3">TP</th>
                <th className="pb-3">FN</th>
                <th className="pb-3">FP</th>
                <th className="pb-3">TN</th>
                <th className="pb-3">Detection rate</th>
                <th className="pb-3">Precision</th>
                <th className="pb-3">FPR</th>
                <th className="pb-3">Telegram</th>
                <th className="pb-3">Blokir</th>
                <th className="pb-3">Dasbor</th>
                <th className="pb-3">MTTD</th>
                <th className="pb-3">MTTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800 font-mono">
              {[...(data?.summary.byScenario ?? []), ...(total ? [total] : [])].map((s) => (
                <tr key={s.scenario} className={s.scenario === 'TOTAL' ? 'font-bold text-white' : 'text-neutral-300'}>
                  <td className="py-2.5 font-sans font-bold">
                    {s.scenario}
                    {s.pending > 0 && <span className="ml-1 text-[10px] text-neutral-500">(+{s.pending} belum)</span>}
                  </td>
                  <td className="py-2.5">{s.tp}</td>
                  <td className="py-2.5">{s.fn}</td>
                  <td className="py-2.5">{s.fp}</td>
                  <td className="py-2.5">{s.tn}</td>
                  <td className="py-2.5">{pct(s.detectionRate)}</td>
                  <td className="py-2.5">{pct(s.precision)}</td>
                  <td className="py-2.5">{pct(s.falsePositiveRate)}</td>
                  <td className="py-2.5">{frac(s.notification)}</td>
                  <td className="py-2.5">{frac(s.blocking)}</td>
                  <td className="py-2.5">{frac(s.dashboard)}</td>
                  <td className="py-2.5">{sec(s.mttd.mean)}</td>
                  <td className="py-2.5">{sec(s.mttr.mean)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total && (
          <p className="text-[11px] text-neutral-500">
            Latensi notifikasi rata-rata {sec(total.notificationLatency.mean)} (median {sec(total.notificationLatency.median)},
            n={total.notificationLatency.n}). Detection rate = TP/(TP+FN); precision = TP/(TP+FP); FPR = FP/(FP+TN).
            FP dan TN berasal dari SN.
          </p>
        )}
      </section>

      <section className="p-5 sm:p-6 bg-[#181818] border border-neutral-700 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider">Perbandingan Wazuh Nyala dan Mati</h2>
        {comparison.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-500 border border-dashed border-neutral-700">
            Belum ada percobaan yang selesai pada versi ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-neutral-400 border-b border-neutral-700">
                <tr>
                  <th className="pb-2" rowSpan={2}>Skenario</th>
                  <th className="pb-2 text-emerald-300" colSpan={3}>Wazuh nyala</th>
                  <th className="pb-2 text-rose-300" colSpan={3}>Wazuh mati</th>
                </tr>
                <tr>
                  {['Alert', 'Blokir IP', 'Telegram', 'Alert', 'Blokir IP', 'Telegram'].map((h, i) => (
                    <th key={i} className="pb-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800 font-mono text-neutral-300">
                {comparison.map(({ on, off }) => (
                  <tr key={on.scenario}>
                    <td className="py-2.5 font-sans font-bold">{on.scenario}</td>
                    <td className="py-2.5">{outOf(on.alerted, on.done)}</td>
                    <td className="py-2.5">{outOf(on.blocked, on.done)}</td>
                    <td className="py-2.5">{outOf(on.notified, on.done)}</td>
                    <td className="py-2.5">{outOf(off.alerted, off.done)}</td>
                    <td className="py-2.5">{outOf(off.blocked, off.done)}</td>
                    <td className="py-2.5">{outOf(off.notified, off.done)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-[11px] text-neutral-500">
          Angka berarti jumlah percobaan yang menghasilkan alert, blokir IP, atau pesan Telegram dibanding jumlah
          percobaan yang selesai. Pada SN, angka yang diharapkan adalah 0 pada kedua kondisi.
        </p>
      </section>

      <section className="p-5 sm:p-6 bg-[#181818] border border-neutral-700 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider">Riwayat Percobaan</h2>
        {loading && !data ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
          </div>
        ) : !data || data.runs.length === 0 ? (
          <div className="py-10 text-center text-xs text-neutral-500 border border-dashed border-neutral-700">
            Belum ada percobaan pada versi ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-neutral-400 border-b border-neutral-700">
                <tr>
                  <th className="pb-3">Mulai</th>
                  <th className="pb-3">Skenario</th>
                  <th className="pb-3">Jenis</th>
                  <th className="pb-3">IP Penguji</th>
                  <th className="pb-3">Alert</th>
                  <th className="pb-3">Hasil</th>
                  <th className="pb-3">Deteksi</th>
                  <th className="pb-3">Respons</th>
                  <th className="pb-3">Telegram</th>
                  <th className="pb-3">Blokir</th>
                  <th className="pb-3">Dasbor sesuai</th>
                  <th className="pb-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {data.runs.map((r) => {
                  const e = r.evaluation;
                  return (
                    <tr key={r.id} className="text-neutral-300">
                      <td className="py-3 whitespace-nowrap">{formatDate(r.startedAt)}</td>
                      <td className="py-3 font-bold">
                        {r.scenario}
                        {r.variant && <span className="block text-[10px] font-normal text-neutral-500">{r.variant}</span>}
                      </td>
                      <td className="py-3">
                        {kindLabel(r)}
                        <span className={`block text-[10px] ${r.wazuhState === 'off' ? 'text-rose-400' : 'text-neutral-500'}`}>
                          {stateLabel(r.wazuhState)}
                        </span>
                      </td>
                      <td className="py-3 font-mono">{r.testerIp ?? '-'}</td>
                      <td className="py-3 font-mono">
                        {e.alert ? (
                          <>
                            {e.alert.ruleId}
                            <span className="block text-[10px] text-neutral-500">{formatDate(e.alert.alertAt)}</span>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 border text-[10px] font-black ${CLASS_STYLE[e.classification]}`}>
                          {CLASS_LABEL[e.classification]}
                        </span>
                      </td>
                      <td className="py-3 font-mono">{sec(e.detectionSeconds)}</td>
                      <td className="py-3 font-mono">{sec(e.responseSeconds)}</td>
                      <td className="py-3"><Mark required={e.notifRequired} ok={e.notifOk} /></td>
                      <td className="py-3"><Mark required={e.blockRequired} ok={e.blockOk} /></td>
                      <td className="py-3">
                        <div className="flex gap-1">
                          {[
                            { v: true, t: 'Ya' },
                            { v: false, t: 'Tidak' },
                          ].map((o) => (
                            <button
                              key={o.t}
                              onClick={() =>
                                send('PATCH', { id: r.id, dashboardMatch: r.dashboardMatch === o.v ? null : o.v }, r.id)
                              }
                              disabled={busy !== null || !r.endedAt}
                              className={`px-2 py-1 border text-[10px] font-bold disabled:opacity-40 ${
                                r.dashboardMatch === o.v
                                  ? o.v
                                    ? 'bg-emerald-800 border-emerald-600 text-white'
                                    : 'bg-rose-800 border-rose-600 text-white'
                                  : 'border-neutral-700 text-neutral-400 hover:bg-neutral-800'
                              }`}
                            >
                              {o.t}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => {
                            if (window.confirm(`Hapus percobaan ${r.scenario} ini dari laporan?`)) send('DELETE', undefined, r.id);
                          }}
                          disabled={busy !== null}
                          className="p-1.5 border border-neutral-700 text-neutral-400 hover:text-rose-300 hover:border-rose-700 disabled:opacity-40"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Card({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="p-4 bg-[#181818] border border-neutral-700">
      <div className="text-[10px] font-black uppercase tracking-wider text-neutral-400">{label}</div>
      <div className="mt-2 text-xl font-black text-white font-mono">{value}</div>
      <div className="mt-1 text-[10px] text-neutral-500 font-mono">{sub || ' '}</div>
    </div>
  );
}

function Mark({ required, ok }: { required: boolean; ok: boolean }) {
  if (!required) return <span className="text-neutral-600">-</span>;
  return ok ? (
    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
  ) : (
    <XCircle className="w-4 h-4 text-rose-400" />
  );
}
