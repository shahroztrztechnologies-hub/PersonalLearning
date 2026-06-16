import type { LoginCredentials } from './session/SessionEngine';
import type { AuthTokens } from './session/SessionEngine';
import type { SessionEngine } from './session/SessionEngine';
import type { TokenStorage } from './ports/TokenStorage';
import { KeychainStorage } from './storage/KeychainStorage';

export interface AuthConfig<User = unknown> {
  login: (credentials: LoginCredentials) => Promise<AuthTokens<User>>;
  refresh?: (refreshToken: string) => Promise<AuthTokens<User>>;
  logout?: () => Promise<void>;
  getCurrentUser: (accessToken: string) => Promise<User>;
  storage?: TokenStorage;
  requireUser?: boolean;
  isTokenExpired?: (accessToken: string) => boolean;
  storageKeyPrefix?: string;
}

export interface AuthInstance<User = unknown> {
  readonly engine: SessionEngine<User>;
}

export interface AuthHookState<User = unknown> {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  error: import('./errors/AuthError').AuthError | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

export type { LoginCredentials, AuthTokens, TokenStorage };
export type { AuthError } from './errors/AuthError';
