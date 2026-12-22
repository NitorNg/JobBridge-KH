const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- English / Khmer text ----------
const TX = {
  en: {
    script: 'Search. Save. Launch.', heroCta: 'Browse Jobs', hcNew: 'New',
    lWhat: 'Keyword', lField: 'Field', lLoc: 'Location', lPay: 'Pay',
    moreFilters: 'More filters', lLevel: 'Experience level', lSched: 'Schedule', lMinPay: 'Minimum salary', lWithin: 'Posted', lLang: 'Listing language',
    lvlAll: 'All levels', lvlEntry: 'Entry & Fresh Grad', lvlMid: 'Mid-level', lvlSenior: 'Senior & Manager',
    tagEntry: 'Entry-level', tagMid: 'Mid-level', tagSenior: 'Senior',
    schedAll: 'Any schedule', schedFull: 'Full-time', schedPart: 'Part-time', schedContract: 'Contract / Freelance',
    tagFull: 'Full-time', tagPart: 'Part-time', tagContract: 'Contract',
    minPayAll: 'Any salary', withinAll: 'Any time', within1: 'Last 24 hours', within7: 'Last 7 days', within30: 'Last 30 days',
    langAll: 'Any language', langEn: 'English', langKm: 'Khmer (ខ្មែរ)', langZh: 'Chinese (中文)',
    hasDeadline: 'Open deadline only', sortSalary: 'Highest salary',
    refreshNow: 'Refresh listings',
    refreshing: (d, tot) => tot ? `Refreshing sites (${d}/${tot})…` : 'Refreshing listings…',
    upToDate: 'Updated just now',
    f1t: 'All sites, one search', f1d: 'CamHR, BongThom, CamboJob, Khmer Online...',
    f2t: 'Always fresh', f2d: 'Listings refresh every 6 hours.',
    f3t: 'Apply at the source', f3d: 'Each listing opens the original post.',
    f4t: 'Save for later', f4d: 'Keep a shortlist with a free account.',
    latest: 'Latest listings', howTitle: 'How it works', howSub: 'From search to application in four steps.',
    h1t: 'Search', h1d: 'Type a role, skill or company.', h2t: 'Filter', h2d: 'Pick a field, location, level and pay.',
    h3t: 'Save', h3d: 'Tap the heart on the ones you like.', h4t: 'Apply', h4d: 'Open the original post and apply there.',
    stFresh: 'between updates', bandT: 'Made for students and fresh graduates in Cambodia.',
    brand: 'JobBridge KH', brandSub: 'Jobs & Internships', footBrand: 'JobBridge KH',
    navAll: 'All listings', navIntern: 'Internships', navJobs: 'Jobs', navSaved: 'Saved',
    signup: 'Sign up', login: 'Log in', logout: 'Log out',
    pill: "One search across Cambodia's top job sites",
    pillWith: names => `One search across ${names}`,
    f1dWith: names => names,
    footWith: names => `Listings come from ${names}. "View" opens the original posting on that site, where you apply.`,
    title: 'Find your jobs and internships',
    sub: "Jobs and internships from Cambodia's top job sites in one place, refreshed every 6 hours.",
    stTotal: 'open listings', stIntern: 'internships', stSources: 'job sites',
    ph: 'Job title, company or skill', kindAll: 'All types', kindIntern: 'Internships only', kindJob: 'Jobs only',
    fieldAll: 'All fields', locAll: 'All locations', go: 'Search', allSources: 'All sites',
    payAll: 'Any pay', payPaid: 'Paid only', payUnpaid: 'Unpaid or not stated', sortNew: 'Newest', sortDeadline: 'Deadline soon',
    savedOnly: 'Saved only', clear: 'Clear filters',
    demo: "Demo mode: the server isn't running, so you're seeing sample listings and saves stay in this browser. Run npm start and open http://localhost:3000 for real data and accounts.",
    found: n => `${n.toLocaleString()} listing${n === 1 ? '' : 's'}`, forQ: q => `for “${q}”`,
    none: 'No listings match your search', noneTip: 'Try fewer words, check the spelling, or clear the filters.',
    more: 'Show more', showAll: 'Show all', showAllCount: n => `Show all (${n.toLocaleString()})`, showLess: 'Show less', loading: 'Loading…', intern: 'Internship', job: 'Job', paid: 'Paid', view: 'View on', save: 'Save', saved: 'Saved',
    daysLeft: n => n === 0 ? 'Closes today' : `${n} day${n === 1 ? '' : 's'} left`, closed: 'Closed', gone: 'No longer listed',
    today: 'Posted today', ago: n => n === 1 ? 'Posted yesterday' : `Posted ${n} days ago`,
    foot: 'Listings come from Cambodia’s leading job boards. "View" opens the original posting on that site, where you apply.',
    privacy: 'We store only your name, email and saved listings.', delete: 'Delete my account',
    phName: 'Your name', phEmail: 'Email', phPass: 'Password (8+ characters)',
    dlgNote: 'We store only your name and email. Passwords are hashed and never readable.', cancel: 'Cancel',
    logTitle: 'Log in', regTitle: 'Create account', regSubmit: 'Sign up', haveAcc: 'I have an account', createAcc: 'Create account',
    delTitle: 'Delete your account?', delNote: 'This permanently deletes your account and saved list. Enter your password to confirm.',
    welcome: n => `Welcome, ${n}`, deleted: 'Account deleted', loginToSave: 'Log in to save listings',
    needServer: 'Accounts need the server: run npm start and open http://localhost:3000'
  },
  km: {
    script: 'ស្វែងរក។ រក្សាទុក។ ចាប់ផ្តើម។', heroCta: 'មើលការងារ', hcNew: 'ថ្មី',
    lWhat: 'ពាក្យគន្លឹះ', lField: 'ផ្នែក', lLoc: 'ទីតាំង', lPay: 'ប្រាក់ខែ',
    moreFilters: 'តម្រងបន្ថែម', lLevel: 'កម្រិតបទពិសោធន៍', lSched: 'ម៉ោងការងារ', lMinPay: 'ប្រាក់ខែអប្បបរមា', lWithin: 'ថ្ងៃប្រកាស', lLang: 'ភាសាប្រកាស',
    lvlAll: 'គ្រប់កម្រិត', lvlEntry: 'ចាប់ផ្តើម / ទើបបញ្ចប់ការសិក្សា', lvlMid: 'កម្រិតមធ្យម', lvlSenior: 'កម្រិតខ្ពស់ / អ្នកគ្រប់គ្រង',
    tagEntry: 'កម្រិតដំបូង', tagMid: 'កម្រិតមធ្យម', tagSenior: 'កម្រិតខ្ពស់',
    schedAll: 'គ្រប់ប្រភេទម៉ោង', schedFull: 'ពេញម៉ោង', schedPart: 'ក្រៅម៉ោង', schedContract: 'កិច្ចសន្យា / ឯករាជ្យ',
    tagFull: 'ពេញម៉ោង', tagPart: 'ក្រៅម៉ោង', tagContract: 'កិច្ចសន្យា',
    minPayAll: 'គ្រប់ប្រាក់ខែ', withinAll: 'គ្រប់ពេលវេលា', within1: '២៤ ម៉ោងចុងក្រោយ', within7: '៧ ថ្ងៃចុងក្រោយ', within30: '៣០ ថ្ងៃចុងក្រោយ',
    langAll: 'គ្រប់ភាសា', langEn: 'អង់គ្លេស (English)', langKm: 'ខ្មែរ', langZh: 'ចិន (中文)',
    hasDeadline: 'តែការប្រកាសនៅបើកកាលបរិច្ឆេទ', sortSalary: 'ប្រាក់ខែខ្ពស់បំផុត',
    refreshNow: 'ធ្វើបច្ចុប្បន្នភាព',
    refreshing: (d, tot) => tot ? `កំពុងធ្វើបច្ចុប្បន្នភាព (${d}/${tot})…` : 'កំពុងធ្វើបច្ចុប្បន្នភាព…',
    upToDate: 'ទើបធ្វើបច្ចុប្បន្នភាព',
    f1t: 'គេហទំព័រទាំងអស់ ស្វែងរកតែម្តង', f1d: 'ប្រមូលផ្តុំគេហទំព័រការងារល្បីៗនៅកម្ពុជានៅកន្លែងតែមួយ។',
    f2t: 'ថ្មីជានិច្ច', f2d: 'ធ្វើបច្ចុប្បន្នភាពរៀងរាល់ ៦ ម៉ោង។',
    f3t: 'ដាក់ពាក្យនៅគេហទំព័រដើម', f3d: 'ការប្រកាសនីមួយៗបើកទៅការប្រកាសដើម។',
    f4t: 'រក្សាទុកសម្រាប់ពេលក្រោយ', f4d: 'រក្សាបញ្ជីខ្លីដោយគណនីឥតគិតថ្លៃ។',
    latest: 'ការប្រកាសថ្មីៗ', howTitle: 'របៀបប្រើប្រាស់', howSub: 'ពីការស្វែងរក ដល់ការដាក់ពាក្យ ក្នុងបួនជំហាន។',
    h1t: 'ស្វែងរក', h1d: 'វាយមុខតំណែង ជំនាញ ឬក្រុមហ៊ុន។', h2t: 'តម្រង', h2d: 'ជ្រើសរើសផ្នែក ទីតាំង កម្រិត និងប្រាក់ខែ។',
    h3t: 'រក្សាទុក', h3d: 'ចុចរូបបេះដូងលើការប្រកាសដែលអ្នកចូលចិត្ត។', h4t: 'ដាក់ពាក្យ', h4d: 'បើកការប្រកាសដើម ហើយដាក់ពាក្យនៅទីនោះ។',
    stFresh: 'រវាងការធ្វើបច្ចុប្បន្នភាព', bandT: 'បង្កើតឡើងសម្រាប់និស្សិត និងអ្នកទើបបញ្ចប់ការសិក្សានៅកម្ពុជា។',
    brand: 'JobBridge KH', brandSub: 'ការងារ និងកម្មសិក្សា', footBrand: 'JobBridge KH',
    navAll: 'ទាំងអស់', navIntern: 'កម្មសិក្សា', navJobs: 'ការងារ', navSaved: 'បានរក្សាទុក',
    signup: 'ចុះឈ្មោះ', login: 'ចូលគណនី', logout: 'ចាកចេញ',
    pill: 'ស្វែងរកតែម្តង ពីគេហទំព័រការងារល្បីៗនៅកម្ពុជា',
    pillWith: names => `ស្វែងរកតែម្តង ពី ${names}`,
    f1dWith: names => names,
    footWith: names => `ការប្រកាសទាំងនេះមកពី ${names}។ ចុច “មើលនៅ” ដើម្បីបើកការប្រកាសដើម ហើយដាក់ពាក្យនៅទីនោះ។`,
    title: 'ស្វែងរកការងារ និងកម្មសិក្សារបស់អ្នក',
    sub: 'ការងារ និងកម្មសិក្សាពីគេហទំព័រការងារល្បីៗនៅកម្ពុជា នៅកន្លែងតែមួយ ធ្វើបច្ចុប្បន្នភាពរៀងរាល់ ៦ ម៉ោង។',
    stTotal: 'ការប្រកាសកំពុងបើក', stIntern: 'កម្មសិក្សា', stSources: 'គេហទំព័រការងារ',
    ph: 'មុខតំណែង ក្រុមហ៊ុន ឬជំនាញ', kindAll: 'គ្រប់ប្រភេទ', kindIntern: 'តែកម្មសិក្សា', kindJob: 'តែការងារ',
    fieldAll: 'គ្រប់ផ្នែក', locAll: 'គ្រប់ទីតាំង', go: 'ស្វែងរក', allSources: 'គ្រប់គេហទំព័រ',
    payAll: 'គ្រប់ប្រាក់ខែ', payPaid: 'តែមានប្រាក់ខែ', payUnpaid: 'គ្មាន ឬមិនបញ្ជាក់ប្រាក់ខែ', sortNew: 'ថ្មីបំផុត', sortDeadline: 'ជិតផុតកំណត់',
    savedOnly: 'តែដែលបានរក្សាទុក', clear: 'សម្អាតតម្រង',
    demo: 'របៀបសាកល្បង៖ ម៉ាស៊ីនមេមិនទាន់ដំណើរការ ដូច្នេះអ្នកកំពុងមើលទិន្នន័យគំរូ។ សូមដំណើរការ npm start ហើយបើក http://localhost:3000',
    found: n => `${n.toLocaleString()} ការប្រកាស`, forQ: q => `សម្រាប់ “${q}”`,
    none: 'រកមិនឃើញការប្រកាសដែលត្រូវនឹងការស្វែងរករបស់អ្នកទេ', noneTip: 'សាកល្បងប្រើពាក្យតិចជាងនេះ ពិនិត្យអក្ខរាវិរុទ្ធ ឬសម្អាតតម្រង។',
    more: 'បង្ហាញបន្ថែម', showAll: 'បង្ហាញទាំងអស់', showAllCount: n => `បង្ហាញទាំងអស់ (${n.toLocaleString()})`, showLess: 'បង្ហាញតិចវិញ', loading: 'កំពុងផ្ទុក…', intern: 'កម្មសិក្សា', job: 'ការងារ', paid: 'មានប្រាក់ខែ', view: 'មើលនៅ', save: 'រក្សាទុក', saved: 'បានរក្សាទុក',
    daysLeft: n => n === 0 ? 'ផុតកំណត់ថ្ងៃនេះ' : `នៅសល់ ${n} ថ្ងៃ`, closed: 'ផុតកំណត់', gone: 'លែងមានក្នុងបញ្ជី',
    today: 'ប្រកាសថ្ងៃនេះ', ago: n => n === 1 ? 'ប្រកាសម្សិលមិញ' : `ប្រកាស ${n} ថ្ងៃមុន`,
    foot: 'ការប្រកាសទាំងនេះមកពីគេហទំព័រការងារល្បីៗនៅកម្ពុជា។ ចុច “មើលនៅ” ដើម្បីបើកការប្រកាសដើម ហើយដាក់ពាក្យនៅទីនោះ។',
    privacy: 'យើងរក្សាទុកតែឈ្មោះ អ៊ីមែល និងការប្រកាសដែលអ្នកបានរក្សាទុកប៉ុណ្ណោះ។', delete: 'លុបគណនីរបស់ខ្ញុំ',
    phName: 'ឈ្មោះរបស់អ្នក', phEmail: 'អ៊ីមែល', phPass: 'ពាក្យសម្ងាត់ (៨ តួអក្សរឡើងទៅ)',
    dlgNote: 'យើងរក្សាទុកតែឈ្មោះ និងអ៊ីមែល។ ពាក្យសម្ងាត់ត្រូវបានការពារ ហើយគ្មាននរណាអានបានទេ។', cancel: 'បោះបង់',
    logTitle: 'ចូលគណនី', regTitle: 'បង្កើតគណនី', regSubmit: 'ចុះឈ្មោះ', haveAcc: 'ខ្ញុំមានគណនីហើយ', createAcc: 'បង្កើតគណនី',
    delTitle: 'លុបគណនីរបស់អ្នក?', delNote: 'វានឹងលុបគណនី និងបញ្ជីដែលបានរក្សាទុករបស់អ្នកជាអចិន្ត្រៃយ៍។ សូមបញ្ចូលពាក្យសម្ងាត់ដើម្បីបញ្ជាក់។',
    welcome: n => `សូមស្វាគមន៍ ${n}`, deleted: 'បានលុបគណនី', loginToSave: 'សូមចូលគណនីដើម្បីរក្សាទុក',
    needServer: 'គណនីត្រូវការម៉ាស៊ីនមេ៖ សូមដំណើរការ npm start ហើយបើក http://localhost:3000'
  }
};
let lang = 'en';
try { if (localStorage.getItem('lang') === 'km') lang = 'km'; } catch {}
const t = k => TX[lang][k] ?? TX.en[k];

