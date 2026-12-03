import { formatJalali, toPersianDigits } from '@directora/core';
import { maskPhoneE164 } from '@directora/messaging';
import { getPrisma } from '@directora/db';
import { normalizeIranMobile, maskIranMobile } from './phone';
import { deliverOtpToPhone, type AuthResult } from './service';
import { otpBlockReason, otpHashesMatch } from './otp';
import { ensurePhoneOtpEnabled } from './auth-methods';
import { writeAudit } from '../admin/audit';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function pepper(): string | null {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 16) return null;
  return value;
}

function fail(status: number, error: string): AuthResult<never> {
  return { ok: false, status, error };
}

export async function requestAccountPhoneOtp(
  userId: string,
  rawPhone: string,
  ip: string,
): Promise<AuthResult<{ sent: true }>> {
  const disabled = await ensurePhoneOtpEnabled();
  if (disabled) return fail(403, disabled);
  const phone = normalizeIranMobile(rawPhone);
  if (!phone) return fail(400, 'شماره موبایل ایران معتبر نیست');
  const client = db();
  if (!client) return fail(500, 'ذخیره ممکن نشد');
  const user = await client.user.findUnique({ where: { id: userId }, select: { phoneE164: true } });
  if (!user) return fail(404, 'کاربر پیدا نشد');
  if (user.phoneE164 === phone) {
    return fail(400, 'این شماره همین حالا روی حساب شماست');
  }
  return deliverOtpToPhone(phone, ip);
}

export async function verifyAccountPhoneOtp(
  userId: string,
  rawPhone: string,
  code: string,
): Promise<AuthResult<{ phoneE164: string; masked: string }>> {
  const disabled = await ensurePhoneOtpEnabled();
  if (disabled) return fail(403, disabled);
  const phone = normalizeIranMobile(rawPhone);
  if (!phone || !/^\d{6}$/.test(code)) return fail(400, 'شماره یا کد معتبر نیست');
  const secret = pepper();
  const client = db();
  if (!secret || !client) return fail(500, 'ذخیره ممکن نشد');
  const row = await client.otpCode.findFirst({
    where: { phoneE164: phone, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!row) return fail(400, 'کد منقضی شده است');
  const blocked = otpBlockReason(row, new Date());
  if (blocked) return fail(400, blocked);
  await client.otpCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
  if (!otpHashesMatch(row.codeHash, phone, code, secret)) return fail(400, 'کد درست نیست');
  const consumed = await client.otpCode.updateMany({
    where: { id: row.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (consumed.count !== 1) return fail(400, 'این کد قبلاً استفاده شده است');

  const current = await client.user.findUnique({
    where: { id: userId },
    select: { phoneE164: true, email: true },
  });
  if (!current) return fail(404, 'کاربر پیدا نشد');
  if (current.phoneE164 === phone) {
    return { ok: true, data: { phoneE164: phone, masked: maskIranMobile(phone) } };
  }

  const other = await client.user.findUnique({
    where: { phoneE164: phone },
    select: { id: true },
  });
  if (other && other.id !== userId) {
    return fail(409, 'این شماره روی حساب دیگری ثبت شده است.');
  }

  const previousPhone = current.phoneE164;
  await client.user.update({
    where: { id: userId },
    data: { phoneE164: phone },
  });
  await writeAudit({
    actorUserId: userId,
    action: 'user.phone.verified',
    targetType: 'user',
    targetId: userId,
    meta: { phone: maskPhoneE164(phone) },
  });

  if (previousPhone) {
    const now = new Date();
    const date = toPersianDigits(formatJalali(now));
    const last4 = previousPhone.slice(-4);
    try {
      const { notifySms } = await import('../messaging/sms-notify');
      await notifySms({
        eventKey: 'security.phone_changed',
        phoneE164: previousPhone,
        vars: { date, last4 },
      });
      if (current.email) {
        const { notifyEmail } = await import('../notifications/notify-email');
        await notifyEmail({
          eventKey: 'security.phone_changed',
          toEmail: current.email,
          vars: { dateFa: date, last4 },
          dedupeKey: `security.phone_changed:email:${userId}:${date}`,
        });
      }
    } catch {
      // notification is best-effort
    }
  }

  return { ok: true, data: { phoneE164: phone, masked: maskIranMobile(phone) } };
}

export async function loadUserPhoneSummary(userId: string) {
  const client = db();
  if (!client) return null;
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { phoneE164: true },
  });
  if (!user) return null;
  return {
    verified: Boolean(user.phoneE164),
    masked: user.phoneE164 ? maskIranMobile(user.phoneE164) : null,
  };
}