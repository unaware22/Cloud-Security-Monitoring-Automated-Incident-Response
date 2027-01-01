import type { DurationSec, ServiceId, VideoAspectRatio } from '../../shared/catalog';

export interface ShowcaseChapter {
  readonly id: string;
  readonly index: string;
  readonly styleBadge: string;
  readonly shortLabel: string;
  readonly title: string;
  readonly categoryLabel: string;
  readonly plainHint: string;
  readonly caption: string;
  readonly serviceId: ServiceId;
  readonly styleId: string;
  readonly defaultDuration: DurationSec;
  readonly aspectRatio: VideoAspectRatio;
  readonly priceRange: string;
  /** Visual poster vertikal 9:16 */
  readonly imageSrc: string;
  /** Visual poster horizontal 16:9 */
  readonly wideImageSrc: string;
  readonly imageAlt: string;
  /** Video vertikal 9:16 (atau video utama) terkompresi web (/portfolio/web/*.mp4) */
  readonly videoSrc?: string;
  /** Video horizontal 16:9 terkompresi web (/portfolio/web/*.mp4) */
  readonly wideVideoSrc?: string;
  /** Orientasi asli videoSrc */
  readonly videoAspectRatio?: VideoAspectRatio;
  /** Khusus Motion Control: pasangan video & poster asli (before) untuk perbandingan before/after */
  readonly beforeVideoSrc?: string;
  readonly beforeImageSrc?: string;
  /** Khusus Motion Control horizontal 16:9: pasangan video & poster asli (before) */
  readonly wideBeforeVideoSrc?: string;
  readonly wideBeforeImageSrc?: string;
}

export interface PortfolioWorkItem {
  readonly id: string;
  readonly title: string;
  readonly styleTag: string;
  readonly serviceId: ServiceId;
  readonly styleId: string;
  readonly durationSec: DurationSec;
  readonly aspectRatio: VideoAspectRatio;
  readonly clientHint: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
  /** File video web terkompresi di `public/portfolio/web/` */
  readonly videoSrc?: string;
  /** Khusus Motion Control: pasangan video & poster asli (before) */
  readonly beforeVideoSrc?: string;
  readonly beforeImageSrc?: string;
}

export const STUDIO_CONFIG = {
  brandName: 'serupai',
  domain: 'serupai.my.id',
  city: 'Jakarta',
  email: 'halo@serupai.my.id',
  whatsappNumber: '6289674376599',
  whatsappDisplay: '0896-7437-6599',
  whatsappPrefill: 'Halo serupai, saya mau tanya tentang jasa pembuatan video AI.',
  classPriceIdr: 249_000,
  classWhatsappPrefill:
    'Halo serupai, saya mau Join Kelas Produksi Video AI (Rp 249.000). Boleh info cara pendaftarannya?',
  instagram: '@serupai.my.id',
  tiktok: '@serupai.my.id',
  heroVideo: '/media/hero-bg.mp4',
  heroImage: '/media/hero-bg-poster.jpg',
  heroAlt: 'Permukaan air gelap sinematik berkilau cahaya hangat saat senja',
} as const;

