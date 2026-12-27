const { getStore } = require('@netlify/blobs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ganti-ini-di-env-netlify';

exports.handler = async (event) => {
  const action = event.queryStringParameters?.action;

  if (event.httpMethod === 'POST' && action === 'register') {
    const { username, password } = JSON.parse(event.body || '{}');
    if (!username || !password || password.length < 6)
      return respond(400, { error: 'Username & password (min 6) wajib diisi' });

    const store = getStore('users');
    const key = username.toLowerCase();
    if (await store.get(key))
      return respond(400, { error: 'Username sudah dipakai' });

    const hash = await bcrypt.hash(password, 10);
    const user = {
      username,
      password: hash,
      verified: false,
      isAdmin: false,
      createdAt: new Date().toISOString()
    };
    await store.setJSON(key, user);
    return respond(200, { ok: true });
  }

  if (event.httpMethod === 'POST' && action === 'login') {
    const { username, password } = JSON.parse(event.body || '{}');
    const store = getStore('users');
    const user = await store.get(username?.toLowerCase(), { type: 'json' });
    if (!user) return respond(401, { error: 'User tidak ditemukan' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return respond(401, { error: 'Password salah' });

    const token = jwt.sign(
      { username: user.username, isAdmin: user.isAdmin, verified: user.verified },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    return respond(200, {
      token,
      user: { username: user.username, isAdmin: user.isAdmin, verified: user.verified }
    });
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
