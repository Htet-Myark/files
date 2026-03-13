import express from "express";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { nanoid } from "nanoid";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = join(__dirname, "db.json");

// --- Simple JSON DB ---
function loadDB() {
  if (!existsSync(DB_PATH)) return { links: {} };
  try {
    return JSON.parse(readFileSync(DB_PATH, "utf8"));
  } catch {
    return { links: {} };
  }
}

function saveDB(db) {
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// --- Middleware ---
app.use(express.json());
app.use(express.static(join(__dirname, "public")));

// --- API: Create short link ---
app.post("/api/shorten", (req, res) => {
  const { url, alias } = req.body;
  if (!url) return res.status(400).json({ error: "URL is required" });

  let parsed;
  try {
    parsed = new URL(url.startsWith("http") ? url : "https://" + url);
  } catch {
    return res.status(400).json({ error: "Invalid URL" });
  }

  const db = loadDB();
  const code = alias
    ? alias.toLowerCase().replace(/[^a-z0-9-]/g, "")
    : nanoid(6);

  if (!code) return res.status(400).json({ error: "Invalid alias" });
  if (db.links[code])
    return res.status(409).json({ error: `"${code}" is already taken` });

  db.links[code] = {
    original: parsed.href,
    code,
    clicks: 0,
    createdAt: new Date().toISOString(),
  };
  saveDB(db);

  const base = req.headers["x-forwarded-host"] || req.headers.host;
  const protocol = req.headers["x-forwarded-proto"] || "https";
  res.json({ code, short: protocol + "://" + base + "/" + code });
});

// --- API: Get all links ---
app.get("/api/links", (req, res) => {
  const db = loadDB();
  const links = Object.values(db.links).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );
  res.json(links);
});

// --- API: Delete a link ---
app.delete("/api/links/:code", (req, res) => {
  const db = loadDB();
  if (!db.links[req.params.code])
    return res.status(404).json({ error: "Not found" });
  delete db.links[req.params.code];
  saveDB(db);
  res.json({ ok: true });
});

// --- Redirect short links ---
app.get("/:code", (req, res) => {
  const { code } = req.params;
  if (code === "favicon.ico") return res.sendStatus(204);

  const db = loadDB();
  const link = db.links[code];
  if (!link)
    return res.status(404).sendFile(join(__dirname, "public", "404.html"));

  db.links[code].clicks++;
  saveDB(db);
  res.redirect(301, link.original);
});

app.listen(PORT, () => {
  console.log(`\n  SHRTNR running at http://localhost:${PORT}\n`);
});
