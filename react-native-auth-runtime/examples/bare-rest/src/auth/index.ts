import {createAuth} from 'react-native-auth-runtime';

import {
  getJson,
  postJson,
  type AuthTokens,
  type User,
} from '../api/client';

export const auth = createAuth<User>({
  login: credentials =>
    postJson<AuthTokens>('/login', credentials as Record<string, unknown>),

  refresh: refreshToken => postJson<AuthTokens>('/refresh', {refreshToken}),

  logout: () => postJson<void>('/logout'),

  getCurrentUser: accessToken => getJson<User>('/me', accessToken),
});
