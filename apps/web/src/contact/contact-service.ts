import { getPrisma } from '@directora/db';
import { clientIp } from '../auth/http';
import { rateLimitExceeded } from '../http/redis-rate';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^09\d{9}$/;

function normalizeContactDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('98') && digits.length === 12) return `0${digits.slice(2)}`;
  return digits;
}

export async function submitContactMessage(request: Request) {
  const ip = clientIp(request);
  if (await rateLimitExceeded(`contact:submit:ip:${ip}`, ip === 'local' ? 40 : 6, 3600)) {
    return { ok: false as const, status: 429, error: 'تعداد ارسال بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید' };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false as const, status: 400, error: 'درخواست نامعتبر است' };
  }
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  if (!record) return { ok: false as const, status: 400, error: 'داده نامعتبر است' };

  const honeypot = typeof record.website === 'string' ? record.website.trim() : '';
  if (honeypot) return { ok: true as const, data: { id: 'ignored' } };

  const name = typeof record.name === 'string' ? record.name.trim().slice(0, 120) : '';
  const contactRaw = typeof record.contact === 'string' ? record.contact.trim() : '';
  const subject = typeof record.subject === 'string' ? record.subject.trim().slice(0, 200) : '';
  const message = typeof record.message === 'string' ? record.message.trim().slice(0, 4000) : '';

  if (name.length < 2) return { ok: false as const, status: 400, error: 'نام معتبر نیست' };
  if (!subject) return { ok: false as const, status: 400, error: 'موضوع لازم است' };
  if (message.length < 10) return { ok: false as const, status: 400, error: 'متن پیام کوتاه است' };

  const contactDigits = normalizeContactDigits(contactRaw);
  const contactValid =
    EMAIL_RE.test(contactRaw) || (contactDigits.length === 11 && MOBILE_RE.test(contactDigits));
  if (!contactValid) {
    return { ok: false as const, status: 400, error: 'ایمیل یا موبایل معتبر وارد کنید' };
  }

  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ارسال موقتاً ممکن نیست' };

  const row = await client.contactMessage.create({
    data: {
      name,
      contact: contactRaw,
      subject,
      body: message,
    },
  });

  try {
    const business = await client.systemSetting.findUnique({ where: { key: 'site.business' } });
    const email =
      business?.valueJson &&
      typeof business.valueJson === 'object' &&
      typeof (business.valueJson as Record<string, unknown>).email === 'string'
        ? ((business.valueJson as Record<string, unknown>).email as string)
        : 'info@directora.ir';
    const { resolvePublicAppUrl } = await import('../config/app-url');
    const { emitNotification } = await import('../notifications/emit-notification');
    const appUrl = resolvePublicAppUrl();
    await emitNotification({
      eventKey: 'contact.form_submitted',
      toEmail: email,
      dedupeKey: `contact.message:${row.id}`,
      vars: {
        subject,
        name,
        contact: contactRaw,
        preview: message.slice(0, 200),
        actionUrl: `${appUrl}/admin/crm/contact-messages`,
      },
    });
  } catch {
    /* optional email */
  }

  try {
    const { notifySms } = await import('../messaging/sms-notify');
    const { tehranDateParts } = await import('../messaging/sms-vars');
    const parts = tehranDateParts(new Date());
    await notifySms({
      eventKey: 'contact.form_submitted',
      superAdmins: true,
      vars: { date: parts.date, time: parts.time },
      dedupeKey: `contact.form_submitted:sms:${row.id}`,
    });
  } catch {
    /* optional sms */
  }

  return { ok: true as const, data: { id: row.id } };
}

export async function listContactMessages(page: number) {
  const client = db();
  if (!client) return null;
  const take = 25;
  const [rows, total] = await Promise.all([
    client.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * take,
      take,
    }),
    client.contactMessage.count(),
  ]);
  return {
    page,
    total,
    messages: rows.map((row) => ({
      id: row.id,
      name: row.name,
      contact: row.contact,
      subject: row.subject,
      body: row.body,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      repliedAt: row.repliedAt?.toISOString() ?? null,
    })),
  };
}

export async function setContactMessageStatus(id: string, status: 'NEW' | 'ANSWERED') {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'ذخیره ممکن نشد' };
  const updated = await client.contactMessage.update({
    where: { id },
    data: {
      status,
      repliedAt: status === 'ANSWERED' ? new Date() : null,
    },
  });
  return { ok: true as const, data: { id: updated.id, status: updated.status } };
}