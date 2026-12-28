import express, { type RequestHandler, type ErrorRequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { PrismaClient, type Prisma } from '@prisma/client';
import { listingSchema, reviewListing } from './listing-review';
import { rentFor } from './pricing';
import { renter } from './renter';
import { manage } from './manage';
import { accounts, needVerified } from './accounts';
import { verification, needAdmin, publicOwner, publicOwnerSelect } from './verification';

const db = new PrismaClient();
const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error('JWT_SECRET is required');

const app = express();
app.use(helmet(), cors({ origin: process.env.CLIENT_URL ?? 'http://localhost:5173' }), express.json());

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const auth: RequestHandler = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '') ?? '';
    res.locals.user = jwt.verify(token, SECRET);
    next();
  } catch { next(new HttpError(401, 'Please log in')); }
};
const admin = needAdmin(db);
const session = (u: { id: string; role: string; name: string }) => ({
  token: jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: '1d' }),
  user: { id: u.id, name: u.name, role: u.role },
});

const email = z.string().email().toLowerCase();
app.post('/api/auth/register', async (req, res) => {
  const d = z.object({ name: z.string().min(2), email, password: z.string().min(8).max(72),
    accountType: z.enum(['LENDER', 'RENTER']).default('RENTER'), phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number') }).parse(req.body);
  try {
    // accountType is the initial dashboard preference, not an access restriction.
    const user = await db.user.create({
      data: { name: d.name, email: d.email, accountType: d.accountType, phone: d.phone, passwordHash: await bcrypt.hash(d.password, 12) },
    });
    res.status(201).json(session(user));
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'P2002')
      throw new HttpError(409, 'An account already exists. Sign in with your existing email and password to rent or lend.');
    throw err;
  }
});
app.post('/api/auth/login', async (req, res) => {
  const d = z.object({ email, password: z.string(), accountType: z.enum(['LENDER', 'RENTER']).optional() }).parse(req.body);
  const user = await db.user.findUnique({ where: { email: d.email } });
  if (!user || !(await bcrypt.compare(d.password, user.passwordHash)))
    throw new HttpError(401, 'Wrong email or password');
  res.json(session(user));
});

app.get('/api/equipment', async (req, res) => {
  const q = z.object({
    search: z.string().optional(), available: z.string().optional(), locality: z.string().optional(), category: z.string().optional(),
    city: z.string().default('Bhopal'), min: z.coerce.number().optional(),
    max: z.coerce.number().optional(), sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  }).parse(req.query);
  const day = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const busy = { status: { in: ['ACCEPTED' as const, 'PAID' as const, 'HANDED_OVER' as const] }, startDate: { lte: day }, endDate: { gte: day } };
  const items = await db.equipment.findMany({
    where: {
      status: 'APPROVED', city: q.city, category: q.category,
      title: q.search ? { contains: q.search, mode: 'insensitive' } : undefined,
      daily: { gte: q.min, lte: q.max }, bookings: q.available ? { none: busy } : undefined,
      locality: q.locality ? { contains: q.locality, mode: 'insensitive' } : undefined,
    },
    orderBy: q.sort === 'newest' ? { createdAt: 'desc' } : { daily: q.sort === 'price_asc' ? 'asc' : 'desc' },
    omit: { address: true },
    include: { owner: { select: publicOwnerSelect }, bookings: { where: busy, select: { id: true } } },
  });
  res.json(items.map(i => ({ ...i, owner: publicOwner(i.owner) })));
});

accounts(app, db, auth);
verification(app, db, auth, SECRET);
manage(app, db, auth);
renter(app, db, auth);

// Serialisable checks and writes prevent concurrent submissions bypassing duplicate checks.
const reviewTransaction = <T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) =>
  db.$transaction(fn, { isolationLevel: 'Serializable' });
