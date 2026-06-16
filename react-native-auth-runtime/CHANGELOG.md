# Changelog

## 0.1.0 — 2026-06-16

### Added

- `createAuth`, `AuthProvider`, `useAuth`
- `TokenStorage` port with `KeychainStorage` and `InMemoryStorage`
- Session restore on cold start with JWT `exp` detection
- Optional refresh token support on restore
- `requireUser` option for `isAuthenticated`
- `examples/bare-rest` demo app
- `examples/mock-server` local REST API
- Integration guide and roadmap docs

### Tests

- T-SES-01, T-SES-02, T-SES-03
- T-LOG-01, T-LOG-02, T-OUT-01
- T-AUTH-01, T-AUTH-02
- T-EXP-01, T-EXP-02, T-EXP-03
