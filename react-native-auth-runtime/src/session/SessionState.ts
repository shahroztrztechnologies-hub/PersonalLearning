export type SessionPhase =
  | 'uninitialized'
  | 'restoring'
  | 'authenticated'
  | 'unauthenticated'
  | 'error';

export interface SessionSnapshot<User = unknown> {
  phase: SessionPhase;
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  error: import('../errors/AuthError').AuthError | null;
  isLoggingIn: boolean;
}

export function createInitialSnapshot<User>(): SessionSnapshot<User> {
  return {
    phase: 'uninitialized',
    user: null,
    accessToken: null,
    refreshToken: null,
    error: null,
    isLoggingIn: false,
  };
}
