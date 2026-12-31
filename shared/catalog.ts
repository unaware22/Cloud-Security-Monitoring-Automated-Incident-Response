export type ServiceId = 'ugc' | 'motion_graphics' | 'motion_control';

export type DurationSec = 15 | 30 | 45 | 60;

export type VideoAspectRatio = '9:16' | '16:9';

export const VIDEO_ASPECT_RATIOS: readonly {
  readonly id: VideoAspectRatio;
  readonly label: string;
  readonly shortLabel: string;
  readonly hint: string;
}[] = [
  { id: '9:16', label: '9:16 Vertikal', shortLabel: '9:16', hint: 'TikTok · Reels · Shorts' },
  { id: '16:9', label: '16:9 Landscape', shortLabel: '16:9', hint: 'YouTube · Web · TVC' },
] as const;

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'IN_PRODUCTION'
  | 'DELIVERED'
  | 'EXPIRED'
  | 'FAILED';

export interface ServiceStyle {
  readonly id: string;
  readonly label: string;
  readonly shortDesc: string;
  readonly sampleHook: string;
}

export interface ServiceCatalogItem {
  readonly id: ServiceId;
  readonly code: string;
  readonly name: string;
  readonly shortName: string;
  readonly techLabel: string;
  readonly heroWord: string;
  readonly tagline: string;
  readonly description: string;
  readonly turnaroundHours: 24;
  readonly turnaroundLabel: string;
  readonly defaultAspectRatio: VideoAspectRatio;
  readonly pricesIdr: Readonly<Record<DurationSec, number>>;
  readonly styles: readonly ServiceStyle[];
  readonly deliverables: readonly string[];
  readonly theme: {
    readonly bg: string;
    readonly ink: string;
    readonly muted: string;
    readonly badgeBg: string;
    readonly badgeInk: string;
    readonly accent: string;
  };
}

export interface AddonItem {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly priceIdr: number;
}

export const DURATIONS: readonly DurationSec[] = [15, 30, 45, 60] as const;

export const TURNAROUND_HOURS = 24 as const;
export const TURNAROUND_LABEL = '1 Hari Pengerjaan (24 Jam)' as const;
export const INCLUDED_REVISIONS = 1 as const;
export const REVISION_LABEL = 'Termasuk 1x revisi' as const;

