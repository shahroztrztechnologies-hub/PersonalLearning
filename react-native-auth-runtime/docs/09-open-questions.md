# Open Questions — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Living document** |
| Last updated | 2026-06-16 |
| Owner | Solo maintainer |

---

## Summary

| Status | Count |
|--------|-------|
| Open | 7 |
| Resolved | 5 |

---

## Authentication behavior

### Q-01: Refresh token rotation {#q-01}

| Field | Value |
|-------|--------|
| Status | **Open** (proposed default documented in [03-api-specification.md](./03-api-specification.md)) |
| Impact | **High** |
| Target resolution | Before refresh engine (`0.4.0`) |

**Proposed default (not yet Accepted):**

- If `refresh()` returns `refreshToken` → overwrite stored value
- If omitted → keep existing refresh token

---

### Q-02: Definition of `isAuthenticated` {#q-02}

| Field | Value |
|-------|--------|
| Status | **Resolved** |
| Resolved | 2026-06-16 |
| Decision | Option C — `requireUser` config, **default `false`** |

**Decision:**

```typescript
isAuthenticated =
  sessionState === 'authenticated'
  && !loading
  && !error
  && !isAccessTokenExpired(accessToken)
  && (requireUser ? user !== null : true);
```

**Documented in:** [03-api-specification.md §4.1](./03-api-specification.md#41-isauthenticated-q-02--resolved)

---

### Q-03: Does refresh set `loading: true`? {#q-03}

| Field | Value |
|-------|--------|
| Status | **Open** (proposed default) |
| Proposed | No — `loading` for restore + login only; `isRefreshing` in V2 |

---

### Q-04: Are refresh tokens required? {#q-04}

| Field | Value |
|-------|--------|
| Status | **Resolved** |
| Resolved | 2026-06-16 |
| Decision | **Refresh token optional** |

**Decision:**

- `refreshToken` optional in `AuthTokens` and storage
- `refresh` callback optional in config — required only if app uses refresh tokens
- No refresh token + expired access → `unauthenticated` (no refresh attempt)

**Documented in:** [03-api-specification.md §2.3](./03-api-specification.md#23-authtokensuser), [02-system-architecture.md §4](./02-system-architecture.md#4-token-expiry-detection-q-06--resolved)

---

### Q-05: Value proposition metrics — how measured? {#q-05}

| Field | Value |
|-------|--------|
| Status | **Open** |
| Target resolution | Before public launch (Month 4) |

---

### Q-06: Access token expiry detection {#q-06}

| Field | Value |
|-------|--------|
| Status | **Resolved** |
| Resolved | 2026-06-16 |
| Decision | **JWT `exp` decode in core + optional `isTokenExpired` override** |

**Decision:**

1. If `config.isTokenExpired` provided → use it
2. Else decode JWT payload `exp` (zero-dep, no verify)
3. Opaque tokens → treat as valid until 401 (V2 HTTP) or manual handling

No `jwt-decode` package — inline Base64URL parse in `jwtDecodeExp.ts`.

**Documented in:** [03-api-specification.md §8](./03-api-specification.md#8-token-expiry-q-06--resolved), [02-system-architecture.md §4](./02-system-architecture.md#4-token-expiry-detection-q-06--resolved)

---

## API and typing

### Q-07: Generic user type {#q-07}

| Field | Value |
|-------|--------|
| Status | **Open** (proposed: yes, `createAuth<User>()`) |
| Applied in | [03-api-specification.md](./03-api-specification.md) pending formal resolve |

---

### Q-10: Expose `error` on `useAuth()` in V1? {#q-10}

| Field | Value |
|-------|--------|
| Status | **Open** (proposed: yes for restore; login throws) |
| Applied in | [03-api-specification.md §4.3](./03-api-specification.md#43-error) |

---

## Platform and distribution

### Q-08: Expo support timeline {#q-08}

| Field | Value |
|-------|--------|
| Status | **Open** |
| Proposed | V2 — separate adapter package |

---

### Q-09: npm package name availability {#q-09}

| Field | Value |
|-------|--------|
| Status | **Resolved** |
| Resolved | 2026-06-16 |
| Decision | **`react-native-auth-runtime` is available** |

**Evidence:**

```bash
$ npm view react-native-auth-runtime
npm error 404 Not Found  # package unclaimed — 2026-06-16
```

---

### Q-11: Repository hosting {#q-11}

| Field | Value |
|-------|--------|
| Status | **Open** |
| Proposed | Dedicated public GitHub repo; local folder OK until Month 3 |

---

## Security and dependencies

### Q-12: Default storage adapter bundled or peer-only? {#q-12}

| Field | Value |
|-------|--------|
| Status | **Resolved** |
| Resolved | 2026-06-16 |
| Decision | **`KeychainStorage` source in core; `react-native-keychain` optional peer** |

**Decision:**

- Adapter implementation lives in `src/storage/KeychainStorage.ts`
- Peer: `react-native-keychain >= 9.0.0` (optional if custom storage)
- Separate npm package deferred until monorepo (Month 3)

**Documented in:** [03-api-specification.md §5](./03-api-specification.md#5-tokenstorage-port), [ADR-003](./adr/003-storage-adapter-keychain.md)

---

### Q-13: Biometric protection for stored tokens {#q-13}

| Field | Value |
|-------|--------|
| Status | **Open** |
| Proposed | Defer to V2 |

---

## Resolution log

| ID | Resolved | Decision | Document |
|----|----------|----------|----------|
| Q-02 | 2026-06-16 | `requireUser` default false | [03-api-specification.md](./03-api-specification.md) |
| Q-04 | 2026-06-16 | Refresh token optional | [03-api-specification.md](./03-api-specification.md) |
| Q-06 | 2026-06-16 | JWT exp + override | [02-system-architecture.md](./02-system-architecture.md) |
| Q-09 | 2026-06-16 | Name available on npm | This doc |
| Q-12 | 2026-06-16 | Keychain in core, peer optional | [ADR-003](./adr/003-storage-adapter-keychain.md) |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial 12 open questions |
| 2026-06-16 | Resolved Q-02, Q-04, Q-06, Q-09, Q-12 |
