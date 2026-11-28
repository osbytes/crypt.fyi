import { describe, it, expect } from 'vitest';
import Fastify, { type FastifyRequest } from 'fastify';
import { serializeRequest } from './logging.js';

describe('serializeRequest', () => {
  it('logs the route pattern and no client address', async () => {
    const app = Fastify();
    let serialized: ReturnType<typeof serializeRequest> | undefined;
    app.get('/vault/:vaultId', async (req: FastifyRequest) => {
      serialized = serializeRequest(req);
      return null;
    });

    await app.inject({
      method: 'GET',
      url: '/vault/some-vault-id?h=secret-hash',
      remoteAddress: '198.51.100.7',
    });
    await app.close();

    expect(serialized?.url).toBe('/vault/:vaultId');
    const logged = JSON.stringify(serialized);
    expect(logged).not.toContain('some-vault-id');
    expect(logged).not.toContain('secret-hash');
    expect(logged).not.toContain('198.51.100.7');
  });
});
