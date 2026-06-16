# Glossary — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Draft** |
| Last updated | 2026-06-16 |
| Owner | Solo maintainer |
| Related docs | [00-product-charter.md](./00-product-charter.md), [03-api-specification.md](./03-api-specification.md) |

This glossary defines **canonical terms** for all project documentation and code. If a term is used elsewhere with a different meaning, update that document — do not introduce synonyms without adding them here.

**Certainty labels used in definitions:**

- **Decided** — agreed direction; may still need implementation validation
- **Proposed** — working definition; subject to API spec review
- **Open** — not yet resolved; see [09-open-questions.md](./09-open-questions.md)

---

## A

### Access token

A short-lived credential issued by the **developer's backend** that proves the user is authenticated for API requests.

| Attribute | Value |
|-----------|-------|
| Issued by | Developer backend (out of scope for this library) |
| Stored by | Auth runtime via **Token Storage** adapter |
| Transmitted by | Developer HTTP client (V1: manual; V2: optional axios/fetch wrappers) |
| Status | **Decided**; expiry via JWT `exp` + override per [Q-06](./09-open-questions.md#q-06) |

---

### Adapter

A concrete implementation of a **Port** for a specific platform or provider.

Examples:

- `KeychainStorage` — implements `TokenStorage` using `react-native-keychain`
- `SupabaseAuthAdapter` — future (V4); **Proposed**

| Status | **Decided** pattern — see [ADR-003](./adr/003-storage-adapter-keychain.md) |

---

### Auth runtime

The client-side library (`react-native-auth-runtime`) that manages session lifecycle: storage, restore, refresh orchestration, and React state exposure.

Not an identity provider. Not a backend.

| Status | **Decided** |

---

### Authenticated (`isAuthenticated`)

**Decided (V1):** Configurable via `requireUser` (default `false`).

`isAuthenticated === true` when session is `authenticated`, `loading === false`, access token not expired, and (if `requireUser`) `user !== null`.

See [03-api-specification.md §4.1](./03-api-specification.md#41-isauthenticated-q-02--resolved).

| Status | **Decided** — [Q-02](./09-open-questions.md#q-02) resolved |

---

## B

### Backend-agnostic

The core runtime does not assume a specific auth provider or API shape beyond the **developer-provided callbacks** (`login`, `refresh`, `logout`, `getCurrentUser`).

Provider-specific SDKs belong in optional adapters (V4+).

| Status | **Decided** |

---

### BYO backend (Bring Your Own Backend)

Marketing shorthand for backend-agnostic design. Developer keeps their existing login/refresh/logout/user endpoints.

| Status | **Decided** |

---

## C

### Cold start

App process launched from a terminated state (not foreground resume). Triggers **session restore**.

| Status | **Decided** |

---

### Credentials

Input passed to the developer's `login()` function (e.g. email/password, username/password, custom fields).

The runtime does **not** define credential shape — developer types own their contract.

| Status | **Decided** |

---

## D

### Developer-provided callbacks

Functions the developer implements that call their backend:

| Callback | Purpose | Status |
|----------|---------|--------|
| `login(credentials)` | Exchange credentials for tokens (+ optional user) | **Proposed** signature |
| `refresh(refreshToken)` | Exchange refresh token for new access token | **Proposed** signature |
| `logout()` | Invalidate session server-side (optional) + local cleanup trigger | **Proposed** signature |
| `getCurrentUser()` | Fetch current user profile using valid access token | **Proposed** signature |

Exact return types and error behavior: [03-api-specification.md](./03-api-specification.md) *(not yet written)*.

---

## L

### Loading (`loading`)

**Proposed definition (V1):**

`loading === true` while the runtime is performing an indeterminate auth operation the UI typically blocks on:

- Initial **session restore** (`restoring` phase)
- Active `login()` call initiated through runtime

**Open:** Whether refresh-in-progress sets `loading` ([Q-03](./09-open-questions.md#q-03)).

| Status | **Proposed** |

---

## P

### Port

A TypeScript interface defining a capability boundary. Core logic depends on ports, not concrete libraries.

| Port (planned) | Purpose | Version |
|----------------|---------|---------|
| `TokenStorage` | Persist tokens securely | V1 |
| `HttpClient` | Attach token, intercept 401 | V2 — **Proposed** |
| `NavigationGuard` | Route protection | V3 — **Proposed** |

| Status | **Decided** for `TokenStorage`; others **Proposed** |

---

## R

### Refresh token

A longer-lived credential used to obtain a new **access token** without re-entering credentials.

| Attribute | Value |
|-----------|-------|
| Required for V1? | **Optional** — see [Q-04](./09-open-questions.md#q-04) resolved |
| Stored by | Same **Token Storage** adapter as access token (separate keys) |
| Rotated on refresh? | **Open** — see [Q-01](./09-open-questions.md#q-01) |

---

### Refresh engine

Core module responsible for:

1. Detecting expired / invalid access token (via 401 or expiry — **Open** [Q-06](./09-open-questions.md#q-06))
2. Ensuring **single-flight refresh**
3. Queuing concurrent callers
4. Retrying or failing queued operations

| Status | **Decided** as V1 scope; implementation **Proposed** |

---

### Request queue

In-memory queue of operations waiting for an in-flight **refresh** to complete. Prevents duplicate refresh calls.

| Status | **Decided** as V1 differentiator |

---

### Session

The app's authenticated context: tokens + user identity + derived auth state.

A session exists client-side even though the backend owns authoritative auth state.

| Status | **Decided** |

---

### Session restore

Process on **cold start**:

```
App launch
  → Read tokens from Token Storage
  → If access token valid (or refreshable)
       → Restore user (getCurrentUser and/or cached user)
  → Transition to authenticated | unauthenticated | error
```

Exact branching on expired access token: **Open** ([Q-06](./09-open-questions.md#q-06)).

| Status | **Proposed** flow |

---

### Session state machine

Canonical runtime phases:

```
uninitialized
    ↓
restoring          (cold start / session restore)
    ↓
authenticated  |  unauthenticated  |  error
```

Additional transient states during `login()` / `logout()`: **Proposed** — finalize in API spec.

| Status | **Proposed** |

---

### Single-flight refresh

Guarantee: at most **one** in-flight call to the developer's `refresh()` at a time, regardless of how many consumers detect token expiry concurrently.

**Validation:** Test [T-REF-01] — N concurrent triggers → exactly 1 `refresh()` invocation.

| Status | **Decided** requirement |

---

## T

### Token Storage (`TokenStorage` port)

Interface for reading/writing/removing token strings. Default adapter uses platform secure storage.

**Must never** default to `AsyncStorage` for token persistence.

| Status | **Decided** — see [ADR-003](./adr/003-storage-adapter-keychain.md) |

---

## U

### User

The client-side representation of the authenticated person (profile object). Shape is **defined by the developer**; runtime stores opaque `user` reference.

| Status | **Decided** concept; typing strategy **Open** ([Q-07](./09-open-questions.md#q-07)) |

---

### useAuth()

Primary React hook exposing session state and actions.

**Proposed return shape (V1):**

```typescript
{
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (credentials: Credentials) => Promise<void>;
  logout: () => Promise<void>;
  error: AuthError | null;  // Open: include in V1? Q-10
}
```

| Status | **Proposed** |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial draft |
