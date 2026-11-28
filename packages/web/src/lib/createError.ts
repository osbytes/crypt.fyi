import { ErrorUnexpectedStatus } from '@crypt.fyi/core';

type Translate = (key: 'create.errors.tooLarge' | 'create.errors.rateLimited') => string;

/**
 * User-facing message for a failed create. The server's body limit can be well
 * below the file size the form accepts once the content is encoded and
 * encrypted, so a 413 needs to say what went wrong rather than show the status.
 */
export function describeCreateError(error: Error, t: Translate): string {
  if (error instanceof ErrorUnexpectedStatus) {
    if (error.status === 413) return t('create.errors.tooLarge');
    if (error.status === 429) return t('create.errors.rateLimited');
  }
  return error.message;
}
