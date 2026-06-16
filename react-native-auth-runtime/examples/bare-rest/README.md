# bare-rest example

React Native CLI app demonstrating `react-native-auth-runtime` with the local mock REST API.

## Quick start

```bash
# Terminal 1 — API (from this directory's parent)
cd ../mock-server && yarn install && yarn start

# Terminal 2 — Metro
yarn install
cd ios && pod install && cd ..
yarn start

# Terminal 3 — Run
yarn ios
# or
yarn android
```

**Credentials:** `demo@example.com` / `password123`

## Verify Milestone 1

1. Sign in → home screen shows user
2. Kill app → reopen → session restored (loading → home)
3. Sign out → login screen

Log results in [docs/08-roadmap.md](../../docs/08-roadmap.md).

## Notes

- Links library via `"react-native-auth-runtime": "file:../.."`
- iOS uses `http://localhost:3001`
- Android emulator uses `http://10.0.2.2:3001`
