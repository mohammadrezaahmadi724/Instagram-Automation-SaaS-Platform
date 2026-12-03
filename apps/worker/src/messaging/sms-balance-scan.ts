import { getPrisma } from '@directora/db';
import { buildSmsAdapter, type SmsProviderRow } from '@directora/messaging';
import { decryptSecret } from '@directora/core';
import type { Redis } from 'ioredis';
import { notifyEmailWorker } from './notify-email.js';
import { notifySmsWorker } from './notify-sms.js';

function appUrl() {
  return (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
}

function encryption() {
  const key = process.env.ENCRYPTION_KEY;
  const keyId = process.env.ENCRYPTION_KEY_ID;
  if (!key || !keyId) return null;
  return { key, keyId };
}

export async function processSmsBalanceScan(redis: Redis) {
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const db = getPrisma(url);
  const thresholdRow = await db.systemSetting.findUnique({ where: { key: 'sms.low_balance_threshold' } });
  const threshold =
    thresholdRow?.valueJson && typeof thresholdRow.valueJson === 'object'
      ? Number((thresholdRow.valueJson as { value?: unknown }).value)
      : NaN;
  if (!Number.isFinite(threshold)) return;
  const rows = await db.smsProviderConfig.findMany({ where: { isActive: true }, orderBy: { priority: 'asc' } });
  const keys = encryption();
  for (const row of rows) {
    try {
      if (!keys) continue;
      const plain = decryptSecret(
        { keyId: row.credentialsKeyId, ciphertext: row.credentialsEnc },
        keys.key,
      );
      const credentials = JSON.parse(plain) as Record<string, string>;
      const mapped: SmsProviderRow = {
        id: row.id,
        adapter: row.adapter as SmsProviderRow['adapter'],
        label: row.label,
        isActive: row.isActive,
        priority: row.priority,
        useAsFallback: row.useAsFallback,
        serviceLine: row.serviceLine,
        otpTemplate: row.otpTemplate,
        settingsJson: (row.settingsJson ?? {}) as Record<string, unknown>,
      };
      const adapter = buildSmsAdapter(mapped, credentials, {
        isProduction: process.env.APP_ENV === 'production',
        verifiedAt: row.verifiedAt,
      });
      if (!adapter.balance) continue;
      const bal = await adapter.balance();
      await db.smsProviderConfig.update({
        where: { id: row.id },
        data: { lastBalance: bal.balance, lastBalanceAt: new Date() },
      });
      const numeric = Number(String(bal.balance).replace(/,/g, ''));
      if (Number.isFinite(numeric) && numeric < threshold) {
        const day = new Date().toISOString().slice(0, 10);
        const emailDedupe = `admin.sms_low_balance:email:${row.id}:${day}`;
        await notifyEmailWorker(redis, {
          eventKey: 'admin.sms_low_balance',
          superAdmins: true,
          vars: {
            providerLabel: row.label,
            balance: String(bal.balance),
            actionUrl: `${appUrl()}/admin/messaging/sms`,
          },
          dedupeKey: emailDedupe,
        });
        const dedupe = `admin.sms_low_balance:${row.id}:${day}`;
        const existing = await db.smsMessage.findUnique({ where: { dedupeKey: dedupe } });
        if (!existing) {
          await notifySmsWorker(redis, {
            eventKey: 'admin.sms_low_balance',
            superAdmins: true,
            vars: { provider: row.label, amount: bal.balance },
            dedupeKey: dedupe,
          });
        }
      }
    } catch {
      // skip provider
    }
  }
}