// Local development only. Never seeds a real admin account or changes existing listings.
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';

const url = new URL(process.env.DATABASE_URL || '');
if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || process.env.NODE_ENV === 'production') {
  throw new Error('Demo seeding is restricted to a local PostgreSQL database.');
}
const db = new PrismaClient();
try {
  const email = 'demo-owner@example.invalid';
  const owner = await db.user.upsert({
    where: { email },
    update: {},
    create: {
      email, name: 'RentKart demonstration', accountType: 'LENDER',
      passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 12),
    },
  });
  const items = [
    ['drill','Cordless Drill','Power Tools',250],
    ['washer','Pressure Washer','Cleaning Equipment',500],
    ['camera','DSLR Camera','Photography Equipment',800],
    ['mower','Lawn Mower','Gardening Equipment',400],
    ['mixer','Concrete Mixer','Construction Equipment',900],
  ] as const;
  for (const [slug,title,category,rate] of items) {
    await db.equipment.upsert({
      where: { id: 'demo-preview-' + slug }, update: {},
      create: { id: 'demo-preview-' + slug, ownerId: owner.id, title, category, status: 'APPROVED', isSample: true,
        description: 'Illustrative equipment for development testing only. Not a real rental listing.', locality: 'Bhopal', pincode: '462001', daily: rate*100, deposit: rate*400, images: [] },
    });
  }
  console.log('Local demonstration listings ready. No admin accounts were created.');
} finally { await db.$disconnect(); }
