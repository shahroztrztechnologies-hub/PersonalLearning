# Architecture Decision Records (ADRs)

| Field | Value |
|-------|--------|
| Status | **Active** |
| Last updated | 2026-06-16 |

## Purpose

ADRs record **significant architectural decisions** with context, options considered, evidence, and consequences. They prevent assumption drift across documentation and code.

## Status definitions

| Status | Meaning |
|--------|---------|
| **Proposed** | Direction chosen; pending validation or implementation |
| **Accepted** | Validated and reflected in code/docs |
| **Superseded** | Replaced by a newer ADR |
| **Rejected** | Option considered and explicitly not chosen (may live in "Options considered" sections) |

## Index

| ADR | Title | Status |
|-----|-------|--------|
| [001](./001-monorepo-timing.md) | Single package first, monorepo at Month 3 | **Accepted** |
| [002](./002-zero-runtime-deps.md) | Zero runtime dependencies in core | **Accepted** |
| [003](./003-storage-adapter-keychain.md) | Token storage via Port + Keychain adapter | **Accepted** |
| [004](./004-rn-baseline.md) | React Native baseline >= 0.76 | **Accepted** |

## Template

When adding ADR-005+, copy this structure:

```markdown
# ADR-NNN: Title

## Status
Proposed | Accepted | Superseded by ADR-XXX

## Context
...

## Options considered
| Option | Pros | Cons | Evidence |
|--------|------|------|----------|

## Decision
...

## Consequences
...

## Validation
...

## References
...
```

## Related

- [09-open-questions.md](../09-open-questions.md)
- [05-dependency-and-supply-chain.md](../05-dependency-and-supply-chain.md) *(not yet written)*
