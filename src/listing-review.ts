import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { z } from 'zod';
import type { Equipment, Prisma } from '@prisma/client';

const categories = new Set(['Power Tools', 'Construction Equipment', 'Gardening Equipment',
  'Agricultural Equipment', 'Photography Equipment', 'Event Equipment', 'Cleaning Equipment',
  'Electrical Equipment', 'Automotive Tools', 'Other Equipment']);
const money = z.number().int().min(1).max(2147483647);
export const listingSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(20).max(3000),
  category: z.string().trim().min(2).max(100),
  locality: z.string().trim().min(2).max(100),
  address: z.string().trim().min(10).max(500),
  pincode: z.string().trim().regex(/^\d{6}$/),
  daily: money, weekly: money.nullish().transform(v => v ?? null),
  monthly: money.nullish().transform(v => v ?? null),
  deposit: z.number().int().nonnegative().max(2147483647),
  images: z.array(z.string().max(2048).url()).max(8),
});
export type ListingData = z.output<typeof listingSchema>;
export type ListingReview = { passed: boolean; reasons: string[] };

export function photoOrigin() {
  return new URL(process.env.PUBLIC_API_ORIGIN || process.env.RENDER_EXTERNAL_URL || ('http://localhost:' + (process.env.PORT || 4000))).origin;
}
function photoTag(ownerId: string, uuid: string, ext: string) {
  return createHmac('sha256', process.env.JWT_SECRET!).update(JSON.stringify(['rentkart-photo-v1', ownerId, uuid, ext])).digest('hex').slice(0, 32);
}
export function photoExtension(b: unknown): 'jpg' | 'png' | null {
  if (!Buffer.isBuffer(b) || b.length > 3 * 1024 * 1024 || b.length < 24) return null;
  if (b[0] === 255 && b[1] === 216 && b[2] === 255 && b[b.length-2] === 255 && b[b.length-1] === 217) return 'jpg';
  if (b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) &&
      b.readUInt32BE(8) === 13 && b.toString('ascii',12,16) === 'IHDR' &&
      b.readUInt32BE(16) > 0 && b.readUInt32BE(20) > 0) return 'png';
  return null;
}
export function newPhotoName(ownerId: string, ext: 'jpg' | 'png') {
  const uuid = randomUUID();
  return uuid + '-' + photoTag(ownerId, uuid, ext) + '.' + ext;
}
function validPhoto(url: string, ownerId: string) {
  try {
    const u = new URL(url);
    if (u.origin !== photoOrigin() || u.search || u.hash || u.username || u.password) return false;
    const m = u.pathname.match(/^\/uploads\/([a-f0-9-]{36})-([a-f0-9]{32})\.(jpg|png)$/);
    if (!m || m[2] !== photoTag(ownerId, m[1], m[3])) return false;
    const path = 'uploads/' + m[0].split('/').pop();
    const st = statSync(path);
    return st.isFile() && st.size <= 3 * 1024 * 1024 && photoExtension(readFileSync(path)) === m[3];
  } catch { return false; }
}
const normalized = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const letters = (s: string) => (s.match(/\p{L}/gu) || []).length;
const paise = 100;
// These are broad initial marketplace limits, not estimates of fair market prices.
export function evaluateListing(d: ListingData, ownerId: string, existing: Pick<Equipment, 'title'|'category'|'locality'|'images'>[]): ListingReview {
  const reasons: string[] = [];
  if (!categories.has(d.category)) reasons.push('Choose a supported equipment category.');
  if (letters(d.title) < 3 || letters(d.description) < 15 || new Set(normalized(d.description)).size < 8 ||
      /^(test|demo|sample|asdf|xxxxx|dummy)(\s|$)/i.test(d.title))
    reasons.push('Provide a meaningful equipment name and description of its condition and accessories.');
  if (letters(d.locality) < 2 || letters(d.address) < 3 || !/^[1-9]\d{5}$/.test(d.pincode))
    reasons.push('Enter a complete pickup location and a valid six-digit PIN code.');
  if (d.daily < 10 * paise || d.daily > 50000 * paise)
    reasons.push('Daily rent must be between ₹10 and ₹50,000 for automatic approval.');
  if (d.deposit > 200000 * paise)
    reasons.push('Refundable deposits over ₹2,00,000 require review.');
  if ((d.weekly !== null && (d.weekly < d.daily || d.weekly > 7*d.daily)) ||
      (d.monthly !== null && (d.monthly < (d.weekly ?? d.daily) || d.monthly > 30*d.daily)))
    reasons.push('Weekly and monthly rates must be consistent with your daily rental rate.');
  const publicText = (d.title + ' ' + d.description + ' ' + d.locality).normalize('NFKC');
  if (/\b(?:firearms?|pistols?|rifles?|shotguns?|ammunition|grenades?|explosives?|detonators?|machine\s+guns?|cocaine|heroin)\b/i.test(publicText))
    reasons.push('The listing contains potentially prohibited equipment or substance terms. Only permitted equipment may be listed.');
  if (/https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|\D)(?:\+?91[\s-]?)?[6-9](?:[\s-]?\d){9}(?!\d)/i.test(publicText))
    reasons.push('Remove private contact details and external links from the public title and description.');
  if (!d.images.length || !d.images.every(url => validPhoto(url, ownerId)))
    reasons.push('Upload a fresh JPG or PNG equipment photo through RentKart. Old, missing or external photo URLs cannot pass the checks.');
  if (new Set(d.images).size !== d.images.length)
    reasons.push('Remove repeated photos from the listing.');
  if (existing.some(i => (normalized(i.title) === normalized(d.title) &&
      normalized(i.category) === normalized(d.category) && normalized(i.locality) === normalized(d.locality)) ||
      i.images.some(url => d.images.includes(url))))
    reasons.push('A similar item or identical photo URL already exists in your listings. Manage that listing instead, or give a distinct item its own accurate details and photo.');
  return { passed: reasons.length === 0, reasons };
}
export async function reviewListing(tx: Prisma.TransactionClient, ownerId: string, d: ListingData, excludeId?: string) {
  const existing = await tx.equipment.findMany({
    where: { ownerId, isSample: false, id: excludeId ? { not: excludeId } : undefined,
      status: { in: ['APPROVED','PENDING','PAUSED'] } },
    select: { title: true, category: true, locality: true, images: true },
  });
  return evaluateListing(d, ownerId, existing);
}
