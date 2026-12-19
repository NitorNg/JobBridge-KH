// One entry per website. Set enabled:true once you have tested it with:  npm run test-source <name>
// Before scraping a site: read its terms of use, prefer an official API/RSS, and keep the delay polite.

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
        description: [category, pick(x, ['schedule', 'job_schedule', 'schedules']), pick(x, ['salary', 'salary_range'])].filter(Boolean).join(' · '),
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
      const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
      const spaced = el => {                           // text in page order, with a space between pieces
        const out = [], walk = n => { if (n.type === 'text') out.push(n.data); else if (n.type === 'tag' && n.children) n.children.forEach(walk); };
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
        const title = links.map(a => spaced(a).replace(/\s+\)/g, ')').replace(/\(\s+/g, '(')).filter(t => t && !/^(view|apply|more)$/i.test(t)).sort((a, b) => b.length - a.length)[0]
          || clean(card.find('h1,h2,h3,h4').first().text());
        const company = clean(card.find('a[href*="/company"], a[href*="/companies"], a[href*="/employer"]').first().text())
          || clean(card.find('img[alt]').map((_, i) => $(i).attr('alt')).get().find(a => a && !/logo|verified|icon/i.test(a)))
          || clean(card.find('*').filter((_, el) => $(el).children().length === 0).map((_, el) => $(el).text()).get()
               .map(clean).find(t => t && !title.includes(t) && !/salary|post|benefit|highlight|verified|view/i.test(t) && t.length < 80));
        const date = /\b(\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4})\b/.exec(text);
        const salary = /\$\s?\d[\d,]*(?:\s*[-–~]\s*\$?\s?\d[\d,]*)?/.exec(text);
        const place = PLACES.find(p => text.includes(p)) || '';
        let rest = text;
        [title, company, place, date && date[1], salary && salary[0]].filter(Boolean).forEach(x => { rest = rest.split(x).join(' '); });
        rest = rest.replace(/Login to view Salary|Verified|\bView\b|\bApply\b/gi, ' ').replace(/\s+([:.,])/g, '$1').replace(/\s+/g, ' ').trim();
        return { title, company, location: place,
          posted: date ? date[1] : null, paid: salary ? 1 : undefined,
          description: [salary && salary[0], rest.slice(0, 220)].filter(Boolean).join(' · '),
          link: $(links[0]).attr('href') };
      });
    } },

  // ---- TEMPLATE: a normal HTML page (only works if the listings are in the page source, not loaded by JavaScript) ----
  { name: 'example-html', enabled: false, type: 'html', label: 'SiteName',
    urls: ['https://example.com/jobs?q=intern'], list: '.job-card',
    fields: { title: '.job-title', company: '.company', location: '.location', description: '.summary', deadline: '.deadline', link: { sel: 'a.job-title', attr: 'href' } },
    internshipOnly: true }
];
