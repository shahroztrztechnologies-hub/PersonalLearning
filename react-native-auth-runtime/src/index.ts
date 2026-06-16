export { createAuth } from './createAuth';
export { AuthProvider } from './provider/AuthProvider';
export { useAuth } from './hooks/useAuth';

export type { TokenStorage } from './ports/TokenStorage';
export { KeychainStorage } from './storage/KeychainStorage';
/** @internal For tests only — do not store production tokens in memory. */
export { InMemoryStorage } from './storage/InMemoryStorage';

export type {
  AuthConfig,
  AuthInstance,
  AuthTokens,
  AuthHookState as AuthState,
  LoginCredentials,
  AuthError,
} from './types';

export { AuthError as AuthErrorClass } from './errors/AuthError';
