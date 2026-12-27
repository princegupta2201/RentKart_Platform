import type { Express, RequestHandler } from 'express';
import { z } from 'zod';
import type { PrismaClient } from '@prisma/client';
import { rentFor } from './pricing';
import { phoneConfirmed, publicOwner, publicOwnerSelect } from './verification';

export function manage(app: Express, db: PrismaClient, auth: RequestHandler) {
  const profile = { name: true, email: true, phone: true, locality: true, pincode: true, address: true, accountType: true };
  app.get('/api/profile', auth, async (_q, res) => {
    res.json(await db.user.findUnique({ where: { id: res.locals.user.id }, select: profile }));
  });
  app.put('/api/profile', auth, async (req, res) => {
    const d = z.object({
      name: z.string().min(2), phone: z.string().regex(/^[6-9]\d{9}$/),
      locality: z.string(), pincode: z.string().regex(/^(\d{6})?$/), address: z.string(),
    }).parse(req.body);
    const old = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id } });
    const { count } = await db.user.updateMany({ where: { id: old.id, phone: old.phone }, data: { ...d,
      ...(old.phone !== d.phone && { phoneVerified: false, phoneCheckState: 'NOT_REQUESTED', phoneCheckId: null,
        phoneCheckAttempts: 0, phoneReviewedAt: null, phoneReviewedBy: null }) } });
    if (!count) return void res.status(409).json({ error: 'Your profile changed. Refresh and try again.' });
    res.json({ ok: true });
  });

  app.get('/api/equipment/:id', async (req, res) => {
    const item = await db.equipment.findFirst({
      where: { id: String(req.params.id), status: 'APPROVED' }, omit: { address: true }, include: { owner: { select: publicOwnerSelect } },
    });
    if (!item) return void res.status(404).json({ error: 'Item not found' });
    const start = +new Date(String(req.query.start)), end = +new Date(String(req.query.end));
    const rent = end >= start ? rentFor((end - start) / 86_400_000 + 1, item) : null;
    const booked = await db.booking.findMany({
      where: { equipmentId: item.id, status: { in: ['ACCEPTED', 'PAID', 'HANDED_OVER'] } }, select: { startDate: true, endDate: true },
    });
    res.json({ ...item, owner: publicOwner(item.owner), rent, booked: booked.map(b => ({ from: b.startDate.toISOString().slice(0, 10), to: b.endDate.toISOString().slice(0, 10) })) });
  });

  app.get('/api/dashboard', auth, async (req, res) => {
    const view = z.enum(['renter', 'lender']).optional().parse(req.query.view);
    const { id, accountType } = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id }, select: { id: true, accountType: true } });
    const lender = view ? view === 'lender' : accountType === 'LENDER';
    const type = lender ? 'LENDER' : 'RENTER';
    const rows = await db.booking.findMany({
      where: lender ? { equipment: { ownerId: id } } : { renterId: id },
      include: { equipment: { include: { owner: true } }, renter: true }, orderBy: { createdAt: 'desc' },
    });
    const reviewed = new Set((await db.review.findMany({ where: { bookingId: { in: rows.map(r => r.id) } } })).map(r => r.bookingId));
    const bookings = rows.map(b => {
      const open = b.status === 'ACCEPTED' || b.status === 'COMPLETED';
      const other = lender ? b.renter : b.equipment.owner;
      return {
        otherEmailVerified: other.emailVerified, otherPhoneVerified: phoneConfirmed(other),
        reviewed: reviewed.has(b.id), id: b.id, title: b.equipment.title, status: b.status, rent: b.rent, deposit: b.deposit,
        from: b.startDate.toISOString().slice(0, 10), to: b.endDate.toISOString().slice(0, 10),
        contact: open ? `${other.name}, ${other.phone}, ${other.email}` : null,
        pickup: open ? b.equipment.address : null,
      };
    });
    const listings = lender ? await db.equipment.findMany({ where: { ownerId: id } }) : [];
    res.json({ type, bookings, listings });
  });

  app.patch('/api/listings/:id', auth, async (req, res) => {
    const { status } = z.object({ status: z.enum(['PAUSED', 'APPROVED']) }).parse(req.body);
    await db.equipment.updateMany({
      where: { id: String(req.params.id), ownerId: res.locals.user.id, status: status === 'PAUSED' ? 'APPROVED' : 'PAUSED' },
      data: { status },
    });
    res.json({ ok: true });
  });
  app.delete('/api/listings/:id', auth, async (req, res) => {
    const where = { id: String(req.params.id), ownerId: res.locals.user.id };
    const { count } = await db.equipment.deleteMany({ where: { ...where, bookings: { none: {} } } });
    if (!count) return void res.status(409).json({ error: 'This item has bookings. Pause it instead.' });
    res.json({ ok: true });
  });
  app.patch('/api/bookings/:id/status', auth, async (req, res) => {
    const { status } = z.object({ status: z.enum(['CANCELLED', 'COMPLETED']) }).parse(req.body);
    const me = res.locals.user.id;
    const { count } = await db.booking.updateMany({
      where: status === 'CANCELLED'
        ? { id: String(req.params.id), renterId: me, status: { in: ['REQUESTED', 'ACCEPTED'] } }
        : { id: String(req.params.id), equipment: { ownerId: me }, status: 'ACCEPTED', startDate: { lte: new Date() } },
      data: { status },
    });
    if (!count) return void res.status(409).json({ error: 'Not possible yet for this booking' });
    res.json({ ok: true });
  });
}
