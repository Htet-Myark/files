const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'db.json');

// Load/save DB
function loadDB() {
  if (!fs.existsSync(DB_PATH)) return { links: {} };
  try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf8')); }
  catch { return { links: {} }; }
}
function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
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

// Try 3-char codes first. If too many collisions, bump to 4.
function uniqueCode(db) {
  const MAX_TRIES = 10;
  for (let len = 3; len <= 4; len++) {
    for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
      const code = genCode(len);
      if (!db.links[code]) return code;
    }
  }
  return null; // 64^3 + 64^4 = ~17 million codes exhausted
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Create short link
app.post('/api/shorten', (req, res) => {
  const { url, alias } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });

  let parsed;
  try { parsed = new URL(url.startsWith('http') ? url : 'https://' + url); }
  catch { return res.status(400).json({ error: 'Invalid URL' }); }

  const db = loadDB();

  let code;
  if (alias) {
    code = alias.replace(/[^a-zA-Z0-9-_]/g, '');
    if (!code) return res.status(400).json({ error: 'Invalid alias' });
    if (db.links[code]) return res.status(409).json({ error: '"' + code + '" is already taken' });
  } else {
    code = uniqueCode(db);
    if (!code) return res.status(507).json({ error: 'No codes available' });
  }

  db.links[code] = { original: parsed.href, code, clicks: 0, createdAt: new Date().toISOString() };
  saveDB(db);
  res.json({ code, short: 'http://localhost:' + PORT + '/' + code });
});

// List all links
app.get('/api/links', (req, res) => {
  const db = loadDB();
  const links = Object.values(db.links).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(links);
});

// Delete a link
app.delete('/api/links/:code', (req, res) => {
  const db = loadDB();
  if (!db.links[req.params.code]) return res.status(404).json({ error: 'Not found' });
  delete db.links[req.params.code];
  saveDB(db);
  res.json({ ok: true });
});

// Redirect
app.get('/:code', (req, res) => {
  if (req.params.code === 'favicon.ico') return res.sendStatus(204);
  const db = loadDB();
  const link = db.links[req.params.code];
  if (!link) return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
  db.links[req.params.code].clicks++;
  saveDB(db);
  res.redirect(301, link.original);
});

app.listen(PORT, () => console.log('\n  SHRTNR running at http://localhost:' + PORT + '\n'));
