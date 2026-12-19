const cheerio = require('cheerio');
const db = require('./db');
const sources = require('./sources');

const UA = `InternshipFinderBot/1.0 (student project; ${process.env.SCRAPER_CONTACT || 'no-contact-set'})`;
const DELAY = 2000;                       // pause between requests so we never hammer a website
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FIELDS = [['IT', /software|develop|data|\bit\b|web|network|\bai\b|machine learning|mobile|quality assurance|tech|cyber|program/i], ['Marketing', /marketing|social media|brand|sale/i],
  ['Design', /design|graphic|\bux\b|\bui\b|video/i], ['Finance', /account|financ|audit|bank/i], ['Tourism', /tour|hotel|hospitality|travel|restaurant|waiter|waitress|chef|\bcook|barista/i],
  ['Media', /content|writer|journal|media|translat/i], ['Customer Service', /customer|consumer|receptionist|front office|call cent/i], ['Engineering', /engineer/i], ['Business', /\bhr\b|human resource|admin|business|operation|management/i]];
const FIELDS_LIST = FIELDS;
const fieldOf = t => (FIELDS_LIST.find(([, re]) => re.test(t)) || [null])[0];
const kindOf = t => /intern|trainee|apprentice|កម្មសិក្សា/i.test(t) ? 'internship' : 'job';
const txt = s => String(s || '').replace(/\s+/g, ' ').trim();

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
function normalize(raw, src, pageUrl) {
  stats.titles.push(txt(raw.title));
  let url; try { url = new URL(raw.link, pageUrl).href; } catch { return null; }
  const title = txt(raw.title), description = txt(raw.description).slice(0, 400), all = title + ' ' + description;
  if (!title || !/^https?:/.test(url)) return null;
  if (src.internshipOnly && !/intern|trainee|apprentice|កម្មសិក្សា/i.test(all)) return null;
  const d = Date.parse(raw.deadline);
  return { title: title.slice(0, 150), company: txt(raw.company).slice(0, 100) || 'Unknown', location: txt(raw.location).slice(0, 60) || 'Cambodia',
    field: raw.field || fieldOf(raw.category || '') || fieldOf(title) || 'General', kind: kindOf(all),
    posted_at: isNaN(Date.parse(raw.posted)) ? null : new Date(raw.posted).toISOString().slice(0, 19).replace('T', ' '), paid: raw.paid ?? (/paid|allowance|stipend|salary|usd|\$\s?\d/i.test(all) ? 1 : 0),
    source: src.label || src.name, url, description,
    deadline: (String(raw.deadline || '').match(/^\d{4}-\d{2}-\d{2}/) || [])[0] || (isNaN(d) ? null : new Date(d).toISOString().slice(0, 10)) };   // keep the site's own date, no timezone shift
}
async function scrapeSource(src) {
  if (src.type === 'static') return src.rows;
  stats.titles = []; stats.first = null; stats.page = null;
  const out = [];
  for (const url of src.urls) {
    if (src.type === 'json') {
      const req = p => src.request ? src.request(p) : {};          // POST body / headers for page p, if the site needs them
      const first = await get(url, true, req(1));
      stats.first = stats.first || first;
      src.parse(first).forEach(x => out.push(normalize(x, src, url)));
      const last = src.lastPage ? Math.min(src.lastPage(first) || 1, src.maxPages || 10) : 1;   // follow pagination politely
      for (let p = 2; p <= last; p++) {
        await sleep(DELAY);
        const u = src.pageUrl ? src.pageUrl(url, p) : url;
        src.parse(await get(u, true, req(p))).forEach(x => out.push(normalize(x, src, u)));
      }
    }
    else if (src.parse) {                                         // html page with a custom reader (e.g. job data embedded in the page)
      const html = await get(url);
      stats.page = stats.page || html;
      src.parse(cheerio.load(html), url).forEach(x => out.push(normalize(x, src, url)));
    }
    else {
      const $ = cheerio.load(await get(url));
      $(src.list).each((_, el) => {
        const raw = {};
        for (const [k, spec] of Object.entries(src.fields)) {
          const sel = typeof spec === 'string' ? spec : spec.sel, node = $(el).find(sel).first();
          raw[k] = typeof spec === 'string' ? node.text() : node.attr(spec.attr);
        }
        out.push(normalize(raw, src, url));
      });
    }
    await sleep(DELAY);
  }
  return out.filter(Boolean);
}

const up = db.prepare(`INSERT INTO internships(title,company,field,location,paid,source,url,description,deadline,feed,last_seen,active,kind,posted_at)
  VALUES(@title,@company,@field,@location,@paid,@source,@url,@description,@deadline,@feed,CURRENT_TIMESTAMP,1,@kind,COALESCE(@posted_at,CURRENT_TIMESTAMP))
  ON CONFLICT(url) DO UPDATE SET title=excluded.title,company=excluded.company,field=excluded.field,location=excluded.location,
  kind=excluded.kind,paid=excluded.paid,description=excluded.description,deadline=excluded.deadline,last_seen=CURRENT_TIMESTAMP,active=1`);
const log = (source, found, status) => { console.log(`[scrape] ${source}: ${status} (${found})`); db.prepare('INSERT INTO scrape_log(source,found,status) VALUES(?,?,?)').run(source, found, status); };

let running = false;
// opts.skipIfFreshHours: skip a site that was refreshed successfully within that many hours (used at start-up,
// so starting the server right after `npm run sync` doesn't ask every site for the same pages again)
const recentOk = db.prepare("SELECT 1 FROM scrape_log WHERE source=? AND status='ok' AND at >= datetime('now', ?) LIMIT 1");
async function runAll(opts = {}) {
  if (running) return; running = true;
  Object.keys(robots).forEach(k => delete robots[k]);
  const enabled = sources.filter(s => s.enabled);
  for (const s of enabled) {
    if (opts.skipIfFreshHours && recentOk.get(s.name, `-${opts.skipIfFreshHours} hours`)) { console.log(`[scrape] ${s.name}: refreshed recently, skipped`); continue; }
    const t0 = new Date().toISOString().replace('T', ' ').slice(0, 19);
    try {
      const rows = await scrapeSource(s);
      if (rows.length) db.transaction(() => {
        rows.forEach(r => up.run({ posted_at: null, kind: kindOf(r.title + ' ' + r.description), ...r, feed: s.name }));
        // listings that disappeared from this website are marked closed (a failed scrape never closes anything)
        db.prepare('UPDATE internships SET active=0 WHERE feed=? AND last_seen < ?').run(s.name, t0);
      })();
      log(s.name, rows.length, rows.length ? 'ok' : 'no results: check selectors');
    } catch (e) { log(s.name, 0, 'failed: ' + e.message); }
  }
  if (enabled.length) db.prepare(`UPDATE internships SET active=0 WHERE feed NOT IN (${enabled.map(() => '?').join(',')})`).run(...enabled.map(s => s.name));
  // housekeeping: delete listings closed for 30+ days, but never ones a user saved
  db.prepare("DELETE FROM internships WHERE active=0 AND last_seen < datetime('now','-30 days') AND id NOT IN (SELECT internship_id FROM saved)").run();
  running = false;
}
module.exports = { runAll, scrapeSource, normalize };

if (require.main === module) (async () => {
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
