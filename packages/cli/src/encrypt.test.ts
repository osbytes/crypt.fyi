import { describe, it, expect } from '@jest/globals';
import { buildCreateInput, formatSecretUrl, type EncryptOptions } from './encrypt.js';

const baseOptions: EncryptOptions = {
  ttl: 60_000,
  burn: true,
  burnExplicit: false,
};

describe('buildCreateInput', () => {
  it('passes the password to the client', () => {
    const input = buildCreateInput('secret', { ...baseOptions, password: 'pw' });
    expect(input.p).toBe('pw');
  });

  it('burns after reading by default', () => {
    const input = buildCreateInput('secret', baseOptions);
    expect(input.b).toBe(true);
    expect(input.rc).toBeUndefined();
  });

  it('does not burn with --no-burn', () => {
    const input = buildCreateInput('secret', { ...baseOptions, burn: false, burnExplicit: true });
    expect(input.b).toBe(false);
  });

  it('turns off the default burn when --reads is set', () => {
    const input = buildCreateInput('secret', { ...baseOptions, reads: '3' });
    expect(input.b).toBe(false);
    expect(input.rc).toBe(3);
  });

  it('rejects --reads together with an explicit --burn', () => {
    expect(() =>
      buildCreateInput('secret', { ...baseOptions, burnExplicit: true, reads: '3' }),
    ).toThrow('--reads cannot be combined with --burn');
  });

  it('rejects a non-numeric --reads', () => {
    expect(() => buildCreateInput('secret', { ...baseOptions, reads: 'three' })).toThrow(
      '--reads must be a whole number',
    );
  });
});

describe('formatSecretUrl', () => {
  it('marks password-protected links', () => {
    expect(formatSecretUrl('https://crypt.fyi', 'id', 'key', true)).toBe(
      'https://crypt.fyi/id?p=true#key',
    );
    expect(formatSecretUrl('https://crypt.fyi', 'id', 'key', false)).toBe(
      'https://crypt.fyi/id#key',
    );
  });
});
