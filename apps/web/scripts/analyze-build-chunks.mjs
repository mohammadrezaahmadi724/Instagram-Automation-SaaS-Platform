import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chunksDir = path.join(appRoot, '.next', 'static', 'chunks');
if (!existsSync(chunksDir)) {
  console.log(JSON.stringify({ error: 'missing .next/static/chunks — run pnpm build first' }));
  process.exit(1);
}

const files = readdirSync(chunksDir)
  .filter((name) => /\.(js|css)$/.test(name))
  .map((name) => {
    const full = path.join(chunksDir, name);
    return { name, bytes: statSync(full).size, kind: name.endsWith('.css') ? 'css' : 'js' };
  })
  .sort((a, b) => b.bytes - a.bytes);

const out = {
  chunkCount: files.length,
  totalJsBytes: files.filter((f) => f.kind === 'js').reduce((s, f) => s + f.bytes, 0),
  totalCssBytes: files.filter((f) => f.kind === 'css').reduce((s, f) => s + f.bytes, 0),
  largest: files.slice(0, 25),
};

const reportPath = path.resolve(appRoot, '../../docs/perf/build-chunks.json');
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync(path.dirname(reportPath), { recursive: true });
writeFileSync(reportPath, JSON.stringify(out, null, 2));
console.log(JSON.stringify({ written: reportPath, largestJs: out.largest.filter((f) => f.kind === 'js').slice(0, 5) }, null, 2));