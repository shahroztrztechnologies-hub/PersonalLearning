# API Specification — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Draft** — ready for `0.1.0` implementation |
| Last updated | 2026-06-16 |
| Related | [02-system-architecture.md](./02-system-architecture.md), [01-glossary.md](./01-glossary.md), [07-testing-strategy.md](./07-testing-strategy.md) |
| Resolved | [Q-02](./09-open-questions.md#q-02), [Q-04](./09-open-questions.md#q-04), [Q-06](./09-open-questions.md#q-06), [Q-12](./09-open-questions.md#q-12) |

Semver: public API frozen at **`1.0.0`**. Breaking changes only in major versions.

---

## 1. Package exports

```typescript
// Main entry
export { createAuth } from './createAuth';
export { AuthProvider } from './provider/AuthProvider';
export { useAuth } from './hooks/useAuth';

// Storage (advanced)
export type { TokenStorage } from './ports/TokenStorage';
export { KeychainStorage } from './storage/KeychainStorage';
export { InMemoryStorage } from './storage/InMemoryStorage'; // @internal — tests only

// Types
export type {
  AuthConfig,
  AuthInstance,
  AuthTokens,
  AuthState,
  LoginCredentials,
  AuthError,
} from './types';
```

---

## 2. `createAuth<User>(config)`

### 2.1 Config

```typescript
interface AuthConfig<User = unknown> {
  /** Exchange credentials for tokens. Required. */
  login: (credentials: LoginCredentials) => Promise<AuthTokens<User>>;

  /** Exchange refresh token for new access token. Required if using refresh tokens. */
  refresh?: (refreshToken: string) => Promise<AuthTokens<User>>;

  /** Invalidate session on server. Optional — local cleanup always runs. */
  logout?: () => Promise<void>;

  /** Fetch current user profile. Required. */
  getCurrentUser: (accessToken: string) => Promise<User>;

  /** Custom storage. Default: KeychainStorage */
  storage?: TokenStorage;

  /**
   * When true, isAuthenticated requires user !== null.
   * Default: false — valid access token is sufficient.
   * @see Q-02
   */
  requireUser?: boolean;

  /**
   * Override token expiry detection.
   * Default: JWT exp decode, then treat as valid.
   * @see Q-06
   */
  isTokenExpired?: (accessToken: string) => boolean;

  /** Storage key prefix. Default: '@auth-runtime' */
  storageKeyPrefix?: string;
}
```

### 2.2 `LoginCredentials`

```typescript
type LoginCredentials = Record<string, unknown>;
```

Runtime does not validate shape — developer owns typing at call site:

```typescript
login: (c: { email: string; password: string }) => ...
```

### 2.3 `AuthTokens<User>`

```typescript
interface AuthTokens<User = unknown> {
  accessToken: string;
  refreshToken?: string;   // optional — @see Q-04
  user?: User;             // if omitted, getCurrentUser runs after login
}
```

**Refresh token rotation ([Q-01](./09-open-questions.md#q-01) — proposed default):**

- If `refresh()` returns `refreshToken` → overwrite stored refresh token
- If omitted → keep existing refresh token

### 2.4 Return value

```typescript
interface AuthInstance<User = unknown> {
  /** For AuthProvider */
  readonly engine: SessionEngine<User>; // internal; not documented for public use in README
}
```

Public usage:

```typescript
const auth = createAuth<User>({ ... });
<AuthProvider auth={auth}>...</AuthProvider>
```

---

## 3. `AuthProvider`

```typescript
interface AuthProviderProps {
  auth: AuthInstance;
  children: React.ReactNode;
}

function AuthProvider(props: AuthProviderProps): JSX.Element;
```

**Behavior on mount:**

1. Transition to `restoring`
2. Call `restoreSession()` once
3. Emit final state to context

**Rules:**

- One `AuthProvider` per app root (undefined behavior if nested)
- Must be client component (uses hooks)

---

## 4. `useAuth<User>()`

```typescript
interface AuthState<User = unknown> {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  error: AuthError | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

function useAuth<User = unknown>(): AuthState<User>;
```

### 4.1 `isAuthenticated` ([Q-02](./09-open-questions.md#q-02) — **Resolved**)

```typescript
const tokenValid = accessToken !== null && !isExpired(accessToken);
const base = sessionState === 'authenticated' && !loading && error === null;

isAuthenticated = requireUser
  ? base && user !== null && tokenValid
  : base && tokenValid;
```

Default: `requireUser: false`.

### 4.2 `loading`

`true` when:

- `restoring` (cold start)
- `login()` in progress

`false` during background refresh (V2 exposes `isRefreshing` separately — [Q-03](./09-open-questions.md#q-03)).

### 4.3 `error`

- Set on **restore failure** (storage error, unexpected throw)
- Cleared on successful `login()`
- `login()` failures **throw** `AuthError` and do not set persistent `error` (caller handles UI)

### 4.4 `login(credentials)`

1. Set loading `true`
2. Call developer `login()`
3. Persist tokens via `TokenStorage`
4. Resolve `user` (from response or `getCurrentUser`)
5. Set `authenticated`

**Throws:** `AuthError` on network/backend failure.

### 4.5 `logout()`

1. Call developer `logout()` — errors swallowed (local cleanup proceeds)
2. Remove all tokens from storage
3. Clear in-memory user/tokens
4. Set `unauthenticated`

---

## 5. `TokenStorage` port

```typescript
interface TokenStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
```

### Default keys

| Key | Constant |
|-----|----------|
| Access token | `{prefix}/access-token` |
| Refresh token | `{prefix}/refresh-token` |

Default prefix: `@auth-runtime`.

### `KeychainStorage` ([Q-12](./09-open-questions.md#q-12) — **Resolved**)

- Shipped **in core package** source
- Requires peer: `react-native-keychain >= 9.0.0`
- Uses separate keychain entries per storage key
- Throws `AuthError` with code `STORAGE_PEER_MISSING` if native module unavailable

---

## 6. `AuthError`

```typescript
class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly cause?: unknown;
}

type AuthErrorCode =
  | 'LOGIN_FAILED'
  | 'REFRESH_FAILED'
  | 'RESTORE_FAILED'
  | 'STORAGE_ERROR'
  | 'STORAGE_PEER_MISSING'
  | 'GET_USER_FAILED';
```

---

## 7. Developer callback contracts

### 7.1 `login`

| Aspect | Contract |
|--------|----------|
| Input | Opaque credentials object |
| Success | `{ accessToken, refreshToken?, user? }` |
| Failure | Throw Error — wrapped as `AuthError('LOGIN_FAILED')` |
| Side effects | None on storage — runtime persists |

### 7.2 `refresh` ([Q-04](./09-open-questions.md#q-04) — **Resolved**)

| Aspect | Contract |
|--------|----------|
| Required when | App uses refresh tokens |
| Input | Current refresh token string |
| Success | `{ accessToken, refreshToken? }` |
| Failure | Throw — runtime clears session (V2) or on restore (V1) |

Optional in config — if omitted and refresh needed, runtime throws `REFRESH_FAILED`.

### 7.3 `getCurrentUser`

| Aspect | Contract |
|--------|----------|
| Input | Valid access token |
| Success | User object |
| Failure | On restore: `error` state; on login: throw |

### 7.4 `logout`

| Aspect | Contract |
|--------|----------|
| Success | void |
| Failure | Ignored — local session always cleared |

---

## 8. Token expiry ([Q-06](./09-open-questions.md#q-06) — **Resolved**)

```typescript
function isAccessTokenExpired(token: string, config: AuthConfig): boolean {
  if (config.isTokenExpired) return config.isTokenExpired(token);
  const exp = decodeJwtExp(token); // returns number | null
  if (exp === null) return false;  // opaque token — assume valid
  return Date.now() >= exp * 1000;
}
```

No signature verification. Document that opaque tokens rely on 401 handling (V2).

---

## 9. Peer dependencies

```json
{
  "peerDependencies": {
    "react": ">=18.2.0",
    "react-native": ">=0.76.0",
    "react-native-keychain": ">=9.0.0"
  },
  "peerDependenciesMeta": {
    "react-native-keychain": { "optional": true }
  },
  "dependencies": {}
}
```

Custom `storage` → keychain peer not required.

---

## 10. Minimal integration example

```typescript
import {
  createAuth,
  AuthProvider,
  useAuth,
} from 'react-native-auth-runtime';

type User = { id: string; email: string };

const auth = createAuth<User>({
  login: async (credentials) => {
    const res = await fetch(`${API}/login`, { method: 'POST', body: JSON.stringify(credentials) });
    if (!res.ok) throw new Error('Login failed');
    return res.json();
  },
  refresh: async (refreshToken) => {
    const res = await fetch(`${API}/refresh`, { method: 'POST', body: JSON.stringify({ refreshToken }) });
    if (!res.ok) throw new Error('Refresh failed');
    return res.json();
  },
  logout: async () => {
    await fetch(`${API}/logout`, { method: 'POST' });
  },
  getCurrentUser: async (accessToken) => {
    const res = await fetch(`${API}/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) throw new Error('Get user failed');
    return res.json();
  },
});

export default function Root() {
  return (
    <AuthProvider auth={auth}>
      <App />
    </AuthProvider>
  );
}

function App() {
  const { user, loading, isAuthenticated, login, logout } = useAuth<User>();
  // ...
}
```

---

## 11. Out of scope (V1 public API)

| API | Version |
|-----|---------|
| `authAxios` / interceptors | V2 |
| `useAuth().isRefreshing` | V2 |
| `AuthGuard` / navigation | V3 |
| Provider adapters | V4 |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial API spec with resolved Q-02, Q-04, Q-06, Q-12 |
