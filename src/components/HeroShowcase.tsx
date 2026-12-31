import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Pause, Play } from 'lucide-react';
import { STUDIO_CONFIG } from '../config/studio';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HeroShowcaseProps {
  onStartOrder: () => void;
  onExploreWork: () => void;
}

export function HeroShowcase({ onStartOrder, onExploreWork }: HeroShowcaseProps) {
  const runwayRef = useRef<HTMLElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const bgZoomRef = useRef<HTMLDivElement | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const secondaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const [ambientPaused, setAmbientPaused] = useState(false);

  // Keep the muted looping Hero background video reliably playing on scroll-up
  // (avoids IntersectionObserver + sticky-layer pause/play races in Chromium).
  // Only pauses when the user explicitly clicks Pause or the browser tab is hidden.
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;

    // React quirk: explicitly enforce DOM mute & loop flags so programmatic play() is never blocked
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = true;

    const tryPlay = () => {
      if (ambientPaused || document.hidden) return;
      video.muted = true;
      if (video.ended) {
        video.currentTime = 0;
      }
      if (video.paused) {
        void video.play().catch(() => {});
      }
    };

    if (ambientPaused || document.hidden) {
      video.pause();
    } else {
      tryPlay();
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        video.pause();
      } else {
        tryPlay();
      }
    };

    const onEnded = () => {
      if (!ambientPaused && !document.hidden) {
        video.currentTime = 0;
        void video.play().catch(() => {});
      }
    };

    // Defensive recovery: if the browser unexpectedly pauses the ambient video while scrolling back up
    const onResumeCheck = () => {
      if (window.scrollY < (runwayRef.current?.offsetHeight ?? window.innerHeight) + 200) {
        tryPlay();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    video.addEventListener('ended', onEnded);
    video.addEventListener('canplay', tryPlay);
    window.addEventListener('scroll', onResumeCheck, { passive: true });
    window.addEventListener('focus', tryPlay);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('canplay', tryPlay);
      window.removeEventListener('scroll', onResumeCheck);
      window.removeEventListener('focus', tryPlay);
    };
  }, [ambientPaused]);

  useGSAP(
    () => {
      // 1) Calm architectural entrance on load — ONLY targets inner elements (never collides with scroll wrappers!)
      gsap.from('.hero-line-inner', {
        yPercent: 112,
        duration: 0.95,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.from('.hero-fade', {
        y: 16,
        opacity: 0,
        duration: 0.78,
        delay: 0.22,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.from('.hero-corner-inner', {
        opacity: 0,
        scale: 0.85,
        duration: 0.9,
        delay: 0.32,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      // 2) Single sleek vertical descending light line cue
      gsap.fromTo(
        '.hero-scroll-beam',
        { yPercent: -100 },
        {
          yPercent: 110,
          duration: 1.7,
          ease: 'power2.inOut',
          repeat: -1,
          repeatDelay: 0.35,
        },
      );

      // 3) Luxury Scroll-Driven Cinema Choreography + Hero CTA -> Center Navbar Morph!
      //    As the user scrolls, [Pesan Video] & [Lihat Karya] glide seamlessly upward to the exact
      //    center of the fixed top Navbar (y = 32px), compressing smoothly as the hidden center nav
      //    links (Gaya · Portofolio · Proses · Harga · Ulasan) unfurl outward from center.
      const actionsWrap = runwayRef.current?.querySelector<HTMLElement>('.hero-scroll-actions');
      const getFlyToNavbarY = () => {
        if (!actionsWrap || window.innerWidth < 768) return -76;
        // Measure resting distance from button cluster center to fixed 64px Navbar center (y = 32px)
        const prevTransform = actionsWrap.style.transform;
        actionsWrap.style.transform = 'none';
        const rect = actionsWrap.getBoundingClientRect();
        actionsWrap.style.transform = prevTransform;
        const targetDelta = 32 - (rect.top + rect.height / 2);
        return Math.min(-120, Math.max(-window.innerHeight * 0.72, targetDelta));
      };

      const navContainer = document.getElementById('navbar-morph-links');
      const navItems = navContainer
        ? Array.from(navContainer.querySelectorAll<HTMLElement>('.nav-morph-item'))
        : [];
      const navOffsets = [-32, -16, 0, 16, 32];

      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (navContainer) {
              navContainer.style.pointerEvents = self.progress > 0.34 ? 'auto' : 'none';
            }
            if (actionsWrap) {
              actionsWrap.style.pointerEvents = self.progress < 0.34 ? 'auto' : 'none';
            }
          },
        },
      });

      scrollTl
        .fromTo(
          '.hero-scroll-line-1',
          { xPercent: 0, y: 0, scale: 1, opacity: 1 },
          { xPercent: -7, y: -26, scale: 0.95, opacity: 0.08, ease: 'none', duration: 0.65 },
          0,
        )
        .fromTo(
          '.hero-scroll-line-2',
          { xPercent: 0, y: 0, scale: 1, opacity: 1 },
          { xPercent: 7, y: -18, scale: 0.95, opacity: 0.08, ease: 'none', duration: 0.65 },
          0,
        )
        .fromTo(
          '.hero-scroll-sub',
          { y: 0, opacity: 1 },
          { y: -36, opacity: 0, ease: 'power1.in', duration: 0.32 },
          0.02,
        )
        // Phase A: Hero CTA buttons rise smoothly straight into the center Navbar slot
        .fromTo(
          '.hero-scroll-actions',
          { y: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)' },
          {
            y: getFlyToNavbarY,
            scaleX: 0.76,
            scaleY: 0.74,
            opacity: 0.92,
            filter: 'blur(0px)',
            ease: 'power2.inOut',
            duration: 0.34,
          },
          0.04,
        )
        .to(
          '.hero-scroll-actions',
          {
            scaleX: 0.96,
            scaleY: 0.68,
            opacity: 0,
            filter: 'blur(5px)',
            ease: 'power2.out',
            duration: 0.16,
          },
          0.34,
        )
        // Subtle inward pull on the two CTA pills so they fuse cleanly as they rise into the navbar
        .fromTo(
          '.hero-cta-left',
          { x: 0 },
          { x: () => (window.innerWidth >= 768 ? 18 : 0), ease: 'power2.inOut', duration: 0.34 },
          0.04,
        )
        .fromTo(
          '.hero-cta-right',
          { x: 0 },
          { x: () => (window.innerWidth >= 768 ? -18 : 0), ease: 'power2.inOut', duration: 0.34 },
          0.04,
        )
        .fromTo(
          '.hero-scroll-cue',
          { y: 0, opacity: 1 },
          { y: 16, opacity: 0, ease: 'none', duration: 0.28 },
          0,
        )
        .fromTo(
          '.hero-corner-tl',
          { x: 0, y: 0, opacity: 1 },
          { x: -16, y: -16, opacity: 0, ease: 'none', duration: 0.5 },
          0.05,
        )
        .fromTo(
          '.hero-corner-tr',
          { x: 0, y: 0, opacity: 1 },
          { x: 16, y: -16, opacity: 0, ease: 'none', duration: 0.5 },
          0.05,
        )
        .fromTo(
          '.hero-corner-bl',
          { x: 0, y: 0, opacity: 1 },
          { x: -16, y: 16, opacity: 0, ease: 'none', duration: 0.5 },
          0.05,
        )
        .fromTo(
          '.hero-corner-br',
          { x: 0, y: 0, opacity: 1 },
          { x: 16, y: 16, opacity: 0, ease: 'none', duration: 0.5 },
          0.05,
        )
        .fromTo(
          bgZoomRef.current,
          { scale: 1, yPercent: 0 },
          { scale: 1.16, yPercent: 8, ease: 'none', duration: 1 },
          0,
        )
        .fromTo(
          shellRef.current,
          { scale: 1, borderRadius: '0px' },
          { scale: 0.93, borderRadius: '26px', ease: 'none', duration: 0.58 },
          0.42,
        );

      // Phase B: Center Navbar links bloom outward from the arriving Hero buttons (t = 0.30 -> 0.54)
      if (navContainer && navItems.length > 0) {
        scrollTl.fromTo(
          navContainer,
          { opacity: 0 },
          { opacity: 1, ease: 'power2.out', duration: 0.22 },
          0.3,
        );
        navItems.forEach((item, idx) => {
          const fromX = navOffsets[idx] ?? 0;
          const distFromCenter = Math.abs(idx - Math.floor(navItems.length / 2));
          scrollTl.fromTo(
            item,
            {
              x: -fromX,
              y: 16,
              scale: 0.86,
              opacity: 0,
              filter: 'blur(4px)',
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 0.85,
              filter: 'blur(0px)',
              ease: 'power3.out',
              duration: 0.22,
            },
            0.3 + distFromCenter * 0.035,
          );
        });
      }

      // 4) Subtle optical depth parallax + warm softbox glow following pointer (60fps quickTo)
      const moveBgX = gsap.quickTo(bgLayerRef.current, 'x', { duration: 0.95, ease: 'power3.out' });
      const moveBgY = gsap.quickTo(bgLayerRef.current, 'y', { duration: 0.95, ease: 'power3.out' });
      const moveSpotX = gsap.quickTo(spotlightRef.current, 'x', { duration: 0.55, ease: 'power3.out' });
      const moveSpotY = gsap.quickTo(spotlightRef.current, 'y', { duration: 0.55, ease: 'power3.out' });
      const spotOpacity = gsap.quickTo(spotlightRef.current, 'opacity', {
        duration: 0.45,
        ease: 'power2.out',
      });

      const el = shellRef.current;
      const onPointerMove = (e: PointerEvent) => {
        if (!el || e.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        const relX = e.clientX - rect.left;
        const relY = e.clientY - rect.top;
        const nx = rect.width > 0 ? relX / rect.width - 0.5 : 0;
        const ny = rect.height > 0 ? relY / rect.height - 0.5 : 0;
        moveBgX(-nx * 14);
        moveBgY(-ny * 10);
        moveSpotX(relX - 300);
        moveSpotY(relY - 300);
        spotOpacity(1);
      };

      const onPointerLeave = () => {
        moveBgX(0);
        moveBgY(0);
        spotOpacity(0);
      };

      el?.addEventListener('pointermove', onPointerMove, { passive: true });
      el?.addEventListener('pointerleave', onPointerLeave);

      // 7) Subtle tactile magnetic pull on the two primary Hero actions
      const bindMagnetic = (btn: HTMLButtonElement | null) => {
        if (!btn) return () => {};
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
        const handleMove = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
          xTo(gsap.utils.clamp(-8, 8, dx));
          yTo(gsap.utils.clamp(-6, 6, dy));
        };
        const handleLeave = () => {
          xTo(0);
          yTo(0);
        };
        btn.addEventListener('pointermove', handleMove, { passive: true });
        btn.addEventListener('pointerleave', handleLeave);
        return () => {
          btn.removeEventListener('pointermove', handleMove);
          btn.removeEventListener('pointerleave', handleLeave);
        };
      };

      const unbindPrimary = bindMagnetic(primaryBtnRef.current);
      const unbindSecondary = bindMagnetic(secondaryBtnRef.current);

      return () => {
        el?.removeEventListener('pointermove', onPointerMove);
        el?.removeEventListener('pointerleave', onPointerLeave);
        unbindPrimary();
        unbindSecondary();
      };
    },
    { scope: runwayRef },
  );

  return (
    <section
      id="awal"
      ref={runwayRef}
      className="relative h-[155svh] w-full bg-[#F6F5F1] text-[#EFE9DE]"
    >
      <div className="sticky top-0 h-[100svh] w-full">
        <div
          ref={shellRef}
          className="relative flex h-full w-full origin-center flex-col justify-between overflow-hidden bg-[#141413] will-change-transform"
        >
          {/* Full-bleed seamless-looping cinematic background video */}
          <div
            ref={bgLayerRef}
            className="pointer-events-none absolute -inset-6 will-change-transform"
          >
            <div ref={bgZoomRef} className="h-full w-full will-change-transform">
              <video
                ref={heroVideoRef}
                src={STUDIO_CONFIG.heroVideo}
                poster={STUDIO_CONFIG.heroImage}
                aria-label={STUDIO_CONFIG.heroAlt}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>

          {/* Balanced dark cinema vignette + calm central luminance scrim so headline reads effortlessly */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,14,16,0.28)_0%,rgba(10,11,13,0.62)_100%)]"
          />

          {/* Subtle interactive warm champagne softbox light following pointer */}
          <div
            ref={spotlightRef}
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(circle, rgba(232,199,132,0.10) 0%, rgba(246,245,241,0.03) 38%, transparent 68%)',
            }}
            className="pointer-events-none absolute left-0 top-0 h-[600px] w-[600px] rounded-full opacity-0 will-change-transform"
          />

          {/* Signature Studio Detail: Architectural Cinema Viewfinder Corner Marks (Mobile + Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-8 top-20 z-10 sm:inset-x-10 sm:bottom-10 sm:top-28"
          >
            <span className="hero-corner-tl absolute left-0 top-0 will-change-transform">
              <span className="hero-corner-inner block h-4 w-4 border-l border-t border-[#F6F5F1]/24 sm:h-5 sm:w-5" />
            </span>
            <span className="hero-corner-tr absolute right-0 top-0 will-change-transform">
              <span className="hero-corner-inner block h-4 w-4 border-r border-t border-[#F6F5F1]/24 sm:h-5 sm:w-5" />
            </span>
            <span className="hero-corner-bl absolute bottom-0 left-0 will-change-transform">
              <span className="hero-corner-inner block h-4 w-4 border-b border-l border-[#F6F5F1]/24 sm:h-5 sm:w-5" />
            </span>
            <span className="hero-corner-br absolute bottom-0 right-0 will-change-transform">
              <span className="hero-corner-inner block h-4 w-4 border-b border-r border-[#F6F5F1]/24 sm:h-5 sm:w-5" />
            </span>
          </div>

          {/* CENTERED LUXURY TYPOGRAPHY & ACTIONS */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1100px] flex-1 flex-col items-center justify-center px-5 pb-8 pt-24 text-center sm:px-8 sm:pb-12 sm:pt-28">
            <h1 className="font-editorial text-[clamp(3rem,11vw,7.75rem)] leading-[0.94] tracking-[-0.03em] text-[#F6F5F1]">
              <span className="hero-scroll-line-1 block overflow-hidden pb-1 will-change-transform">
                <span className="hero-line-inner hero-light-line-1 block">Video terasa nyata</span>
              </span>
              <span className="hero-scroll-line-2 block overflow-hidden pb-1 will-change-transform">
                <span className="hero-line-inner hero-light-line-2 block">Jadi dalam sehari</span>
              </span>
            </h1>

            <div className="hero-scroll-sub mx-auto mt-5 max-w-lg will-change-transform sm:mt-6">
              <p className="hero-fade text-sm leading-relaxed text-[#EFE9DE]/78 sm:text-base">
                Produksi video kreator, animasi iklan, dan karakter brand dalam format 16:9 maupun
                9:16.
              </p>
            </div>

            {/* Strictly 1 primary + 1 secondary architectural action, centered — morphs smoothly into Navbar on scroll */}
            <div className="hero-scroll-actions relative z-30 mt-8 will-change-transform sm:mt-9">
              <div className="hero-fade flex flex-wrap items-center justify-center gap-3">
                <span className="hero-cta-left inline-block will-change-transform">
                  <button
                    ref={primaryBtnRef}
                    type="button"
                    onClick={onStartOrder}
                    className="inline-flex h-11 items-center rounded-[10px] bg-[#F6F5F1] px-6 text-sm font-medium text-[#141413] transition-colors duration-200 hover:bg-white active:scale-[0.98] will-change-transform sm:h-12 sm:px-7"
                  >
                    Pesan Video
                  </button>
                </span>
                <span className="hero-cta-right inline-block will-change-transform">
                  <button
                    ref={secondaryBtnRef}
                    type="button"
                    onClick={onExploreWork}
                    className="inline-flex h-11 items-center rounded-[10px] border border-[#F6F5F1]/24 bg-[#F6F5F1]/[0.05] px-6 text-sm font-normal text-[#F6F5F1] backdrop-blur-sm transition-colors duration-200 hover:bg-[#F6F5F1]/12 active:scale-[0.98] will-change-transform sm:h-12 sm:px-7"
                  >
                    Lihat Karya
                  </button>
                </span>
              </div>
            </div>
          </div>

          {/* Single Clean Vertical Line Scroll Indicator (bottom ticker removed) + Subtle Ambient Pause Toggle */}
          <div className="relative z-10 w-full pb-7 sm:pb-9">
            <div className="hero-scroll-cue flex justify-center will-change-transform">
              <button
                type="button"
                onClick={onExploreWork}
                aria-label="Scroll ke bagian karya"
                className="hero-fade group inline-flex flex-col items-center gap-2 rounded-[10px] px-3 py-1 text-[#F6F5F1] transition-opacity duration-200 hover:opacity-100"
              >
                <span className="font-mono-tabular text-[11px] font-medium tracking-[0.08em] text-[#F6F5F1]/85">
                  Scroll
                </span>
                <span
                  aria-hidden="true"
                  className="relative h-9 w-[1.5px] overflow-hidden bg-[#F6F5F1]/25"
                >
                  <span className="hero-scroll-beam absolute inset-x-0 top-0 h-full w-full bg-[#E8C784] will-change-transform" />
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAmbientPaused((p) => !p)}
              aria-label={ambientPaused ? 'Putar video latar' : 'Jeda video latar'}
              title={ambientPaused ? 'Putar video' : 'Jeda video'}
              className="hero-fade absolute bottom-7 right-32 hidden h-8 w-8 items-center justify-center rounded-[8px] border border-[#F6F5F1]/18 bg-[#141413]/50 text-[#F6F5F1]/75 backdrop-blur-sm transition-colors duration-200 hover:border-[#F6F5F1]/35 hover:text-[#F6F5F1] sm:inline-flex sm:bottom-9 sm:right-36"
            >
              {ambientPaused ? (
                <Play className="ml-0.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