const pendingOwned = (id: string, ownerId: string) => ({ id, ownerId, status: 'PENDING' as const, isSample: false });
app.post('/api/equipment', auth, needVerified(db), async (req, res) => {
  const d = listingSchema.parse(req.body);
  const ownerId = res.locals.user.id;
  const result = await reviewTransaction(async tx => {
    const review = await reviewListing(tx, ownerId, d);
    const item = await tx.equipment.create({ data: { ...d, ownerId, status: review.passed ? 'APPROVED' : 'PENDING' } });
    return { ...item, review };
  });
  res.status(201).json(result);
});
app.get('/api/listings/:id/edit', auth, needVerified(db), async (req, res) => {
  const item = await db.equipment.findFirst({where: pendingOwned(String(req.params.id), res.locals.user.id)});
  if (!item) throw new HttpError(404, 'Pending listing not found');
  res.setHeader('Cache-Control', 'no-store');
  res.json(item);
});
app.put('/api/listings/:id', auth, needVerified(db), async (req, res) => {
  const d = listingSchema.parse(req.body);
  const id = String(req.params.id), ownerId = res.locals.user.id;
  const result = await reviewTransaction(async tx => {
    const item = await tx.equipment.findFirst({ where: pendingOwned(id, ownerId) });
    if (!item) throw new HttpError(404, 'Pending listing not found');
    const review = await reviewListing(tx, ownerId, d, id);
    const updated = await tx.equipment.update({ where: { id }, data: { ...d, status: review.passed ? 'APPROVED' : 'PENDING' } });
    return { ...updated, review };
  });
  res.json(result);
});
app.post('/api/listings/:id/recheck', auth, needVerified(db), async (req, res) => {
  const id = String(req.params.id), ownerId = res.locals.user.id;
  const result = await reviewTransaction(async tx => {
    const item = await tx.equipment.findFirst({ where: pendingOwned(id, ownerId) });
    if (!item) throw new HttpError(404, 'Pending listing not found');
    const parsed = listingSchema.safeParse(item);
    if (!parsed.success) return { ...item, review: { passed: false, reasons: ['Some listing details are incomplete or invalid. Edit the listing and correct the fields.'] } };
    const review = await reviewListing(tx, ownerId, parsed.data, id);
    const updated = review.passed ? await tx.equipment.update({ where: { id }, data: { status: 'APPROVED' } }) : item;
    return { ...updated, review };
  });
  res.json(result);
});
app.patch('/api/admin/equipment/:id', auth, admin, async (req, res) => {
  const { status } = z.object({ status: z.enum(['APPROVED', 'SUSPENDED']) }).parse(req.body);
  res.json(await db.equipment.update({ where: { id: String(req.params.id) }, data: { status } }));
});

app.post('/api/bookings', auth, needVerified(db), async (req, res) => {
  const d = z.object({ equipmentId: z.string(), startDate: z.string().date(), endDate: z.string().date() }).parse(req.body);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (d.startDate < today || d.endDate < d.startDate) throw new HttpError(400, 'Invalid dates');
  const item = await db.equipment.findFirst({ where: { id: d.equipmentId, status: 'APPROVED' } });
  if (!item) throw new HttpError(404, 'Equipment not available');
  if (item.isSample) throw new HttpError(400, 'Demonstration listings cannot be booked');
  if (item.ownerId === res.locals.user.id) throw new HttpError(400, 'You cannot rent your own item');
  const start = new Date(d.startDate), end = new Date(d.endDate);
  const clash = await db.booking.findFirst({
    where: {
      equipmentId: item.id, status: { in: ['ACCEPTED', 'PAID', 'HANDED_OVER'] },
      startDate: { lte: end }, endDate: { gte: start },
    },
  });
  if (clash) throw new HttpError(409, 'Already booked for these dates');
  const rent = rentFor((+end - +start) / 86_400_000 + 1, item);
  const bps = (await db.setting.findUnique({ where: { key: 'commissionBps' } }))?.value ?? 1500;
  const booking = await db.booking.create({
    data: {
      equipmentId: item.id, renterId: res.locals.user.id, startDate: start, endDate: end,
      rent, deposit: item.deposit, commissionBps: bps, commission: Math.round((rent * bps) / 10_000),
    },
  });
  await db.notification.create({ data: { userId: item.ownerId, message: `New request for ${item.title}` } });
  res.status(201).json(booking);
});
app.patch('/api/bookings/:id/decision', auth, async (req, res) => {
  const { status } = z.object({ status: z.enum(['ACCEPTED', 'REJECTED']) }).parse(req.body);
  const id = String(req.params.id);
  const { count } = await db.booking.updateMany({
    where: { id, status: 'REQUESTED', equipment: { ownerId: res.locals.user.id } },
    data: { status },
  });
  if (!count) throw new HttpError(404, 'No pending request found');
  const b = await db.booking.findUniqueOrThrow({ where: { id } });
  await db.notification.create({ data: { userId: b.renterId, message: `Your request was ${status.toLowerCase()}` } });
  res.json(b);
});

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof z.ZodError) return void res.status(400).json({ error: err.flatten().fieldErrors });
  if (err instanceof HttpError) return void res.status(err.status).json({ error: err.message });
  if (err.code === 'P2034') return void res.status(409).json({ error: 'Another listing change is in progress. Please try again.' });
  if (err.code === 'P2002') return void res.status(409).json({ error: 'Already exists' });
  if (String(err.message).includes('no_overlap')) return void res.status(409).json({ error: 'Dates already booked' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
};
app.use(onError);
app.listen(Number(process.env.PORT ?? 4000), () => console.log('API running'));
