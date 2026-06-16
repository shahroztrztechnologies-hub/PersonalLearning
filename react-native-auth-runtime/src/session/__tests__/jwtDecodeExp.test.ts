import { decodeJwtExp, isAccessTokenExpired } from '../jwtDecodeExp';
import { computeIsAuthenticated } from '../isAuthenticated';
import { createInitialSnapshot } from '../SessionState';

function createJwt(exp: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none' })).toString(
    'base64url',
  );
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  return `${header}.${payload}.sig`;
}

describe('jwtDecodeExp', () => {
  describe('T-EXP-01 JWT with past exp', () => {
    it('is expired', () => {
      const token = createJwt(Math.floor(Date.now() / 1000) - 60);
      expect(isAccessTokenExpired(token)).toBe(true);
    });
  });

  describe('T-EXP-02 opaque token', () => {
    it('is not expired', () => {
      expect(isAccessTokenExpired('opaque-api-key')).toBe(false);
      expect(decodeJwtExp('opaque-api-key')).toBeNull();
    });
  });

  describe('T-EXP-03 custom isTokenExpired override', () => {
    it('wins over JWT parse', () => {
      const token = createJwt(Math.floor(Date.now() / 1000) + 3600);
      expect(
        isAccessTokenExpired(token, () => true),
      ).toBe(true);
    });
  });
});

describe('computeIsAuthenticated', () => {
  const token = createJwt(Math.floor(Date.now() / 1000) + 3600);

  describe('T-AUTH-01 requireUser false', () => {
    it('is authenticated with token and null user', () => {
      const snapshot = {
        ...createInitialSnapshot(),
        phase: 'authenticated' as const,
        accessToken: token,
        user: null,
        error: null,
        isLoggingIn: false,
      };

      expect(
        computeIsAuthenticated({ snapshot, requireUser: false }),
      ).toBe(true);
    });
  });

  describe('T-AUTH-02 requireUser true', () => {
    it('is not authenticated without user', () => {
      const snapshot = {
        ...createInitialSnapshot(),
        phase: 'authenticated' as const,
        accessToken: token,
        user: null,
        error: null,
        isLoggingIn: false,
      };

      expect(
        computeIsAuthenticated({ snapshot, requireUser: true }),
      ).toBe(false);
    });
  });
});