function joinSourceNames(list) {
  if (!list.length) return '';
  if (list.length === 1) return list[0];
  const conj = lang === 'km' ? ' និង ' : ' and ';
  return list.slice(0, -1).join(', ') + conj + list[list.length - 1];
}

function shortSourceNames(list, max = 4) {
  if (!list.length) return '';
  if (list.length <= max) return joinSourceNames(list);
  return list.slice(0, max).join(', ') + '...';
}

function updateSourceCopy() {
  if (!filters || !filters.sources || !filters.sources.length) return;
  const allList = filters.sources.map(s => s.v);
  const shortNames = shortSourceNames(allList, 4);
  const fullNames = joinSourceNames(allList);
  const pill = document.querySelector('[data-t="pill"]');
  const f1d = document.querySelector('[data-t="f1d"]');
  const foot = document.querySelector('[data-t="foot"]');
  if (pill) pill.textContent = t('pillWith')(shortNames);
  if (f1d) f1d.textContent = t('f1dWith')(shortNames);
  if (foot) foot.textContent = t('footWith')(fullNames);
}

// ---------- sample data, used only when the server isn't running (e.g. VS Code Live Server) ----------
const DEMO = [
  ['Software Engineering Intern', 'Telecommunications', 'IT', 'Phnom Penh', 1, 'Jobify', 'IT · $150 – $200 · Level: Intern · Skills: React, Node.js', 'internship', 12, 0, 150, 200, '$150 – $200', 'full-time', 'entry', 'en'],
  ['Digital Marketing Intern', 'Wing Bank', 'Marketing', 'Phnom Penh', 1, 'BongThom', 'Plan social campaigns and track analytics · $200', 'internship', 9, 1, 200, 200, '$200', 'full-time', 'entry', 'en'],
  ['Graphic Design Intern', 'Angkor Creative Studio', 'Design', 'Siem Reap', 0, 'CamHR', 'Create posters and visuals for tourism clients.', 'internship', 16, 1, null, null, null, 'part-time', 'entry', 'en'],
  ['Data Analyst Intern', 'Banking', 'IT', 'Phnom Penh', 1, 'Jobify', 'Data · $200 · Level: Intern · Skills: SQL, Power BI', 'internship', 5, 2, 200, 200, '$200', 'full-time', 'entry', 'en'],
  ['Accounting Intern', 'Audit Firm', 'Finance', 'Phnom Penh', 1, 'CamboJob', 'Assist the audit team with reconciliations · $150', 'internship', 21, 3, 150, 150, '$150', 'full-time', 'entry', 'en'],
  ['Junior Web Developer', 'Information Technology', 'IT', 'Phnom Penh', 1, 'Khmer Online', 'IT · $400 – $600 · Skills: PHP, Laravel', 'job', 25, 1, 400, 600, '$400 – $600', 'full-time', 'entry', 'en'],
  ['Sales Executive', 'Retail', 'Marketing', 'Battambang', 1, 'MyWorld', 'Full-time · 1 year experience · $300+', 'job', 18, 4, 300, null, '$300+', 'full-time', 'mid', 'en'],
  ['Content Writer Intern', 'Media Company', 'Media', 'Phnom Penh', 0, 'HRINC', 'Write short articles in English and Khmer.', 'internship', 3, 5, null, null, null, 'contract', 'entry', 'en']
].map(([title, company, field, location, paid, source, description, kind, days, age, salary_min, salary_max, salary_text, schedule, level, postLang], i) => ({
  id: i + 1, title, company, field, location, paid, source, description, kind, active: 1,
  salary_min, salary_max, salary_text, schedule, level, lang: postLang,
  deadline: new Date(Date.now() + days * 864e5).toISOString().slice(0, 10),
  posted_at: new Date(Date.now() - age * 864e5).toISOString().slice(0, 19).replace('T', ' '),
  url: { Jobify: 'https://jobify.works/', BongThom: 'https://www.bongthom.com/', CamHR: 'https://www.camhr.com/', JobNet: 'https://www.jobnet.com.kh/', CamboJob: 'https://www.cambojob.com/', 'Khmer Online': 'https://www.khmeronlinejobs.com/', MyWorld: 'https://www.myworld-careers.com/', HRINC: 'https://www.hrincjobs.com/' }[source]
}));

