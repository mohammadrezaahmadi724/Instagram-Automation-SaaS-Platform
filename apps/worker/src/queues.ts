import { Queue, Worker, type ConnectionOptions } from 'bullmq';
import { productQueueNames } from '@directora/core';
import { Redis } from 'ioredis';

export const systemQueueName = 'system';
export const instagramWebhookQueueName = 'instagram.webhook';
export const instagramRefreshQueueName = 'instagram.token-refresh';

export function createRedis(url: string) {
  return new Redis(url, { maxRetriesPerRequest: null });
}

export function createSystemQueue(connection: ConnectionOptions) {
  return new Queue(systemQueueName, { connection });
}

export function createSystemWorker(
  connection: ConnectionOptions,
  handlers: {
    onPing: (at: string) => void;
    onSessionPurge?: () => Promise<number>;
    onSmsSubscriptionScan?: () => Promise<void>;
    onSmsBalanceScan?: () => Promise<void>;
  },
) {
  return new Worker(
    systemQueueName,
    async (job) => {
      if (job.name === 'system.ping') {
        const at = typeof job.data?.at === 'string' ? job.data.at : new Date().toISOString();
        handlers.onPing(at);
        return { pong: true };
      }
      if (job.name === 'session.purge') {
        const purged = handlers.onSessionPurge ? await handlers.onSessionPurge() : 0;
        return { purged };
      }
      if (job.name === 'sms.subscription.scan' && handlers.onSmsSubscriptionScan) {
        await handlers.onSmsSubscriptionScan();
        return { ok: true };
      }
      if (job.name === 'sms.balance.scan' && handlers.onSmsBalanceScan) {
        await handlers.onSmsBalanceScan();
        return { ok: true };
      }
      return { ignored: true };
    },
    { connection },
  );
}

export function definedProductQueues() {
  return productQueueNames;
}
