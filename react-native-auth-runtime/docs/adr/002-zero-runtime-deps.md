# ADR-002: Zero runtime dependencies in core

## Status

**Accepted** (2026-06-16)

JWT `exp` decode implemented as zero-dep inline util per [Q-06](../09-open-questions.md#q-06) — no runtime deps added.

## Context

As an authentication runtime library, **supply-chain risk is magnified**:

- Consumers trust us with token lifecycle
- Transitive dependency CVEs become our reputation problem
- React Native libraries already suffer from dependency hell

**Goal:** A reviewer can audit the full dependency tree of `react-native-auth-runtime` in minutes.

## Options considered

| Option | Pros | Cons | Evidence |
|--------|------|------|----------|
| **A — Zero runtime deps** | Minimal attack surface; clear CVE ownership; small bundle | Must implement refresh queue, state machine ourselves | Zustand/React Query aren't needed for scope |
| **B — State library (e.g. Zustand)** | Familiar patterns | Extra peer/transitive dep; duplicates Context API | Not required for session scope |
| **C — Utility deps (lodash, jwt-decode)** | Faster implementation | CVE surface; jwt-decode may be justified | See Q-06 |
| **D — Bundle axios in core** | One install | Wrong coupling; axios CVEs become our problem | Violates BYO HTTP client principle |

## Decision

**Adopt Option A** for `react-native-auth-runtime` core:

```json
{
  "dependencies": {},
  "peerDependencies": {
    "react": ">=18.2.0",
    "react-native": ">=0.76.0"
  }
}
```

**Optional peers** (not required for core operation):

- `react-native-keychain` — for default secure storage adapter ([ADR-003](./003-storage-adapter-keychain.md))

**HTTP clients, navigation, provider SDKs:** never core runtime deps — optional packages or peers ([ADR-001](./001-monorepo-timing.md)).

### Exception process

A runtime dependency may be added only if **all** apply:

1. Documented in a new ADR with security review
2. No reasonable zero-dep implementation
3. Added to SCA allowlist and CI scanning
4. Major version pinned with Renovate dashboard approval

**Open exception candidate:** JWT payload decode (no verify) for proactive expiry — see [Q-06](../09-open-questions.md#q-06). Prefer ~10 lines of Base64URL decode in core over `jwt-decode` package unless maintenance burden proves high.

## Consequences

### Positive

- Clear [CVE tier 3 policy](../05-dependency-and-supply-chain.md) *(not yet written)*: peer dep CVEs owned by consumer
- Smaller legal/license review surface (MIT-only deps in dev)
- Aligns with "session runtime" positioning vs framework

### Negative

- Implement refresh queue, mutex, and state machine manually
- No "batteries included" HTTP client in core (deferred to V2 package)

### Risks

| Risk | Mitigation |
|------|------------|
| Reinventing buggy concurrency primitives | Mandatory test T-REF-01; property-style tests for queue |
| Developers expect axios included | Clear README "not included" + V2 package |

## Validation

- [ ] Published `package.json` has `"dependencies": {}`
- [ ] CI fails if runtime dependency added without ADR
- [ ] `license-checker` on devDependencies only in CI
- [ ] Socket.dev or OSV-Scanner green on release tags

## References

- [09-open-questions.md](../09-open-questions.md) — Q-06, Q-12
- OpenSSF Best Practices — minimize dependencies (guidance, not mandatory cert for V1)

## Change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial proposal |
