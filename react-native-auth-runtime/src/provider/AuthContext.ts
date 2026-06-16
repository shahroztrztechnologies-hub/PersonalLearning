import { createContext } from 'react';
import type { SessionEngine } from '../session/SessionEngine';

export interface AuthContextValue<User = unknown> {
  engine: SessionEngine<User>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

AuthContext.displayName = 'AuthContext';
