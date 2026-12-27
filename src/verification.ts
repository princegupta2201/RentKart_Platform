import type { Express, RequestHandler } from 'express';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { needVerified } from './accounts';

const day = 86_400_000;
const lifetime = 7 * day;
const validPhone = /^[6-9]\d{9}$/;
const select = {
  id: true, name: true, role: true, emailVerified: true, phone: true, phoneVerified: true,
  phoneCheckState: true, phoneCheckId: true, phoneCheckRequestedAt: true,
  phoneCheckAttempts: true, phoneReviewedAt: true,
} as const;
type Check = { id: string; phoneCheckId: string | null; phoneCheckRequestedAt: Date | null; phoneCheckState: string; phoneCheckAttempts: number };
export function phoneConfirmed(u: { phoneVerified: boolean; phoneCheckState: string }) {
  return u.phoneVerified && u.phoneCheckState === 'CONFIRMED';
}
export const publicOwnerSelect = { name: true, emailVerified: true, phoneVerified: true, phoneCheckState: true } as const;
export const publicOwner = (u: { name: string; emailVerified: boolean; phoneVerified: boolean; phoneCheckState: string }) => ({
  name: u.name, emailVerified: u.emailVerified, phoneVerified: phoneConfirmed(u),
});
function isPending(u: Check) {
  return u.phoneCheckState === 'PENDING' && Boolean(u.phoneCheckRequestedAt && Date.now() - +u.phoneCheckRequestedAt < lifetime && u.phoneCheckId);
}
// A dedicated callback reference, derived per request and never returned to reviewers.
function reference(u: Check, secret: string) {
  return createHmac('sha256', secret).update('rentkart-phone-callback:v1:' + u.id + ':' + u.phoneCheckId).digest('hex').slice(0, 8).toUpperCase();
}
export const needAdmin = (db: PrismaClient): RequestHandler => async (_req, res, next) => {
  const u = await db.user.findUnique({ where: { id: res.locals.user.id }, select: { role: true, emailVerified: true } });
  if (u?.role === 'ADMIN' && u.emailVerified) return next();
  res.status(403).json({ error: 'Verified administrators only' });
};
const noStore: RequestHandler = (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); };

