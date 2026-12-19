const Database = require('better-sqlite3');
const db = new Database(process.env.DB_PATH || 'data.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  pw_hash TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, last_login TEXT);
CREATE TABLE IF NOT EXISTS internships(
  id INTEGER PRIMARY KEY, title TEXT, company TEXT, field TEXT, location TEXT,
  paid INTEGER DEFAULT 0, source TEXT, url TEXT UNIQUE, description TEXT,
  posted_at TEXT DEFAULT CURRENT_TIMESTAMP, deadline TEXT);
CREATE TABLE IF NOT EXISTS saved(
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  internship_id INTEGER REFERENCES internships(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id, internship_id));
CREATE TABLE IF NOT EXISTS clicks(
  internship_id INTEGER, user_id INTEGER, at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
db.exec(`CREATE TABLE IF NOT EXISTS scrape_log(id INTEGER PRIMARY KEY, source TEXT, found INTEGER, status TEXT, at TEXT DEFAULT CURRENT_TIMESTAMP);`);
// Migration for databases created by the first version
const cols = db.prepare('PRAGMA table_info(internships)').all().map(c => c.name);
if (!cols.includes('active'))    db.exec('ALTER TABLE internships ADD COLUMN active INTEGER DEFAULT 1');
if (!cols.includes('last_seen')) db.exec('ALTER TABLE internships ADD COLUMN last_seen TEXT');
if (!cols.includes('feed'))      db.exec('ALTER TABLE internships ADD COLUMN feed TEXT');
if (!cols.includes('kind')) {
  db.exec("ALTER TABLE internships ADD COLUMN kind TEXT DEFAULT 'job'");
  db.exec("UPDATE internships SET kind='internship' WHERE title LIKE '%intern%' OR title LIKE '%trainee%' OR title LIKE '%apprentice%'");
}
db.exec("UPDATE internships SET feed='sample' WHERE feed IS NULL; UPDATE internships SET last_seen=CURRENT_TIMESTAMP WHERE last_seen IS NULL;");
module.exports = db;
