# Integration Guide — React Native CLI

| Field | Value |
|-------|--------|
| Status | **Draft** |
| Last updated | 2026-06-16 |
| Target version | `0.1.0` |
| Related | [03-api-specification.md](./03-api-specification.md), [07-testing-strategy.md](./07-testing-strategy.md) |

---

## 1. Prerequisites

- React Native CLI app **>= 0.76** (example uses **0.84**)
- Node >= 22, Yarn
- iOS: Xcode + CocoaPods
- Android: Android Studio + SDK
- Backend or mock with **login / refresh / logout / me** endpoints

---

## 2. Install

```bash
yarn add react-native-auth-runtime react-native-keychain
```

**Local development (this repo):**

```bash
yarn add react-native-auth-runtime@file:/path/to/react-native-auth-runtime
```

### iOS native setup

```bash
cd ios && pod install && cd ..
```

### Metro (local library development)

If linking `file:../..`, merge watch folders:

```javascript
// metro.config.js
const path = require('path');
const libraryRoot = path.resolve(__dirname, '../react-native-auth-runtime');

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  watchFolders: [libraryRoot],
});
```

See `examples/bare-rest/metro.config.js` for full config.

---

## 3. Backend contract

| Endpoint | Method | Body | Success |
|----------|--------|------|---------|
| `/login` | POST | `{ email, password, ... }` | `{ accessToken, refreshToken?, user? }` |
| `/refresh` | POST | `{ refreshToken }` | `{ accessToken, refreshToken? }` |
| `/logout` | POST | — | `204` or `{}` |
| `/me` | GET | `Authorization: Bearer <accessToken>` | User JSON |

Tokens may be JWT (recommended for proactive expiry) or opaque strings.

---

## 4. Wire the runtime

```typescript
// src/auth/index.ts
import { createAuth } from 'react-native-auth-runtime';

type User = { id: string; email: string };

export const auth = createAuth<User>({
  login: credentials => fetch(/* ... */).then(r => r.json()),
  refresh: refreshToken => fetch(/* ... */).then(r => r.json()),
  logout: () => fetch(/* ... */),
  getCurrentUser: accessToken => fetch(/* ... */).then(r => r.json()),
});
```

```tsx
// App.tsx
import { AuthProvider } from 'react-native-auth-runtime';
import { auth } from './src/auth';

export default function App() {
  return (
    <AuthProvider auth={auth}>
      <RootNavigator />
    </AuthProvider>
  );
}
```

```tsx
// Screen
import { useAuth } from 'react-native-auth-runtime';

function Screen() {
  const { user, loading, isAuthenticated, login, logout, error } = useAuth<User>();

  if (loading) return <Loading />;

  // ...
}
```

---

## 5. Mock server (local testing)

```bash
cd examples/mock-server
yarn install
yarn start
# http://localhost:3001
# demo@example.com / password123
```

**API base URL by platform:**

| Platform | URL |
|----------|-----|
| iOS Simulator | `http://localhost:3001` |
| Android Emulator | `http://10.0.2.2:3001` |
| Physical device | Your machine LAN IP |

Android debug builds need cleartext HTTP enabled for local mock (see `examples/bare-rest/android/app/build.gradle`).

---

## 6. Example app

```bash
# Terminal 1 — mock API
cd examples/mock-server && yarn start

# Terminal 2 — Metro
cd examples/bare-rest && yarn start

# Terminal 3 — run app
cd examples/bare-rest && yarn ios
# or
cd examples/bare-rest && yarn android
```

---

## 7. Manual verification (Milestone 1 gate)

| # | Step | Expected |
|---|------|----------|
| 1 | Login with demo credentials | Home screen shows user |
| 2 | Kill app completely | — |
| 3 | Reopen app | Session restored without login (splash/loading → home) |
| 4 | Sign out | Login screen; re-login required |
| 5 | Inspect storage | Tokens **not** in AsyncStorage (Keychain/Keystore only) |

Record iOS + Android results in [08-roadmap.md](./08-roadmap.md).

---

## 8. Common mistakes

| Mistake | Fix |
|---------|-----|
| Tokens in AsyncStorage | Use default Keychain adapter or custom secure storage |
| Nested `AuthProvider` | Single provider at app root |
| Wrong Android API URL | Use `10.0.2.2`, not `localhost` |
| Mock server not running | Start `examples/mock-server` first |
| Missing `pod install` | Run after adding `react-native-keychain` |

---

## 9. Troubleshooting

| Symptom | Likely cause |
|---------|--------------|
| `STORAGE_PEER_MISSING` | Install `react-native-keychain` + pods |
| Restore always shows login | Expired token + no refresh; or Keychain empty after logout |
| Network request failed (Android) | Cleartext HTTP blocked or wrong host |
| `useAuth must be used within AuthProvider` | Wrap navigator inside provider |

---

## Document change log

| Date | Change |
|------|--------|
| 2026-06-16 | Initial integration guide + bare-rest example |
