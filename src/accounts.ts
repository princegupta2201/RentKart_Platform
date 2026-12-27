import express, { type Express, type RequestHandler } from 'express';
import { randomInt, randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import type { PrismaClient } from '@prisma/client';

export const needVerified = (db: PrismaClient): RequestHandler => async (_req, res, next) => {
  const u = await db.user.findUnique({ where: { id: res.locals.user.id } });
  if (u?.emailVerified) return next();
  res.status(403).json({ error: 'Verify your account email to continue' });
};

// Sends by Brevo when configured; otherwise prints the code for local testing.
async function sendCode(to: string, code: string) {
  const { BREVO_API_KEY: key, MAIL_FROM: from } = process.env;
  if (!key || !from) {
    if (process.env.NODE_ENV === 'production') throw new Error('Email verification is not configured');
    console.log(`[DEV OTP] ${code}`);
    return;
  }
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { email: from, name: 'RentKart' }, to: [{ email: to }],
      subject: 'Your RentKart code', textContent: `Your code is ${code}. It expires in 5 minutes.` }),
  });
  if (!r.ok) throw new Error(`Email provider returned status ${r.status}`);
}
const codes = new Map<string, { code: string; expires: number; tries: number; sentAt: number }>();
const channel = z.literal('email');

export function accounts(app: Express, db: PrismaClient, auth: RequestHandler) {
  app.get('/api/me', auth, async (_req, res) => {
    const u = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id }, select: { name: true, role: true, accountType: true, emailVerified: true, phoneVerified: true, phoneCheckState: true } });
    res.setHeader('Cache-Control', 'no-store');
    res.json({ name: u.name, role: u.role, accountType: u.accountType, emailVerified: u.emailVerified, phoneVerified: u.phoneVerified && u.phoneCheckState === 'CONFIRMED' });
  });
  app.post('/api/otp/send', auth, async (_req, res) => {
    const u = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id } });
    if (u.emailVerified) return void res.json({ alreadyVerified: true });
    if (process.env.NODE_ENV === 'production' && (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM))
      return void res.status(503).json({ error: 'Email verification is temporarily unavailable. Please try again later.' });
    const now = Date.now();
    for (const [key, entry] of codes) if (entry.expires < now) codes.delete(key);
    const key = u.id + 'email';
    const previous = codes.get(key);
    if (previous && now - previous.sentAt < 60_000)
      return void res.status(429).json({ error: 'Please wait one minute before requesting another code.' });
    const code = String(randomInt(100000, 1000000));
    codes.set(key, { code, expires: now + 300_000, tries: 0, sentAt: now });
    try {
      await sendCode(u.email, code);
      res.json({ sent: Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM) });
    } catch {
      codes.delete(key);
      res.status(503).json({ error: 'Unable to send your verification code. Please try again later.' });
    }
  });
  app.post('/api/otp/verify', auth, async (req, res) => {
    const { code } = z.object({ code: z.string().regex(/^\d{6}$/) }).parse(req.body);
    const c = channel.parse('email');
    const key = res.locals.user.id + c;
    const saved = codes.get(key);
    if (!saved || saved.expires < Date.now() || ++saved.tries > 5 || saved.code !== code)
      return void res.status(400).json({ error: 'Wrong or expired code' });
    codes.delete(key);
    await db.user.update({ where: { id: res.locals.user.id }, data: { emailVerified: true } });
    res.json({ ok: true });
  });

  mkdirSync('uploads', { recursive: true });
  app.use('/uploads', express.static('uploads', { setHeaders: r => r.setHeader('Cross-Origin-Resource-Policy', 'cross-origin') }));
  app.post('/api/upload', auth, needVerified(db), express.raw({ type: ['image/jpeg', 'image/png'], limit: '3mb' }), (req, res) => {
    const b = req.body;
    const ext = !Buffer.isBuffer(b) ? '' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b[0] === 0x89 && b[1] === 0x50 ? 'png' : '';
    if (!ext) return void res.status(400).json({ error: 'Choose a JPG or PNG photo' });
    const name = `${randomUUID()}.${ext}`;
    writeFileSync(`uploads/${name}`, b);
    res.json({ url: `${req.protocol}://${req.get('host')}/uploads/${name}` });
  });

  app.get('/api/equipment/:id/contact', auth, needVerified(db), async (req, res) => {
    const item = await db.equipment.findFirst({
      where: { id: String(req.params.id), status: 'APPROVED' }, include: { owner: true },
    });
    if (!item) return void res.status(404).json({ error: 'Item not found' });
    if (item.isSample) return void res.status(400).json({ error: 'Demonstration listings have no owner contact' });
    res.json({ name: item.owner.name, phone: item.owner.phone || 'No number added' });
  });
}
