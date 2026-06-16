const DEFAULT_PREFIX = '@auth-runtime';

export function accessTokenKey(prefix: string = DEFAULT_PREFIX): string {
  return `${prefix}/access-token`;
}

export function refreshTokenKey(prefix: string = DEFAULT_PREFIX): string {
  return `${prefix}/refresh-token`;
}

export { DEFAULT_PREFIX as DEFAULT_STORAGE_PREFIX };
