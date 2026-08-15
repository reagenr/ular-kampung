// Ular Kampung — backend server
// Simple JSON-file storage (no native DB deps, deploys anywhere Node runs).
const express = require('express');
const fs = require('fs');
const path = require('path');
const { validateName } = require('./badwords');

const app = express();
app.set('trust proxy', true); // needed to get real client IP behind Render/Railway/etc proxies
app.use(express.json());

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'gm123'; // change this via env var in production!
const DATA_DIR = process.env.DATA_DIR || __dirname; // point at a mounted persistent disk to survive redeploys
const DATA_FILE = path.join(DATA_DIR, 'data.json');

// ---------- storage ----------
function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    return { visits: {}, players: {} };
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { visits: {}, players: {} };
  }
}
function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}
let db = loadData();

function getClientIp(req) {
  // req.ip respects "trust proxy" and reads X-Forwarded-For
  return (req.ip || req.connection.remoteAddress || 'unknown').replace('::ffff:', '');
}

// ---------- API ----------

// Log a visit (called once when the game page loads)
app.post('/api/visit', (req, res) => {
  const ip = getClientIp(req);
  const now = new Date().toISOString();
  if (!db.visits[ip]) {
    db.visits[ip] = { count: 0, firstSeen: now, lastSeen: now };
  }
  db.visits[ip].count += 1;
  db.visits[ip].lastSeen = now;
  saveData(db);
  res.json({ ok: true });
});

// Submit a score
app.post('/api/score', (req, res) => {
  const ip = getClientIp(req);
  let { name, score } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ ok: false, error: 'Nama tidak boleh kosong.' });
  }

  const nameCheck = validateName(name);
  if (!nameCheck.ok) {
    return res.status(400).json({ ok: false, error: nameCheck.reason });
  }

  score = Number(score);
  if (!Number.isFinite(score) || score < 0) {
    return res.status(400).json({ ok: false, error: 'Skor tidak valid.' });
  }

  name = name.trim().slice(0, 24);
  const key = name.toLowerCase();
  const now = new Date().toISOString();

  const existing = db.players[key];
  if (existing && existing.ip !== ip) {
    // name already claimed by a different IP
    return res.status(409).json({
      ok: false,
      error: `Nama "${name}" sudah dipakai pemain lain. Coba nama lain ya.`
    });
  }

  if (existing) {
    existing.name = name; // keep latest casing
    existing.bestScore = Math.max(existing.bestScore, score);
    existing.lastScore = score;
    existing.updatedAt = now;
    existing.plays = (existing.plays || 1) + 1;
  } else {
    db.players[key] = {
      name,
      ip,
      bestScore: score,
      lastScore: score,
      updatedAt: now,
      plays: 1
    };
  }

  saveData(db);
  res.json({ ok: true, bestScore: db.players[key].bestScore });
});

function getLeaderboard(limit = 5) {
  return Object.values(db.players)
    .sort((a, b) => b.bestScore - a.bestScore)
    .slice(0, limit)
    .map(p => ({ name: p.name, score: p.bestScore }));
}

// Public leaderboard (top 5) — safe to expose to players
app.get('/api/leaderboard', (req, res) => {
  res.json({ ok: true, leaderboard: getLeaderboard(5) });
});

// Game master dashboard data — protected by a simple key
app.get('/api/dashboard', (req, res) => {
  if (req.query.key !== ADMIN_KEY) {
    return res.status(401).json({ ok: false, error: 'Unauthorized. Tambahkan ?key=ADMIN_KEY yang benar.' });
  }
  const visits = Object.entries(db.visits)
    .map(([ip, v]) => ({ ip, ...v }))
    .sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen));

  const leaderboard = getLeaderboard(5);
  const winner = leaderboard[0] || null;

  res.json({
    ok: true,
    uniqueIpCount: visits.length,
    visits,
    leaderboard,
    winner
  });
});

// Admin-only: wipe leaderboard/visits. Never called automatically — only from the dashboard button.
app.post('/api/admin/reset', (req, res) => {
  if (req.query.key !== ADMIN_KEY) {
    return res.status(401).json({ ok: false, error: 'Unauthorized. Tambahkan ?key=ADMIN_KEY yang benar.' });
  }
  db = { visits: {}, players: {} };
  saveData(db);
  res.json({ ok: true });
});

// ---------- static files ----------
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Ular Kampung server running on port ${PORT}`);
  console.log(`Game master dashboard: /dashboard.html?key=${ADMIN_KEY}`);
  console.log(`[diag] DATA_DIR env var = ${JSON.stringify(process.env.DATA_DIR)}`);
  console.log(`[diag] resolved DATA_DIR = ${DATA_DIR}`);
  console.log(`[diag] resolved DATA_FILE = ${DATA_FILE}`);
  console.log(`[diag] DATA_DIR exists = ${fs.existsSync(DATA_DIR)}`);
  console.log(`[diag] DATA_FILE exists at boot = ${fs.existsSync(DATA_FILE)}`);
  try {
    fs.writeFileSync(path.join(DATA_DIR, '.write_test'), String(Date.now()));
    console.log('[diag] DATA_DIR is writable: yes');
  } catch (e) {
    console.log(`[diag] DATA_DIR is writable: NO — ${e.message}`);
  }
});