export const SHOWCASE_CHAPTERS: readonly ShowcaseChapter[] = [
  {
    id: 'ch-ugc-vlog',
    index: '01',
    styleBadge: 'Gaya: Vlog',
    shortLabel: 'Vlog',
    title: 'Video Vlog (UGC)',
    categoryLabel: 'Video Kreator (UGC) · 9:16 & 16:9',
    plainHint: 'Video kreator berbicara natural',
    caption: 'Natural seperti direkam langsung oleh kreator asli — tersedia vertikal 9:16 dan horizontal 16:9.',
    serviceId: 'ugc',
    styleId: 'vlog',
    defaultDuration: 15,
    aspectRatio: '9:16',
    priceRange: 'Rp40k – Rp125k',
    imageSrc: '/portfolio/web/shibuya-dusk-vlog.jpg?v=20261211-watermark',
    wideImageSrc: '/portfolio/web/ugc-vlog-wide.jpg?v=20261211-watermark',
    imageAlt: 'Contoh gaya video Vlog Shibuya Dusk Walk & Landscape Vlog',
    videoSrc: '/portfolio/web/shibuya-dusk-vlog.mp4?v=20261211-watermark',
    wideVideoSrc: '/portfolio/web/ugc-vlog-wide.mp4?v=20261211-watermark',
    videoAspectRatio: '9:16',
  },
  {
    id: 'ch-ugc-ootd',
    index: '02',
    styleBadge: 'Gaya: OOTD',
    shortLabel: 'OOTD',
    title: 'Video OOTD (UGC)',
    categoryLabel: 'Video Kreator (UGC) · 9:16 & 16:9',
    plainHint: 'Lookbook fashion & tekstur kain nyata',
    caption: 'Lookbook harian dengan gerak & tekstur kain nyata untuk Reels maupun YouTube.',
    serviceId: 'ugc',
    styleId: 'ootd',
    defaultDuration: 15,
    aspectRatio: '9:16',
    priceRange: 'Rp40k – Rp125k',
    imageSrc: '/portfolio/web/airport-outfit-check.jpg?v=20261211-watermark',
    wideImageSrc: '/portfolio/web/european-ootd-wide.jpg?v=20261211-watermark',
    imageAlt: 'Contoh gaya video OOTD Airport & European Street',
    videoSrc: '/portfolio/web/airport-outfit-check.mp4?v=20261211-watermark',
    wideVideoSrc: '/portfolio/web/european-ootd-wide.mp4?v=20261211-watermark',
    videoAspectRatio: '9:16',
  },
  {
    id: 'ch-ugc-product',
    index: '03',
    styleBadge: 'Gaya: Promosi Produk',
    shortLabel: 'Promosi Produk',
    title: 'Promosi Produk',
    categoryLabel: 'Video Kreator (UGC) · 9:16 & 16:9',
    plainHint: 'Iklan fokus detail & tekstur produk',
    caption: 'Detail produk tajam untuk iklan TikTok, website, hingga layar toko landscape.',
    serviceId: 'ugc',
    styleId: 'product_promo',
    defaultDuration: 15,
    aspectRatio: '9:16',
    priceRange: 'Rp40k – Rp125k',
    imageSrc: '/portfolio/web/morning-skincare-stage.jpg?v=20261211-watermark',
    wideImageSrc: '/portfolio/web/craft-boss-latte-wide.jpg?v=20261211-watermark',
    imageAlt: 'Contoh gaya video Promosi Produk Morning Skincare & Craft Boss Latte',
    videoSrc: '/portfolio/web/morning-skincare-stage.mp4?v=20261211-watermark',
    wideVideoSrc: '/portfolio/web/craft-boss-latte-wide.mp4?v=20261211-watermark',
    videoAspectRatio: '9:16',
  },
  {
    id: 'ch-motion-graphics',
    index: '04',
    styleBadge: 'Gaya: Animasi Iklan',
    shortLabel: 'Animasi Iklan',
    title: 'Animasi Iklan',
    categoryLabel: 'Animasi Iklan (Motion Graphics) · 16:9 & 9:16',
    plainHint: 'Animasi iklan teks, harga & grafis 60fps',
    caption: 'Grafis gerak 60fps yang bersih dalam format landscape 16:9 maupun vertikal.',
    serviceId: 'motion_graphics',
    styleId: 'social_promo',
    defaultDuration: 30,
    aspectRatio: '16:9',
    priceRange: 'Rp50k – Rp150k',
    imageSrc: '/portfolio/web/kfc-indonesia-commercial.jpg?v=20261211-watermark',
    wideImageSrc: '/portfolio/web/kfc-indonesia-commercial.jpg?v=20261211-watermark',
    imageAlt: 'Contoh Animasi Iklan 16:9 KFC Indonesia Commercial',
    videoSrc: '/portfolio/web/kfc-indonesia-commercial.mp4?v=20261211-watermark',
    wideVideoSrc: '/portfolio/web/kfc-indonesia-commercial.mp4?v=20261211-watermark',
    videoAspectRatio: '16:9',
  },
  {
    id: 'ch-motion-control',
    index: '05',
    styleBadge: 'Gaya: Ganti Karakter',
    shortLabel: 'Ganti Karakter',
    title: 'Ganti Karakter',
    categoryLabel: 'Ganti Karakter (Motion Control) · 9:16 & 16:9',
    plainHint: 'Ganti orang di video jadi karakter custom',
    caption: 'Gerakan video asli utuh, karakternya diganti custom — geser garis untuk lihat before & after.',
    serviceId: 'motion_control',
    styleId: 'custom_model',
    defaultDuration: 15,
    aspectRatio: '9:16',
    priceRange: 'Rp30k – Rp90k',
    imageSrc: '/portfolio/web/mc-after.jpg?v=20261211-watermark',
    beforeImageSrc: '/portfolio/web/mc-before.jpg?v=20261211-watermark',
    wideImageSrc: '/portfolio/web/mc-wide-after.jpg?v=20261211-watermark',
    wideBeforeImageSrc: '/portfolio/web/mc-wide-before.jpg?v=20261211-watermark',
    imageAlt: 'Contoh Ganti Karakter Motion Control sebelum dan sesudah',
    videoSrc: '/portfolio/web/mc-after.mp4?v=20261211-watermark',
    beforeVideoSrc: '/portfolio/web/mc-before.mp4?v=20261211-watermark',
    wideVideoSrc: '/portfolio/web/mc-wide-after.mp4?v=20261211-watermark',
    wideBeforeVideoSrc: '/portfolio/web/mc-wide-before.mp4?v=20261211-watermark',
    videoAspectRatio: '9:16',
  },
] as const;

