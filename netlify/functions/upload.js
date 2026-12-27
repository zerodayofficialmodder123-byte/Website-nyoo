const { getStore } = require('@netlify/blobs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ganti-ini-di-env-netlify';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return respond(405, { error: 'POST only' });

  const h = event.headers.authorization || event.headers.Authorization;
  let payload;
  try {
    payload = jwt.verify(h.replace('Bearer ', ''), JWT_SECRET);
  } catch {
    return respond(401, { error: 'Unauthorized' });
  }

  if (!payload.isAdmin)
    return respond(403, { error: 'Hanya admin yang bisa upload' });

  const { name, filename, size, data } = JSON.parse(event.body || '{}');
  if (!name || !data) return respond(400, { error: 'Data tidak lengkap' });

  const key = `${Date.now()}-${filename.replace(/[^a-z0-9.\-_]/gi, '_')}`;
  const buffer = Buffer.from(data, 'base64');

  const fileStore = getStore('files');
  await fileStore.set(key, buffer, { metadata: { name, filename, size } });

  const metaStore = getStore('file-meta');
  await metaStore.setJSON(key, {
    key, name, filename, size,
    uploadedAt: new Date().toISOString(),
    uploadedBy: payload.username
  });

  return respond(200, { ok: true, key });
};

function respond(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  };
}
