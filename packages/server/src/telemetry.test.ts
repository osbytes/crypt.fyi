import { describe, it, expect, afterAll } from 'vitest';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { InMemorySpanExporter, SimpleSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { autoInstrumentationConfig } from './telemetry.js';

describe('telemetry', () => {
  const exporter = new InMemorySpanExporter();
  const sdk = new NodeSDK({
    spanProcessors: [new SimpleSpanProcessor(exporter)],
    instrumentations: [getNodeAutoInstrumentations(autoInstrumentationConfig)],
  });
  sdk.start();
  // Required after the SDK starts so the instrumentation can patch it.
  const http = createRequire(import.meta.url)('node:http') as typeof import('node:http');

  afterAll(async () => {
    await sdk.shutdown();
  });

  it('does not record the verification hash in server spans', async () => {
    const server = http.createServer((_, res) => res.end());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;

    await fetch(`http://127.0.0.1:${port}/vault/some-id?h=secret-hash`);
    await new Promise((resolve) => server.close(resolve));

    const serverSpan = exporter.getFinishedSpans().find((span) => span.kind === 1);
    expect(serverSpan).toBeDefined();
    const attributes = JSON.stringify(serverSpan!.attributes);
    expect(attributes).toContain('/vault/some-id');
    expect(attributes).not.toContain('secret-hash');
  });
});
