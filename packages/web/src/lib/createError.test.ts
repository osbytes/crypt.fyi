import { describe, expect, it } from 'vitest';
import { ErrorUnexpectedStatus } from '@crypt.fyi/core';
import { describeCreateError } from './createError';

const t = (key: string) => `translated:${key}`;

describe('describeCreateError', () => {
  it('explains a rejected oversized secret', () => {
    expect(describeCreateError(new ErrorUnexpectedStatus(413), t)).toBe(
      'translated:create.errors.tooLarge',
    );
  });

  it('explains rate limiting', () => {
    expect(describeCreateError(new ErrorUnexpectedStatus(429), t)).toBe(
      'translated:create.errors.rateLimited',
    );
  });

  it('keeps other messages', () => {
    expect(describeCreateError(new ErrorUnexpectedStatus(500), t)).toBe(
      'unexpected status code 500',
    );
    expect(describeCreateError(new Error('boom'), t)).toBe('boom');
  });
});