let me = null, mode = 'login', demo = false, timer, seq = 0, page = 0, rows = [], total = 0, filters = null, showingAll = false;
let localSaved = new Set(); try { localSaved = new Set(JSON.parse(localStorage.getItem('saved') || '[]')); } catch {}

async function api(url, method = 'GET', body) {
  let r;
  try { r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw Object.assign(new Error('Server not reachable'), { status: 0 }); }
  if (!(r.headers.get('content-type') || '').includes('json')) throw Object.assign(new Error('Server not reachable'), { status: 0 });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong'), { status: r.status });
  return j;
}
function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }

// ---------- language ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.title = 'JobBridge KH';
  document.body.classList.toggle('km', lang === 'km');
  document.querySelectorAll('[data-t]').forEach(el => { const v = TX[lang][el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  document.querySelectorAll('[data-tp]').forEach(el => { el.placeholder = t(el.dataset.tp); });
  document.querySelectorAll('.langsw button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  updateSourceCopy();
  renderUser(); renderChips(); renderActiveFilters(); render(); renderHero();
}
document.querySelector('.langsw').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.dataset.lang === lang) return;
  lang = b.dataset.lang; try { localStorage.setItem('lang', lang); } catch {}
  applyLang();
};

// ---------- user ----------
function renderUser() {
  $('who').textContent = me ? me.name : '';
  $('authBtn').textContent = me ? t('logout') : t('login');
  $('regBtn').hidden = !!me;
  $('delAcc').hidden = !me;
}

// ---------- search & extra filters ----------
const FILTER_IDS = ['q', 'kind', 'field', 'loc', 'pay', 'level', 'schedule', 'minPay', 'within', 'postLang', 'sort'];
const EXTRA_IDS = ['level', 'schedule', 'minPay', 'within', 'postLang'];
let selectedSources = new Set();
const val = id => $(id) ? $(id).value.trim() : '';
const words = s => s.toLowerCase().split(/\s+/).filter(Boolean);

function demoQuery(pg, all = false) {
  const w = words(val('q'));
  const minPayNum = parseInt(val('minPay'), 10) || 0;
  const withinDays = parseInt(val('within'), 10) || 0;
  const now = Date.now();
  const todayStr = new Date().toISOString().slice(0, 10);
  let r = DEMO.filter(x => {
    const hay = [x.title, x.company, x.field, x.location, x.source, x.description].join(' ').toLowerCase();
    const salVal = x.salary_max ?? x.salary_min ?? 0;
    const ageDays = x.posted_at ? (now - Date.parse(x.posted_at.replace(' ', 'T') + 'Z')) / 864e5 : 999;
    return w.every(word => hay.includes(word)) &&
      (!val('kind') || x.kind === val('kind')) &&
      (!val('field') || x.field === val('field')) &&
      (!val('loc') || x.location === val('loc')) &&
      (!selectedSources.size || selectedSources.has(x.source)) &&
      (!val('pay') || x.paid === (val('pay') === 'paid' ? 1 : 0)) &&
      (!val('level') || x.level === val('level')) &&
      (!val('schedule') || x.schedule === val('schedule')) &&
      (!minPayNum || salVal >= minPayNum) &&
      (!withinDays || ageDays <= withinDays) &&
      (!val('postLang') || x.lang === val('postLang')) &&
      (!$('hasDeadline').checked || (x.deadline && x.deadline >= todayStr)) &&
      (!$('onlySaved').checked || localSaved.has(x.id));
  });
  if (val('sort') === 'deadline') r.sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  else if (val('sort') === 'salary') r.sort((a, b) => ((b.salary_max ?? b.salary_min ?? -1) - (a.salary_max ?? a.salary_min ?? -1)) || b.posted_at.localeCompare(a.posted_at));
  else r.sort((a, b) => (a.kind === 'internship' ? 0 : 1) - (b.kind === 'internship' ? 0 : 1) || b.posted_at.localeCompare(a.posted_at));
  const slice = all ? r : r.slice(pg * 24, pg * 24 + 24);
  return { total: r.length, rows: slice.map(x => ({ ...x, saved: localSaved.has(x.id) })) };
}

function renderActiveFilters() {
  const pills = [];
  const labelOf = id => { const el = $(id); return el && el.selectedIndex > 0 ? el.options[el.selectedIndex].text : ''; };

  let extraCount = 0;
  for (const id of EXTRA_IDS) {
    if (val(id)) { extraCount++; pills.push({ key: id, text: labelOf(id) }); }
  }
  if ($('hasDeadline')?.checked) { extraCount++; pills.push({ key: 'hasDeadline', text: t('hasDeadline') }); }

  if (val('field')) pills.unshift({ key: 'field', text: val('field') });
  if (val('loc')) pills.unshift({ key: 'loc', text: val('loc') });
  if (val('pay')) pills.unshift({ key: 'pay', text: labelOf('pay') });
  if ($('onlySaved')?.checked) pills.push({ key: 'onlySaved', text: t('savedOnly') });
  for (const s of selectedSources) pills.push({ key: 'src:' + s, text: s });

  const badge = $('xCount'), btn = $('moreFiltersBtn');
  if (badge && btn) {
    badge.textContent = extraCount;
    badge.hidden = extraCount === 0;
    btn.classList.toggle('has', extraCount > 0);
  }
  const box = $('activeFilters');
  if (box) {
    box.innerHTML = pills.map(p => `<button type="button" class="af-pill" data-clear="${esc(p.key)}">${esc(p.text)}<span aria-hidden="true">×</span></button>`).join('');
  }
}

async function fetchAllPagesFallback(baseParams, firstData, mySeq) {
  const size = firstData.pageSize || 24;
  const totalPages = Math.min(200, Math.ceil(firstData.total / size));
  const seen = new Set(firstData.rows.map(r => r.id));
  const allRows = [...firstData.rows];
  for (let start = 1; start < totalPages; start += 6) {
    if (mySeq !== seq) return null;
    const batch = [];
    for (let pg = start; pg < Math.min(totalPages, start + 6); pg++) {
      const p = new URLSearchParams(baseParams);
      p.delete('all');
      p.set('page', pg);
      batch.push(api('/api/internships?' + p));
    }
    const results = await Promise.all(batch);
    for (const res of results) {
      for (const row of (res.rows || [])) {
        if (!seen.has(row.id)) { seen.add(row.id); allRows.push(row); }
      }
    }
  }
  return allRows;
}

async function load(reset = true, all = false) {
  renderActiveFilters();
  const my = ++seq;
  showingAll = all ? true : (reset ? false : showingAll);
  if (reset && !all) { page = 0; if (!rows.length) $('list').innerHTML = '<div class="skel"></div>'.repeat(6); }
  if (all && $('showAll')) { $('showAll').disabled = true; $('showAll').textContent = t('loading'); }
  let data;
  if (demo) data = demoQuery(page, all);
  else {
    const p = new URLSearchParams();
    FILTER_IDS.forEach(id => val(id) && p.set(id, val(id)));
    if (selectedSources.size) p.set('sources', [...selectedSources].join(','));
    if (selectedSources.size === 1) p.set('source', [...selectedSources][0]);
    if ($('hasDeadline')?.checked) p.set('hasDeadline', '1');
    if ($('onlySaved').checked) p.set('saved', '1');
    if (all) p.set('all', '1');
    else p.set('page', page);
    try {
      data = await api('/api/internships?' + p);
      // Fallback if an older un-restarted server process ignored ?all=1 and returned only page 0
      if (all && data.rows && data.rows.length < data.total) {
        const full = await fetchAllPagesFallback(p, data, my);
        if (!full) return;
        data.rows = full;
      }
    }
    catch (e) {
      if ($('showAll')) $('showAll').disabled = false;
      if (e.status === 0) return startDemo();
      toast(e.message); return;
    }
  }
  if (my !== seq) return;               // a newer search has started: ignore this older answer
  rows = (reset || all) ? data.rows : rows.concat(data.rows);
  total = data.total;
  render();
}

function daysUntil(d) { const ms = Date.parse(d + 'T23:59:59'); return isNaN(ms) ? null : Math.floor((ms - Date.now()) / 864e5); }
function daysSince(s) { const ms = Date.parse(String(s).replace(' ', 'T') + 'Z'); return isNaN(ms) ? null : Math.max(0, Math.floor((Date.now() - ms) / 864e5)); }
const srcClass = s => 's-' + String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

function levelTag(x) {
  if (!x.level || (x.kind === 'internship' && x.level === 'entry')) return '';
  const map = { entry: t('tagEntry'), mid: t('tagMid'), senior: t('tagSenior') };
  return map[x.level] ? `<span class="tag lvl">${esc(map[x.level])}</span>` : '';
}
function schedTag(x) {
  if (!x.schedule) return '';
  const map = { 'full-time': t('tagFull'), 'part-time': t('tagPart'), contract: t('tagContract') };
  return map[x.schedule] ? `<span class="tag sched">${esc(map[x.schedule])}</span>` : '';
}

function card(x) {
  const href = demo ? x.url : '/go/' + (+x.id);
  const left = x.deadline ? daysUntil(x.deadline) : null, age = x.posted_at ? daysSince(x.posted_at) : null;
  const deadline = left == null ? '' : left < 0 ? `<span class="tag gone">${t('closed')}</span>`
    : `<span class="tag ${left <= 7 ? 'soon' : ''}"><svg><use href="#i-clock"/></svg>${t('daysLeft')(left)}</span>`;
  const payTag = x.salary_text ? `<span class="tag paid">${esc(x.salary_text)}</span>`
    : x.paid ? `<span class="tag paid">${t('paid')}</span>` : '';
  return `<article class="job">
    <div class="jtop"><span class="src ${srcClass(x.source)}">${esc(x.source)}</span>
      <span class="kind ${x.kind === 'internship' ? 'k-intern' : ''}">${x.kind === 'internship' ? t('intern') : t('job')}</span>
      <button class="save ${x.saved ? 'saved' : ''}" data-s="${+x.id}" aria-pressed="${x.saved ? 'true' : 'false'}" title="${x.saved ? t('saved') : t('save')}" aria-label="${x.saved ? t('saved') : t('save')}"><svg><use href="#i-heart"/></svg></button></div>
    <h3>${esc(x.title)}</h3>
    <div class="meta"><span><svg><use href="#i-building"/></svg>${esc(x.company)}</span><span><svg><use href="#i-pin"/></svg>${esc(x.location)}</span></div>
    ${x.description ? `<p class="desc">${esc(x.description)}</p>` : ''}
    <div class="tags"><span class="tag">${esc(x.field)}</span>${levelTag(x)}${schedTag(x)}${payTag}${deadline}${x.active === 0 ? `<span class="tag gone">${t('gone')}</span>` : ''}</div>
    <div class="jfoot"><span class="posted">${age == null ? '' : age === 0 ? t('today') : t('ago')(age)}</span>
      <a class="btn solid view" href="${esc(href)}" target="_blank" rel="noopener">${t('view')} ${esc(x.source)}<svg><use href="#i-out"/></svg></a></div>
  </article>`;
}

function render() {
  if (!filters) return;
  const q = val('q');
  $('count').textContent = t('found')(total);
  $('countSub').textContent = q ? t('forQ')(q) : '';
  $('list').innerHTML = rows.length ? rows.map(card).join('')
    : `<div class="empty"><b>${t('none')}</b>${t('noneTip')}</div>`;
  const hasMore = rows.length < total;
  $('more').hidden = !hasMore;
  $('showAll').hidden = !hasMore;
  $('showAll').disabled = false;
  $('showAll').textContent = t('showAllCount')(total);
  if ($('showLess')) $('showLess').hidden = !(showingAll && rows.length > 24);
  // keep the top navigation in step with the filters
  document.querySelectorAll('.nl[data-kind]').forEach(b => b.classList.toggle('on', !$('onlySaved').checked && b.dataset.kind === val('kind')));
  $('navSaved').classList.toggle('on', $('onlySaved').checked);
}

function renderChips() {
  if (!filters) return;
  const all = filters.sources.reduce((a, s) => a + s.n, 0);
  const allOn = selectedSources.size === 0;
  $('chips').innerHTML = [{ v: '', n: all, label: t('allSources') }, ...filters.sources.map(s => ({ v: s.v, n: s.n, label: s.v }))]
    .map(c => {
      const on = c.v === '' ? allOn : selectedSources.has(c.v);
      return `<button type="button" class="chip ${on ? 'on' : ''}" data-src="${esc(c.v)}" aria-pressed="${on}">${esc(c.label)}<i>${c.n}</i></button>`;
    }).join('');
}
$('chips').onclick = e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const v = b.dataset.src;
  if (!v) selectedSources.clear();
  else if (selectedSources.has(v)) selectedSources.delete(v);
  else selectedSources.add(v);
  renderChips(); load();
};

