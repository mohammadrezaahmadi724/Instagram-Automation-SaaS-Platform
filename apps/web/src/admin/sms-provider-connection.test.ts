import { beforeEach, describe, expect, it } from 'vitest';
import {
  issueDraftTestReceipt,
  smsConnectionFingerprint,
  verifyDraftTestReceipt,
} from './sms-provider-connection';
import { SAVE_WITHOUT_TEST_ERROR } from './sms-provider-connection';

describe('sms provider draft receipt', () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = 'a'.repeat(64);
    process.env.ENCRYPTION_KEY_ID = 'unit-test';
  });

  it('rejects save hint constant', () => {
    expect(SAVE_WITHOUT_TEST_ERROR).toContain('تست اتصال');
  });

  it('issues and verifies fingerprint-bound receipt', () => {
    const snapshot = {
      adapter: 'ippanel',
      apiKey: 'secret',
      serviceLine: '+983000505',
      otpTemplate: 'pat-1',
      otpParamName: 'code',
      adsLine: '',
    };
    const fingerprint = smsConnectionFingerprint(snapshot);
    const receipt = issueDraftTestReceipt('admin-1', fingerprint);
    expect(receipt).toBeTruthy();
    expect(verifyDraftTestReceipt('admin-1', receipt!, fingerprint)).toBe(true);
    expect(verifyDraftTestReceipt('admin-2', receipt!, fingerprint)).toBe(false);
    const other = smsConnectionFingerprint({ ...snapshot, otpTemplate: 'pat-2' });
    expect(verifyDraftTestReceipt('admin-1', receipt!, other)).toBe(false);
  });
});