import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scanRoots = ['apps/web/app', 'apps/web/src', 'packages/ui/src'];
const extensions = new Set(['.tsx', '.ts']);
const patterns = [
  { name: 'empty-href', regex: /href\s*=\s*["']#["']/ },
  { name: 'empty-onclick', regex: /onClick=\{\(\)\s*=>\s*\{\s*\}\}/ },
  { name: 'todo-fake', regex: /به‌زودی|coming soon/i },
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (extensions.has(path.extname(entry.name))) files.push(full);
  }
  return files;
}

export async function scanFakeUi(projectRoot = root) {
  const findings = [];
  for (const relative of scanRoots) {
    const dir = path.join(projectRoot, relative);
    const files = await walk(dir);
    for (const file of files) {
      const source = await readFile(file, 'utf8');
      const lines = source.split(/\r?\n/);
      lines.forEach((line, index) => {
        for (const pattern of patterns) {
          if (pattern.regex.test(line)) {
            findings.push({
              file: path.relative(projectRoot, file),
              line: index + 1,
              rule: pattern.name,
            });
          }
        }
      });
    }
  }
  return findings;
}

async function main() {
  const findings = await scanFakeUi();
  const allowedSoon = findings.filter((f) => f.rule !== 'todo-fake');
  if (allowedSoon.length > 0) {
    console.error('qa-fake-ui-scan: findings');
    for (const item of allowedSoon) {
      console.error(`  ${item.file}:${item.line} ${item.rule}`);
    }
    process.exit(1);
  }
  console.log('qa-fake-ui-scan: ok');
}

main();