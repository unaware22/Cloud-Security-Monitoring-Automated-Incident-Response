import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  RefreshCw,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { formatIdr, type ServiceId } from '../../shared/catalog';
import {
  submitVerifiedReview,
  type AuthUserDto,
  type OrderReceiptDto,
} from '../lib/api';
import { useBodyScrollLock } from '../lib/scrollLock';
import { StudioClockBadge } from './StudioClockBadge';

interface OrderHistoryModalProps {
  open: boolean;
  user: AuthUserDto | null;
  csrfToken: string | null;
  orders: OrderReceiptDto[];
  onClose: () => void;
  onRefreshOrders: () => Promise<OrderReceiptDto[]>;
  onPayOrder: (order: OrderReceiptDto) => void;
  onReviewSubmitted: () => void;
}

type HistoryFilter = 'all' | 'pending' | 'success' | 'cancelled';

function fmtDateId(iso: string | null | undefined): string {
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

function getOrderExpiryMs(order: OrderReceiptDto): number {
  if (order.expiresAt) {
    const t = Date.parse(order.expiresAt);
    if (Number.isFinite(t)) return t;
  }
  const created = Date.parse(order.createdAt);
  return Number.isFinite(created) ? created + 15 * 60 * 1000 : Date.now();
}

function formatRemaining(msLeft: number): string {
  if (msLeft <= 0) return '0m 00d';
  const totalSec = Math.ceil(msLeft / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}m ${String(s).padStart(2, '0')}d`;
}

function statusMeta(status: OrderReceiptDto['status']): {
  label: string;
  pillClass: string;
} {
  switch (status) {
    case 'PENDING_PAYMENT':
      return {
        label: 'Menunggu Pembayaran',
        pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'PAID':
      return {
        label: 'Lunas · Menunggu Produksi',
        pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'IN_PRODUCTION':
      return {
        label: 'Sedang Diproduksi',
        pillClass: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    case 'DELIVERED':
      return {
        label: 'Sukses · Video Siap',
        pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'EXPIRED':
      return {
        label: 'Dibatalkan Otomatis (15 Menit)',
        pillClass: 'bg-rose-50 text-rose-800 border-rose-200',
      };
    case 'FAILED':
      return {
        label: 'Dibatalkan / Gagal',
        pillClass: 'bg-rose-50 text-rose-800 border-rose-200',
      };
  }
}

export function OrderHistoryModal({
  open,
  user,
  csrfToken,
  orders,
  onClose,
  onRefreshOrders,
  onPayOrder,
  onReviewSubmitted,
}: OrderHistoryModalProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);

  // Inline verified review composer per paid order
  const [reviewingOrderCode, setReviewingOrderCode] = useState<string | null>(null);
  const [reviewServiceId, setReviewServiceId] = useState<ServiceId>('ugc');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedDriveCode, setCopiedDriveCode] = useState<string | null>(null);

  const triggeredAutoExpireRef = useRef<Set<string>>(new Set());

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setReviewError(null);
    setNowMs(Date.now());
    void onRefreshOrders();
    const tickId = window.setInterval(() => setNowMs(Date.now()), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(tickId);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, onRefreshOrders]);

  useEffect(() => {
    if (user && !displayName) {
      setDisplayName(user.name);
    }
  }, [user, displayName]);

  // Auto-sync with server the instant any pending order hits the 15-minute expiry mark
  useEffect(() => {
    if (!open) return;
    const newlyExpired = orders.filter(
      (o) =>
        o.status === 'PENDING_PAYMENT' &&
        getOrderExpiryMs(o) <= nowMs &&
        !triggeredAutoExpireRef.current.has(o.orderCode),
    );
    if (newlyExpired.length === 0) return;
    for (const o of newlyExpired) triggeredAutoExpireRef.current.add(o.orderCode);
    void onRefreshOrders();
  }, [open, orders, nowMs, onRefreshOrders]);

  const counts = useMemo(() => {
    let pending = 0;
    let success = 0;
    let cancelled = 0;
    for (const o of orders) {
      if (o.status === 'PENDING_PAYMENT' || o.status === 'PAID' || o.status === 'IN_PRODUCTION') {
        pending += 1;
      } else if (o.status === 'DELIVERED') {
        success += 1;
      } else {
        cancelled += 1;
      }
    }
    return { all: orders.length, pending, success, cancelled };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    if (filter === 'pending') {
      return orders.filter(
        (o) =>
          o.status === 'PENDING_PAYMENT' ||
          o.status === 'PAID' ||
          o.status === 'IN_PRODUCTION',
      );
    }
    if (filter === 'success') {
      return orders.filter((o) => o.status === 'DELIVERED');
    }
    return orders.filter((o) => o.status === 'EXPIRED' || o.status === 'FAILED');
  }, [orders, filter]);

  if (!open || !user) return null;

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshOrders();
    } finally {
      setRefreshing(false);
    }
  };

  const openReviewComposer = (order: OrderReceiptDto) => {
    setReviewingOrderCode(order.orderCode);
    setReviewServiceId(order.items[0]?.serviceId ?? 'ugc');
    setRating(5);
    setHoverRating(null);
    setDisplayName(user.name);
    setComment('');
    setReviewError(null);
    setNotice(null);
  };

  const handleSubmitOrderReview = async (e: React.FormEvent, order: OrderReceiptDto) => {
    e.preventDefault();
    if (!csrfToken) return;
    setReviewError(null);
    setSubmittingReview(true);
    try {
      await submitVerifiedReview(
        {
          orderCode: order.orderCode,
          serviceId: reviewServiceId,
          rating,
          displayName,
          comment,
        },
        csrfToken,
      );
      setReviewingOrderCode(null);
      setComment('');
      setNotice(`Ulasan bintang untuk ${order.orderCode} berhasil diterbitkan ke halaman Ulasan.`);
      await onRefreshOrders();
      onReviewSubmitted();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat pesanan akun"
      data-lenis-prevent
      style={{ overscrollBehavior: 'contain' }}
      className="fixed inset-0 z-[55] flex h-[100dvh] w-screen flex-col bg-[#F6F5F1] text-[#141413]"
    >
      {/* Full-Screen Sticky Top Header */}
      <div className="shrink-0 border-b border-[#141413]/10 bg-[#F6F5F1]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-start justify-between gap-4 px-5 py-4 sm:px-8 sm:py-6">
          <div>
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#8C6F3D]">
              Akun · {user.name} · {user.email}
            </div>
            <h2 className="font-editorial mt-1 text-3xl leading-none text-[#141413] sm:text-4xl">
              Riwayat Pesanan
            </h2>
            <p className="mt-1.5 text-xs text-[#5F5D57] sm:text-sm">
              Pantau status pembayaran, antrean produksi 24 jam, link Google Drive, dan ulasan terverifikasi. Pesanan belum dibayar dibatalkan otomatis setelah 15 menit.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              aria-label="Muat ulang riwayat pesanan"
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#141413]/12 bg-white px-3 text-xs font-medium text-[#141413] transition-colors hover:bg-[#ECEAE3] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup riwayat pesanan"
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#141413] px-3.5 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27]"
            >
              <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              <span className="hidden sm:inline">Tutup</span>
            </button>
          </div>
        </div>

        {/* Full-Width Filter Bar */}
        <div className="border-t border-[#141413]/10 bg-white/70">
          <div className="mx-auto w-full max-w-5xl px-5 py-3 sm:px-8">
            <div className="grid grid-cols-2 gap-1.5 sm:inline-flex sm:items-center">
              {(
                [
                  { id: 'all', label: `Semua (${counts.all})` },
                  { id: 'pending', label: `Menunggu (${counts.pending})` },
                  { id: 'success', label: `Sukses (${counts.success})` },
                  { id: 'cancelled', label: `Batal (${counts.cancelled})` },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-[9px] px-3.5 py-2 text-center text-xs transition-colors ${
                      active
                        ? 'bg-[#141413] font-medium text-[#F6F5F1]'
                        : 'text-[#5F5D57] hover:bg-[#ECEAE3]/70 hover:text-[#141413]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen Scrollable Order Content */}
      <div
        data-modal-scroll
        style={{ overscrollBehavior: 'contain' }}
        className="flex-1 overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-5xl space-y-4 px-5 py-6 sm:px-8 sm:py-8">
          {notice && (
            <div
              role="status"
              className="rounded-[12px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800"
            >
              {notice}
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[18px] border border-[#141413]/10 bg-white px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ECEAE3] text-[#141413]">
                <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-[#141413]">
                Belum ada pesanan pada kategori ini
              </p>
              <p className="mt-1 text-xs text-[#8A877F]">
                Pesanan yang kamu buat akan muncul otomatis di sini beserta status dan hak ulasannya.
              </p>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const meta = statusMeta(order.status);
              const isPending = order.status === 'PENDING_PAYMENT';
              const msLeft = isPending ? Math.max(0, getOrderExpiryMs(order) - nowMs) : 0;
              const isReviewFormOpen = reviewingOrderCode === order.orderCode;
              const uniqueServices = Array.from(
                new Map(order.items.map((it) => [it.serviceId, it.serviceName])).entries(),
              );

              return (
                <article
                  key={order.orderCode}
                  className="rounded-[18px] border border-[#141413]/10 bg-white p-4 shadow-[0_1px_2px_rgba(20,20,19,0.03)] sm:p-5"
                >
                  {/* Top Row: Code + Status + Price */}
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          translate="no"
                          className="font-mono-tabular text-xs font-semibold text-[#141413]"
                        >
                          {order.orderCode}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono-tabular text-[10px] font-medium ${meta.pillClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[#8A877F]">
                        {fmtDateId(order.createdAt)}
                        {order.paymentMethod ? ` · ${order.paymentMethod}` : ''}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-editorial font-mono-tabular text-2xl leading-none text-[#141413]">
                        {formatIdr(order.totalIdr)}
                      </div>
                      {order.voucherCode && (
                        <div className="mt-1 font-mono-tabular text-[10px] text-[#8C6F3D]">
                          Voucher {order.voucherCode}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Line Items */}
                  <ul className="mt-3.5 space-y-1.5 border-t border-[#141413]/8 pt-3 text-xs text-[#5F5D57]">
                    {order.items.map((item, idx) => (
                      <li key={`${order.orderCode}-${idx}`} className="flex items-baseline justify-between gap-3">
                        <span>
                          <span className="font-medium text-[#141413]">{item.serviceName}</span>
                          {' · '}
                          {item.styleLabel} ({item.durationSec}d
                          {item.aspectRatio ? `, ${item.aspectRatio}` : ''}) × {item.quantity}
                        </span>
                        <span className="shrink-0 font-mono-tabular text-[11px] text-[#8A877F]">
                          {formatIdr(item.lineTotalIdr)}
                        </span>
                      </li>
                    ))}
                    {order.addons.map((ad) => (
                      <li key={ad.id} className="flex items-baseline justify-between gap-3 text-[11px] text-[#8A877F]">
                        <span>+ {ad.label}</span>
                        <span className="font-mono-tabular">{formatIdr(ad.priceIdr)}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Animated Studio Clock when Paid / In Production */}
                  {(order.status === 'PAID' || order.status === 'IN_PRODUCTION') && (
                    <div className="mt-3.5">
                      <StudioClockBadge
                        orderCode={order.orderCode}
                        status={order.status}
                        compact
                      />
                    </div>
                  )}

                  {/* Delivered Google Drive Box */}
                  {order.status === 'DELIVERED' && order.deliveryUrl && (
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-emerald-200 bg-emerald-50/80 px-3.5 py-3">
                      <div className="min-w-0">
                        <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-emerald-700">
                          Hasil Video Siap · Google Drive
                        </div>
                        <div className="mt-0.5 truncate font-mono-tabular text-[11px] text-emerald-950">
                          {order.deliveryUrl}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(order.deliveryUrl ?? '');
                              setCopiedDriveCode(order.orderCode);
                              window.setTimeout(() => setCopiedDriveCode(null), 1800);
                            } catch {
                              /* ignore */
                            }
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-emerald-300 bg-white px-2.5 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100"
                        >
                          {copiedDriveCode === order.orderCode ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{copiedDriveCode === order.orderCode ? 'Tersalin' : 'Salin'}</span>
                        </button>
                        <a
                          href={order.deliveryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-emerald-700 px-3 text-[11px] font-medium text-white hover:bg-emerald-800"
                        >
                          <span>Buka Google Drive</span>
                          <ExternalLink className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Action Footer Row */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#141413]/8 pt-3.5">
                    {isPending ? (
                      <>
                        <div className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] text-amber-800">
                          <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                          <span>
                            {msLeft > 0
                              ? `Batal otomatis dalam ${formatRemaining(msLeft)}`
                              : 'Memproses pembatalan otomatis…'}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={msLeft <= 0}
                          onClick={() => {
                            onClose();
                            onPayOrder(order);
                          }}
                          className="inline-flex h-9 items-center rounded-[10px] bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27] disabled:opacity-45"
                        >
                          Lanjutkan Bayar
                        </button>
                      </>
                    ) : order.status === 'EXPIRED' || order.status === 'FAILED' ? (
                      <span className="text-[11px] text-[#8A877F]">
                        Pesanan dibatalkan karena melewati batas pembayaran 15 menit.
                      </span>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          {order.deliveryUrl && (
                            <a
                              href={order.deliveryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#141413]/15 bg-[#F6F5F1] px-3.5 text-xs font-medium text-[#141413] hover:bg-[#ECEAE3]"
                            >
                              <span>Buka Hasil Video</span>
                              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                            </a>
                          )}
                          {order.reviewSubmitted && (
                            <span className="inline-flex items-center gap-1 rounded-[8px] border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                              <Check className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" />
                              Sudah Diulas
                            </span>
                          )}
                        </div>

                        {order.status === 'DELIVERED' && order.canSubmitReview && (
                          <button
                            type="button"
                            onClick={() =>
                              isReviewFormOpen
                                ? setReviewingOrderCode(null)
                                : openReviewComposer(order)
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27]"
                          >
                            <Star className="h-3.5 w-3.5 fill-[#E8C784] text-[#E8C784]" strokeWidth={1.5} aria-hidden="true" />
                            <span>{isReviewFormOpen ? 'Tutup Form Ulasan' : 'Beri Ulasan & Bintang'}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Inline Verified Star Review Form */}
                  {isReviewFormOpen && order.status === 'DELIVERED' && order.canSubmitReview && (
                    <form
                      onSubmit={(e) => handleSubmitOrderReview(e, order)}
                      className="mt-4 space-y-3.5 rounded-[14px] border border-[#141413]/12 bg-[#F6F5F1] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#141413]">
                          Beri rating &amp; ulasan terverifikasi
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Pilih rating 1 sampai 5 bintang"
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
                          <span className="ml-1.5 font-mono-tabular text-xs font-medium text-[#141413]">
                            {rating}/5
                          </span>
                        </div>
                      </div>

                      {uniqueServices.length > 1 && (
                        <div>
                          <label className="block text-[11px] text-[#5F5D57]">
                            Produk yang diulas
                          </label>
                          <select
                            value={reviewServiceId}
                            onChange={(e) => setReviewServiceId(e.target.value as ServiceId)}
                            className="mt-1 h-9 w-full rounded-[9px] border border-[#141413]/15 bg-white px-3 text-xs"
                          >
                            {uniqueServices.map(([sid, sname]) => (
                              <option key={sid} value={sid}>
                                {sname}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] text-[#5F5D57]">Nama tampilan</label>
                          <input
                            type="text"
                            required
                            maxLength={50}
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            className="mt-1 h-9 w-full rounded-[9px] border border-[#141413]/15 bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-7">
                          <label className="block text-[11px] text-[#5F5D57]">
                            Ulasan (tampil ke semua pengunjung)
                          </label>
                          <input
                            type="text"
                            required
                            minLength={10}
                            maxLength={600}
                            placeholder="Ceritakan pengalaman & hasil videonya…"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="mt-1 h-9 w-full rounded-[9px] border border-[#141413]/15 bg-white px-3 text-xs"
                          />
                        </div>
                      </div>

                      {reviewError && (
                        <div role="alert" className="text-xs text-[#B91C1C]">
                          {reviewError}
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewingOrderCode(null)}
                          className="h-9 rounded-[9px] border border-[#141413]/15 bg-white px-3.5 text-xs text-[#5F5D57] hover:text-[#141413]"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="h-9 rounded-[9px] bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1] hover:bg-[#2A2A27] disabled:opacity-50"
                        >
                          {submittingReview ? 'Mengirim…' : 'Terbitkan Ulasan'}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
