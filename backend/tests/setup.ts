import { execSync } from 'node:child_process';
import path from 'node:path';
import { beforeAll, beforeEach, afterAll } from 'vitest';

const testDbPath = path.resolve(__dirname, '../prisma/test.db').replace(/\\/g, '/');
process.env.DATABASE_URL = `file:${testDbPath}`;
process.env.JWT_SECRET = 'test-jwt-secret-key-for-vitest';
process.env.JWT_EXPIRES_IN = '1h';

import { prisma } from '../src/db/prisma';

beforeAll(() => {
  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    stdio: 'pipe',
  });
});

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