let heroRows = [];
function renderHero() {
  $('hcards').innerHTML = heroRows.slice(0, 2).map(x => `<div class="hc"><span class="live">${t('hcNew')} · ${esc(x.source)}</span>
    <h4>${esc(x.title)}</h4><p>${esc(x.company)} · ${esc(x.location)}</p></div>`).join('');
}

// ---------- events ----------
// the top bar is see-through over the sky, and turns white once you scroll
const onScroll = () => $('nav').classList.toggle('solid', window.scrollY > 24);
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
$('heroCta').onclick = e => {
  e.preventDefault();
  if ($('onlySaved').checked) { $('onlySaved').checked = false; load(); }
  ($('listings') || $('results')).scrollIntoView({ behavior: 'smooth' });
};
$('moreFiltersBtn').onclick = () => {
  const panel = $('xpanel');
  const open = panel.hidden;
  panel.hidden = !open;
  $('moreFiltersBtn').setAttribute('aria-expanded', String(open));
};
$('activeFilters').onclick = e => {
  const b = e.target.closest('.af-pill'); if (!b) return;
  const k = b.dataset.clear;
  if (k.startsWith('src:')) { selectedSources.delete(k.slice(4)); renderChips(); }
  else if (k === 'hasDeadline') $('hasDeadline').checked = false;
  else if (k === 'onlySaved') $('onlySaved').checked = false;
  else if ($(k)) $(k).value = '';
  load();
};
$('sform').onsubmit = e => { e.preventDefault(); clearTimeout(timer); load(); };
$('q').oninput = () => { clearTimeout(timer); timer = setTimeout(load, 300); };   // search as you type
['kind', 'field', 'loc', 'pay', 'level', 'schedule', 'minPay', 'within', 'postLang', 'sort'].forEach(id => $(id).onchange = () => load());
$('hasDeadline').onchange = () => load();
$('onlySaved').onchange = () => { if ($('onlySaved').checked && !demo && !me) { $('onlySaved').checked = false; toast(t('loginToSave')); return openAuth('login'); } load(); };
$('clear').onclick = () => {
  ['q', 'kind', 'field', 'loc', 'pay', 'level', 'schedule', 'minPay', 'within', 'postLang'].forEach(id => $(id).value = '');
  $('sort').value = 'new';
  $('hasDeadline').checked = false;
  $('onlySaved').checked = false;
  selectedSources.clear();
  renderChips(); load();
};
$('more').onclick = () => { page++; load(false); };
$('showAll').onclick = () => load(true, true);
$('showLess').onclick = () => { load(true, false); $('results').scrollIntoView({ behavior: 'smooth' }); };
document.querySelectorAll('.nl[data-kind]').forEach(b => b.onclick = () => { $('kind').value = b.dataset.kind; $('onlySaved').checked = false; load(); });
$('navSaved').onclick = () => { $('onlySaved').checked = true; $('onlySaved').onchange(); };

