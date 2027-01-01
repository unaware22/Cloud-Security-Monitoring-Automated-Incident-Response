import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const WORKFLOW_REEL_PLATES = [
  {
    id: 'wf-plate-vlog',
    src: '/portfolio/web/shibuya-dusk-vlog.mp4?v=20261211-watermark',
    poster: '/portfolio/web/shibuya-dusk-vlog.jpg?v=20261211-watermark',
    label: 'Cuplikan video Vlog Shibuya Dusk Walk',
  },
  {
    id: 'wf-plate-mc',
    src: '/portfolio/web/mc-after.mp4?v=20261211-watermark',
    poster: '/portfolio/web/mc-after.jpg?v=20261211-watermark',
    label: 'Cuplikan video Ganti Karakter Motion Control',
  },
  {
    id: 'wf-plate-product',
    src: '/portfolio/web/morning-skincare-stage.mp4?v=20261211-watermark',
    poster: '/portfolio/web/morning-skincare-stage.jpg?v=20261211-watermark',
    label: 'Cuplikan video Promosi Produk Morning Skincare',
  },
] as const;

const STEPS = [
  {
    num: '01',
    title: 'Pilih paket & bayar',
    desc: 'QRIS atau Virtual Account',
  },
  {
    num: '02',
    title: 'Produksi & kurasi',
    desc: 'Cahaya, gerak, dan audio dicek ulang',
  },
  {
    num: '03',
    title: 'Tayang dalam 24 jam',
    desc: 'Video 1080p siap upload · termasuk 1x revisi',
  },
] as const;

