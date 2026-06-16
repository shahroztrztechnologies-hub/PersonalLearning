/**
 * Decode JWT `exp` claim (seconds since epoch). No signature verification.
 * Returns null for opaque/non-JWT tokens.
 */
export function decodeJwtExp(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const payloadJson = base64UrlDecode(parts[1]);
    const payload = JSON.parse(payloadJson) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

function base64UrlDecode(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(padded, 'base64').toString('utf8');
  }

  if (typeof atob === 'function') {
    return decodeURIComponent(
      Array.from(atob(padded))
        .map(char => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
  }

  throw new Error('No Base64 decoder available');
}

export function isAccessTokenExpired(
  accessToken: string,
  isTokenExpired?: (token: string) => boolean,
): boolean {
  if (isTokenExpired) {
    return isTokenExpired(accessToken);
  }

  const exp = decodeJwtExp(accessToken);
  if (exp === null) {
    return false;
  }

  return Date.now() >= exp * 1000;
}
