const cheerio = require('cheerio');
const db = require('./db');
const sources = require('./sources');
const fmt = require('./formatter');

const UA = `JobBridgeKHBot/1.0 (student project; ${process.env.SCRAPER_CONTACT || 'no-contact-set'})`;
const DELAY = 2000;                       // pause between requests so we never hammer a website
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FIELDS = [
  ['IT', /software|web\s*dev|mobile\s*dev|app\s*dev|full[\s-]?stack|front[\s-]?end|back[\s-]?end|\bdeveloper\b|programmer|programming|data\s*(?:analyst|scien|engineer|entry)|\bit\b|network|\bai\b|machine learning|quality assurance|\bqa\b|cyber|cloud|devops|database|system\s*(?:admin|develop|engineer)|helpdesk|tech\s*support/i],
  ['Marketing', /marketing|social media|brand|sale|digital marketing|\bseo\b|business development|merchandis/i],
  ['Design', /design|graphic|\bux\b|\bui\b|video|\bmotion\b|creative|illustrator|architect/i],
  ['Finance', /account|financ|audit|bank|tax|treasury|credit|loan|payroll|microfinance|bookkeep/i],
  ['Logistics & Supply Chain', /logistic|supply chain|procurement|purchas|warehouse|stock|inventory|shipping|freight|import|export|delivery/i],
  ['Education', /teacher|lecturer|tutor|education|school|academic|curriculum|trainer|teaching/i],
  ['NGO & Development', /\bngo\b|humanitarian|community development|social work|livelihood|gender|childcare|public health|monitoring and evaluation|\bm&e\b|non-?profit|rural development/i],
  ['Healthcare', /medical|health|nurse|doctor|pharmac|clinic|\bhospital\b|dental|patient/i],
  ['Legal', /\blegal\b|lawyer|compliance|paralegal|attorney|regulatory/i],
  ['Tourism', /tour|hotel|hospitality|travel|restaurant|waiter|waitress|chef|\bcook|barista|food|beverage|f&b/i],
  ['Media', /content|writer|journal|media|translat|communicat|public relation|\bpr\b|copywrit/i],
  ['Customer Service', /customer|consumer|receptionist|front office|call cent|client service|helpdesk/i],
  ['Engineering', /engineer|technician|mechanic|electrical|civil|construction|maintenance|mep|hvac|production/i],
  ['Business', /\bhr\b|human resource|admin|business|operation|management|secretary|coordinator|project manager/i]
];
const fieldOf = t => (FIELDS.find(([, re]) => re.test(t || '')) || [null])[0];
const txt = s => fmt.decodeEntities(s);

// robots.txt: skip any page the website asks bots not to visit
const robots = {};
async function allowed(u) {
  const { origin, pathname } = new URL(u);
  if (!(origin in robots)) {
    robots[origin] = [];
    try {
      let on = false;
      const body = await (await fetch(origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) })).text();
      for (const line of body.split('\n')) {
        const [k, ...v] = line.split(':'), key = k.trim().toLowerCase(), val = v.join(':').trim();
        if (key === 'user-agent') on = val === '*'; else if (on && key === 'disallow' && val) robots[origin].push(val);
      }
    } catch {}
  }
  return !robots[origin].some(p => pathname.startsWith(p));
}
// opts (optional): { method: 'POST', headers: {...}, body: '...' } for sites whose job list is loaded with a POST request
async function get(url, json, opts = {}) {
  if (!(await allowed(url))) throw new Error('blocked by robots.txt: ' + url);
  const go = () => fetch(url, { method: opts.method || 'GET', body: opts.body,
    headers: { 'User-Agent': UA, 'Accept-Language': 'en', ...(json ? { Accept: 'application/json' } : {}), ...(opts.headers || {}) },
    signal: AbortSignal.timeout(20000) });
  let r;
  try { r = await go(); }
  catch {                                                    // one retry after a network hiccup ("fetch failed")
    await sleep(8000);
    try { r = await go(); }
    catch (e) { const c = e.cause || {}; throw new Error(`could not connect to ${new URL(url).host}: ${c.code || ''} ${c.message || e.message}`.trim()); }
  }
  if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + url);
  if (!json) return r.text();
  const body = await r.text();
  try { return JSON.parse(body); } catch { throw new Error('expected JSON but got: ' + body.slice(0, 80).replace(/\s+/g, ' ')); }
}
const stats = { titles: [] };
// first object inside the first list of a JSON answer: shown by test-source so you can see the site's real field names
const firstItem = (j, depth = 0) => { if (!j || typeof j !== 'object' || depth > 3) return;
  if (Array.isArray(j)) return j.find(x => x && typeof x === 'object' && !Array.isArray(x)) || undefined;
  for (const v of Object.values(j)) { const f = firstItem(v, depth + 1); if (f) return f; } };

