import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Check, Lock, Plus, Star } from 'lucide-react';
import { SERVICE_CATALOG, formatIdr, type ServiceId } from '../../shared/catalog';
import {
  fetchReviews,
  submitVerifiedReview,
  type AuthUserDto,
  type OrderReceiptDto,
  type PublicReviewDto,
  type ReviewStatsDto,
} from '../lib/api';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export interface ForceOpenReviewSignal {
  nonce: number;
  orderCode?: string;
}

interface ReviewsAndTrackerProps {
  user: AuthUserDto | null;
  csrfToken: string | null;
  userOrders: OrderReceiptDto[];
  onOpenAuth: (mode: 'login' | 'register', contextMessage?: string) => void;
  onOpenHistory: () => void;
  onRefreshOrders: () => Promise<OrderReceiptDto[]>;
  onPayOrderShortcut: (order: OrderReceiptDto) => void;
  forceOpenReviewSignal: ForceOpenReviewSignal | null;
  reviewsRefreshSignal?: number;
}

const DEFAULT_STATS: ReviewStatsDto = {
  averageRating: 0,
  totalReviews: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

const RATING_LEVELS: readonly (5 | 4 | 3 | 2 | 1)[] = [5, 4, 3, 2, 1];

function formatProductLines(serviceSummary: string): string[] {
  return serviceSummary
    .split(/\s*\+\s*/)
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return '';
      return trimmed
        .replace(/Video Kreator \(UGC\)\s*\(([^)]+)\)/i, 'Video Kreator (UGC) — $1')
        .replace(/Animasi Iklan \(Motion Graphics\)\s*\(([^)]+)\)/i, 'Animasi Iklan (Motion Graphics) — $1')
        .replace(/Ganti Karakter \(Motion Control\)\s*\(([^)]+)\)/i, 'Ganti Karakter (Motion Control) — $1')
        .replace(/UGC Realistic AI\s*\(([^)]+)\)/i, 'Video Kreator (UGC) — $1')
        .replace(/Motion Graphics\s*\(([^)]+)\)/i, 'Animasi Iklan (Motion Graphics) — $1')
        .replace(/Motion Control\s*\(([^)]+)\)/i, 'Ganti Karakter (Motion Control) — $1');
    })
    .filter(Boolean);
}

function splitAuthorName(raw: string): { author: string; role: string | null } {
  const parts = raw.split(/\s+[—–-]\s+/);
  if (parts.length >= 2) {
    return { author: parts[0].trim(), role: parts.slice(1).join(' — ').trim() };
  }
  return { author: raw.trim(), role: null };
}

