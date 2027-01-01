import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, ReceiptText, ShoppingBag, X } from 'lucide-react';
import { STUDIO_CONFIG } from '../config/studio';
import type { AuthUserDto } from '../lib/api';
import { useBodyScrollLock } from '../lib/scrollLock';

interface NavbarProps {
  packCount: number;
  orderCount: number;
  user: AuthUserDto | null;
  onOpenPack: () => void;
  onOpenHistory: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
}

const LINKS = [
  { href: '#karya', label: 'Gaya' },
  { href: '#portofolio', label: 'Portofolio' },
  { href: '#proses', label: 'Proses' },
  { href: '#harga', label: 'Harga' },
  { href: '#kelas', label: 'Kelas' },
  { href: '#ulasan', label: 'Ulasan' },
] as const;

export function Navbar({
  packCount,
  orderCount,
  user,
  onOpenPack,
  onOpenHistory,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useBodyScrollLock(mobileOpen);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      // Keep navbar seamlessly transparent over the dark hero during the Hero-to-Navbar morph,
      // then transition to light warm-paper glass right as the Hero frames out into #karya
      const heroThreshold = Math.max(160, window.innerHeight * 0.44);
      setScrolled(y > heroThreshold);
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(1, Math.max(0, y / max)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!user) setAccountMenuOpen(false);
  }, [user]);

  const isLightBar = scrolled || mobileOpen;
  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';
  const initial = firstName.charAt(0).toUpperCase() || 'A';

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        isLightBar
          ? 'border-b border-[#141413]/10 bg-[#F6F5F1]/92 text-[#141413] backdrop-blur-md'
          : 'bg-transparent text-[#F6F5F1]'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-6 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-[#141413] focus:px-4 focus:py-2 focus:text-xs focus:text-[#F6F5F1]"
      >
        Lewati ke konten
      </a>

      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
        {/* Brand Wordmark (pure editorial typography, no square icon beside title) */}
        <a
          href="#awal"
          translate="no"
          className="font-editorial text-[26px] leading-none tracking-[-0.02em] transition-opacity duration-200 hover:opacity-75"
        >
          {STUDIO_CONFIG.brandName}
        </a>

        {/* Quiet Center Navigation — starts hidden at Hero top and morphs in seamlessly as Hero CTA rises into the navbar */}
        <nav
          id="navbar-morph-links"
          aria-label="Navigasi utama"
          style={{ opacity: 0, pointerEvents: 'none' }}
          className="hidden items-center gap-7 will-change-transform md:flex lg:gap-8"
        >
          {LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-morph-item group relative py-1 text-sm font-normal opacity-80 transition-opacity duration-200 will-change-transform hover:opacity-100"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
              />
            </a>
          ))}
        </nav>

        {/* Quiet Editorial Utility Cluster: Account Dropdown | Paket Action Button */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          {user ? (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-2 rounded-[10px] border px-2.5 text-xs font-medium transition-colors duration-200 ${
                  isLightBar
                    ? 'border-[#141413]/14 bg-white/75 text-[#141413] hover:bg-white'
                    : 'border-[#F6F5F1]/22 bg-[#F6F5F1]/[0.06] text-[#F6F5F1] backdrop-blur-sm hover:bg-[#F6F5F1]/14'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-semibold ${
                    isLightBar
                      ? 'border-[#141413]/18 bg-[#ECEAE3] text-[#141413]'
                      : 'border-[#F6F5F1]/30 bg-[#F6F5F1]/14 text-[#F6F5F1]'
                  }`}
                >
                  {initial}
                </span>
                <span className="max-w-[84px] truncate sm:max-w-[110px]">{firstName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-70 transition-transform duration-200 ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Menu akun"
                  className="animate-modal-rise absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-[18px] border border-[#141413]/12 bg-[#F6F5F1] p-2.5 text-[#141413] shadow-[0_24px_60px_rgba(20,20,19,0.22)]"
                >
                  <div className="px-2 pb-2 pt-1">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8C6F3D]">
                      Akun Aktif
                    </div>
                    <div className="mt-0.5 truncate text-xs font-medium text-[#141413]">
                      {user.name}
                    </div>
                    <div className="truncate font-mono-tabular text-[10px] text-[#8A877F]">
                      {user.email}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 border-t border-[#141413]/10 pt-2.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenHistory();
                      }}
                      className="group flex w-full items-center justify-between gap-3 rounded-[12px] border border-[#141413]/12 bg-white px-3.5 py-3 text-left transition-all duration-200 hover:border-[#141413] hover:bg-[#141413] hover:text-[#F6F5F1]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#ECEAE3] text-[#141413] transition-colors group-hover:bg-[#F6F5F1]/14 group-hover:text-[#E8C784]">
                          <ReceiptText className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block text-xs font-semibold leading-tight">
                            Riwayat Pesanan
                          </span>
                          <span className="mt-0.5 block text-[10px] text-[#8A877F] transition-colors group-hover:text-[#F6F5F1]/70">
                            Status, Drive &amp; ulasan
                          </span>
                        </span>
                      </span>
                      <span className="rounded-md bg-[#F6F5F1] px-2 py-0.5 font-mono-tabular text-[11px] font-medium text-[#141413] transition-colors group-hover:bg-[#F6F5F1]/16 group-hover:text-[#F6F5F1]">
                        {orderCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onLogout();
                      }}
                      className="group flex w-full items-center gap-2.5 rounded-[12px] border border-[#141413]/12 bg-white px-3.5 py-3 text-left transition-all duration-200 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#ECEAE3] text-[#5F5D57] transition-colors group-hover:bg-rose-100 group-hover:text-rose-700">
                        <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-xs font-semibold leading-tight">Logout</span>
                        <span className="mt-0.5 block text-[10px] text-[#8A877F] transition-colors group-hover:text-rose-700/80">
                          Keluar dari sesi akun
                        </span>
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2.5 sm:flex">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="group relative py-1 text-xs font-normal opacity-80 transition-opacity duration-200 hover:opacity-100"
              >
                <span>Masuk</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                />
              </button>
              <span aria-hidden="true" className="text-xs opacity-30">
                /
              </span>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="group relative py-1 text-xs font-medium opacity-95 transition-opacity duration-200 hover:opacity-100"
              >
                <span>Daftar</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                />
              </button>
            </div>
          )}

          <span
            aria-hidden="true"
            className="hidden h-3.5 w-px bg-current opacity-20 sm:block"
          />

          {/* Paket Button: matches translucent glass style of "Lihat Karya" on Hero, transitions cleanly to obsidian when scrolled */}
          <button
            type="button"
            onClick={onOpenPack}
            aria-label={`Buka paket pesanan, ${packCount} video dipilih`}
            className={`inline-flex h-9 items-center gap-2 rounded-[10px] border px-3.5 text-xs font-medium transition-colors duration-200 active:scale-[0.98] ${
              isLightBar
                ? 'border-[#141413] bg-[#141413] text-[#F6F5F1] hover:bg-[#2A2A27]'
                : 'border-[#F6F5F1]/24 bg-[#F6F5F1]/[0.05] text-[#F6F5F1] backdrop-blur-sm hover:bg-[#F6F5F1]/12'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 opacity-85" strokeWidth={1.5} aria-hidden="true" />
            <span>Paket</span>
            <span
              className={`font-mono-tabular text-[11px] ${
                packCount > 0 ? 'opacity-100' : 'opacity-65'
              }`}
            >
              ({packCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Scroll-driven top progress hairline */}
      <div
        aria-hidden="true"
        style={{ transform: `scaleX(${scrollPct})` }}
        className={`h-[1.5px] w-full origin-left will-change-transform ${
          isLightBar ? 'bg-[#141413]' : 'bg-[#F6F5F1]/50'
        }`}
      />

      {mobileOpen && (
        <div
          data-modal-scroll
          data-lenis-prevent
          style={{ overscrollBehavior: 'contain' }}
          className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-[#141413]/10 bg-[#F6F5F1] px-6 py-5 text-[#141413] md:hidden"
        >
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-3">
            {LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1 text-base"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-2.5 border-t border-[#141413]/10 pt-4 text-sm">
              {user ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenHistory();
                    }}
                    className="flex flex-col items-start gap-1.5 rounded-[12px] border border-[#141413]/14 bg-white p-3.5 text-left"
                  >
                    <ReceiptText className="h-4 w-4 text-[#8C6F3D]" strokeWidth={1.6} aria-hidden="true" />
                    <span className="text-xs font-semibold text-[#141413]">
                      Riwayat Pesanan ({orderCount})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="flex flex-col items-start gap-1.5 rounded-[12px] border border-[#141413]/14 bg-white p-3.5 text-left text-rose-700"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                    <span className="text-xs font-semibold">Logout</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuth('login');
                    }}
                    className="font-medium text-[#141413]"
                  >
                    Masuk
                  </button>
                  <span aria-hidden="true" className="text-[#141413]/25">
                    /
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuth('register');
                    }}
                    className="text-[#5F5D57]"
                  >
                    Daftar akun
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
