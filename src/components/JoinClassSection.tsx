import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import { formatIdr } from '../../shared/catalog';
import { STUDIO_CONFIG } from '../config/studio';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const MODULES = [
  {
    num: '01',
    title: 'Daftar & setup Muse AI',
    desc: 'Dari bikin akun sampai pengaturan yang dipakai studio setiap hari.',
  },
  {
    num: '02',
    title: 'Bahan prompt',
    desc: 'Struktur prompt untuk Vlog, OOTD, Promosi Produk, dan Ganti Karakter.',
  },
  {
    num: '03',
    title: 'Referensi',
    desc: 'Sudut kamera, cahaya, dan tempo yang bikin video terasa direkam orang asli.',
  },
  {
    num: '04',
    title: 'Riwayat chat prompting',
    desc: 'Percakapan asli dari percobaan pertama yang gagal sampai versi final.',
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
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: sectionRef.current, start: 'top 80%', once: true },
      });
      gsap.utils.toArray<HTMLElement>('.kelas-rule').forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: { trigger: line, start: 'top 92%', once: true },
          },
        );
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
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-12">
        {/* Left: headline, price, action */}
        <div className="lg:col-span-5">
          <h2 className="kelas-reveal font-editorial text-4xl tracking-[-0.02em] sm:text-5xl lg:text-6xl">
            Kelas
          </h2>
          <p className="kelas-reveal mt-2 font-mono-tabular text-xs text-[#5F5D57]">
            Cara kami bikin video di serupai · sekali bayar
          </p>

          <p className="kelas-reveal mt-8 max-w-md text-[15px] leading-relaxed text-[#3D3C38]">
            Isinya bukan teori. Ini bahan yang kami pakai sendiri untuk setiap pesanan, termasuk
            percobaan yang gagal.
          </p>

          <div className="kelas-reveal mt-10 border-t border-[#141413]/14 pt-6">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm text-[#8A877F]">Harga</span>
              <span className="font-mono-tabular text-3xl font-medium sm:text-4xl">
                {formatIdr(STUDIO_CONFIG.classPriceIdr)}
              </span>
            </div>

            <a
              href={joinWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-6 inline-flex h-12 w-full items-center justify-between rounded-[10px] bg-[#141413] pl-5 pr-2 text-sm font-medium text-[#F6F5F1] transition-colors duration-200 hover:bg-[#2A2A27] active:scale-[0.99] sm:w-auto sm:min-w-[300px]"
            >
              <span>Join kelas</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F6F5F1] text-[#141413] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </span>
            </a>

            <p className="mt-3 font-mono-tabular text-[11px] text-[#8A877F]">
              Pendaftaran lewat WhatsApp {STUDIO_CONFIG.whatsappDisplay}
            </p>
          </div>
        </div>

        {/* Right: numbered module list + real chat excerpt */}
        <div className="lg:col-span-6 lg:col-start-7">
          <div className="kelas-rule h-px w-full origin-left bg-[#141413]/14" />
          <ol>
            {MODULES.map((m) => (
              <li key={m.num}>
                <div className="kelas-reveal group grid grid-cols-[2.5rem_1fr] gap-x-4 py-6 sm:grid-cols-[3rem_1fr_1.2fr] sm:items-baseline">
                  <span className="font-mono-tabular text-[11px] text-[#8A877F]">{m.num}</span>
                  <h3 className="font-editorial text-2xl leading-tight transition-transform duration-300 group-hover:translate-x-1 sm:text-[28px]">
                    {m.title}
                  </h3>
                  <p className="col-start-2 mt-1.5 text-sm leading-relaxed text-[#5F5D57] sm:col-start-3 sm:mt-0">
                    {m.desc}
                  </p>
                </div>
                <div className="kelas-rule h-px w-full origin-left bg-[#141413]/10" />
              </li>
            ))}
          </ol>

          {/* Excerpt of module 04 so the offer is concrete, not abstract */}
          <figure className="kelas-reveal mt-10 rounded-[14px] border border-[#141413]/12 bg-white p-5 sm:p-6">
            <figcaption className="flex items-center justify-between font-mono-tabular text-[11px] text-[#8A877F]">
              <span>Cuplikan modul 04</span>
              <span>percobaan ke-3 dari 7</span>
            </figcaption>
            <div className="mt-4 space-y-3 text-[13px] leading-relaxed">
              <p className="text-[#5F5D57]">
                <span className="mr-2 font-mono-tabular text-[11px] text-[#8A877F]">kami</span>
                Tangannya masih terlalu mulus waktu pegang botol, kelihatan palsu. Tambahkan gerak
                kamera sedikit goyang seperti dipegang sendiri, cahaya dari jendela kiri.
              </p>
              <p className="text-[#141413]">
                <span className="mr-2 font-mono-tabular text-[11px] text-[#8C6F3D]">hasil</span>
                Goyangan sudah natural. Bayangan di jari masih datar, lanjut revisi di percobaan
                ke-4.
              </p>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
