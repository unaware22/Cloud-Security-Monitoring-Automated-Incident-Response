import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, MoveHorizontal, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useBodyScrollLock } from '../lib/scrollLock';
import {
  formatIdr,
  getServiceById,
  type DurationSec,
  type ServiceId,
  type VideoAspectRatio,
} from '../../shared/catalog';
import {
  PORTFOLIO_WORKS,
  SHOWCASE_CHAPTERS,
  type PortfolioWorkItem,
  type ShowcaseChapter,
} from '../config/studio';

gsap.registerPlugin(useGSAP, ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

interface PortfolioStudioProps {
  onSelectChapterOrder: (
    serviceId: ServiceId,
    styleId: string,
    durationSec: DurationSec,
    aspectRatio?: VideoAspectRatio,
  ) => void;
  onScrollToY?: (y: number) => void;
}

const PORTFOLIO_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'ugc', label: 'Video Kreator' },
  { id: 'motion_graphics', label: 'Animasi Iklan' },
  { id: 'motion_control', label: 'Ganti Karakter' },
] as const;

const ASPECT_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
] as const;

type PortfolioFilter = (typeof PORTFOLIO_TABS)[number]['id'];
type AspectFilter = (typeof ASPECT_FILTERS)[number]['id'];

function PortfolioWatermark({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none font-editorial tracking-[-0.025em] text-[#F6F5F1]/95 ${className}`}
      style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.88), 0 0 10px rgba(0, 0, 0, 0.35)' }}
    >
      serupai.my.id
    </span>
  );
}

function MotionControlWipePlate({
  imageSrc,
  beforeImageSrc,
  afterVideoSrc,
  beforeVideoSrc,
  imageAlt,
  isActive = true,
  wipePct,
  onWipeChange,
  followHover = false,
  showAudioToggle = false,
}: {
  imageSrc: string;
  beforeImageSrc?: string;
  afterVideoSrc?: string;
  beforeVideoSrc?: string;
  imageAlt: string;
  isActive?: boolean;
  wipePct: number;
  onWipeChange: (next: number) => void;
  followHover?: boolean;
  showAudioToggle?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const afterVideoRef = useRef<HTMLVideoElement | null>(null);
  const beforeVideoRef = useRef<HTMLVideoElement | null>(null);
  const draggingRef = useRef(false);
  const [muted, setMuted] = useState(true);

  const hasDualVideo = Boolean(afterVideoSrc && beforeVideoSrc);
  const hasSeparateBeforeImg = Boolean(beforeImageSrc);

  useEffect(() => {
    const afterEl = afterVideoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl || !beforeEl) return;

    beforeEl.defaultMuted = true;
    beforeEl.muted = true;
    beforeEl.playsInline = true;
    beforeEl.playbackRate = 1;
    afterEl.playsInline = true;

    if (isActive) {
      // Align once cleanly when activating; avoid frequent hard seeks on mobile
      if (Math.abs(beforeEl.currentTime - afterEl.currentTime) > 0.25) {
        try {
          beforeEl.currentTime = afterEl.currentTime;
        } catch {
          /* metadata belum siap */
        }
      }
      void afterEl.play().catch(() => {});
      void beforeEl.play().catch(() => {});
    } else {
      afterEl.pause();
      beforeEl.pause();
    }

    return () => {
      beforeEl.playbackRate = 1;
    };
  }, [isActive, afterVideoSrc, beforeVideoSrc]);

  // Smooth playbackRate drift correction instead of hard currentTime seeks
  // (hard seeks on timeupdate stall iOS/Android hardware decoders and cause choppy playback)
  const syncVideos = () => {
    const afterEl = afterVideoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl || !beforeEl || afterEl.paused) return;
    if (beforeEl.paused && beforeEl.readyState >= 2) {
      void beforeEl.play().catch(() => {});
    }
    const diff = afterEl.currentTime - beforeEl.currentTime;
    const absDiff = Math.abs(diff);
    if (absDiff > 0.9) {
      beforeEl.playbackRate = 1;
      try {
        beforeEl.currentTime = afterEl.currentTime;
      } catch {
        /* ignore */
      }
    } else if (absDiff > 0.08) {
      beforeEl.playbackRate = diff > 0 ? 1.05 : 0.95;
    } else if (beforeEl.playbackRate !== 1) {
      beforeEl.playbackRate = 1;
    }
  };

  const updateFromClientX = (clientX: number) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    onWipeChange(Math.min(92, Math.max(8, pct)));
  };

  return (
    <div
      ref={frameRef}
      role="slider"
      tabIndex={0}
      aria-label="Geser perbandingan video asli dan karakter custom Motion Control"
      aria-valuemin={8}
      aria-valuemax={92}
      aria-valuenow={Math.round(wipePct)}
      onPointerDown={(e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (draggingRef.current || (followHover && e.pointerType === 'mouse')) {
          updateFromClientX(e.clientX);
        }
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') onWipeChange(Math.max(8, wipePct - 6));
        if (e.key === 'ArrowRight') onWipeChange(Math.min(92, wipePct + 6));
      }}
      className="relative h-full w-full cursor-ew-resize select-none overflow-hidden bg-[#141413]"
    >
      {/* RIGHT / BASE LAYER: Karakter Custom (After) */}
      <img
        src={imageSrc}
        alt={`${imageAlt} — karakter custom`}
        width={1080}
        height={1350}
        className={`${
          hasDualVideo || hasSeparateBeforeImg ? '' : 'mc-stylized-preview'
        } h-full w-full object-cover`}
      />
      {hasDualVideo && (
        <video
          ref={afterVideoRef}
          src={afterVideoSrc}
          poster={imageSrc}
          muted={muted}
          loop
          playsInline
          preload={isActive ? 'auto' : 'none'}
          onTimeUpdate={syncVideos}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* LEFT / CLIPPED LAYER: Video Asli (Before) */}
      <div
        style={{ clipPath: `inset(0 ${100 - wipePct}% 0 0)` }}
        className="pointer-events-none absolute inset-0"
      >
        <img
          src={beforeImageSrc ?? imageSrc}
          alt={`${imageAlt} — video asli`}
          width={1080}
          height={1350}
          className="h-full w-full object-cover"
        />
        {hasDualVideo && (
          <video
            ref={beforeVideoRef}
            src={beforeVideoSrc}
            poster={beforeImageSrc ?? imageSrc}
            muted
            loop
            playsInline
            preload={isActive ? 'auto' : 'none'}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>

      {/* Vertical Wipe Divider Line + Handle */}
      <div
        style={{ left: `${wipePct}%` }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 z-20 w-[1.5px] -translate-x-1/2 bg-[#F6F5F1] shadow-[0_0_12px_rgba(0,0,0,0.65)]"
      >
        <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#141413]/20 bg-[#F6F5F1] text-[#141413] shadow-lg">
          <MoveHorizontal className="h-4 w-4" strokeWidth={1.5} />
        </div>
      </div>

      <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-[7px] bg-[#141413]/78 px-2.5 py-1 text-[10px] font-medium text-[#F6F5F1] backdrop-blur-sm">
        Video Asli
      </span>
      <span className="pointer-events-none absolute bottom-3 right-3 z-20 rounded-[7px] bg-[#F6F5F1]/92 px-2.5 py-1 text-[10px] font-medium text-[#141413] backdrop-blur-sm">
        Karakter Custom
      </span>
      {isActive && hasDualVideo && (
        <PortfolioWatermark className="absolute bottom-10 left-3 z-30 text-sm sm:text-base" />
      )}

      {showAudioToggle && hasDualVideo && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setMuted((m) => !m);
          }}
          aria-label={muted ? 'Nyalakan suara video' : 'Bisukan suara video'}
          className="absolute left-3 top-3 z-30 inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#141413]/78 px-2.5 text-[11px] font-medium text-[#F6F5F1] backdrop-blur-sm hover:bg-[#141413]"
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          )}
          <span>{muted ? 'Suara mati' : 'Suara aktif'}</span>
        </button>
      )}
    </div>
  );
}

