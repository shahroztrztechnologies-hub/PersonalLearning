import type { TokenStorage } from '../ports/TokenStorage';

/** @internal Test-only storage. Do not use for tokens in production apps. */
export class InMemoryStorage implements TokenStorage {
  private store = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}
