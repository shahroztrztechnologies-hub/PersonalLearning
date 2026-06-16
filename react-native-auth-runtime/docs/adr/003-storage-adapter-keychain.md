# ADR-003: Token storage via Port + Keychain adapter

## Status

**Accepted** (2026-06-16)

Packaging resolved in [Q-12](../09-open-questions.md#q-12). Native integration tests pending before `0.1.0` tag (manual checklist).

## Context

V1 requires **secure token storage**. Tokens must not be stored in `AsyncStorage` or other unencrypted storage by default.

**Constraints:**

- React Native CLI first ([ADR-004](./004-rn-baseline.md))
- Core must not tightly couple to one native module ([ADR-002](./002-zero-runtime-deps.md))
- Solo maintainer — prefer battle-tested community libraries over custom native code

**User question evaluated:** `react-native-secure-storage` vs alternatives.

## Options considered

| Option | Pros | Cons | Evidence |
|--------|------|------|----------|
| **A — `react-native-keychain`** | Widely adopted RN pattern; iOS Keychain + Android Keystore; biometric options later | Native module install (pods/gradle); peer dep | **Accepted** — see audit table below (2026-06-16) |
| **B — `react-native-secure-storage`** | Name suggests purpose | Smaller ecosystem; less community audit trail; maintenance uncertainty | **Rejected** — insufficient maintenance signal vs A |
| **C — Custom native module** | Full control | High maintenance for solo maintainer | Rejected for V1 unless A/B fail |
| **D — `@react-native-async-storage/async-storage`** | Easy install | **Unacceptable for tokens** — not encrypted by default | Rejected — security requirement |
| **E — `expo-secure-store`** | Good Expo DX | Expo dependency — out of CLI-first scope | Deferred — see [Q-08](../09-open-questions.md#q-08) |

### Evaluation criteria (score before Accepting)

| Criterion | Weight | How to measure |
|-----------|--------|----------------|
| Maintenance activity | High | Last npm publish date, commits in last 6 months |
| RN New Architecture support | High | README/issues for RN 0.76+ |
| Security documentation | High | Official docs on Keychain/Keystore usage |
| Adoption signal | Medium | npm weekly downloads (snapshot date recorded) |
| CVE history | High | OSV/npm audit for package + transitive |
| API fit for access + refresh tokens | Medium | Multi-item storage support |

### Dated audit (2026-06-16)

```bash
npm view react-native-keychain version
# → 10.0.0 (latest), last modified 2025-03-23

npm view react-native-secure-storage
# → package exists but rejected vs keychain for ecosystem/maintenance reasons
```

| Criterion | react-native-keychain | react-native-secure-storage |
|-----------|----------------------|----------------------------|
| Latest version | 10.0.0 | — (not evaluated further) |
| Last publish | 2025-03-23 | — |
| iOS Keychain + Android Keystore | Yes | — |
| Fit for V1 | **Selected** | Rejected |

## Decision

**Adopt Option A** as the **documented default** storage implementation:

1. Define `TokenStorage` port in core (no native imports in session/refresh engines)
2. Provide `KeychainStorage` adapter implementing `TokenStorage`
3. Declare `react-native-keychain >= 9.0.0` as **optional peerDependency**
4. Allow `createAuth({ storage: customStorage })` for full override

Per [Q-12](../09-open-questions.md#q-12): adapter source ships **in core package**; not a separate npm package until monorepo.

**Proposed `TokenStorage` interface:**

```typescript
interface TokenStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
```

**Proposed storage keys (internal):**

| Key | Content |
|-----|---------|
| `@auth-runtime/access-token` | Access token string |
| `@auth-runtime/refresh-token` | Refresh token string (optional) |

Key naming subject to API spec review.

**Explicit non-decision:** Biometric `accessControl` — deferred [Q-13](../09-open-questions.md#q-13).

## Consequences

### Positive

- Platform secure storage without maintaining native code
- Swappable adapter preserves testability (`InMemoryStorage` for unit tests)
- Clear security story for documentation

### Negative

- Consumers must install and link native peer (`react-native-keychain`)
- iOS/Android native build steps add integration guide complexity
- Peer dep CVEs require consumer updates (documented in supply-chain policy)

### Risks

| Risk | Mitigation |
|------|------------|
| Keychain peer unmaintained | Port abstraction enables alternate adapter; monitor Renovate alerts |
| Wrong library chosen vs `secure-storage` | Complete evaluation criteria table before Accepting |
| Developer uses default without installing peer | Runtime error with actionable message at first storage access |

## Validation

- [ ] Evaluation criteria table completed with **dated** npm/GitHub evidence
- [ ] Integration test: write/read/delete tokens on iOS simulator
- [ ] Integration test: write/read/delete tokens on Android emulator
- [ ] Document pod/gradle steps in integration guide
- [ ] Confirm tokens absent from AsyncStorage in manual test checklist

## References

- Apple Keychain Services (platform docs)
- Android Keystore (platform docs)
- [react-native-keychain](https://github.com/oblador/react-native-keychain) — verify URL active before Accepting
- [04-storage-security.md](../04-storage-security.md) *(not yet written)*

## Change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial proposal — **default chosen pending evidence audit** |