function StageVisualMedia({
  chapter,
  aspectRatio,
  isActive,
  isNear = false,
  wipePct,
  onWipeChange,
}: {
  chapter: ShowcaseChapter;
  aspectRatio: VideoAspectRatio;
  isActive: boolean;
  isNear?: boolean;
  wipePct: number;
  onWipeChange: (next: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isWide = aspectRatio === '16:9';
  const resolvedImage = isWide ? chapter.wideImageSrc : chapter.imageSrc;
  const primaryVideoRatio = chapter.videoAspectRatio ?? chapter.aspectRatio;
  const resolvedVideoSrc = isWide
    ? (chapter.wideVideoSrc ?? (primaryVideoRatio === '16:9' ? chapter.videoSrc : undefined))
    : primaryVideoRatio === '9:16'
      ? chapter.videoSrc
      : undefined;
  const hasMatchingVideo = Boolean(resolvedVideoSrc);
  const mcAfterVideo = isWide
    ? (chapter.wideVideoSrc ?? (primaryVideoRatio === '16:9' ? chapter.videoSrc : undefined))
    : primaryVideoRatio === '9:16'
      ? chapter.videoSrc
      : undefined;
  const mcBeforeVideo = isWide
    ? chapter.wideBeforeVideoSrc
    : primaryVideoRatio === '9:16'
      ? chapter.beforeVideoSrc
      : undefined;
  const mcBeforeImage = isWide
    ? chapter.wideBeforeImageSrc
    : primaryVideoRatio === '9:16'
      ? chapter.beforeImageSrc
      : undefined;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.defaultMuted = true;
    v.muted = true;
    v.playsInline = true;
    if (isActive && hasMatchingVideo) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isActive, hasMatchingVideo, resolvedVideoSrc]);

  if (chapter.serviceId === 'motion_control') {
    return (
      <MotionControlWipePlate
        key={`${chapter.id}-${aspectRatio}`}
        imageSrc={resolvedImage}
        beforeImageSrc={mcBeforeImage}
        afterVideoSrc={mcAfterVideo}
        beforeVideoSrc={mcBeforeVideo}
        imageAlt={chapter.imageAlt}
        isActive={isActive}
        wipePct={wipePct}
        onWipeChange={onWipeChange}
        followHover
      />
    );
  }
  if (resolvedVideoSrc) {
    return (
      <div className="relative h-full w-full">
        <video
          key={resolvedVideoSrc}
          ref={videoRef}
          src={resolvedVideoSrc}
          poster={resolvedImage}
          muted
          loop
          playsInline
          preload={isActive ? 'auto' : isNear ? 'metadata' : 'none'}
          className="h-full w-full object-cover"
        />
        {isActive && (
          <PortfolioWatermark className="absolute bottom-3 left-3 z-10 text-sm sm:text-base" />
        )}
      </div>
    );
  }
  return (
    <img
      src={resolvedImage}
      alt={`${chapter.imageAlt} (${aspectRatio})`}
      width={isWide ? 1344 : 1080}
      height={isWide ? 756 : 1350}
      className="stage-media-zoom h-full w-full scale-105 object-cover will-change-transform"
    />
  );
}