/**
 * Daftar Portofolio Video (seluruh video telah dikompresi web-ready di `public/portfolio/web/`
 * dan dimuat on-demand saat hover/klik agar hemat kuota user).
 */
export const PORTFOLIO_WORKS: readonly PortfolioWorkItem[] = [
  // --- FORMAT LANDSCAPE 16:9 ---
  {
    id: 'work-kfc-commercial',
    title: 'KFC Indonesia Commercial',
    styleTag: 'Animasi Iklan (Motion Graphics)',
    serviceId: 'motion_graphics',
    styleId: 'social_promo',
    durationSec: 30,
    aspectRatio: '16:9',
    clientHint: 'F&B Commercial · 60fps',
    imageSrc: '/portfolio/web/kfc-indonesia-commercial.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Animasi Iklan 16:9 KFC Indonesia Commercial',
    videoSrc: '/portfolio/web/kfc-indonesia-commercial.mp4?v=20261211-watermark',
  },
  {
    id: 'work-european-ootd-wide',
    title: 'European Street OOTD',
    styleTag: 'OOTD',
    serviceId: 'ugc',
    styleId: 'ootd',
    durationSec: 15,
    aspectRatio: '16:9',
    clientHint: 'Fashion Lookbook',
    imageSrc: '/portfolio/web/european-ootd-wide.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio UGC OOTD horizontal 16:9 European Street',
    videoSrc: '/portfolio/web/european-ootd-wide.mp4?v=20261211-watermark',
  },
  {
    id: 'work-wide-vlog',
    title: 'Lifestyle Vlog Landscape',
    styleTag: 'Vlog',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 15,
    aspectRatio: '16:9',
    clientHint: 'YouTube & Web UGC',
    imageSrc: '/portfolio/web/ugc-vlog-wide.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio UGC Vlog horizontal 16:9',
    videoSrc: '/portfolio/web/ugc-vlog-wide.mp4?v=20261211-watermark',
  },
  {
    id: 'work-wide-product',
    title: 'Craft Boss Latte Car Promo',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 15,
    aspectRatio: '16:9',
    clientHint: 'F&B Product Promo',
    imageSrc: '/portfolio/web/craft-boss-latte-wide.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Promosi Produk horizontal 16:9 Craft Boss Latte',
    videoSrc: '/portfolio/web/craft-boss-latte-wide.mp4?v=20261211-watermark',
  },
  {
    id: 'work-wide-mc',
    title: 'Landscape Character Swap',
    styleTag: 'Ganti Karakter (Motion Control)',
    serviceId: 'motion_control',
    styleId: 'custom_model',
    durationSec: 30,
    aspectRatio: '16:9',
    clientHint: 'Hover Before / After',
    imageSrc: '/portfolio/web/mc-wide-after.jpg?v=20261211-watermark',
    beforeImageSrc: '/portfolio/web/mc-wide-before.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Ganti Karakter horizontal 16:9 Before & After',
    videoSrc: '/portfolio/web/mc-wide-after.mp4?v=20261211-watermark',
    beforeVideoSrc: '/portfolio/web/mc-wide-before.mp4?v=20261211-watermark',
  },

  // --- FORMAT VERTIKAL 9:16 (100% Video Asli Terkompresi) ---
  {
    id: 'work-mc-staircase',
    title: 'Monochrome Staircase Swap',
    styleTag: 'Ganti Karakter (Motion Control)',
    serviceId: 'motion_control',
    styleId: 'custom_model',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Hover Before / After',
    imageSrc: '/portfolio/web/mc-after.jpg?v=20261211-watermark',
    beforeImageSrc: '/portfolio/web/mc-before.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Ganti Karakter Motion Control Before & After',
    videoSrc: '/portfolio/web/mc-after.mp4?v=20261211-watermark',
    beforeVideoSrc: '/portfolio/web/mc-before.mp4?v=20261211-watermark',
  },
  {
    id: 'work-shibuya-vlog',
    title: 'Shibuya Dusk Walk Vlog',
    styleTag: 'Vlog',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'City Lifestyle UGC',
    imageSrc: '/portfolio/web/shibuya-dusk-vlog.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Video Vlog Shibuya Dusk Walk',
    videoSrc: '/portfolio/web/shibuya-dusk-vlog.mp4?v=20261211-watermark',
  },
  {
    id: 'work-tokyo-vlog',
    title: 'Tokyo Street Walk Vlog',
    styleTag: 'Vlog',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Daily Lifestyle UGC',
    imageSrc: '/portfolio/web/tokyo-walk-vlog.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Video Vlog Tokyo Walk',
    videoSrc: '/portfolio/web/tokyo-walk-vlog.mp4?v=20261211-watermark',
  },
  {
    id: 'work-sunscreen-ugc',
    title: 'Sunscreen Story UGC',
    styleTag: 'Vlog',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 30,
    aspectRatio: '9:16',
    clientHint: 'Skincare Lokal',
    imageSrc: '/portfolio/web/eps4-sunscreen-ugc.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio UGC Sunscreen Story',
    videoSrc: '/portfolio/web/eps4-sunscreen-ugc.mp4?v=20261211-watermark',
  },
  {
    id: 'work-gaming-vlog',
    title: 'Gaming Duo Vlog',
    styleTag: 'Vlog',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Gaming & Tech',
    imageSrc: '/portfolio/web/gaming-vlog-ugc.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio UGC Gaming Duo Vlog',
    videoSrc: '/portfolio/web/gaming-vlog-ugc.mp4?v=20261211-watermark',
  },
  {
    id: 'work-airport-ootd',
    title: 'Airport Outfit Check',
    styleTag: 'OOTD',
    serviceId: 'ugc',
    styleId: 'ootd',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Streetwear Lookbook',
    imageSrc: '/portfolio/web/airport-outfit-check.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio OOTD Airport Outfit Check',
    videoSrc: '/portfolio/web/airport-outfit-check.mp4?v=20261211-watermark',
  },
  {
    id: 'work-gym-siliwangi',
    title: 'Siliwangi Gym Fit Check',
    styleTag: 'OOTD',
    serviceId: 'ugc',
    styleId: 'ootd',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Apparel Lokal',
    imageSrc: '/portfolio/web/gym-mirror-siliwangi.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio OOTD Siliwangi Gym Fit Check',
    videoSrc: '/portfolio/web/gym-mirror-siliwangi.mp4?v=20261211-watermark',
  },
  {
    id: 'work-morning-skincare',
    title: 'Morning Skincare Routine',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Skincare UGC',
    imageSrc: '/portfolio/web/morning-skincare-ugc.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Promosi Produk Morning Skincare Routine',
    videoSrc: '/portfolio/web/morning-skincare-ugc.mp4?v=20261211-watermark',
  },
  {
    id: 'work-product-drink',
    title: 'Street Drink Promo',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Minuman UMKM',
    imageSrc: '/portfolio/web/product-drink-promo.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Promosi Produk minuman UMKM',
    videoSrc: '/portfolio/web/product-drink-promo.mp4?v=20261211-watermark',
  },
  {
    id: 'work-pucok-jgh',
    title: 'Alpukat Kocok Pucok JGH',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 45,
    aspectRatio: '9:16',
    clientHint: 'Kuliner F&B',
    imageSrc: '/portfolio/web/pucok-jgh-avocado.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Promosi Produk Alpukat Kocok Pucok JGH',
    videoSrc: '/portfolio/web/pucok-jgh-avocado.mp4?v=20261211-watermark',
  },
  {
    id: 'work-opening-avocado',
    title: 'Avocado Stand Opening',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Opening UMKM',
    imageSrc: '/portfolio/web/opening-avocado-umkm.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Opening Stand Alpukat UMKM',
    videoSrc: '/portfolio/web/opening-avocado-umkm.mp4?v=20261211-watermark',
  },
  {
    id: 'work-primata-mandalika',
    title: 'Primata Wisata — Mandalika',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Travel & Tour',
    imageSrc: '/portfolio/web/primata-wisata-mandalika.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Promosi Travel Primata Wisata Mandalika',
    videoSrc: '/portfolio/web/primata-wisata-mandalika.mp4?v=20261211-watermark',
  },
  {
    id: 'work-primata-penglipuran',
    title: 'Primata Wisata — Penglipuran',
    styleTag: 'Promosi Produk',
    serviceId: 'ugc',
    styleId: 'product_promo',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Travel & Tour',
    imageSrc: '/portfolio/web/primata-wisata-penglipuran.jpg?v=20261211-watermark',
    imageAlt: 'Portofolio Promosi Travel Primata Wisata Penglipuran',
    videoSrc: '/portfolio/web/primata-wisata-penglipuran.mp4?v=20261211-watermark',
  },
  {
    id: 'work-reza-machi-ep2',
    title: 'Reza Machi',
    styleTag: 'Video Kreator',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 60,
    aspectRatio: '9:16',
    clientHint: 'Reza Machi · Video Kreator',
    imageSrc: '/portfolio/web/reza-machi-eps2-final.jpg?v=20261211-watermark',
    imageAlt: 'Pratinjau video Reza Machi',
    videoSrc: '/portfolio/web/reza-machi-eps2-final.mp4?v=20261211-watermark',
  },
  {
    id: 'work-food-court-selfie',
    title: 'Food Court Selfie Edit',
    styleTag: 'Vlog',
    serviceId: 'ugc',
    styleId: 'vlog',
    durationSec: 15,
    aspectRatio: '9:16',
    clientHint: 'Lifestyle UGC · Food Court',
    imageSrc: '/portfolio/web/food-court-selfie-edited.jpg?v=20261211-watermark',
    imageAlt: 'Pratinjau video Food Court Selfie',
    videoSrc: '/portfolio/web/food-court-selfie-edited.mp4?v=20261211-watermark',
  },
] as const;

