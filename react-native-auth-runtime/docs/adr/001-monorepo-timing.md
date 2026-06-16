# ADR-001: Single package first, monorepo at Month 3

## Status

**Accepted** (2026-06-16)

Example app count pending ([Q-11](../09-open-questions.md#q-11)); trigger criteria unchanged.

## Context

`react-native-auth-runtime` will ship as an open-source npm library with optional future packages (axios integration, provider adapters, examples).

**Constraints:**

- Solo maintainer
- Milestone-based release cadence (Month 1–4 roadmap)
- Minimize release coordination and CI complexity early

**Question:** Start as a single npm package or a monorepo from day one?

## Options considered

| Option | Pros | Cons | Evidence |
|--------|------|------|----------|
| **A — Single package (V1–V2)** | One release pipeline, one semver stream, lowest cognitive load | Examples and optional packages coupled or live outside repo | Common pattern for early OSS libraries; Turborepo/pnpm add setup cost |
| **B — Monorepo from day one** | Clean separation of core/axios/examples from start | Overhead before second publishable package exists | Justified when ≥2 packages release in lockstep |
| **C — Multiple repos** | Hard isolation | Cross-repo versioning pain; bad for solo maintainer | Not recommended |

## Decision

**Adopt Option A:** ship `react-native-auth-runtime` as a **single package** through Month 2 (refresh engine).

**Migrate to monorepo (Option B)** when **both** are true:

1. At least one **additional publishable package** exists (e.g. `@react-native-auth-runtime/axios`), **and**
2. At least **two example apps** must stay version-synced with core (e.g. bare REST + Supabase)

**Proposed monorepo layout (Month 3+):**

```
packages/
  core/                 # react-native-auth-runtime
  axios/                # @react-native-auth-runtime/axios
examples/
  bare-rest/
  supabase/
```

**Proposed tooling (Month 3+):** pnpm workspaces + Turborepo.

| Item | Status |
|------|--------|
| Single package now | **Proposed** |
| Monorepo trigger criteria | **Proposed** |
| pnpm + turbo | **Proposed** — validate DX before committing |

## Consequences

### Positive

- Faster Month 1 delivery (Provider, storage, session restore)
- One npm install story for early adopters
- Simpler Renovate/SCA configuration initially

### Negative

- Axios integration (V2) may temporarily live in core or as subpath export until split — risk of API clutter
- Example apps may live in separate repo briefly before monorepo migration

### Risks

| Risk | Mitigation |
|------|------------|
| Late monorepo migration is painful | Enforce `ports/` and `adapters/` folder boundaries in single package from day one |
| Core package grows too large | Split at V2 axios milestone regardless of examples count |

## Validation

- [ ] Month 1 package publishes from single `package.json`
- [ ] Internal folder structure (`core/`, `adapters/`) documented so extraction is mechanical
- [ ] Re-evaluate at Month 3 milestone against trigger criteria

## References

- [00-product-charter.md](../00-product-charter.md) — Release alignment
- [09-open-questions.md](../09-open-questions.md) — Q-11 repository hosting

## Change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial proposal |
