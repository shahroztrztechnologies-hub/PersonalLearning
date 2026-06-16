import { AuthError } from '../errors/AuthError';
import type { TokenStorage } from '../ports/TokenStorage';

type KeychainModule = {
  setGenericPassword: (
    username: string,
    password: string,
    options?: { service?: string },
  ) => Promise<boolean | { service: string }>;
  getGenericPassword: (options?: {
    service?: string;
  }) => Promise<false | { username: string; password: string; service?: string }>;
  resetGenericPassword: (options?: { service?: string }) => Promise<boolean>;
};

function loadKeychain(): KeychainModule {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-keychain') as KeychainModule;
  } catch (cause) {
    throw new AuthError(
      'STORAGE_PEER_MISSING',
      'react-native-keychain is not installed. Install it or pass a custom storage adapter to createAuth({ storage }).',
      cause,
    );
  }
}

export class KeychainStorage implements TokenStorage {
  async getItem(key: string): Promise<string | null> {
    const Keychain = loadKeychain();
    const result = await Keychain.getGenericPassword({ service: key });
    if (!result) {
      return null;
    }
    return result.password;
  }

  async setItem(key: string, value: string): Promise<void> {
    const Keychain = loadKeychain();
    await Keychain.setGenericPassword('token', value, { service: key });
  }

  async removeItem(key: string): Promise<void> {
    const Keychain = loadKeychain();
    await Keychain.resetGenericPassword({ service: key });
  }
}
