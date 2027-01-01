import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  FileCode2,
  Film,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { formatIdr } from '../../shared/catalog';
import { STUDIO_CONFIG } from '../config/studio';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CLASS_BENEFITS = [
  {
    num: '01',
    icon: BookOpen,
    title: 'Cara Daftar & Setup Muse AI',
    desc: 'Panduan langkah demi langkah mulai dari pendaftaran Muse AI, pengaturan awal, sampai akun siap dipakai produksi video tanpa ribet.',
  },
  {
    num: '02',
    icon: FileCode2,
    title: 'Bahan & Struktur Prompt Siap Pakai',
    desc: 'Kumpulan formula dan bahan prompt yang dipakai langsung di studio untuk gaya Vlog UGC, OOTD, Promosi Produk, hingga Motion Control.',
  },
  {
    num: '03',
    icon: Film,
    title: 'Koleksi Referensi Visual & Gaya',
    desc: 'Daftar referensi sudut kamera, pencahayaan, pacing, dan komposisi agar hasil video terasa nyata seperti direkam kreator asli.',
  },
  {
    num: '04',
    icon: MessageSquareText,
    title: 'Riwayat Chat Asli Saat Prompting',
    desc: 'Intip langsung riwayat percakapan & iterasi prompt asli dari percobaan pertama sampai video final berhasil — bukan cuma hasil jadinya.',
  },
] as const;

export function JoinClassSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const joinWaUrl = `https://wa.me/${STUDIO_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    STUDIO_CONFIG.classWhatsappPrefill,
  )}`;

  useGSAP(
    () => {
      gsap.from('.kelas-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true,
        },
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="kelas"
      ref={sectionRef}
      className="scroll-mt-20 border-t border-[#141413]/10 bg-[#F6F5F1] py-24 text-[#141413] sm:py-32"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="relative overflow-hidden rounded-[28px] border border-[#141413]/14 bg-[#141413] text-[#F6F5F1] shadow-[0_32px_80px_rgba(20,20,19,0.20)]">
          {/* Subtle Architectural Brass Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-25 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(232,199,132,0.55) 0%, rgba(184,155,106,0.12) 55%, transparent 75%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full opacity-15 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(232,199,132,0.45) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
            {/* Left Column: Editorial Headline, Price & Cool Animated Join CTA */}
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <div className="kelas-reveal inline-flex items-center gap-2 rounded-full border border-[#E8C784]/30 bg-[#E8C784]/[0.08] px-3.5 py-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8C784]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>Kelas Produksi Video AI</span>
                </div>

                <h2 className="kelas-reveal font-editorial mt-5 text-4xl leading-[0.98] tracking-[-0.025em] text-[#F6F5F1] sm:text-5xl lg:text-[56px]">
                  Belajar bikin video AI senyata ini sendiri.
                </h2>

                <p className="kelas-reveal mt-4 max-w-md text-sm leading-relaxed text-[#EFE9DE]/72 sm:text-base">
                  Semua alur kerja yang dipakai di dapur produksi serupai dibongkar tuntas — cocok
                  untuk kreator, pemilik brand, maupun yang ingin buka jasa produksi video AI.
                </p>
              </div>

              {/* Price Plate + Signature Animated Join Button */}
              <div className="kelas-reveal mt-8 rounded-[20px] border border-[#F6F5F1]/12 bg-[#F6F5F1]/[0.04] p-5 backdrop-blur-sm sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#E8C784]">
                      Investasi Sekali Bayar
                    </div>
                    <div className="font-editorial font-mono-tabular mt-1 text-4xl leading-none text-[#F6F5F1] sm:text-5xl">
                      {formatIdr(STUDIO_CONFIG.classPriceIdr)}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4CC38A]/30 bg-[#4CC38A]/10 px-2.5 py-1 font-mono-tabular text-[11px] text-[#7BE3AF]">
                    <Check className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                    Akses Penuh
                  </span>
                </div>

                <a
                  href={joinWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kelas-cta-btn group relative mt-5 flex h-[54px] w-full items-center justify-between overflow-hidden rounded-[14px] border border-[#E8C784]/60 bg-gradient-to-r from-[#E8C784] via-[#F3DFB0] to-[#D4AF69] px-5 py-3.5 text-sm font-semibold text-[#141413] shadow-[0_14px_38px_rgba(232,199,132,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_48px_rgba(232,199,132,0.40)] active:translate-y-0 active:scale-[0.99]"
                >
                  <span
                    aria-hidden="true"
                    className="kelas-cta-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  />
                  <span className="relative z-10 flex items-center gap-2.5">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-[18px] w-[18px] shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z" />
                      <path d="M9.4 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.7.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.5.3-1.4.4-2.5 0-1.6-.6-3.7-2.4-4.5-4.4-.4-1.1-.3-2 0-2.6Z" />
                    </svg>
                    <span>Join Kelas Sekarang</span>
                  </span>
                  <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#141413] text-[#F6F5F1] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                </a>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-[#EFE9DE]/60">
                  <span>Daftar langsung via WhatsApp</span>
                  <span>{STUDIO_CONFIG.whatsappDisplay}</span>
                </div>
              </div>
            </div>

            {/* Right Column: 4 Detailed Editorial Benefit Cards */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <div className="kelas-reveal mb-4 flex items-center justify-between border-b border-[#F6F5F1]/12 pb-3">
                <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#EFE9DE]/60">
                  Yang Kamu Dapatkan di Dalam Kelas
                </span>
                <span className="font-mono-tabular text-[11px] text-[#E8C784]">04 Modul Inti</span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {CLASS_BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.num}
                      className="kelas-reveal group relative flex flex-col justify-between rounded-[18px] border border-[#F6F5F1]/12 bg-[#F6F5F1]/[0.035] p-5 transition-all duration-300 hover:border-[#E8C784]/40 hover:bg-[#F6F5F1]/[0.06]"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#E8C784]/25 bg-[#E8C784]/10 text-[#E8C784] transition-transform duration-300 group-hover:scale-105">
                            <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
                          </span>
                          <span className="font-mono-tabular text-xs text-[#EFE9DE]/35">
                            {item.num}
                          </span>
                        </div>
                        <h3 className="font-editorial mt-4 text-2xl leading-tight text-[#F6F5F1]">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#EFE9DE]/70 sm:text-[13px]">
                          {item.desc}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