$('list').onclick = async e => {
  const b = e.target.closest('.save'); if (!b) return;
  const id = +b.dataset.s, row = rows.find(r => r.id === id), isSaved = !!row?.saved;
  if (demo) {
    isSaved ? localSaved.delete(id) : localSaved.add(id);
    try { localStorage.setItem('saved', JSON.stringify([...localSaved])); } catch {}
  } else {
    if (!me) { toast(t('loginToSave')); return openAuth('login'); }
    try { await api('/api/saved/' + id, isSaved ? 'DELETE' : 'POST'); }
    catch (er) { if (er.status === 401) { me = null; renderUser(); openAuth('login'); } else toast(er.message); return; }
  }
  if (row) row.saved = isSaved ? 0 : 1;
  if (isSaved && $('onlySaved').checked) { rows = rows.filter(r => r.id !== id); total--; }
  render();
};

// ---------- accounts ----------
function openAuth(m) {
  if (demo) return toast(t('needServer'));
  mode = m; const reg = m === 'register';
  $('dTitle').textContent = reg ? t('regTitle') : t('logTitle');
  $('fName').hidden = !reg; $('fName').required = reg;
  $('fSubmit').textContent = reg ? t('regSubmit') : t('login');
  $('fSwitch').textContent = reg ? t('haveAcc') : t('createAcc');
  $('fPass').autocomplete = reg ? 'new-password' : 'current-password';
  $('fErr').textContent = ''; $('dlg').showModal();
}
$('authBtn').onclick = async () => { if (me) { await api('/api/logout', 'POST').catch(() => {}); me = null; renderUser(); $('onlySaved').checked = false; load(); } else openAuth('login'); };
$('regBtn').onclick = () => openAuth('register');
$('fSwitch').onclick = () => openAuth(mode === 'login' ? 'register' : 'login');
$('fClose').onclick = () => $('dlg').close();
$('form').onsubmit = async e => {
  e.preventDefault();
  try {
    const body = { email: $('fEmail').value, password: $('fPass').value };
    if (mode === 'register') body.name = $('fName').value;
    await api('/api/' + mode, 'POST', body);
    me = await api('/api/me'); $('fPass').value = ''; $('dlg').close(); renderUser(); load(); toast(t('welcome')(me.name));
  } catch (er) { $('fErr').textContent = er.message; }
};
$('delAcc').onclick = () => { $('delPass').value = ''; $('delErr').textContent = ''; $('delDlg').showModal(); };
$('delClose').onclick = () => $('delDlg').close();
$('delForm').onsubmit = async e => {
  e.preventDefault();
  try { await api('/api/me', 'DELETE', { password: $('delPass').value }); $('delDlg').close(); me = null; renderUser(); load(); toast(t('deleted')); }
  catch (er) { $('delErr').textContent = er.message; }
};

