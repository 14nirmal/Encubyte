import { execSync } from 'node:child_process';
import path from 'node:path';

export default function globalSetup() {
  const testDbPath = path.resolve(__dirname, '../prisma/test.db').replace(/\\/g, '/');
  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    stdio: 'pipe',
  });
}