export function WorkflowBlueprint() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const progressBeadRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [activeStep, setActiveStep] = useState(0);

  // Lazy-play the 3 real studio videos only while #proses is near the viewport (saves mobile bandwidth)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const togglePlayback = (shouldPlay: boolean) => {
      videoRefs.current.forEach((v) => {
        if (!v) return;
        if (shouldPlay) {
          void v.play().catch(() => {});
        } else {
          v.pause();
        }
      });
    };

    if (typeof IntersectionObserver === 'undefined') {
      togglePlayback(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        togglePlayback(visible);
      },
      { rootMargin: '240px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const scrubRange = {
        trigger: sectionRef.current,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.7,
      };

      // Split-direction kinetic headline drift on scroll
      gsap.fromTo('.wf-line-1', { x: -20 }, { x: 22, ease: 'none', scrollTrigger: scrubRange });
      gsap.fromTo('.wf-line-2', { x: 26 }, { x: -18, ease: 'none', scrollTrigger: scrubRange });

      // Scroll-drawn vertical hairline + sliding bead illuminating steps 01 -> 03
      gsap.fromTo(
        progressLineRef.current,
        { scaleY: 0.08 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 68%',
            end: 'bottom 68%',
            scrub: 0.45,
            onUpdate: (self) => {
              const idx = Math.min(2, Math.floor(self.progress * 3));
              setActiveStep(idx);
            },
          },
        },
      );
      gsap.fromTo(
        progressBeadRef.current,
        { top: '6%' },
        {
          top: '96%',
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 68%',
            end: 'bottom 68%',
            scrub: 0.45,
          },
        },
      );

      // Dramatic expanding fan spread on the 3 overlapping studio photo plates
      gsap.fromTo(
        '.stack-photo-1',
        { y: 54, x: 34, rotation: -1, scale: 0.94 },
        {
          y: -78,
          x: -54,
          rotation: -14,
          scale: 1.03,
          ease: 'none',
          scrollTrigger: scrubRange,
        },
      );
      gsap.fromTo(
        '.stack-photo-2',
        { y: -42, x: -32, rotation: 1, scale: 0.94 },
        {
          y: 54,
          x: 50,
          rotation: 13,
          scale: 1.03,
          ease: 'none',
          scrollTrigger: scrubRange,
        },
      );
      gsap.fromTo(
        '.stack-photo-3',
        { y: 70, scale: 0.9, rotation: 5 },
        {
          y: -44,
          scale: 1.07,
          rotation: -4,
          ease: 'none',
          scrollTrigger: scrubRange,
        },
      );

      // Inner video counter-parallax inside each fanned plate
      gsap.fromTo(
        '.wf-inner-img',
        { yPercent: -6 },
        { yPercent: 6, ease: 'none', scrollTrigger: scrubRange },
      );

      // Gentle readable float on 24 JAM STUDIO seal (keeps text upright & crisp at every scroll position)
      gsap.fromTo(
        '.workflow-seal',
        { rotation: -7, y: -18 },
        { rotation: 7, y: 28, ease: 'none', scrollTrigger: scrubRange },
      );

      // Subtle spinning orbital border ring inside seal for continuous kinetic polish
      gsap.to('.workflow-seal-ring', {
        rotation: 360,
        duration: 24,
        ease: 'none',
        repeat: -1,
      });

      // Counter-drifting high-contrast quality badge
      gsap.fromTo(
        '.workflow-pill',
        { y: 28, x: -12, rotation: -3 },
        { y: -32, x: 14, rotation: 2, ease: 'none', scrollTrigger: scrubRange },
      );
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="proses"
      ref={sectionRef}
      className="scroll-mt-20 overflow-hidden border-t border-[#141413]/10 bg-[#F6F5F1] py-24 sm:py-32"
    >
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-16 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="lg:col-span-5">
          <h2 className="font-editorial text-4xl leading-[1.02] tracking-[-0.02em] text-[#141413] sm:text-5xl lg:text-6xl">
            <span className="wf-line-1 block will-change-transform">Pesan hari ini</span>
            <span className="wf-line-2 block text-[#5F5D57] will-change-transform">
              Tayang besok
            </span>
          </h2>

          {/* Animated scroll-drawn hairline timeline with gliding charcoal bead */}
          <div className="relative mt-12 pl-7">
            <div
              aria-hidden="true"
              className="absolute bottom-2 left-0 top-2 w-px bg-[#141413]/12"
            />
            <div
              ref={progressLineRef}
              aria-hidden="true"
              className="absolute bottom-2 left-0 top-2 w-[1.5px] origin-top bg-[#141413] will-change-transform"
            />
            <div
              ref={progressBeadRef}
              aria-hidden="true"
              className="absolute left-0 top-2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F6F5F1] bg-[#141413] shadow-sm will-change-transform"
            />

            <ol className="space-y-8">
              {STEPS.map((s, idx) => {
                const lit = idx <= activeStep;
                const current = idx === activeStep;
                return (
                  <li
                    key={s.num}
                    onMouseEnter={() => setActiveStep(idx)}
                    className={`transition-all duration-300 ${
                      current
                        ? 'translate-x-2 opacity-100'
                        : lit
                          ? 'translate-x-1 opacity-85'
                          : 'opacity-40'
                    }`}
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono-tabular text-xs text-[#8A877F]">{s.num}</span>
                      <h3 className="text-base font-medium text-[#141413]">{s.title}</h3>
                    </div>
                    <p className="mt-1 pl-7 text-sm text-[#5F5D57]">{s.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="relative mx-auto flex h-[430px] w-full max-w-[540px] items-center justify-center sm:h-[520px] lg:col-span-7">
          {/* High-contrast upright 24-hour studio seal */}
          <div
            aria-hidden="true"
            className="workflow-seal pointer-events-none absolute -right-1 top-2 z-30 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#F6F5F1] bg-[#141413] text-center shadow-[0_16px_38px_rgba(20,20,19,0.32)] will-change-transform sm:right-2 sm:h-[104px] sm:w-[104px]"
          >
            <span className="workflow-seal-ring pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-[#E8C784]/45" />
            <div className="relative flex flex-col items-center">
              <span className="font-mono-tabular text-[13px] leading-none font-semibold tracking-[0.12em] text-[#E8C784] uppercase">
                24 JAM
              </span>
              <span className="my-1.5 h-px w-8 bg-[#F6F5F1]/25" />
              <span className="font-mono-tabular text-[10px] leading-none font-medium tracking-[0.2em] text-[#F6F5F1] uppercase">
                STUDIO
              </span>
            </div>
          </div>

          {/* High-contrast floating spec badge */}
          <div
            aria-hidden="true"
            className="workflow-pill pointer-events-none absolute bottom-6 left-0 z-30 inline-flex items-center gap-2 rounded-[10px] border-2 border-[#F6F5F1] bg-[#141413] px-4 py-2 font-mono-tabular text-xs font-medium tracking-[0.02em] text-[#F6F5F1] shadow-[0_16px_34px_rgba(20,20,19,0.28)] will-change-transform sm:left-2 sm:text-[13px]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#E8C784]" />
            <span>1080p · 24 jam</span>
          </div>

          <div className="stack-photo-1 absolute left-2 top-4 w-[52%] overflow-hidden rounded-[22px] bg-[#141413] shadow-[0_26px_54px_rgba(20,20,19,0.16)] will-change-transform sm:left-4">
            <video
              ref={(node) => {
                videoRefs.current[0] = node;
              }}
              src={WORKFLOW_REEL_PLATES[0].src}
              poster={WORKFLOW_REEL_PLATES[0].poster}
              aria-label={WORKFLOW_REEL_PLATES[0].label}
              muted
              loop
              playsInline
              preload="none"
              className="wf-inner-img aspect-[9/14] w-full scale-110 object-cover will-change-transform"
            />
          </div>

          <div className="stack-photo-2 absolute right-2 top-16 w-[50%] overflow-hidden rounded-[22px] bg-[#141413] shadow-[0_26px_54px_rgba(20,20,19,0.18)] will-change-transform sm:right-4">
            <video
              ref={(node) => {
                videoRefs.current[1] = node;
              }}
              src={WORKFLOW_REEL_PLATES[1].src}
              poster={WORKFLOW_REEL_PLATES[1].poster}
              aria-label={WORKFLOW_REEL_PLATES[1].label}
              muted
              loop
              playsInline
              preload="none"
              className="wf-inner-img aspect-[9/14] w-full scale-110 object-cover will-change-transform"
            />
          </div>

          <div className="stack-photo-3 relative z-10 mt-28 w-[48%] overflow-hidden rounded-[22px] border-4 border-[#F6F5F1] bg-[#141413] shadow-[0_32px_66px_rgba(20,20,19,0.22)] will-change-transform">
            <video
              ref={(node) => {
                videoRefs.current[2] = node;
              }}
              src={WORKFLOW_REEL_PLATES[2].src}
              poster={WORKFLOW_REEL_PLATES[2].poster}
              aria-label={WORKFLOW_REEL_PLATES[2].label}
              muted
              loop
              playsInline
              preload="none"
              className="wf-inner-img aspect-[9/14] w-full scale-110 object-cover will-change-transform"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