// ---------- start & live refresh on page load ----------
let refreshPoll = null, refreshResetTimer = null;
function setRefreshUi(state, done = 0, tot = 0) {
  const btn = $('refreshBtn'), txtEl = $('refreshTxt');
  if (!btn || !txtEl) return;
  clearTimeout(refreshResetTimer);
  btn.classList.toggle('spinning', state === 'running');
  btn.classList.toggle('fresh', state === 'done');
  btn.disabled = state === 'running';
  if (state === 'running') txtEl.textContent = t('refreshing')(done, tot);
  else if (state === 'done') {
    txtEl.textContent = t('upToDate');
    refreshResetTimer = setTimeout(() => { btn.classList.remove('fresh'); txtEl.textContent = t('refreshNow'); }, 5000);
  } else txtEl.textContent = t('refreshNow');
}

async function reloadListingsInPlace() {
  try {
    showFilters(await api('/api/filters'));
    await load(!showingAll, showingAll);
    const d = await api('/api/internships?kind=internship');
    heroRows = d.rows.length ? d.rows : (await api('/api/internships')).rows;
    renderHero();
  } catch {}
}

async function triggerLiveRefresh() {
  if (demo) return;
  try {
    const st = await api('/api/refresh', 'POST');
    if (st.fresh) { setRefreshUi('done'); return; }
    if (!st.running && !st.started && !st.alreadyRunning) return;
    setRefreshUi('running', st.done || 0, st.total || 0);
    let lastDone = st.done || 0;
    clearInterval(refreshPoll);
    refreshPoll = setInterval(async () => {
      try {
        const cur = await api('/api/refresh-status');
        if (cur.running) {
          setRefreshUi('running', cur.done, cur.total);
          if (cur.done > lastDone) { lastDone = cur.done; reloadListingsInPlace(); }
        } else {
          clearInterval(refreshPoll);
          refreshPoll = null;
          await reloadListingsInPlace();
          setRefreshUi('done');
        }
      } catch {
        clearInterval(refreshPoll);
        refreshPoll = null;
        setRefreshUi('idle');
      }
    }, 2000);
  } catch {}
}
if ($('refreshBtn')) $('refreshBtn').onclick = () => triggerLiveRefresh();

