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
  Menu,
  X,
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

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{
    id: AdminTab;
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}> = [
  {
    heading: 'Studio & Pesanan',
    items: [
      { id: 'dashboard', href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'products', href: '/admin/products', label: 'Layanan & Voucher', icon: Package },
      { id: 'orders', href: '/admin/orders', label: 'Semua Pesanan', icon: ShoppingBag },
      { id: 'payments', href: '/admin/payments', label: 'Verifikasi Pembayaran', icon: CreditCard },
    ],
  },
  {
    heading: 'Keamanan SIEM (Wazuh)',
    items: [
      { id: 'security-events', href: '/admin/security-events', label: 'Security Events', icon: ShieldAlert },
      { id: 'ip-control', href: '/admin/ip-control', label: 'IP Response', icon: Ban },
      { id: 'device-bans', href: '/admin/device-bans', label: 'Device & Akun Ban', icon: Fingerprint },
      { id: 'effectiveness', href: '/admin/effectiveness', label: 'Laporan Efektivitas', icon: Gauge },
      { id: 'audit-logs', href: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
      { id: 'security', href: '/admin/security', label: 'Keamanan Akun', icon: ShieldCheck },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function tabFromPath(pathname: string): AdminTab {
  const seg = pathname.replace(/^\/admin\/?/, '').split('/')[0] as AdminTab;
  if (ALL_NAV_ITEMS.some((n) => n.id === seg)) return seg;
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

function statusPillClass(status: string): string {
  const s = status.toUpperCase();
  if (['PAID', 'DELIVERED', 'TP', 'TN', 'UNBLOCKED', 'ALREADY_UNBLOCKED'].includes(s)) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (['IN_PRODUCTION', 'PENDING_PAYMENT', 'PENDING', 'WAITING', 'RUNNING', 'TEMPORARY'].includes(s)) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (['BLOCKED', 'ALREADY_BLOCKED', 'FAILED', 'REJECTED', 'EXPIRED', 'FN', 'FP'].includes(s)) {
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }
  return 'bg-[#F6F5F1] text-[#141413] border-[#141413]/15';
}

const INPUT_CLS =
  'bg-[#F6F5F1]/70 border border-[#141413]/15 rounded-[10px] px-3 py-2 text-xs text-[#141413] placeholder:text-[#8A877F] focus:bg-white focus:border-[#141413] focus:outline-none transition-colors';
const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#141413] hover:bg-[#2A2A27] text-[#F6F5F1] px-4 py-2 text-xs font-medium transition-colors active:scale-[0.99] disabled:opacity-50';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-white hover:bg-[#ECEAE3] text-[#141413] border border-[#141413]/15 px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50';
const CARD_CLS =
  'bg-white border border-[#141413]/10 rounded-[16px] shadow-[0_1px_2px_rgba(20,20,19,0.03)]';

export function AdminPortal() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>(() => tabFromPath(window.location.pathname));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    setMobileNavOpen(false);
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
      <div className="min-h-screen bg-[#F6F5F1] text-[#5F5D57] flex flex-col items-center justify-center gap-3">
        <img
          src="/media/serupai-icon.png"
          alt="serupai"
          className="w-10 h-10 rounded-[10px] border border-[#141413]/15 object-cover shadow-sm"
        />
        <span className="font-mono-tabular text-xs tracking-wider uppercase text-[#8A877F]">
          Memuat Konsol Studio serupai...
        </span>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] text-[#141413] flex items-center justify-center p-5">
        <div className="w-full max-w-[420px] bg-white border border-[#141413]/10 rounded-[20px] p-8 shadow-[0_18px_50px_-24px_rgba(20,20,19,0.22)]">
          <div className="flex items-center justify-between border-b border-[#141413]/10 pb-5">
            <div className="flex items-center gap-3">
              <img
                src="/media/serupai-icon.png"
                alt="serupai"
                className="w-10 h-10 rounded-[10px] border border-[#141413]/15 object-cover shadow-sm"
              />
              <div>
                <div translate="no" className="font-editorial text-[28px] leading-none tracking-[-0.02em] text-[#141413]">
                  serupai
                </div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-[#8C6F3D] mt-1">
                  Studio Console · AWS SIEM
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-mono-tabular bg-[#F6F5F1] border border-[#141413]/10 text-[#5F5D57]">
              v1.0
            </span>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-[#5F5D57] mb-1.5">
                Email Administrator
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@serupai.my.id"
                className={`w-full ${INPUT_CLS} py-2.5 text-sm`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#5F5D57] mb-1.5">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className={`w-full ${INPUT_CLS} py-2.5 text-sm`}
              />
            </div>

            {turnstileSiteKey && (
              <div className="pt-1">
                <TurnstileWidget
                  siteKey={turnstileSiteKey}
                  action="admin_login"
                  theme="light"
                  resetKey={tsReset}
                  onToken={setTurnstileToken}
                />
              </div>
            )}

            {loginError && (
              <div className="p-3 rounded-[10px] text-xs bg-rose-50 border border-rose-200 text-rose-800">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className={`w-full ${BTN_PRIMARY} py-2.5 text-xs tracking-wide`}
            >
              {loggingIn ? 'Memverifikasi...' : 'Masuk ke Konsol Admin'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#141413]/10 flex items-center justify-between text-[11px] text-[#8A877F]">
            <a href="/" className="hover:text-[#141413] transition-colors">
              &larr; Kembali ke serupai publik
            </a>
            <span className="font-mono-tabular">Wazuh · n8n</span>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <>
      <div>
        <div className="px-5 py-5 border-b border-[#141413]/10">
          <button
            type="button"
            onClick={() => navigateTab('dashboard')}
            className="flex items-center gap-3 text-left group w-full"
          >
            <img
              src="/media/serupai-icon.png"
              alt="serupai"
              className="w-9 h-9 rounded-[10px] border border-[#141413]/15 object-cover shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <div translate="no" className="font-editorial text-[26px] leading-none tracking-[-0.02em] text-[#141413]">
                serupai
              </div>
              <div className="text-[10px] font-mono-tabular uppercase tracking-[0.12em] text-[#8C6F3D] mt-1">
                Studio Admin · SIEM
              </div>
            </div>
          </button>
        </div>

        <nav className="p-3.5 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="px-3 mb-1.5 text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F]">
                {group.heading}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium transition-all text-left ${
                        isActive
                          ? 'bg-[#141413] text-[#F6F5F1] shadow-xs'
                          : 'text-[#5F5D57] hover:text-[#141413] hover:bg-[#ECEAE3]/80'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#E8C784]' : 'text-[#8A877F]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-[#141413]/10 space-y-2">
        <div className="px-2 py-1.5 rounded-[10px] bg-[#F6F5F1] border border-[#141413]/8">
          <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8A877F]">
            Administrator
          </div>
          <div className="text-[11px] font-mono-tabular text-[#141413] truncate mt-0.5">
            {admin.email}
          </div>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium text-[#141413] bg-[#F6F5F1] hover:bg-[#ECEAE3] border border-[#141413]/10 transition-colors"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5 text-[#8C6F3D]" />
            <span>Lihat Website Publik</span>
          </span>
          <span className="text-[11px] text-[#8A877F]">&rarr;</span>
        </a>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#141413] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-[#F6F5F1]/95 backdrop-blur-md border-b border-[#141413]/10">
        <div className="flex items-center gap-2.5">
          <img
            src="/media/serupai-icon.png"
            alt="serupai"
            className="w-7 h-7 rounded-[8px] border border-[#141413]/15 object-cover"
          />
          <span translate="no" className="font-editorial text-[22px] leading-none">
            serupai
          </span>
          <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8C6F3D]">
            Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="p-2 rounded-[10px] border border-[#141413]/15 bg-white text-[#141413]"
          aria-label="Menu admin"
        >
          {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden border-b border-[#141413]/10 bg-white">
          {sidebarContent}
        </div>
      )}

      {/* Desktop Editorial Sidebar */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-[#141413]/10 flex-col justify-between shrink-0 sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 overflow-y-auto">
        <div className="max-w-[1220px] mx-auto">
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
        </div>
      </main>
    </div>
  );
}

function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#141413]/10">
      <div>
        {eyebrow && (
          <div className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] text-[#8C6F3D] mb-1">
            {eyebrow}
          </div>
        )}
        <h1 className="font-editorial text-[34px] leading-[1.08] tracking-[-0.02em] text-[#141413]">
          {title}
        </h1>
        {subtitle && <p className="text-xs text-[#5F5D57] mt-1.5 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'emerald' | 'amber' | 'rose' | 'brass';
}) {
  const toneColor =
    tone === 'emerald'
      ? 'text-emerald-800'
      : tone === 'amber'
        ? 'text-amber-800'
        : tone === 'rose'
          ? 'text-rose-700'
          : tone === 'brass'
            ? 'text-[#8C6F3D]'
            : 'text-[#141413]';
  return (
    <div className={`${CARD_CLS} p-5`}>
      <div className="text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F]">
        {label}
      </div>
      <div className={`font-editorial text-[34px] leading-none mt-2.5 tabular-nums ${toneColor}`}>
        {value}
      </div>
      {sub && <div className="text-[11px] text-[#5F5D57] mt-2 font-mono-tabular">{sub}</div>}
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
      <PageHeader
        eyebrow="Ringkasan Studio"
        title="Dashboard Operasional & Keamanan"
        subtitle="Pantau antrean produksi video AI serupai bersama telemetri deteksi Wazuh dan automasi n8n dalam satu konsol."
        actions={
          <button type="button" onClick={load} className={BTN_SECONDARY}>
            <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Pesanan"
          value={String(s?.totalOrders ?? 0)}
          sub={`Lunas: ${s?.paidOrders ?? 0} · Menunggu: ${s?.pendingOrders ?? 0}`}
        />
        <StatCard
          label="Pendapatan Lunas"
          value={fmtIdr(s?.totalRevenueIdr ?? 0)}
          sub={`Gateway: ${s?.paymentMode ?? '-'}`}
          tone="brass"
        />
        <StatCard
          label="Security Events"
          value={String(s?.securityEventsCount ?? 0)}
          sub="Tercatat ke JSON Wazuh"
          tone="amber"
        />
        <StatCard
          label="IP & Device Terblokir"
          value={`${s?.blockedIpsCount ?? 0} IP`}
          sub={`Ban perangkat/akun aktif: ${s?.activePenaltiesCount ?? 0}`}
          tone="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className={`${CARD_CLS} p-6`}>
          <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
            Pesanan Terbaru
          </h2>
          <div className="divide-y divide-[#141413]/8 text-xs">
            {(data?.recentOrders ?? []).map((o) => (
              <div key={o.orderCode} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 gap-3">
                <div className="min-w-0">
                  <div className="font-mono-tabular font-medium text-[#141413]">{o.orderCode}</div>
                  <div className="text-[#5F5D57] truncate mt-0.5">
                    {o.customerName} · {o.serviceSummary}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-tabular font-medium text-[#141413]">{fmtIdr(o.totalIdr)}</div>
                  <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-mono-tabular border rounded-md ${statusPillClass(o.status)}`}>
                    {o.status}
                  </span>
                </div>
              </div>
            ))}
            {(data?.recentOrders ?? []).length === 0 && (
              <div className="py-6 text-center text-[#8A877F]">Belum ada pesanan masuk.</div>
            )}
          </div>
        </section>

        <section className={`${CARD_CLS} p-6`}>
          <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
            Kejadian Keamanan Terbaru
          </h2>
          <div className="divide-y divide-[#141413]/8 text-xs">
            {(data?.recentSecurityEvents ?? []).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 gap-3">
                <div className="min-w-0">
                  <div className="font-mono-tabular font-medium text-[#141413] truncate">{ev.eventType}</div>
                  <div className="text-[#5F5D57] font-mono-tabular text-[11px] truncate mt-0.5">
                    {ev.ipAddress} &rarr; {ev.endpoint} ({ev.statusCode})
                  </div>
                </div>
                <div className="text-right font-mono-tabular text-[10px] text-[#8A877F] shrink-0">
                  {ev.wazuhRules.length > 0 && (
                    <span className="inline-block px-2 py-0.5 rounded-md bg-[#F6F5F1] text-[#141413] border border-[#141413]/15 mb-1">
                      Rule {ev.wazuhRules.join(',')}
                    </span>
                  )}
                  <div>{fmtDate(ev.createdAt)}</div>
                </div>
              </div>
            ))}
            {(data?.recentSecurityEvents ?? []).length === 0 && (
              <div className="py-6 text-center text-[#8A877F]">Belum ada kejadian keamanan.</div>
            )}
          </div>
        </section>
      </div>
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
      <PageHeader
        eyebrow="Katalog & Promo"
        title="Layanan Video & Voucher"
        subtitle="Harga katalog dihitung otoritatif di sisi server dan aturan voucher divalidasi untuk mencegah manipulasi diskon (S07)."
      />

      <section className={`${CARD_CLS} p-6`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
          Katalog Paket Video AI
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] font-mono-tabular uppercase text-[#8A877F] border-b border-[#141413]/10">
              <tr>
                <th className="py-2.5 pr-4">Layanan</th>
                <th className="py-2.5 px-3">15 Detik</th>
                <th className="py-2.5 px-3">30 Detik</th>
                <th className="py-2.5 px-3">45 Detik</th>
                <th className="py-2.5 pl-3">60 Detik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141413]/8 font-mono-tabular">
              {(data?.services ?? []).map((svc) => (
                <tr key={svc.id} className="hover:bg-[#F6F5F1]/60">
                  <td className="py-3 pr-4 font-sans font-medium text-[#141413]">{svc.name}</td>
                  <td className="py-3 px-3">{fmtIdr(svc.pricesIdr['15'] ?? 0)}</td>
                  <td className="py-3 px-3">{fmtIdr(svc.pricesIdr['30'] ?? 0)}</td>
                  <td className="py-3 px-3">{fmtIdr(svc.pricesIdr['45'] ?? 0)}</td>
                  <td className="py-3 pl-3">{fmtIdr(svc.pricesIdr['60'] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${CARD_CLS} p-6 space-y-5`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F]">
          Voucher Promo (Aktif &amp; Skenario S07)
        </h2>

        <form onSubmit={handleAddVoucher} className="flex flex-wrap gap-2.5 items-center">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="KODE VOUCHER"
            required
            className={`${INPUT_CLS} font-mono-tabular uppercase w-44`}
          />
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              max={90}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value))}
              className={`${INPUT_CLS} font-mono-tabular w-20`}
            />
            <span className="text-xs text-[#5F5D57]">%</span>
          </div>
          <label className="text-xs flex items-center gap-2 text-[#5F5D57] px-2">
            <input
              type="checkbox"
              checked={singleUse}
              onChange={(e) => setSingleUse(e.target.checked)}
              className="accent-[#141413]"
            />
            1× per akun
          </label>
          <button type="submit" className={BTN_PRIMARY}>
            <Plus className="w-3.5 h-3.5" /> Buat Voucher
          </button>
        </form>

        {msg && (
          <div className="p-3 rounded-[10px] text-xs bg-emerald-50 border border-emerald-200 text-emerald-800">
            {msg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left font-mono-tabular">
            <thead className="text-[11px] uppercase text-[#8A877F] border-b border-[#141413]/10">
              <tr>
                <th className="py-2.5 pr-3">Kode</th>
                <th className="py-2.5 px-3">Diskon</th>
                <th className="py-2.5 px-3">Aturan</th>
                <th className="py-2.5 px-3">Terpakai</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141413]/8">
              {(data?.vouchers ?? []).map((v) => (
                <tr key={v.id} className="hover:bg-[#F6F5F1]/60">
                  <td className="py-3 pr-3 text-[#141413] font-semibold">{v.code}</td>
                  <td className="py-3 px-3 text-[#8C6F3D] font-medium">{v.discountPercent}%</td>
                  <td className="py-3 px-3 text-[#5F5D57]">{v.singleUsePerUser ? '1× per akun' : 'Multi-use'}</td>
                  <td className="py-3 px-3">{v.usedCount}/{v.maxUses ?? '∞'}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] border ${
                        v.active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-[#F6F5F1] text-[#8A877F] border-[#141413]/10'
                      }`}
                    >
                      {v.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggle(v.id, v.active)}
                      className={BTN_SECONDARY}
                    >
                      {v.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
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
          ? `Pembayaran Midtrans ${orderCode} terkonfirmasi LUNAS.`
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
    <div className="space-y-6">
      <PageHeader
        eyebrow={mode === 'payments' ? 'Pembayaran Midtrans' : 'Antrean Produksi'}
        title={mode === 'payments' ? 'Verifikasi Pembayaran' : 'Semua Pesanan Video AI'}
        subtitle={
          mode === 'payments'
            ? 'Verifikasi transaksi Midtrans server-to-server atau konfirmasi manual untuk pesanan yang menunggu pembayaran.'
            : 'Kelola antrean produksi video 24 jam, ubah status pengerjaan, dan kirim tautan hasil video ke pelanggan.'
        }
        actions={
          <button type="button" onClick={load} className={BTN_SECONDARY}>
            <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
          </button>
        }
      />

      {notice && (
        <div className="p-3.5 rounded-[12px] text-xs bg-emerald-50 border border-emerald-200 text-emerald-800">
          {notice}
        </div>
      )}

      <div className="space-y-3.5">
        {filtered.map((o) => (
          <div key={o.orderCode} className={`${CARD_CLS} p-5 space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-sm text-[#141413]">
                    {o.orderCode}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono-tabular border rounded-md ${statusPillClass(o.status)}`}
                  >
                    {o.status}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#8A877F]">
                    {o.paymentProvider}
                  </span>
                </div>
                <div className="text-xs text-[#141413]">
                  <span className="font-medium">{o.customerName}</span>{' '}
                  <span className="text-[#5F5D57]">
                    ({o.customerEmail} · {o.customerWhatsapp})
                  </span>
                </div>
                <div className="text-xs text-[#5F5D57]">{o.serviceSummary}</div>
                <div className="text-[11px] text-[#8A877F] pt-0.5">Brief: {o.brief}</div>
              </div>
              <div className="text-right font-mono-tabular shrink-0">
                <div className="font-editorial text-[26px] leading-none text-[#141413]">
                  {fmtIdr(o.totalIdr)}
                </div>
                <div className="text-[10px] text-[#8A877F] mt-1">{fmtDate(o.createdAt)}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#141413]/8">
              {o.status === 'PENDING_PAYMENT' && (
                <>
                  <button
                    type="button"
                    onClick={() => verifyMidtrans(o.orderCode)}
                    className={BTN_SECONDARY}
                  >
                    Cek Status Midtrans API
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(o.orderCode, 'PAID')}
                    className={BTN_PRIMARY}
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
                    className={`flex-1 min-w-[220px] ${INPUT_CLS}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus(o.orderCode, 'IN_PRODUCTION', deliveryDrafts[o.orderCode])
                    }
                    className="px-3 py-2 rounded-[10px] text-xs font-medium bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 transition-colors"
                  >
                    Proses Produksi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus(o.orderCode, 'DELIVERED', deliveryDrafts[o.orderCode])
                    }
                    className={BTN_PRIMARY}
                  >
                    Kirim Hasil (Delivered)
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className={`${CARD_CLS} p-8 text-center text-xs text-[#8A877F]`}>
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Deteksi Aplikasi"
        title="Security Events (Wazuh)"
        subtitle="Log kejadian keamanan aplikasi dalam format NDJSON yang dipetakan ke 36 aturan Wazuh kustom (110100–111103)."
        actions={
          <>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`${INPUT_CLS} bg-white font-mono-tabular`}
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
            <button type="button" onClick={load} className={BTN_SECONDARY}>
              <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
            </button>
          </>
        }
      />

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left font-mono-tabular">
            <thead className="text-[11px] uppercase text-[#5F5D57] bg-[#F6F5F1] border-b border-[#141413]/10">
              <tr>
                <th className="p-3.5">Waktu</th>
                <th className="p-3.5">Event Type</th>
                <th className="p-3.5">Rule Wazuh</th>
                <th className="p-3.5">IP Sumber</th>
                <th className="p-3.5">Endpoint</th>
                <th className="p-3.5">HTTP</th>
                <th className="p-3.5">Payload / Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141413]/8">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-[#F6F5F1]/60">
                  <td className="p-3.5 whitespace-nowrap text-[#5F5D57]">{fmtDate(ev.createdAt)}</td>
                  <td className="p-3.5 text-[#141413] font-medium">{ev.eventType}</td>
                  <td className="p-3.5">
                    {ev.wazuhRules.length > 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                        {ev.wazuhRules.join(', ')}
                      </span>
                    ) : (
                      <span className="text-[#8A877F]">—</span>
                    )}
                  </td>
                  <td className="p-3.5 text-[#141413]">{ev.ipAddress}</td>
                  <td className="p-3.5 text-[#5F5D57]">
                    {ev.method} {ev.endpoint}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] ${
                        ev.statusCode >= 400
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-[#F6F5F1] text-[#141413] border-[#141413]/10'
                      }`}
                    >
                      {ev.statusCode}
                    </span>
                  </td>
                  <td className="p-3.5 max-w-xs truncate text-[#5F5D57]" title={ev.payloadSnippet}>
                    {ev.payloadSnippet || ev.requestId}
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#8A877F] font-sans">
                    Belum ada kejadian keamanan tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
      <PageHeader
        eyebrow="Respons Otomatis & Manual"
        title="IP Containment & Response"
        subtitle="Kontrol block dan unblock alamat IP melalui n8n (VPC internal) dan Wazuh Active Response pada Nginx."
        actions={
          <button type="button" onClick={load} className={BTN_SECONDARY}>
            <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="IP Terblokir" value={String(data?.summary.activeBlocks ?? 0)} tone="rose" />
        <StatCard label="Menunggu Konfirmasi" value={String(data?.summary.pendingCount ?? 0)} tone="amber" />
        <StatCard label="Kegagalan Terbaru" value={String(data?.summary.failureCount ?? 0)} />
      </div>

      <section className={`${CARD_CLS} p-6`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F]">
          Blokir IP Manual
        </h2>
        <p className="text-xs text-[#5F5D57] mt-1 mb-4">
          Hanya IPv4 publik. Alamat IP privat, loopback, dokumentasi, dan jaringan internal ditolak otomatis.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendAction('block', ipInput, reasonInput);
          }}
          className="flex flex-wrap gap-2.5"
        >
          <input
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder="Contoh: 8.8.8.8"
            required
            className={`w-48 ${INPUT_CLS} font-mono-tabular`}
          />
          <input
            value={reasonInput}
            onChange={(e) => setReasonInput(e.target.value)}
            className={`flex-1 min-w-[220px] ${INPUT_CLS}`}
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-rose-700 hover:bg-rose-800 text-white px-4 py-2 text-xs font-medium transition-colors disabled:opacity-50"
          >
            <Ban className="w-3.5 h-3.5" /> Blokir IP
          </button>
        </form>
        {msg && (
          <div className="mt-3 p-3 rounded-[10px] text-xs font-mono-tabular bg-[#F6F5F1] border border-[#141413]/15 text-[#141413]">
            {msg}
          </div>
        )}
      </section>

      <section className={`${CARD_CLS} p-6 overflow-x-auto`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F]">
            IP Sedang Terblokir
          </h2>
          <span className="text-[10px] font-mono-tabular text-[#8A877F]">
            Sumber: SQLite response history
          </span>
        </div>
        <table className="w-full text-xs text-left font-mono-tabular">
          <thead className="text-[11px] uppercase text-[#5F5D57] border-b border-[#141413]/10">
            <tr>
              <th className="py-2.5 pr-3">IP Address</th>
              <th className="py-2.5 px-3">Mode</th>
              <th className="py-2.5 px-3">Masa Berlaku</th>
              <th className="py-2.5 px-3">Alasan</th>
              <th className="py-2.5 px-3">Aktor</th>
              <th className="py-2.5 pl-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141413]/8">
            {(data?.activeBlocks ?? []).map((b) => (
              <tr key={b.id} className="hover:bg-[#F6F5F1]/60">
                <td className="py-3 pr-3 text-rose-700 font-semibold">{b.ipAddress}</td>
                <td className="py-3 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] border uppercase ${
                      b.blockMode === 'temporary'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {b.blockMode === 'temporary' ? 'Sementara' : 'Permanen'}
                  </span>
                </td>
                <td className="py-3 px-3 text-[#141413]">
                  <div className="font-medium">{fmtCountdown(b.expiresAt, nowMs)}</div>
                  {b.expiresAt && (
                    <div className="text-[10px] text-[#8A877F]">Hingga {fmtDate(b.expiresAt)}</div>
                  )}
                </td>
                <td className="py-3 px-3 text-[#5F5D57] font-sans">{b.reason}</td>
                <td className="py-3 px-3 text-[#5F5D57]">{b.actor}</td>
                <td className="py-3 pl-3 text-right">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => sendAction('unblock', b.ipAddress, 'Dibuka manual oleh administrator')}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    <Unlock className="w-3 h-3" /> Unblock
                  </button>
                </td>
              </tr>
            ))}
            {(data?.activeBlocks ?? []).length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-[#8A877F] font-sans">
                  Tidak ada IP yang sedang terblokir.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className={`${CARD_CLS} p-6 overflow-x-auto`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
          Riwayat Respons
        </h2>
        <table className="w-full text-xs text-left font-mono-tabular">
          <thead className="text-[11px] uppercase text-[#5F5D57] border-b border-[#141413]/10">
            <tr>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 px-3">IP</th>
              <th className="py-2.5 px-3">Mode</th>
              <th className="py-2.5 px-3">Aktor</th>
              <th className="py-2.5 px-3">Alasan</th>
              <th className="py-2.5 pl-3">Waktu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141413]/8">
            {(data?.history ?? []).map((h) => (
              <tr key={h.id} className="hover:bg-[#F6F5F1]/60">
                <td className="py-2.5 pr-3">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] border uppercase ${
                      h.action === 'block'
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {h.action} · {h.status}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-[#141413] font-medium">{h.ipAddress}</td>
                <td className="py-2.5 px-3 text-[#5F5D57]">{h.blockMode ?? '—'}</td>
                <td className="py-2.5 px-3 text-[#5F5D57]">{h.actor}</td>
                <td className="py-2.5 px-3 text-[#5F5D57] font-sans max-w-sm truncate">{h.reason}</td>
                <td className="py-2.5 pl-3 text-[#8A877F] whitespace-nowrap">{fmtDate(h.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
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
      <PageHeader
        eyebrow="Identitas Perangkat"
        title="Device & Akun Ban"
        subtitle="Lapisan pertahanan aplikasi berbasis cookie sv_did bertanda tangan HMAC terhadap penghindaran blokir IP lewat VPN (rule 111100–111103)."
        actions={
          <button type="button" onClick={load} className={BTN_SECONDARY}>
            <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
          </button>
        }
      />

      <section className={`${CARD_CLS} p-6 overflow-x-auto`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
          Sedang Dibatasi ({data?.active.length ?? 0})
        </h2>
        <table className="w-full text-xs text-left font-mono-tabular">
          <thead className="text-[11px] uppercase text-[#5F5D57] border-b border-[#141413]/10">
            <tr>
              <th className="py-2.5 pr-3">Tipe</th>
              <th className="py-2.5 px-3">Referensi</th>
              <th className="py-2.5 px-3">Alasan</th>
              <th className="py-2.5 px-3">IP Awal</th>
              <th className="py-2.5 px-3">IP Terakhir Ditolak</th>
              <th className="py-2.5 px-3">Ditolak</th>
              <th className="py-2.5 px-3">Sisa Waktu</th>
              <th className="py-2.5 pl-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141413]/8">
            {(data?.active ?? []).map((p) => (
              <tr key={p.id} className="hover:bg-[#F6F5F1]/60">
                <td className="py-3 pr-3">
                  <span className="px-2 py-0.5 rounded-md text-[10px] uppercase bg-[#F6F5F1] border border-[#141413]/15 text-[#141413]">
                    {p.targetType}
                  </span>
                </td>
                <td className="py-3 px-3 text-[#141413] font-semibold">{p.targetRef}</td>
                <td className="py-3 px-3 text-[#5F5D57]">{p.reason}</td>
                <td className="py-3 px-3 text-[#141413]">{p.initialIp}</td>
                <td className="py-3 px-3 text-rose-700">{p.lastRejectedIp ?? '—'}</td>
                <td className="py-3 px-3">{p.rejectedCount}</td>
                <td className="py-3 px-3 text-amber-800 font-medium">{fmtCountdown(p.expiresAt, nowMs)}</td>
                <td className="py-3 pl-3 text-right">
                  <button type="button" onClick={() => revoke(p.id)} className={BTN_SECONDARY}>
                    Buka Ban
                  </button>
                </td>
              </tr>
            ))}
            {(data?.active ?? []).length === 0 && (
              <tr>
                <td colSpan={8} className="py-6 text-center text-[#8A877F] font-sans">
                  Tidak ada perangkat atau akun yang sedang dibatasi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

// ============================================================================
// 8. LAPORAN EFEKTIVITAS (METRICS + EXPORT CSV)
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
      <PageHeader
        eyebrow="Evaluasi Pengujian"
        title="Laporan Efektivitas"
        subtitle="Pencocokan otomatis alert Wazuh, notifikasi Telegram, dan blokir IP Nginx untuk skenario S01–S10 serta trafik normal (SN)."
        actions={
          <>
            <select
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className={`${INPUT_CLS} bg-white font-mono-tabular`}
            >
              {(data?.versions ?? ['V1']).map((v) => (
                <option key={v} value={v}>Versi {v}</option>
              ))}
            </select>
            <a
              href={`/api/admin/effectiveness?version=${encodeURIComponent(version)}&format=csv`}
              className={BTN_SECONDARY}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
            <button type="button" onClick={load} className={BTN_SECONDARY}>
              <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Detection Rate" value={pct(t?.detectionRate.pct)} sub={`TP ${t?.detectionRate.num ?? 0}/${t?.detectionRate.den ?? 0}`} tone="emerald" />
        <StatCard label="Precision" value={pct(t?.precision.pct)} sub={`${t?.precision.num ?? 0}/${t?.precision.den ?? 0}`} />
        <StatCard label="False Positive Rate" value={pct(t?.falsePositiveRate.pct)} sub={`${t?.falsePositiveRate.num ?? 0}/${t?.falsePositiveRate.den ?? 0}`} />
        <StatCard label="Notification Success" value={pct(t?.notification.pct)} sub={`${t?.notification.num ?? 0}/${t?.notification.den ?? 0}`} tone="brass" />
        <StatCard label="Blocking Success" value={pct(t?.blocking.pct)} sub={`${t?.blocking.num ?? 0}/${t?.blocking.den ?? 0}`} />
        <StatCard label="Kesesuaian Dasbor" value={pct(t?.dashboard.pct)} sub={`${t?.dashboard.num ?? 0}/${t?.dashboard.den ?? 0}`} />
        <StatCard label="MTTD (Rata-rata)" value={sec(t?.mttd.mean)} sub={`n=${t?.mttd.n ?? 0}, median ${sec(t?.mttd.median)}`} />
        <StatCard label="MTTR (Rata-rata)" value={sec(t?.mttr.mean)} sub={`n=${t?.mttr.n ?? 0}, median ${sec(t?.mttr.median)}`} />
      </div>

      <section className={`${CARD_CLS} p-6`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-3.5">
          Mulai Percobaan Baru
        </h2>
        <form onSubmit={startRun} className="flex flex-wrap gap-2.5">
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            className={`${INPUT_CLS} font-mono-tabular`}
          >
            {(data?.scenarios ?? []).map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.id} {sc.name}
              </option>
            ))}
          </select>
          <input
            value={testerIp}
            onChange={(e) => setTesterIp(e.target.value)}
            placeholder="IP Penguji (contoh: 114.10.x.x)"
            className={`w-52 ${INPUT_CLS} font-mono-tabular`}
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Varian / ulangan ke-"
            className={`flex-1 min-w-[180px] ${INPUT_CLS}`}
          />
          <input
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            className={`w-16 ${INPUT_CLS} font-mono-tabular text-center`}
          />
          <button type="submit" className={BTN_PRIMARY}>
            <Play className="w-3.5 h-3.5" /> Mulai
          </button>
        </form>
      </section>

      <section className={`${CARD_CLS} p-6 overflow-x-auto`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
          Rekap per Skenario
        </h2>
        <table className="w-full text-xs text-left font-mono-tabular">
          <thead className="text-[11px] uppercase text-[#5F5D57] border-b border-[#141413]/10">
            <tr>
              <th className="py-2.5 pr-3">Skenario</th>
              <th className="py-2.5 px-2">TP</th>
              <th className="py-2.5 px-2">FN</th>
              <th className="py-2.5 px-2">FP</th>
              <th className="py-2.5 px-2">TN</th>
              <th className="py-2.5 px-2">Detection</th>
              <th className="py-2.5 px-2">Precision</th>
              <th className="py-2.5 px-2">FPR</th>
              <th className="py-2.5 px-2">Telegram</th>
              <th className="py-2.5 px-2">Blokir</th>
              <th className="py-2.5 px-2">MTTD</th>
              <th className="py-2.5 pl-2">MTTR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141413]/8">
            {(data?.byScenario ?? []).map((row) => (
              <tr key={row.scenario} className="hover:bg-[#F6F5F1]/60">
                <td className="py-2.5 pr-3 font-semibold text-[#141413]">{row.scenario}</td>
                <td className="py-2.5 px-2">{row.tp}</td>
                <td className="py-2.5 px-2">{row.fn}</td>
                <td className="py-2.5 px-2">{row.fp}</td>
                <td className="py-2.5 px-2">{row.tn}</td>
                <td className="py-2.5 px-2">{pct(row.detectionRate.pct)}</td>
                <td className="py-2.5 px-2">{pct(row.precision.pct)}</td>
                <td className="py-2.5 px-2">{pct(row.falsePositiveRate.pct)}</td>
                <td className="py-2.5 px-2">{row.notification.den > 0 ? `${row.notification.num}/${row.notification.den}` : '—'}</td>
                <td className="py-2.5 px-2">{row.blocking.den > 0 ? `${row.blocking.num}/${row.blocking.den}` : '—'}</td>
                <td className="py-2.5 px-2">{sec(row.mttd.mean)}</td>
                <td className="py-2.5 pl-2">{sec(row.mttr.mean)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${CARD_CLS} p-6 overflow-x-auto`}>
        <h2 className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#8A877F] mb-4">
          Riwayat Percobaan
        </h2>
        <table className="w-full text-xs text-left font-mono-tabular">
          <thead className="text-[11px] uppercase text-[#5F5D57] border-b border-[#141413]/10">
            <tr>
              <th className="py-2.5 pr-3">Mulai</th>
              <th className="py-2.5 px-3">Skenario</th>
              <th className="py-2.5 px-3">IP Penguji</th>
              <th className="py-2.5 px-3">Hasil</th>
              <th className="py-2.5 px-3">Rule</th>
              <th className="py-2.5 px-3">MTTD / MTTR</th>
              <th className="py-2.5 px-3">Dasbor</th>
              <th className="py-2.5 pl-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141413]/8">
            {(data?.runs ?? []).map((r) => (
              <tr key={r.id} className="hover:bg-[#F6F5F1]/60">
                <td className="py-2.5 pr-3 text-[#5F5D57] whitespace-nowrap">{fmtDate(r.startedAt)}</td>
                <td className="py-2.5 px-3 font-medium text-[#141413]">
                  {r.scenario} <span className="text-[#8A877F] font-sans font-normal">{r.note}</span>
                </td>
                <td className="py-2.5 px-3 text-[#5F5D57]">{r.testerIp ?? '—'}</td>
                <td className="py-2.5 px-3">
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] uppercase ${statusPillClass(r.classification)}`}>
                    {r.classification}
                  </span>
                </td>
                <td className="py-2.5 px-3">{r.ruleId ?? '—'}</td>
                <td className="py-2.5 px-3">{sec(r.detectionSeconds)} / {sec(r.responseSeconds)}</td>
                <td className="py-2.5 px-3 space-x-1">
                  <button
                    type="button"
                    onClick={() => markDashboard(r.id, true)}
                    className={`px-2 py-0.5 rounded-md border text-[10px] ${
                      r.dashboardMatch === true
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'border-[#141413]/15 text-[#5F5D57]'
                    }`}
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => markDashboard(r.id, false)}
                    className={`px-2 py-0.5 rounded-md border text-[10px] ${
                      r.dashboardMatch === false
                        ? 'bg-rose-50 text-rose-800 border-rose-300'
                        : 'border-[#141413]/15 text-[#5F5D57]'
                    }`}
                  >
                    Tidak
                  </button>
                </td>
                <td className="py-2.5 pl-3 text-right space-x-1.5 whitespace-nowrap">
                  {!r.endedAt && (
                    <button
                      type="button"
                      onClick={() => finishRun(r.id)}
                      className="px-2.5 py-1 rounded-[8px] bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Selesai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteRun(r.id)}
                    className="p-1.5 rounded-[8px] bg-white hover:bg-rose-50 border border-[#141413]/15 text-rose-700"
                    title="Hapus"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Jejak Administrasi"
        title="Audit Logs"
        subtitle="Seluruh tindakan administratif pada pesanan, voucher, blokir IP, dan keamanan akun dicatat secara permanen."
      />
      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left font-mono-tabular">
            <thead className="text-[11px] uppercase text-[#5F5D57] bg-[#F6F5F1] border-b border-[#141413]/10">
              <tr>
                <th className="p-3.5">Waktu</th>
                <th className="p-3.5">Aktor</th>
                <th className="p-3.5">Aksi</th>
                <th className="p-3.5">Target</th>
                <th className="p-3.5">Detail</th>
                <th className="p-3.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141413]/8">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#F6F5F1]/60">
                  <td className="p-3.5 text-[#5F5D57] whitespace-nowrap">{fmtDate(l.createdAt)}</td>
                  <td className="p-3.5 text-[#8C6F3D]">{l.actor}</td>
                  <td className="p-3.5 font-semibold text-[#141413]">{l.action}</td>
                  <td className="p-3.5 text-[#141413]">{l.target}</td>
                  <td className="p-3.5 text-[#5F5D57] font-sans">{l.detail}</td>
                  <td className="p-3.5 text-[#8A877F]">{l.ipAddress}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#8A877F] font-sans">
                    Belum ada audit log.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
    <div className="max-w-lg space-y-6">
      <PageHeader
        eyebrow="Kredensial"
        title="Keamanan Akun"
        subtitle="Perbarui kata sandi portal admin serupai secara berkala (minimal 10 karakter)."
      />
      <form onSubmit={handleSubmit} className={`${CARD_CLS} p-6 space-y-4`}>
        <div>
          <label className="block text-[11px] font-medium text-[#5F5D57] mb-1.5">
            Kata Sandi Saat Ini
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className={`w-full ${INPUT_CLS} py-2.5 text-sm`}
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#5F5D57] mb-1.5">
            Kata Sandi Baru (min. 10 karakter)
          </label>
          <input
            type="password"
            required
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={`w-full ${INPUT_CLS} py-2.5 text-sm`}
          />
        </div>
        {msg && (
          <div className="p-3 rounded-[10px] text-xs bg-emerald-50 border border-emerald-200 text-emerald-800">
            {msg}
          </div>
        )}
        {err && (
          <div className="p-3 rounded-[10px] text-xs bg-rose-50 border border-rose-200 text-rose-800">
            {err}
          </div>
        )}
        <button type="submit" className={BTN_PRIMARY}>
          Simpan Kata Sandi Baru
        </button>
      </form>
    </div>
  );
}
