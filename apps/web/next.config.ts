import path from 'node:path';
import type { NextConfig } from 'next';

try {
  process.loadEnvFile(path.resolve(process.cwd(), '../../.env'));
} catch {
  // A missing root .env is valid. Next still reads apps/web env files itself.
}

const isProd = process.env.NODE_ENV === 'production';
const isDev = !isProd;
/** CSP با nonce در middleware تنظیم می‌شود. */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(isProd
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  ...(isDev ? { allowedDevOrigins: ['127.0.0.1'] } : {}),
  transpilePackages: ['@directora/ui', '@directora/core', '@directora/db', '@directora/instagram'],
  serverExternalPackages: ['@node-rs/argon2'],
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/app/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
      },
      {
        source: '/admin/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
      },
    ];
  },
};

export default nextConfig;
