# ADR-004: React Native baseline >= 0.76

## Status

**Accepted** (2026-06-16)

CI matrix pending implementation; peer range locked in [03-api-specification.md](../03-api-specification.md).

## Context

The library must declare supported `react-native` peer dependency ranges. Too wide = untestable support burden for solo maintainer. Too narrow = excludes early adopters.

**Constraints:**

- React Native CLI (not Expo) for V1
- Solo maintainer — recommend supporting **last 2 RN minors** in CI, not all historical versions
- Dogfood app (`PersonalLearning`) currently on **RN 0.84.0** (observed 2026-06-16)

## Options considered

| Option | Pros | Cons | Evidence |
|--------|------|------|----------|
| **A — `>=0.76.0`** | Aligns with New Architecture maturity; smaller test matrix | Excludes older apps | RN 0.76 release notes — community migration trend |
| **B — `>=0.74.0`** | Wider adoption | More breakage risk; wider CI matrix | Higher maintenance cost for solo maintainer |
| **C — `>=0.84.0` only** | Matches current dogfood | Too restrictive for launch | Poor adoption |
| **D — Expo SDK-based range** | Expo-native versioning | Wrong for CLI-first V1 | Deferred |

## Decision

**Adopt Option A:**

```json
{
  "peerDependencies": {
    "react": ">=18.2.0",
    "react-native": ">=0.76.0"
  }
}
```

### Support policy (proposed)

| Policy | Value |
|--------|-------|
| **Declared minimum** | RN 0.76.0 |
| **CI tested versions** | Latest 2 stable minors (e.g. 0.83.x, 0.84.x) — update quarterly |
| **Best effort** | Versions between minimum and CI matrix may work; not guaranteed |
| **Expo** | Not tested in V1; community adapter later ([Q-08](../09-open-questions.md#q-08)) |

### React version pairing

Follow React Native's bundled React version per RN release. Peer range `react >=18.2.0` covers RN 0.76+; document that React 19 requires compatible RN version per RN release notes.

**Open:** Exact React 19 + RN 0.76 compatibility matrix — verify in CI when matrix is set up.

## Consequences

### Positive

- Test matrix manageable for solo maintainer (2 RN versions × 2 platforms = 4 integration paths)
- Positions library for current RN ecosystem
- Aligns with native module peers (keychain) modern RN support

### Negative

- Teams on RN 0.74 or below cannot use library without upgrading RN
- Must document upgrade path or version table in README

### Risks

| Risk | Mitigation |
|------|------------|
| RN 0.85 breaks peer APIs | CI on latest minor; Renovate dashboard for RN majors |
| New Architecture-only APIs in peers | Test with both architectures if peer requires — document findings |

## Validation

- [ ] CI workflow runs tests on RN 0.83 and 0.84 (or current latest two minors)
- [ ] Example app installs cleanly on iOS + Android for each CI RN version
- [ ] README badge: "Tested on RN 0.83, 0.84" with link to CI
- [ ] Peer dependency range matches actual tested compatibility (no false claims)

## References

- [React Native releases](https://github.com/facebook/react-native/releases)
- [00-product-charter.md](../00-product-charter.md) — Target users
- Observed: PersonalLearning `package.json` — `"react-native": "0.84.0"`

## Change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial proposal |
