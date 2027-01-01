import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  DURATIONS,
  MAX_ITEM_QUANTITY,
  MAX_LINE_ITEMS,
  ORDER_ADDONS,
  SERVICE_CATALOG,
  VIDEO_ASPECT_RATIOS,
  formatIdr,
  formatIdrShort,
  getServiceById,
  getStyleById,
  type DurationSec,
  type ServiceId,
  type VideoAspectRatio,
} from '../../shared/catalog';
import {
  STUDIO_CONFIG,
  getPreviewImageForSelection,
  getPreviewVideoForSelection,
} from '../config/studio';
import {
  createOrder,
  isSafeXenditCheckoutUrl,
  simulateSandboxPayment,
  validateVoucher,
  type AuthUserDto,
  type OrderReceiptDto,
} from '../lib/api';
import { TurnstileWidget } from './TurnstileWidget';
import { StudioClockBadge } from './StudioClockBadge';
import { useBodyScrollLock } from '../lib/scrollLock';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export interface PackSlotItem {
  slotKey: string;
  serviceId: ServiceId;
  styleId: string;
  durationSec: DurationSec;
  aspectRatio: VideoAspectRatio;
  quantity: number;
}

export interface ModalSelectionPreset {
  serviceId: ServiceId;
  styleId: string;
  durationSec: DurationSec;
  aspectRatio?: VideoAspectRatio;
  nonce: number;
}

export interface OpenOrderPassSignal {
  order: OrderReceiptDto;
  nonce: number;
}

interface OrderBoxBuilderProps {
  user: AuthUserDto | null;
  csrfToken: string | null;
  turnstileSiteKey?: string;
  packItems: PackSlotItem[];
  onAddPackItem: (
    serviceId: ServiceId,
    styleId: string,
    durationSec: DurationSec,
    aspectRatio: VideoAspectRatio,
  ) => void;
  onUpdateQty: (slotKey: string, delta: number) => void;
  onRemoveSlot: (slotKey: string) => void;
  onClearPack: () => void;
  activeOrder: OrderReceiptDto | null;
  onActiveOrderChange: (order: OrderReceiptDto) => void;
  onRefreshOrders: () => Promise<OrderReceiptDto[]>;
  onRequireAuth: (mode: 'login' | 'register', contextMessage: string) => void;
  onJumpToReviewForm: (orderCode?: string) => void;
  externalPreset: ModalSelectionPreset | null;
  openPackSignal: number;
  openOrderPassSignal: OpenOrderPassSignal | null;
}

function MinimalBarcode({ seed }: { seed: string }) {
  const bars: number[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 32; i += 1) {
    const bit = ((hash >>> (i % 24)) + i * 7) % 3;
    bars.push(bit === 0 ? 1.4 : bit === 1 ? 2.4 : 3.8);
  }
  let x = 0;
  return (
    <svg viewBox="0 0 122 28" className="h-7 w-28 text-[#141413]" aria-hidden="true">
      {bars.map((w, i) => {
        const rx = x;
        x += w + 1.3;
        return <rect key={i} x={rx} y={0} width={w} height={28} fill="currentColor" />;
      })}
    </svg>
  );
}

