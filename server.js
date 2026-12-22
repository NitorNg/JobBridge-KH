const express = require('express'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const helmet = require('helmet'), rate = require('express-rate-limit'), cookieParser = require('cookie-parser');
const cron = require('node-cron'), scraper = require('./scraper');
const crypto = require('crypto'), path = require('path'), db = require('./db');

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) { console.error('Set JWT_SECRET (32+ chars) in .env'); process.exit(1); }
const prod = process.env.NODE_ENV === 'production';
const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], styleSrc: ["'self'", 'https://fonts.googleapis.com'],
  fontSrc: ['https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'], scriptSrc: ["'self'"],
  // only force HTTPS when deployed; on http://localhost it made some browsers (Safari) fail every request
  upgradeInsecureRequests: prod ? [] : null } } }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

const authLimit = rate({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true });
const clean = (s, n) => String(s || '').trim().slice(0, n);
const emailOk = e => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120;

function issue(res, id) {
  const t = jwt.sign({ id }, SECRET, { expiresIn: '7d' });
  res.cookie('tok', t, { httpOnly: true, sameSite: 'strict', secure: prod, maxAge: 7 * 864e5 });
}
function auth(req, res, next) {
  try { req.uid = jwt.verify(req.cookies.tok, SECRET).id; next(); }
  catch { res.status(401).json({ error: 'Please log in' }); }
}
function maybeAuth(req, _res, next) { try { req.uid = jwt.verify(req.cookies.tok, SECRET).id; } catch {} next(); }

// ---- accounts ----
app.post('/api/register', authLimit, (req, res) => {
  const name = clean(req.body.name, 60), email = clean(req.body.email, 120).toLowerCase(), pw = String(req.body.password || '');
  if (!name || !emailOk(email) || pw.length < 8 || pw.length > 100) return res.status(400).json({ error: 'Enter a name, a valid email and a password of 8+ characters' });
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return res.status(409).json({ error: 'Email already registered' });
  const hash = bcrypt.hashSync(pw, 12);
  const id = db.prepare('INSERT INTO users(name,email,pw_hash,last_login) VALUES(?,?,?,CURRENT_TIMESTAMP)').run(name, email, hash).lastInsertRowid;
  issue(res, id); res.json({ name });
});
app.post('/api/login', authLimit, (req, res) => {
  const email = clean(req.body.email, 120).toLowerCase(), pw = String(req.body.password || '').slice(0, 100);
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  const ok = bcrypt.compareSync(pw, u ? u.pw_hash : '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin');
  if (!u || !ok) return res.status(401).json({ error: 'Wrong email or password' });
  db.prepare('UPDATE users SET last_login=CURRENT_TIMESTAMP WHERE id=?').run(u.id);
  issue(res, u.id); res.json({ name: u.name });
});
app.post('/api/logout', (_q, res) => { res.clearCookie('tok'); res.json({ ok: true }); });
app.get('/api/me', maybeAuth, (req, res) => {
  const u = req.uid && db.prepare('SELECT name,email FROM users WHERE id=?').get(req.uid);
  res.json(u || null);
});
// Privacy: users can permanently delete their account and all saved data
app.delete('/api/me', auth, (req, res) => {
  const u = db.prepare('SELECT pw_hash FROM users WHERE id=?').get(req.uid);
  if (!u || !bcrypt.compareSync(String(req.body.password || ''), u.pw_hash)) return res.status(403).json({ error: 'Wrong password' });
  db.prepare('UPDATE clicks SET user_id=NULL WHERE user_id=?').run(req.uid);
  db.prepare('DELETE FROM users WHERE id=?').run(req.uid);
  res.clearCookie('tok'); res.json({ ok: true });
});

// ---- internships ----
app.get('/api/filters', (_q, res) => {
  const list = sql => db.prepare(sql).all().map(r => r.v);
  res.json({
    fields: list('SELECT DISTINCT field v FROM internships WHERE active=1 ORDER BY v'),
    locations: list('SELECT DISTINCT location v FROM internships WHERE active=1 ORDER BY v'),
    sources: db.prepare('SELECT source v, COUNT(*) n FROM internships WHERE active=1 GROUP BY source ORDER BY n DESC').all(),
    levels: db.prepare("SELECT level v, COUNT(*) n FROM internships WHERE active=1 AND level!='' GROUP BY level").all(),
    schedules: db.prepare("SELECT schedule v, COUNT(*) n FROM internships WHERE active=1 AND schedule!='' GROUP BY schedule").all(),
    langs: db.prepare("SELECT lang v, COUNT(*) n FROM internships WHERE active=1 AND lang!='' GROUP BY lang").all(),
    total: db.prepare('SELECT COUNT(*) n FROM internships WHERE active=1').get().n,
    internships: db.prepare("SELECT COUNT(*) n FROM internships WHERE active=1 AND kind='internship'").get().n });
});

