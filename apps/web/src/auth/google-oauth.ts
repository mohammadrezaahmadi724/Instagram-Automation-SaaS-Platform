import { createHash, randomBytes } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { writeAudit } from '../admin/audit';
import { normalizeEmail } from './email-normalize';
import { readAuthMethods } from './auth-methods';
import { getRedis } from './redis';
import { bootstrapUserWorkspace, createSessionRow } from './session-create';
import type { AuthResult } from './service';

const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const GOOGLE_TOKEN_INFO = 'https://oauth2.googleapis.com/tokeninfo';

export function googleOAuthEnvReady() {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return Boolean(id && secret);
}

function googleRedirectUri() {
  const base = (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
  return `${base}/api/auth/google/callback`;
}

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function ttlDays() {
  const parsed = Number(process.env.SESSION_TTL_DAYS ?? '30');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
}

function fail(status: number, error: string): AuthResult<never> {
  return { ok: false, status, error };
}

function base64url(buffer: Buffer) {
  return buffer.toString('base64url');
}

function pkceChallenge(verifier: string) {
  return base64url(createHash('sha256').update(verifier).digest());
}

type PendingState = {
  codeVerifier: string;
  nonce: string;
  mode: 'login' | 'link';
  callback: string;
  userId?: string;
};

async function saveState(state: string, payload: PendingState) {
  const redis = await getRedis();
  if (!redis) throw new Error('redis unavailable');
  await redis.set(`oauth:google:${state}`, JSON.stringify(payload), 'EX', 600);
}

async function readState(state: string): Promise<PendingState | null> {
  const redis = await getRedis();
  if (!redis) return null;
  const raw = await redis.get(`oauth:google:${state}`);
  if (!raw) return null;
  await redis.del(`oauth:google:${state}`);
  try {
    return JSON.parse(raw) as PendingState;
  } catch {
    return null;
  }
}

export async function googleOAuthEnabled() {
  if (!googleOAuthEnvReady()) return false;
  const methods = await readAuthMethods();
  return methods.googleOAuth.enabled;
}

function safeCallback(value: string) {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/app';
  return value;
}

export async function startGoogleOAuth(input: {
  mode: 'login' | 'link';
  callback?: string;
  userId?: string;
}): Promise<AuthResult<{ url: string }>> {
  const enabled = await googleOAuthEnabled();
  if (!enabled) return fail(403, 'ورود با گوگل غیرفعال است');
  if (input.mode === 'link' && !input.userId) return fail(401, 'برای اتصال باید وارد شده باشید');
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return fail(503, 'ورود با گوگل تنظیم نشده است');
  const state = randomBytes(24).toString('base64url');
  const codeVerifier = base64url(randomBytes(32));
  const nonce = base64url(randomBytes(16));
  const challenge = pkceChallenge(codeVerifier);
  try {
    await saveState(state, {
      codeVerifier,
      nonce,
      mode: input.mode,
      callback: safeCallback(input.callback ?? '/app'),
      ...(input.userId ? { userId: input.userId } : {}),
    });
  } catch {
    return fail(503, 'ورود موقتاً در دسترس نیست');
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    ...(input.mode === 'login' ? { prompt: 'select_account' } : { prompt: 'consent' }),
  });
  return { ok: true, data: { url: `${GOOGLE_AUTH}?${params.toString()}` } };
}

type TokenInfo = {
  aud?: string;
  email?: string;
  email_verified?: string | boolean;
  sub?: string;
  nonce?: string;
  iss?: string;
  exp?: string;
};

async function exchangeCode(code: string, codeVerifier: string): Promise<{ idToken: string } | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: googleRedirectUri(),
    grant_type: 'authorization_code',
    code_verifier: codeVerifier,
  });
  const response = await fetch(GOOGLE_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!response.ok) return null;
  const json = (await response.json()) as { id_token?: string };
  if (!json.id_token) return null;
  return { idToken: json.id_token };
}

