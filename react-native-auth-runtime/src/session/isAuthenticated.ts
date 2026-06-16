import type { SessionSnapshot } from './SessionState';
import { isAccessTokenExpired } from './jwtDecodeExp';

export function computeIsAuthenticated<User>(params: {
  snapshot: SessionSnapshot<User>;
  requireUser: boolean;
  isTokenExpired?: (accessToken: string) => boolean;
}): boolean {
  const { snapshot, requireUser, isTokenExpired } = params;
  const { phase, user, accessToken, error, isLoggingIn } = snapshot;

  if (phase !== 'authenticated' || isLoggingIn || error) {
    return false;
  }

  if (!accessToken) {
    return false;
  }

  if (isAccessTokenExpired(accessToken, isTokenExpired)) {
    return false;
  }

  if (requireUser && !user) {
    return false;
  }

  return true;
}

export function computeIsLoading(snapshot: SessionSnapshot): boolean {
  return (
    snapshot.phase === 'uninitialized' ||
    snapshot.phase === 'restoring' ||
    snapshot.isLoggingIn
  );
}
