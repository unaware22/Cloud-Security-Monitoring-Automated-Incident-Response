import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import { ArrowUp } from 'lucide-react';
import {
  MAX_ITEM_QUANTITY,
  MAX_LINE_ITEMS,
  getServiceById,
  getStyleById,
  type DurationSec,
  type ServiceId,
  type VideoAspectRatio,
} from '../shared/catalog';
import { STUDIO_CONFIG } from './config/studio';
import {
  fetchMyOrders,
  fetchSession,
  logoutAccount,
  type AuthSessionResponseDto,
  type AuthUserDto,
  type OrderReceiptDto,
} from './lib/api';
import { AuthModal } from './components/AuthModal';
import { DeliveryNotificationBanner } from './components/DeliveryNotificationBanner';
import { HeroShowcase } from './components/HeroShowcase';
import { JoinClassSection } from './components/JoinClassSection';
import { Navbar } from './components/Navbar';
import { OrderHistoryModal } from './components/OrderHistoryModal';
import {
  OrderBoxBuilder,
  type ModalSelectionPreset,
  type OpenOrderPassSignal,
  type PackSlotItem,
} from './components/OrderBoxBuilder';
import { PortfolioStudio } from './components/PortfolioStudio';
import {
  ReviewsAndTracker,
  type ForceOpenReviewSignal,
} from './components/ReviewsAndTracker';
import { WorkflowBlueprint } from './components/WorkflowBlueprint';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SECTION_MARKERS = [
  { id: 'awal', num: '01', label: 'Studio' },
  { id: 'karya', num: '02', label: 'Lima Gaya' },
  { id: 'portofolio', num: '03', label: 'Portofolio' },
  { id: 'proses', num: '04', label: 'Proses' },
  { id: 'harga', num: '05', label: 'Harga' },
  { id: 'kelas', num: '06', label: 'Kelas' },
  { id: 'ulasan', num: '07', label: 'Ulasan' },
] as const;

const RING_CIRCUMFERENCE = 2 * Math.PI * 13;

