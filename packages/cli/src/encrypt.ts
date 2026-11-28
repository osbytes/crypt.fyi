import type { Client } from '@crypt.fyi/core';

type CreateInput = Parameters<Client['create']>[0];

export type EncryptOptions = {
  password?: string;
  ttl: number;
  burn: boolean;
  /** True when `--burn` or `--no-burn` was given explicitly rather than defaulted. */
  burnExplicit: boolean;
  ip?: string;
  reads?: string;
  wh?: CreateInput['wh'];
};

/**
 * Maps parsed `cfyi encrypt` options to a `Client.create` input.
 *
 * Burn-after-reading is the default, but the server rejects it together with a
 * read count, so `--reads` turns burning off unless `--burn` was asked for.
 */
export function buildCreateInput(content: string, options: EncryptOptions): CreateInput {
  let rc: number | undefined;
  if (options.reads !== undefined) {
    rc = Number(options.reads);
    if (!Number.isInteger(rc)) {
      throw new Error('--reads must be a whole number');
    }
    if (options.burn && options.burnExplicit) {
      throw new Error('--reads cannot be combined with --burn');
    }
  }

  return {
    c: content,
    p: options.password,
    b: rc === undefined ? options.burn : false,
    ttl: options.ttl,
    ips: options.ip,
    rc,
    ...(options.wh ? { wh: options.wh } : {}),
  };
}

export function formatSecretUrl(
  webUrl: string,
  id: string,
  key: string,
  hasPassword: boolean,
): string {
  return `${webUrl}/${id}${hasPassword ? '?p=true' : ''}#${key}`;
}
