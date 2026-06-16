export type AuthErrorCode =
  | 'LOGIN_FAILED'
  | 'REFRESH_FAILED'
  | 'RESTORE_FAILED'
  | 'STORAGE_ERROR'
  | 'STORAGE_PEER_MISSING'
  | 'GET_USER_FAILED';

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly cause?: unknown;

  constructor(code: AuthErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.cause = cause;
  }
}
