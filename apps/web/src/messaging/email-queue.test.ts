import { describe, expect, it, vi } from 'vitest';
import { addEmailOutboundJob, bullmqEntityJobId, emailOutboundJobAttempts, emailOutboundJobBackoff } from '@directora/core';

describe('addEmailOutboundJob', () => {
  it('enqueues with jobId equal to message id (no colon)', async () => {
    const messageId = 'msg-uuid-no-colons';
    const add = vi.fn().mockResolvedValue(undefined);
    const getJob = vi.fn().mockResolvedValue(undefined);
    const enqueued = await addEmailOutboundJob({ add, getJob }, messageId);
    expect(enqueued).toBe(true);
    expect(add).toHaveBeenCalledOnce();
    const opts = add.mock.calls[0]?.[2];
    expect(opts?.jobId).toBe(messageId);
    expect(opts?.jobId).not.toContain(':');
    expect(opts?.attempts).toBe(emailOutboundJobAttempts);
    expect(opts?.backoff).toEqual(emailOutboundJobBackoff);
    expect(opts?.jobId).toBe(bullmqEntityJobId(messageId));
  });

  it('skips add when an identical job is already waiting', async () => {
    const add = vi.fn();
    const getJob = vi.fn().mockResolvedValue({
      getState: async () => 'waiting',
      remove: vi.fn(),
    });
    const enqueued = await addEmailOutboundJob({ add, getJob }, 'queued-id');
    expect(enqueued).toBe(false);
    expect(add).not.toHaveBeenCalled();
  });

  it('removes completed shell and re-adds for stuck QUEUED rows', async () => {
    const add = vi.fn().mockResolvedValue(undefined);
    const remove = vi.fn().mockResolvedValue(undefined);
    const getJob = vi.fn().mockResolvedValue({
      getState: async () => 'completed',
      remove,
    });
    const enqueued = await addEmailOutboundJob({ add, getJob }, 'stuck-id');
    expect(enqueued).toBe(true);
    expect(remove).toHaveBeenCalled();
    expect(add).toHaveBeenCalledOnce();
  });
});