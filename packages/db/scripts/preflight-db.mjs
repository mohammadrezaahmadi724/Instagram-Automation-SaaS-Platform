#!/usr/bin/env node
import { getPrisma } from '@directora/db';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('preflight-db: DATABASE_URL required');
  process.exit(1);
}

try {
  const prisma = getPrisma(url);
  await prisma.$queryRaw`SELECT 1`;
  await prisma.$disconnect();
} catch {
  console.error('preflight-db: database unreachable or auth failed');
  process.exit(1);
}

console.log('preflight-db: ok');