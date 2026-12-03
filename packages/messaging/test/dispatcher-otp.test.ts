import { describe, expect, it, vi } from 'vitest';
import {
  dispatchOtp,
  mergeOtpTemplates,
  SmsTemplateMissingError,
  type DispatchTarget,
} from '../src/dispatcher';

function smsirTarget(otpTemplate: string | null): DispatchTarget {
  const sendPattern = vi.fn().mockResolvedValue({ providerMessageId: '99' });
  const sendText = vi.fn();
  return {
    providerId: 'prov-smsir',
    adapter: {
      id: 'smsir',
      label: 'SMS.ir',
      verified: true,
      capabilities: { pattern: true, balance: false, deliveryReport: false, inbound: false },
      sendText,
      sendPattern,
    },
    serviceLine: '+98300000000017',
    otpTemplate,
    isPrimary: true,
  };
}

describe('dispatchOtp', () => {
  it('uses gateway otpTemplate when event templates are empty', async () => {
    const target = smsirTarget('193453');
    const sendPattern = target.adapter.sendPattern as ReturnType<typeof vi.fn>;
    const sendText = target.adapter.sendText as ReturnType<typeof vi.fn>;
    await dispatchOtp([target], '+989121234567', '654321', {
      templates: [],
      isProduction: true,
      allowConsoleText: true,
    });
    expect(sendPattern).toHaveBeenCalledOnce();
    expect(sendText).not.toHaveBeenCalled();
  });

  it('throws when no template and no otpTemplate', async () => {
    const target = smsirTarget(null);
    await expect(
      dispatchOtp([target], '+989121234567', '111111', { templates: [], isProduction: false }),
    ).rejects.toBeInstanceOf(SmsTemplateMissingError);
  });

  it('prefers sms_templates row over provider otpTemplate', () => {
    const target = smsirTarget('legacy-id');
    const merged = mergeOtpTemplates([target], [
      { providerId: 'prov-smsir', providerTemplateId: 'from-db', paramMap: { code: { param: 'Code', type: 'string' } } },
    ]);
    expect(merged).toEqual([
      { providerId: 'prov-smsir', providerTemplateId: 'from-db', paramMap: { code: { param: 'Code', type: 'string' } } },
    ]);
  });
});