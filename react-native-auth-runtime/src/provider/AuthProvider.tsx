import { useEffect, type ReactNode } from 'react';
import type { AuthInstance } from '../types';
import { AuthContext } from './AuthContext';

export interface AuthProviderProps<User = unknown> {
  auth: AuthInstance<User>;
  children: ReactNode;
}

export function AuthProvider<User = unknown>({
  auth,
  children,
}: AuthProviderProps<User>) {
  useEffect(() => {
    void auth.engine.restoreSession();
  }, [auth.engine]);

  return (
    <AuthContext.Provider value={{ engine: auth.engine }}>
      {children}
    </AuthContext.Provider>
  );
}
