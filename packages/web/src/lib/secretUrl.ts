import { parseKey } from '@crypt.fyi/core';

interface SecretLinksInput {
  origin: string;
  id: string;
  key: string;
  passwordProtected: boolean;
}

export interface SecretLinks {
  combinedUrl: string;
  keylessUrl: string;
  qrUrl: string;
}

/** Build both supported share forms while keeping the QR behavior compatible. */
export function buildSecretLinks({
  origin,
  id,
  key,
  passwordProtected,
}: SecretLinksInput): SecretLinks {
  const url = new URL(`/${encodeURIComponent(id)}`, origin);
  if (passwordProtected) {
    url.searchParams.set('p', 'true');
  }

  const keylessUrl = url.toString();
  const combinedUrl = `${keylessUrl}#${key}`;
  return {
    combinedUrl,
    keylessUrl,
    qrUrl: combinedUrl,
  };
}

/**
 * Legacy clients put the decryption key in `?key=`, which can reach server logs.
 * Move it into the fragment (when the fragment is empty) and strip every query
 * occurrence so the link remains usable without keeping the unsafe form around.
 */
export function migrateLegacyQueryKey(url: URL): boolean {
  const hadLegacyKey = url.searchParams.has('key');
  if (!hadLegacyKey) {
    return false;
  }

  const legacyKey = url.searchParams.get('key')?.trim() ?? '';
  url.searchParams.delete('key');

  if (legacyKey && !url.hash.slice(1).trim()) {
    url.hash = legacyKey;
  }

  return true;
}

/**
 * Whether a link is password protected. Some apps strip the `?p=true` query,
 * but a key with the v2 prefix is only issued for password-protected secrets,
 * so the fragment alone is enough to ask for the password.
 */
export function isPasswordProtectedLink(passwordParam: unknown, fragmentKey: string): boolean {
  return Boolean(passwordParam) || (fragmentKey !== '' && parseKey(fragmentKey).scheme === 'v2');
}

/**
 * The URL of a file the sender shared, or undefined when it is not an inline
 * data URL. The sender controls this value, so anything else (for example an
 * https link to another site) must not be opened as a download.
 */
export function safeFileDownloadUrl(content: unknown): string | undefined {
  return typeof content === 'string' && content.startsWith('data:') ? content : undefined;
}
