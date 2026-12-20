// One entry per website. Set enabled:true once you have tested it with:  npm run test-source <name>
// Before scraping a site: read its terms of use, prefer an official API/RSS, and keep the delay polite.

const { decodeEntities } = require('./formatter');

// Small helpers for sites where we only know some field names: pick() tries several possible names in turn.
const findKey = (o, names) => {
  if (!o || typeof o !== 'object') return;
  const keys = Object.keys(o);
  for (const n of names) { const k = keys.find(k => k.toLowerCase() === n); if (k !== undefined && o[k] != null && o[k] !== '') return o[k]; }
};
const asText = v => v == null ? '' : Array.isArray(v) ? v.map(asText).filter(Boolean).join(', ')
  : typeof v === 'object' ? asText(findKey(v, ['title', 'name', 'label', 'en', 'value'])) : String(v);
const pick = (o, names) => asText(findKey(o, names));

module.exports = [
  { name: 'sample', enabled: false, type: 'static',   // demo listings so the site is never empty; set enabled:false when real sources work
    rows: [
      ['Software Engineering Intern','Smart Axiata','IT','Phnom Penh',1,'Jobify','https://jobify.com.kh/','Support the mobile app team with React and Node.js.'],
      ['Digital Marketing Intern','Wing Bank','Marketing','Phnom Penh',1,'BongThom','https://www.bongthom.com/','Plan social campaigns and track analytics.'],
      ['Graphic Design Intern','Angkor Creative Studio','Design','Siem Reap',0,'Khmer24','https://www.khmer24.com/','Create posters and visuals for tourism clients.'],
      ['Data Analyst Intern','ABA Bank','IT','Phnom Penh',1,'Jobify','https://jobify.com.kh/#2','Clean datasets and build Power BI dashboards.'],
      ['Accounting Intern','KPMG Cambodia','Finance','Phnom Penh',1,'BongThom','https://www.bongthom.com/#5','Assist the audit team with reconciliations.'],
      ['AI Research Intern','Techo Startup Center','IT','Phnom Penh',0,'Jobify','https://jobify.com.kh/#7','Experiment with Khmer NLP models.'],
      ['Tour Guide Trainee','Angkor Explore','Tourism','Siem Reap',1,'BongThom','https://www.bongthom.com/#9','Shadow senior guides at Angkor temples.'],
      ['Content Writer Intern','Khmer Times Media','Media','Phnom Penh',0,'Khmer24','https://www.khmer24.com/#8','Write short articles in English and Khmer.']
    ].map(([title,company,field,location,paid,source,url,description]) => ({ title, company, field, location, paid, source, url, description,
      deadline: new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10) })) },

  // ---- Jobify: uses the JSON API that the website itself calls (found with Chrome DevTools → Network) ----
  { name: 'jobify', enabled: true, type: 'json', label: 'Jobify', internshipOnly: false,   // false = keep all jobs; each one is tagged Job or Internship automatically
   
    urls: ['https://api-v1.jobify.works/api/v1/jobposts?industry=&category=&job_type=&city_province=&job_level=&search=&page=1&per_page=20&is_paginate=1&sort_by=created_at%3Adesc'],
    pageUrl: (u, p) => u.replace('page=1', 'page=' + p),
    lastPage: json => json.job_posts.pagination.lastPage,
    maxPages: 10,
    parse: json => json.job_posts.data.map(x => ({
      title: x.job_title, category: x.category, posted: x.created_at,
      company: x.company_name || x.industry,             // Jobify hides company names, so we show the industry
      location: x.city_province,
      description: `${x.category} · ${x.salary} · Level: ${x.job_level} · Skills: ${(x.skills || []).map(k => k.trim()).join(', ')}`,
      deadline: x.closing_date,
      paid: x.max_salary > 0 ? 1 : undefined,
      // CHECK THIS: click one job on jobify.works and compare its address with this pattern; change it if different
      link: 'https://jobify.works/jobs/' + x.id })) },

  // ---- Khmer24: job pages carry their listings as structured data (JSON-LD "JobPosting") inside the page ----
  // OFF: Khmer24 answers our scraper with HTTP 403 (it refuses automated access). Don't disguise the scraper to get round that;
  // the website links to Khmer24's own search instead. Switch this on only if Khmer24 gives you permission or an API.
  { name: 'khmer24', enabled: false, type: 'html', label: 'Khmer24', internshipOnly: false,
    urls: ['https://www.khmer24.com/en/jobs'],
    parse: ($, pageUrl) => {
      const links = {};                                    // ad id -> the link Khmer24 itself uses on the page
      $('a[href*="adid-"]').each((_, a) => { const h = $(a).attr('href'), m = /adid-(\d+)/.exec(h || ''); if (m && !links[m[1]]) links[m[1]] = h; });
      const items = [];
      const walk = d => {
        if (!d || typeof d !== 'object') return;
        if (Array.isArray(d)) return d.forEach(walk);
        if (d.itemListElement) return walk(d.itemListElement);
        const x = d.item || d;
        if (x.title && (x.identifier || x.hiringOrganization)) items.push(x);
      };
      $('script[type="application/ld+json"]').each((_, s) => { try { walk(JSON.parse($(s).contents().text())); } catch {} });
      return items.map(x => {
        const id = x.identifier && x.identifier.value, addr = (x.jobLocation && x.jobLocation.address) || {};
        const pay = Number(x.baseSalary && x.baseSalary.value && x.baseSalary.value.value) || 0;
        const type = { INTERN: 'Internship', FULL_TIME: 'Full-time', PART_TIME: 'Part-time' }[x.employmentType] || x.employmentType;
        const exp = x.experienceRequirements && x.experienceRequirements.monthsOfExperience;
        return { title: x.title, company: x.hiringOrganization && x.hiringOrganization.name,
          location: addr.addressLocality || addr.addressRegion, posted: x.datePosted, deadline: x.validThrough,
          description: [type, exp === 0 ? 'No experience needed' : exp ? `${Math.round(exp / 12) || 1}+ year experience` : '', pay ? `$${Math.round(pay)}+ a month` : ''].filter(Boolean).join(' · '),
          paid: pay > 0 ? 1 : undefined,
          link: links[id] || x.url || (id ? `https://www.khmer24.com/en/adid-${id}` : '') };
      });
    } },

  // ---- BongThom: the JSON request its job list page makes (found with Chrome DevTools → Network → Job_Controller/get_all) ----
  // 40 jobs per page; "id" is the BTDC-ID, so each job links to BongThom's own job page.
  { name: 'bongthom', enabled: true, type: 'json', label: 'BongThom', internshipOnly: false,
    urls: ['https://www.bongthom.com/Job_Controller/get_all'],
    request: () => ({ headers: { 'X-Requested-With': 'XMLHttpRequest', Referer: 'https://www.bongthom.com/job_list.html' } }),
    pageUrl: (u, p) => u + '?page=' + p,
    lastPage: json => json.last_page,
    maxPages: 7,
    parse: json => (json.data || []).map(x => {
      const category = pick(x, ['career_category', 'career_categories', 'categories', 'category', 'category_name']);
      return { title: x.title, category,
        company: pick(x, ['company_name', 'company', 'company_title', 'employer_name', 'employer', 'organization_name', 'organization']),
        location: pick(x, ['location', 'locations', 'location_name', 'province', 'work_location', 'city']),
        description: [category, pick(x, ['schedule', 'job_schedule', 'schedules']), pick(x, ['salary', 'salary_range']), pick(x, ['short_description'])].filter(Boolean).join(' · '),
        deadline: x.close_date,
        posted: pick(x, ['publish_date', 'published_date', 'posted_date', 'created_at', 'start_date']),
        link: 'https://www.bongthom.com/job_detail/view_details_' + x.id + '.html' };
    }) },

  // ---- CamHR: the JSON API its Jobs page calls (found with Chrome DevTools → Network → page-query) ----
  // Two lists: the newest jobs, plus a search for "intern" so internships are never missed. Same job twice = saved once.
  { name: 'camhr', enabled: true, type: 'json', label: 'CamHR', internshipOnly: false,
    urls: ['https://api.camhr.com/v1.0.0/jobs/simple/page-query?page=1&size=30',
           'https://api.camhr.com/v1.0.0/jobs/simple/page-query?page=1&size=30&locationId=0&jobTitleOrCompany=intern'],
    pageUrl: (u, p) => u.replace(/([?&])page=\d+/, '$1page=' + p),
    lastPage: json => Number(json.data && json.data.totalPage) || 1,
    maxPages: 8,
    parse: json => ((json.data && json.data.result) || []).map(x => {
      // CamHR sends some labels in Chinese; these are the common ones in plain English
      const ZH = { '全职': 'Full time', '兼职': 'Part time', '实习': 'Internship', '临时': 'Temporary', '合同': 'Contract', '面议': 'Negotiable' };
      const label = o => { const l = (o && o.label) || ''; return ZH[l] || (/[\u4e00-\u9fff]/.test(l) ? '' : l); };
      const term = label(x.termId), salary = label(x.salaryId);
      const pay = /\$\s?\d[\d,]*(?:\s*[-–~]\s*\$?\s?\d[\d,]*)?/.exec(x.title || '');
      return { title: String(x.title || '').replace(/\s+/g, ' ').trim(),
        company: (x.employer && x.employer.company) || pick(x, ['companyname', 'company_name', 'company']),
        location: x.cities || pick(x, ['locationname', 'location', 'city']),
        description: [term, pay ? pay[0] : salary, x.isurgent ? 'Urgent' : ''].filter(Boolean).join(' · '),
        posted: x.pubdate,
        // CHECK THIS: click a job on camhr.com and compare its address with this pattern; change it if different
        link: 'https://www.camhr.com/a/job/' + x.id };
    }) },

  // ---- JobNet: jobs are written straight into the search page (no separate JSON request) ----
  // Each job links to /job/<name>/<id>; the reader finds those links, takes the box around each one, and reads
  // title, company, place and date from its text. If JobNet changes its page, run: npm run test-source jobnet
  { name: 'jobnet', enabled: true, type: 'html', label: 'JobNet', internshipOnly: false,
    urls: ['https://www.jobnet.com.kh/jobs?kw=intern', 'https://www.jobnet.com.kh/jobs'],
    parse: ($, pageUrl) => {
      const JOB = /\/job\/[^/?#]+\/(\d+)/i;
      const idOf = a => (JOB.exec($(a).attr('href') || '') || [])[1];
      const clean = s => String(s || '').replace(/\bOrg_[A-Za-z0-9_]+\b/gi, ' ').replace(/\s+/g, ' ').trim();
      const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'svg']);
      const spaced = el => {                           // text in page order, skipping hidden/script nodes
        const out = [], walk = n => {
          if (n.type === 'text') out.push(n.data);
          else if (n.type === 'tag' && n.children) {
            if (SKIP_TAGS.has((n.name || '').toLowerCase())) return;
            const at = n.attribs || {};
            if ('hidden' in at || at['aria-hidden'] === 'true' || /sr-only|visually-hidden|d-none/i.test(at.class || '')) return;
            if (/display\s*:\s*none/i.test(at.style || '')) return;
            n.children.forEach(walk);
          }
        };
        $(el).each((_, n) => walk(n));
        return clean(out.join(' '));
      };
      const jobs = new Map();
      $('a[href]').each((_, a) => { const id = idOf(a); if (id) { if (!jobs.has(id)) jobs.set(id, []); jobs.get(id).push(a); } });
      const PLACES = ['Phnom Penh', 'Siem Reap', 'Battambang', 'Preah Sihanouk', 'Sihanoukville', 'Kampong Cham', 'Kampong Chhnang', 'Kampong Speu',
        'Kampong Thom', 'Kampot', 'Kandal', 'Kep', 'Koh Kong', 'Kratie', 'Mondulkiri', 'Ratanakiri', 'Oddar Meanchey', 'Pailin', 'Preah Vihear',
        'Prey Veng', 'Pursat', 'Stung Treng', 'Svay Rieng', 'Takeo', 'Tbong Khmum', 'Banteay Meanchey', 'Poipet'];
      return [...jobs.entries()].map(([id, links]) => {
        let card = $(links[0]);                         // grow to the biggest box that still holds only this one job
        while (card.parent().length && !card.parent().is('body')) {
          const p = card.parent(), ids = new Set(p.find('a[href]').map((_, a) => idOf(a)).get().filter(Boolean));
          if (ids.size > 1) break;
          card = p;
        }
        const text = spaced(card);
        const title = clean(spaced(card.find('a.search__job-title').first()))
          || links.map(a => spaced(a).replace(/\s+\)/g, ')').replace(/\(\s+/g, '(')).filter(t => t && !/^(view|apply|more)$/i.test(t)).sort((a, b) => b.length - a.length)[0]
          || clean(card.find('h1,h2,h3,h4').first().text());
        const company = clean(spaced(card.find('a.ClickTrack-EmpProfile').first()))
          || clean(card.find('a[href*="/company"], a[href*="/companies"], a[href*="/employer"]').first().text())
          || clean(card.find('img[alt]').map((_, i) => $(i).attr('alt')).get().find(a => a && !/logo|verified|icon/i.test(a)))
          || clean(card.find('*').filter((_, el) => $(el).children().length === 0).map((_, el) => $(el).text()).get()
               .map(clean).find(t => t && !title.includes(t) && !/salary|post|benefit|highlight|verified|view/i.test(t) && t.length < 80));
        const date = /\b(\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4})\b/.exec(text);
        const salary = /\$\s?\d[\d,]*(?:\s*[-–~]\s*\$?\s?\d[\d,]*)?/.exec(text);
        const place = PLACES.find(p => text.includes(p)) || '';
        let rest = text;
        [title, company, place, date && date[1], salary && salary[0]].filter(Boolean).forEach(x => { rest = rest.split(x).join(' '); });
        rest = rest
          .replace(/This Job has been (?:Verified )?as Real by the Company\.?/gi, ' ')
          .replace(/Get\s+'[^']*'\s+by\s+Email/gi, ' ')
          .replace(/Send me Similar Jobs/gi, ' ')
          .replace(/Login to (?:view|see) Salary|Verified|\bView\b|\bApply\b|\b0*\d+\s+Posts?\b/gi, ' ')
          .replace(/\s+([:.,])/g, '$1').replace(/\s+/g, ' ').trim();
        return { title, company, location: place,
          posted: date ? date[1] : null, paid: salary ? 1 : undefined,
          description: [salary && salary[0], rest.slice(0, 260)].filter(Boolean).join(' · '),
          link: $(links[0]).attr('href') };
      });
    } },

  // ---- CamboJob: server-rendered job list (30 jobs/page, paginated via /jobs/jobs_list/page/{N}.htm) ----
  { name: 'cambojob', enabled: true, type: 'html', label: 'CamboJob', internshipOnly: false,
    urls: ['https://www.cambojob.com/jobs/jobs_list.htm'],
    pageUrl: (u, p) => u.replace('jobs_list.htm', `jobs_list/page/${p}.htm`),
    lastPage: $ => Math.max(1, ...$('.content-page a[href*="page/"]').map((_, a) => Number((/page\/(\d+)/.exec($(a).attr('href') || '') || [])[1]) || 0).get()),
    maxPages: 6,
    parse: ($) => {
      const parseRelDate = s => {
        const t = String(s || '').trim();
        let m = /(\d+)\s*days?\s*ago/i.exec(t);
        if (m) return new Date(Date.now() - Number(m[1]) * 864e5).toISOString();
        if (/(\d+)\s*(?:hours?|mins?|minutes?)\s*ago|today|just now/i.test(t)) return new Date().toISOString();
        if (/^\d{4}[/-]\d{1,2}[/-]\d{1,2}/.test(t)) return t.replace(/\//g, '-');
        return null;
      };
      return $('.content-part2 > ul > li').map((_, li) => {
        const $li = $(li);
        const $a = $li.find('.left > a').first();
        const title = ($a.find('h3').first().text() || $a.text()).trim();
        const link = $a.attr('href') || $a.find('h3').attr('data-url') || '';
        const salary = $li.find('.left > h4').first().text().replace(/\s+/g, ' ').trim();
        const spans = $li.find('.left > h5 > span');
        const exp = spans.eq(0).text().trim();
        const edu = spans.eq(1).text().trim();
        const posted = parseRelDate(spans.eq(2).text());
        const company = $li.find('.right > h3').first().text().trim();
        const rawInd = $li.find('.right > p').filter((_, p) => $(p).find('img[src*="company_icon"]').length > 0).first().text().trim();
        const category = rawInd.split(/[·•]/)[0].replace(/\b(?:below\s*\d+|\d+-\d+\s*people|\d+\+\s*people)\b/gi, '').trim();
        const location = $li.find('.right > p').filter((_, p) => $(p).find('img[src*="address_icon"]').length > 0).first().text().trim();
        const descParts = [
          category && !/^other$/i.test(category) ? category : '',
          salary,
          exp && !/no limit/i.test(exp) ? 'Exp: ' + exp : '',
          edu && !/no limit/i.test(edu) ? edu : ''
        ].filter(Boolean);
        return { title, company, category, location, salary, posted, description: descParts.join(' · '), link };
      }).get().filter(x => x.title && x.link);
    } },

  // ---- Khmer Online Jobs: server-rendered job list (20 jobs/page, paginated via ?page={N}) ----
  { name: 'khmeronline', enabled: true, type: 'html', label: 'Khmer Online', internshipOnly: false,
    urls: ['https://www.khmeronlinejobs.com/jobs'],
    pageUrl: (u, p) => `${u}${u.includes('?') ? '&' : '?'}page=${p}`,
    lastPage: $ => Math.max(1, ...$('ul.pagination li a').map((_, a) => Number((/[?&]page=(\d+)/.exec($(a).attr('href') || '') || [])[1]) || 0).get()),
    maxPages: 6,
    parse: ($) => $('.jobs > .job').map((_, el) => {
      const $el = $(el);
      const $a = $el.find('.job-position a.position-title').first();
      const title = $a.text().trim();
      const link = $a.attr('href') || $el.attr('data-url') || '';
      const company = ($el.find('.job-company .company-name a').first().text()
        || $el.find('.company-phone a.value').first().text()
        || $el.find('.job-company .company-name').first().text()).trim();
      const schedule = $el.find('.job-schedule a.value').first().text().trim();
      const salary = $el.find('.job-salary .div-cell').last().text().replace(/\s+/g, ' ').trim();
      const deadline = $el.find('.job-closing-date .div-cell').last().text().replace(/(\d+)(?:st|nd|rd|th)\b/gi, '$1').trim();
      const category = $el.find('.job-category a.category-link').map((_, c) => $(c).text().trim()).get().filter(Boolean).join(', ');
      const locs = $el.find('.job-location .div-cell').last().find('a').map((_, l) => $(l).text().trim()).get().filter(Boolean);
      const location = locs.length ? locs.join(' / ') : $el.find('.job-location .div-cell').last().text().trim();
      const description = [category, schedule, salary].filter(Boolean).join(' · ');
      return { title, company, category, location, schedule, salary, deadline, description, link };
    }).get().filter(x => x.title && x.link) },

  // ---- MyWorld Careers: public Sourceflow JSON POST search API filtered to Cambodia ----
  { name: 'myworld', enabled: true, type: 'json', label: 'MyWorld', internshipOnly: false,
    urls: ['https://www.myworld-careers.com/_sf/api/v1/jobs/search.json'],
    request: p => ({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_search: {
          query: '',
          location: {},
          filters: {
            'b44ad061-07df-4880-9147-40592662c74c': [
              '7deddb97-3a86-4ee5-ac2f-29a2312eabd0',
              'e7192dc9-2d48-41cb-9053-f374d4baa80f',
              '68ce687c-01cd-476b-a92e-aeec31848d63',
              'b96cd9fb-fa5a-4c79-bc12-4a1ae2f30b11'
            ]
          },
          commute_filter: {},
          offset: (p - 1) * 20,
          jobs_per_page: 20
        }
      })
    }),
    pageUrl: (u, _p) => u,
    lastPage: json => Math.ceil((Number(json && json.total_size) || 0) / 20) || 1,
    maxPages: 5,
    parse: json => (json.results || []).map(r => (r && r.job) || r).filter(Boolean).filter(x => {
      if (x.country && !/cambodia/i.test(String(x.country))) return false;
      const locStr = String(x.location || x.original_location || (x.addresses && x.addresses[0]) || '');
      if (/\b(thailand|bangkok|laos|vientiane|myanmar|yangon|philippines|manila|malaysia)\b/i.test(locStr) && !/cambodia|phnom penh/i.test(locStr)) return false;
      return true;
    }).map(x => {
      const catVal = name => {
        if (!Array.isArray(x.categories)) return '';
        const grp = x.categories.find(c => c && String(c.name || '').toLowerCase() === name.toLowerCase());
        return grp && Array.isArray(grp.values) ? grp.values.map(v => v && v.name).filter(Boolean).join(', ') : '';
      };
      const toIso = v => {
        if (v == null || v === '') return null;
        if (typeof v === 'number' || /^\d{9,13}$/.test(String(v))) {
          const n = Number(v);
          return new Date(n < 1e12 ? n * 1000 : n).toISOString();
        }
        return String(v);
      };
      const rawTitle = decodeEntities(x.title || '');
      const m = /^(.+?)\s+at\s+(?:an?\s+|one of (?:the|our)\s+)?(.+?)(?:\s+in\s+(?:Phnom Penh|Siem Reap|Sihanoukville|Preah Sihanouk|Pursat|Battambang|Cambodia)[^,]*(?:,\s*Cambodia)?)?$/i.exec(rawTitle);
      const title = m ? m[1].trim() : rawTitle;
      const company = m ? m[2].trim() : 'MyWorld Careers';
      const low = Number(x.salary_low) || 0, high = Number(x.salary_high) || 0;
      const salary = x.salary_package || catVal('Salary') || (low > 0 ? `$${Math.round(low)}${high > low ? ' – $' + Math.round(high) : '+'}` : '');
      const sector = asText(x.sector) || catVal('Sector');
      const schedule = (Array.isArray(x.employmentTypes) && x.employmentTypes.filter(Boolean).join(', ')) || catVal('Type');
      let snippet = decodeEntities(x.summary || x.description || '');
      snippet = snippet.replace(/^Job Description\s*/i, '');
      if (rawTitle && snippet.toLowerCase().startsWith(rawTitle.toLowerCase())) snippet = snippet.slice(rawTitle.length).trim();
      snippet = snippet.slice(0, 200);
      const locVals = catVal('Locations').split(',').map(s => s.trim()).filter(s => s && !/^cambodia$/i.test(s));
      const location = x.city || locVals.join(' / ') || x.original_location || (x.addresses && x.addresses[0]) || 'Phnom Penh';
      return {
        title, company, category: sector, location, schedule, salary,
        posted: toIso(x.displayed_posting_date || x.published_at || x.created_at),
        deadline: toIso(x.expires_at),
        description: [sector, schedule, salary, snippet].filter(Boolean).join(' · '),
        link: x.hosted_job_url || (x.url_slug ? 'https://www.myworld-careers.com/jobs/' + x.url_slug : '')
      };
    }) },

  // ---- HRINC Jobs: public Angular SSR HTML job cards (no auth tokens used) ----
  { name: 'hrinc', enabled: true, type: 'html', label: 'HRINC', internshipOnly: false,
    urls: ['https://www.hrincjobs.com/all-jobs'],
    parse: ($) => {
      const seen = new Set();
      const out = [];
      $('app-job-card').each((_, card) => {
        const $card = $(card);
        const $a = $card.find('a.job-title-link').first();
        const link = $a.attr('href') || '';
        const idM = /\/job-detail\/(\d+)/.exec(link);
        const key = idM ? idM[1] : link;
        if (!key || seen.has(key)) return;
        seen.add(key);
        const title = $a.text().trim();
        const company = $card.find('a.company-link').first().text().trim()
          || $card.find('a.logo-link img').first().attr('alt') || '';
        let deadline = $card.find('mat-icon').filter((_, i) => $(i).text().trim() === 'calendar_today').first().next('span').text().trim();
        if (!deadline) {
          const dm = /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},\s+\d{4})/.exec($card.text());
          deadline = dm ? dm[1] : null;
        }
        out.push({
          title, company, location: 'Phnom Penh',
          deadline: deadline || null,
          description: '',
          link
        });
      });
      return out.filter(x => x.title && x.link);
    } },

  // ---- TEMPLATE: a normal HTML page (only works if the listings are in the page source, not loaded by JavaScript) ----
  { name: 'example-html', enabled: false, type: 'html', label: 'SiteName',
    urls: ['https://example.com/jobs?q=intern'], list: '.job-card',
    fields: { title: '.job-title', company: '.company', location: '.location', description: '.summary', deadline: '.deadline', link: { sel: 'a.job-title', attr: 'href' } },
    internshipOnly: true }
];