function parseDeadline(rawDeadline) {
  const s = fmt.decodeEntities(rawDeadline).replace(/(\d+)(?:st|nd|rd|th)\b/gi, '$1');
  if (!s) return null;
  const iso = s.match(/^\d{4}-\d{2}-\d{2}/);
  if (iso) return iso[0];
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalize(raw, src, pageUrl, localStats = stats) {
  const rawTitle = txt(raw.title);
  localStats.titles.push(rawTitle);
  let url; try { url = new URL(raw.link, pageUrl).href; } catch { return null; }

  // Extract salary BEFORE cleanTitle strips inline salary from titles
  const sal = fmt.extractSalary([raw.salary, raw.title, raw.description].filter(Boolean).join(' '));
  const title = fmt.cleanTitle(raw.title);
  if (!title || !/^https?:/.test(url)) return null;

  const company = fmt.cleanCompany(raw.company) || 'Unknown';
  const location = fmt.cleanLocation(raw.location);
  const description = fmt.cleanDescription(raw.description, sal.label);
  const kind = fmt.detectKind(title, [raw.schedule, raw.level, raw.type, description].filter(Boolean).join(' '));
  if (src.internshipOnly && kind !== 'internship') return null;

  const paid = raw.paid ?? ((sal.min || sal.max || /\b(paid|allowance|stipend)\b/i.test(title + ' ' + description)) ? 1 : 0);
  const schedule = fmt.detectSchedule([raw.schedule, raw.type, title, description].filter(Boolean).join(' '));
  const level = fmt.detectLevel(title, [raw.level, description].filter(Boolean).join(' '), kind);
  const lang = fmt.detectLang(title);
  const postedMs = Date.parse(raw.posted);
  const posted_at = isNaN(postedMs) ? null : new Date(postedMs).toISOString().slice(0, 19).replace('T', ' ');

  return {
    title: title.slice(0, 150),
    company: company.slice(0, 100),
    location: location.slice(0, 60),
    field: raw.field || fieldOf(raw.category || '') || fieldOf(title) || fieldOf(description) || 'General',
    kind,
    posted_at,
    paid: paid ? 1 : 0,
    salary_min: sal.min,
    salary_max: sal.max,
    salary_text: sal.label || null,
    schedule,
    level,
    lang,
    source: src.label || src.name,
    url,
    description,
    deadline: parseDeadline(raw.deadline)
  };
}

async function scrapeSource(src, localStats = stats) {
  if (src.type === 'static') return src.rows;
  localStats.titles = []; localStats.first = null; localStats.page = null;
  const out = [];
  for (const url of src.urls) {
    if (src.type === 'json') {
      const req = p => src.request ? src.request(p) : {};          // POST body / headers for page p, if the site needs them
      const first = await get(url, true, req(1));
      localStats.first = localStats.first || first;
      src.parse(first).forEach(x => out.push(normalize(x, src, url, localStats)));
      const last = src.lastPage ? Math.min(src.lastPage(first) || 1, src.maxPages || 10) : 1;   // follow pagination politely
      for (let p = 2; p <= last; p++) {
        await sleep(DELAY);
        const u = src.pageUrl ? src.pageUrl(url, p) : url;
        src.parse(await get(u, true, req(p))).forEach(x => out.push(normalize(x, src, u, localStats)));
      }
    }
    else if (src.parse) {                                         // html page with a custom reader (with optional pagination)
      const html = await get(url);
      localStats.page = localStats.page || html;
      const $first = cheerio.load(html);
      src.parse($first, url).forEach(x => out.push(normalize(x, src, url, localStats)));
      const last = src.lastPage ? Math.min(src.lastPage($first, html) || 1, src.maxPages || 6) : 1;
      for (let p = 2; p <= last; p++) {
        await sleep(DELAY);
        const u = src.pageUrl ? src.pageUrl(url, p) : url;
        const h = await get(u);
        src.parse(cheerio.load(h), u).forEach(x => out.push(normalize(x, src, u, localStats)));
      }
    }
    else {
      const $ = cheerio.load(await get(url));
      $(src.list).each((_, el) => {
        const raw = {};
        for (const [k, spec] of Object.entries(src.fields)) {
          const sel = typeof spec === 'string' ? spec : spec.sel, node = $(el).find(sel).first();
          raw[k] = typeof spec === 'string' ? node.text() : node.attr(spec.attr);
        }
        out.push(normalize(raw, src, url, localStats));
      });
    }
    await sleep(DELAY);
  }
  return out.filter(Boolean);
}

const up = db.prepare(`INSERT INTO internships(title,company,field,location,paid,source,url,description,deadline,feed,last_seen,active,kind,posted_at,salary_min,salary_max,salary_text,schedule,level,lang)
  VALUES(@title,@company,@field,@location,@paid,@source,@url,@description,@deadline,@feed,CURRENT_TIMESTAMP,1,@kind,COALESCE(@posted_at,CURRENT_TIMESTAMP),@salary_min,@salary_max,@salary_text,@schedule,@level,@lang)
  ON CONFLICT(url) DO UPDATE SET title=excluded.title,company=excluded.company,field=excluded.field,location=excluded.location,
  kind=excluded.kind,paid=excluded.paid,description=excluded.description,deadline=excluded.deadline,last_seen=CURRENT_TIMESTAMP,active=1,
  posted_at=CASE WHEN @posted_at IS NOT NULL THEN @posted_at ELSE internships.posted_at END,
  salary_min=excluded.salary_min,salary_max=excluded.salary_max,salary_text=excluded.salary_text,
  schedule=excluded.schedule,level=excluded.level,lang=excluded.lang`);
const log = (source, found, status) => { console.log(`[scrape] ${source}: ${status} (${found})`); db.prepare('INSERT INTO scrape_log(source,found,status) VALUES(?,?,?)').run(source, found, status); };

function reformatAll() {
  const rows = db.prepare('SELECT id, title, company, field, location, paid, description, kind, salary_min, salary_max, salary_text FROM internships').all();
  const upd = db.prepare(`UPDATE internships SET title=@title, company=@company, field=@field, location=@location,
    paid=@paid, description=@description, kind=@kind, salary_min=@salary_min, salary_max=@salary_max,
    salary_text=@salary_text, schedule=@schedule, level=@level, lang=@lang WHERE id=@id`);
  db.transaction(() => {
    for (const r of rows) {
      const sal = fmt.extractSalary([r.salary_text, r.title, r.description].filter(Boolean).join(' '));
      const title = (fmt.cleanTitle(r.title) || r.title || '').slice(0, 150);
      const company = (fmt.cleanCompany(r.company) || 'Unknown').slice(0, 100);
      const location = fmt.cleanLocation(r.location).slice(0, 60);
      const description = fmt.cleanDescription(r.description, sal.label);
      const kind = fmt.detectKind(title, description);
      const paid = (sal.min || sal.max || r.paid || /\b(paid|allowance|stipend)\b/i.test(title + ' ' + description)) ? 1 : 0;
      const schedule = fmt.detectSchedule(title + ' ' + description);
      const level = fmt.detectLevel(title, description, kind);
      const lang = fmt.detectLang(title);
      const field = (r.field && r.field !== 'General') ? r.field : (fieldOf(title) || fieldOf(description) || 'General');
      upd.run({
        id: r.id, title, company, field, location, paid, description, kind,
        salary_min: sal.min, salary_max: sal.max, salary_text: sal.label || null,
        schedule, level, lang
      });
    }
  })();
  db.pragma('user_version = 1');
  return rows.length;
}

if (db.pragma('user_version', { simple: true }) < 1) {
  reformatAll();
}

const lastDbSync = db.prepare("SELECT MAX(at) at FROM scrape_log WHERE status='ok'").get();
const syncState = {
  running: false,
  done: 0,
  total: 0,
  startedAt: null,
  lastFinishedAt: lastDbSync && lastDbSync.at ? Date.parse(lastDbSync.at.replace(' ', 'T') + 'Z') : 0
};
const getStatus = () => ({ ...syncState });

// opts.skipIfFreshHours: skip a site that was refreshed successfully within that many hours (used at start-up,
// so starting the server right after `npm run sync` doesn't ask every site for the same pages again)
const recentOk = db.prepare("SELECT 1 FROM scrape_log WHERE source=? AND status='ok' AND at >= datetime('now', ?) LIMIT 1");
async function runAll(opts = {}) {
  if (syncState.running) return getStatus();
  const enabled = sources.filter(s => s.enabled);
  syncState.running = true;
  syncState.done = 0;
  syncState.total = enabled.length;
  syncState.startedAt = Date.now();
  try {
    Object.keys(robots).forEach(k => delete robots[k]);
    // Run independent domains concurrently while keeping the polite 2s per-site delay inside scrapeSource
    await Promise.allSettled(enabled.map(async s => {
      if (opts.skipIfFreshHours && recentOk.get(s.name, `-${opts.skipIfFreshHours} hours`)) {
        console.log(`[scrape] ${s.name}: refreshed recently, skipped`);
        syncState.done++;
        return;
      }
      const t0 = new Date().toISOString().replace('T', ' ').slice(0, 19);
      try {
        const rows = await scrapeSource(s, { titles: [] });
        if (rows.length) db.transaction(() => {
          rows.forEach(r => up.run({
            posted_at: null, salary_min: null, salary_max: null, salary_text: null, schedule: '', level: '', lang: 'en',
            kind: fmt.detectKind(r.title, r.description), ...r, feed: s.name
          }));
          // listings that disappeared from this website are marked closed (a failed scrape never closes anything)
          db.prepare('UPDATE internships SET active=0 WHERE feed=? AND last_seen < ?').run(s.name, t0);
        })();
        log(s.name, rows.length, rows.length ? 'ok' : 'no results: check selectors');
      } catch (e) { log(s.name, 0, 'failed: ' + e.message); }
      finally { syncState.done++; }
    }));
    if (enabled.length) db.prepare(`UPDATE internships SET active=0 WHERE feed NOT IN (${enabled.map(() => '?').join(',')})`).run(...enabled.map(s => s.name));
    // housekeeping: delete listings closed for 30+ days, but never ones a user saved
    db.prepare("DELETE FROM internships WHERE active=0 AND last_seen < datetime('now','-30 days') AND id NOT IN (SELECT internship_id FROM saved)").run();
    syncState.lastFinishedAt = Date.now();
  } finally {
    syncState.running = false;
  }
  return getStatus();
}
module.exports = { runAll, scrapeSource, normalize, reformatAll, getStatus };

if (require.main === module) (async () => {
  if (process.argv.includes('--reformat')) {
    const n = reformatAll();
    console.log(`Reformatted ${n} listings in database.`);
    return;
  }
  const i = process.argv.indexOf('--test');
  if (i > -1) {   // npm run test-source <name>  → prints what was found, saves nothing
    const s = sources.find(x => x.name === process.argv[i + 1]);
    if (!s) return console.log('Unknown source. Names:', sources.map(x => x.name).join(', '));
    try { const r = await scrapeSource(s); console.log(`Fetched ${stats.titles.length} jobs from the website, kept ${r.length} after the internship filter.`);
      if (!r.length && stats.titles.length) console.log('The filter removed everything. Titles fetched:\n - ' + stats.titles.slice(0, 15).join('\n - ') + '\nTo test, set internshipOnly: false in sources.js.');
      if (!stats.titles.length) console.log('Nothing was fetched: wrong URL/selectors, or the page loads its jobs with JavaScript.');
      console.log('First 5 kept:\n', r.slice(0, 5));
      if (stats.first) console.log('\nFields of the first job exactly as the site sends them (send this to Claude if something looks wrong):\n',
        JSON.stringify(firstItem(stats.first) || stats.first).slice(0, 1500));
      if (stats.page || stats.first) {
        const file = `debug-${s.name}.${stats.page ? 'html' : 'json'}`;
        require('fs').writeFileSync(file, stats.page || JSON.stringify(stats.first, null, 2));
        console.log(`\nSaved what the site sent to ${file} (send this file to Claude if the jobs above look wrong).`);
      } } catch (e) { console.log('Failed:', e.message); }
  } else await runAll();
})();
