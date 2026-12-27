const { getStore } = require('@netlify/blobs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ganti-ini-di-env-netlify';

function auth(event) {
  const h = event.headers.authorization || event.headers.Authorization;
  if (!h) return null;
  try { return jwt.verify(h.replace('Bearer ', ''), JWT_SECRET); }
  catch { return null; }
}

exports.handler = async (event) => {
  const store = getStore('settings');
  const action = event.queryStringParameters?.action;
  const type = event.queryStringParameters?.type;

  if (event.httpMethod === 'GET') {
    if (type === 'socials') {
      const socials = (await store.get('socials', { type: 'json' })) || [];
      return respond(200, { socials });
    }
    const text = (await store.get('announcement')) || '';
    return respond(200, { text });
  }

  if (event.httpMethod === 'POST') {
    const p = auth(event);
    if (!p || !p.isAdmin) return respond(403, { error: 'Admin only' });
    const body = JSON.parse(event.body || '{}');
    if (action === 'set') {
      await store.set('announcement', body.text || '');
      return respond(200, { ok: true });
    }
    if (action === 'socials') {
      await store.setJSON('socials', body.socials || []);
      return respond(200, { ok: true });
    }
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