function fillSelect(id, vals) { const s = $(id), keep = s.value; while (s.options.length > 1) s.remove(1); vals.forEach(v => s.add(new Option(v, v))); s.value = vals.includes(keep) ? keep : ''; }
function showFilters(f) {
  filters = f;
  fillSelect('field', f.fields); fillSelect('loc', f.locations);
  $('sTotal').textContent = f.total.toLocaleString(); $('sIntern').textContent = f.internships.toLocaleString(); $('sSources').textContent = f.sources.length;
  updateSourceCopy();
  renderChips();
}
function startDemo() {
  demo = true; $('banner').hidden = false;
  const u = k => [...new Set(DEMO.map(x => x[k]))].sort();
  const sources = u('source').map(v => ({ v, n: DEMO.filter(x => x.source === v).length }));
  showFilters({ fields: u('field'), locations: u('location'), sources, total: DEMO.length, internships: DEMO.filter(x => x.kind === 'internship').length });
  heroRows = DEMO.filter(x => x.kind === 'internship'); renderHero();
  renderUser(); load();
}
async function init() {
  applyLang();
  try {
    showFilters(await api('/api/filters'));
    me = await api('/api/me').catch(() => null);
  } catch { return startDemo(); }
  renderUser(); load();
  api('/api/internships?kind=internship').then(d => d.rows.length ? d : api('/api/internships'))
    .then(d => { heroRows = d.rows; renderHero(); }).catch(() => {});
  triggerLiveRefresh();
}
init();