function PortfolioCard({
  work,
  colClass,
  onOpen,
}: {
  work: PortfolioWorkItem;
  colClass?: string;
  onOpen: () => void;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const beforeVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [hoverWipePct, setHoverWipePct] = useState(50);
  const isLandscape = work.aspectRatio === '16:9';
  const isMotionControl = work.serviceId === 'motion_control';
  const hasDualMcVideo = Boolean(isMotionControl && work.videoSrc && work.beforeVideoSrc);

  const syncHoverMcVideos = () => {
    const afterEl = videoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl || !beforeEl || afterEl.paused) return;
    const diff = afterEl.currentTime - beforeEl.currentTime;
    const absDiff = Math.abs(diff);
    if (absDiff > 0.9) {
      beforeEl.playbackRate = 1;
      try {
        beforeEl.currentTime = afterEl.currentTime;
      } catch {
        /* ignore */
      }
    } else if (absDiff > 0.08) {
      beforeEl.playbackRate = diff > 0 ? 1.05 : 0.95;
    } else if (beforeEl.playbackRate !== 1) {
      beforeEl.playbackRate = 1;
    }
  };

  const startPreview = () => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(hover: none)').matches) return;
    setIsPreviewing(true);
    if (videoRef.current) {
      void videoRef.current.play().catch(() => {});
    }
    if (beforeVideoRef.current) {
      if (videoRef.current) {
        beforeVideoRef.current.currentTime = videoRef.current.currentTime;
      }
      void beforeVideoRef.current.play().catch(() => {});
    }
  };

  const stopPreview = () => {
    setIsPreviewing(false);
    setHoverWipePct(50);
    if (videoRef.current) {
      videoRef.current.pause();
      try {
        videoRef.current.currentTime = 0;
      } catch {
        /* video belum siap dimuat */
      }
    }
    if (beforeVideoRef.current) {
      beforeVideoRef.current.pause();
      try {
        beforeVideoRef.current.currentTime = 0;
      } catch {
        /* video belum siap dimuat */
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isMotionControl || e.pointerType !== 'mouse') return;
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setHoverWipePct(Math.min(92, Math.max(8, pct)));
    if (!isPreviewing) {
      startPreview();
    }
  };

  return (
    <article
      className={`portfolio-work-card will-change-transform ${colClass ?? ''}`}
    >
      <button
        type="button"
        onClick={onOpen}
        onMouseEnter={startPreview}
        onMouseLeave={stopPreview}
        onPointerMove={handlePointerMove}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) startPreview();
        }}
        onBlur={stopPreview}
        aria-label={`Buka pratinjau ${work.title}`}
        className={`group block w-full text-left ${isMotionControl && isPreviewing ? 'cursor-ew-resize' : ''}`}
      >
        <div
          ref={frameRef}
          className={`portfolio-card-clip relative w-full overflow-hidden rounded-[20px] bg-[#141413] shadow-[0_18px_44px_rgba(20,20,19,0.10)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:-translate-y-1.5 group-hover:shadow-[0_28px_60px_rgba(20,20,19,0.18)] group-focus-visible:-translate-y-1.5 group-focus-visible:shadow-[0_28px_60px_rgba(20,20,19,0.18)] ${
            isLandscape ? 'aspect-video' : 'aspect-[9/14]'
          }`}
        >
          {/* Base / After Poster */}
          <div className="portfolio-inner-parallax relative z-0 h-full w-full will-change-transform">
            <img
              src={work.imageSrc}
              alt={work.imageAlt}
              width={isLandscape ? 1280 : 900}
              height={isLandscape ? 720 : 1125}
              loading="lazy"
              className={`${
                isMotionControl && !hasDualMcVideo && isPreviewing ? 'mc-stylized-preview' : ''
              } h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:scale-[1.02] group-focus-visible:scale-[1.02]`}
            />
          </div>

          {/* Primary / After Video (loads strictly on hover/demand -> saves user bandwidth!) */}
          {work.videoSrc && (
            <video
              ref={videoRef}
              src={work.videoSrc}
              poster={work.imageSrc}
              muted
              loop
              playsInline
              preload="none"
              onTimeUpdate={hasDualMcVideo ? syncHoverMcVideos : undefined}
              className={`absolute inset-0 z-[5] h-full w-full object-cover transition-opacity duration-300 ${
                isPreviewing ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Motion Control Instant Hover Before/After Split Layer (NO click required!) */}
          {isMotionControl && (
            <>
              <div
                style={{ clipPath: `inset(0 ${100 - hoverWipePct}% 0 0)` }}
                className={`pointer-events-none absolute inset-0 z-[8] transition-opacity duration-200 ${
                  isPreviewing ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <img
                  src={work.beforeImageSrc ?? work.imageSrc}
                  alt=""
                  aria-hidden="true"
                  width={isLandscape ? 1280 : 900}
                  height={isLandscape ? 720 : 1125}
                  className="h-full w-full object-cover"
                />
                {hasDualMcVideo && (
                  <video
                    ref={beforeVideoRef}
                    src={work.beforeVideoSrc}
                    poster={work.beforeImageSrc ?? work.imageSrc}
                    muted
                    loop
                    playsInline
                    preload="none"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>

              {/* Instant Vertical Before/After Divider Line on Hover */}
              <div
                style={{ left: `${hoverWipePct}%` }}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 z-30 w-[1.5px] -translate-x-1/2 bg-[#F6F5F1] shadow-[0_0_12px_rgba(0,0,0,0.7)] transition-opacity duration-200 ${
                  isPreviewing ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#141413]/20 bg-[#F6F5F1] text-[#141413] shadow-lg">
                  <MoveHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
                </span>
              </div>

              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-3 top-3 z-30 rounded-[6px] bg-[#141413]/78 px-2 py-0.5 text-[10px] font-medium text-[#F6F5F1] backdrop-blur-sm transition-opacity duration-200 ${
                  isPreviewing ? 'opacity-100' : 'opacity-0'
                }`}
              >
                Before
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-3 right-3 z-30 rounded-[6px] bg-[#F6F5F1]/92 px-2 py-0.5 text-[10px] font-medium text-[#141413] backdrop-blur-sm transition-opacity duration-200 ${
                  isPreviewing ? 'opacity-100' : 'opacity-0'
                }`}
              >
                After
              </span>
            </>
          )}

          <div
            aria-hidden="true"
            className={`absolute inset-0 z-10 bg-gradient-to-t from-[#141413]/55 via-[#141413]/5 to-transparent transition-opacity duration-300 ${
              isMotionControl && isPreviewing
                ? 'opacity-40'
                : 'opacity-80 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
          />

          {/* Center interactive Play medallion (fades out during Motion Control hover before/after wipe) */}
          <div
            className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-200 ${
              isMotionControl && isPreviewing ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#F6F5F1]/45 bg-[#141413]/55 text-[#F6F5F1] shadow-md transition-[transform,background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:border-[#F6F5F1] group-hover:bg-[#F6F5F1] group-hover:text-[#141413] group-focus-visible:scale-110">
              <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
            </span>
          </div>

          {/* Top-right open hint */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-4 z-20 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full border border-[#F6F5F1]/35 bg-[#141413]/50 text-[#F6F5F1] opacity-0 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
          >
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
          </span>

          {/* Bottom hairline accent */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] origin-left scale-x-0 bg-[#F6F5F1] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
          />
          {work.videoSrc && (
            <PortfolioWatermark
              className={`absolute bottom-3 left-3 z-[25] text-sm transition-opacity duration-200 sm:text-base ${
                isPreviewing ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>

        <div className="mt-3.5 px-0.5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-editorial text-2xl text-[#141413] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 group-focus-visible:translate-x-1">
              {work.title}
            </h3>
            <span className="shrink-0 font-mono-tabular text-[11px] text-[#8A877F] transition-colors duration-300 group-hover:text-[#141413]">
              {work.aspectRatio} · {work.durationSec}d
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#5F5D57]">
            <span>{work.styleTag}</span>
            <span className="text-[#8A877F]">{work.clientHint}</span>
          </div>
        </div>
      </button>
    </article>
  );
}

export function PortfolioStudio({
  onSelectChapterOrder,
  onScrollToY,
}: PortfolioStudioProps) {
  const stylesRunwayRef = useRef<HTMLDivElement | null>(null);
  const stylesProgressBarRef = useRef<HTMLDivElement | null>(null);
  const stylesProgressDotRef = useRef<HTMLDivElement | null>(null);
  const stylesMobileBarRef = useRef<HTMLDivElement | null>(null);
  const portfolioSectionRef = useRef<HTMLElement | null>(null);
  const ribbonTopTweenRef = useRef<gsap.core.Tween | null>(null);
  const ribbonBottomTweenRef = useRef<gsap.core.Tween | null>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [chapterRatios, setChapterRatios] = useState<Partial<Record<string, VideoAspectRatio>>>({});
  const [wipePct, setWipePct] = useState(46);
  const userDraggedWipeRef = useRef(false);

  const [activeFilter, setActiveFilter] = useState<PortfolioFilter>('all');
  const [aspectFilter, setAspectFilter] = useState<AspectFilter>('all');
  const [lightboxWork, setLightboxWork] = useState<PortfolioWorkItem | null>(null);
  const [lightboxWipe, setLightboxWipe] = useState(48);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useBodyScrollLock(Boolean(lightboxWork));

  const activeChapter = SHOWCASE_CHAPTERS[activeIdx] ?? SHOWCASE_CHAPTERS[0];
  const getChapterRatio = (ch: ShowcaseChapter): VideoAspectRatio =>
    chapterRatios[ch.id] ?? ch.aspectRatio;
  const activeRatio = getChapterRatio(activeChapter);
  const isChapterLandscape = activeRatio === '16:9';
  const prevChapter =
    SHOWCASE_CHAPTERS[(activeIdx - 1 + SHOWCASE_CHAPTERS.length) % SHOWCASE_CHAPTERS.length];
  const nextChapter = SHOWCASE_CHAPTERS[(activeIdx + 1) % SHOWCASE_CHAPTERS.length];

  const filteredWorks = PORTFOLIO_WORKS.filter((w) => {
    const matchService = activeFilter === 'all' || w.serviceId === activeFilter;
    const matchAspect = aspectFilter === 'all' || w.aspectRatio === aspectFilter;
    return matchService && matchAspect;
  });
  const landscapeWorks = filteredWorks.filter((w) => w.aspectRatio === '16:9');
  const verticalWorks = filteredWorks.filter((w) => w.aspectRatio === '9:16');

  useEffect(() => {
    if (!lightboxWork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxWork(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxWork]);

  // 1) Scroll-Driven Interactive "Lima Gaya" Stage (Unified sticky scroll runway on BOTH Mobile & Desktop!)
  useGSAP(
    () => {
      const runway = stylesRunwayRef.current;
      if (!runway) return;

      const scrubCfg = {
        trigger: runway,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
      };

      // Core chapter switching & Motion Control auto-wipe driven by vertical scroll on ALL viewports
      ScrollTrigger.create({
        trigger: runway,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const count = SHOWCASE_CHAPTERS.length;
          const idx = Math.min(count - 1, Math.max(0, Math.floor(self.progress * count)));
          setActiveIdx((prev) => (prev === idx ? prev : idx));

          if (idx === count - 1 && !userDraggedWipeRef.current) {
            const localProgress = Math.min(
              1,
              Math.max(0, (self.progress - (count - 1) / count) * count),
            );
            setWipePct(18 + localProgress * 64);
          }
        },
      });

      gsap.fromTo(
        '.stage-media-zoom',
        { scale: 1.1 },
        { scale: 1.01, ease: 'none', scrollTrigger: scrubCfg },
      );

      gsap.fromTo(
        '.stage-ghost-word',
        { xPercent: 14 },
        { xPercent: -18, ease: 'none', scrollTrigger: scrubCfg },
      );

      const mm = gsap.matchMedia();

      // Mobile (< 768px): crisp continuous horizontal scroll bar + gentle tactile card parallax
      mm.add('(max-width: 767px)', () => {
        if (stylesMobileBarRef.current) {
          gsap.fromTo(
            stylesMobileBarRef.current,
            { scaleX: 0.05 },
            { scaleX: 1, ease: 'none', scrollTrigger: { ...scrubCfg, scrub: 0.2 } },
          );
        }

        const mobileDeckTl = gsap.timeline({ scrollTrigger: scrubCfg });
        mobileDeckTl
          .fromTo(
            '.stage-center-deck',
            { scale: 0.97 },
            { scale: 1.015, duration: 1.4, ease: 'sine.inOut' },
          )
          .to('.stage-center-deck', { scale: 0.99, duration: 1.2, ease: 'sine.inOut' })
          .to('.stage-center-deck', { scale: 1.01, duration: 1.2, ease: 'sine.inOut' })
          .to('.stage-center-deck', { scale: 1, duration: 1, ease: 'sine.inOut' });

        const mobileOrbitTl = gsap.timeline({ scrollTrigger: { ...scrubCfg, scrub: 0.55 } });
        mobileOrbitTl
          .fromTo(
            '.stage-orbit-left',
            { xPercent: -36, yPercent: -50, y: 24 },
            { xPercent: -36, yPercent: -50, y: -24, duration: 4, ease: 'none' },
            0,
          )
          .fromTo(
            '.stage-orbit-right',
            { xPercent: 36, yPercent: -50, y: -24 },
            { xPercent: 36, yPercent: -50, y: 24, duration: 4, ease: 'none' },
            0,
          );
      });

      // Desktop (>= 768px): full vertical chapter rail + sweeping side orbit + ghost numeral
      mm.add('(min-width: 768px)', () => {
        if (stylesProgressBarRef.current) {
          gsap.fromTo(
            stylesProgressBarRef.current,
            { scaleY: 0.06 },
            { scaleY: 1, ease: 'none', scrollTrigger: { ...scrubCfg, scrub: 0.3 } },
          );
        }
        if (stylesProgressDotRef.current) {
          gsap.fromTo(
            stylesProgressDotRef.current,
            { top: '0%' },
            { top: '100%', ease: 'none', scrollTrigger: { ...scrubCfg, scrub: 0.3 } },
          );
        }

        const deckTl = gsap.timeline({ scrollTrigger: scrubCfg });
        deckTl
          .fromTo(
            '.stage-center-deck',
            { scale: 0.96, y: 14 },
            { scale: 1.02, y: -8, duration: 1.4, ease: 'sine.inOut' },
          )
          .to('.stage-center-deck', {
            scale: 0.99,
            y: 6,
            duration: 1.2,
            ease: 'sine.inOut',
          })
          .to('.stage-center-deck', {
            scale: 1.015,
            y: -4,
            duration: 1.2,
            ease: 'sine.inOut',
          })
          .to('.stage-center-deck', {
            scale: 1,
            y: 0,
            duration: 1,
            ease: 'sine.inOut',
          });

        const orbitTl = gsap.timeline({ scrollTrigger: { ...scrubCfg, scrub: 0.7 } });
        orbitTl
          .fromTo(
            '.stage-orbit-left',
            { y: 80, x: -8, scale: 0.92 },
            { y: -12, x: 4, scale: 1.03, duration: 2, ease: 'sine.inOut' },
            0,
          )
          .to('.stage-orbit-left', {
            y: -88,
            x: -4,
            scale: 0.95,
            duration: 2,
            ease: 'sine.inOut',
          })
          .fromTo(
            '.stage-orbit-right',
            { y: -80, x: 8, scale: 0.92 },
            { y: 12, x: -4, scale: 1.03, duration: 2, ease: 'sine.inOut' },
            0,
          )
          .to('.stage-orbit-right', {
            y: 88,
            x: 4,
            scale: 0.95,
            duration: 2,
            ease: 'sine.inOut',
          });

        gsap.fromTo(
          '.stage-ghost-num',
          { yPercent: 24, scale: 0.94 },
          { yPercent: -24, scale: 1.06, ease: 'none', scrollTrigger: scrubCfg },
        );
      });

      return () => mm.revert();
    },
    { scope: stylesRunwayRef },
  );

  // Kinetic text reveal when active chapter swaps (desktop & mobile)
  useGSAP(
    () => {
      gsap.fromTo(
        '.stage-active-meta',
        { y: 20, opacity: 0, clipPath: 'inset(0% 0% 25% 0%)' },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.52,
          stagger: 0.05,
          ease: 'power3.out',
          overwrite: true,
        },
      );
    },
    { scope: stylesRunwayRef, dependencies: [activeIdx] },
  );

  // 2) Portofolio Gallery — dual continuous editorial marquee (pause smoothly on hover)
  //    + lurus & rata (tanpa miring/skew/rotasi)
  useGSAP(
    () => {
      ribbonTopTweenRef.current = gsap.fromTo(
        '.portfolio-ribbon-top',
        { xPercent: 0 },
        {
          xPercent: -50,
          duration: 36,
          ease: 'none',
          repeat: -1,
        },
      );
      ribbonBottomTweenRef.current = gsap.fromTo(
        '.portfolio-ribbon-bottom',
        { xPercent: -50 },
        {
          xPercent: 0,
          duration: 42,
          ease: 'none',
          repeat: -1,
        },
      );

      gsap.from('.portfolio-heading-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: portfolioSectionRef.current,
          start: 'top 86%',
          once: true,
        },
      });
    },
    { scope: portfolioSectionRef },
  );

  // Per-card straight scroll choreography (re-runs cleanly whenever filter changes)
  useGSAP(
    () => {
      // Self-drawing straight editorial divider lines
      gsap.utils.toArray<HTMLElement>('.portfolio-band-divider').forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: line,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });

      // Straight upward card reveal batched by row (100% level — zero tilt or skew)
      const cards = gsap.utils.toArray<HTMLElement>('.portfolio-work-card');
      if (cards.length > 0) {
        gsap.set(cards, { y: 40, opacity: 0, scale: 0.975 });
        ScrollTrigger.batch(cards, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.72,
              stagger: 0.085,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            });
          },
        });
      }

      // Straight cinema aperture curtain wipe on card frames
      gsap.utils.toArray<HTMLElement>('.portfolio-card-clip').forEach((clip) => {
        gsap.fromTo(
          clip,
          { clipPath: 'inset(12% 0% 0% 0% round 20px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 20px)',
            duration: 0.8,
            ease: 'power3.out',
            clearProps: 'clipPath',
            scrollTrigger: {
              trigger: clip,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });

      // Continuous vertical window-depth parallax inside each straight card frame on scroll
      gsap.utils.toArray<HTMLElement>('.portfolio-inner-parallax').forEach((media) => {
        gsap.fromTo(
          media,
          { yPercent: -2, scale: 1.04 },
          {
            yPercent: 2,
            scale: 1.01,
            ease: 'none',
            scrollTrigger: {
              trigger: media.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          },
        );
      });
    },
    { scope: portfolioSectionRef, dependencies: [activeFilter, aspectFilter], revertOnUpdate: true },
  );

  const jumpToChapter = (idx: number) => {
    const wrapped = (idx + SHOWCASE_CHAPTERS.length) % SHOWCASE_CHAPTERS.length;
    setActiveIdx(wrapped);
    const runway = stylesRunwayRef.current;
    if (!runway) return;
    const top = runway.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
    const targetY = top + ((wrapped + 0.08) / SHOWCASE_CHAPTERS.length) * scrollable;
    if (onScrollToY) {
      onScrollToY(targetY);
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* ===================================================================== */}
      {/* SECTION 1 (#karya): "LIMA GAYA" — SCROLL-DRIVEN RUNWAY (MOBILE + DESKTOP) */}
      {/* ===================================================================== */}
      <section
        id="karya"
        ref={stylesRunwayRef}
        className="relative h-[380svh] scroll-mt-0 overflow-x-clip bg-[#F6F5F1] text-[#141413] md:h-[460vh]"
      >
        <div className="sticky top-0 flex h-[100svh] w-full flex-col overflow-hidden pb-[68px] pt-[72px] md:justify-center md:py-0">
          <div
            aria-hidden="true"
            className="stage-ghost-word font-editorial pointer-events-none absolute inset-x-0 bottom-4 whitespace-nowrap text-center text-[clamp(4.5rem,16vw,14rem)] italic leading-none text-[#141413]/[0.03] will-change-transform md:bottom-6"
          >
            {activeChapter.title} · {activeRatio} · {activeChapter.title}
          </div>

          <div
            aria-hidden="true"
            className="stage-ghost-num font-editorial pointer-events-none absolute right-[4%] top-1/2 hidden -translate-y-1/2 select-none text-[clamp(10rem,28vw,26rem)] leading-none text-[#141413]/[0.045] will-change-transform md:block"
          >
            {activeChapter.index}
          </div>

          <div className="relative z-10 mx-auto flex h-full w-full max-w-[1400px] flex-col justify-between px-5 sm:px-8 md:grid md:h-auto md:grid-cols-12 md:items-center md:gap-6 md:px-8 md:py-0 lg:gap-8 lg:px-12">
            {/* Mobile Compact Chapter Bar + Continuous Scroll Progress (< md) */}
            <div className="shrink-0 md:hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-[11px] uppercase tracking-[0.12em] text-[#8A877F]">
                    Lima gaya
                  </span>
                  <span className="text-[10px] text-[#8A877F]/80">· Scroll</span>
                </div>
                <div className="flex items-center gap-1">
                  {SHOWCASE_CHAPTERS.map((ch, idx) => {
                    const isActive = idx === activeIdx;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => jumpToChapter(idx)}
                        aria-label={`${ch.index} ${ch.shortLabel}`}
                        className={`rounded-[7px] px-2 py-0.5 font-mono-tabular text-[11px] transition-colors ${
                          isActive
                            ? 'bg-[#141413] font-medium text-[#F6F5F1]'
                            : 'text-[#8A877F] hover:text-[#141413]'
                        }`}
                      >
                        {ch.index}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-[#141413]/10">
                <div
                  ref={stylesMobileBarRef}
                  aria-hidden="true"
                  className="h-full w-full origin-left bg-[#141413] will-change-transform"
                />
              </div>
            </div>

            {/* Desktop Left Vertical Chapter Rail (01 -> 05) */}
            <div className="hidden md:col-span-2 md:flex md:items-center md:gap-5">
              <div className="relative h-64 w-px bg-[#141413]/15">
                <div
                  ref={stylesProgressBarRef}
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-full w-[1.5px] origin-top bg-[#141413] will-change-transform"
                />
                <div
                  ref={stylesProgressDotRef}
                  aria-hidden="true"
                  className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F6F5F1] bg-[#141413] shadow-sm will-change-transform"
                />
              </div>

              <div className="flex flex-col gap-3.5">
                <span className="font-mono-tabular text-[11px] text-[#8A877F]">Lima gaya</span>
                {SHOWCASE_CHAPTERS.map((ch, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => jumpToChapter(idx)}
                      className={`group flex items-center gap-2.5 text-left transition-all duration-300 ${
                        isActive
                          ? 'translate-x-1.5 font-medium text-[#141413]'
                          : 'text-[#8A877F] hover:text-[#141413]'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px]">{ch.index}</span>
                      <span className="text-xs">{ch.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Centerpiece Stage — Scroll-Driven Morphing Frame + Orbiting Side Previews */}
            <div
              onTouchStart={(e) => {
                if (activeChapter.serviceId === 'motion_control') return;
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
                touchStartYRef.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                if (activeChapter.serviceId === 'motion_control') return;
                const startX = touchStartXRef.current;
                const startY = touchStartYRef.current;
                touchStartXRef.current = null;
                touchStartYRef.current = null;
                const touch = e.changedTouches[0];
                if (startX === null || startY === null || !touch) return;
                const deltaX = touch.clientX - startX;
                const deltaY = touch.clientY - startY;
                if (Math.abs(deltaX) > 64 && Math.abs(deltaX) > Math.abs(deltaY) * 1.6) {
                  if (deltaX < 0) jumpToChapter(activeIdx + 1);
                  else jumpToChapter(activeIdx - 1);
                }
              }}
              className="relative my-2 flex min-h-0 flex-1 items-center justify-center md:col-span-6 md:my-0 md:min-h-[480px] lg:col-span-5"
            >
              {/* Aesthetic Previous Style Preview (Scroll-Orbiting + Tappable) */}
              <button
                type="button"
                onClick={() => jumpToChapter(activeIdx - 1)}
                aria-label={`Lihat gaya sebelumnya: ${prevChapter.title}`}
                className={`stage-orbit-left group absolute left-0 top-1/2 z-0 -translate-x-[36%] -translate-y-1/2 overflow-hidden rounded-[14px] border border-[#141413]/12 bg-[#141413] shadow-[0_14px_34px_rgba(20,20,19,0.16)] transition-opacity duration-500 will-change-transform md:-left-8 md:top-8 md:translate-x-0 md:translate-y-0 md:rounded-[16px] md:border-2 md:border-[#F6F5F1] md:shadow-xl ${
                  isChapterLandscape
                    ? 'hidden md:block md:w-32 md:opacity-40'
                    : 'w-[28vw] max-w-[116px] opacity-80 hover:opacity-100 md:w-36 md:opacity-80'
                }`}
              >
                <img
                  src={prevChapter.aspectRatio === '16:9' ? prevChapter.wideImageSrc : prevChapter.imageSrc}
                  alt=""
                  width={360}
                  height={480}
                  className={`${
                    prevChapter.aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/14]'
                  } w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105 md:opacity-100`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#141413]/65 via-[#141413]/20 to-transparent md:hidden"
                />
                <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-[#141413]/75 px-2 py-0.5 font-mono-tabular text-[10px] text-[#F6F5F1] backdrop-blur-sm md:hidden">
                  {prevChapter.index}
                </span>
              </button>

              {/* Aesthetic Next Style Preview (Scroll-Orbiting + Tappable) */}
              <button
                type="button"
                onClick={() => jumpToChapter(activeIdx + 1)}
                aria-label={`Lihat gaya berikutnya: ${nextChapter.title}`}
                className={`stage-orbit-right group absolute right-0 top-1/2 z-0 translate-x-[36%] -translate-y-1/2 overflow-hidden rounded-[14px] border border-[#141413]/12 bg-[#141413] shadow-[0_14px_34px_rgba(20,20,19,0.16)] transition-opacity duration-500 will-change-transform md:-right-8 md:bottom-8 md:top-auto md:translate-x-0 md:translate-y-0 md:rounded-[16px] md:border-2 md:border-[#F6F5F1] md:shadow-xl ${
                  isChapterLandscape
                    ? 'hidden md:block md:w-32 md:opacity-40'
                    : 'w-[28vw] max-w-[116px] opacity-80 hover:opacity-100 md:w-36 md:opacity-80'
                }`}
              >
                <img
                  src={nextChapter.aspectRatio === '16:9' ? nextChapter.wideImageSrc : nextChapter.imageSrc}
                  alt=""
                  width={360}
                  height={480}
                  className={`${
                    nextChapter.aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/14]'
                  } w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105 md:opacity-100`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#141413]/65 via-[#141413]/20 to-transparent md:hidden"
                />
                <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-[#141413]/75 px-2 py-0.5 font-mono-tabular text-[10px] text-[#F6F5F1] backdrop-blur-sm md:hidden">
                  {nextChapter.index}
                </span>
              </button>

              {/* Morphing Showcase Frame — Fits Sticky Mobile 100svh Cleanly & Morphs 9:16 <-> 16:9 */}
              <div
                className={`stage-center-deck relative z-10 overflow-hidden rounded-[20px] bg-[#141413] shadow-[0_24px_60px_rgba(20,20,19,0.22)] ring-1 ring-[#141413]/12 transition-[width,height,aspect-ratio] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform md:rounded-[18px] ${
                  isChapterLandscape
                    ? 'aspect-video w-full max-w-[92vw] max-h-[34svh] md:max-h-none md:w-[430px] lg:w-[500px]'
                    : 'aspect-[9/14] h-full max-h-[45svh] w-auto max-w-[74vw] md:h-auto md:max-h-none md:w-[290px] lg:w-[340px]'
                }`}
              >
                {SHOWCASE_CHAPTERS.map((ch, idx) => {
                  const isActive = idx === activeIdx;
                  const isNear = Math.abs(idx - activeIdx) <= 1;
                  const isPast = idx < activeIdx;
                  const chRatio = getChapterRatio(ch);
                  return (
                    <div
                      key={ch.id}
                      style={{
                        transform: isActive
                          ? 'translate3d(0, 0, 0) scale(1)'
                          : isPast
                            ? 'translate3d(0, -10%, 0) scale(0.94)'
                            : 'translate3d(0, 12%, 0) scale(0.94)',
                        clipPath: isActive
                          ? 'inset(0% 0% 0% 0%)'
                          : isPast
                            ? 'inset(0% 0% 12% 0%)'
                            : 'inset(12% 0% 0% 0%)',
                        opacity: isActive ? 1 : 0,
                        pointerEvents: isActive ? 'auto' : 'none',
                      }}
                      className="absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                    >
                      <StageVisualMedia
                        chapter={ch}
                        aspectRatio={chRatio}
                        isActive={isActive}
                        isNear={isNear}
                        wipePct={wipePct}
                        onWipeChange={(v) => {
                          userDraggedWipeRef.current = true;
                          setWipePct(v);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom (Mobile, safe clearance above floating HUD/Chat) / Right (Desktop): Metadata & Actions */}
            <div className="shrink-0 pt-2 md:col-span-4 md:pt-0 md:pl-2 lg:col-span-5 lg:pl-8">
              <div className="stage-active-meta flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-[#8A877F] md:gap-3 md:text-xs">
                  <span className="font-medium text-[#141413]">{activeChapter.index}</span>
                  <span aria-hidden="true" className="h-px w-4 bg-[#141413]/25 md:w-6" />
                  <span>0{SHOWCASE_CHAPTERS.length}</span>
                  <span aria-hidden="true" className="text-[#141413]/25">
                    ·
                  </span>
                  <span className="text-[#5F5D57]">
                    {isChapterLandscape ? '16:9 Landscape' : '9:16 Vertikal'}
                  </span>
                </div>

                {/* Live Per-Style Dual-Format Switcher */}
                <div
                  role="group"
                  aria-label="Ubah orientasi pratinjau gaya"
                  className="inline-flex items-center rounded-[8px] border border-[#141413]/12 bg-[#ECEAE3]/80 p-0.5 font-mono-tabular text-[11px]"
                >
                  {(['16:9', '9:16'] as const).map((ratio) => {
                    const on = activeRatio === ratio;
                    return (
                      <button
                        key={ratio}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setChapterRatios((prev) => ({ ...prev, [activeChapter.id]: ratio }))
                        }
                        className={`rounded-[6px] px-2.5 py-0.5 md:py-1 ${
                          on
                            ? 'bg-[#141413] font-medium text-[#F6F5F1]'
                            : 'text-[#5F5D57] hover:text-[#141413]'
                        }`}
                      >
                        {ratio}
                      </button>
                    );
                  })}
                </div>
              </div>

              <h2 className="stage-active-meta font-editorial mt-2 text-[30px] leading-[1.02] tracking-[-0.02em] text-[#141413] sm:text-4xl md:mt-4 md:text-5xl lg:text-6xl">
                {activeChapter.title}
              </h2>

              <p className="stage-active-meta mt-1.5 line-clamp-2 max-w-sm text-[13px] leading-snug text-[#5F5D57] md:mt-4 md:line-clamp-none md:text-base md:leading-relaxed">
                {activeChapter.caption}
              </p>

              <div className="stage-active-meta mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-t border-[#141413]/10 pt-2.5 md:mt-6 md:gap-x-4 md:pt-5">
                <span className="font-mono-tabular text-sm font-medium text-[#141413]">
                  {activeChapter.priceRange}
                </span>
                <span className="text-xs text-[#8A877F]">
                  1 hari jadi · 1x revisi
                </span>
              </div>

              <div className="stage-active-meta mt-3 grid grid-cols-2 gap-2.5 md:mt-7 md:flex md:flex-wrap md:items-center md:gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onSelectChapterOrder(
                      activeChapter.serviceId,
                      activeChapter.styleId,
                      activeChapter.defaultDuration,
                      activeRatio,
                    )
                  }
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#141413] px-4 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#2A2A27] md:h-11 md:px-5"
                >
                  <span>Pesan Gaya Ini</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
                <a
                  href="#portofolio"
                  className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#141413]/18 bg-white/60 px-4 text-xs font-medium text-[#141413] transition-colors hover:bg-white md:h-11 md:bg-transparent md:px-5"
                >
                  Lihat Portofolio
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2 (#portofolio): 16:9 LANDSCAPE & 9:16 VERTIKAL PORTOFOLIO    */}
      {/* ===================================================================== */}
      <section
        id="portofolio"
        ref={portfolioSectionRef}
        className="scroll-mt-20 overflow-hidden border-t border-[#141413]/10 bg-[#ECEAE3]/55 py-24 text-[#141413] sm:py-32"
      >
        {/* Continuous Opposite-Direction Editorial Marquee (both rows match Instrument Serif italic, pause smoothly on hover) */}
        <div
          aria-label="Ringkasan layanan dan keunggulan serupai"
          className="mb-14 space-y-2.5 overflow-hidden border-y border-[#141413]/10 py-4 [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]"
        >
          <div
            onMouseEnter={() => {
              if (ribbonTopTweenRef.current) {
                gsap.to(ribbonTopTweenRef.current, {
                  timeScale: 0,
                  duration: 0.4,
                  ease: 'power2.out',
                  overwrite: true,
                });
              }
            }}
            onMouseLeave={() => {
              if (ribbonTopTweenRef.current) {
                gsap.to(ribbonTopTweenRef.current, {
                  timeScale: 1,
                  duration: 0.55,
                  ease: 'power2.out',
                  overwrite: true,
                });
              }
            }}
            className="portfolio-ribbon-top font-editorial flex w-max cursor-default items-center whitespace-nowrap text-2xl italic text-[#141413]/72 will-change-transform sm:text-[26px]"
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-10 pr-10">
                {[
                  'Video Kreator (UGC)',
                  'Vlog & OOTD',
                  'Promosi Produk',
                  'Animasi Iklan (Motion Graphics)',
                  'Ganti Karakter (Motion Control)',
                  '1 Hari Jadi',
                ].map((label, idx) => (
                  <span key={`${dup}-${idx}`} className="flex items-center gap-10">
                    <span className="transition-colors duration-200 hover:text-[#141413]">
                      {label}
                    </span>
                    <span aria-hidden="true" className="text-[#141413]/25">
                      —
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>

          <div
            onMouseEnter={() => {
              if (ribbonBottomTweenRef.current) {
                gsap.to(ribbonBottomTweenRef.current, {
                  timeScale: 0,
                  duration: 0.4,
                  ease: 'power2.out',
                  overwrite: true,
                });
              }
            }}
            onMouseLeave={() => {
              if (ribbonBottomTweenRef.current) {
                gsap.to(ribbonBottomTweenRef.current, {
                  timeScale: 1,
                  duration: 0.55,
                  ease: 'power2.out',
                  overwrite: true,
                });
              }
            }}
            className="portfolio-ribbon-bottom font-editorial flex w-max cursor-default items-center whitespace-nowrap text-2xl italic text-[#141413]/42 will-change-transform sm:text-[26px]"
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-10 pr-10">
                {[
                  'Format 16:9 Landscape & 9:16 Vertikal',
                  'Siap Tayang 24 Jam',
                  'Visual Tajam 1080p',
                  'Termasuk 1x Revisi',
                  'Mulai Rp30k',
                ].map((label, idx) => (
                  <span key={`${dup}-${idx}`} className="flex items-center gap-10">
                    <span className="transition-colors duration-200 hover:text-[#141413]">
                      {label}
                    </span>
                    <span aria-hidden="true" className="text-[#141413]/22">
                      —
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          {/* Header */}
          <div className="portfolio-heading-reveal">
            <h2 className="font-editorial text-4xl leading-[0.98] tracking-[-0.02em] text-[#141413] sm:text-5xl lg:text-6xl">
              Portofolio
            </h2>
            <p className="mt-2 text-sm text-[#5F5D57]">
              Tersedia format 16:9 dan 9:16. Klik karya untuk memutar.
            </p>
          </div>

          {/* Unified Filter Toolbar (2x2 clean grid on mobile -> single row on desktop; zero scrollbar, zero clipping) */}
          <div className="portfolio-heading-reveal mt-8 flex flex-col gap-3 border-y border-[#141413]/10 py-3.5 md:flex-row md:items-center md:justify-between">
            {/* Concise Service Category Selector */}
            <div
              role="tablist"
              aria-label="Filter kategori portofolio"
              className="grid grid-cols-2 gap-1 rounded-[10px] border border-[#141413]/10 bg-[#F6F5F1] p-1 sm:inline-flex sm:w-auto sm:items-center"
            >
              {PORTFOLIO_TABS.map((tab) => {
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`rounded-[7px] px-3 py-1.5 text-center text-xs whitespace-nowrap ${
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

            {/* Compact Format Switch */}
            <div className="flex items-center justify-between gap-3 md:justify-end">
              <span className="font-mono-tabular text-[11px] text-[#8A877F]">Format</span>
              <div
                role="group"
                aria-label="Filter orientasi video"
                className="inline-flex items-center rounded-[10px] border border-[#141413]/10 bg-[#F6F5F1] p-1 font-mono-tabular text-[11px]"
              >
                {ASPECT_FILTERS.map((af) => {
                  const on = aspectFilter === af.id;
                  return (
                    <button
                      key={af.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setAspectFilter(af.id)}
                      className={`rounded-[7px] px-2.5 py-1 ${
                        on
                          ? 'bg-[#141413] font-medium text-[#F6F5F1]'
                          : 'text-[#5F5D57] hover:text-[#141413]'
                      }`}
                    >
                      {af.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            key={`${activeFilter}-${aspectFilter}`}
            className="portfolio-works-root mt-12 space-y-16"
          >
            {filteredWorks.length === 0 ? (
              <div className="rounded-[16px] border border-[#141413]/10 bg-[#F6F5F1] p-10 text-center text-sm text-[#5F5D57]">
                Belum ada contoh karya untuk kombinasi kategori &amp; orientasi ini.
              </div>
            ) : (
              <>
                {/* 16:9 WIDESCREEN LANDSCAPE SHOWCASE BAND (Varied Editorial 2-Up + 3-Up Rhythm) */}
                {landscapeWorks.length > 0 && (
                  <div>
                    <div className="mb-5">
                      <div className="flex items-center justify-between pb-3">
                        <span className="text-xs font-medium text-[#141413]">
                          Format Landscape · 16:9
                        </span>
                        <span className="font-mono-tabular text-xs text-[#8A877F]">
                          YouTube · Web · Commercial
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="portfolio-band-divider h-px w-full origin-left bg-[#141413]/12 will-change-transform"
                      />
                    </div>

                    {landscapeWorks.length === 5 ? (
                      <div className="space-y-8">
                        <div className="grid grid-cols-1 gap-7 lg:grid-cols-2 lg:gap-8">
                          {landscapeWorks.slice(0, 2).map((work) => (
                            <PortfolioCard
                              key={work.id}
                              work={work}
                              onOpen={() => {
                                setLightboxWipe(48);
                                setLightboxWork(work);
                              }}
                            />
                          ))}
                        </div>
                        <div className="grid grid-cols-1 gap-7 md:grid-cols-3 lg:gap-8">
                          {landscapeWorks.slice(2).map((work) => (
                            <PortfolioCard
                              key={work.id}
                              work={work}
                              onOpen={() => {
                                setLightboxWipe(48);
                                setLightboxWork(work);
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`grid grid-cols-1 gap-7 lg:gap-8 ${
                          landscapeWorks.length === 1
                            ? 'mx-auto max-w-4xl'
                            : landscapeWorks.length === 3
                              ? 'md:grid-cols-3'
                              : 'lg:grid-cols-2'
                        }`}
                      >
                        {landscapeWorks.map((work) => (
                          <PortfolioCard
                            key={work.id}
                            work={work}
                            onOpen={() => {
                              setLightboxWipe(48);
                              setLightboxWork(work);
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 9:16 VERTICAL REEL STRAIGHT PARALLAX GALLERY */}
                {verticalWorks.length > 0 && (
                  <div>
                    <div className="mb-6">
                      <div className="flex items-center justify-between pb-3">
                        <span className="text-xs font-medium text-[#141413]">
                          Format Vertikal · 9:16
                        </span>
                        <span className="font-mono-tabular text-xs text-[#8A877F]">
                          TikTok · Reels · Shorts
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="portfolio-band-divider h-px w-full origin-left bg-[#141413]/12 will-change-transform"
                      />
                    </div>

                    <div className="portfolio-vertical-grid grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                      {verticalWorks.map((work) => {
                        return (
                          <PortfolioCard
                            key={work.id}
                            work={work}
                            onOpen={() => {
                              setLightboxWipe(48);
                              setLightboxWork(work);
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ADAPTIVE EDITORIAL VIDEO LIGHTBOX (Widescreen 16:9 Cinema vs Portrait 9:16 Split) */}
        {lightboxWork && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau portofolio ${lightboxWork.title}`}
            data-lenis-prevent
            style={{ overscrollBehavior: 'contain' }}
            onClick={() => setLightboxWork(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/82 p-3 backdrop-blur-md sm:p-4"
          >
            <div
              data-lenis-prevent
              data-modal-scroll
              style={{ overscrollBehavior: 'contain' }}
              onClick={(e) => e.stopPropagation()}
              className={`animate-modal-rise relative max-h-[92svh] w-full overflow-y-auto rounded-[24px] bg-[#F6F5F1] p-4 shadow-2xl md:p-5 ${
                lightboxWork.aspectRatio === '16:9'
                  ? 'max-w-5xl'
                  : 'grid max-w-4xl grid-cols-1 md:grid-cols-[1.05fr_1fr]'
              }`}
            >
              {/* Dedicated Mobile Top Bar so Close (X) NEVER overlaps video badges */}
              <div className="mb-3 flex items-center justify-between gap-3 md:hidden">
                <div className="min-w-0">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#8A877F]">
                    {lightboxWork.styleTag} · {lightboxWork.aspectRatio}
                  </div>
                  <div className="font-editorial truncate text-xl leading-tight text-[#141413]">
                    {lightboxWork.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxWork(null)}
                  aria-label="Tutup pratinjau portofolio"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#141413]/12 bg-white text-[#141413] shadow-xs"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                </button>
              </div>

              {/* Desktop Floating Close Button */}
              <button
                type="button"
                onClick={() => setLightboxWork(null)}
                aria-label="Tutup pratinjau portofolio"
                className="absolute right-5 top-5 z-30 hidden h-9 w-9 items-center justify-center rounded-full bg-[#ECEAE3] text-[#141413] shadow-sm hover:bg-white md:flex"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>

              {/* Video / Photo Frame */}
              <div
                className={`relative w-full overflow-hidden rounded-[18px] bg-[#141413] ${
                  lightboxWork.aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[4/5]'
                }`}
              >
                {lightboxWork.serviceId === 'motion_control' ? (
                  <MotionControlWipePlate
                    imageSrc={lightboxWork.imageSrc}
                    beforeImageSrc={lightboxWork.beforeImageSrc}
                    afterVideoSrc={lightboxWork.videoSrc}
                    beforeVideoSrc={lightboxWork.beforeVideoSrc}
                    imageAlt={lightboxWork.imageAlt}
                    isActive
                    wipePct={lightboxWipe}
                    onWipeChange={setLightboxWipe}
                    followHover
                    showAudioToggle
                  />
                ) : lightboxWork.videoSrc ? (
                  <video
                    src={lightboxWork.videoSrc}
                    poster={lightboxWork.imageSrc}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full object-contain bg-[#141413]"
                  />
                ) : (
                  <img
                    src={lightboxWork.imageSrc}
                    alt={lightboxWork.imageAlt}
                    width={lightboxWork.aspectRatio === '16:9' ? 1280 : 900}
                    height={lightboxWork.aspectRatio === '16:9' ? 720 : 1125}
                    className="h-full w-full object-cover"
                  />
                )}
                {lightboxWork.videoSrc && (
                  <PortfolioWatermark className="absolute bottom-3 left-3 z-30 text-base sm:bottom-4 sm:left-4 sm:text-lg" />
                )}
              </div>

              {/* Metadata & CTA (Horizontal compact bar for 16:9 cinema, vertical column for 9:16) */}
              {lightboxWork.aspectRatio === '16:9' ? (
                <div className="mt-5 flex flex-col justify-between gap-5 px-2 pb-1 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-[6px] bg-white px-2.5 py-1 font-medium text-[#141413]">
                        Gaya: {lightboxWork.styleTag}
                      </span>
                      <span className="font-mono-tabular text-[#5F5D57]">
                        16:9 Landscape · {lightboxWork.durationSec} detik ·{' '}
                        {formatIdr(
                          getServiceById(lightboxWork.serviceId)?.pricesIdr[
                            lightboxWork.durationSec
                          ] ?? 0,
                        )}
                      </span>
                    </div>
                    <h3 className="font-editorial mt-2.5 text-3xl leading-tight text-[#141413] sm:text-4xl">
                      {lightboxWork.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#5F5D57]">
                      {lightboxWork.clientHint} · Selesai 1 hari · Termasuk 1x revisi
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const chosen = lightboxWork;
                      setLightboxWork(null);
                      onSelectChapterOrder(
                        chosen.serviceId,
                        chosen.styleId,
                        chosen.durationSec,
                        chosen.aspectRatio,
                      );
                    }}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#141413] px-6 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#262421]"
                  >
                    <span>Pesan Gaya Serupa (16:9)</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col justify-between p-5 sm:p-7">
                  <div>
                    <span className="inline-flex rounded-full border border-[#141413]/15 bg-white px-3 py-1 text-xs font-medium text-[#141413]">
                      Gaya: {lightboxWork.styleTag}
                    </span>

                    <h3 className="font-editorial mt-4 text-4xl leading-tight text-[#141413]">
                      {lightboxWork.title}
                    </h3>

                    <div className="mt-6 space-y-3 border-y border-[#141413]/10 py-4 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#8A877F]">Klien / Niche</span>
                        <span className="font-medium text-[#141413]">
                          {lightboxWork.clientHint}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A877F]">Format</span>
                        <span className="font-mono-tabular font-medium text-[#141413]">
                          {lightboxWork.aspectRatio} Vertikal
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A877F]">Durasi</span>
                        <span className="font-mono-tabular font-medium text-[#141413]">
                          {lightboxWork.durationSec} detik
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A877F]">Estimasi Harga</span>
                        <span className="font-mono-tabular font-medium text-[#141413]">
                          {formatIdr(
                            getServiceById(lightboxWork.serviceId)?.pricesIdr[
                              lightboxWork.durationSec
                            ] ?? 0,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A877F]">Pengerjaan</span>
                        <span className="font-medium text-[#141413]">1 hari (24 jam)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A877F]">Revisi</span>
                        <span className="font-medium text-[#141413]">Termasuk 1x revisi</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = lightboxWork;
                        setLightboxWork(null);
                        onSelectChapterOrder(
                          chosen.serviceId,
                          chosen.styleId,
                          chosen.durationSec,
                          chosen.aspectRatio,
                        );
                      }}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#141413] text-sm font-medium text-[#F6F5F1] transition-colors hover:bg-[#262421]"
                    >
                      <span>Pesan Gaya Serupa</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