export function verification(app: Express, db: PrismaClient, auth: RequestHandler, secret: string) {
  app.get('/api/verification', auth, noStore, async (_req, res) => {
    const u = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id }, select });
    const pending = isPending(u);
    const nextRequestAt = u.phoneCheckRequestedAt ? new Date(+u.phoneCheckRequestedAt + day).toISOString() : null;
    res.json({
      emailVerified: u.emailVerified, phone: u.phone, phoneVerified: phoneConfirmed(u),
      state: u.phoneCheckState === 'PENDING' && !pending ? 'EXPIRED' : u.phoneCheckState,
      requestedAt: u.phoneCheckRequestedAt, expiresAt: pending ? new Date(+u.phoneCheckRequestedAt! + lifetime) : null,
      reviewedAt: u.phoneReviewedAt, nextRequestAt,
      reference: pending && u.emailVerified ? reference(u, secret) : null,
    });
  });

  app.post('/api/verification/request', auth, noStore, needVerified(db), async (req, res) => {
    z.object({ consent: z.literal(true) }).parse(req.body);
    const u = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id }, select });
    if (!validPhone.test(u.phone)) return void res.status(400).json({ error: 'Save a valid mobile number in your profile first.' });
    if (phoneConfirmed(u) || isPending(u)) return void res.status(409).json({ error: 'A confirmation or active request already exists.' });
    if (u.phoneCheckRequestedAt && Date.now() - +u.phoneCheckRequestedAt < day)
      return void res.status(429).json({ error: 'Please wait 24 hours between callback requests.' });
    const { count } = await db.user.updateMany({
      where: { id: u.id, phone: u.phone, emailVerified: true, phoneCheckId: u.phoneCheckId, phoneCheckState: u.phoneCheckState, phoneCheckRequestedAt: u.phoneCheckRequestedAt },
      data: { phoneCheckId: randomUUID(), phoneCheckState: 'PENDING', phoneCheckRequestedAt: new Date(), phoneCheckAttempts: 0,
        phoneVerified: false, phoneReviewedAt: null, phoneReviewedBy: null },
    });
    if (!count) return void res.status(409).json({ error: 'Your profile or request changed. Reload and try again.' });
    res.status(201).json({ ok: true });
  });

  app.post('/api/verification/cancel', auth, noStore, async (_req, res) => {
    const { count } = await db.user.updateMany({
      where: { id: res.locals.user.id, phoneCheckState: 'PENDING' },
      data: { phoneCheckState: 'NOT_REQUESTED', phoneCheckId: null, phoneCheckAttempts: 0, phoneVerified: false },
    });
    if (!count) return void res.status(409).json({ error: 'No pending request to cancel.' });
    res.json({ ok: true });
  });

  const admin = needAdmin(db);
  app.get('/api/admin/verification', auth, noStore, admin, async (req, res) => {
    const state = z.enum(['PENDING', 'CONFIRMED', 'DECLINED']).default('PENDING').parse(req.query.state);
    const page = z.coerce.number().int().min(1).max(10000).default(1).parse(req.query.page);
    const rows = await db.user.findMany({
      where: { phoneCheckState: state, ...(state === 'PENDING' ? { phoneCheckRequestedAt: { gt: new Date(Date.now() - lifetime) } } : {}) },
      select: { id: true, name: true, phone: true, phoneCheckId: true, phoneCheckRequestedAt: true, phoneReviewedAt: true },
      orderBy: [{ phoneCheckRequestedAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * 50, take: 51,
    });
    res.json({ items: rows.slice(0, 50), hasMore: rows.length > 50 });
  });
  app.post('/api/admin/verification/:id', auth, noStore, admin, async (req, res) => {
    const d = z.discriminatedUnion('action', [
      z.object({ action: z.literal('confirm'), requestId: z.string().uuid(), reference: z.string().trim().toUpperCase().regex(/^[0-9A-F]{8}$/), called: z.literal(true) }),
      z.object({ action: z.literal('decline'), requestId: z.string().uuid() }),
      z.object({ action: z.literal('revoke'), requestId: z.string().uuid() }),
    ]).parse(req.body);
    const id = String(req.params.id), reviewer = res.locals.user.id;
    if (id === reviewer) return void res.status(403).json({ error: 'You cannot review your own account.' });
    const u = await db.user.findUnique({ where: { id }, select });
    if (!u || d.requestId !== u.phoneCheckId) return void res.status(409).json({ error: 'That request has changed or was cancelled.' });
    const current = { id, phone: u.phone, phoneCheckId: d.requestId, phoneCheckState: u.phoneCheckState, phoneCheckAttempts: u.phoneCheckAttempts } as const;
    const decision = { phoneReviewedAt: new Date(), phoneReviewedBy: reviewer };
    if (d.action === 'revoke') {
      if (!phoneConfirmed(u)) return void res.status(409).json({ error: 'Not a confirmed number.' });
      const { count } = await db.user.updateMany({ where: current, data: { ...decision, phoneVerified: false, phoneCheckState: 'DECLINED' } });
      return void res.status(count ? 200 : 409).json(count ? { ok: true } : { error: 'Request changed. Refresh the queue.' });
    }
    if (!isPending(u) || !u.emailVerified || !validPhone.test(u.phone)) return void res.status(409).json({ error: 'This request is no longer eligible.' });
    const where = { ...current, emailVerified: true, phoneCheckRequestedAt: { gt: new Date(Date.now() - lifetime) } };
    if (d.action === 'confirm' && !timingSafeEqual(Buffer.from(d.reference), Buffer.from(reference(u, secret)))) {
      const exhausted = u.phoneCheckAttempts + 1 >= 5;
      const { count } = await db.user.updateMany({ where, data: { phoneCheckAttempts: { increment: 1 },
        ...(exhausted ? { ...decision, phoneCheckState: 'DECLINED' as const, phoneVerified: false } : {}) } });
      return void res.status(count ? 400 : 409).json({ error: count ? (exhausted ? 'Reference did not match. Request closed after five attempts.' : 'Reference did not match.') : 'Request changed. Refresh the queue.' });
    }
    const confirmed = d.action === 'confirm';
    const { count } = await db.user.updateMany({ where, data: {
      ...decision, phoneVerified: confirmed, phoneCheckState: confirmed ? 'CONFIRMED' : 'DECLINED',
    } });
    res.status(count ? 200 : 409).json(count ? { ok: true } : { error: 'Request changed. Refresh the queue.' });
  });
}
