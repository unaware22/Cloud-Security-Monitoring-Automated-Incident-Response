import { z } from 'zod';
import { DURATIONS, MAX_ITEM_QUANTITY, MAX_LINE_ITEMS } from '../shared/catalog.js';

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function cleanText(input: string): string {
  return input.replace(CONTROL_CHARS_RE, '').trim();
}

export function cleanSingleLine(input: string): string {
  return cleanText(input).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ');
}

export function canonicalizeEmail(input: string): string {
  return cleanSingleLine(input).normalize('NFKC').toLowerCase();
}

const emailSchema = z
  .string()
  .transform(canonicalizeEmail)
  .pipe(z.string().email('Format email tidak valid.').max(120));

const passwordSchema = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(128, 'Password maksimal 128 karakter.')
  .refine((v) => v.trim().length >= 8, {
    message: 'Password tidak boleh hanya spasi.',
  });

const safeHttpUrlSchema = z
  .string()
  .max(400, 'Link referensi maksimal 400 karakter.')
  .transform(cleanSingleLine)
  .refine(
    (val) => {
      if (val === '') return true;
      try {
        const parsed = new URL(val);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
        if (parsed.username !== '' || parsed.password !== '') return false;
        return parsed.hostname.includes('.');
      } catch {
        return false;
      }
    },
    { message: 'Link referensi harus berupa URL http:// atau https:// yang valid.' },
  );

const phoneSchema = z
  .string()
  .transform((v) => cleanSingleLine(v).replace(/[\s\-().]/g, ''))
  .refine((v) => /^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(v), {
    message: 'Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890).',
  });

const durationSchema = z
  .number()
  .int()
  .refine((val): val is (typeof DURATIONS)[number] => (DURATIONS as readonly number[]).includes(val), {
    message: 'Pilih durasi 15, 30, 45, atau 60 detik.',
  });

const serviceIdSchema = z.enum(['ugc', 'motion_graphics', 'motion_control']);
const aspectRatioSchema = z.enum(['9:16', '16:9']);

const lineItemSchema = z
  .object({
    serviceId: serviceIdSchema,
    styleId: z.string().min(2).max(40).regex(/^[a-z0-9_]+$/),
    durationSec: durationSchema,
    aspectRatio: aspectRatioSchema.optional(),
    quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
  })
  .strict();

export const registerSchema = z
  .object({
    name: z
      .string()
      .transform(cleanSingleLine)
      .refine((v) => v.length >= 2 && v.length <= 60, {
        message: 'Nama harus 2–60 karakter.',
      }),
    email: emailSchema,
    whatsapp: phoneSchema,
    password: passwordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Password wajib diisi.').max(128),
    turnstileToken: z.string().max(4096).optional(),
  })
  .strict();

export const createOrderSchema = z
  .object({
    items: z.array(lineItemSchema).min(1, 'Pilih minimal 1 paket video.').max(MAX_LINE_ITEMS),
    addonIds: z.array(z.string().min(2).max(40).regex(/^[a-z0-9_]+$/)).max(5).default([]),
    voucherCode: z.string().trim().max(32).optional(),
    turnstileToken: z.string().max(4096).optional(),
    customer: z
      .object({
        name: z
          .string()
          .transform(cleanSingleLine)
          .refine((v) => v.length >= 2 && v.length <= 80, {
            message: 'Nama harus 2–80 karakter.',
          }),
        email: emailSchema,
        whatsapp: phoneSchema,
        brief: z
          .string()
          .transform(cleanText)
          .refine((v) => v.length >= 10 && v.length <= 1500, {
            message: 'Brief video minimal 10 karakter (maks. 1.500 karakter).',
          }),
        referenceUrl: safeHttpUrlSchema.optional().default(''),
      })
      .strict(),
  })
  .strict();

export const orderCodeOnlySchema = z
  .object({
    orderCode: z
      .string()
      .transform((v) => cleanSingleLine(v).toUpperCase())
      .refine((v) => /^SR-[0-9]{6}-[A-Z0-9]{6}$/.test(v), {
        message: 'Format kode order tidak valid.',
      }),
  })
  .strict();

export const orderAuthSchema = z
  .object({
    orderCode: orderCodeOnlySchema.shape.orderCode,
    accessToken: z
      .string()
      .transform(cleanSingleLine)
      .refine((v) => /^[A-Za-z0-9_-]{24,128}$/.test(v), {
        message: 'Format kode akses order tidak valid.',
      }),
  })
  .strict();

export const createReviewSchema = z
  .object({
    orderCode: orderCodeOnlySchema.shape.orderCode,
    serviceId: serviceIdSchema.optional(),
    rating: z.number().int().min(1, 'Rating minimal 1 bintang.').max(5, 'Rating maksimal 5 bintang.'),
    displayName: z
      .string()
      .transform(cleanSingleLine)
      .refine((v) => v.length >= 2 && v.length <= 50, {
        message: 'Nama tampilan harus 2–50 karakter.',
      }),
    comment: z
      .string()
      .transform(cleanText)
      .refine((v) => v.length >= 10 && v.length <= 600, {
        message: 'Ulasan minimal 10 karakter (maks. 600 karakter).',
      }),
  })
  .strict();

export const reviewQuerySchema = z.object({
  service: z.enum(['all', 'ugc', 'motion_graphics', 'motion_control']).optional().default('all'),
  limit: z
    .string()
    .optional()
    .transform((v) => {
      if (!v) return 24;
      const n = Number.parseInt(v, 10);
      if (!Number.isInteger(n) || n < 1) return 24;
      return Math.min(n, 50);
    }),
});

export const xenditWebhookSchema = z.object({
  id: z.string().min(4).max(128),
  external_id: z.string().min(4).max(64),
  status: z
    .string()
    .transform((v) => v.trim().toUpperCase())
    .pipe(z.enum(['PAID', 'SETTLED', 'EXPIRED', 'FAILED'])),
  amount: z.number().int().positive(),
  currency: z
    .string()
    .transform((v) => v.trim().toUpperCase())
    .pipe(z.string().min(3).max(8)),
  paid_amount: z.number().int().nonnegative().optional(),
  paid_at: z.string().max(64).optional(),
  payment_method: z.string().max(64).optional(),
});
