import type { Express, RequestHandler } from 'express';
import { z } from 'zod';
import type { PrismaClient } from '@prisma/client';

export function renter(app: Express, db: PrismaClient, auth: RequestHandler) {
  app.get('/api/saved', auth, async (_q, res) => {
    const rows = await db.saved.findMany({ where: { userId: res.locals.user.id } });
    res.json(await db.equipment.findMany({
      where: { id: { in: rows.map(r => r.equipmentId) }, status: 'APPROVED' }, omit: { address: true },
    }));
  });
  app.post('/api/saved/:id', auth, async (req, res) => {
    const key = { userId: res.locals.user.id, equipmentId: String(req.params.id) };
    const { count } = await db.saved.deleteMany({ where: key });
    if (!count) await db.saved.create({ data: key });
    res.json({ saved: !count });
  });
  app.get('/api/equipment/:id/reviews', async (req, res) => {
    res.json(await db.review.findMany({ where: { equipmentId: String(req.params.id) }, orderBy: { createdAt: 'desc' } }));
  });
  app.post('/api/bookings/:id/review', auth, async (req, res) => {
    const d = z.object({ rating: z.coerce.number().int().min(1).max(5), text: z.string().min(5).max(500) }).parse(req.body);
    const b = await db.booking.findFirst({
      where: { id: String(req.params.id), renterId: res.locals.user.id, status: 'COMPLETED' }, include: { renter: true },
    });
    if (!b) return void res.status(403).json({ error: 'You can review only after a completed rental' });
    await db.review.create({ data: { ...d, bookingId: b.id, equipmentId: b.equipmentId, authorName: b.renter.name } });
    res.json({ ok: true });
  });
}