export const SERVICE_CATALOG: readonly ServiceCatalogItem[] = [
  {
    id: 'ugc',
    code: '01',
    name: 'Video Kreator (UGC)',
    shortName: 'Video Kreator',
    techLabel: 'UGC',
    heroWord: 'VIDEO KREATOR',
    tagline: 'Vlog, OOTD & promosi produk ala kreator asli',
    description:
      'Video natural ala kreator asli dalam format vertikal 9:16 maupun horizontal 16:9 untuk TikTok, Reels, YouTube, dan marketplace. Pilih gaya Vlog harian, OOTD fashion, atau Promosi Produk.',
    turnaroundHours: 24,
    turnaroundLabel: 'Selesai dalam 1 Hari',
    defaultAspectRatio: '9:16',
    pricesIdr: {
      15: 40_000,
      30: 75_000,
      45: 105_000,
      60: 125_000,
    },
    styles: [
      {
        id: 'vlog',
        label: 'Vlog',
        shortDesc: 'Gaya cerita santai handheld ala daily vlog kreator',
        sampleHook: '“Jujurly baru 3 hari pakai ini, rutinitas pagi jadi jauh lebih simpel…”',
      },
      {
        id: 'ootd',
        label: 'OOTD',
        shortDesc: 'Showcase outfit full-body & transisi detail bahan pakaian',
        sampleHook: '“Outfit ngopi santai yang kelihatan rapi tapi tetap adem seharian…”',
      },
      {
        id: 'product_promo',
        label: 'Promosi Produk',
        shortDesc: 'Unboxing, demo keunggulan utama, dan CTA siap jualan',
        sampleHook: '“Stop scroll kalau kamu masih sering ribet pas lagi kerja di luar…”',
      },
    ],
    deliverables: [
      'Format 9:16 Full HD 1080p siap upload TikTok/Reels',
      'Lip-sync & intonasi Bahasa Indonesia natural',
      'Subtitle dinamis rapi + 1x revisi',
      'Estimasi pengerjaan 1 hari (maks. 24 jam)',
    ],
    theme: {
      bg: '#C84B31',
      ink: '#FFF8F0',
      muted: '#F6D3C6',
      badgeBg: '#141E1B',
      badgeInk: '#D6FF3F',
      accent: '#D6FF3F',
    },
  },
  {
    id: 'motion_graphics',
    code: '02',
    name: 'Animasi Iklan (Motion Graphics)',
    shortName: 'Animasi Iklan',
    techLabel: 'Motion Graphics',
    heroWord: 'ANIMASI IKLAN',
    tagline: 'Video promo teks, harga & grafis bergerak 60fps',
    description:
      'Animasi tipografi, highlight harga & fitur produk, serta transisi visual 60fps dalam format landscape 16:9 maupun vertikal 9:16 yang bikin iklan brand terlihat berkelas.',
    turnaroundHours: 24,
    turnaroundLabel: 'Selesai dalam 1 Hari',
    defaultAspectRatio: '16:9',
    pricesIdr: {
      15: 50_000,
      30: 90_000,
      45: 125_000,
      60: 150_000,
    },
    styles: [
      {
        id: 'social_promo',
        label: 'Promo Produk',
        shortDesc: 'Visual katalog dinamis dengan highlight harga & keunggulan',
        sampleHook: '“Diskon peluncuran 48 jam — visual bersih yang langsung tahan mata.”',
      },
      {
        id: 'kinetic_type',
        label: 'Kinetic Typography',
        shortDesc: 'Teks bergerak cepat selaras beat untuk hook iklan & teaser',
        sampleHook: '“3 alasan kenapa kampanye visual rapi naikkan klik sampai 2× lipat.”',
      },
      {
        id: 'explainer_mini',
        label: 'Explainer Singkat',
        shortDesc: 'Alur produk/aplikasi dijelaskan lewat infografis & ikon gerak',
        sampleHook: '“Pesan, bayar instan, terima hasil final dalam 24 jam.”',
      },
    ],
    deliverables: [
      'Custom warna & tipografi mengikuti identitas brand',
      'Desain gerak 60fps + sound effects (SFX) bersih',
      'Musik latar bebas royalti + 1x revisi',
      'Estimasi pengerjaan 1 hari (maks. 24 jam)',
    ],
    theme: {
      bg: '#1D46C8',
      ink: '#F6F8FF',
      muted: '#C4D4FF',
      badgeBg: '#D6FF3F',
      badgeInk: '#141E1B',
      accent: '#D6FF3F',
    },
  },
  {
    id: 'motion_control',
    code: '03',
    name: 'Ganti Karakter (Motion Control)',
    shortName: 'Ganti Karakter',
    techLabel: 'Motion Control',
    heroWord: 'GANTI KARAKTER',
    tagline: 'Gerakan video asli utuh, orangnya diganti karakter custom',
    description:
      'Pertahankan gerakan tubuh, kamera, dan pencahayaan video asli — lalu ganti subjeknya secara mulus menjadi maskot brand, model virtual, atau karakter custom dalam format vertikal maupun landscape.',
    turnaroundHours: 24,
    turnaroundLabel: 'Selesai dalam 1 Hari',
    defaultAspectRatio: '9:16',
    pricesIdr: {
      15: 30_000,
      30: 55_000,
      45: 70_000,
      60: 90_000,
    },
    styles: [
      {
        id: 'brand_mascot',
        label: 'Maskot Brand',
        shortDesc: 'Masukkan maskot bisnis/toko ke video tren atau joget viral',
        sampleHook: '“Maskot brand bergerak persis mengikuti referensi video tanpa kaku.”',
      },
      {
        id: 'custom_model',
        label: 'Model / Avatar Custom',
        shortDesc: 'Ganti talent di video referensi dengan karakter konsisten',
        sampleHook: '“Satu video referensi, tampil dengan talent virtual khas brandmu.”',
      },
      {
        id: 'stylized_3d',
        label: 'Karakter 3D / Stylized',
        shortDesc: 'Transformasi subjek video ke karakter 3D, anime, atau figurin',
        sampleHook: '“Gerakan real-world dengan tampilan karakter 3D yang mencuri perhatian.”',
      },
    ],
    deliverables: [
      'Transfer gerak tubuh & ekspresi frame-by-frame',
      'Pencocokan pencahayaan & bayangan lingkungan asli',
      'Pembersihan artefak + output 1080p siap tayang + 1x revisi',
      'Estimasi pengerjaan 1 hari (maks. 24 jam)',
    ],
    theme: {
      bg: '#152822',
      ink: '#F4F4F0',
      muted: '#A6BCB4',
      badgeBg: '#D6FF3F',
      badgeInk: '#141E1B',
      accent: '#D6FF3F',
    },
  },
] as const;

export const ORDER_ADDONS: readonly AddonItem[] = [
  {
    id: 'script_copywriting',
    label: 'Riset Hook & Copywriting Skrip',
    description: 'Tim kami tulis skrip iklan konversi tinggi + arah visual',
    priceIdr: 25_000,
  },
  {
    id: 'voiceover_pro',
    label: 'Voiceover Studio + Audio Mastering',
    description: 'Mixing suara jernih, SFX sinematik, dan leveling volume',
    priceIdr: 20_000,
  },
  {
    id: 'aspect_dual',
    label: 'Ekspor Ganda (9:16 & 16:9)',
    description: 'Dapatkan versi vertikal Reels/TikTok sekaligus landscape YouTube',
    priceIdr: 30_000,
  },
] as const;

export const MAX_LINE_ITEMS = 6 as const;
export const MAX_ITEM_QUANTITY = 10 as const;

export function getServiceById(id: string): ServiceCatalogItem | undefined {
  return SERVICE_CATALOG.find((s) => s.id === id);
}

export function getStyleById(service: ServiceCatalogItem, styleId: string): ServiceStyle | undefined {
  return service.styles.find((st) => st.id === styleId);
}

export function getAddonById(id: string): AddonItem | undefined {
  return ORDER_ADDONS.find((a) => a.id === id);
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIdrShort(amount: number): string {
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    return `Rp${Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')}jt`;
  }
  return `Rp${Math.round(amount / 1_000)}k`;
}
