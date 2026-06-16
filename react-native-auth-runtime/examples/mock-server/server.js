const express = require('express');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

const users = new Map([
  [
    'demo@example.com',
    {
      id: 'user-1',
      email: 'demo@example.com',
      password: 'password123',
    },
  ],
]);

const refreshToAccess = new Map();
const accessToUser = new Map();

function issueTokens(user) {
  const accessToken = `access.${user.id}.${Date.now()}`;
  const refreshToken = `refresh.${user.id}.${Date.now()}`;
  refreshToAccess.set(refreshToken, accessToken);
  accessToUser.set(accessToken, user.id);
  return { accessToken, refreshToken, user: { id: user.id, email: user.email } };
}

app.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const user = users.get(email);

  if (!user || user.password !== password) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  return res.json(issueTokens(user));
});

app.post('/refresh', (req, res) => {
  const { refreshToken } = req.body ?? {};
  const accessToken = refreshToAccess.get(refreshToken);

  if (!accessToken) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }

  const userId = accessToUser.get(accessToken);
  const user = [...users.values()].find(u => u.id === userId);

  if (!user) {
    return res.status(401).json({ message: 'User not found' });
  }

  const next = issueTokens(user);
  refreshToAccess.delete(refreshToken);
  return res.json({
    accessToken: next.accessToken,
    refreshToken: next.refreshToken,
  });
});

app.post('/logout', (_req, res) => {
  res.status(204).send();
});

app.get('/me', (req, res) => {
  const header = req.headers.authorization ?? '';
  const accessToken = header.replace(/^Bearer\s+/i, '');
  const userId = accessToUser.get(accessToken);

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = [...users.values()].find(u => u.id === userId);
  return res.json({ id: user.id, email: user.email });
});

app.listen(PORT, () => {
  console.log(`Mock auth server listening on http://localhost:${PORT}`);
  console.log('Demo user: demo@example.com / password123');
});
