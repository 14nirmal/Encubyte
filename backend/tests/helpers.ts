import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../src/db/prisma';

export async function createTestUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: 'USER' | 'ADMIN';
}) {
  const password = overrides?.password ?? 'Password123!';
  const passwordHash = await bcrypt.hash(password, 6);
  const role = overrides?.role ?? 'USER';

  const user = await prisma.user.create({
    data: {
      name: overrides?.name ?? (role === 'ADMIN' ? 'Admin User' : 'Regular User'),
      email:
        overrides?.email ??
        `${role.toLowerCase()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
      passwordHash,
      role,
    },
  });

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET ?? 'test-jwt-secret-key-for-vitest',
    { expiresIn: '1h' },
  );

  return { user, token };
}

export function futureDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

export function pastDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}
