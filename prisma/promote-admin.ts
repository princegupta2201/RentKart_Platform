// Run only from a trusted operator terminal. Never expose this as an HTTP endpoint.
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const email = z.string().email().toLowerCase().parse(process.argv[2]);
if (process.argv[3] !== '--confirm') throw new Error('Usage: npx tsx --env-file=.env prisma/promote-admin.ts YOUR_EMAIL --confirm');
const url = new URL(process.env.DATABASE_URL || '');
if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname) && process.argv[4] !== '--allow-remote')
  throw new Error('Remote database blocked. Use an authorized production terminal and --allow-remote only intentionally.');
const db = new PrismaClient();
try {
  const {count} = await db.user.updateMany({ where: { email, emailVerified: true }, data: { role: 'ADMIN' } });
  if (!count) throw new Error('An existing email-verified account is required. Sign up and verify it first.');
  console.log('Verified account promoted to administrator. Sign out and back in.');
} finally { await db.$disconnect(); }