export function getPreviewImageForSelection(
  serviceId: ServiceId,
  styleId: string,
  aspectRatio?: VideoAspectRatio,
): string {
  const exact = SHOWCASE_CHAPTERS.find(
    (c) => c.serviceId === serviceId && c.styleId === styleId,
  );
  const chosen = exact ?? SHOWCASE_CHAPTERS.find((c) => c.serviceId === serviceId);
  if (!chosen) return STUDIO_CONFIG.heroImage;
  const targetRatio = aspectRatio ?? chosen.aspectRatio;
  return targetRatio === '16:9' ? chosen.wideImageSrc : chosen.imageSrc;
}

export function getPreviewVideoForSelection(
  serviceId: ServiceId,
  styleId: string,
  aspectRatio?: VideoAspectRatio,
): string | undefined {
  const exact = SHOWCASE_CHAPTERS.find(
    (c) => c.serviceId === serviceId && c.styleId === styleId,
  );
  const chosen = exact ?? SHOWCASE_CHAPTERS.find((c) => c.serviceId === serviceId && (c.videoSrc || c.wideVideoSrc));
  if (!chosen) return undefined;
  const targetRatio = aspectRatio ?? chosen.aspectRatio;
  if (targetRatio === '16:9' && chosen.wideVideoSrc) {
    return chosen.wideVideoSrc;
  }
  if (!chosen.videoSrc) return undefined;
  const videoRatio = chosen.videoAspectRatio ?? chosen.aspectRatio;
  if (targetRatio !== videoRatio) return undefined;
  return chosen.videoSrc;
}