function QuietStars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${cls} ${
            n <= rating ? 'fill-[#141413] text-[#141413]' : 'text-[#141413]/20'
          }`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function ReviewsAndTracker({
  user,
  csrfToken,
  userOrders,
  onOpenAuth,
  onOpenHistory,
  onRefreshOrders,
  onPayOrderShortcut,
  forceOpenReviewSignal,
  reviewsRefreshSignal = 0,
}: ReviewsAndTrackerProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const ratingDisplayRef = useRef<HTMLSpanElement | null>(null);
  const [filter, setFilter] = useState<'all' | ServiceId>('all');
  const [reviews, setReviews] = useState<PublicReviewDto[]>([]);
  const [stats, setStats] = useState<ReviewStatsDto>(DEFAULT_STATS);
  const [panelOpen, setPanelOpen] = useState(false);

  const [selectedServiceId, setSelectedServiceId] = useState<ServiceId | ''>('');
  const [selectedOrderCode, setSelectedOrderCode] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const eligibleOrders = useMemo(
    () => userOrders.filter((o) => o.canSubmitReview),
    [userOrders],
  );
  const pendingOrders = useMemo(
    () => userOrders.filter((o) => o.status === 'PENDING_PAYMENT'),
    [userOrders],
  );

  // Per-product purchase eligibility across all 3 studio services
  const productAvailability = useMemo(() => {
    return SERVICE_CATALOG.map((svc) => {
      const matchingEligible = eligibleOrders.filter((o) =>
        o.items.some((item) => item.serviceId === svc.id),
      );
      const matchingReviewed = userOrders.filter(
        (o) => o.reviewSubmitted && o.items.some((item) => item.serviceId === svc.id),
      );
      const matchingPending = pendingOrders.filter((o) =>
        o.items.some((item) => item.serviceId === svc.id),
      );

      let status: 'eligible' | 'reviewed' | 'pending' | 'not_purchased' = 'not_purchased';
      if (matchingEligible.length > 0) status = 'eligible';
      else if (matchingPending.length > 0) status = 'pending';
      else if (matchingReviewed.length > 0) status = 'reviewed';

      const latestItem = matchingEligible[0]?.items.find((i) => i.serviceId === svc.id);
      return {
        service: svc,
        status,
        eligibleOrders: matchingEligible,
        pendingOrder: matchingPending[0] ?? null,
        hint: latestItem ? `${latestItem.styleLabel} ${latestItem.durationSec}d` : null,
      };
    });
  }, [eligibleOrders, pendingOrders, userOrders]);

  const activeProductEntry = useMemo(
    () => productAvailability.find((p) => p.service.id === selectedServiceId) ?? null,
    [productAvailability, selectedServiceId],
  );

  const loadReviews = useCallback(async (svc: 'all' | ServiceId) => {
    try {
      const data = await fetchReviews(svc);
      setReviews(data.reviews);
      setStats(data.stats);
    } catch {
      // keep existing
    }
  }, []);

  useEffect(() => {
    void loadReviews(filter);
  }, [filter, loadReviews, reviewsRefreshSignal]);

  useEffect(() => {
    if (!forceOpenReviewSignal) return;
    setPanelOpen(true);
    if (forceOpenReviewSignal.orderCode) {
      const targetOrder = eligibleOrders.find(
        (o) => o.orderCode === forceOpenReviewSignal.orderCode,
      );
      if (targetOrder && targetOrder.items[0]) {
        setSelectedServiceId(targetOrder.items[0].serviceId);
        setSelectedOrderCode(targetOrder.orderCode);
      }
    }
  }, [forceOpenReviewSignal, eligibleOrders]);

  useEffect(() => {
    if (user && !displayName) {
      setDisplayName(user.name);
    }
  }, [user, displayName]);

  // Auto-select first purchased eligible product when available
  useEffect(() => {
    const unlocked = productAvailability.filter((p) => p.status === 'eligible');
    if (unlocked.length === 0) {
      setSelectedServiceId('');
      setSelectedOrderCode('');
      return;
    }
    const existing = unlocked.find((p) => p.service.id === selectedServiceId);
    const chosen = existing ?? unlocked[0];
    if (chosen.service.id !== selectedServiceId) {
      setSelectedServiceId(chosen.service.id);
    }
    const validOrder = chosen.eligibleOrders.some((o) => o.orderCode === selectedOrderCode);
    if (!validOrder) {
      setSelectedOrderCode(chosen.eligibleOrders[0]?.orderCode ?? '');
    }
  }, [productAvailability, selectedServiceId, selectedOrderCode]);

  // Subtle count-up on aggregate rating + quiet staggered ledger entrance
  useGSAP(
    () => {
      if (stats.totalReviews > 0 && ratingDisplayRef.current) {
        const counter = { val: 0 };
        const el = ratingDisplayRef.current;
        gsap.to(counter, {
          val: stats.averageRating,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = counter.val.toFixed(1);
          },
        });
      }

      gsap.from('.review-ledger-row', {
        y: 18,
        opacity: 0,
        duration: 0.5,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.reviews-ledger',
          start: 'top 92%',
          once: true,
        },
      });
    },
    { scope: sectionRef, dependencies: [reviews.length, stats.averageRating], revertOnUpdate: true },
  );

  const handleSelectProduct = (serviceId: ServiceId) => {
    const entry = productAvailability.find((p) => p.service.id === serviceId);
    if (!entry || entry.status !== 'eligible') return;
    setSelectedServiceId(serviceId);
    setSelectedOrderCode(entry.eligibleOrders[0]?.orderCode ?? '');
    setReviewError(null);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !csrfToken || !selectedOrderCode || !selectedServiceId) return;
    setReviewError(null);
    setReviewSuccess(null);
    setIsSubmittingReview(true);
    try {
      const res = await submitVerifiedReview(
        {
          orderCode: selectedOrderCode,
          serviceId: selectedServiceId,
          rating,
          displayName,
          comment,
        },
        csrfToken,
      );
      setStats(res.stats);
      setFilter('all');
      await Promise.all([loadReviews('all'), onRefreshOrders()]);
      setComment('');
      setReviewSuccess('Ulasan terverifikasimu sudah diterbitkan.');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const hasAnyEligible = eligibleOrders.length > 0;

  return (
    <section
      id="ulasan"
      ref={sectionRef}
      className="scroll-mt-20 border-t border-[#141413]/10 bg-[#F6F5F1] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* LEFT RAIL (4 cols, sticky): Editorial Rating Summary + Architectural Tambah Ulasan CTA */}
          <aside className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <h2 className="font-editorial text-4xl leading-none tracking-[-0.02em] text-[#141413] sm:text-5xl">
              Ulasan
            </h2>

            <div className="mt-7 flex items-baseline gap-3">
              <span
                ref={ratingDisplayRef}
                className="font-editorial font-mono-tabular text-6xl leading-none text-[#141413] sm:text-7xl"
              >
                {stats.totalReviews > 0 ? stats.averageRating.toFixed(1) : '—'}
              </span>
              <span className="font-mono-tabular text-sm text-[#8A877F]">/ 5</span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <QuietStars rating={Math.round(stats.averageRating)} size="md" />
              <span className="text-xs text-[#5F5D57]">
                {stats.totalReviews} pembeli terverifikasi
              </span>
            </div>

            {/* Quiet 5-to-1 rating distribution meter */}
            <div className="mt-7 space-y-2 border-t border-[#141413]/10 pt-6">
              {RATING_LEVELS.map((lvl) => {
                const count = stats.distribution[lvl] ?? 0;
                const pct = stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;
                return (
                  <div key={lvl} className="grid grid-cols-[20px_1fr_24px] items-center gap-3 text-xs">
                    <span className="font-mono-tabular text-[#5F5D57]">{lvl}</span>
                    <div className="h-[2px] w-full overflow-hidden bg-[#141413]/10">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#141413] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                    </div>
                    <span className="font-mono-tabular text-right text-[#8A877F]">{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Intentional Architectural Primary Trigger: Compact Auto-Width Tambah Ulasan + Riwayat */}
            <div className="mt-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPanelOpen((v) => !v)}
                  aria-expanded={panelOpen}
                  className="inline-flex h-10 items-center gap-2.5 rounded-[10px] bg-[#141413] px-5 text-xs font-medium text-[#F6F5F1] transition-colors duration-200 hover:bg-[#262421] active:scale-[0.98]"
                >
                  <Plus
                    className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      panelOpen ? 'rotate-45' : ''
                    }`}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <span>{panelOpen ? 'Tutup Form' : 'Tambah Ulasan'}</span>
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={onOpenHistory}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#141413]/18 bg-white px-4 text-xs font-medium text-[#141413] transition-colors hover:bg-[#ECEAE3]"
                  >
                    <span>Riwayat Pesanan</span>
                    <span className="font-mono-tabular text-[11px] text-[#8A877F]">
                      ({userOrders.length})
                    </span>
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-xs text-[#8A877F]">
                Hanya produk yang pernah kamu beli yang bisa diulas
              </p>
            </div>
          </aside>

          {/* RIGHT COLUMN (8 cols): Filter Bar + Product-Gated Composer + Non-Slop Editorial Ledger */}
          <div className="lg:col-span-8">
            {/* Compact filter tabs (2x2 clean grid on mobile -> single row on desktop; zero scrollbar) */}
            <div className="border-b border-[#141413]/12 pb-4">
              <div
                role="tablist"
                aria-label="Filter ulasan berdasarkan produk"
                className="grid grid-cols-2 gap-1 rounded-[10px] border border-[#141413]/10 bg-[#ECEAE3]/55 p-1 sm:inline-flex sm:w-auto sm:items-center"
              >
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'ugc', label: 'Video Kreator' },
                    { id: 'motion_graphics', label: 'Animasi Iklan' },
                    { id: 'motion_control', label: 'Ganti Karakter' },
                  ] as const
                ).map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setFilter(tab.id)}
                      className={`rounded-[7px] px-3 py-1.5 text-center text-xs whitespace-nowrap sm:text-[13px] ${
                        active
                          ? 'bg-[#141413] font-medium text-[#F6F5F1]'
                          : 'text-[#5F5D57] hover:bg-white/80 hover:text-[#141413]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expandable Tambah Ulasan Composer (Strictly Product-Purchased Gated) */}
            <div id="lacak-order" className="scroll-mt-24">
              {panelOpen && (
                <div className="animate-modal-rise mt-6 rounded-[16px] border border-[#141413]/10 bg-white p-6 sm:p-7">
                  {!user ? (
                    <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3.5">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#ECEAE3] text-[#141413]">
                          <Lock className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        </span>
                        <div>
                          <h3 className="text-base font-medium text-[#141413]">
                            Masuk untuk menambah ulasan
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#5F5D57]">
                            Ulasan hanya terbuka untuk produk yang sudah kamu beli dan lunas di
                            akunmu.
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAuth('login', 'Masuk ke akun yang kamu pakai saat memesan video.')
                          }
                          className="inline-flex h-10 items-center rounded-[10px] bg-[#141413] px-5 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#262421]"
                        >
                          Masuk
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAuth('register', 'Buat akun baru lalu pesan video untuk mengulas.')
                          }
                          className="inline-flex h-10 items-center rounded-[10px] border border-[#141413]/18 px-5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#F6F5F1]"
                        >
                          Daftar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* 3-Product Purchase Matrix (Shows Unlocked vs Locked Products!) */}
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-sm font-medium text-[#141413]">
                            Pilih produk yang pernah kamu beli
                          </h3>
                          <span className="text-xs text-[#8A877F]">{user.name}</span>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          {productAvailability.map((entry) => {
                            const isEligible = entry.status === 'eligible';
                            const isSelected = selectedServiceId === entry.service.id && isEligible;
                            return (
                              <button
                                key={entry.service.id}
                                type="button"
                                disabled={!isEligible}
                                onClick={() => handleSelectProduct(entry.service.id)}
                                className={`flex flex-col items-start justify-between rounded-[12px] border p-3.5 text-left transition-colors duration-200 ${
                                  isSelected
                                    ? 'border-[#141413] bg-[#F6F5F1]'
                                    : isEligible
                                      ? 'border-[#141413]/15 bg-white hover:border-[#141413]/40'
                                      : 'cursor-not-allowed border-[#141413]/8 bg-[#F6F5F1]/45 opacity-55'
                                }`}
                              >
                                <div className="flex w-full items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-[#141413]">
                                    {entry.service.name}
                                  </span>
                                  {entry.status === 'reviewed' ? (
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0 text-[#141413]"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                  ) : !isEligible ? (
                                    <Lock
                                      className="h-3.5 w-3.5 shrink-0 text-[#8A877F]"
                                      strokeWidth={1.5}
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                </div>
                                <span className="mt-1.5 font-mono-tabular text-[11px] text-[#5F5D57]">
                                  {entry.status === 'eligible'
                                    ? entry.hint ?? 'Siap diulas'
                                    : entry.status === 'reviewed'
                                      ? 'Sudah diulas'
                                      : entry.status === 'pending'
                                        ? 'Menunggu pembayaran'
                                        : 'Belum pernah dibeli'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {hasAnyEligible && activeProductEntry ? (
                        <form onSubmit={handleSubmitReview} className="space-y-4 border-t border-[#141413]/10 pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div
                              role="radiogroup"
                              aria-label="Pilih rating bintang 1 sampai 5"
                              className="flex items-center gap-1"
                            >
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  role="radio"
                                  aria-checked={rating === star}
                                  aria-label={`${star} bintang`}
                                  onMouseEnter={() => setHoverRating(star)}
                                  onMouseLeave={() => setHoverRating(null)}
                                  onClick={() => setRating(star)}
                                  className="p-0.5"
                                >
                                  <Star
                                    className={`h-5 w-5 ${
                                      star <= (hoverRating ?? rating)
                                        ? 'fill-[#141413] text-[#141413]'
                                        : 'text-[#141413]/20'
                                    }`}
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                  />
                                </button>
                              ))}
                              <span className="ml-2 font-mono-tabular text-xs text-[#5F5D57]">
                                {rating}/5
                              </span>
                            </div>

                            {activeProductEntry.eligibleOrders.length === 1 ? (
                              <span
                                translate="no"
                                className="font-mono-tabular text-xs text-[#5F5D57]"
                              >
                                {activeProductEntry.eligibleOrders[0].orderCode}
                              </span>
                            ) : (
                              <select
                                aria-label="Pilih pesanan yang akan diulas"
                                value={selectedOrderCode}
                                onChange={(e) => setSelectedOrderCode(e.target.value)}
                                className="h-8 rounded-[8px] border border-[#141413]/15 bg-[#F6F5F1] px-2.5 font-mono-tabular text-xs text-[#141413]"
                              >
                                {activeProductEntry.eligibleOrders.map((ord) => (
                                  <option key={ord.orderCode} value={ord.orderCode}>
                                    {ord.orderCode}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                            <div className="sm:col-span-5">
                              <label htmlFor="review-display-name" className="block text-xs text-[#5F5D57]">
                                Nama tampilan
                              </label>
                              <input
                                id="review-display-name"
                                type="text"
                                required
                                maxLength={50}
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                className="mt-1 h-10 w-full rounded-[10px] border border-[#141413]/15 bg-[#F6F5F1]/60 px-3 text-xs"
                              />
                            </div>
                            <div className="sm:col-span-7">
                              <label htmlFor="review-comment" className="block text-xs text-[#5F5D57]">
                                Ulasan untuk {activeProductEntry.service.name}
                              </label>
                              <input
                                id="review-comment"
                                type="text"
                                required
                                maxLength={600}
                                placeholder="Ceritakan hasil videonya"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                className="mt-1 h-10 w-full rounded-[10px] border border-[#141413]/15 bg-[#F6F5F1]/60 px-3 text-xs"
                              />
                            </div>
                          </div>

                          {reviewError && (
                            <div role="alert" className="text-xs text-[#B91C1C]">
                              {reviewError}
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={isSubmittingReview}
                            className="inline-flex h-10 items-center rounded-[10px] bg-[#141413] px-5 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#262421] disabled:opacity-50"
                          >
                            {isSubmittingReview ? 'Menerbitkan…' : 'Terbitkan Ulasan'}
                          </button>
                        </form>
                      ) : (
                        <div className="space-y-3 border-t border-[#141413]/10 pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <p className="text-xs text-[#5F5D57]">
                              {pendingOrders.length > 0
                                ? 'Selesaikan pembayaran di bawah agar produknya bisa diulas.'
                                : userOrders.length > 0
                                  ? 'Semua produk yang pernah kamu beli sudah diulas.'
                                  : 'Belum ada produk yang dibeli di akun ini.'}
                            </p>
                            <a
                              href="#harga"
                              className="inline-flex h-9 items-center rounded-[10px] bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1] hover:bg-[#262421]"
                            >
                              Lihat Harga
                            </a>
                          </div>

                          {pendingOrders.length > 0 && (
                            <ul className="divide-y divide-[#141413]/10 rounded-[12px] bg-[#F6F5F1] px-4 py-1 text-xs">
                              {pendingOrders.map((ord) => (
                                <li
                                  key={ord.orderCode}
                                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                                >
                                  <div>
                                    <span translate="no" className="font-mono-tabular font-medium">
                                      {ord.orderCode}
                                    </span>
                                    <span className="ml-2 text-[#5F5D57]">
                                      {formatIdr(ord.totalIdr)}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onPayOrderShortcut(ord)}
                                    className="rounded-[8px] bg-[#141413] px-3.5 py-1.5 text-[11px] font-medium text-[#F6F5F1] hover:bg-[#262421]"
                                  >
                                    Lanjutkan Bayar
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {reviewSuccess && (
                        <div aria-live="polite" className="text-xs font-medium text-[#141413]">
                          {reviewSuccess}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* UNIFORM EDITORIAL REVIEW LEDGER (Consistent Type Scale & Alignment Across All Reviews) */}
            {reviews.length === 0 ? (
              <div className="py-14 text-sm text-[#8A877F]">
                Belum ada ulasan terverifikasi pada kategori ini.
              </div>
            ) : (
              <div className="reviews-ledger divide-y divide-[#141413]/10">
                {reviews.map((rev) => {
                  const { author, role } = splitAuthorName(rev.displayName);
                  const productLines = formatProductLines(rev.serviceSummary);
                  return (
                    <article
                      key={rev.id}
                      className="review-ledger-row grid grid-cols-1 gap-4 py-7 md:grid-cols-[220px_1fr] md:gap-10"
                    >
                      {/* Left Dedicated Metadata Rail (Author + Purchased Products Never Collide!) */}
                      <div>
                        <QuietStars rating={rev.rating} />
                        <div className="mt-3 text-sm font-medium text-[#141413]">{author}</div>
                        {role && <div className="mt-0.5 text-xs text-[#8A877F]">{role}</div>}
                        <div className="mt-3 space-y-1 font-mono-tabular text-[11px] leading-snug text-[#5F5D57]">
                          {productLines.map((line, idx) => (
                            <div key={idx}>{line}</div>
                          ))}
                        </div>
                      </div>

                      {/* Right Clean Quote Column */}
                      <div className="flex flex-col justify-between">
                        <p className="max-w-[58ch] text-[15px] leading-[1.68] text-[#141413] break-words">
                          “{rev.comment}”
                        </p>
                        <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-[#8A877F]">
                          <Check className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                          <span>Pembeli terverifikasi</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
