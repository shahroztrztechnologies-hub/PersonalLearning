# Roadmap — react-native-auth-runtime

| Field | Value |
|-------|--------|
| Status | **Active** |
| Last updated | 2026-06-16 |

---

## Post-milestone loop (every release)

1. Verify exit criteria (tests + manual checklist)
2. Update `CHANGELOG.md` + git tag
3. Update this doc + resolve open questions
4. Dogfood on iOS + Android
5. Pause 2–3 days for bug fixes → next milestone

---

## Milestone 1 — Month 1 · `0.1.x`

**Goal:** Secure storage, session restore, auth state, login/logout.

| Deliverable | Status |
|-------------|--------|
| Core package (`createAuth`, `AuthProvider`, `useAuth`) | Done |
| `KeychainStorage` + `TokenStorage` port | Done |
| Unit tests (T-SES, T-LOG, T-OUT, T-AUTH, T-EXP) | Done — 11 passing |
| `examples/mock-server` | Done |
| `examples/bare-rest` RN app | Done |
| `docs/06-integration-guide.md` | Done |
| Manual iOS checklist | **Pending — you** |
| Manual Android checklist | **Pending — you** |
| Tag `0.1.0` | **Pending** |

### Exit criteria

- [ ] T-SES-01, T-LOG-01, T-OUT-01 pass in CI (`yarn test`)
- [ ] Example app login works (iOS + Android)
- [ ] Cold start session restore works (iOS + Android)
- [ ] Logout clears Keychain session

### After Milestone 1

→ Start **Milestone 2** (RefreshEngine). Do not add axios or route guards yet.

---

## Milestone 2 — Month 2 · `0.4.x`–`0.5.x`

**Goal:** Single-flight refresh + request queue.

| Deliverable | Target |
|-------------|--------|
| `RefreshEngine` | `src/refresh/` |
| T-REF-01 (5×401 → 1 refresh) | CI blocker |
| Resolve Q-01 (token rotation) | API spec |
| Tag `0.5.0` | Killer feature release |

### After Milestone 2

→ Plan `@react-native-auth-runtime/axios` (V2).

---

## Milestone 3 — Month 3 · `0.7.x`

**Goal:** Docs polish + multiple examples.

| Deliverable | Target |
|-------------|--------|
| Monorepo split (if axios package ready) | ADR-001 trigger |
| GitHub public repo + CI (OSV, Renovate) | |
| 3 example integrations | REST + 2 adapter stubs |
| npm publish dry-run | |

### After Milestone 3

→ Prepare `1.0.0` API freeze.

---

## Milestone 4 — Month 4 · `1.0.0`

**Goal:** Public launch.

| Deliverable | Target |
|-------------|--------|
| API stable 4+ weeks | |
| Q-05 metrics measured | 30-min integration proof |
| npm publish | |
| Community launch | Reddit, RN Discord, Dev.to, Product Hunt |

---

## V2–V5 (post-1.0)

| Version | Focus |
|---------|--------|
| V2 | axios/fetch wrappers, `isRefreshing` |
| V3 | `AuthGuard`, React Navigation / Expo Router |
| V4 | Provider adapters (Supabase, Firebase, Cognito…) |
| V5 | Optional social/OTP helpers (BYO backend) |

---

## Manual test log (fill when running example)

| Date | Platform | Login | Restore | Logout | Tester |
|------|----------|-------|---------|--------|--------|
| | iOS Sim | | | | |
| | Android Emu | | | | |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial roadmap; Milestone 1 near-complete |
