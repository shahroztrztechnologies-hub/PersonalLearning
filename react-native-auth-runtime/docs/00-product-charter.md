# Product Charter — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Draft** |
| Last updated | 2026-06-16 |
| Owner | Solo maintainer |
| Reviewers | — |
| Related ADRs | [ADR-001](./adr/001-monorepo-timing.md), [ADR-002](./adr/002-zero-runtime-deps.md), [ADR-003](./adr/003-storage-adapter-keychain.md), [ADR-004](./adr/004-rn-baseline.md) |
| Open questions | [Q-01](./09-open-questions.md#q-01), [Q-02](./09-open-questions.md#q-02), [Q-03](./09-open-questions.md#q-03), [Q-04](./09-open-questions.md#q-04), [Q-05](./09-open-questions.md#q-05) |

---

## 1. Problem statement

React Native teams repeatedly implement the same **client-side authentication lifecycle** for every project:

- Auth context / session provider
- Secure token storage
- Token refresh orchestration
- Session restore on cold start
- Logout and state cleanup
- (Later) HTTP client integration and route guards

The **backend** varies (custom REST, Firebase, Supabase, Cognito, etc.). The **frontend session lifecycle** does not.

### Observed pain (documented, not yet user-validated)

| Pain | Description | Evidence status |
|------|-------------|-----------------|
| Integration time | Teams report **3–5 days** wiring auth boilerplate per greenfield app | **Anecdotal** — needs validation via timed integration walkthrough ([Q-05](./09-open-questions.md#q-05)) |
| Refresh races | Multiple concurrent `401` responses can trigger **multiple refresh calls**, causing token invalidation and flaky sessions | **Engineering consensus** — test spec [T-REF-01](./07-testing-strategy.md) *(not yet written)* will prove fix |
| Insecure defaults | Tokens stored in `AsyncStorage` or plain storage | **Documented anti-pattern** — see [04-storage-security.md](./04-storage-security.md) *(not yet written)* |
| Duplicated LOC | Auth infrastructure often reaches **500–1000 lines** per app | **Target metric** — measurement method not yet defined ([Q-05](./09-open-questions.md#q-05)) |

---

## 2. Product vision

**react-native-auth-runtime** is a **backend-agnostic React Native authentication runtime** focused on **session management** — not identity provision.

Think:

| Category | Analog |
|----------|--------|
| Data fetching | React Query |
| Client state | Zustand |
| **Session management** | **react-native-auth-runtime** |

### One-line positioning

> Session management and authentication runtime for React Native — bring your own backend.

### Website headline (proposed)

**Headline:** Stop rewriting auth infrastructure in every React Native project.

**Subheadline:** Secure storage, session restore, token refresh, and optional HTTP/navigation integrations — all with your existing backend.

| Field | Status |
|-------|--------|
| Headline | **Proposed** — not user-tested |
| Subheadline | **Proposed** |

---

## 3. Target users

### Primary personas (V1)

| Persona | Needs | Why this product |
|---------|-------|------------------|
| **Freelance RN developer** | Fast integration, minimal config, works with client's existing API | Reduces billable setup time |
| **Startup RN developer** | Secure defaults, handles refresh edge cases, MIT license | Avoids re-solving solved problems |
| **Small agency** | Repeatable auth layer across client projects | Consistent patterns, less review surface |

### Anti-personas (V1 — explicitly not optimizing for)

| Anti-persona | Reason |
|--------------|--------|
| Enterprise buyer seeking an IdP | We do not provide identity infrastructure |
| Team needing hosted auth | Use Auth0, Clerk, Firebase Auth, Supabase Auth |
| Expo-first team (V1) | Initial target is **React Native CLI** ([ADR-004](./adr/004-rn-baseline.md)); Expo adapter is **future** ([Q-08](./09-open-questions.md#q-08)) |
| Backend engineer | No server-side components |

---

## 4. What we are building

A **client-side runtime** that orchestrates:

1. Secure token persistence (via pluggable storage adapters)
2. Session restore on app launch
3. Auth state exposed through React hooks
4. Login and logout flows (developer provides API callbacks)
5. **Token refresh orchestration** with single-flight deduplication and request queuing

### Developer contract (high level)

Developer already has:

```
Backend
  ├── Login API
  ├── Refresh API
  ├── Logout API
  └── Current User API
```

We provide:

```
React Native App
  └── Auth Runtime
        └── Developer APIs (createAuth, AuthProvider, useAuth)
```

### Proposed developer experience (V1)

```typescript
const auth = createAuth({
  login,
  refresh,
  logout,
  getCurrentUser,
});

<AuthProvider auth={auth}>
  <App />
</AuthProvider>

const { user, loading, isAuthenticated, login, logout } = useAuth();
```

| Field | Status |
|-------|--------|
| API shape | **Proposed** — finalize in [03-api-specification.md](./03-api-specification.md) *(not yet written)* |

---

## 5. What we are NOT building

### Not a competitor to

- Auth0
- Firebase Auth (as a platform)
- Supabase Auth (as a platform)
- Clerk
- Any OAuth / identity provider

### Not handling (backend territory)

| Concern | Owner |
|---------|-------|
| Password hashing | Backend |
| JWT / token generation | Backend |
| OAuth authorization servers | Backend |
| User databases | Backend |
| Email verification infrastructure | Backend |
| MFA infrastructure | Backend |

### Not in V1 scope

| Feature | Planned version | Status |
|---------|-----------------|--------|
| Axios integration (`authAxios`) | V2 | **Proposed** |
| Fetch wrapper (`authFetch`) | V2 | **Proposed** |
| Route guards (`AuthGuard`, `GuestGuard`) | V3 | **Proposed** |
| React Navigation / Expo Router integration | V3 | **Proposed** |
| Provider adapters (Firebase, Supabase, Cognito, Clerk) | V4 | **Proposed** |
| Social login helpers (Google, Apple, OTP, magic links) | V5 | **Proposed** |

---

## 6. MVP scope (V1)

V1 solves **only** the following. Everything else is out of scope until listed in [08-roadmap.md](./08-roadmap.md) *(not yet written)*.

| # | Capability | Description | Exit criterion |
|---|------------|-------------|----------------|
| 1 | **Secure token storage** | Tokens stored via storage adapter; default targets iOS Keychain / Android Keystore | Never writes tokens to `AsyncStorage`; adapter integration test passes on iOS + Android |
| 2 | **Session restore** | On launch: read token → validate session → restore user | Cold-start test [T-SES-01] passes *(spec pending)* |
| 3 | **Auth state** | `user`, `loading`, `isAuthenticated` via `useAuth()` | Documented state machine matches runtime behavior |
| 4 | **Login** | Developer provides `login(credentials)`; runtime updates state + storage | Integration guide walkthrough completes |
| 5 | **Logout** | Clears tokens, user, and optional cache hooks | Storage empty after logout; in-memory state cleared |
| 6 | **Refresh tokens** | Single-flight refresh; queue concurrent failures; retry | [T-REF-01] — exactly 1 refresh on N concurrent 401s *(spec pending)* |

### V1 differentiator

The primary engineering value is **not login UI**. It is **refresh orchestration**:

```
Bad:  5 requests → 401 → 5 refresh calls
Good: 5 requests → 401 → 1 refresh call → queue → retry all 5
```

---

## 7. Value proposition and success metrics

### Value proposition (target)

| Today (without library) | With library (target) |
|-------------------------|------------------------|
| 3–5 days auth wiring | ~30 minutes setup |
| 500–1000 LOC auth infrastructure | ~20 lines setup + backend callbacks |

| Metric | Status |
|--------|--------|
| 30-minute integration | **Target** — not yet measured ([Q-05](./09-open-questions.md#q-05)) |
| 20-line setup | **Target** — depends on final API surface |
| 500–1000 LOC replacement | **Target** — needs baseline definition |

### Success metrics (ranked)

| Priority | Metric | Why |
|----------|--------|-----|
| 1 | Developer can replace auth boilerplate with minimal setup | Core product promise |
| 2 | Refresh queue correctness under concurrency | Technical differentiator |
| 3 | Session restore reliability on cold start | Daily-use reliability |
| 4 | Clear security defaults (no insecure storage) | Trust |
| 5 | GitHub stars / npm downloads | **Not** primary success metrics for V1 |

---

## 8. Open source strategy

| Field | Value | Status |
|-------|-------|--------|
| License | MIT | **Decided** |
| Revenue model (V1) | None — adoption first | **Decided** |
| Repository | Dedicated public repo (separate from dogfood apps) | **Proposed** — see [ADR-001](./adr/001-monorepo-timing.md) |
| Package name | `react-native-auth-runtime` | **Proposed** — verify npm availability ([Q-09](./09-open-questions.md#q-09)) |

---

## 9. Competitive landscape

*Requires validation before marking Accepted. Links and download stats should be refreshed at implementation time.*

| Approach | Pros | Cons | Relevance |
|----------|------|------|-----------|
| Roll your own | Full control | High cost, easy to get refresh/storage wrong | Primary alternative |
| Auth0 / Clerk RN SDK | Complete auth platform | Vendor lock-in, not BYO backend for custom APIs | Different category |
| Supabase JS client | Fast if using Supabase | Coupled to Supabase | Future adapter candidate (V4) |
| Firebase Auth SDK | Fast if using Firebase | Coupled to Firebase | Future adapter candidate (V4) |
| Generic RN auth tutorials | Free | No maintenance, inconsistent quality | Indirect competitor |

**Action:** Before public launch, complete a dated competitor survey with npm/GitHub links and add to this section.

| Field | Status |
|-------|--------|
| Competitive table | **Draft** — incomplete evidence |

---

## 10. Release and roadmap alignment

| Milestone | Focus | Version range (proposed) |
|-----------|-------|--------------------------|
| Month 1 | Provider, hooks, storage, session restore | `0.1.x` – `0.3.x` |
| Month 2 | Refresh engine + retry queue | `0.4.x` – `0.6.x` |
| Month 3 | Documentation + examples | `0.7.x` |
| Month 4 | Public launch | `1.0.0` when API stable |

| Field | Status |
|-------|--------|
| Milestone plan | **Proposed** — see [08-roadmap.md](./08-roadmap.md) *(not yet written)* |
| `1.0.0` gate | API stable + T-REF-01 passing + integration guide verified on iOS/Android | **Proposed** |

---

## 11. Constraints

| Constraint | Implication |
|------------|-------------|
| Solo maintainer | Milestone releases; narrow RN support window; minimal dependency surface |
| React Native CLI first | No Expo-specific APIs in V1 core |
| MIT OSS | Fast adoption; no paid support obligation in V1 |
| Backend-agnostic | All provider-specific logic lives in adapters (V4+), not core |

---

## 12. Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial draft |
