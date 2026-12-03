import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const RUNS = Number(process.env.PERF_RUNS ?? '3');
const ROUTES = (process.env.PERF_ROUTES ?? '/,/login,/signup')
  .split(',')
  .map((r) => r.trim())
  .filter(Boolean) as string[];
const outRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/perf');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

type ReqRow = {
  url: string;
  resourceType: string;
  status: number | null;
  size: number | null;
  dnsMs: number | null;
  connectMs: number | null;
  tlsMs: number | null;
  ttfbMs: number | null;
  downloadMs: number | null;
  totalMs: number | null;
  cacheControl: string | null;
  cfCacheStatus: string | null;
  contentEncoding: string | null;
  age: string | null;
  failed: string | null;
};

type RunResult = {
  path: string;
  run: number;
  baseURL: string;
  navigationError: string | null;
  finalUrl: string;
  paint: {
    fcpMs: number | null;
    lcpMs: number | null;
    domContentLoadedMs: number | null;
    loadMs: number | null;
  };
  loginFormReadyMs: number | null;
  consoleErrors: { type: string; text: string }[];
  consoleWarnings: { type: string; text: string }[];
  requestFailed: { url: string; error: string }[];
  requests: ReqRow[];
  startedAt: string;
  finishedAt: string;
};

function msBetween(start: number, end: number): number | null {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= 0) return null;
  return Math.round(end - start);
}

function summarizeRuns(results: RunResult[]) {
  const byPath = new Map<string, RunResult[]>();
  for (const row of results) {
    const list = byPath.get(row.path) ?? [];
    list.push(row);
    byPath.set(row.path, list);
  }
  const summary: Record<
    string,
    {
      runs: number;
      documentTtfbMs: { min: number; max: number; avg: number };
      loadMs: { min: number; max: number; avg: number };
      loginFormReadyMs: { min: number; max: number; avg: number } | null;
      consoleErrorCount: { min: number; max: number; avg: number };
      failedRequestCount: { min: number; max: number; avg: number };
    }
  > = {};
  for (const [p, list] of byPath) {
    const docTtfb = list.map((r) => {
      const doc = r.requests.find((q) => q.resourceType === 'document');
      return doc?.ttfbMs ?? NaN;
    }).filter(Number.isFinite) as number[];
    const load = list.map((r) => r.paint.loadMs).filter((v): v is number => v != null);
    const form = list.map((r) => r.loginFormReadyMs).filter((v): v is number => v != null);
    const errs = list.map((r) => r.consoleErrors.length);
    const fails = list.map((r) => r.requestFailed.length);
    const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
    summary[p] = {
      runs: list.length,
      documentTtfbMs: { min: Math.min(...docTtfb), max: Math.max(...docTtfb), avg: avg(docTtfb) },
      loadMs: { min: Math.min(...load, ...[0]), max: Math.max(...load, ...[0]), avg: avg(load) },
      loginFormReadyMs: form.length
        ? { min: Math.min(...form), max: Math.max(...form), avg: avg(form) }
        : null,
      consoleErrorCount: { min: Math.min(...errs), max: Math.max(...errs), avg: avg(errs) },
      failedRequestCount: { min: Math.min(...fails), max: Math.max(...fails), avg: avg(fails) },
    };
  }
  return summary;
}

