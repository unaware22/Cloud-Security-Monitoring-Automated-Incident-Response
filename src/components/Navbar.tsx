import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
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

        {/* Quiet Center Navigation — starts hidden at Hero top and morphs in seamlessly as Hero CTA buttons rise into the navbar */}
        <nav
          id="navbar-morph-links"
          aria-label="Navigasi utama"
          style={{ opacity: 0, pointerEvents: 'none' }}
          className="hidden items-center gap-8 will-change-transform md:flex"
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

        {/* Quiet Editorial Utility Cluster: Typographic Account Links | Single Primary Control */}
        <div className="flex items-center gap-5">
          {user ? (
            <div className="hidden items-center gap-3 sm:flex">
              <button
                type="button"
                onClick={onOpenHistory}
                className="group inline-flex items-center gap-2 text-xs font-medium opacity-90 transition-opacity duration-200 hover:opacity-100"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-medium ${
                    isLightBar
                      ? 'border-[#141413]/20 bg-[#ECEAE3] text-[#141413]'
                      : 'border-[#F6F5F1]/30 bg-[#F6F5F1]/12 text-[#F6F5F1]'
                  }`}
                >
                  {initial}
                </span>
                <span className="max-w-[92px] truncate">{firstName}</span>
              </button>
              <span aria-hidden="true" className="text-xs opacity-30">
                /
              </span>
              <button
                type="button"
                onClick={onOpenHistory}
                className="group relative py-1 text-xs font-medium opacity-85 transition-opacity duration-200 hover:opacity-100"
              >
                <span>
                  Riwayat
                  {orderCount > 0 ? (
                    <span className="ml-1 font-mono-tabular text-[11px] opacity-70">
                      ({orderCount})
                    </span>
                  ) : null}
                </span>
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
                onClick={onLogout}
                className="text-xs opacity-65 transition-opacity duration-200 hover:opacity-100"
              >
                Keluar
              </button>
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

          {/* Single Intentional Editorial Action Button (Architectural 10px Radius, No Pill Soup) */}
          <button
            type="button"
            onClick={onOpenPack}
            aria-label={`Buka paket pesanan, ${packCount} video dipilih`}
            className={`inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 text-xs font-medium transition-colors duration-200 active:scale-[0.98] ${
              isLightBar
                ? 'bg-[#141413] text-[#F6F5F1] hover:bg-[#2A2A27]'
                : 'bg-[#F6F5F1] text-[#141413] hover:bg-white'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 opacity-80" strokeWidth={1.5} aria-hidden="true" />
            <span>Paket</span>
            <span
              className={`font-mono-tabular text-[11px] ${
                packCount > 0 ? 'opacity-100' : 'opacity-55'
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
            <div className="mt-2 flex flex-col gap-3 border-t border-[#141413]/10 pt-4 text-sm">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenHistory();
                    }}
                    className="inline-flex h-10 w-full items-center justify-between rounded-[10px] bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1]"
                  >
                    <span>Riwayat Pesanan</span>
                    <span className="font-mono-tabular opacity-80">({orderCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="text-left text-xs text-[#5F5D57]"
                  >
                    Keluar ({user.name})
                  </button>
                </>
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
