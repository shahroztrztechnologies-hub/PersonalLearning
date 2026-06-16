# react-native-auth-runtime

Backend-agnostic **session management runtime** for React Native CLI. Bring your own login, refresh, logout, and user APIs.

## Status

| Area | Status |
|------|--------|
| Product charter | Draft |
| Architecture / API / tests | Draft — design lock complete |
| ADRs 001–004 | Accepted |
| Implementation | **0.1.0** — core + example app (manual device test pending) |
| npm publish | Not started (`react-native-auth-runtime` name available) |

## Run the demo

```bash
# Terminal 1 — mock API
cd examples/mock-server && yarn start

# Terminal 2 — Metro
cd examples/bare-rest && yarn start

# Terminal 3 — app
cd examples/bare-rest && yarn ios   # or yarn android
```

Credentials: `demo@example.com` / `password123`

## Documentation

| Doc | Purpose |
|-----|---------|
| [docs/06-integration-guide.md](./docs/06-integration-guide.md) | RN CLI setup |
| [docs/08-roadmap.md](./docs/08-roadmap.md) | Milestones + manual test log |
| [examples/bare-rest/](./examples/bare-rest/) | Demo app |
| [docs/adr/](./docs/adr/) | Architecture decisions |

## Development

```bash
yarn install
yarn test
yarn build
```

## Quickstart

```typescript
const auth = createAuth({
  login,
  refresh,
  logout,
  getCurrentUser,
});

export default function App() {
  return (
    <AuthProvider auth={auth}>
      <RootNavigator />
    </AuthProvider>
  );
}
```

## License

MIT — see [LICENSE](./LICENSE)
