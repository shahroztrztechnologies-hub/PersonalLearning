# Testing Strategy — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Draft** |
| Last updated | 2026-06-16 |
| Related | [02-system-architecture.md](./02-system-architecture.md), [03-api-specification.md](./03-api-specification.md) |
| Test runner | Jest |
| Build tool | react-native-builder-bob |

---

## 1. Testing pyramid

```
        ┌─────────────┐
        │  Manual E2E │  iOS + Android sim (example app)
        ├─────────────┤
        │ Integration │  SessionEngine + InMemoryStorage + mock callbacks
        ├─────────────┤
        │    Unit     │  RefreshEngine, jwtDecodeExp, state machine
        └─────────────┘
```

| Layer | Location | CI |
|-------|----------|-----|
| Unit | `src/**/*.test.ts` | Every PR |
| Integration | `src/session/*.integration.test.ts` | Every PR |
| E2E manual | `examples/bare-rest` checklist | Before release |
| Native storage | KeychainStorage device/sim | Before `0.1.0` |

---

## 2. Tooling

```json
{
  "devDependencies": {
    "jest": "^29.7.0",
    "@types/jest": "^29.5.0",
    "react-test-renderer": "match react peer",
    "@testing-library/react-native": "^12.x"
  }
}
```

- **Unit/integration:** Node environment (no native modules)
- **Provider/hooks:** `@testing-library/react-native`
- **KeychainStorage:** tested manually + optional detox later (not V1 CI blocker)

### Mock backend

Use in-memory mock server for example app and integration tests:

| Endpoint | Method | Response |
|----------|--------|----------|
| `/login` | POST | `{ accessToken, refreshToken, user }` |
| `/refresh` | POST | `{ accessToken, refreshToken? }` |
| `/logout` | POST | `204` |
| `/me` | GET | `{ id, email }` |

Implementation: **`examples/mock-server`** — tiny Express or MSW. No external dependency for unit tests.

---

## 3. Mandatory test scenarios

### 3.1 Session restore

#### T-SES-01 — Valid access token restores user

| Step | Action | Expected |
|------|--------|----------|
| 1 | Seed storage with valid JWT + mock user callback | — |
| 2 | `restoreSession()` | State → `authenticated` |
| 3 | `getCurrentUser` called once | user populated |
| 4 | `loading` false, `isAuthenticated` true | — |

#### T-SES-02 — Expired token, no refresh token

| Step | Action | Expected |
|------|--------|----------|
| 1 | Seed expired access token, no refresh | — |
| 2 | `restoreSession()` | State → `unauthenticated` |
| 3 | Storage cleared or tokens ignored | — |

#### T-SES-03 — Expired token + refresh succeeds (V1 restore path)

| Step | Action | Expected |
|------|--------|----------|
| 1 | Seed expired access + valid refresh | — |
| 2 | Mock `refresh` returns new tokens | — |
| 3 | `restoreSession()` | `authenticated`, new access token stored |

---

### 3.2 Login / logout

#### T-LOG-01 — Login persists tokens and sets user

#### T-LOG-02 — Login throws on backend failure; remains unauthenticated

#### T-OUT-01 — Logout clears storage and user even if backend logout throws

---

### 3.3 `isAuthenticated` ([Q-02](./09-open-questions.md#q-02))

#### T-AUTH-01 — `requireUser: false`, token valid, user null → `isAuthenticated: true`

#### T-AUTH-02 — `requireUser: true`, token valid, user null → `isAuthenticated: false`

---

### 3.4 Token expiry ([Q-06](./09-open-questions.md#q-06))

#### T-EXP-01 — JWT with past `exp` → expired

#### T-EXP-02 — Opaque string token → not expired (no exp claim)

#### T-EXP-03 — Custom `isTokenExpired` override wins over JWT parse

---

### 3.5 Refresh engine (V2 — **release blocker for `0.5.0`**)

#### T-REF-01 — N concurrent 401s → exactly 1 refresh call

```typescript
it('T-REF-01: single-flight refresh', async () => {
  const refreshMock = jest.fn().mockResolvedValue({ accessToken: 'new' });
  const engine = new RefreshEngine({ refresh: refreshMock, storage });

  await Promise.all([
    engine.on401(retryFn),
    engine.on401(retryFn),
    engine.on401(retryFn),
    engine.on401(retryFn),
    engine.on401(retryFn),
  ]);

  expect(refreshMock).toHaveBeenCalledTimes(1);
});
```

#### T-REF-02 — Refresh failure → unauthenticated + storage cleared

#### T-REF-03 — Logout during refresh → queue rejected, storage cleared

#### T-REF-04 — Refresh token rotation — new refresh token persisted when returned

#### T-REF-05 — Refresh token omitted in response — old refresh token retained

---

## 4. Coverage targets

| Module | Target | Rationale |
|--------|--------|-----------|
| `session/SessionEngine` | ≥ 90% | Core correctness |
| `refresh/RefreshEngine` | ≥ 95% | Differentiator |
| `session/jwtDecodeExp` | 100% | Small, critical |
| `storage/KeychainStorage` | Manual only (V1) | Native module |
| `provider/` | ≥ 80% | Hook wiring |

---

## 5. CI matrix (when GitHub Actions added)

| Job | Node | RN | Platform |
|-----|------|-----|----------|
| unit | 22 | n/a | ubuntu |
| typecheck | 22 | n/a | ubuntu |
| example-build | 22 | 0.84 | macos (ios) + ubuntu (android) |

RN versions tested: **latest 2 minors** per [ADR-004](./adr/004-rn-baseline.md).

---

## 6. Manual checklist (before `0.1.0` tag)

- [ ] iOS sim: login → kill app → reopen → session restored
- [ ] Android emu: same as iOS
- [ ] Logout clears Keychain (verify via re-login required)
- [ ] App runs without `react-native-keychain` when custom `InMemoryStorage` passed (dev test)
- [ ] No tokens in Metro logs

---

## 7. Release gates

| Version | Required tests |
|---------|----------------|
| `0.1.0` | T-SES-*, T-LOG-*, T-OUT-*, T-AUTH-*, T-EXP-* + manual checklist |
| `0.5.0` | All above + T-REF-* |
| `1.0.0` | Full suite green 4 weeks; example app on iOS + Android |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial test strategy |
