import { Queue, Worker, type RedisOptions } from 'bullmq';
import {
  machine,
  isRetryableFetchError,
  HTTPError,
  SsrfError,
  TimeoutError,
} from '@crypt.fyi/core';
import { assertWebhookUrlAllowed } from './ssrf.js';
import type { Logger } from './logging.js';
import { Redis } from 'ioredis';
import { z } from 'zod';

const webhookEventSchema = z.enum(['READ', 'BURN', 'FAILURE_KEY_PASSWORD', 'FAILURE_IP_ADDRESS']);

const messageSchema = z.object({
  url: z.string(),
  event: webhookEventSchema,
  id: z.string(),
  dt: z.string(),
  ts: z.number(),
  name: z.string().optional(),
});

export type Message = z.infer<typeof messageSchema>;

export const WEBHOOK_QUEUE_NAME = 'webhooks';

/**
 * Connection options for a BullMQ Queue/Worker derived from an ioredis client.
 * Passing options rather than the client keeps each Queue/Worker on its own
 * connections, so closing them never races with the caller quitting `redis`.
 * ioredis types `retryStrategy` as nullable but BullMQ v6 does not accept null.
 */
export const toBullMQConnection = (redis: Redis): RedisOptions => {
  const { retryStrategy, ...options } = redis.options;
  return { ...options, retryStrategy: retryStrategy ?? undefined };
};
const JOB_NAME = 'webhook';

export interface WebhookSender {
  send(message: Message): Promise<void>;
}

export const createNopWebhookSender = (): WebhookSender => {
  return {
    send: async () => {},
  };
};

interface BaseWebhookSenderOptions {
  logger: Logger;
  fetchFn?: typeof fetch;
  requestTimeoutMs: number;
  shouldRetry?: (error: unknown) => boolean;
  /**
   * Checked again before every delivery, because the hostname may resolve to a
   * different address than it did when the secret was created. Throws SsrfError.
   */
  validateUrl?: (url: string) => Promise<void>;
}

const postWebhook = (fetchFn: typeof fetch, message: Message, signal: AbortSignal) =>
  fetchFn(message.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
    signal,
    // A redirect could point at an address the URL checks never saw.
    redirect: 'manual',
  });

type BullMQWebhookSenderOptions = BaseWebhookSenderOptions & {
  redis: Redis;
  keyring: machine.Keyring;
  maxAttempts: number;
  backoffType: 'fixed' | 'exponential';
  backoffDelayMs: number;
  removeOnComplete: boolean;
  removeOnFail: boolean;
  concurrency: number;
  drainDelayMs: number;
  streamEventsMaxLength: number;
};

export const createBullMQWebhookSender = ({
  logger,
  redis,
  keyring,
  requestTimeoutMs,
  maxAttempts,
  backoffType,
  backoffDelayMs,
  removeOnComplete,
  removeOnFail,
  concurrency,
  drainDelayMs,
  streamEventsMaxLength,
  fetchFn = fetch,
  shouldRetry = isRetryableFetchError,
  validateUrl = assertWebhookUrlAllowed,
}: BullMQWebhookSenderOptions): { webhookSender: WebhookSender; cleanup: () => Promise<void> } => {
  const connection = toBullMQConnection(redis);
  const queue = new Queue<string>(WEBHOOK_QUEUE_NAME, {
    connection,
    streams: {
      events: {
        maxLen: streamEventsMaxLength,
      },
    },
    defaultJobOptions: {
      attempts: maxAttempts,
      removeOnComplete,
      removeOnFail,
      backoff: {
        type: backoffType,
        delay: backoffDelayMs,
      },
    },
  });
  const worker = new Worker<string>(
    WEBHOOK_QUEUE_NAME,
    async (job) => {
      if (job.name !== JOB_NAME) {
        logger.warn({ job: job.name }, 'skipping unexpected job');
        return;
      }

      const dataString = await machine.decryptWithKeyring(job.data, keyring);
      const message = messageSchema.parse(JSON.parse(dataString));

      try {
        await validateUrl(message.url);
      } catch (error) {
        if (error instanceof SsrfError) {
          logger.info(
            { jobId: job.id, event: message.event, id: message.id, error },
            'Webhook URL not allowed',
          );
          return;
        }
        throw error;
      }

      // One attempt per job run: BullMQ owns retries and backoff. The abort
      // reason is a TimeoutError so a slow receiver is retried.
      const ac = new AbortController();
      const timeoutId = setTimeout(() => ac.abort(new TimeoutError()), requestTimeoutMs);
      try {
        const response = await postWebhook(fetchFn, message, ac.signal);
        if (!response.ok) {
          throw new HTTPError(response.status, response.statusText);
        }

        logger.info({ jobId: job.id, event: message.event, id: message.id }, 'Webhook sent');
      } catch (error) {
        if (!shouldRetry(error)) {
          logger.info(
            {
              jobId: job.id,
              event: message.event,
              id: message.id,
              error,
            },
            'Failed to send webhook',
          );
          return;
        }

        logger.info(
          {
            jobId: job.id,
            event: message.event,
            id: message.id,
            error,
          },
          'Failed to send webhook',
        );
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    },
    { connection, concurrency, drainDelay: Math.round(drainDelayMs / 1000) },
  );

  worker.on('failed', async (job, error) => {
    if (job && job.attemptsMade >= maxAttempts) {
      // This listener is async, so a throw here would be an unhandled
      // rejection. Decrypting fails when the job's key was removed from the
      // keyring before the queue drained; log what's known without the payload.
      let message: Message | undefined;
      try {
        message = messageSchema.parse(
          JSON.parse(await machine.decryptWithKeyring(job.data, keyring)),
        );
      } catch {
        message = undefined;
      }
      logger.info(
        {
          jobId: job.id,
          id: message?.id,
          event: message?.event,
          error,
          attempts: job.attemptsMade,
          ...(message ? {} : { payloadUnreadable: true }),
        },
        'Webhook failed permanently after all retry attempts',
      );
    }
  });

  return {
    webhookSender: {
      send: async (message) => {
        await queue.add(
          JOB_NAME,
          await machine.encryptWithKeyring(JSON.stringify(message), keyring),
        );
      },
    },
    cleanup: async () => {
      await Promise.all([queue.close(), worker.close()]);
    },
  };
};

export const createHTTPWebhookSender = ({
  logger,
  fetchFn = fetch,
  requestTimeoutMs,
  validateUrl = assertWebhookUrlAllowed,
}: BaseWebhookSenderOptions): WebhookSender => {
  return {
    send: async (message) => {
      const ac = new AbortController();
      const timeoutId = setTimeout(() => ac.abort(), requestTimeoutMs);

      try {
        await validateUrl(message.url);
        const response = await postWebhook(fetchFn, message, ac.signal);
        if (!response.ok) {
          throw new Error(`Unexpected status code: ${response.status}`);
        }
      } catch (error) {
        logger.info(
          {
            event: message.event,
            id: message.id,
            error,
          },
          'Failed to send webhook',
        );
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
};
