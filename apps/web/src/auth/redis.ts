import Redis from 'ioredis';

let client: Redis | null = null;
let clientUrl: string | null = null;

function waitReady(redis: Redis, ms: number) {
  if (redis.status === 'ready') return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('redis connect timeout'));
    }, ms);
    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      clearTimeout(timer);
      redis.off('ready', onReady);
      redis.off('error', onError);
    };
    redis.once('ready', onReady);
    redis.once('error', onError);
    if (redis.status === 'ready') onReady();
  });
}

export async function getRedis() {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (client && clientUrl === url && client.status === 'ready') return client;
  if (client) {
    client.disconnect();
    client = null;
    clientUrl = null;
  }
  client = new Redis(url, {
    maxRetriesPerRequest: 3,
    connectTimeout: 10_000,
    enableReadyCheck: true,
  });
  clientUrl = url;
  client.on('error', () => undefined);
  try {
    await waitReady(client, 10_000);
    await client.ping();
    return client;
  } catch {
    client.disconnect();
    client = null;
    clientUrl = null;
    return null;
  }
}