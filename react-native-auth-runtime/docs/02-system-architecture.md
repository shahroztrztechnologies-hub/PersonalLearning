# System Architecture — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Draft** |
| Last updated | 2026-06-16 |
| Owner | Solo maintainer |
| Related ADRs | [ADR-001](./adr/001-monorepo-timing.md), [ADR-002](./adr/002-zero-runtime-deps.md), [ADR-003](./adr/003-storage-adapter-keychain.md), [ADR-004](./adr/004-rn-baseline.md) |
| Related specs | [03-api-specification.md](./03-api-specification.md), [07-testing-strategy.md](./07-testing-strategy.md) |
| Resolved questions | [Q-02](./09-open-questions.md#q-02), [Q-04](./09-open-questions.md#q-04), [Q-06](./09-open-questions.md#q-06), [Q-12](./09-open-questions.md#q-12) |

---

## 1. Overview

The runtime is a **client-side session orchestrator**. It sits between the React app and the developer's backend callbacks, owning token persistence, session restore, auth state, and (V2) refresh single-flight.

```
┌─────────────────────────────────────────────────────────┐
│                    React Application                     │
│  useAuth() · screens · (V2) axios/fetch                │
└─────────────────────────┬───────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────┐
│                   AuthProvider                           │
│              (React Context + hooks)                     │
└─────────────────────────┬───────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────┐
│                  SessionEngine                           │
│   state machine · login · logout · restore               │
└──────┬──────────────────────────────┬───────────────────┘
       │                              │
       ▼                              ▼
┌──────────────┐              ┌───────────────────┐
│ TokenStorage │              │  RefreshEngine    │
│    (port)    │              │  (V2 — Month 2)   │
└──────┬───────┘              └─────────┬─────────┘
       │                                │
       ▼                                ▼
┌──────────────┐              ┌───────────────────┐
│ KeychainStorage              │ Developer refresh │
│ (default adapter)            │ callback          │
└──────────────┘              └───────────────────┘
```

**V1 scope:** SessionEngine + TokenStorage + AuthProvider. RefreshEngine stubbed or minimal proactive refresh on restore only.

**V2 scope:** Full RefreshEngine + request queue + axios package.

---

## 2. Module responsibilities

| Module | Owns | Must not own |
|--------|------|--------------|
| **AuthProvider** | React tree, context value, re-renders | HTTP transport, navigation |
| **SessionEngine** | State machine, orchestration, token expiry checks | UI, Keychain imports |
| **TokenStorage (port)** | get/set/remove contract | Business logic |
| **KeychainStorage** | Native secure persistence | Session decisions |
| **RefreshEngine (V2)** | Single-flight refresh, queue, retry | Login UI |
| **Developer callbacks** | Backend I/O | Local storage, React state |

---

## 3. Session state machine

```
                    ┌──────────────┐
                    │ uninitialized │
                    └──────┬───────┘
                           │ AuthProvider mount
                           ▼
                    ┌──────────────┐
              ┌────►│  restoring   │◄──── cold start
              │     └──────┬───────┘
              │            │
              │     ┌──────┴──────┐
              │     ▼             ▼
              │ authenticated  unauthenticated
              │     │             ▲
              │     │ login()     │ logout() / refresh fail / no token
              │     ▼             │
              │  (transient       │
              │   loading)        │
              │                   │
              └────── error ──────┘
                    (restore/login failure; recoverable via login)
```

### State → hook mapping

| Internal state | `loading` | `isAuthenticated` | `user` |
|----------------|-----------|-------------------|--------|
| `uninitialized` | `true` | `false` | `null` |
| `restoring` | `true` | `false` | `null` |
| `authenticated` | `false` | see [Q-02](./09-open-questions.md#q-02) | set or `null` |
| `unauthenticated` | `false` | `false` | `null` |
| `error` | `false` | `false` | `null` |

---

## 4. Token expiry detection ([Q-06](./09-open-questions.md#q-06) — **Resolved**)

Priority order on restore and before API calls (V2):

1. **Developer override:** `isTokenExpired(accessToken)` if provided
2. **JWT `exp` decode:** zero-dep Base64URL payload parse (no signature verify)
3. **Opaque tokens:** treat as valid until API returns 401 (V2 HTTP layer) or manual handling

If access token expired **and** refresh token present → call `refresh()` during restore.  
If access token expired **and** no refresh token → `unauthenticated` ([Q-04](./09-open-questions.md#q-04)).

---

## 5. Sequence diagrams

### 5.1 Cold start — session restore (happy path)

```mermaid
sequenceDiagram
    participant App
    participant Provider as AuthProvider
    participant Engine as SessionEngine
    participant Storage as TokenStorage
    participant API as getCurrentUser()

    App->>Provider: mount
    Provider->>Engine: restoreSession()
    Engine->>Storage: getItem(access-token)
    Storage-->>Engine: accessToken
    Engine->>Engine: isExpired(accessToken)?
    alt not expired
        Engine->>API: getCurrentUser()
        API-->>Engine: user
        Engine-->>Provider: authenticated
    else expired + refresh token
        Engine->>Engine: refreshSession() (V1 restore / V2 engine)
    end
    Provider-->>App: loading=false, isAuthenticated=true
```

### 5.2 Login

```mermaid
sequenceDiagram
    participant UI
    participant Hook as useAuth()
    participant Engine as SessionEngine
    participant Storage as TokenStorage
    participant API as login()

    UI->>Hook: login(credentials)
    Hook->>Engine: login(credentials)
    Engine->>API: login(credentials)
    API-->>Engine: tokens + optional user
    Engine->>Storage: setItem(access, refresh?)
    alt user not in response
        Engine->>API: getCurrentUser()
        API-->>Engine: user
    end
    Engine-->>Hook: authenticated
```

### 5.3 Logout

```mermaid
sequenceDiagram
    participant Hook as useAuth()
    participant Engine as SessionEngine
    participant Storage as TokenStorage
    participant API as logout()

    Hook->>Engine: logout()
    Engine->>API: logout() (best-effort, non-blocking)
    Engine->>Storage: removeItem(access + refresh)
    Engine->>Engine: clear in-memory state
    Engine-->>Hook: unauthenticated
```

### 5.4 Single-flight refresh — 5 concurrent 401s (V2)

```mermaid
sequenceDiagram
    participant R1 as Request A-E
    participant HTTP as authAxios
    participant Refresh as RefreshEngine
    participant API as refresh()

    par 5 parallel requests
        R1->>HTTP: GET /profile (expired token)
    end
    HTTP-->>Refresh: on401 (x5)
    Refresh->>Refresh: acquire mutex / dedupe
    Note over Refresh: Only first caller runs refresh
    Refresh->>API: refresh(refreshToken) ×1
    API-->>Refresh: new accessToken
    Refresh->>Refresh: persist tokens
    Refresh->>Refresh: flush queue (retry x5)
    Refresh-->>HTTP: new token to all waiters
```

**Invariant (T-REF-01):** Exactly **one** `refresh()` invocation per expiry window regardless of N concurrent triggers.

---

## 6. RefreshEngine design (V2)

### 6.1 Components

```typescript
class RefreshEngine {
  private refreshPromise: Promise<TokenPair> | null = null;
  private queue: Array<{ resolve; reject }> = [];

  async executeRefresh(refreshFn: () => Promise<TokenPair>): Promise<TokenPair>;
  on401(retry: () => Promise<unknown>): Promise<unknown>;
}
```

### 6.2 Algorithm

1. First 401 sets `refreshPromise = doRefresh()`
2. Subsequent 401s await same `refreshPromise`
3. On success: persist tokens, resolve queue, retry original requests
4. On failure: clear storage, set `unauthenticated`, reject queue

### 6.3 Concurrency rules

| Event during refresh | Behavior |
|---------------------|----------|
| New 401 | Join existing `refreshPromise` |
| `logout()` called | Cancel queue; reject waiters; clear storage |
| App backgrounded | Refresh continues (single in-flight) |
| Refresh token missing | Skip refresh → `unauthenticated` |

---

## 7. Folder structure (single package, V1)

```
src/
  index.ts
  createAuth.ts
  types.ts
  ports/
    TokenStorage.ts
  storage/
    KeychainStorage.ts
    InMemoryStorage.ts          # tests only
    keys.ts                     # @auth-runtime/access-token etc.
  session/
    SessionEngine.ts
    SessionState.ts
    jwtDecodeExp.ts             # zero-dep exp extraction
  refresh/
    RefreshEngine.ts            # V2 — stub in V1 if needed
  provider/
    AuthProvider.tsx
    AuthContext.ts
  hooks/
    useAuth.ts
  errors/
    AuthError.ts
```

Adapter code lives under `storage/` but **SessionEngine** imports only `TokenStorage` interface.

---

## 8. Failure modes

| Scenario | Outcome | User-visible |
|----------|---------|--------------|
| Storage read fails | `error` state | `error` on hook; retry via login |
| Access expired, no refresh token | `unauthenticated` | Redirect to login |
| Refresh fails (401/403) | Clear tokens → `unauthenticated` | Login screen |
| `getCurrentUser` fails, token valid | **Open:** keep authenticated with `user: null` unless `requireUser: true` | Optional error |
| `login()` network error | Throw; stay `unauthenticated` | Show error |
| Keychain peer not installed | Throw on first storage op | Actionable install message |

---

## 9. Security boundaries

- **SessionEngine** never logs token values
- **KeychainStorage** is default in docs; **InMemoryStorage** exported for tests only with `@internal` JSDoc
- No network code in core V1 — callbacks are developer-owned

See [04-storage-security.md](./04-storage-security.md) *(not yet written)*.

---

## 10. V1 vs V2 boundary

| Capability | V1 (`0.1.x`) | V2 (`0.4.x+`) |
|------------|--------------|---------------|
| Secure storage | ✅ | ✅ |
| Session restore | ✅ | ✅ + proactive refresh |
| login / logout | ✅ | ✅ |
| JWT exp check | ✅ | ✅ |
| Single-flight refresh queue | ❌ | ✅ |
| 401 intercept / retry | ❌ | ✅ via axios package |
| `isRefreshing` on hook | ❌ | ✅ |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial architecture; Q-02, Q-04, Q-06 applied |
