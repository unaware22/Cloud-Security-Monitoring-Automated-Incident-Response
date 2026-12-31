import { STUDIO_CONFIG } from '../config/studio';

interface StudioClockBadgeProps {
  orderCode: string;
  status: 'PAID' | 'IN_PRODUCTION';
  compact?: boolean;
}

export function WhatsAppIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z" />
      <path d="M9.4 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.7.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.5.3-1.4.4-2.5 0-1.6-.6-3.7-2.4-4.5-4.4-.4-1.1-.3-2 0-2.6Z" />
    </svg>
  );
}

/**
 * Editorial animated studio clock shown once payment is verified (PAID / IN_PRODUCTION),
 * communicating the 24-hour (1-day) production timeline and direct WhatsApp studio channel.
 */
export function StudioClockBadge({ orderCode, status, compact = false }: StudioClockBadgeProps) {
  const waText = `Halo serupai, saya ingin menanyakan progres pesanan ${orderCode}.`;
  const waHref = `https://wa.me/${STUDIO_CONFIG.whatsappNumber}?text=${encodeURIComponent(waText)}`;

  const clockSvg = (
    <div className={`relative shrink-0 ${compact ? 'h-11 w-11' : 'h-16 w-16'}`}>
      {/* Soft breathing champagne-brass outer halo */}
      <span
        aria-hidden="true"
        className="studio-clock-halo absolute inset-0 rounded-full border border-[#B89B6A]/40"
      />
      <svg viewBox="0 0 64 64" className="relative h-full w-full" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r="29"
          fill="#141413"
          stroke="#B89B6A"
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        {/* 12 minimalist editorial dial ticks */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <line
            key={deg}
            x1="32"
            y1={deg % 90 === 0 ? '7.5' : '9'}
            x2="32"
            y2="11.5"
            stroke={deg % 90 === 0 ? '#E8C784' : '#F6F5F1'}
            strokeOpacity={deg % 90 === 0 ? '0.95' : '0.35'}
            strokeWidth={deg % 90 === 0 ? '1.6' : '1'}
            strokeLinecap="round"
            transform={`rotate(${deg} 32 32)`}
          />
        ))}
        {/* Hour hand */}
        <line
          x1="32"
          y1="32"
          x2="32"
          y2="20"
          stroke="#F6F5F1"
          strokeWidth="2.1"
          strokeLinecap="round"
          className="studio-clock-hour"
        />
        {/* Minute hand */}
        <line
          x1="32"
          y1="32"
          x2="32"
          y2="14.5"
          stroke="#F6F5F1"
          strokeOpacity="0.88"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="studio-clock-minute"
        />
        {/* Smooth sweeping brass second hand */}
        <line
          x1="32"
          y1="36"
          x2="32"
          y2="12"
          stroke="#E8C784"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="studio-clock-second"
        />
        <circle cx="32" cy="32" r="2.6" fill="#E8C784" />
      </svg>
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#141413]/10 bg-[#F6F5F1] px-3.5 py-3">
        <div className="flex items-center gap-3">
          {clockSvg}
          <div>
            <div className="text-xs font-medium text-[#141413]">
              {status === 'IN_PRODUCTION'
                ? 'Sedang diproduksi · Estimasi 1 hari'
                : 'Pembayaran diterima · Pengerjaan 1 hari (24 jam)'}
            </div>
            <div className="mt-0.5 text-[11px] text-[#5F5D57]">
              Link Google Drive akan dikirim ke email &amp; tampil di sini saat selesai.
            </div>
          </div>
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-[#141413] px-3 text-[11px] font-medium text-[#F6F5F1] transition-colors hover:bg-[#262421]"
        >
          <WhatsAppIcon className="h-3.5 w-3.5 text-[#4CC38A]" />
          <span>Tanya via WA</span>
        </a>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-[18px] border border-[#141413]/12 bg-[#141413] p-5 text-[#F6F5F1] shadow-lg">
      <div className="flex items-center gap-4">
        {clockSvg}
        <div className="min-w-0">
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#E8C784]">
            {status === 'IN_PRODUCTION' ? 'Dalam Proses Produksi' : 'Pembayaran Terkonfirmasi'}
          </div>
          <div className="font-editorial mt-1 text-2xl leading-tight text-[#F6F5F1]">
            Estimasi pengerjaan 1 hari
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#EFE9DE]/75">
            Tim studio sedang menyiapkan videomu (maks. 24 jam). Saat selesai, link Google Drive
            otomatis masuk ke email dan menu <strong>Riwayat Pesanan</strong>.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#F6F5F1]/12 pt-3.5">
        <span className="text-[11px] text-[#EFE9DE]/70">Ada pertanyaan atau revisi brief?</span>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#F6F5F1] px-3.5 text-xs font-medium text-[#141413] transition-colors hover:bg-white"
        >
          <WhatsAppIcon className="h-4 w-4 text-[#16A34A]" />
          <span>Chat WhatsApp Studio</span>
        </a>
      </div>
    </div>
  );
}