async function collectRun(page: import('@playwright/test').Page, routePath: string, run: number): Promise<RunResult> {
  const requests: ReqRow[] = [];
  const requestFailed: { url: string; error: string }[] = [];
  const consoleErrors: { type: string; text: string }[] = [];
  const consoleWarnings: { type: string; text: string }[] = [];

  const onRequest = (request: import('@playwright/test').Request) => {
    request
      .response()
      .then((response) => {
        const timing = request.timing();
        const headers = response?.headers() ?? {};
        requests.push({
          url: request.url(),
          resourceType: request.resourceType(),
          status: response?.status() ?? null,
          size: response ? Number(response.headers()['content-length'] ?? 0) || null : null,
          dnsMs: msBetween(0, timing.domainLookupEnd),
          connectMs: msBetween(timing.domainLookupEnd, timing.connectEnd),
          tlsMs:
            timing.secureConnectionStart > 0
              ? msBetween(timing.secureConnectionStart, timing.connectEnd)
              : null,
          ttfbMs: msBetween(0, timing.responseStart),
          downloadMs: msBetween(timing.responseStart, timing.responseEnd),
          totalMs: msBetween(0, timing.responseEnd),
          cacheControl: headers['cache-control'] ?? null,
          cfCacheStatus: headers['cf-cache-status'] ?? null,
          contentEncoding: headers['content-encoding'] ?? null,
          age: headers.age ?? null,
          failed: null,
        });
      })
      .catch(() => {});
  };

  page.on('request', onRequest);
  page.on('requestfailed', (req) => {
    requestFailed.push({ url: req.url(), error: req.failure()?.errorText ?? 'failed' });
    requests.push({
      url: req.url(),
      resourceType: req.resourceType(),
      status: null,
      size: null,
      dnsMs: null,
      connectMs: null,
      tlsMs: null,
      ttfbMs: null,
      downloadMs: null,
      totalMs: null,
      cacheControl: null,
      cfCacheStatus: null,
      contentEncoding: null,
      age: null,
      failed: req.failure()?.errorText ?? 'failed',
    });
  });
  page.on('console', (msg) => {
    const entry = { type: msg.type(), text: msg.text() };
    if (msg.type() === 'error') consoleErrors.push(entry);
    if (msg.type() === 'warning') consoleWarnings.push(entry);
  });

  const startedAt = new Date().toISOString();
  const context = page.context();
  await context.clearCookies();
  await page.goto('about:blank');
  await page.evaluate(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
  });

  let navigationError: string | null = null;
  const navStart = Date.now();
  const navTimeout = routePath === '/' ? 60_000 : 45_000;
  try {
    await page.goto(routePath, { waitUntil: 'domcontentloaded', timeout: navTimeout });
  } catch (error) {
    navigationError = error instanceof Error ? error.message : String(error);
  }

  let loginFormReadyMs: number | null = null;
  if (routePath === '/login') {
    try {
      await page
        .getByText('در حال بارگذاری روش‌های ورود')
        .waitFor({ state: 'hidden', timeout: navTimeout });
      loginFormReadyMs = Date.now() - navStart;
    } catch {
      try {
        await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 5_000 });
        loginFormReadyMs = Date.now() - navStart;
      } catch {
        loginFormReadyMs = null;
      }
    }
  }

  try {
    await page.waitForLoadState('load', { timeout: 15_000 });
  } catch {
    /* partial load — still record timings */
  }

  let paint = {
    fcpMs: null as number | null,
    lcpMs: null as number | null,
    domContentLoadedMs: null as number | null,
    loadMs: null as number | null,
  };
  if (page.isClosed()) {
    return {
      path: routePath,
      run,
      baseURL: process.env.PERF_BASE_URL ?? 'https://directora.ir',
      navigationError: navigationError ?? 'page closed',
      finalUrl: '',
      paint,
      loginFormReadyMs,
      consoleErrors,
      consoleWarnings,
      requestFailed,
      requests,
      startedAt,
      finishedAt: new Date().toISOString(),
    };
  }

  try {
    paint = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    let fcpMs: number | null = null;
    for (const entry of performance.getEntriesByType('paint')) {
      if (entry.name === 'first-contentful-paint') fcpMs = Math.round(entry.startTime);
    }
    return new Promise<{ fcpMs: number | null; lcpMs: number | null; domContentLoadedMs: number | null; loadMs: number | null }>(
      (resolve) => {
        const base = {
          fcpMs,
          lcpMs: null as number | null,
          domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
          loadMs: nav ? Math.round(nav.loadEventEnd) : null,
        };
        try {
          const po = new PerformanceObserver((list) => {
            const last = list.getEntries().at(-1) as PerformanceEntry | undefined;
            if (last) base.lcpMs = Math.round(last.startTime);
            resolve(base);
          });
          po.observe({ type: 'largest-contentful-paint', buffered: true });
          setTimeout(() => {
            po.disconnect();
            resolve(base);
          }, 500);
        } catch {
          resolve(base);
        }
      },
    );
    });
  } catch {
    /* navigation aborted */
  }

  page.off('request', onRequest);

  return {
    path: routePath,
    run,
    baseURL: process.env.PERF_BASE_URL ?? 'https://directora.ir',
    navigationError,
    finalUrl: page.url(),
    paint,
    loginFormReadyMs,
    consoleErrors,
    consoleWarnings,
    requestFailed,
    requests,
    startedAt,
    finishedAt: new Date().toISOString(),
  };
}

test.describe('directora production perf', () => {
  test('profile / /login /signup', async ({ browser, baseURL }) => {
    mkdirSync(outRoot, { recursive: true });
    const all: RunResult[] = [];
    for (const routePath of ROUTES) {
      for (let run = 1; run <= RUNS; run += 1) {
        const context = await browser.newContext();
        const page = await context.newPage();
        try {
          all.push(await collectRun(page, routePath, run));
        } finally {
          await context.close().catch(() => undefined);
        }
      }
    }
    const summary = summarizeRuns(all);
    const payload = {
      collectedAt: new Date().toISOString(),
      baseURL: baseURL ?? process.env.PERF_BASE_URL ?? 'https://directora.ir',
      runsPerPath: RUNS,
      summary,
      results: all,
    };
    const label = process.env.PERF_LABEL ?? 'prod';
    const jsonPath = path.join(outRoot, `${label}-browser-${stamp}.json`);
    writeFileSync(jsonPath, JSON.stringify(payload, null, 2), 'utf8');
    writeFileSync(path.join(outRoot, `${label}-browser-latest.json`), JSON.stringify(payload, null, 2), 'utf8');
    expect(existsSync(jsonPath)).toBe(true);
    for (const routePath of ROUTES) {
      const rows = all.filter((r) => r.path === routePath);
      expect(rows.length).toBe(RUNS);
    }
  });
});