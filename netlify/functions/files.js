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
  const metaStore = getStore('file-meta');
  const fileStore = getStore('files');

  if (event.httpMethod === 'GET') {
    const { blobs } = await metaStore.list();
    const list = [];
    for (const b of blobs) {
      const meta = await metaStore.get(b.key, { type: 'json' });
      if (meta) {
        list.push({
          ...meta,
          url: `/.netlify/functions/files?action=download&key=${encodeURIComponent(meta.key)}`
        });
      }
    }
    list.sort((a,b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    return respond(200, list);
  }

  const action = event.queryStringParameters?.action;

  if (event.httpMethod === 'GET' && action === 'download') {
    const key = event.queryStringParameters.key;
    const data = await fileStore.get(key, { type: 'arrayBuffer' });
    if (!data) return respond(404, { error: 'File tidak ada' });
    const meta = await metaStore.get(key, { type: 'json' });
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${meta?.filename || 'file'}"`
      },
      body: Buffer.from(data).toString('base64'),
      isBase64Encoded: true
    };
  }

  if (event.httpMethod === 'DELETE' && action === 'delete') {
    const p = auth(event);
    if (!p || !p.isAdmin) return respond(403, { error: 'Admin only' });
    const { key } = JSON.parse(event.body || '{}');
    await fileStore.delete(key);
    await metaStore.delete(key);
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
