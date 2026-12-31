import {
  DURATIONS,
  MAX_ITEM_QUANTITY,
  MAX_LINE_ITEMS,
  getAddonById,
  getServiceById,
  getStyleById,
  type DurationSec,
  type ServiceId,
  type VideoAspectRatio,
} from '../shared/catalog.js';

export interface RequestedLineItem {
  serviceId: ServiceId;
  styleId: string;
  durationSec: DurationSec;
  aspectRatio?: VideoAspectRatio;
  quantity: number;
}

export interface PricedLineItem {
  serviceId: ServiceId;
  serviceName: string;
  styleId: string;
  styleLabel: string;
  durationSec: DurationSec;
  aspectRatio: VideoAspectRatio;
  quantity: number;
  unitPriceIdr: number;
  lineTotalIdr: number;
}

export interface PricedAddon {
  id: string;
  label: string;
  priceIdr: number;
}

export interface ComputedQuote {
  items: PricedLineItem[];
  addons: PricedAddon[];
  subtotalIdr: number;
  addonsTotalIdr: number;
  totalIdr: number;
  currency: 'IDR';
  totalVideos: number;
  serviceIds: ServiceId[];
  serviceSummary: string;
}

export class PricingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PricingError';
  }
}

export function computeAuthoritativeQuote(
  rawItems: readonly RequestedLineItem[],
  rawAddonIds: readonly string[],
): ComputedQuote {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new PricingError('Minimal pilih 1 paket video terlebih dahulu.');
  }
  if (rawItems.length > MAX_LINE_ITEMS) {
    throw new PricingError(`Maksimal ${MAX_LINE_ITEMS} slot video dalam satu pesanan.`);
  }

  // Merge duplicate (serviceId, styleId, durationSec, aspectRatio) lines deterministically
  const mergedMap = new Map<string, RequestedLineItem & { aspectRatio: VideoAspectRatio }>();
  for (const raw of rawItems) {
    if (!Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > MAX_ITEM_QUANTITY) {
      throw new PricingError(`Jumlah per slot harus antara 1 sampai ${MAX_ITEM_QUANTITY}.`);
    }
    if (!DURATIONS.includes(raw.durationSec)) {
      throw new PricingError('Durasi video tidak valid.');
    }

    const service = getServiceById(raw.serviceId);
    if (!service) {
      throw new PricingError('Layanan video tidak dikenal.');
    }
    const style = getStyleById(service, raw.styleId);
    if (!style) {
      throw new PricingError(`Gaya video tidak valid untuk ${service.name}.`);
    }

    const resolvedAspect: VideoAspectRatio = raw.aspectRatio ?? service.defaultAspectRatio;
    const key = `${raw.serviceId}::${raw.styleId}::${raw.durationSec}::${resolvedAspect}`;
    const existing = mergedMap.get(key);
    if (existing) {
      const nextQty = existing.quantity + raw.quantity;
      if (nextQty > MAX_ITEM_QUANTITY) {
        throw new PricingError(`Total kuantitas untuk satu variasi maksimal ${MAX_ITEM_QUANTITY}.`);
      }
      existing.quantity = nextQty;
    } else {
      mergedMap.set(key, { ...raw, aspectRatio: resolvedAspect });
    }
  }

  const pricedItems: PricedLineItem[] = [];
  let subtotalIdr = 0;
  let totalVideos = 0;
  const serviceIdSet = new Set<ServiceId>();

  for (const item of mergedMap.values()) {
    const service = getServiceById(item.serviceId)!;
    const style = getStyleById(service, item.styleId)!;
    const unitPriceIdr = service.pricesIdr[item.durationSec];

    if (!Number.isSafeInteger(unitPriceIdr) || unitPriceIdr <= 0) {
      throw new PricingError('Harga layanan tidak valid.');
    }

    const lineTotalIdr = unitPriceIdr * item.quantity;
    if (!Number.isSafeInteger(lineTotalIdr) || lineTotalIdr <= 0) {
      throw new PricingError('Kalkulasi subtotal melebihi batas aman.');
    }

    subtotalIdr += lineTotalIdr;
    totalVideos += item.quantity;
    serviceIdSet.add(service.id);

    pricedItems.push({
      serviceId: service.id,
      serviceName: service.name,
      styleId: style.id,
      styleLabel: style.label,
      durationSec: item.durationSec,
      aspectRatio: item.aspectRatio,
      quantity: item.quantity,
      unitPriceIdr,
      lineTotalIdr,
    });
  }

  if (totalVideos > 24) {
    throw new PricingError('Maksimal total 24 video per transaksi untuk menjaga garansi selesai 1 hari.');
  }

  // Deduplicate and price add-ons from closed allowlist
  const uniqueAddonIds = Array.from(new Set(rawAddonIds));
  const pricedAddons: PricedAddon[] = [];
  let addonsTotalIdr = 0;

  for (const addonId of uniqueAddonIds) {
    const addon = getAddonById(addonId);
    if (!addon) {
      throw new PricingError('Add-on tidak dikenal.');
    }
    addonsTotalIdr += addon.priceIdr;
    pricedAddons.push({
      id: addon.id,
      label: addon.label,
      priceIdr: addon.priceIdr,
    });
  }

  const totalIdr = subtotalIdr + addonsTotalIdr;
  if (!Number.isSafeInteger(totalIdr) || totalIdr <= 0 || totalIdr > 50_000_000) {
    throw new PricingError('Total transaksi berada di luar batas yang diizinkan.');
  }

  const serviceIds = Array.from(serviceIdSet);
  const serviceSummary = pricedItems
    .map(
      (i) =>
        `${i.serviceName} (${i.styleLabel} ${i.durationSec}d${i.aspectRatio === '16:9' ? ' 16:9' : ''}${i.quantity > 1 ? ` ×${i.quantity}` : ''})`,
    )
    .join(' + ');

  return {
    items: pricedItems,
    addons: pricedAddons,
    subtotalIdr,
    addonsTotalIdr,
    totalIdr,
    currency: 'IDR',
    totalVideos,
    serviceIds,
    serviceSummary,
  };
}
