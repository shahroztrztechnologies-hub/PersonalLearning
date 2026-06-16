import { SessionEngine } from '../SessionEngine';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import {
  accessTokenKey,
  DEFAULT_STORAGE_PREFIX,
  refreshTokenKey,
} from '../../storage/keys';

type User = { id: string; email: string };

function createJwt(exp: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none' })).toString(
    'base64url',
  );
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  return `${header}.${payload}.sig`;
}

function futureExp(): number {
  return Math.floor(Date.now() / 1000) + 3600;
}

function pastExp(): number {
  return Math.floor(Date.now() / 1000) - 3600;
}

describe('SessionEngine', () => {
  const accessKey = accessTokenKey(DEFAULT_STORAGE_PREFIX);
  const refreshKey = refreshTokenKey(DEFAULT_STORAGE_PREFIX);

  function createEngine(
    storage = new InMemoryStorage(),
    overrides?: {
      refresh?: (token: string) => Promise<{ accessToken: string; refreshToken?: string }>;
      logout?: () => Promise<void>;
      login?: (credentials: Record<string, unknown>) => Promise<{
        accessToken: string;
        refreshToken?: string;
        user?: User;
      }>;
    },
  ) {
    const getCurrentUser = jest.fn(async () => ({
      id: '1',
      email: 'a@test.com',
    }));

    const engine = new SessionEngine<User>({
      login:
        overrides?.login ??
        jest.fn(async () => ({
          accessToken: createJwt(futureExp()),
          refreshToken: 'refresh-1',
        })),
      refresh: overrides?.refresh,
      logout: overrides?.logout,
      getCurrentUser,
      storage,
    });

    return { engine, storage, getCurrentUser };
  }

  describe('T-SES-01 valid access token restores user', () => {
    it('restores authenticated session', async () => {
      const storage = new InMemoryStorage();
      await storage.setItem(accessKey, createJwt(futureExp()));
      const { engine, getCurrentUser } = createEngine(storage);

      await engine.restoreSession();

      expect(getCurrentUser).toHaveBeenCalledTimes(1);
      expect(engine.getSnapshot().phase).toBe('authenticated');
      expect(engine.isLoading()).toBe(false);
      expect(engine.isAuthenticated()).toBe(true);
    });
  });

  describe('T-SES-02 expired token without refresh', () => {
    it('becomes unauthenticated', async () => {
      const storage = new InMemoryStorage();
      await storage.setItem(accessKey, createJwt(pastExp()));
      const { engine } = createEngine(storage);

      await engine.restoreSession();

      expect(engine.getSnapshot().phase).toBe('unauthenticated');
      expect(await storage.getItem(accessKey)).toBeNull();
    });
  });

  describe('T-SES-03 expired token with refresh', () => {
    it('refreshes then restores user', async () => {
      const storage = new InMemoryStorage();
      await storage.setItem(accessKey, createJwt(pastExp()));
      await storage.setItem(refreshKey, 'old-refresh');

      const refresh = jest.fn(async () => ({
        accessToken: createJwt(futureExp()),
      }));
      const { engine } = createEngine(storage, { refresh });

      await engine.restoreSession();

      expect(refresh).toHaveBeenCalledTimes(1);
      expect(refresh).toHaveBeenCalledWith('old-refresh');
      expect(engine.getSnapshot().phase).toBe('authenticated');
    });
  });

  describe('T-LOG-01 login persists tokens', () => {
    it('stores tokens and user', async () => {
      const { engine, storage } = createEngine();
      engine.getSnapshot();

      await engine.login({ email: 'a@test.com', password: 'x' });

      expect(await storage.getItem(accessKey)).toContain('.');
      expect(await storage.getItem(refreshKey)).toBe('refresh-1');
      expect(engine.isAuthenticated()).toBe(true);
    });
  });

  describe('T-LOG-02 login failure', () => {
    it('throws and stays unauthenticated', async () => {
      const { engine } = createEngine(undefined, {
        login: async () => {
          throw new Error('bad credentials');
        },
      });

      await expect(
        engine.login({ email: 'x', password: 'y' }),
      ).rejects.toMatchObject({ code: 'LOGIN_FAILED' });
      expect(engine.getSnapshot().phase).toBe('unauthenticated');
    });
  });

  describe('T-OUT-01 logout clears storage', () => {
    it('clears tokens even if backend logout fails', async () => {
      const storage = new InMemoryStorage();
      await storage.setItem(accessKey, createJwt(futureExp()));
      await storage.setItem(refreshKey, 'r1');

      const { engine } = createEngine(storage, {
        logout: async () => {
          throw new Error('network');
        },
      });

      await engine.logout();

      expect(await storage.getItem(accessKey)).toBeNull();
      expect(await storage.getItem(refreshKey)).toBeNull();
      expect(engine.getSnapshot().phase).toBe('unauthenticated');
    });
  });
});
