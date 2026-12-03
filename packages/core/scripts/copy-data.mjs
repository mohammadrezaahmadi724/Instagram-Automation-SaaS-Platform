import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(pkgRoot, 'src/data/common-passwords.txt');
const destDir = path.join(pkgRoot, 'dist/data');
const dest = path.join(destDir, 'common-passwords.txt');

if (!fs.existsSync(src)) {
  console.error(`copy-data: missing source ${src}`);
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);