import { expect, test } from 'vitest';
import sitemap from '../app/sitemap';
import robots from '../app/robots';

test('robots disallows private routes when indexing allowed', () => {
  const prevEnv = process.env.APP_ENV;
  const prevNode = process.env.NODE_ENV;
  process.env.APP_ENV = 'production';
  process.env.NODE_ENV = 'production';
  const data = robots();
  expect(data.rules).toBeTruthy();
  const rule = Array.isArray(data.rules) ? data.rules[0] : data.rules;
  expect(rule?.disallow).toEqual(
    expect.arrayContaining(['/admin', '/app', '/api', '/design', '/login']),
  );
  process.env.APP_ENV = prevEnv;
  process.env.NODE_ENV = prevNode;
});

test('sitemap includes blog index', async () => {
  const prevNode = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const entries = await sitemap();
  const urls = entries.map((entry) => entry.url);
  expect(urls.some((url) => url.endsWith('/blog'))).toBe(true);
  process.env.NODE_ENV = prevNode;
});