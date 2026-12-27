const { getStore } = require('@netlify/blobs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ganti-ini-di-env-netlify';

function auth(event) {
  const h = event.headers.authorization || event.headers.Authorization;
  if (!h) return null;
  try {
    return jwt.verify(h.replace('Bearer ', ''), JWT_SECRET);
  } catch { return null; }
}

exports.handler = async (event) => {
  const payload = auth(event);
  if (!payload || !payload.isAdmin)
    return respond(403, { error: 'Admin only' });

  const store = getStore('users');
  const action = event.queryStringParameters?.action;

  if (event.httpMethod === 'GET') {
    const { blobs } = await store.list();
    const users = [];
    for (const b of blobs) {
      const u = await store.get(b.key, { type: 'json' });
      if (u) users.push({
        username: u.username,
        verified: u.verified,
        isAdmin: u.isAdmin,
        createdAt: u.createdAt
      });
    }
    return respond(200, users);
  }

  if (event.httpMethod === 'POST' && action === 'verify') {
    const { username, verified } = JSON.parse(event.body);
    const key = username.toLowerCase();
    const u = await store.get(key, { type: 'json' });
    if (!u) return respond(404, { error: 'User tidak ada' });
    u.verified = !!verified;
    await store.setJSON(key, u);
    return respond(200, { ok: true });
  }

  if (event.httpMethod === 'POST' && action === 'admin') {
    const { username, isAdmin } = JSON.parse(event.body);
    const key = username.toLowerCase();
    const u = await store.get(key, { type: 'json' });
    if (!u) return respond(404, { error: 'User tidak ada' });
    u.isAdmin = !!isAdmin;
    await store.setJSON(key, u);
    return respond(200, { ok: true });
  }

  return respond(400, { error: 'Aksi tidak valid' });
};

function respond(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  };
}
