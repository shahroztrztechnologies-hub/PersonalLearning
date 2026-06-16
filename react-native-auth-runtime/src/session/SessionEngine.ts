import { AuthError } from '../errors/AuthError';
import type { TokenStorage } from '../ports/TokenStorage';
import {
  accessTokenKey,
  DEFAULT_STORAGE_PREFIX,
  refreshTokenKey,
} from '../storage/keys';
import { isAccessTokenExpired } from './jwtDecodeExp';
import { computeIsAuthenticated, computeIsLoading } from './isAuthenticated';
import {
  createInitialSnapshot,
  type SessionPhase,
  type SessionSnapshot,
} from './SessionState';

export type LoginCredentials = Record<string, unknown>;

export interface AuthTokens<User = unknown> {
  accessToken: string;
  refreshToken?: string;
  user?: User;
}

export interface SessionEngineConfig<User = unknown> {
  login: (credentials: LoginCredentials) => Promise<AuthTokens<User>>;
  refresh?: (refreshToken: string) => Promise<AuthTokens<User>>;
  logout?: () => Promise<void>;
  getCurrentUser: (accessToken: string) => Promise<User>;
  storage: TokenStorage;
  requireUser?: boolean;
  isTokenExpired?: (accessToken: string) => boolean;
  storageKeyPrefix?: string;
}

export class SessionEngine<User = unknown> {
  private snapshot: SessionSnapshot<User> = createInitialSnapshot();
  private listeners = new Set<() => void>();
  private readonly accessKey: string;
  private readonly refreshKey: string;

  constructor(private readonly config: SessionEngineConfig<User>) {
    this.accessKey = accessTokenKey(
      config.storageKeyPrefix ?? DEFAULT_STORAGE_PREFIX,
    );
    this.refreshKey = refreshTokenKey(
      config.storageKeyPrefix ?? DEFAULT_STORAGE_PREFIX,
    );
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): SessionSnapshot<User> => {
    return this.snapshot;
  };

  async restoreSession(): Promise<void> {
    this.patch({ phase: 'restoring', error: null });

    try {
      const accessToken = await this.config.storage.getItem(this.accessKey);
      const refreshToken = await this.config.storage.getItem(this.refreshKey);

      if (!accessToken) {
        await this.clearStoredTokens();
        this.patch({
          phase: 'unauthenticated',
          user: null,
          accessToken: null,
          refreshToken: null,
          error: null,
        });
        return;
      }

      let activeAccessToken = accessToken;
      let activeRefreshToken = refreshToken;

      if (
        isAccessTokenExpired(activeAccessToken, this.config.isTokenExpired)
      ) {
        if (!activeRefreshToken || !this.config.refresh) {
          await this.clearStoredTokens();
          this.patch({
            phase: 'unauthenticated',
            user: null,
            accessToken: null,
            refreshToken: null,
            error: null,
          });
          return;
        }

        const refreshed = await this.config.refresh(activeRefreshToken);
        await this.persistTokens(refreshed, activeRefreshToken);
        activeAccessToken = refreshed.accessToken;
        activeRefreshToken =
          refreshed.refreshToken ?? activeRefreshToken ?? null;
      }

      const user = await this.config.getCurrentUser(activeAccessToken);
      this.patch({
        phase: 'authenticated',
        user,
        accessToken: activeAccessToken,
        refreshToken: activeRefreshToken,
        error: null,
      });
    } catch (cause) {
      await this.clearStoredTokens();
      this.patch({
        phase: 'error',
        user: null,
        accessToken: null,
        refreshToken: null,
        error: wrapError('RESTORE_FAILED', 'Session restore failed', cause),
      });
    }
  }

  async login(credentials: LoginCredentials): Promise<void> {
    this.patch({ isLoggingIn: true, error: null });

    try {
      const tokens = await this.config.login(credentials);
      await this.persistTokens(tokens);

      const user =
        tokens.user ?? (await this.config.getCurrentUser(tokens.accessToken));

      this.patch({
        phase: 'authenticated',
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken ?? null,
        error: null,
        isLoggingIn: false,
      });
    } catch (cause) {
      this.patch({
        phase: 'unauthenticated',
        user: null,
        accessToken: null,
        refreshToken: null,
        isLoggingIn: false,
      });
      throw wrapError('LOGIN_FAILED', 'Login failed', cause);
    }
  }

  async logout(): Promise<void> {
    try {
      await this.config.logout?.();
    } catch {
      // Local cleanup always proceeds.
    }

    await this.clearStoredTokens();
    this.patch({
      phase: 'unauthenticated',
      user: null,
      accessToken: null,
      refreshToken: null,
      error: null,
      isLoggingIn: false,
    });
  }

  isAuthenticated(): boolean {
    return computeIsAuthenticated({
      snapshot: this.snapshot,
      requireUser: this.config.requireUser ?? false,
      isTokenExpired: this.config.isTokenExpired,
    });
  }

  isLoading(): boolean {
    return computeIsLoading(this.snapshot);
  }

  private async persistTokens(
    tokens: AuthTokens<User>,
    previousRefreshToken?: string | null,
  ): Promise<void> {
    try {
      await this.config.storage.setItem(this.accessKey, tokens.accessToken);

      const refreshValue =
        tokens.refreshToken ?? previousRefreshToken ?? null;

      if (refreshValue) {
        await this.config.storage.setItem(this.refreshKey, refreshValue);
      } else {
        await this.config.storage.removeItem(this.refreshKey);
      }
    } catch (cause) {
      throw wrapError('STORAGE_ERROR', 'Failed to persist auth tokens', cause);
    }
  }

  private async clearStoredTokens(): Promise<void> {
    try {
      await this.config.storage.removeItem(this.accessKey);
      await this.config.storage.removeItem(this.refreshKey);
    } catch (cause) {
      throw wrapError('STORAGE_ERROR', 'Failed to clear auth tokens', cause);
    }
  }

  private patch(partial: Partial<SessionSnapshot<User>>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach(listener => listener());
  }
}

function wrapError(
  code: AuthError['code'],
  message: string,
  cause: unknown,
): AuthError {
  if (cause instanceof AuthError) {
    return cause;
  }
  return new AuthError(code, message, cause);
}

export type { SessionPhase, SessionSnapshot };
