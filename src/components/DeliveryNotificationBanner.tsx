import { MailCheck, ArrowRight, X } from 'lucide-react';
import type { OrderReceiptDto } from '../lib/api';

interface DeliveryNotificationBannerProps {
  order: OrderReceiptDto | null;
  onOpenHistory: () => void;
  onDismiss: () => void;
}

/**
 * Animated incoming-message arrival banner alerting the buyer that their video order
 * has been completed by the admin and the Google Drive link is ready inside Riwayat Pesanan.
 */
export function DeliveryNotificationBanner({
  order,
  onOpenHistory,
  onDismiss,
}: DeliveryNotificationBannerProps) {
  if (!order) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="incoming-message-pop fixed inset-x-4 top-20 z-[52] mx-auto max-w-md sm:left-auto sm:right-6 sm:mx-0"
    >
      <div className="relative overflow-hidden rounded-[18px] border border-[#E8C784]/40 bg-[#141413] p-4 text-[#F6F5F1] shadow-[0_24px_60px_rgba(20,20,19,0.42)] backdrop-blur-md">
        {/* Subtle brass top accent hairline */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#B89B6A] via-[#E8C784] to-[#B89B6A]"
        />

        <div className="flex items-start gap-3.5">
          <div className="relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#E8C784]/35 bg-[#F6F5F1]/10 text-[#E8C784]">
            <MailCheck className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
            <span className="absolute -right-1 -top-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4CC38A] opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full border border-[#141413] bg-[#4CC38A]" />
            </span>
          </div>

          <div className="min-w-0 flex-1 pr-5">
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#E8C784]">
                Pesan Masuk · serupai
              </span>
              <span translate="no" className="font-mono-tabular text-[10px] text-[#EFE9DE]/60">
                {order.orderCode}
              </span>
            </div>
            <h3 className="font-editorial mt-0.5 text-[22px] leading-tight text-[#F6F5F1]">
              Pesanan kamu sudah selesai!
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#EFE9DE]/78">
              Hasil video &amp; link Google Drive sudah dikirim oleh tim studio. Silakan cek di{' '}
              <strong className="font-medium text-[#F6F5F1]">Riwayat Pesanan</strong>.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-[#F6F5F1] px-3.5 text-xs font-medium text-[#141413] transition-colors hover:bg-white"
              >
                <span>Cek Riwayat Pesanan</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="h-8 rounded-[9px] px-2.5 text-[11px] text-[#EFE9DE]/65 hover:text-[#F6F5F1]"
              >
                Nanti
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup notifikasi pesanan selesai"
            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-[#EFE9DE]/60 hover:bg-white/10 hover:text-[#F6F5F1]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