export function App() {
  const footerRef = useRef<HTMLElement | null>(null);
  const footerMarqueeRef = useRef<HTMLDivElement | null>(null);
  const footerMarqueeTweenRef = useRef<gsap.core.Tween | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Live scroll progress HUD state
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<(typeof SECTION_MARKERS)[number]>(
    SECTION_MARKERS[0],
  );

  // Authenticated account session (HttpOnly cookie + session-bound CSRF token)
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [userOrders, setUserOrders] = useState<OrderReceiptDto[]>([]);
  const [activeOrder, setActiveOrder] = useState<OrderReceiptDto | null>(null);
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('');

  // Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [authContextMsg, setAuthContextMsg] = useState<string | null>(null);

  // Order builder, order history & UI signals
  const [packItems, setPackItems] = useState<PackSlotItem[]>([]);
  const [modalPreset, setModalPreset] = useState<ModalSelectionPreset | null>(null);
  const [openPackSignal, setOpenPackSignal] = useState(0);
  const [openOrderPassSignal, setOpenOrderPassSignal] = useState<OpenOrderPassSignal | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deliveredBannerOrder, setDeliveredBannerOrder] = useState<OrderReceiptDto | null>(null);
  const [reviewsRefreshSignal, setReviewsRefreshSignal] = useState(0);
  const [reviewSignal, setReviewSignal] = useState<ForceOpenReviewSignal | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  // Buttery smooth inertia scrolling via Lenis synced 1:1 with GSAP Ticker & ScrollTrigger
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / max)));

      const probeY = window.innerHeight * 0.35;
      let current: (typeof SECTION_MARKERS)[number] = SECTION_MARKERS[0];
      for (const sec of SECTION_MARKERS) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          current = sec;
        }
      }
      setActiveSection((prev) => (prev.id === current.id ? prev : current));
    };

    lenis.on('scroll', onLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Intercept same-page hash anchor links for silky Lenis glide
    const onDocumentClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash.length <= 1) return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.25 });
    };
    document.addEventListener('click', onDocumentClick);

    const onScrollLock = (e: Event) => {
      const detail = (e as CustomEvent<{ locked?: boolean }>).detail;
      if (detail?.locked) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };
    window.addEventListener('serupai:scroll-lock', onScrollLock);

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    return () => {
      window.removeEventListener('serupai:scroll-lock', onScrollLock);
      document.removeEventListener('click', onDocumentClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Load existing authenticated session on mount
  useEffect(() => {
    let active = true;
    void fetchSession()
      .then((session) => {
        if (!active) return;
        setUser(session.user);
        setCsrfToken(session.csrfToken);
        setUserOrders(session.orders);
        setGoogleAuthEnabled(Boolean(session.googleAuthEnabled));
        setTurnstileSiteKey(session.turnstileSiteKey ?? '');
        if (session.orders.length > 0) {
          setActiveOrder(session.orders[0]);
        }

        const params = new URLSearchParams(window.location.search);
        const authStatus = params.get('auth');
        const authErr = params.get('auth_error');
        if (authStatus === 'google_ok' && session.user) {
          showToast(`Masuk dengan Google sebagai ${session.user.name}.`);
          params.delete('auth');
          const nextSearch = params.toString();
          window.history.replaceState(
            {},
            '',
            `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`,
          );
        } else if (authErr) {
          showToast(
            authErr === 'google_cancelled'
              ? 'Login Google dibatalkan.'
              : authErr === 'google_not_configured'
                ? 'Login Google belum dikonfigurasi di server.'
                : 'Verifikasi login Google gagal. Coba lagi.',
          );
          params.delete('auth_error');
          const nextSearch = params.toString();
          window.history.replaceState(
            {},
            '',
            `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`,
          );
        }
      })
      .catch(() => {
        // remain logged out
      });
    return () => {
      active = false;
    };
  }, []);

  // Unlimited hypnotic kinetic footer animation: scroll-rise entrance + eternal seamless marquee + infinite ocean letter wave + spinning studio emblem + hover slow-mo
  useGSAP(
    () => {
      // 1. Monumental rise entrance when scrolling down into footer
      gsap.from('.footer-marquee-stage', {
        yPercent: 48,
        opacity: 0.15,
        ease: 'none',
        scrollTrigger: {
          trigger: footerRef.current,
          start: 'top 95%',
          end: 'bottom bottom',
          scrub: 0.65,
        },
      });

      // 2. Unlimited seamless horizontal conveyor loop (repeats forever)
      const marqueeTween = gsap.to('.footer-marquee-track', {
        xPercent: -50,
        duration: 22,
        ease: 'none',
        repeat: -1,
      });
      footerMarqueeTweenRef.current = marqueeTween;

      // 3. Unlimited hypnotic letter-by-letter vertical wave (repeats forever)
      gsap.fromTo(
        '.footer-wave-letter',
        { y: -11, rotationZ: -2.2 },
        {
          y: 11,
          rotationZ: 2.2,
          duration: 1.9,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          stagger: {
            each: 0.09,
            from: 'start',
          },
        },
      );

      // 4. Unlimited continuously spinning geometric studio mark between repeats
      gsap.to('.footer-star-mark', {
        rotation: 360,
        duration: 9,
        ease: 'none',
        repeat: -1,
      });

      // 5. Scroll velocity boost: fast scrolling gently accelerates the infinite marquee then smoothly coasts back to 1x
      ScrollTrigger.create({
        trigger: footerRef.current,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const boost = Math.min(2.4, Math.abs(self.getVelocity()) / 750);
          if (boost > 0.08) {
            gsap.fromTo(
              marqueeTween,
              { timeScale: 1 + boost },
              { timeScale: 1, duration: 1.15, ease: 'power2.out', overwrite: 'auto' },
            );
          }
        },
      });
    },
    { scope: footerRef },
  );

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.25 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToTop = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.3 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openAuthModal = useCallback(
    (mode: 'login' | 'register', contextMessage?: string) => {
      setAuthModalMode(mode);
      setAuthContextMsg(contextMessage ?? null);
      setAuthModalOpen(true);
    },
    [],
  );

  const handleAuthSuccess = useCallback(
    (session: AuthSessionResponseDto) => {
      setUser(session.user);
      setCsrfToken(session.csrfToken);
      setUserOrders(session.orders);
      if (session.orders.length > 0) {
        setActiveOrder(session.orders[0]);
      }
      if (session.user) {
        showToast(`Selamat datang, ${session.user.name.split(' ')[0]}.`);
      }
    },
    [showToast],
  );

  const handleLogout = useCallback(async () => {
    if (csrfToken) {
      try {
        await logoutAccount(csrfToken);
      } catch {
        // clear local state regardless
      }
    }
    setUser(null);
    setCsrfToken(null);
    setUserOrders([]);
    setActiveOrder(null);
    showToast('Kamu sudah keluar dari akun.');
  }, [csrfToken, showToast]);

  const refreshMyOrders = useCallback(async (): Promise<OrderReceiptDto[]> => {
    try {
      const res = await fetchMyOrders();
      setUserOrders(res.orders);
      return res.orders;
    } catch {
      return [];
    }
  }, []);

  // Detect newly DELIVERED orders (both on visit and live while waiting) and trigger incoming-message animation
  useEffect(() => {
    if (!user || userOrders.length === 0) {
      setDeliveredBannerOrder(null);
      return;
    }
    let seen: string[] = [];
    try {
      const raw = window.localStorage.getItem('serupai_seen_delivered_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) seen = parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      /* ignore storage errors */
    }
    const newlyDelivered = userOrders.find(
      (o) => o.status === 'DELIVERED' && !seen.includes(o.orderCode),
    );
    if (newlyDelivered) {
      setDeliveredBannerOrder(newlyDelivered);
    }
  }, [user, userOrders]);

  // Lightweight 20-second status polling while buyer has active PAID / IN_PRODUCTION orders
  useEffect(() => {
    if (!user) return;
    const hasInProgress = userOrders.some(
      (o) => o.status === 'PAID' || o.status === 'IN_PRODUCTION',
    );
    if (!hasInProgress) return;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        void refreshMyOrders();
      }
    }, 20_000);
    return () => window.clearInterval(id);
  }, [user, userOrders, refreshMyOrders]);

  const acknowledgeDeliveredBanner = useCallback((orderCode: string) => {
    try {
      const raw = window.localStorage.getItem('serupai_seen_delivered_v1');
      const existing: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      if (!existing.includes(orderCode)) {
        window.localStorage.setItem(
          'serupai_seen_delivered_v1',
          JSON.stringify([...existing, orderCode].slice(-50)),
        );
      }
    } catch {
      /* ignore */
    }
    setDeliveredBannerOrder((curr) => (curr?.orderCode === orderCode ? null : curr));
  }, []);

  const handleAddPackItem = (
    serviceId: ServiceId,
    styleId: string,
    durationSec: DurationSec,
    aspectRatio: VideoAspectRatio,
  ) => {
    const svc = getServiceById(serviceId);
    if (!svc) return;
    const sty = getStyleById(svc, styleId) ?? svc.styles[0];
    const slotKey = `${serviceId}::${sty.id}::${durationSec}::${aspectRatio}`;

    setPackItems((prev) => {
      const existing = prev.find((p) => p.slotKey === slotKey);
      if (existing) {
        if (existing.quantity >= MAX_ITEM_QUANTITY) {
          showToast(`Maksimal ${MAX_ITEM_QUANTITY} video per variasi.`);
          return prev;
        }
        showToast(`${sty.label} ${durationSec}d (${aspectRatio}) ditambah.`);
        return prev.map((p) => (p.slotKey === slotKey ? { ...p, quantity: p.quantity + 1 } : p));
      }
      if (prev.length >= MAX_LINE_ITEMS) {
        showToast(`Maksimal ${MAX_LINE_ITEMS} variasi per paket.`);
        return prev;
      }
      showToast(`${sty.label} ${durationSec}d (${aspectRatio}) masuk ke paket.`);
      return [
        ...prev,
        { slotKey, serviceId, styleId: sty.id, durationSec, aspectRatio, quantity: 1 },
      ];
    });
  };

  const handleUpdateQty = (slotKey: string, delta: number) => {
    setPackItems((prev) =>
      prev
        .map((item) => {
          if (item.slotKey !== slotKey) return item;
          const next = item.quantity + delta;
          return next <= 0 ? null : { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, next) };
        })
        .filter((x): x is PackSlotItem => x !== null),
    );
  };

  const handleRemoveSlot = (slotKey: string) => {
    setPackItems((prev) => prev.filter((item) => item.slotKey !== slotKey));
  };

  const handleSelectPresetForModal = (
    serviceId: ServiceId,
    styleId: string,
    durationSec: DurationSec,
    aspectRatio?: VideoAspectRatio,
  ) => {
    setModalPreset({ serviceId, styleId, durationSec, aspectRatio, nonce: Date.now() });
  };

  const handleJumpToReviewForm = (orderCode?: string) => {
    setReviewSignal({ nonce: Date.now(), orderCode });
    scrollToId('ulasan');
  };

  const handlePayOrderShortcut = (order: OrderReceiptDto) => {
    setOpenOrderPassSignal({ order, nonce: Date.now() });
  };

  const totalPackCount = packItems.reduce((sum, i) => sum + i.quantity, 0);
  const brandLetters = STUDIO_CONFIG.brandName.split('');
  const whatsappUrl = `https://wa.me/${STUDIO_CONFIG.whatsappNumber}?text=${encodeURIComponent(STUDIO_CONFIG.whatsappPrefill)}`;

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#141413]">
      <Navbar
        packCount={totalPackCount}
        orderCount={userOrders.length}
        user={user}
        onOpenPack={() => setOpenPackSignal((n) => n + 1)}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenAuth={(mode) => openAuthModal(mode)}
        onLogout={() => {
          void handleLogout();
        }}
      />

      <main id="main-content">
        <HeroShowcase onExploreWork={() => scrollToId('karya')} />

        <PortfolioStudio
          onSelectChapterOrder={handleSelectPresetForModal}
          onScrollToY={(y) => {
            if (lenisRef.current) {
              lenisRef.current.scrollTo(y, { duration: 1.15 });
            } else {
              window.scrollTo({ top: y, behavior: 'smooth' });
            }
          }}
        />

        <WorkflowBlueprint />

        <OrderBoxBuilder
          user={user}
          csrfToken={csrfToken}
          turnstileSiteKey={turnstileSiteKey}
          packItems={packItems}
          onAddPackItem={handleAddPackItem}
          onUpdateQty={handleUpdateQty}
          onRemoveSlot={handleRemoveSlot}
          onClearPack={() => setPackItems([])}
          activeOrder={activeOrder}
          onActiveOrderChange={setActiveOrder}
          onRefreshOrders={refreshMyOrders}
          onRequireAuth={(mode, msg) => openAuthModal(mode, msg)}
          onJumpToReviewForm={handleJumpToReviewForm}
          externalPreset={modalPreset}
          openPackSignal={openPackSignal}
          openOrderPassSignal={openOrderPassSignal}
        />

        <JoinClassSection />

        <ReviewsAndTracker
          user={user}
          csrfToken={csrfToken}
          userOrders={userOrders}
          onOpenAuth={(mode, msg) => openAuthModal(mode, msg)}
          onOpenHistory={() => setHistoryOpen(true)}
          onRefreshOrders={refreshMyOrders}
          onPayOrderShortcut={handlePayOrderShortcut}
          forceOpenReviewSignal={reviewSignal}
          reviewsRefreshSignal={reviewsRefreshSignal}
        />
      </main>

      {/* Editorial Footer with Unlimited Kinetic Wordmark Loop & Wave */}
      <footer
        ref={footerRef}
        className="overflow-hidden border-t border-[#141413]/10 bg-[#F6F5F1] pt-16 text-[#141413]"
      >
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#5F5D57]">
            <span>{STUDIO_CONFIG.city} · 24 jam</span>
            <div className="flex items-center gap-6">
              <span>{STUDIO_CONFIG.email}</span>
              <span>{STUDIO_CONFIG.instagram}</span>
            </div>
          </div>
        </div>

        <div
          ref={footerMarqueeRef}
          aria-hidden="true"
          onMouseEnter={() => {
            if (footerMarqueeTweenRef.current) {
              gsap.to(footerMarqueeTweenRef.current, { timeScale: 0.28, duration: 0.55, ease: 'power2.out' });
            }
          }}
          onMouseLeave={() => {
            if (footerMarqueeTweenRef.current) {
              gsap.to(footerMarqueeTweenRef.current, { timeScale: 1, duration: 0.65, ease: 'power2.out' });
            }
          }}
          className="footer-marquee-stage mt-10 w-full cursor-default overflow-hidden pb-8 pt-6 select-none will-change-transform"
        >
          <div className="footer-marquee-track flex w-max items-center will-change-transform">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center">
                {[0, 1, 2].map((rep) => (
                  <div
                    key={`${dup}-${rep}`}
                    translate="no"
                    className="flex items-center pr-12 sm:pr-16"
                  >
                    <span
                      className={`font-editorial inline-flex text-[clamp(4.5rem,14vw,12rem)] leading-[0.88] tracking-[-0.03em] text-[#141413] ${
                        rep % 2 === 1 ? 'italic opacity-70' : ''
                      }`}
                    >
                      {brandLetters.map((char, idx) => (
                        <span
                          key={`${dup}-${rep}-${idx}`}
                          className="footer-wave-letter inline-block will-change-transform"
                        >
                          {char}
                        </span>
                      ))}
                    </span>

                    {/* Minimalist continuously rotating 4-point editorial diamond mark */}
                    <svg
                      viewBox="0 0 36 36"
                      className="footer-star-mark ml-12 h-8 w-8 shrink-0 text-[#141413]/35 will-change-transform sm:ml-16 sm:h-11 sm:w-11"
                      aria-hidden="true"
                    >
                      <path
                        d="M18 2 L20.4 15.6 L34 18 L20.4 20.4 L18 34 L15.6 20.4 L2 18 L15.6 15.6 Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </footer>

      {/* Tactile Floating Scroll Progress Dial & Live Chapter HUD (Compact icon on mobile, full pill on sm+) */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={`Kembali ke atas (${Math.round(scrollProgress * 100)}%)`}
        className={`fixed bottom-4 left-4 z-40 inline-flex items-center gap-0 rounded-full border border-[#141413]/14 bg-[#F6F5F1]/92 p-1 text-xs text-[#141413] shadow-[0_12px_32px_rgba(20,20,19,0.12)] backdrop-blur-md transition-all duration-300 hover:bg-white sm:bottom-6 sm:left-6 sm:gap-2.5 sm:py-1.5 sm:pl-2 sm:pr-3.5 ${
          scrollProgress > 0.04
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <span className="relative flex h-8 w-8 items-center justify-center">
          <svg viewBox="0 0 32 32" className="h-8 w-8 -rotate-90" aria-hidden="true">
            <circle
              cx="16"
              cy="16"
              r="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="opacity-15"
            />
            <circle
              cx="16"
              cy="16"
              r="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - scrollProgress)}
            />
          </svg>
          <ArrowUp className="absolute h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="hidden font-mono-tabular text-[11px] text-[#8A877F] sm:inline">
          {activeSection.num}
        </span>
        <span className="hidden text-[11px] font-medium sm:inline">{activeSection.label}</span>
      </button>

      {/* Floating Editorial WhatsApp Chat Trigger (Bottom-Right) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat WhatsApp serupai di ${STUDIO_CONFIG.whatsappDisplay}`}
        className="group fixed bottom-4 right-4 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-[#F6F5F1]/18 bg-[#141413] pl-3 pr-3.5 text-xs font-medium text-[#F6F5F1] shadow-[0_12px_32px_rgba(20,20,19,0.22)] transition-[background-color,transform] duration-200 hover:bg-[#262421] active:scale-[0.98] sm:bottom-6 sm:right-6 sm:h-11 sm:gap-2.5 sm:pl-3.5 sm:pr-4"
      >
        <span className="relative flex h-5 w-5 items-center justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 text-[#F6F5F1]"
          >
            <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z" />
            <path d="M9.4 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.7.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.5.3-1.4.4-2.5 0-1.6-.6-3.7-2.4-4.5-4.4-.4-1.1-.3-2 0-2.6Z" />
          </svg>
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-[#141413] bg-[#4CC38A]" />
        </span>
        <span>Chat</span>
      </a>

      <DeliveryNotificationBanner
        order={deliveredBannerOrder}
        onOpenHistory={() => {
          if (deliveredBannerOrder) {
            acknowledgeDeliveredBanner(deliveredBannerOrder.orderCode);
          }
          setHistoryOpen(true);
        }}
        onDismiss={() => {
          if (deliveredBannerOrder) {
            acknowledgeDeliveredBanner(deliveredBannerOrder.orderCode);
          }
        }}
      />

      <OrderHistoryModal
        open={historyOpen}
        user={user}
        csrfToken={csrfToken}
        orders={userOrders}
        onClose={() => setHistoryOpen(false)}
        onRefreshOrders={refreshMyOrders}
        onPayOrder={handlePayOrderShortcut}
        onReviewSubmitted={() => {
          setReviewsRefreshSignal((n) => n + 1);
          showToast('Ulasan terverifikasi berhasil diterbitkan.');
        }}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        contextMessage={authContextMsg}
        googleAuthEnabled={googleAuthEnabled}
        turnstileSiteKey={turnstileSiteKey}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-5 z-50 rounded-full bg-[#141413] px-5 py-2.5 text-xs font-medium text-[#F6F5F1] shadow-lg sm:right-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
