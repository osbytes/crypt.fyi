import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { Redis } from 'ioredis';
import { machine, SsrfError } from '@crypt.fyi/core';
import { createBullMQWebhookSender, type Message } from './webhook.js';
import type { Logger } from './logging.js';

// Own database so queued jobs never mix with other suites.
const TEST_DB = 10;

const message: Message = {
  url: 'https://hooks.example.com/crypt',
  event: 'READ',
  id: 'vault-id',
  dt: 'delete-token',
  ts: 0,
};

const createLogger = () => {
  const messages: string[] = [];
  const record = (...args: unknown[]) => {
    const msg = args.find((arg) => typeof arg === 'string');
    if (typeof msg === 'string') messages.push(msg);
  };
  const logger = {
    level: 'info',
    trace: record,
    debug: record,
    info: record,
    warn: record,
    error: record,
    fatal: record,
    silent: record,
    child: () => logger,
  } as Logger;
  return { logger, messages };
};

const waitFor = async (condition: () => boolean, timeoutMs = 5_000) => {
  const start = Date.now();
  while (!condition()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('timed out waiting for condition');
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe('BullMQ webhook sender', () => {
  let redis: Redis;
  let cleanup: (() => Promise<void>) | undefined;

  beforeEach(async () => {
    redis = new Redis({ db: TEST_DB, maxRetriesPerRequest: null });
    await redis.flushdb();
  });

  afterEach(async () => {
    await cleanup?.();
    cleanup = undefined;
    await redis.flushdb();
    await redis.quit();
  });

  const start = (options: {
    fetchFn?: typeof fetch;
    validateUrl?: (url: string) => Promise<void>;
    requestTimeoutMs?: number;
  }) => {
    const { logger, messages } = createLogger();
    const sender = createBullMQWebhookSender({
      logger,
      redis,
      keyring: machine.createKeyring('foobar'),
      requestTimeoutMs: options.requestTimeoutMs ?? 1_000,
      maxAttempts: 3,
      backoffType: 'fixed',
      backoffDelayMs: 10,
      removeOnComplete: true,
      removeOnFail: true,
      concurrency: 1,
      drainDelayMs: 1_000,
      streamEventsMaxLength: 100,
      fetchFn: options.fetchFn,
      validateUrl: options.validateUrl ?? (async () => {}),
    });
    cleanup = sender.cleanup;
    return { send: sender.webhookSender.send, messages };
  };

  it('retries a failed delivery with the queue backoff', async () => {
    const statuses = [503, 200];
    let calls = 0;
    const fetchFn = (async () =>
      new Response(null, { status: statuses[calls++] ?? 200 })) as unknown as typeof fetch;
    const { send, messages } = start({ fetchFn });

    await send(message);
    await waitFor(() => messages.includes('Webhook sent'));
    expect(calls).toBe(2);
  });

  it('retries a delivery that timed out', async () => {
    let calls = 0;
    const fetchFn = ((_url: string, init: RequestInit) => {
      calls++;
      if (calls === 1) {
        return new Promise((_, reject) =>
          init.signal!.addEventListener('abort', () => reject(init.signal!.reason)),
        );
      }
      return Promise.resolve(new Response(null, { status: 200 }));
    }) as unknown as typeof fetch;
    const { send, messages } = start({ fetchFn, requestTimeoutMs: 50 });

    await send(message);
    await waitFor(() => messages.includes('Webhook sent'));
    expect(calls).toBe(2);
  });

  it('checks the URL again before delivering', async () => {
    let calls = 0;
    const fetchFn = (async () => {
      calls++;
      return new Response(null, { status: 200 });
    }) as unknown as typeof fetch;
    const { send, messages } = start({
      fetchFn,
      validateUrl: async () => {
        throw new SsrfError('Webhook URL resolves to a private or reserved address');
      },
    });

    await send(message);
    await waitFor(() => messages.includes('Webhook URL not allowed'));
    expect(calls).toBe(0);
  });

  it('does not follow redirects', async () => {
    let redirectTargetHits = 0;
    const target = http.createServer((_, res) => {
      redirectTargetHits++;
      res.end();
    });
    let receiverHits = 0;
    const receiver = http.createServer((_, res) => {
      receiverHits++;
      const { port } = target.address() as AddressInfo;
      res.writeHead(307, { Location: `http://127.0.0.1:${port}/internal` });
      res.end();
    });
    await Promise.all([
      new Promise<void>((resolve) => target.listen(0, '127.0.0.1', resolve)),
      new Promise<void>((resolve) => receiver.listen(0, '127.0.0.1', resolve)),
    ]);

    try {
      const { port } = receiver.address() as AddressInfo;
      const { send, messages } = start({});
      await send({ ...message, url: `http://127.0.0.1:${port}/hook` });
      await waitFor(() => messages.includes('Failed to send webhook'));
      expect(receiverHits).toBe(1);
      expect(redirectTargetHits).toBe(0);
    } finally {
      await Promise.all([
        new Promise((resolve) => target.close(resolve)),
        new Promise((resolve) => receiver.close(resolve)),
      ]);
    }
  });
});
