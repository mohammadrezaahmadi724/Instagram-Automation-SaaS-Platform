import { describe, expect, it, vi } from 'vitest';
import { bullmqEntityJobId, emailOutboundJobAttempts, emailOutboundJobBackoff } from '@directora/core';
import { addEmailOutboundJob } from './email-queue.js';

describe('addEmailOutboundJob', () => {
  it('enqueues with jobId equal to message id (no colon)', async () => {
    const messageId = 'msg-uuid-no-colons';
    const add = vi.fn().mockResolvedValue(undefined);
    const getJob = vi.fn().mockResolvedValue(undefined);
    await addEmailOutboundJob({ add, getJob }, messageId);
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
    await addEmailOutboundJob({ add, getJob }, 'queued-id');
    expect(add).not.toHaveBeenCalled();
  });

  it('removes completed shell and re-adds for stuck QUEUED rows', async () => {
    const add = vi.fn().mockResolvedValue(undefined);
    const remove = vi.fn().mockResolvedValue(undefined);
    const getJob = vi.fn().mockResolvedValue({
      getState: async () => 'completed',
      remove,
    });
    await addEmailOutboundJob({ add, getJob }, 'stuck-id');
    expect(remove).toHaveBeenCalled();
    expect(add).toHaveBeenCalledOnce();
  });
});