const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'ganti-ini-di-env-netlify';

// Akun admin hardcoded — pasti jalan tanpa database
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD_PLAIN = 'admin123'; // nanti di-hash otomatis

// Hash bcrypt dari "admin123" (pre-computed, biar nggak perlu hash runtime)
const ADMIN_PASSWORD_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

exports.handler = async (event) => {
  const action = event.queryStringParameters?.action;

  if (event.httpMethod === 'POST' && action === 'login') {
    const { username, password } = JSON.parse(event.body || '{}');

    // Cek admin dulu
    if (username?.toLowerCase() === ADMIN_USERNAME) {
      const ok = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
      if (ok) {
        const token = jwt.sign(
          { username: ADMIN_USERNAME, isAdmin: true, verified: true },
          JWT_SECRET,
          { expiresIn: '7d' }
        );
        return respond(200, {
          token,
          user: { username: ADMIN_USERNAME, isAdmin: true, verified: true }
        });
      }
      return respond(401, { error: 'Password admin salah' });
    }

    // User biasa belum bisa login tanpa Blobs
    return respond(401, { error: 'User tidak ditemukan (daftar belum aktif di server ini)' });
  }

  if (event.httpMethod === 'POST' && action === 'register') {
    return respond(400, { error: 'Pendaftaran belum aktif di server ini. Gunakan akun admin.' });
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
