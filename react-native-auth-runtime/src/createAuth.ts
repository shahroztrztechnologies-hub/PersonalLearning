import { SessionEngine } from './session/SessionEngine';
import { KeychainStorage } from './storage/KeychainStorage';
import type { AuthConfig, AuthInstance } from './types';

export function createAuth<User = unknown>(
  config: AuthConfig<User>,
): AuthInstance<User> {
  const storage = config.storage ?? new KeychainStorage();

  const engine = new SessionEngine<User>({
    ...config,
    storage,
    requireUser: config.requireUser ?? false,
  });

  return { engine };
}

export type { AuthConfig, AuthInstance };