export function OrderBoxBuilder({
  user,
  csrfToken,
  turnstileSiteKey = '',
  packItems,
  onAddPackItem,
  onUpdateQty,
  onRemoveSlot,
  onClearPack,
  activeOrder,
  onActiveOrderChange,
  onRefreshOrders,
  onRequireAuth,
  onJumpToReviewForm,
  externalPreset,
  openPackSignal,
  openOrderPassSignal,
}: OrderBoxBuilderProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const rowsListRef = useRef<HTMLDivElement | null>(null);
  const hoverCardRef = useRef<HTMLDivElement | null>(null);
  const lastMouseXRef = useRef<number | null>(null);
  const [activeTabId, setActiveTabId] = useState<ServiceId>('ugc');
  const [hoveredSec, setHoveredSec] = useState<DurationSec | null>(null);

  // Split Editorial Checkout Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<'detail' | 'brief' | 'pass' | 'sandbox'>('detail');
  const [draftServiceId, setDraftServiceId] = useState<ServiceId>('ugc');
  const [draftStyleId, setDraftStyleId] = useState<string>('vlog');
  const [draftDuration, setDraftDuration] = useState<DurationSec>(30);
  const [draftAspectRatio, setDraftAspectRatio] = useState<VideoAspectRatio>('9:16');
  const [draftQty, setDraftQty] = useState(1);

  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [addonsOpen, setAddonsOpen] = useState(false);

  // Brief
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discountPercent: number;
  } | null>(null);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherFeedback, setVoucherFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [brief, setBrief] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pass & sandbox
  const [copiedCode, setCopiedCode] = useState(false);
  const [sandboxMethod, setSandboxMethod] = useState('QRIS');
  const [isSimulatingPay, setIsSimulatingPay] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [passNotice, setPassNotice] = useState<string | null>(null);

  // Prefill customer info whenever user logs in
  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.name);
    setCustomerEmail((prev) => prev || user.email);
    setCustomerWhatsapp((prev) => prev || user.whatsapp);
  }, [user]);

  useEffect(() => {
    if (!externalPreset) return;
    const svc = getServiceById(externalPreset.serviceId) ?? SERVICE_CATALOG[0];
    setActiveTabId(externalPreset.serviceId);
    setDraftServiceId(externalPreset.serviceId);
    setDraftStyleId(externalPreset.styleId);
    setDraftDuration(externalPreset.durationSec);
    setDraftAspectRatio(externalPreset.aspectRatio ?? svc.defaultAspectRatio);
    setDraftQty(1);
    setFormError(null);
    setModalStep('detail');
    setModalOpen(true);
  }, [externalPreset]);

  useEffect(() => {
    if (openPackSignal === 0) return;
    setModalStep(activeOrder && packItems.length === 0 ? 'pass' : 'detail');
    setModalOpen(true);
  }, [openPackSignal, activeOrder, packItems.length]);

  useEffect(() => {
    if (!openOrderPassSignal) return;
    onActiveOrderChange(openOrderPassSignal.order);
    setPassNotice(null);
    setModalStep('pass');
    setModalOpen(true);
  }, [openOrderPassSignal, onActiveOrderChange]);

  useBodyScrollLock(modalOpen);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  // Kinetic GSAP scroll choreography on pricing header, self-drawing hairlines, and rows
  useGSAP(
    () => {
      // Header gentle scrub drift
      gsap.fromTo(
        '.price-heading-drift',
        { x: -18 },
        {
          x: 16,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7,
          },
        },
      );

      // Self-drawing editorial hairline dividers left -> right
      gsap.from('.price-row-divider', {
        scaleX: 0,
        duration: 0.62,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.price-rows-list',
          start: 'top 96%',
          once: true,
        },
      });

      // Staggered row entrance with snappy lift
      gsap.from('.price-row-item', {
        y: 28,
        opacity: 0,
        duration: 0.52,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.price-rows-list',
          start: 'top 96%',
          once: true,
        },
      });
    },
    { scope: sectionRef, dependencies: [activeTabId], revertOnUpdate: true },
  );

  // Cursor-following floating editorial preview card across pricing rows (60fps quickTo)
  useGSAP(
    () => {
      const listEl = rowsListRef.current;
      const cardEl = hoverCardRef.current;
      if (!listEl || !cardEl) return;

      const xTo = gsap.quickTo(cardEl, 'x', { duration: 0.42, ease: 'power3.out' });
      const yTo = gsap.quickTo(cardEl, 'y', { duration: 0.42, ease: 'power3.out' });
      const rotTo = gsap.quickTo(cardEl, 'rotation', { duration: 0.5, ease: 'power3.out' });

      const onMove = (e: MouseEvent) => {
        const rect = listEl.getBoundingClientRect();
        const relX = e.clientX - rect.left;
        const relY = e.clientY - rect.top;
        const vx = lastMouseXRef.current === null ? 0 : e.clientX - lastMouseXRef.current;
        lastMouseXRef.current = e.clientX;
        xTo(relX + 26);
        yTo(relY - 82);
        rotTo(gsap.utils.clamp(-10, 10, vx * 0.45));
      };
      const onLeave = () => {
        lastMouseXRef.current = null;
        rotTo(0);
        setHoveredSec(null);
      };

      listEl.addEventListener('mousemove', onMove, { passive: true });
      listEl.addEventListener('mouseleave', onLeave);
      return () => {
        listEl.removeEventListener('mousemove', onMove);
        listEl.removeEventListener('mouseleave', onLeave);
      };
    },
    { scope: sectionRef },
  );

  const tabService = getServiceById(activeTabId) ?? SERVICE_CATALOG[0];
  const tabPreviewImg = getPreviewImageForSelection(tabService.id, tabService.styles[0].id);
  const isTabLandscape = tabService.defaultAspectRatio === '16:9';
  const draftService = getServiceById(draftServiceId) ?? SERVICE_CATALOG[0];
  const draftStyle = getStyleById(draftService, draftStyleId) ?? draftService.styles[0];
  const draftImage = getPreviewImageForSelection(
    draftService.id,
    draftStyle.id,
    draftAspectRatio,
  );
  const draftVideo = getPreviewVideoForSelection(
    draftService.id,
    draftStyle.id,
    draftAspectRatio,
  );

  const hasPackBundle = packItems.length > 0;
  const effectiveItems = hasPackBundle
    ? packItems
    : [
        {
          slotKey: `${draftService.id}::${draftStyle.id}::${draftDuration}::${draftAspectRatio}`,
          serviceId: draftService.id,
          styleId: draftStyle.id,
          durationSec: draftDuration,
          aspectRatio: draftAspectRatio,
          quantity: draftQty,
        },
      ];

  const subtotalIdr = effectiveItems.reduce((acc, item) => {
    const svc = getServiceById(item.serviceId);
    return acc + (svc ? svc.pricesIdr[item.durationSec] * item.quantity : 0);
  }, 0);
  const addonsTotalIdr = selectedAddonIds.reduce((acc, id) => {
    const a = ORDER_ADDONS.find((x) => x.id === id);
    return acc + (a ? a.priceIdr : 0);
  }, 0);
  const totalIdr = subtotalIdr + addonsTotalIdr;
  const voucherDiscountIdr = appliedVoucher
    ? Math.round((totalIdr * appliedVoucher.discountPercent) / 100)
    : 0;
  const payableTotalIdr = Math.max(1000, totalIdr - voucherDiscountIdr);

  const handleRedeemVoucher = async () => {
    if (!user || !csrfToken) {
      setVoucherFeedback({
        type: 'error',
        message: 'Masuk ke akun terlebih dahulu untuk menukar voucher.',
      });
      return;
    }
    const raw = voucherCode.trim().toUpperCase();
    if (!raw) {
      setAppliedVoucher(null);
      setVoucherFeedback({ type: 'error', message: 'Ketik kode voucher terlebih dahulu.' });
      return;
    }
    setVoucherLoading(true);
    setVoucherFeedback(null);
    try {
      const res = await validateVoucher(
        {
          code: raw,
          items: effectiveItems.map((i) => ({
            serviceId: i.serviceId,
            styleId: i.styleId,
            durationSec: i.durationSec,
            aspectRatio: i.aspectRatio,
            quantity: i.quantity,
          })),
          addonIds: selectedAddonIds,
        },
        csrfToken,
      );
      setVoucherCode(res.code);
      setAppliedVoucher({ code: res.code, discountPercent: res.discountPercent });
      setVoucherFeedback({
        type: 'ok',
        message: `Voucher ${res.code} berhasil ditukar · Diskon ${res.discountPercent}% (-${formatIdr(res.discountIdr)})`,
      });
    } catch (err) {
      setAppliedVoucher(null);
      setVoucherFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Kode voucher tidak dapat digunakan.',
      });
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleClearVoucher = () => {
    setVoucherCode('');
    setAppliedVoucher(null);
    setVoucherFeedback(null);
  };

  const openModalForRow = (serviceId: ServiceId, durationSec: DurationSec) => {
    const svc = getServiceById(serviceId) ?? SERVICE_CATALOG[0];
    setDraftServiceId(svc.id);
    setDraftStyleId(svc.styles[0].id);
    setDraftDuration(durationSec);
    setDraftAspectRatio(svc.defaultAspectRatio);
    setDraftQty(1);
    setFormError(null);
    setModalStep('detail');
    setModalOpen(true);
  };

  const handleToggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleAddDraftToBundle = () => {
    for (let i = 0; i < draftQty; i += 1) {
      onAddPackItem(draftService.id, draftStyle.id, draftDuration, draftAspectRatio);
    }
    setDraftQty(1);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !csrfToken) {
      onRequireAuth(
        'register',
        'Masuk atau daftar akun dulu agar pesanan & hak ulasan terhubung ke akunmu.',
      );
      return;
    }

    setFormError(null);
    setIsSubmitting(true);
    try {
      const response = await createOrder(
        {
          items: effectiveItems.map((i) => ({
            serviceId: i.serviceId,
            styleId: i.styleId,
            durationSec: i.durationSec,
            aspectRatio: i.aspectRatio,
            quantity: i.quantity,
          })),
          addonIds: selectedAddonIds,
          ...(voucherCode.trim() ? { voucherCode: voucherCode.trim().toUpperCase() } : {}),
          ...(turnstileToken ? { turnstileToken } : {}),
          customer: {
            name: customerName,
            email: customerEmail,
            whatsapp: customerWhatsapp,
            brief,
            referenceUrl: referenceUrl.trim() || undefined,
          },
        },
        csrfToken,
      );
      onActiveOrderChange(response.order);
      await onRefreshOrders();
      onClearPack();
      setVoucherCode('');
      setAppliedVoucher(null);
      setVoucherFeedback(null);
      setTurnstileToken('');
      setPassNotice(null);
      setModalStep('pass');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
      setTurnstileResetKey((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulatePay = async () => {
    if (!activeOrder || !csrfToken) return;
    setIsSimulatingPay(true);
    try {
      const res = await simulateSandboxPayment(activeOrder.orderCode, csrfToken);
      if (res.order) {
        onActiveOrderChange(res.order);
      }
      await onRefreshOrders();
      setPassNotice('Lunas. Antrian 24 jam berjalan & ulasan bintang di akunmu sudah terbuka.');
      setModalStep('pass');
    } catch (err) {
      setPassNotice(err instanceof Error ? err.message : 'Gagal memproses pembayaran.');
      setModalStep('pass');
    } finally {
      setIsSimulatingPay(false);
    }
  };

  const handleRefresh = async () => {
    if (!activeOrder) return;
    setIsRefreshing(true);
    try {
      const orders = await onRefreshOrders();
      const updated = orders.find((o) => o.orderCode === activeOrder.orderCode);
      if (updated) onActiveOrderChange(updated);
      setPassNotice('Status diperbarui.');
    } catch (err) {
      setPassNotice(err instanceof Error ? err.message : 'Gagal cek status.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const copyOrderCode = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section
      id="harga"
      ref={sectionRef}
      className="scroll-mt-20 overflow-hidden border-t border-[#141413]/10 bg-[#ECEAE3]/45 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Clean Editorial Header + Compact 3-Column Architectural Service Switcher */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="price-heading-drift will-change-transform">
            <h2 className="font-editorial text-4xl tracking-[-0.02em] text-[#141413] sm:text-5xl lg:text-6xl">
              Harga
            </h2>
            <p className="mt-2 font-mono-tabular text-xs text-[#5F5D57]">
              1 hari jadi · 1080p · termasuk 1x revisi · QRIS &amp; Virtual Account
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih layanan"
            className="grid w-full grid-cols-3 gap-1 rounded-[12px] border border-[#141413]/12 bg-[#F6F5F1] p-1 lg:w-auto lg:min-w-[460px]"
          >
            {SERVICE_CATALOG.map((svc) => {
              const active = svc.id === activeTabId;
              return (
                <button
                  key={svc.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTabId(svc.id)}
                  className={`flex min-w-0 flex-col items-start rounded-[9px] px-2.5 py-2 text-left sm:px-3.5 ${
                    active
                      ? 'bg-[#141413] text-[#F6F5F1]'
                      : 'text-[#5F5D57] hover:bg-white/70 hover:text-[#141413]'
                  }`}
                >
                  <span className="w-full truncate text-xs font-medium leading-tight sm:text-[13px]">
                    {svc.shortName}
                  </span>
                  <span
                    className={`mt-0.5 w-full truncate text-[10px] leading-tight sm:text-[11px] ${
                      active ? 'text-[#F6F5F1]/70' : 'text-[#8A877F]'
                    }`}
                  >
                    {svc.techLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Serene Interactive Rows + Cursor-Gliding Floating Preview Frame */}
        <div ref={rowsListRef} className="price-rows-list relative mt-10">
          {/* Cursor-following archival preview card (desktop pointer hover only) */}
          <div
            ref={hoverCardRef}
            aria-hidden="true"
            className={`pointer-events-none absolute left-0 top-0 z-30 hidden overflow-hidden rounded-[18px] border-2 border-[#F6F5F1] bg-[#141413] shadow-[0_30px_65px_rgba(20,20,19,0.32)] transition-[opacity,width] duration-200 will-change-transform lg:block ${
              isTabLandscape ? 'w-56' : 'w-36'
            } ${hoveredSec ? 'opacity-100' : 'opacity-0'}`}
          >
            <div className={`relative w-full ${isTabLandscape ? 'aspect-video' : 'aspect-[3/4]'}`}>
              <img
                src={tabPreviewImg}
                alt=""
                width={isTabLandscape ? 448 : 288}
                height={isTabLandscape ? 252 : 384}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141413]/85 to-transparent px-3 pb-2.5 pt-8 text-[#F6F5F1]">
                <div className="font-mono-tabular text-[10px] opacity-80">
                  {hoveredSec ?? 30} detik · {tabService.defaultAspectRatio}
                </div>
                <div className="font-mono-tabular text-xs font-medium">
                  {formatIdrShort(tabService.pricesIdr[hoveredSec ?? 30])}
                </div>
              </div>
            </div>
          </div>

          <div className="price-row-divider h-px w-full origin-left bg-[#141413]/14 will-change-transform" />
          {DURATIONS.map((sec) => {
            const price = tabService.pricesIdr[sec];
            return (
              <div key={`${tabService.id}-${sec}`}>
                <div
                  onMouseEnter={() => setHoveredSec(sec)}
                  className="price-row-item group grid grid-cols-2 items-center gap-4 py-6 transition-all duration-300 hover:bg-white/70 sm:grid-cols-[1.15fr_1.55fr_auto_auto] sm:px-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="font-editorial text-3xl text-[#141413] transition-transform duration-300 group-hover:translate-x-2">
                      {sec} detik
                    </div>
                  </div>

                  <div className="hidden text-sm text-[#5F5D57] transition-colors group-hover:text-[#141413] sm:block">
                    {tabService.styles.map((s) => s.label).join(' · ')}
                  </div>

                  <div className="justify-self-end font-mono-tabular text-lg font-medium text-[#141413] sm:justify-self-start">
                    {formatIdr(price)}
                  </div>

                  <div className="col-span-2 sm:col-span-1 sm:justify-self-end">
                    <button
                      type="button"
                      onClick={() => openModalForRow(tabService.id, sec)}
                      className="inline-flex h-10 w-full items-center justify-center rounded-[10px] border border-[#141413]/20 bg-transparent px-7 text-xs font-medium text-[#141413] transition-colors duration-200 hover:border-[#141413] hover:bg-[#141413] hover:text-[#F6F5F1] sm:w-auto"
                    >
                      Pilih
                    </button>
                  </div>
                </div>
                <div className="price-row-divider h-px w-full origin-left bg-[#141413]/10 will-change-transform" />
              </div>
            );
          })}
        </div>
      </div>

      {/* SERENE EDITORIAL 2-COLUMN SPLIT CHECKOUT MODAL */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail pesanan dan pembayaran"
          data-lenis-prevent
          style={{ overscrollBehavior: 'contain' }}
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/70 p-3 backdrop-blur-md sm:p-5"
        >
          <div
            data-lenis-prevent
            data-modal-scroll
            style={{ overscrollBehavior: 'contain' }}
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-rise relative grid max-h-[92svh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-[24px] bg-[#F6F5F1] p-3.5 shadow-2xl md:grid-cols-[1fr_1.15fr] md:rounded-[28px] md:p-5"
          >
            {/* Mobile Dedicated Top Header so Exit button never overlaps video/content */}
            <div className="mb-3 flex items-center justify-between px-1 md:hidden">
              <div className="flex items-center gap-2">
                <img
                  src="/media/serupai-icon.png"
                  alt=""
                  aria-hidden="true"
                  className="h-6 w-6 rounded-[6px] border border-[#141413]/12 object-cover"
                />
                <span translate="no" className="font-editorial text-xl leading-none text-[#141413]">
                  {STUDIO_CONFIG.brandName}
                </span>
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8C6F3D]">
                  · {modalStep === 'detail' ? 'Pilih Paket' : modalStep === 'brief' ? 'Brief' : 'Invoice'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup jendela pemesanan"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#141413]/12 bg-white text-[#141413]"
              >
                <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            {/* Desktop Floating Close Button */}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Tutup jendela pemesanan"
              className="absolute right-5 top-5 z-20 hidden h-9 w-9 items-center justify-center rounded-full bg-[#ECEAE3] text-[#141413] transition-colors hover:bg-white md:flex"
            >
              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>

            {/* Mobile Live Video Sample Preview Card (< md) */}
            {modalStep === 'detail' && (
              <div className="relative mb-3 overflow-hidden rounded-[18px] bg-[#141413] text-[#F6F5F1] md:hidden">
                <div className={`relative w-full ${draftAspectRatio === '16:9' ? 'aspect-video' : 'h-[230px]'}`}>
                  {draftAspectRatio !== '16:9' && (
                    <img
                      src={draftImage}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                    />
                  )}
                  {draftVideo ? (
                    <video
                      key={`mob-${draftVideo}`}
                      src={draftVideo}
                      poster={draftImage}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className={`relative z-10 h-full w-full ${
                        draftAspectRatio === '16:9' ? 'object-cover' : 'object-contain'
                      }`}
                    />
                  ) : (
                    <img
                      src={draftImage}
                      alt={`${draftService.name} — ${draftStyle.label}`}
                      className="relative z-10 h-full w-full object-cover"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#141413]/85 via-transparent to-[#141413]/55"
                  />
                  <div className="pointer-events-none absolute inset-x-3.5 top-3 z-30 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#141413]/70 px-2.5 py-0.5 font-mono-tabular text-[10px] text-[#F6F5F1] backdrop-blur-sm">
                      Contoh · {draftDuration}d · {draftAspectRatio}
                    </span>
                    <span className="rounded-full bg-[#F6F5F1]/90 px-2.5 py-0.5 text-[10px] font-medium text-[#141413]">
                      {draftStyle.label}
                    </span>
                  </div>
                  <div className="pointer-events-none absolute inset-x-3.5 bottom-3 z-30 flex items-end justify-between gap-2">
                    <div className="font-editorial text-2xl leading-none text-[#F6F5F1]">
                      {draftService.name}
                    </div>
                    <div className="font-mono-tabular text-xs font-medium text-[#E8C784]">
                      {formatIdrShort(draftService.pricesIdr[draftDuration])}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Left Column: Full-Bleed Vertical Plate or Uncropped 16:9 Cinema Stage */}
            <div className="relative hidden min-h-[460px] flex-col justify-between overflow-hidden rounded-[20px] bg-[#141413] p-6 text-[#F6F5F1] md:flex">
              {draftAspectRatio === '16:9' ? (
                <>
                  <img
                    src={draftImage}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-[#141413]/70 via-[#141413]/45 to-[#141413]/90"
                  />
                </>
              ) : draftVideo ? (
                <>
                  <video
                    key={draftVideo}
                    src={draftVideo}
                    poster={draftImage}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 h-full w-full object-cover opacity-90"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-[#141413]/65 via-[#141413]/15 to-[#141413]/80"
                  />
                </>
              ) : (
                <>
                  <img
                    src={draftImage}
                    alt={`${draftService.name} — ${draftStyle.label}`}
                    width={900}
                    height={1200}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-[#141413]/65 via-[#141413]/15 to-[#141413]/80"
                  />
                </>
              )}

              <div className="relative z-10">
                <div className="font-mono-tabular text-[11px] opacity-80">
                  24 jam · {draftDuration} detik · {draftAspectRatio}
                </div>
                <div className="font-editorial mt-1.5 text-4xl leading-[0.98]">
                  {draftService.name}
                </div>
              </div>

              {draftAspectRatio === '16:9' && (
                <div className="relative z-10 my-4 overflow-hidden rounded-[14px] border border-white/15 bg-black shadow-[0_20px_44px_rgba(0,0,0,0.5)] [transform:translateZ(0)]">
                  <div className="aspect-video w-full">
                    {draftVideo ? (
                      <video
                        key={draftVideo}
                        src={draftVideo}
                        poster={draftImage}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <img
                        src={draftImage}
                        alt={`${draftService.name} — ${draftStyle.label} (16:9)`}
                        width={1280}
                        height={720}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                </div>
              )}

              <div className="relative z-10 flex items-center justify-between text-xs opacity-90">
                <span translate="no" className="font-editorial text-lg">
                  {STUDIO_CONFIG.brandName}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                  {draftStyle.label}
                </span>
              </div>
            </div>

            {/* Right Column: Clean Interactive Flow */}
            <div className="flex flex-col justify-between rounded-[20px] bg-white p-4 sm:p-7">
              {modalStep === 'detail' && (
                <div>
                  <h3 className="font-editorial hidden text-3xl text-[#141413] md:block">
                    Detail pesanan
                  </h3>

                  <div className="space-y-4 md:mt-5">
                    {/* Step 1: Service Switcher */}
                    <div>
                      <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8C6F3D] md:font-sans md:text-xs md:normal-case md:tracking-normal md:text-[#8A877F]">
                        <span className="md:hidden">01 · </span>Layanan
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {SERVICE_CATALOG.map((svc) => {
                          const on = svc.id === draftService.id;
                          return (
                            <button
                              key={svc.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => {
                                setDraftServiceId(svc.id);
                                setDraftStyleId(svc.styles[0].id);
                                setDraftAspectRatio(svc.defaultAspectRatio);
                              }}
                              className={`flex flex-col items-start rounded-[10px] border px-2.5 py-2 text-left ${
                                on
                                  ? 'border-[#141413] bg-[#141413]'
                                  : 'border-[#141413]/14 bg-white hover:bg-[#F6F5F1]'
                              }`}
                            >
                              <span
                                className={`text-xs font-medium leading-tight ${
                                  on ? 'text-[#F6F5F1]' : 'text-[#141413]'
                                }`}
                              >
                                {svc.shortName}
                              </span>
                              <span
                                className={`mt-0.5 text-[10px] ${
                                  on ? 'text-[#F6F5F1]/70' : 'text-[#8A877F]'
                                }`}
                              >
                                {svc.techLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step 2: Style Selector */}
                    <div>
                      <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8C6F3D] md:font-sans md:text-xs md:normal-case md:tracking-normal md:text-[#8A877F]">
                        <span className="md:hidden">02 · </span>Gaya Video
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {draftService.styles.map((st) => {
                          const on = st.id === draftStyle.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setDraftStyleId(st.id)}
                              className={`rounded-[10px] border px-3.5 py-1.5 text-xs font-medium ${
                                on
                                  ? 'border-[#141413] bg-[#141413] text-[#F6F5F1]'
                                  : 'border-[#141413]/14 bg-white text-[#141413] hover:bg-[#F6F5F1]'
                              }`}
                            >
                              {st.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step 3: Duration Selector with Live Per-Duration Pricing */}
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8C6F3D] md:font-sans md:text-xs md:normal-case md:tracking-normal md:text-[#8A877F]">
                          <span className="md:hidden">03 · </span>Durasi video
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#5F5D57]">
                          {formatIdr(draftService.pricesIdr[draftDuration])} / video
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {DURATIONS.map((sec) => {
                          const on = sec === draftDuration;
                          const secPrice = draftService.pricesIdr[sec];
                          return (
                            <button
                              key={sec}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setDraftDuration(sec)}
                              className={`flex flex-col items-start rounded-[10px] border px-3 py-2 text-left ${
                                on
                                  ? 'border-[#141413] bg-[#141413]'
                                  : 'border-[#141413]/14 bg-white hover:bg-[#F6F5F1]'
                              }`}
                            >
                              <span
                                className={`font-mono-tabular text-xs font-medium ${
                                  on ? 'text-[#F6F5F1]' : 'text-[#141413]'
                                }`}
                              >
                                {sec} detik
                              </span>
                              <span
                                className={`mt-0.5 font-mono-tabular text-[11px] ${
                                  on ? 'text-[#F6F5F1]/75' : 'text-[#8A877F]'
                                }`}
                              >
                                {formatIdrShort(secPrice)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step 4: Aspect Ratio Selector */}
                    <div>
                      <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8C6F3D] md:font-sans md:text-xs md:normal-case md:tracking-normal md:text-[#8A877F]">
                        <span className="md:hidden">04 · </span>Format Video
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {VIDEO_ASPECT_RATIOS.map((ar) => {
                          const on = ar.id === draftAspectRatio;
                          return (
                            <button
                              key={ar.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setDraftAspectRatio(ar.id)}
                              className={`flex flex-col items-start rounded-[10px] border px-3.5 py-2 text-left ${
                                on
                                  ? 'border-[#141413] bg-[#141413]'
                                  : 'border-[#141413]/14 bg-white hover:bg-[#F6F5F1]'
                              }`}
                            >
                              <span
                                className={`text-xs font-medium ${
                                  on ? 'text-[#F6F5F1]' : 'text-[#141413]'
                                }`}
                              >
                                {ar.label}
                              </span>
                              <span
                                className={`mt-0.5 text-[10px] ${
                                  on ? 'text-[#F6F5F1]/70' : 'text-[#8A877F]'
                                }`}
                              >
                                {ar.hint}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {!hasPackBundle && (
                      <div className="flex items-center justify-between border-y border-[#141413]/10 py-3.5">
                        <div>
                          <div className="text-sm font-medium text-[#141413]">Jumlah video</div>
                          <div className="font-mono-tabular text-xs text-[#8A877F]">
                            {draftDuration} detik · {formatIdrShort(draftService.pricesIdr[draftDuration])} · 1 hari jadi · 1x revisi
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            aria-label="Kurangi jumlah"
                            onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#141413]/15 text-[#141413] hover:bg-[#F6F5F1]"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="font-mono-tabular w-6 text-center text-sm font-medium">
                            {draftQty}
                          </span>
                          <button
                            type="button"
                            aria-label="Tambah jumlah"
                            onClick={() => setDraftQty((q) => Math.min(MAX_ITEM_QUANTITY, q + 1))}
                            className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#141413] text-[#F6F5F1] hover:bg-[#2A2A27]"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}

                    {hasPackBundle && (
                      <div className="space-y-2.5 rounded-[14px] border border-[#141413]/10 bg-[#F6F5F1] p-3.5 sm:p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                          <span>
                            Isi Paket ({packItems.length}/{MAX_LINE_ITEMS})
                          </span>
                          <button
                            type="button"
                            onClick={handleAddDraftToBundle}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[#141413]/20 bg-white px-2.5 py-1 text-[11px] font-medium text-[#141413] hover:bg-[#ECEAE3]"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            <span>
                              Tambah {draftStyle.label} ({draftDuration}d ·{' '}
                              {formatIdrShort(draftService.pricesIdr[draftDuration])})
                            </span>
                          </button>
                        </div>
                        <ul className="divide-y divide-[#141413]/8 text-xs">
                          {packItems.map((slot) => {
                            const s = getServiceById(slot.serviceId)!;
                            const st = getStyleById(s, slot.styleId);
                            const slotSubtotal = s.pricesIdr[slot.durationSec] * slot.quantity;
                            return (
                              <li
                                key={slot.slotKey}
                                className="flex items-center justify-between gap-2 py-2"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-[#141413]">
                                    {s.name} · {st?.label}
                                  </div>
                                  <div className="font-mono-tabular text-[11px] text-[#8A877F]">
                                    {slot.durationSec} detik · {slot.aspectRatio} ·{' '}
                                    {formatIdr(slotSubtotal)}
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    aria-label="Kurangi"
                                    onClick={() => onUpdateQty(slot.slotKey, -1)}
                                    className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-white"
                                  >
                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <span className="font-mono-tabular w-4 text-center">
                                    {slot.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label="Tambah"
                                    onClick={() => onUpdateQty(slot.slotKey, 1)}
                                    className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#141413] text-[#F6F5F1]"
                                  >
                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Hapus"
                                    onClick={() => onRemoveSlot(slot.slotKey)}
                                    className="p-1 text-[#8A877F] hover:text-[#B91C1C]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    <div>
                      <button
                        type="button"
                        onClick={() => setAddonsOpen((v) => !v)}
                        aria-expanded={addonsOpen}
                        className="flex w-full items-center justify-between text-xs text-[#5F5D57] hover:text-[#141413]"
                      >
                        <span>
                          Tambahan opsional
                          {selectedAddonIds.length > 0 ? ` (${selectedAddonIds.length})` : ''}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${addonsOpen ? 'rotate-180' : ''}`}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </button>
                      {addonsOpen && (
                        <div className="mt-2.5 space-y-1.5">
                          {ORDER_ADDONS.map((addon) => (
                            <label
                              key={addon.id}
                              className="flex cursor-pointer items-center justify-between rounded-[10px] border border-[#141413]/10 px-3 py-2 text-xs"
                            >
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={selectedAddonIds.includes(addon.id)}
                                  onChange={() => handleToggleAddon(addon.id)}
                                  className="accent-[#141413]"
                                />
                                <span>{addon.label}</span>
                              </span>
                              <span className="font-mono-tabular text-[#5F5D57]">
                                +{formatIdrShort(addon.priceIdr)}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 pt-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm text-[#8A877F]">Total</span>
                      <span className="font-editorial font-mono-tabular text-3xl text-[#141413]">
                        {formatIdr(totalIdr)}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setModalStep('brief')}
                        className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[#141413] text-sm font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27]"
                      >
                        Lanjut isi brief
                      </button>
                      {!hasPackBundle && (
                        <button
                          type="button"
                          onClick={handleAddDraftToBundle}
                          className="inline-flex h-10 w-full items-center justify-center rounded-[10px] border border-[#141413]/15 text-xs text-[#141413] hover:bg-[#F6F5F1]"
                        >
                          Simpan ke paket &amp; tambah video lain
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {modalStep === 'brief' && !user && (
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={() => setModalStep('detail')}
                      className="inline-flex items-center gap-1 text-xs text-[#8A877F] hover:text-[#141413]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kembali</span>
                    </button>

                    <div className="mt-8 flex h-11 w-11 items-center justify-center rounded-full bg-[#ECEAE3] text-[#141413]">
                      <Lock className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </div>

                    <h3 className="font-editorial mt-5 text-3xl text-[#141413]">
                      Masuk dulu sebelum pesan
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5F5D57]">
                      Semua pesanan, status 24 jam, dan hak ulasan bintang tersimpan aman di akunmu.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onRequireAuth(
                          'register',
                          'Daftar akun dulu untuk melanjutkan pemesanan.',
                        )
                      }
                      className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#141413] text-sm font-medium text-[#F6F5F1] hover:bg-[#2A2A27]"
                    >
                      Daftar Akun Baru
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onRequireAuth(
                          'login',
                          'Masuk ke akunmu untuk melanjutkan pemesanan.',
                        )
                      }
                      className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#141413]/20 text-xs font-medium text-[#141413] hover:bg-[#F6F5F1]"
                    >
                      Sudah punya akun? Masuk
                    </button>
                  </div>
                </div>
              )}

              {modalStep === 'brief' && user && (
                <form onSubmit={handleCreateOrder} noValidate className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setModalStep('detail')}
                    className="inline-flex items-center gap-1 text-xs text-[#8A877F] hover:text-[#141413]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kembali</span>
                  </button>

                  <h3 className="font-editorial text-3xl text-[#141413]">Brief &amp; Pembayaran</h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="m-name" className="block text-xs text-[#5F5D57]">
                        Nama / Brand
                      </label>
                      <input
                        id="m-name"
                        type="text"
                        required
                        autoComplete="name"
                        maxLength={80}
                        placeholder="Nadia Skincare…"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1]/60 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="m-email" className="block text-xs text-[#5F5D57]">
                        Email Invoice &amp; Google Drive
                      </label>
                      <input
                        id="m-email"
                        type="email"
                        required
                        autoComplete="email"
                        spellCheck={false}
                        maxLength={120}
                        placeholder="nama@gmail.com…"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1]/60 px-3 text-sm"
                      />
                      <p className="mt-1 text-[10px] leading-snug text-[#8A877F]">
                        Pastikan email aktif &amp; benar untuk notifikasi selesai serta akses Google Drive hasil video.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="m-wa" className="block text-xs text-[#5F5D57]">
                        WhatsApp
                      </label>
                      <input
                        id="m-wa"
                        type="tel"
                        inputMode="tel"
                        required
                        autoComplete="tel"
                        spellCheck={false}
                        maxLength={20}
                        placeholder="081234567890…"
                        value={customerWhatsapp}
                        onChange={(e) => setCustomerWhatsapp(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1]/60 px-3 font-mono-tabular text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="m-ref" className="block text-xs text-[#5F5D57]">
                        Link Referensi (Opsional)
                      </label>
                      <input
                        id="m-ref"
                        type="url"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={400}
                        placeholder="https://drive.google.com/…"
                        value={referenceUrl}
                        onChange={(e) => setReferenceUrl(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1]/60 px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="m-brief" className="block text-xs text-[#5F5D57]">
                      Brief Singkat
                    </label>
                    <textarea
                      id="m-brief"
                      rows={3}
                      required
                      maxLength={1500}
                      placeholder="Produk, gaya bicara, atau karakter pengganti…"
                      value={brief}
                      onChange={(e) => setBrief(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1]/60 p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="m-voucher" className="block text-xs text-[#5F5D57]">
                      Kode Voucher Promo (Opsional)
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="relative flex-1">
                        <Tag
                          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]"
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                        <input
                          id="m-voucher"
                          type="text"
                          maxLength={32}
                          placeholder="Contoh: SERUPAI10"
                          value={voucherCode}
                          onChange={(e) => {
                            const next = e.target.value.toUpperCase();
                            setVoucherCode(next);
                            if (appliedVoucher && next.trim() !== appliedVoucher.code) {
                              setAppliedVoucher(null);
                              setVoucherFeedback(null);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleRedeemVoucher();
                            }
                          }}
                          className="h-10 w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1]/60 pl-9 pr-3 font-mono-tabular text-sm uppercase"
                        />
                      </div>
                      {appliedVoucher ? (
                        <button
                          type="button"
                          onClick={handleClearVoucher}
                          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#141413]/18 bg-white px-3.5 text-xs font-medium text-[#5F5D57] transition-colors hover:bg-[#F6F5F1] hover:text-[#141413]"
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={voucherLoading || !voucherCode.trim()}
                          onClick={() => void handleRedeemVoucher()}
                          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27] disabled:opacity-45"
                        >
                          {voucherLoading ? 'Mengecek…' : 'Tukar'}
                        </button>
                      )}
                    </div>

                    {voucherFeedback && (
                      <div
                        role={voucherFeedback.type === 'error' ? 'alert' : 'status'}
                        className={`mt-2 flex items-center gap-1.5 rounded-[10px] border px-3 py-2 text-[11px] font-medium ${
                          voucherFeedback.type === 'ok'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {voucherFeedback.type === 'ok' && (
                          <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        )}
                        <span>{voucherFeedback.message}</span>
                      </div>
                    )}
                  </div>

                  {appliedVoucher && (
                    <div className="rounded-xl border border-[#141413]/10 bg-[#F6F5F1] px-3.5 py-2.5 text-xs">
                      <div className="flex items-center justify-between text-[#5F5D57]">
                        <span>Subtotal</span>
                        <span className="font-mono-tabular line-through">{formatIdr(totalIdr)}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-emerald-700">
                        <span>Voucher {appliedVoucher.code} (-{appliedVoucher.discountPercent}%)</span>
                        <span className="font-mono-tabular font-medium">
                          -{formatIdr(voucherDiscountIdr)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between border-t border-[#141413]/10 pt-1.5 font-medium text-[#141413]">
                        <span>Total Bayar</span>
                        <span className="font-mono-tabular text-sm">{formatIdr(payableTotalIdr)}</span>
                      </div>
                    </div>
                  )}

                  {turnstileSiteKey && (
                    <TurnstileWidget
                      siteKey={turnstileSiteKey}
                      action="checkout"
                      theme="light"
                      resetKey={turnstileResetKey}
                      onToken={setTurnstileToken}
                    />
                  )}

                  {formError && (
                    <div role="alert" className="text-xs text-[#B91C1C]">
                      {formError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#141413] text-sm font-medium text-[#F6F5F1] hover:bg-[#2A2A27] disabled:opacity-50"
                  >
                    {isSubmitting
                      ? 'Membuat Invoice…'
                      : `Lanjut Bayar ${formatIdr(payableTotalIdr)}`}
                  </button>
                </form>
              )}

              {modalStep === 'pass' && activeOrder && (
                <div>
                  <h3 className="font-editorial text-3xl text-[#141413]">Production Pass</h3>

                  {(activeOrder.status === 'PAID' || activeOrder.status === 'IN_PRODUCTION') && (
                    <StudioClockBadge
                      orderCode={activeOrder.orderCode}
                      status={activeOrder.status}
                    />
                  )}

                  {activeOrder.status === 'DELIVERED' && (
                    <div className="mt-5 rounded-[16px] border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
                      <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-emerald-700">
                        Pesanan Selesai
                      </div>
                      <div className="font-editorial mt-0.5 text-2xl leading-tight text-emerald-950">
                        Hasil video kamu sudah siap!
                      </div>
                      <p className="mt-1 text-[11px] text-emerald-800">
                        Link Google Drive juga tersimpan di menu <strong>Riwayat Pesanan</strong>.
                      </p>
                    </div>
                  )}

                  <div className="mt-4 space-y-3 rounded-2xl border border-[#141413]/10 bg-[#F6F5F1] p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8A877F]">Status</span>
                      <span className="font-medium text-[#141413]">
                        {activeOrder.status === 'DELIVERED'
                          ? 'Selesai · Video Siap'
                          : activeOrder.status === 'IN_PRODUCTION'
                            ? 'Sedang Diproduksi · 1 Hari'
                            : activeOrder.status === 'PAID'
                              ? 'Lunas · Pengerjaan 1 Hari'
                              : activeOrder.status === 'EXPIRED'
                                ? 'Dibatalkan Otomatis (15 Menit)'
                                : 'Menunggu Pembayaran'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#141413]/8 pt-2.5">
                      <span className="text-[#8A877F]">Kode Order</span>
                      <span className="flex items-center gap-1.5 font-mono-tabular font-medium">
                        <span translate="no">{activeOrder.orderCode}</span>
                        <button
                          type="button"
                          aria-label="Salin kode order"
                          onClick={() => copyOrderCode(activeOrder.orderCode)}
                          className="text-[#8A877F] hover:text-[#141413]"
                        >
                          {copiedCode ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#141413]/8 pt-2.5">
                      <span className="text-[#8A877F]">Paket</span>
                      <span className="max-w-[65%] truncate text-right font-medium text-[#141413]">
                        {activeOrder.serviceSummary}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#141413]/8 pt-2.5">
                      <span className="text-[#8A877F]">Revisi</span>
                      <span className="font-medium text-[#141413]">Termasuk 1x revisi</span>
                    </div>

                    <div className="flex items-center justify-between border-t border-dashed border-[#141413]/15 pt-3">
                      <div className="font-editorial font-mono-tabular text-2xl text-[#141413]">
                        {formatIdr(activeOrder.totalIdr)}
                      </div>
                      <MinimalBarcode seed={activeOrder.orderCode} />
                    </div>
                  </div>

                  {passNotice && (
                    <div aria-live="polite" className="mt-3 text-xs text-[#141413]">
                      {passNotice}
                    </div>
                  )}

                  <div className="mt-5 flex flex-col gap-2">
                    {activeOrder.status === 'PENDING_PAYMENT' &&
                      isSafeXenditCheckoutUrl(activeOrder.paymentUrl ?? activeOrder.midtransRedirectUrl ?? activeOrder.xenditInvoiceUrl) && (
                        <a
                          href={activeOrder.paymentUrl ?? activeOrder.midtransRedirectUrl ?? activeOrder.xenditInvoiceUrl ?? '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#141413] text-sm font-medium text-[#F6F5F1] hover:bg-[#2A2A27]"
                        >
                          <span>
                            {activeOrder.paymentProvider?.startsWith('midtrans')
                              ? 'Lanjutkan Pembayaran (Midtrans)'
                              : 'Lanjutkan Pembayaran'}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}

                    {activeOrder.deliveryUrl && (
                      <a
                        href={activeOrder.deliveryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-emerald-700 text-xs font-medium text-white hover:bg-emerald-600"
                      >
                        <span>Buka Hasil Video</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}

                    {activeOrder.status === 'PENDING_PAYMENT' &&
                      activeOrder.paymentMode === 'sandbox_demo' && (
                        <button
                          type="button"
                          onClick={() => setModalStep('sandbox')}
                          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#141413] text-sm font-medium text-[#F6F5F1] hover:bg-[#2A2A27]"
                        >
                          Bayar Sekarang (Simulasi)
                        </button>
                      )}

                    {activeOrder.canSubmitReview && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalOpen(false);
                          onJumpToReviewForm(activeOrder.orderCode);
                        }}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#141413] text-sm font-medium text-[#F6F5F1] hover:bg-[#2A2A27]"
                      >
                        <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                        <span>Beri Ulasan Bintang</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleRefresh}
                      disabled={isRefreshing}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#141413]/15 text-xs text-[#141413] hover:bg-[#F6F5F1]"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Perbarui Status</span>
                    </button>
                  </div>
                </div>
              )}

              {modalStep === 'sandbox' && activeOrder && (
                <div>
                  <button
                    type="button"
                    onClick={() => setModalStep('pass')}
                    className="inline-flex items-center gap-1 text-xs text-[#8A877F] hover:text-[#141413]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kembali</span>
                  </button>

                  <div className="mt-4 font-mono-tabular text-[11px] text-[#8A877F]">
                    Simulasi Pembayaran
                  </div>
                  <h3 className="font-editorial font-mono-tabular text-4xl text-[#141413]">
                    {formatIdr(activeOrder.totalIdr)}
                  </h3>

                  <div className="mt-5 space-y-2">
                    {[
                      { id: 'QRIS', label: 'QRIS (GoPay, OVO, DANA, ShopeePay)' },
                      { id: 'VA_BCA', label: 'BCA Virtual Account' },
                      { id: 'VA_MANDIRI', label: 'Mandiri Virtual Account' },
                    ].map((m) => (
                      <label
                        key={m.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-xs ${
                          sandboxMethod === m.id
                            ? 'border-[#141413] bg-[#F6F5F1]'
                            : 'border-[#141413]/12 text-[#5F5D57]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="sandboxMethod"
                          checked={sandboxMethod === m.id}
                          onChange={() => setSandboxMethod(m.id)}
                          className="accent-[#141413]"
                        />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isSimulatingPay}
                    onClick={handleSimulatePay}
                    className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#141413] text-sm font-medium text-[#F6F5F1] hover:bg-[#2A2A27] disabled:opacity-50"
                  >
                    {isSimulatingPay ? 'Memverifikasi…' : 'Konfirmasi Pembayaran'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
