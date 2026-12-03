import { performance } from 'node:perf_hooks';

const url = process.env.DATABASE_URL;
if (!url) {
  console.log(JSON.stringify({ skipped: true, reason: 'DATABASE_URL missing' }));
  process.exit(0);
}

process.env.DATABASE_URL = url;

const { loadHomeSections } = await import('../src/marketing/home-service.ts');
const { loadHomeCmsForRender } = await import('../src/marketing/home-service.ts');
const { loadSiteHeaderForRender } = await import('../src/marketing/header-service.ts');
const { loadPublicSiteContext } = await import('../src/marketing/public-site-context.ts');

async function time(label, fn) {
  const start = performance.now();
  await fn();
  const ms = Math.round(performance.now() - start);
  return { label, ms };
}

const sequential = {};
for (const [label, fn] of [
  ['loadHomeSections', () => loadHomeSections(url, {})],
  ['loadHomeCmsForRender', () => loadHomeCmsForRender(url, {})],
  ['loadSiteHeaderForRender', () => loadSiteHeaderForRender(url, {})],
  ['loadPublicSiteContext', () => loadPublicSiteContext(url)],
]) {
  sequential[label] = (await time(label, fn)).ms;
}

const parallelStart = performance.now();
await Promise.all([
  loadHomeSections(url, {}),
  loadHomeCmsForRender(url, {}),
  loadSiteHeaderForRender(url, {}),
  loadPublicSiteContext(url),
]);
const parallelMs = Math.round(performance.now() - parallelStart);

console.log(
  JSON.stringify(
    {
      sequential,
      sequentialTotalMs: Object.values(sequential).reduce((a, b) => a + b, 0),
      parallelMs,
    },
    null,
    2,
  ),
);