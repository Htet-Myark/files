const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL connection (set DATABASE_URL in environment)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Create table if it doesn't exist
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      code        TEXT PRIMARY KEY,
      original    TEXT NOT NULL,
      clicks      INTEGER DEFAULT 0,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  console.log('  Database ready');
}

// 64-char alphabet: a-z A-Z 0-9 - _
const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';

function genCode(len) {
  let code = '';
  for (let i = 0; i < len; i++) {
    code += ALPHABET[Math.floor(Math.random() * 64)];
  }
  return code;
}

// Try 3-char codes first, bump to 4 if too many collisions
async function uniqueCode() {
  const MAX_TRIES = 10;
  for (let len = 3; len <= 4; len++) {
    for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
      const code = genCode(len);
      const { rows } = await pool.query('SELECT 1 FROM links WHERE code = $1', [code]);
      if (rows.length === 0) return code;
    }
  }
  return null;
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Create short link
app.post('/api/shorten', async (req, res) => {
  const { url, alias } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });

  let parsed;
  try { parsed = new URL(url.startsWith('http') ? url : 'https://' + url); }
  catch { return res.status(400).json({ error: 'Invalid URL' }); }

  let code;
  if (alias) {
    code = alias.replace(/[^a-zA-Z0-9-_]/g, '');
    if (!code) return res.status(400).json({ error: 'Invalid alias' });
    const { rows } = await pool.query('SELECT 1 FROM links WHERE code = $1', [code]);
    if (rows.length > 0) return res.status(409).json({ error: '"' + code + '" is already taken' });
  } else {
    code = await uniqueCode();
    if (!code) return res.status(507).json({ error: 'No codes available' });
  }

  await pool.query(
    'INSERT INTO links (code, original) VALUES ($1, $2)',
    [code, parsed.href]
  );

  const base = req.headers['x-forwarded-host'] || req.headers.host;
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  res.json({ code, short: protocol + '://' + base + '/' + code });
});

// List all links
app.get('/api/links', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM links ORDER BY created_at DESC');
  res.json(rows);
});

// Delete a link
app.delete('/api/links/:code', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM links WHERE code = $1', [req.params.code]);
  if (rowCount === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Redirect
app.get('/:code', async (req, res) => {
  if (req.params.code === 'favicon.ico') return res.sendStatus(204);
  const { rows } = await pool.query('SELECT original FROM links WHERE code = $1', [req.params.code]);
  if (rows.length === 0) return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
  await pool.query('UPDATE links SET clicks = clicks + 1 WHERE code = $1', [req.params.code]);
  res.redirect(301, rows[0].original);
});

// Start
initDB()
  .then(() => app.listen(PORT, () => console.log('\n  SHRTNR running at http://localhost:' + PORT + '\n')))
  .catch(err => { console.error('DB init failed:', err); process.exit(1); });
