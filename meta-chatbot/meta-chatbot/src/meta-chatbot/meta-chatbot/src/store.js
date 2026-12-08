// Tiny JSON-file storage for conversation state + sales log.
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SALES_FILE = path.join(DATA_DIR, 'sales.csv');

fs.mkdirSync(DATA_DIR, { recursive: true });

let db = { users: {}, seen: [] };
try {
  db = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  db.users = db.users || {};
  db.seen = db.seen || [];
} catch (_) { /* first run */ }

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFileSync(STORE_FILE + '.tmp', JSON.stringify(db, null, 2));
    fs.renameSync(STORE_FILE + '.tmp', STORE_FILE);
  }, 200);
}

function getUser(id) {
  if (!db.users[id]) {
    db.users[id] = { id, state: 'NEW', createdAt: new Date().toISOString(), delivered: {} };
  }
  return db.users[id];
}

function updateUser(id, patch) {
  Object.assign(getUser(id), patch, { updatedAt: new Date().toISOString() });
  save();
  return db.users[id];
}

// De-duplicate webhook retries
function alreadySeen(mid) {
  if (!mid) return false;
  if (db.seen.includes(mid)) return true;
  db.seen.push(mid);
  if (db.seen.length > 2000) db.seen = db.seen.slice(-1000);
  save();
  return false;
}

function logSale({ userId, platform, product, email, link }) {
  const header = 'date,platform,user_id,product,email,link\n';
  if (!fs.existsSync(SALES_FILE)) fs.writeFileSync(SALES_FILE, header);
  const row = [new Date().toISOString(), platform, userId, product, email, link]
    .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
    .join(',');
  fs.appendFileSync(SALES_FILE, row + '\n');
}

module.exports = { getUser, updateUser, alreadySeen, logSale, SALES_FILE };