// has_term(text, word): used by search. Short words must be whole words, so "IT" finds "IT Intern" but not "Logistics";
// 3-letter words match the start of a word ("dev" finds "Developer"); longer words and Khmer match anywhere.
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
db.function('has_term', { deterministic: true }, (text, term) => {
  if (text == null) return 0;
  const s = String(text).toLowerCase();
  if (term.length > 3 || /[^\x00-\x7f]/.test(term)) return s.includes(term) || (term.length > 4 && term.endsWith('s') && s.includes(term.slice(0, -1))) ? 1 : 0;   // "sales" also finds "Sale"
  return new RegExp(`(^|[^a-z0-9])${reEsc(term)}${term.length <= 2 ? '([^a-z0-9]|$)' : ''}`).test(s) ? 1 : 0;
});

const PAGE = 24;
app.get('/api/internships', maybeAuth, (req, res) => {
  const { q, field, loc, pay, source, sources, sort, saved, kind, level, schedule, minPay, within, postLang, hasDeadline } = req.query;
  const w = ['(i.active=1 OR s.user_id IS NOT NULL)'], p = { uid: req.uid || 0 };
  // Search: every word must appear somewhere (title, company, field, location, source or description), in any order.
  // So "intern phnom penh" or "IT intern" now work; before, the whole phrase had to appear exactly as typed.
  const words = clean(q, 100).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  words.forEach((word, n) => {
    p['q' + n] = word;
    w.push(`(${['title', 'company', 'field', 'location', 'source', 'description'].map(c => `has_term(i.${c}, @q${n})`).join(' OR ')})`);
  });
  if (field) { w.push('i.field=@field'); p.field = clean(field, 40); }
  if (loc) { w.push('i.location=@loc'); p.loc = clean(loc, 60); }
  const srcList = (sources ? String(sources).split(',') : source ? [String(source)] : [])
    .map(s => clean(s, 40)).filter(Boolean).slice(0, 12);
  if (srcList.length === 1) { w.push('i.source=@src0'); p.src0 = srcList[0]; }
  else if (srcList.length > 1) {
    srcList.forEach((s, idx) => { p['src' + idx] = s; });
    w.push(`i.source IN (${srcList.map((_, idx) => '@src' + idx).join(',')})`);
  }
  if (kind === 'internship' || kind === 'job') { w.push('i.kind=@kind'); p.kind = kind; }
  if (pay) w.push(pay === 'paid' ? 'i.paid=1' : 'i.paid=0');
  if (['entry', 'mid', 'senior'].includes(level)) { w.push('i.level=@level'); p.level = level; }
  if (['full-time', 'part-time', 'contract'].includes(schedule)) { w.push('i.schedule=@schedule'); p.schedule = schedule; }
  const minPayNum = parseInt(minPay, 10);
  if (minPayNum > 0 && minPayNum <= 30000) { w.push('COALESCE(i.salary_max, i.salary_min, 0) >= @minPay'); p.minPay = minPayNum; }
  const withinDays = parseInt(within, 10);
  if ([1, 7, 30].includes(withinDays)) { w.push("i.posted_at >= datetime('now', @withinExpr)"); p.withinExpr = `-${withinDays} days`; }
  if (['en', 'km', 'zh'].includes(postLang)) { w.push('i.lang=@postLang'); p.postLang = postLang; }
  if (hasDeadline === '1') w.push("i.deadline IS NOT NULL AND i.deadline >= date('now')");
  if (saved === '1' && req.uid) w.push('s.user_id IS NOT NULL');
  const order = sort === 'deadline' ? 'i.deadline IS NULL, i.deadline ASC, i.id DESC'
    : sort === 'salary' ? 'COALESCE(i.salary_max, i.salary_min) IS NULL, COALESCE(i.salary_max, i.salary_min) DESC, i.posted_at DESC, i.id DESC'
    : "CASE i.kind WHEN 'internship' THEN 0 ELSE 1 END, i.posted_at DESC, i.id DESC";
  const from = `FROM internships i LEFT JOIN saved s ON s.internship_id=i.id AND s.user_id=@uid WHERE ${w.join(' AND ')}`;
  const showAll = req.query.all === '1';
  const page = showAll ? 0 : Math.max(0, Math.min(200, parseInt(req.query.page, 10) || 0));
  const total = db.prepare(`SELECT COUNT(*) n ${from}`).get(p).n;
  const limitSql = showAll ? 'LIMIT 5000' : `LIMIT ${PAGE} OFFSET ${page * PAGE}`;
  const rows = db.prepare(`SELECT i.id,i.title,i.company,i.field,i.location,i.paid,i.source,i.description,i.posted_at,i.deadline,i.active,i.kind,
    i.salary_text,i.salary_min,i.salary_max,i.schedule,i.level,i.lang,
    s.user_id IS NOT NULL AS saved ${from} ORDER BY ${order} ${limitSql}`).all(p);
  res.json({ total, page, pageSize: showAll ? Math.max(total, PAGE) : PAGE, rows });   // the original URL is never exposed; users go through /go/:id
});
app.post('/api/saved/:id', auth, (req, res) => {
  try { db.prepare('INSERT OR IGNORE INTO saved VALUES(?,?)').run(req.uid, +req.params.id); res.json({ ok: true }); }
  catch { res.status(404).json({ error: 'Not found' }); }
});
app.delete('/api/saved/:id', auth, (req, res) => {
  db.prepare('DELETE FROM saved WHERE user_id=? AND internship_id=?').run(req.uid, +req.params.id); res.json({ ok: true });
});
// Counts the click, then sends the visitor to the original website
app.get('/go/:id', maybeAuth, (req, res) => {
  const r = db.prepare('SELECT url FROM internships WHERE id=?').get(+req.params.id);
  if (!r || !/^https?:\/\//.test(r.url)) return res.status(404).send('Not found');
  db.prepare('INSERT INTO clicks(internship_id,user_id) VALUES(?,?)').run(+req.params.id, req.uid || null);
  res.redirect(r.url);
});

// ---- admin: aggregate numbers only, never personal data ----
app.get('/api/admin/stats', (req, res) => {
  const k = String(req.get('x-admin-key') || ''), a = process.env.ADMIN_KEY || '';
  if (!a || k.length !== a.length || !crypto.timingSafeEqual(Buffer.from(k), Buffer.from(a))) return res.status(403).json({ error: 'Forbidden' });
  const n = sql => db.prepare(sql).get().n;
  res.json({ total_users: n('SELECT COUNT(*) n FROM users'),
    new_users_7d: n("SELECT COUNT(*) n FROM users WHERE created_at >= datetime('now','-7 days')"),
    active_users_7d: n("SELECT COUNT(*) n FROM users WHERE last_login >= datetime('now','-7 days')"),
    listings: n('SELECT COUNT(*) n FROM internships'), outbound_clicks: n('SELECT COUNT(*) n FROM clicks') });
});

const refreshLimit = rate({ windowMs: 5 * 60 * 1000, max: 20, standardHeaders: true });
const REFRESH_COOLDOWN_MS = 45 * 1000;   // polite guard so rapid browser reloads don't spam job boards
app.get('/api/refresh-status', (_q, res) => res.json(scraper.getStatus()));
app.post('/api/refresh', refreshLimit, (_q, res) => {
  const st = scraper.getStatus();
  if (process.env.SCRAPE_ENABLED === 'false') return res.json({ ...st, started: false, skipped: true });
  if (st.running) return res.json({ ...st, started: false, alreadyRunning: true });
  if (st.lastFinishedAt && Date.now() - st.lastFinishedAt < REFRESH_COOLDOWN_MS) {
    return res.json({ ...st, started: false, fresh: true });
  }
  scraper.runAll().catch(() => {});
  res.json({ ...scraper.getStatus(), started: true });
});

const adminOk = req => { const k = String(req.get('x-admin-key') || ''), a = process.env.ADMIN_KEY || '';
  return a && k.length === a.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(a)); };
app.post('/api/admin/scrape', (req, res) => { if (!adminOk(req)) return res.status(403).json({ error: 'Forbidden' }); scraper.runAll(); res.json({ started: true }); });
app.get('/api/admin/scrape-log', (req, res) => adminOk(req) ? res.json(db.prepare('SELECT * FROM scrape_log ORDER BY id DESC LIMIT 30').all()) : res.status(403).json({ error: 'Forbidden' }));

// Automatic updates: default every 6 hours (set SCRAPE_CRON in .env to change, SCRAPE_ENABLED=false to turn off)
if (process.env.SCRAPE_ENABLED !== 'false') {
  cron.schedule(process.env.SCRAPE_CRON || '0 */6 * * *', () => scraper.runAll());
  setTimeout(() => scraper.runAll({ skipIfFreshHours: 3 }), 3000);   // also refresh after start, unless refreshed in the last 3 hours
}
app.listen(process.env.PORT || 3000, () => console.log('Running on port', process.env.PORT || 3000));
