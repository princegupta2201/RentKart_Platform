import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const db = new PrismaClient();
const password = process.env.SEED_PASSWORD;
if (!password) throw new Error('SEED_PASSWORD is required');
const passwordHash = await bcrypt.hash(password, 12);
const user = (email: string, name: string, role: 'USER' | 'ADMIN' = 'USER') =>
  db.user.upsert({ where: { email }, update: {}, create: { email, name, role, passwordHash } });

await user('admin@example.com', 'Demo Admin', 'ADMIN');
await user('renter@example.com', 'Demo Renter');
const owner = await user('owner@example.com', 'Demo Owner');
const items = [
  ['Cordless Drill', 'Power Tools', 250], ['Concrete Mixer', 'Construction Equipment', 900],
  ['Lawn Mower', 'Gardening Equipment', 400], ['DSLR Camera', 'Photography Equipment', 800],
  ['Pressure Washer', 'Cleaning Equipment', 500],
] as const;
for (const [title, category, rupees] of items) {
  const id = 'sample-' + title.toLowerCase().replaceAll(' ', '-');
  await db.equipment.upsert({
    where: { id }, update: {},
    create: {
      id, title: `[Sample] ${title}`, category, ownerId: owner.id, isSample: true, status: 'APPROVED',
      description: 'Development sample data, not a real listing.', locality: 'MP Nagar', pincode: '462011',
      daily: rupees * 100, weekly: rupees * 500, deposit: rupees * 400, images: [],
    },
  });
}
await db.$disconnect();
