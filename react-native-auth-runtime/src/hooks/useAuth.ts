import { useCallback, useContext, useSyncExternalStore } from 'react';
import { AuthContext } from '../provider/AuthContext';
import type { LoginCredentials } from '../session/SessionEngine';
import type { AuthHookState } from '../types';

export function useAuth<User = unknown>(): AuthHookState<User> {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  const { engine } = context as { engine: import('../session/SessionEngine').SessionEngine<User> };

  const snapshot = useSyncExternalStore(
    engine.subscribe,
    engine.getSnapshot,
    engine.getSnapshot,
  );

  const login = useCallback(
    (credentials: LoginCredentials) => engine.login(credentials),
    [engine],
  );

  const logout = useCallback(() => engine.logout(), [engine]);

  return {
    user: snapshot.user,
    loading: engine.isLoading(),
    isAuthenticated: engine.isAuthenticated(),
    error: snapshot.error,
    login,
    logout,
  };
}
