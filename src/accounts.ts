import express, { type Express, type RequestHandler } from 'express';
import { randomInt, randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import type { PrismaClient } from '@prisma/client';

export const needVerified = (db: PrismaClient, type: 'LENDER' | 'RENTER'): RequestHandler => async (_req, res, next) => {
  const u = await db.user.findUnique({ where: { id: res.locals.user.id } });
  if (u?.accountType === type && u.emailVerified) return next();
  res.status(403).json({ error: `Log in with a verified ${type.toLowerCase()} account` });
};

// Sends by Brevo when configured; otherwise prints the code for local testing.
async function sendCode(to: string, code: string) {
  const { BREVO_API_KEY: key, MAIL_FROM: from } = process.env;
  if (!key || !from) return console.log(`[DEV OTP] ${to}: ${code}`);
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { email: from, name: 'RentKart' }, to: [{ email: to }],
      subject: 'Your RentKart code', textContent: `Your code is ${code}. It expires in 5 minutes.` }),
  });
  if (!r.ok) throw new Error(`Email failed: ${r.status} ${await r.text()}`);
}
const codes = new Map<string, { code: string; expires: number; tries: number }>();
const channel = z.literal('email');

export function accounts(app: Express, db: PrismaClient, auth: RequestHandler) {
  app.get('/api/me', auth, async (_req, res) => {
    const u = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id } });
    res.json({ name: u.name, accountType: u.accountType, emailVerified: u.emailVerified, phoneVerified: u.phoneVerified });
  });
  app.post('/api/otp/send', auth, async (_req, res) => {
    const u = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id } });
    const code = String(randomInt(100000, 1000000));
    codes.set(u.id + 'email', { code, expires: Date.now() + 300_000, tries: 0 });
    await sendCode(u.email, code);
    res.json({ sent: Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM) });
  });
  app.post('/api/otp/verify', auth, async (req, res) => {
    const c = channel.parse('email');
    const key = res.locals.user.id + c;
    const saved = codes.get(key);
    if (!saved || saved.expires < Date.now() || ++saved.tries > 5 || saved.code !== req.body.code)
      return void res.status(400).json({ error: 'Wrong or expired code' });
    codes.delete(key);
    await db.user.update({ where: { id: res.locals.user.id }, data: { emailVerified: true } });
    res.json({ ok: true });
  });

  mkdirSync('uploads', { recursive: true });
  app.use('/uploads', express.static('uploads', { setHeaders: r => r.setHeader('Cross-Origin-Resource-Policy', 'cross-origin') }));
  app.post('/api/upload', auth, needVerified(db, 'LENDER'), express.raw({ type: ['image/jpeg', 'image/png'], limit: '3mb' }), (req, res) => {
    const b = req.body;
    const ext = !Buffer.isBuffer(b) ? '' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b[0] === 0x89 && b[1] === 0x50 ? 'png' : '';
    if (!ext) return void res.status(400).json({ error: 'Choose a JPG or PNG photo' });
    const name = `${randomUUID()}.${ext}`;
    writeFileSync(`uploads/${name}`, b);
    res.json({ url: `${req.protocol}://${req.get('host')}/uploads/${name}` });
  });

  app.get('/api/equipment/:id/contact', auth, needVerified(db, 'RENTER'), async (req, res) => {
    const item = await db.equipment.findFirst({
      where: { id: String(req.params.id), status: 'APPROVED' }, include: { owner: true },
    });
    if (!item) return void res.status(404).json({ error: 'Item not found' });
    res.json({ name: item.owner.name, phone: item.owner.phone || 'No number added' });
  });
}
