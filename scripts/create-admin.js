// Run once:  npm run create-admin   (creates the first admin using ADMIN_* values from .env)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, pool } = require('../db');

(async () => {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const name = process.env.ADMIN_NAME || 'Admin';
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  const hash = await bcrypt.hash(password, 12);
  const [existing] = await db.query('SELECT id FROM users WHERE email=?', [email]);
  if (existing.length) {
    await db.query("UPDATE users SET role='admin', password_hash=? WHERE id=?", [hash, existing[0].id]);
    console.log('Existing user promoted to admin:', email);
  } else {
    const [r] = await db.query("INSERT INTO users (email,password_hash,role) VALUES (?,?, 'admin')", [email, hash]);
    await db.query('INSERT INTO alumni (user_id, full_name) VALUES (?,?)', [r.insertId, name]);
    console.log('Admin created:', email);
  }
  pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
