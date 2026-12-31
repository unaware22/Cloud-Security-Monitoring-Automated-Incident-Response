import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  FileText,
  LogOut,
  ExternalLink,
  Ban,
  Fingerprint,
  Gauge,
  RefreshCw,
  Download,
  Play,
  CheckCircle2,
  Trash2,
  Unlock,
  Plus,
} from 'lucide-react';
import { TurnstileWidget } from '../components/TurnstileWidget';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'payments'
  | 'security-events'
  | 'ip-control'
  | 'device-bans'
  | 'effectiveness'
  | 'audit-logs'
  | 'security';

interface AdminUser {
  id: number;
  email: string;
  name: string;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', href: '/admin/products', label: 'Kelola Layanan', icon: Package },
  { id: 'orders', href: '/admin/orders', label: 'Semua Pesanan', icon: ShoppingBag },
  { id: 'payments', href: '/admin/payments', label: 'Verifikasi Pembayaran', icon: CreditCard },
  { id: 'security-events', href: '/admin/security-events', label: 'Security Events (Wazuh)', icon: ShieldAlert },
  { id: 'ip-control', href: '/admin/ip-control', label: 'IP Response', icon: Ban },
  { id: 'device-bans', href: '/admin/device-bans', label: 'Device & Akun Ban', icon: Fingerprint },
  { id: 'effectiveness', href: '/admin/effectiveness', label: 'Laporan Efektivitas', icon: Gauge },
  { id: 'audit-logs', href: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
  { id: 'security', href: '/admin/security', label: 'Keamanan Akun', icon: ShieldCheck },
];

function tabFromPath(pathname: string): AdminTab {
  const seg = pathname.replace(/^\/admin\/?/, '').split('/')[0] as AdminTab;
  if (NAV_ITEMS.some((n) => n.id === seg)) return seg;
  return 'dashboard';
}

function fmtIdr(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtCountdown(expiresAt: string | null | undefined, nowMs: number): string {
  if (!expiresAt) return 'Permanen';
  const diff = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  if (diff <= 0) return 'Kedaluwarsa';
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${m}m ${s}d`;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data;
}

export function AdminPortal() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>(() => tabFromPath(window.location.pathname));

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [tsReset, setTsReset] = useState(0);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Live clock for countdowns
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Load admin session
  const loadAdminMe = useCallback(async () => {
    try {
      const data = await apiJson<{ admin: AdminUser | null; turnstileSiteKey?: string }>('/api/admin/me');
      setAdmin(data.admin);
      setTurnstileSiteKey(data.turnstileSiteKey ?? '');
    } catch {
      setAdmin(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminMe();
  }, [loadAdminMe]);

  useEffect(() => {
    const onPop = () => setActiveTab(tabFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateTab = (tab: AdminTab) => {
    setActiveTab(tab);
    const target = `/admin/${tab}`;
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await apiJson<{ admin: AdminUser }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });
      setAdmin(res.admin);
      setPassword('');
      navigateTab('dashboard');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Gagal login.');
      setTsReset((n) => n + 1);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {}
    setAdmin(null);
    window.history.pushState({}, '', '/admin/login');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#111111] text-neutral-300 flex items-center justify-center font-mono text-xs">
        Memuat Portal Admin SERUPAI...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#181818] border border-neutral-800 p-7 shadow-2xl">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
            <div>
              <div className="text-xl font-black tracking-widest text-white">SERUPAI</div>
              <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                PORTAL ADMIN KEAMANAN &amp; PRODUKSI
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-mono bg-neutral-900 border border-neutral-800 text-neutral-400">
              v1.0.0
            </span>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-mono text-neutral-400 mb-1">
                Email Administrator
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@serupai.my.id"
                className="w-full bg-[#111111] border border-neutral-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-neutral-400 mb-1">Kata Sandi</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#111111] border border-neutral-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {turnstileSiteKey && (
              <TurnstileWidget
                siteKey={turnstileSiteKey}
                action="admin_login"
                theme="dark"
                resetKey={tsReset}
                onToken={setTurnstileToken}
              />
            )}

            {loginError && (
              <div className="p-2.5 text-xs bg-rose-950/60 border border-rose-800 text-rose-300">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 bg-[#367723] hover:bg-[#418d2a] border border-[#1f4813] border-b-2 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50"
            >
              {loggingIn ? 'Memverifikasi...' : 'Masuk Portal Admin'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500">
            <a href="/" className="hover:text-neutral-300">
              &larr; Kembali ke SERUPAI Publik
            </a>
            <span className="font-mono">Wazuh + n8n Ready</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111111] text-white flex">
      {/* SALADINSHOP-style Dark Admin Sidebar */}
      <aside className="w-64 bg-[#181818] border-r border-neutral-800 flex flex-col justify-between flex-shrink-0">
        <div>
          <div className="p-5 border-b border-neutral-800">
            <button
              type="button"
              onClick={() => navigateTab('dashboard')}
              className="text-left group select-none block w-full"
            >
              <div className="text-xl font-black tracking-[0.18em] text-white">SERUPAI</div>
              <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                AI Video Studio · AWS SIEM
              </div>
            </button>
            <div className="mt-2.5 flex items-center justify-between text-[10px] text-neutral-400 font-mono">
              <span className="px-2 py-0.5 bg-neutral-900 border border-neutral-800 text-emerald-400 font-bold">
                PORTAL ADMIN
              </span>
              <span>v1.0.0</span>
            </div>
          </div>

          <nav className="p-3.5 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-none text-xs font-bold transition-all border text-left ${
                    isActive
                      ? 'bg-[#367723] text-white border-[#1f4813] border-b-2 shadow-md'
                      : 'text-neutral-300 hover:text-white hover:bg-neutral-800 border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-neutral-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-800 space-y-2">
          <div className="px-1 text-[10px] font-mono text-neutral-500 truncate">{admin.email}</div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3.5 py-2 rounded-none text-xs font-bold text-neutral-300 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
              <span>Lihat Toko Publik</span>
            </span>
            <span className="text-[10px] text-neutral-400">&rarr;</span>
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-none text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-900/50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-6 sm:p-8 bg-[#111111] overflow-y-auto max-h-screen">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'products' && <ProductsView />}
        {activeTab === 'orders' && <OrdersView mode="all" />}
        {activeTab === 'payments' && <OrdersView mode="payments" />}
        {activeTab === 'security-events' && <SecurityEventsView />}
        {activeTab === 'ip-control' && <IpControlView nowMs={nowMs} />}
        {activeTab === 'device-bans' && <DeviceBansView nowMs={nowMs} />}
        {activeTab === 'effectiveness' && <EffectivenessView />}
        {activeTab === 'audit-logs' && <AuditLogsView />}
        {activeTab === 'security' && <AccountSecurityView />}
      </main>
    </div>
  );
}

// ============================================================================
// 1. DASHBOARD OVERVIEW
// ============================================================================
function DashboardView() {
  const [data, setData] = useState<{
    stats: {
      totalOrders: number;
      paidOrders: number;
      pendingOrders: number;
      totalRevenueIdr: number;
      securityEventsCount: number;
      blockedIpsCount: number;
      activePenaltiesCount: number;
      paymentMode: string;
    };
    recentOrders: Array<{
      orderCode: string;
      customerName: string;
      serviceSummary: string;
      totalIdr: number;
      status: string;
      createdAt: string;
    }>;
    recentSecurityEvents: Array<{
      id: number;
      eventType: string;
      ipAddress: string;
      endpoint: string;
      statusCode: number;
      wazuhRules: string[];
      createdAt: string;
    }>;
  } | null>(null);

  const load = useCallback(() => {
    void apiJson<typeof data>('/api/admin/dashboard').then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const s = data?.stats;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Operasional &amp; Keamanan</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Ringkasan pesanan produksi video AI SERUPAI dan status deteksi Wazuh + n8n.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="TOTAL PESANAN" value={String(s?.totalOrders ?? 0)} sub={`Lunas: ${s?.paidOrders ?? 0} · Menunggu: ${s?.pendingOrders ?? 0}`} />
        <StatCard label="PENDAPATAN LUNAS" value={fmtIdr(s?.totalRevenueIdr ?? 0)} sub={`Gateway: ${s?.paymentMode ?? '-'}`} accent="text-emerald-400" />
        <StatCard label="SECURITY EVENTS" value={String(s?.securityEventsCount ?? 0)} sub="Tercatat di log JSON Wazuh" accent="text-amber-400" />
        <StatCard label="IP & DEVICE TERBLOKIR" value={`${s?.blockedIpsCount ?? 0} IP`} sub={`Ban perangkat/akun aktif: ${s?.activePenaltiesCount ?? 0}`} accent="text-rose-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#181818] border border-neutral-800 p-5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-3">
            Pesanan Terbaru
          </h2>
          <div className="space-y-2 text-xs">
            {(data?.recentOrders ?? []).map((o) => (
              <div key={o.orderCode} className="flex items-center justify-between border-b border-neutral-800/70 pb-2">
                <div>
                  <div className="font-mono font-bold text-white">{o.orderCode}</div>
                  <div className="text-neutral-400">{o.customerName} · {o.serviceSummary}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-emerald-400">{fmtIdr(o.totalIdr)}</div>
                  <div className="text-[10px] font-mono text-neutral-400">{o.status}</div>
                </div>
              </div>
            ))}
            {(data?.recentOrders ?? []).length === 0 && (
              <div className="text-neutral-500">Belum ada pesanan.</div>
            )}
          </div>
        </div>

        <div className="bg-[#181818] border border-neutral-800 p-5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-3">
            Kejadian Keamanan Terbaru
          </h2>
          <div className="space-y-2 text-xs">
            {(data?.recentSecurityEvents ?? []).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between border-b border-neutral-800/70 pb-2">
                <div>
                  <div className="font-mono text-amber-300">{ev.eventType}</div>
                  <div className="text-neutral-400 font-mono text-[11px]">
                    {ev.ipAddress} → {ev.endpoint} ({ev.statusCode})
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] text-neutral-400">
                  {ev.wazuhRules.length > 0 && (
                    <span className="px-1.5 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 mr-1">
                      Rule {ev.wazuhRules.join(',')}
                    </span>
                  )}
                  <div>{fmtDate(ev.createdAt)}</div>
                </div>
              </div>
            ))}
            {(data?.recentSecurityEvents ?? []).length === 0 && (
              <div className="text-neutral-500">Belum ada kejadian keamanan.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, accent = 'text-white' }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div className="bg-[#181818] border border-neutral-800 p-4">
      <div className="text-[10px] font-mono tracking-wider text-neutral-400">{label}</div>
      <div className={`text-2xl font-bold font-mono mt-1.5 ${accent}`}>{value}</div>
      {sub && <div className="text-[11px] text-neutral-500 mt-1 font-mono">{sub}</div>}
    </div>
  );
}

// ============================================================================
// 2. KELOLA LAYANAN & VOUCHER
// ============================================================================
function ProductsView() {
  const [data, setData] = useState<{
    services: Array<{ id: string; name: string; pricesIdr: Record<string, number> }>;
    vouchers: Array<{
      id: number;
      code: string;
      discountPercent: number;
      maxUses: number | null;
      singleUsePerUser: boolean;
      active: boolean;
      usedCount: number;
    }>;
  } | null>(null);
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(15);
  const [singleUse, setSingleUse] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    void apiJson<typeof data>('/api/admin/products').then(setData).catch(() => {});
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const handleAddVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiJson('/api/admin/vouchers', {
        method: 'POST',
        body: JSON.stringify({ code, discountPercent, singleUsePerUser: singleUse, maxUses: 50 }),
      });
      setCode('');
      setMsg('Voucher berhasil ditambahkan.');
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal menambah voucher.');
    }
  };

  const handleToggle = async (id: number, active: boolean) => {
    await apiJson('/api/admin/vouchers', {
      method: 'POST',
      body: JSON.stringify({ action: 'toggle', id, active: !active }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Kelola Layanan &amp; Voucher Promo</h1>
        <p className="text-xs text-neutral-400 mt-1">
          Daftar paket video AI SERUPAI (otoritatif server-side) serta kontrol voucher promo (S07).
        </p>
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5">
        <h2 className="text-xs font-mono uppercase text-neutral-400 mb-3">Katalog Paket Video AI</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] font-mono text-neutral-400 border-b border-neutral-800">
              <tr>
                <th className="py-2">Layanan</th>
                <th className="py-2">15 Detik</th>
                <th className="py-2">30 Detik</th>
                <th className="py-2">45 Detik</th>
                <th className="py-2">60 Detik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/70 font-mono">
              {(data?.services ?? []).map((svc) => (
                <tr key={svc.id}>
                  <td className="py-2.5 font-sans font-semibold text-white">{svc.name}</td>
                  <td className="py-2.5">{fmtIdr(svc.pricesIdr['15'] ?? 0)}</td>
                  <td className="py-2.5">{fmtIdr(svc.pricesIdr['30'] ?? 0)}</td>
                  <td className="py-2.5">{fmtIdr(svc.pricesIdr['45'] ?? 0)}</td>
                  <td className="py-2.5">{fmtIdr(svc.pricesIdr['60'] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5 space-y-4">
        <h2 className="text-xs font-mono uppercase text-neutral-400">Voucher Promo (Aktif &amp; Uji S07)</h2>
        <form onSubmit={handleAddVoucher} className="flex flex-wrap gap-2 items-center">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="KODE VOUCHER"
            required
            className="bg-[#111111] border border-neutral-700 px-3 py-2 text-xs font-mono uppercase"
          />
          <input
            type="number"
            min={1}
            max={90}
            value={discountPercent}
            onChange={(e) => setDiscountPercent(Number(e.target.value))}
            className="w-24 bg-[#111111] border border-neutral-700 px-3 py-2 text-xs font-mono"
          />
          <label className="text-xs flex items-center gap-1.5 text-neutral-300">
            <input type="checkbox" checked={singleUse} onChange={(e) => setSingleUse(e.target.checked)} />
            1× per akun
          </label>
          <button
            type="submit"
            className="px-3.5 py-2 bg-[#367723] hover:bg-[#418d2a] text-xs font-bold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Buat Voucher
          </button>
        </form>
        {msg && <div className="text-xs text-emerald-400">{msg}</div>}

        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2">Kode</th>
              <th className="py-2">Diskon</th>
              <th className="py-2">Aturan</th>
              <th className="py-2">Terpakai</th>
              <th className="py-2">Status</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {(data?.vouchers ?? []).map((v) => (
              <tr key={v.id}>
                <td className="py-2 text-white font-bold">{v.code}</td>
                <td className="py-2 text-emerald-400">{v.discountPercent}%</td>
                <td className="py-2">{v.singleUsePerUser ? '1× per akun' : 'Multi-use'}</td>
                <td className="py-2">{v.usedCount}/{v.maxUses ?? '∞'}</td>
                <td className="py-2">{v.active ? 'Aktif' : 'Nonaktif'}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggle(v.id, v.active)}
                    className="px-2.5 py-1 bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-[11px]"
                  >
                    {v.active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 3 & 4. SEMUA PESANAN & VERIFIKASI PEMBAYARAN
// ============================================================================
function OrdersView({ mode }: { mode: 'all' | 'payments' }) {
  const [orders, setOrders] = useState<
    Array<{
      orderCode: string;
      customerName: string;
      customerEmail: string;
      customerWhatsapp: string;
      brief: string;
      serviceSummary: string;
      totalIdr: number;
      status: string;
      paymentProvider: string;
      paymentMethod: string | null;
      deliveryUrl: string | null;
      createdAt: string;
    }>
  >([]);
  const [deliveryDrafts, setDeliveryDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    void apiJson<{ orders: typeof orders }>('/api/admin/orders')
      .then((res) => {
        setOrders(res.orders);
        const init: Record<string, string> = {};
        for (const o of res.orders) init[o.orderCode] = o.deliveryUrl ?? '';
        setDeliveryDrafts(init);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (orderCode: string, status: string, deliveryUrl?: string) => {
    setNotice(null);
    try {
      await apiJson(`/api/admin/orders/${encodeURIComponent(orderCode)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(deliveryUrl !== undefined ? { deliveryUrl } : {}) }),
      });
      setNotice(`Pesanan ${orderCode} diperbarui ke status ${status}.`);
      load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal memperbarui pesanan.');
    }
  };

  const verifyMidtrans = async (orderCode: string) => {
    setNotice(null);
    try {
      const res = await apiJson<{ ok: boolean; midtrans?: { transaction_status?: string } }>(
        `/api/admin/orders/${encodeURIComponent(orderCode)}`,
        { method: 'PATCH', body: JSON.stringify({ action: 'verify_midtrans' }) },
      );
      setNotice(
        res.ok
          ? `Pembayaran Midtrans ${orderCode} terkonfirmasi LUNAS!`
          : `Status Midtrans ${orderCode}: ${res.midtrans?.transaction_status ?? 'belum lunas'}`,
      );
      load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal cek Midtrans.');
    }
  };

  const filtered =
    mode === 'payments' ? orders.filter((o) => o.status === 'PENDING_PAYMENT') : orders;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {mode === 'payments' ? 'Verifikasi Pembayaran (Midtrans)' : 'Semua Pesanan Video AI'}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {mode === 'payments'
              ? 'Verifikasi transaksi Midtrans secara server-to-server atau konfirmasi manual.'
              : 'Kelola antrean produksi video 24 jam, ubah status, dan kirim link hasil video.'}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {notice && (
        <div className="p-3 text-xs bg-emerald-950/60 border border-emerald-800 text-emerald-300">
          {notice}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((o) => (
          <div key={o.orderCode} className="bg-[#181818] border border-neutral-800 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-white">{o.orderCode}</span>
                  <span className="px-2 py-0.5 text-[10px] font-mono bg-neutral-900 border border-neutral-700 text-emerald-400">
                    {o.status}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-500">{o.paymentProvider}</span>
                </div>
                <div className="text-xs text-neutral-300 mt-1">
                  {o.customerName} ({o.customerEmail} · {o.customerWhatsapp})
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">{o.serviceSummary}</div>
                <div className="text-[11px] text-neutral-500 mt-1">Brief: {o.brief}</div>
              </div>
              <div className="text-right font-mono">
                <div className="text-base font-bold text-emerald-400">{fmtIdr(o.totalIdr)}</div>
                <div className="text-[10px] text-neutral-500">{fmtDate(o.createdAt)}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-800">
              {o.status === 'PENDING_PAYMENT' && (
                <>
                  <button
                    type="button"
                    onClick={() => verifyMidtrans(o.orderCode)}
                    className="px-3 py-1.5 text-xs bg-sky-900/60 hover:bg-sky-800 border border-sky-700 text-sky-200"
                  >
                    Cek Status Midtrans API
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(o.orderCode, 'PAID')}
                    className="px-3 py-1.5 text-xs bg-[#367723] hover:bg-[#418d2a] text-white font-bold"
                  >
                    Tandai Lunas
                  </button>
                </>
              )}
              {mode === 'all' && (
                <>
                  <input
                    value={deliveryDrafts[o.orderCode] ?? ''}
                    onChange={(e) =>
                      setDeliveryDrafts((prev) => ({ ...prev, [o.orderCode]: e.target.value }))
                    }
                    placeholder="Link hasil video (Google Drive / URL)..."
                    className="flex-1 min-w-[220px] bg-[#111111] border border-neutral-700 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus(o.orderCode, 'IN_PRODUCTION', deliveryDrafts[o.orderCode])
                    }
                    className="px-2.5 py-1.5 text-xs bg-amber-900/50 border border-amber-700 text-amber-200"
                  >
                    Proses Produksi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus(o.orderCode, 'DELIVERED', deliveryDrafts[o.orderCode])
                    }
                    className="px-2.5 py-1.5 text-xs bg-emerald-800 hover:bg-emerald-700 text-white font-bold"
                  >
                    Kirim Hasil (Delivered)
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-[#181818] border border-neutral-800 p-6 text-xs text-neutral-500">
            Tidak ada pesanan pada tampilan ini.
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 5. SECURITY EVENTS (WAZUH)
// ============================================================================
function SecurityEventsView() {
  const [events, setEvents] = useState<
    Array<{
      id: number;
      eventType: string;
      severity: string;
      ipAddress: string;
      method: string;
      endpoint: string;
      payloadSnippet: string;
      statusCode: number;
      requestId: string;
      wazuhRules: string[];
      createdAt: string;
    }>
  >([]);
  const [filter, setFilter] = useState('');

  const load = useCallback(() => {
    const q = filter ? `?event_type=${encodeURIComponent(filter)}` : '';
    void apiJson<{ events: typeof events }>(`/api/admin/security-events${q}`)
      .then((res) => setEvents(res.events))
      .catch(() => {});
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Security Events (Wazuh)</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Catatan log kejadian keamanan aplikasi yang dipetakan ke 36 aturan Wazuh kustom (110100–111103).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-[#181818] border border-neutral-700 px-3 py-1.5 text-xs font-mono"
          >
            <option value="">Semua Event</option>
            <option value="sql_injection_attempt">sql_injection_attempt (110100)</option>
            <option value="xss_attempt">xss_attempt (110800)</option>
            <option value="user_login_bot_attempt">user_login_bot_attempt (110304/110306/110402)</option>
            <option value="user_login_failed">user_login_failed (110300/110301)</option>
            <option value="unauthorized_object_access_attempt">unauthorized_object_access_attempt (110500)</option>
            <option value="bot_order_attempt">bot_order_attempt (110602)</option>
            <option value="checkout_abuse">checkout_abuse (110600)</option>
            <option value="voucher_abuse_attempt">voucher_abuse_attempt (110700/110701)</option>
            <option value="checkout_tampering_attempt">checkout_tampering_attempt (110702)</option>
            <option value="invalid_payment_callback">invalid_payment_callback (110900/110901)</option>
            <option value="user_password_reset_abuse">user_password_reset_abuse (111000-111003)</option>
            <option value="device_banned">device_banned (111100)</option>
            <option value="banned_device_request">banned_device_request (111102)</option>
          </select>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="bg-[#181818] border border-neutral-800 overflow-x-auto">
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800 bg-neutral-900/60">
            <tr>
              <th className="p-3">Waktu</th>
              <th className="p-3">Event Type</th>
              <th className="p-3">Rule Wazuh</th>
              <th className="p-3">IP Sumber</th>
              <th className="p-3">Endpoint</th>
              <th className="p-3">Status</th>
              <th className="p-3">Payload / Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {events.map((ev) => (
              <tr key={ev.id} className="hover:bg-neutral-900/40">
                <td className="p-3 whitespace-nowrap text-neutral-400">{fmtDate(ev.createdAt)}</td>
                <td className="p-3 text-amber-300 font-bold">{ev.eventType}</td>
                <td className="p-3">
                  {ev.wazuhRules.length > 0 ? (
                    <span className="px-1.5 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {ev.wazuhRules.join(', ')}
                    </span>
                  ) : (
                    <span className="text-neutral-600">—</span>
                  )}
                </td>
                <td className="p-3 text-sky-300">{ev.ipAddress}</td>
                <td className="p-3 text-neutral-200">{ev.method} {ev.endpoint}</td>
                <td className="p-3">{ev.statusCode}</td>
                <td className="p-3 max-w-xs truncate text-neutral-400" title={ev.payloadSnippet}>
                  {ev.payloadSnippet || ev.requestId}
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-neutral-500">
                  Belum ada kejadian keamanan tercatat.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 6. IP RESPONSE (CONTROLS + LIVE COUNTDOWN + UNBLOCK VIA N8N WORKFLOW 2)
// ============================================================================
function IpControlView({ nowMs }: { nowMs: number }) {
  const [data, setData] = useState<{
    configured: boolean;
    summary: { activeBlocks: number; pendingCount: number; failureCount: number };
    activeBlocks: Array<{
      id: number;
      ipAddress: string;
      blockMode: string | null;
      expiresAt: string | null;
      reason: string;
      actor: string;
      updatedAt: string;
    }>;
    history: Array<{
      id: number;
      action: string;
      status: string;
      ipAddress: string;
      blockMode: string | null;
      expiresAt: string | null;
      actor: string;
      reason: string;
      updatedAt: string;
    }>;
  } | null>(null);
  const [ipInput, setIpInput] = useState('');
  const [reasonInput, setReasonInput] = useState('Pemblokiran manual oleh administrator');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    void apiJson<typeof data>('/api/admin/security/ip-control').then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sendAction = async (action: 'block' | 'unblock', ipAddress: string, reason: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await apiJson<{ message: string }>('/api/admin/security/ip-control', {
        method: 'POST',
        body: JSON.stringify({ action, ipAddress, reason }),
      });
      setMsg(res.message);
      if (action === 'block') setIpInput('');
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal menjalankan aksi IP.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-rose-400" /> IP Containment &amp; Response
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Kontrol block/unblock melalui n8n (VPC internal) dan Wazuh Active Response Nginx.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="IP TERBLOKIR" value={String(data?.summary.activeBlocks ?? 0)} accent="text-rose-400" />
        <StatCard label="MENUNGGU KONFIRMASI" value={String(data?.summary.pendingCount ?? 0)} accent="text-amber-400" />
        <StatCard label="KEGAGALAN TERBARU" value={String(data?.summary.failureCount ?? 0)} />
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5">
        <div className="text-xs font-mono font-bold uppercase text-neutral-300">Blokir IP Manual</div>
        <div className="text-[11px] text-neutral-500 mt-0.5 mb-3">
          Hanya IPv4 publik. IP privat, loopback, dokumentasi, dan jaringan internal ditolak.
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendAction('block', ipInput, reasonInput);
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder="Contoh: 8.8.8.8"
            required
            className="w-48 bg-[#111111] border border-neutral-700 px-3 py-2 text-xs font-mono"
          />
          <input
            value={reasonInput}
            onChange={(e) => setReasonInput(e.target.value)}
            className="flex-1 min-w-[220px] bg-[#111111] border border-neutral-700 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 bg-rose-900/70 hover:bg-rose-800 border border-rose-700 text-xs font-bold text-rose-100 disabled:opacity-50"
          >
            BLOKIR
          </button>
        </form>
        {msg && <div className="mt-3 text-xs text-emerald-400 font-mono">{msg}</div>}
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-mono font-bold uppercase text-neutral-300">IP Sedang Terblokir</h2>
          <span className="text-[10px] font-mono text-neutral-500">Sumber status: SQLite response history</span>
        </div>
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2">IP Address</th>
              <th className="py-2">Mode</th>
              <th className="py-2">Masa Berlaku</th>
              <th className="py-2">Alasan</th>
              <th className="py-2">Aktor</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {(data?.activeBlocks ?? []).map((b) => (
              <tr key={b.id}>
                <td className="py-2.5 text-rose-400 font-bold">{b.ipAddress}</td>
                <td className="py-2.5">
                  <span className="px-2 py-0.5 text-[10px] bg-amber-950 text-amber-300 border border-amber-800 uppercase">
                    {b.blockMode === 'temporary' ? 'SEMENTARA' : 'PERMANEN'}
                  </span>
                </td>
                <td className="py-2.5 text-amber-300">
                  {fmtCountdown(b.expiresAt, nowMs)}
                  {b.expiresAt && <div className="text-[10px] text-neutral-500">Hingga {fmtDate(b.expiresAt)}</div>}
                </td>
                <td className="py-2.5 text-neutral-300">{b.reason}</td>
                <td className="py-2.5 text-neutral-400">{b.actor}</td>
                <td className="py-2.5 text-right">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => sendAction('unblock', b.ipAddress, 'Dibuka manual oleh administrator')}
                    className="px-3 py-1 bg-[#1e5c3e] hover:bg-[#277850] border border-emerald-700 text-emerald-100 font-bold inline-flex items-center gap-1"
                  >
                    <Unlock className="w-3 h-3" /> UNBLOCK
                  </button>
                </td>
              </tr>
            ))}
            {(data?.activeBlocks ?? []).length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 text-neutral-500">Tidak ada IP yang sedang terblokir.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5 overflow-x-auto">
        <h2 className="text-xs font-mono font-bold uppercase text-neutral-300 mb-3">Riwayat Respons</h2>
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2">Status</th>
              <th className="py-2">IP</th>
              <th className="py-2">Mode</th>
              <th className="py-2">Aktor</th>
              <th className="py-2">Alasan</th>
              <th className="py-2">Waktu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {(data?.history ?? []).map((h) => (
              <tr key={h.id}>
                <td className="py-2">
                  <span
                    className={`px-2 py-0.5 text-[10px] border uppercase ${
                      h.action === 'block'
                        ? 'bg-rose-950/60 text-rose-300 border-rose-800'
                        : 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                    }`}
                  >
                    {h.action} - {h.status}
                  </span>
                </td>
                <td className="py-2 text-sky-300">{h.ipAddress}</td>
                <td className="py-2 text-neutral-400">{h.blockMode ?? '—'}</td>
                <td className="py-2 text-neutral-400">{h.actor}</td>
                <td className="py-2 text-neutral-300 max-w-sm truncate">{h.reason}</td>
                <td className="py-2 text-neutral-500 whitespace-nowrap">{fmtDate(h.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 7. DEVICE & AKUN BAN
// ============================================================================
function DeviceBansView({ nowMs }: { nowMs: number }) {
  const [data, setData] = useState<{
    active: Array<{
      id: number;
      targetType: 'device' | 'account';
      targetRef: string;
      reason: string;
      initialIp: string;
      lastRejectedIp: string | null;
      rejectedCount: number;
      expiresAt: string;
      createdAt: string;
    }>;
    history: Array<{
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
    }>;
  } | null>(null);

  const load = useCallback(() => {
    void apiJson<typeof data>('/api/admin/security/penalties').then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const revoke = async (id: number) => {
    await apiJson('/api/admin/security/penalties', {
      method: 'POST',
      body: JSON.stringify({ action: 'revoke', id }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Device &amp; Akun Ban (Cookie `sv_did`)</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Lapisan pertahanan aplikasi terhadap penghindaran blokir IP melalui VPN (rule 111100–111103).
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5 overflow-x-auto">
        <h2 className="text-xs font-mono font-bold uppercase text-neutral-300 mb-3">
          Sedang Dibatasi ({data?.active.length ?? 0})
        </h2>
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2">Tipe</th>
              <th className="py-2">Referensi</th>
              <th className="py-2">Alasan</th>
              <th className="py-2">IP Awal</th>
              <th className="py-2">IP Terakhir Ditolak</th>
              <th className="py-2">Ditolak</th>
              <th className="py-2">Sisa Waktu</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {(data?.active ?? []).map((p) => (
              <tr key={p.id}>
                <td className="py-2 uppercase text-amber-300">{p.targetType}</td>
                <td className="py-2 text-white font-bold">{p.targetRef}</td>
                <td className="py-2 text-neutral-300">{p.reason}</td>
                <td className="py-2 text-sky-300">{p.initialIp}</td>
                <td className="py-2 text-rose-300">{p.lastRejectedIp ?? '—'}</td>
                <td className="py-2">{p.rejectedCount}</td>
                <td className="py-2 text-amber-300">{fmtCountdown(p.expiresAt, nowMs)}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => revoke(p.id)}
                    className="px-2.5 py-1 bg-emerald-900/60 hover:bg-emerald-800 border border-emerald-700 text-emerald-100"
                  >
                    Buka Ban
                  </button>
                </td>
              </tr>
            ))}
            {(data?.active ?? []).length === 0 && (
              <tr>
                <td colSpan={8} className="py-4 text-neutral-500">Tidak ada perangkat/akun sedang dibatasi.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 8. LAPORAN EFEKTIVITAS (EXACT SALADINSHOP METRICS + EXPORT CSV)
// ============================================================================
function EffectivenessView() {
  const [version, setVersion] = useState('V1');
  const [scenario, setScenario] = useState('S01');
  const [testerIp, setTesterIp] = useState('');
  const [note, setNote] = useState('');
  const [data, setData] = useState<{
    version: string;
    versions: string[];
    scenarios: Array<{ id: string; name: string }>;
    total: {
      tp: number;
      fn: number;
      fp: number;
      tn: number;
      detectionRate: { num: number; den: number; pct: number | null };
      precision: { num: number; den: number; pct: number | null };
      falsePositiveRate: { num: number; den: number; pct: number | null };
      notification: { num: number; den: number; pct: number | null };
      blocking: { num: number; den: number; pct: number | null };
      dashboard: { num: number; den: number; pct: number | null };
      mttd: { n: number; mean: number | null; median: number | null };
      mttr: { n: number; mean: number | null; median: number | null };
      notificationLatency: { n: number; mean: number | null; median: number | null };
    };
    byScenario: Array<{
      scenario: string;
      tp: number;
      fn: number;
      fp: number;
      tn: number;
      detectionRate: { pct: number | null };
      precision: { pct: number | null };
      falsePositiveRate: { pct: number | null };
      notification: { num: number; den: number };
      blocking: { num: number; den: number };
      dashboard: { num: number; den: number };
      mttd: { mean: number | null };
      mttr: { mean: number | null };
    }>;
    runs: Array<{
      id: string;
      scenario: string;
      testerIp: string | null;
      note: string;
      startedAt: string;
      endedAt: string | null;
      classification: string;
      ruleId: string | null;
      telegramOk: boolean | null;
      blockOk: boolean | null;
      dashboardMatch: boolean | null;
      detectionSeconds: number | null;
      responseSeconds: number | null;
    }>;
  } | null>(null);

  const load = useCallback(() => {
    void apiJson<typeof data>(`/api/admin/effectiveness?version=${encodeURIComponent(version)}`)
      .then(setData)
      .catch(() => {});
  }, [version]);

  useEffect(() => {
    load();
  }, [load]);

  const startRun = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiJson('/api/admin/effectiveness', {
      method: 'POST',
      body: JSON.stringify({ action: 'start', version, scenario, testerIp, note }),
    });
    setNote('');
    load();
  };

  const finishRun = async (id: string) => {
    await apiJson('/api/admin/effectiveness', {
      method: 'POST',
      body: JSON.stringify({ action: 'finish', id }),
    });
    load();
  };

  const markDashboard = async (id: string, val: boolean) => {
    await apiJson('/api/admin/effectiveness', {
      method: 'POST',
      body: JSON.stringify({ action: 'dashboard_match', id, dashboardMatch: val }),
    });
    load();
  };

  const deleteRun = async (id: string) => {
    await apiJson('/api/admin/effectiveness', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', id }),
    });
    load();
  };

  const t = data?.total;
  const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${v}%`);
  const sec = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${v.toFixed(3)} dtk`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Gauge className="w-6 h-6 text-emerald-400" /> Laporan Efektivitas
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Pencocokan otomatis alert Wazuh, notifikasi Telegram, dan blokir IP Nginx untuk S01–S10 &amp; SN.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            className="bg-[#181818] border border-neutral-700 px-3 py-1.5 text-xs font-mono"
          >
            {(data?.versions ?? ['V1']).map((v) => (
              <option key={v} value={v}>Versi {v}</option>
            ))}
          </select>
          <a
            href={`/api/admin/effectiveness?version=${encodeURIComponent(version)}&format=csv`}
            className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="DETECTION RATE" value={pct(t?.detectionRate.pct)} sub={`TP ${t?.detectionRate.num ?? 0}/${t?.detectionRate.den ?? 0}`} />
        <StatCard label="PRECISION" value={pct(t?.precision.pct)} sub={`${t?.precision.num ?? 0}/${t?.precision.den ?? 0}`} />
        <StatCard label="FALSE POSITIVE RATE" value={pct(t?.falsePositiveRate.pct)} sub={`${t?.falsePositiveRate.num ?? 0}/${t?.falsePositiveRate.den ?? 0}`} />
        <StatCard label="NOTIFICATION SUCCESS" value={pct(t?.notification.pct)} sub={`${t?.notification.num ?? 0}/${t?.notification.den ?? 0}`} />
        <StatCard label="BLOCKING SUCCESS" value={pct(t?.blocking.pct)} sub={`${t?.blocking.num ?? 0}/${t?.blocking.den ?? 0}`} />
        <StatCard label="KESESUAIAN DASBOR" value={pct(t?.dashboard.pct)} sub={`${t?.dashboard.num ?? 0}/${t?.dashboard.den ?? 0}`} />
        <StatCard label="MTTD (RATA-RATA)" value={sec(t?.mttd.mean)} sub={`n=${t?.mttd.n ?? 0}, median ${sec(t?.mttd.median)}`} />
        <StatCard label="MTTR (RATA-RATA)" value={sec(t?.mttr.mean)} sub={`n=${t?.mttr.n ?? 0}, median ${sec(t?.mttr.median)}`} />
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5">
        <h2 className="text-xs font-mono font-bold uppercase text-neutral-300 mb-3">Percobaan Baru</h2>
        <form onSubmit={startRun} className="flex flex-wrap gap-2">
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            className="bg-[#111111] border border-neutral-700 px-3 py-2 text-xs font-mono"
          >
            {(data?.scenarios ?? []).map((sc) => (
              <option key={sc.id} value={sc.id}>{sc.id} {sc.name}</option>
            ))}
          </select>
          <input
            value={testerIp}
            onChange={(e) => setTesterIp(e.target.value)}
            placeholder="IP Penguji (contoh: 114.10.x.x)"
            className="w-52 bg-[#111111] border border-neutral-700 px-3 py-2 text-xs font-mono"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Varian / ulangan ke-"
            className="flex-1 min-w-[180px] bg-[#111111] border border-neutral-700 px-3 py-2 text-xs"
          />
          <input
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            className="w-16 bg-[#111111] border border-neutral-700 px-2 py-2 text-xs font-mono text-center"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#1e5c3e] hover:bg-[#277850] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" /> MULAI
          </button>
        </form>
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5 overflow-x-auto">
        <h2 className="text-xs font-mono font-bold uppercase text-neutral-300 mb-3">Rekap per Skenario</h2>
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2">Skenario</th>
              <th className="py-2">TP</th>
              <th className="py-2">FN</th>
              <th className="py-2">FP</th>
              <th className="py-2">TN</th>
              <th className="py-2">Detection</th>
              <th className="py-2">Precision</th>
              <th className="py-2">FPR</th>
              <th className="py-2">Telegram</th>
              <th className="py-2">Blokir</th>
              <th className="py-2">MTTD</th>
              <th className="py-2">MTTR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {(data?.byScenario ?? []).map((row) => (
              <tr key={row.scenario}>
                <td className="py-2 font-bold text-white">{row.scenario}</td>
                <td className="py-2">{row.tp}</td>
                <td className="py-2">{row.fn}</td>
                <td className="py-2">{row.fp}</td>
                <td className="py-2">{row.tn}</td>
                <td className="py-2">{pct(row.detectionRate.pct)}</td>
                <td className="py-2">{pct(row.precision.pct)}</td>
                <td className="py-2">{pct(row.falsePositiveRate.pct)}</td>
                <td className="py-2">{row.notification.den > 0 ? `${row.notification.num}/${row.notification.den}` : '—'}</td>
                <td className="py-2">{row.blocking.den > 0 ? `${row.blocking.num}/${row.blocking.den}` : '—'}</td>
                <td className="py-2">{sec(row.mttd.mean)}</td>
                <td className="py-2">{sec(row.mttr.mean)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-[#181818] border border-neutral-800 p-5 overflow-x-auto">
        <h2 className="text-xs font-mono font-bold uppercase text-neutral-300 mb-3">Riwayat Percobaan</h2>
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2">Mulai</th>
              <th className="py-2">Skenario</th>
              <th className="py-2">IP Penguji</th>
              <th className="py-2">Hasil</th>
              <th className="py-2">Rule</th>
              <th className="py-2">MTTD / MTTR</th>
              <th className="py-2">Dasbor</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {(data?.runs ?? []).map((r) => (
              <tr key={r.id}>
                <td className="py-2 text-neutral-400">{fmtDate(r.startedAt)}</td>
                <td className="py-2 font-bold">{r.scenario} <span className="text-neutral-500 font-normal">{r.note}</span></td>
                <td className="py-2 text-sky-300">{r.testerIp ?? '—'}</td>
                <td className="py-2 font-bold text-emerald-400">{r.classification}</td>
                <td className="py-2">{r.ruleId ?? '—'}</td>
                <td className="py-2">{sec(r.detectionSeconds)} / {sec(r.responseSeconds)}</td>
                <td className="py-2 space-x-1">
                  <button
                    type="button"
                    onClick={() => markDashboard(r.id, true)}
                    className={`px-1.5 py-0.5 border text-[10px] ${
                      r.dashboardMatch === true ? 'bg-emerald-800 border-emerald-600' : 'border-neutral-700'
                    }`}
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => markDashboard(r.id, false)}
                    className={`px-1.5 py-0.5 border text-[10px] ${
                      r.dashboardMatch === false ? 'bg-rose-800 border-rose-600' : 'border-neutral-700'
                    }`}
                  >
                    Tidak
                  </button>
                </td>
                <td className="py-2 text-right space-x-1">
                  {!r.endedAt && (
                    <button
                      type="button"
                      onClick={() => finishRun(r.id)}
                      className="px-2 py-0.5 bg-amber-900/60 border border-amber-700 text-amber-200 inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Selesai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteRun(r.id)}
                    className="px-1.5 py-0.5 bg-neutral-900 border border-neutral-700 text-rose-400"
                    title="Hapus"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 9. AUDIT LOGS
// ============================================================================
function AuditLogsView() {
  const [logs, setLogs] = useState<
    Array<{ id: number; actor: string; action: string; target: string; detail: string; ipAddress: string; createdAt: string }>
  >([]);
  useEffect(() => {
    void apiJson<{ logs: typeof logs }>('/api/admin/audit-logs').then((r) => setLogs(r.logs)).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Audit Logs Administrator</h1>
      <div className="bg-[#181818] border border-neutral-800 overflow-x-auto">
        <table className="w-full text-xs text-left font-mono">
          <thead className="text-[11px] text-neutral-400 border-b border-neutral-800 bg-neutral-900/60">
            <tr>
              <th className="p-3">Waktu</th>
              <th className="p-3">Aktor</th>
              <th className="p-3">Aksi</th>
              <th className="p-3">Target</th>
              <th className="p-3">Detail</th>
              <th className="p-3">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3 text-neutral-400">{fmtDate(l.createdAt)}</td>
                <td className="p-3 text-emerald-400">{l.actor}</td>
                <td className="p-3 font-bold text-white">{l.action}</td>
                <td className="p-3 text-sky-300">{l.target}</td>
                <td className="p-3 text-neutral-400">{l.detail}</td>
                <td className="p-3 text-neutral-500">{l.ipAddress}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-neutral-500">Belum ada audit log.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 10. KEAMANAN AKUN ADMIN
// ============================================================================
function AccountSecurityView() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await apiJson<{ message: string }>('/api/admin/security/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Gagal mengganti kata sandi.');
    }
  };

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Keamanan Akun Administrator</h1>
        <p className="text-xs text-neutral-400 mt-1">
          Perbarui kata sandi portal admin SERUPAI secara berkala (minimal 10 karakter).
        </p>
      </div>
      <form onSubmit={handleSubmit} className="bg-[#181818] border border-neutral-800 p-5 space-y-4">
        <div>
          <label className="block text-xs font-mono text-neutral-400 mb-1">Kata Sandi Saat Ini</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full bg-[#111111] border border-neutral-700 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-mono text-neutral-400 mb-1">Kata Sandi Baru (min. 10 karakter)</label>
          <input
            type="password"
            required
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full bg-[#111111] border border-neutral-700 px-3 py-2 text-sm"
          />
        </div>
        {msg && <div className="text-xs text-emerald-400">{msg}</div>}
        {err && <div className="text-xs text-rose-400">{err}</div>}
        <button
          type="submit"
          className="px-4 py-2 bg-[#367723] hover:bg-[#418d2a] text-xs font-bold uppercase"
        >
          Simpan Kata Sandi Baru
        </button>
      </form>
    </div>
  );
}