function jwtPayload(idToken: string): Record<string, unknown> | null {
  const parts = idToken.split('.');
  if (parts.length < 2) return null;
  try {
    return JSON.parse(Buffer.from(parts[1]!, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function verifyIdToken(idToken: string, expectedNonce: string): Promise<TokenInfo | null> {
  const url = new URL(GOOGLE_TOKEN_INFO);
  url.searchParams.set('id_token', idToken);
  const response = await fetch(url);
  if (!response.ok) return null;
  const info = (await response.json()) as TokenInfo;
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId || info.aud !== clientId) return null;
  const jwtNonce = jwtPayload(idToken)?.nonce;
  const nonce = info.nonce ?? (typeof jwtNonce === 'string' ? jwtNonce : undefined);
  if (nonce !== expectedNonce) return null;
  const verified =
    info.email_verified === true ||
    info.email_verified === 'true' ||
    info.email_verified === '1';
  if (!verified || !info.email || !info.sub) return null;
  return info;
}

export async function completeGoogleOAuth(
  code: string,
  state: string,
  meta: { ip?: string; userAgent?: string },
): Promise<AuthResult<{ token: string; maxAge: number; redirect: string }>> {
  const pending = await readState(state);
  if (!pending) return fail(400, 'نشست ورود منقضی شده است');
  const exchanged = await exchangeCode(code, pending.codeVerifier);
  if (!exchanged) return fail(400, 'تبادل توکن گوگل ناموفق بود');
  const profile = await verifyIdToken(exchanged.idToken, pending.nonce);
  if (!profile?.email || !profile.sub) return fail(400, 'پروفایل گوگل معتبر نیست');
  const email = normalizeEmail(profile.email);
  if (!email) return fail(400, 'ایمیل گوگل معتبر نیست');

  const client = db();
  if (!client) return fail(503, 'ورود موقتاً در دسترس نیست');

  if (pending.mode === 'link') {
    if (!pending.userId) return fail(401, 'اتصال نیازمند ورود است');
    const sessionUser = await client.user.findUnique({ where: { id: pending.userId } });
    if (!sessionUser) return fail(401, 'کاربر یافت نشد');
    const sessionEmail = sessionUser.email ? normalizeEmail(sessionUser.email) : null;
    if (!sessionEmail || sessionEmail !== email) {
      return fail(403, 'ایمیل گوگل با حساب فعلی یکسان نیست');
    }
    const existing = await client.userOAuthAccount.findUnique({
      where: { provider_providerUserId: { provider: 'google', providerUserId: profile.sub } },
    });
    if (existing && existing.userId !== pending.userId) {
      return fail(409, 'این حساب گوگل به کاربر دیگری متصل است');
    }
    await client.userOAuthAccount.upsert({
      where: { userId_provider: { userId: pending.userId, provider: 'google' } },
      create: { userId: pending.userId, provider: 'google', providerUserId: profile.sub, email },
      update: { providerUserId: profile.sub, email },
    });
    await writeAudit({
      actorUserId: pending.userId,
      action: 'oauth.google.link',
      targetType: 'user',
      targetId: pending.userId,
    });
    return { ok: true, data: { token: '', maxAge: 0, redirect: pending.callback } };
  }

  const oauthRow = await client.userOAuthAccount.findUnique({
    where: { provider_providerUserId: { provider: 'google', providerUserId: profile.sub } },
    include: { user: true },
  });
  if (oauthRow) {
    if (!oauthRow.user.isActive) return fail(403, 'حساب شما تعلیق شده است');
    return createLoginSession(oauthRow.user.id, pending.callback, meta);
  }

  const byEmail = await client.user.findUnique({ where: { email } });
  if (byEmail) {
    return fail(409, 'این ایمیل قبلاً ثبت شده است. ابتدا وارد همان حساب شوید و سپس گوگل را متصل کنید');
  }

  const googleSub = profile.sub;
  const googleEmail = profile.email;
  const token = randomBytes(32).toString('base64url');
  const maxAge = ttlDays() * 24 * 60 * 60;
  try {
    await client.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          emailVerifiedAt: new Date(),
          displayName: googleEmail.split('@')[0]?.slice(0, 80) ?? null,
          lastLoginAt: new Date(),
        },
      });
      await tx.userOAuthAccount.create({
        data: { userId: user.id, provider: 'google', providerUserId: googleSub, email },
      });
      const workspaceId = await bootstrapUserWorkspace(tx, user.id);
      await createSessionRow(tx, {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + maxAge * 1000),
        workspaceId,
        authMethod: 'GOOGLE_OAUTH',
        ipHash: meta.ip ? hashToken(meta.ip) : null,
        userAgent: meta.userAgent ?? null,
      });
    });
  } catch {
    return fail(500, 'ثبت‌نام ممکن نشد');
  }
  await writeAudit({
    action: 'oauth.google.signup',
    targetType: 'user',
    meta: { emailDomain: email.split('@')[1] },
  });
  return { ok: true, data: { token, maxAge, redirect: pending.callback } };
}

async function createLoginSession(
  userId: string,
  callback: string,
  meta: { ip?: string; userAgent?: string },
): Promise<AuthResult<{ token: string; maxAge: number; redirect: string }>> {
  const client = db();
  if (!client) return fail(503, 'ورود موقتاً در دسترس نیست');
  const token = randomBytes(32).toString('base64url');
  const maxAge = ttlDays() * 24 * 60 * 60;
  try {
    await client.$transaction(async (tx) => {
      const workspaceId = await bootstrapUserWorkspace(tx, userId);
      await tx.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
      await createSessionRow(tx, {
        userId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + maxAge * 1000),
        workspaceId,
        authMethod: 'GOOGLE_OAUTH',
        ipHash: meta.ip ? hashToken(meta.ip) : null,
        userAgent: meta.userAgent ?? null,
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'suspended') {
      return fail(403, 'حساب شما تعلیق شده است');
    }
    return fail(500, 'ورود ممکن نشد');
  }
  await writeAudit({
    actorUserId: userId,
    action: 'oauth.google.login',
    targetType: 'user',
    targetId: userId,
  });
  return { ok: true, data: { token, maxAge, redirect: callback } };
}