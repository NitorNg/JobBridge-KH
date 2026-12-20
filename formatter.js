// Unified text normalization, salary parsing, and metadata classification across all job sources.

const NAMED_ENTITIES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  hellip: '…', bull: '·', middot: '·'
};

function decodeEntities(str) {
  if (str == null) return '';
  let s = String(str);
  s = s.replace(/<[^>]+>/g, ' ');
  s = s.replace(/&([a-z]+);/gi, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
  s = s.replace(/&#(\d+);/g, (_, n) => {
    const cp = Number(n);
    return cp >= 32 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ' ';
  });
  s = s.replace(/&#x([0-9a-f]+);/gi, (_, h) => {
    const cp = parseInt(h, 16);
    return cp >= 32 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ' ';
  });
  s = s.replace(/[\u00A0]/g, ' ');
  s = s.replace(/[\u200B-\u200F\uFEFF\u00AD]/g, '');
  return s.replace(/\s+/g, ' ').trim();
}

function parseSalaryNum(numStr, hasK) {
  const n = Number(String(numStr || '').replace(/,/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  const val = Math.round(hasK ? n * 1000 : n);
  return val >= 30 && val <= 30000 ? val : null;
}

const fmtUsd = n => '$' + Math.round(n).toLocaleString('en-US');

function extractSalary(text) {
  const s = decodeEntities(text);
  if (!s) return { min: null, max: null, label: '' };

  // 1a. Prefix currency range: $0.5K-0.7K/M, $ 800 - $ 1,000, $400 ~ $800, USD 400 to USD 800
  let m = /(?:usd\s*|\$)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*(?:-|–|~|\bto\b)\s*(?:usd\s*|\$)?\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?(?:\s*\/\s*m(?:onth)?)?/i.exec(s);
  if (m) {
    const rightK = !!m[4];
    const leftK = !!m[2] || (rightK && Number(m[1].replace(/,/g, '')) < 30);
    const a = parseSalaryNum(m[1], leftK), b = parseSalaryNum(m[3], rightK);
    if (a && b) {
      const min = Math.min(a, b), max = Math.max(a, b);
      return { min, max, label: min === max ? fmtUsd(min) : `${fmtUsd(min)} – ${fmtUsd(max)}` };
    }
  }

  // 1b. Suffix currency range: 400 - 800 USD, 300$ - 500$
  m = /\b(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*\$?\s*(?:-|–|~|\bto\b)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*(?:\$|\busd\b)/i.exec(s);
  if (m) {
    const rightK = !!m[4];
    const leftK = !!m[2] || (rightK && Number(m[1].replace(/,/g, '')) < 30);
    const a = parseSalaryNum(m[1], leftK), b = parseSalaryNum(m[3], rightK);
    if (a && b) {
      const min = Math.min(a, b), max = Math.max(a, b);
      return { min, max, label: min === max ? fmtUsd(min) : `${fmtUsd(min)} – ${fmtUsd(max)}` };
    }
  }

  // 2. "Up to USD 1,000" / "Up to 1500 USD" / "Up to $800"
  m = /\bup\s*to\s*(?:(?:usd\s*|\$)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?|(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*(?:\$|\busd\b))/i.exec(s);
  if (m) {
    const val = parseSalaryNum(m[1] || m[3], !!(m[2] || m[4]));
    if (val) return { min: null, max: val, label: `Up to ${fmtUsd(val)}` };
  }

  // 3. Open-ended minimum: $800+, 800$+, USD 500+, from $300
  m = /(?:(?:usd\s*|\$)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*\+|(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*(?:\$|\busd\b)\s*\+|\b(?:from|starting(?:\s+at)?)\s*(?:usd\s*|\$)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?)/i.exec(s);
  if (m) {
    const val = parseSalaryNum(m[1] || m[3] || m[5], !!(m[2] || m[4] || m[6]));
    if (val) return { min: val, max: null, label: `${fmtUsd(val)}+` };
  }

  // 4. Single amount: $400, USD 500, 400$, 500 USD
  m = /(?:(?:usd\s*|\$)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?|(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kK])?\s*(?:\$|\busd\b))/i.exec(s);
  if (m) {
    const val = parseSalaryNum(m[1] || m[3], !!(m[2] || m[4]));
    if (val) return { min: val, max: val, label: fmtUsd(val) };
  }

  return { min: null, max: null, label: '' };
}

const UPPER_ACRONYMS = new Set([
  'IT', 'HR', 'QA', 'QC', 'UX', 'UI', 'AI', 'ML', 'BI', 'ERP', 'CRM', 'POS', 'API', 'SQL', 'PHP', 'AWS',
  'SEO', 'SEM', 'PR', 'CSR', 'NGO', 'UN', 'UNDP', 'UNICEF', 'SME', 'VIP', 'CEO', 'CFO', 'CTO', 'COO',
  'GM', 'VP', 'AVP', 'B2B', 'B2C', 'M&E', 'SRHR', 'JCB', 'CBC', 'NSSF', 'GSA', 'MEP', 'HVAC', 'CAD',
  'ATM', 'KYC', 'AML', 'PLC', 'LLC', 'F&B', 'R&D', 'P&L', 'L&D', 'HSE', 'SHE', 'ISO', 'KPI', 'ICT',
  'IOT', 'NOC', 'SOC', 'DBA', 'SDK', 'IOS', 'PCMC', 'MM', 'SDF', 'ISRS', 'FIS', 'AIA', 'ABA', 'LOLC',
  'RMA', 'KPMG', 'PPC', 'MVL', 'TADA', 'OPMS', 'BBE', 'NPHC', 'CCC', 'IHH', 'PEB', 'GIZ', 'USAID',
  'JICA', 'KOICA', 'WHO', 'ADB', 'IMF', 'WTO', 'SMEs'
]);

const MINOR_WORDS = new Set(['and', 'or', 'of', 'in', 'at', 'for', 'to', 'with', 'on', 'by', 'the', 'a', 'an', 'via', 'as']);

const COMPANY_TITLE_SHORT = new Set([
  'BANK', 'FINE', 'EDGE', 'FOOD', 'STAR', 'GOLD', 'BLUE', 'REAL', 'CITY', 'PARK', 'LAND', 'AUTO',
  'LINK', 'DATA', 'TECH', 'ASIA', 'LIFE', 'CARE', 'HOME', 'PLUS', 'LINE', 'CORE', 'NEXT', 'OPEN',
  'TRUE', 'SAFE', 'FAST', 'FREE', 'PORT', 'CODE', 'KEY', 'NEW', 'TOP', 'ONE', 'TWO', 'PRO', 'RED',
  'AND', 'THE', 'FOR', 'OF', 'IN', 'ON', 'AT', 'TO', 'BY', 'WITH', 'LTD', 'PLC'
]);

function isShouting(str, minLatin) {
  const letters = str.match(/[A-Za-z]/g);
  if (!letters || letters.length < minLatin) return false;
  const upper = letters.filter(c => c >= 'A' && c <= 'Z').length;
  return upper / letters.length >= 0.85;
}

function titleCaseToken(token, forceCap, companyMode) {
  if (!/[A-Za-z]/.test(token)) return token;
  // Handle slash or hyphen joined sub-parts
  if (token.includes('/') && !UPPER_ACRONYMS.has(token.toUpperCase())) {
    return token.split('/').map((p, idx) => titleCaseToken(p, forceCap || idx > 0, companyMode)).join('/');
  }
  if (token.includes('-') && token.length > 2) {
    return token.split('-').map((p, idx) => titleCaseToken(p, forceCap || idx > 0, companyMode)).join('-');
  }
  const m = /^([^A-Za-z0-9]*)([A-Za-z0-9&'.]+)([^A-Za-z0-9]*)$/.exec(token);
  if (!m) return token;
  const [, pre, core, post] = m;
  const up = core.toUpperCase();
  const low = core.toLowerCase();

  if (UPPER_ACRONYMS.has(up)) return pre + up + post;
  if (companyMode) {
    // Keep 2-4 letter brand acronyms uppercase unless it's a common English short word
    if (/^[A-Z0-9&'.]{2,4}$/.test(core) && !COMPANY_TITLE_SHORT.has(up.replace(/\.$/, ''))) {
      return pre + core + post;
    }
    if (up === 'CO.' || up === 'CO') return pre + 'Co.' + post;
    if (up === 'LTD.' || up === 'LTD') return pre + 'Ltd.' + post;
    if (up === 'PLC.' || up === 'PLC') return pre + 'Plc' + post;
    if (!forceCap && MINOR_WORDS.has(low)) return pre + low + post;
    return pre + low.charAt(0).toUpperCase() + low.slice(1) + post;
  }

  if (!forceCap && MINOR_WORDS.has(low)) return pre + low + post;
  return pre + low.charAt(0).toUpperCase() + low.slice(1) + post;
}

function smartCase(str, companyMode = false) {
  const parts = str.split(/(\s+)/);
  let afterBreak = true;
  return parts.map(part => {
    if (/^\s+$/.test(part)) return part;
    if (/^[–—:|/(-]+$/.test(part)) { afterBreak = true; return part; }
    const startsParen = part.startsWith('(') || part.startsWith('[');
    const out = titleCaseToken(part, afterBreak || startsParen, companyMode);
    afterBreak = /[:–—/]$/.test(part);
    return out;
  }).join('');
}

function cleanTitle(rawTitle) {
  let s = decodeEntities(rawTitle);
  if (!s) return '';

  // Remove scraper/DOM tracking tokens (e.g. Org_JT1_with_bool_paras_100)
  s = s.replace(/\bOrg_[A-Za-z0-9_]+\b/gi, ' ');
  s = s.replace(/\bwith_bool_paras_\d+\b/gi, ' ');
  s = s.replace(/\b[A-Za-z]{2,}\d*_[A-Za-z0-9]+_[A-Za-z0-9_]+\b/g, ' ');

  // Replace remaining word-joining underscores with clean en-dash
  s = s.replace(/([A-Za-z0-9])\s*_\s*([A-Za-z0-9])/g, '$1 – $2');

  // Strip headcount & urgency noise
  s = s.replace(/\(\s*0*\d+\s*(?:posts?|positions?|pax|vacanc(?:y|ies))\s*\)/gi, ' ');
  s = s.replace(/\[\s*0*\d+\s*(?:posts?|positions?|pax|vacanc(?:y|ies))\s*\]/gi, ' ');
  s = s.replace(/\[\s*urgent[^\]]*\]|\(\s*urgent[^)]*\)/gi, ' ');
  s = s.replace(/\s*[-–—|]?\s*\burgent!+$/gi, '');

  // Strip inline parenthesized salary blocks
  s = s.replace(/\(\s*(?:up\s*to\s*)?(?:usd\s*|\$)\s*[\d,.]+\s*[kK]?(?:\s*(?:-|–|~|\bto\b)\s*(?:usd\s*|\$)?\s*[\d,.]+\s*[kK]?)?\s*\+?\s*(?:\/\s*m(?:onth)?)?(?:\s*(?:plus|\+)\s*(?:commission|incentive|bonus)s?)?\s*\)/gi, ' ');
  s = s.replace(/\(\s*(?:up\s*to\s*)?[\d,.]+\s*[kK]?\s*(?:\$|\busd\b)\s*\+?(?:\s*(?:-|–|~|\bto\b)\s*[\d,.]+\s*[kK]?\s*(?:\$|\busd\b)?\s*\+?)?\s*\)/gi, ' ');

  // Strip trailing salary blocks
  s = s.replace(/(?:\s*[-–—|]\s*|\s+)(?:up\s*to\s*)?(?:usd\s*|\$)\s*[\d,.]+\s*[kK]?(?:\s*(?:-|–|~|\bto\b)\s*(?:usd\s*|\$)?\s*[\d,.]+\s*[kK]?)?\s*\+?(?:\s*\/\s*m(?:onth)?)?(?:\s*\(?\s*(?:plus|\+)\s*(?:commission|incentive|bonus)s?\s*\)?)?\s*$/i, '');
  s = s.replace(/(?:\s*[-–—|]\s*|\s+)(?:up\s*to\s*)?[\d,.]+\s*[kK]?\s*(?:\$|\busd\b)\s*\+?(?:\s*\(?\s*(?:plus|\+)\s*(?:commission|incentive|bonus)s?\s*\)?)?\s*$/i, '');

  // Fix spacing around parens & brackets
  s = s.replace(/([A-Za-z0-9])\(/g, '$1 (');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  s = s.replace(/\[\s+/g, '[').replace(/\s+\]/g, ']');
  s = s.replace(/\(\s*\)|\[\s*\]/g, ' ');

  // Normalize uneven slash spacing (keep compact UX/UI, QA/QC, B2B/B2C intact)
  s = s.replace(/(\S)\s+\/(\S)/g, '$1 / $2').replace(/(\S)\/\s+(\S)/g, '$1 / $2');

  // Normalize spaced dashes to en-dash
  s = s.replace(/\s+--+\s+|\s+-\s+|\s+–\s+/g, ' – ');
  s = s.replace(/,,+/g, ',').replace(/!!+/g, '');
  s = s.replace(/\s+/g, ' ').trim();
  s = s.replace(/^[-–—:|,/]+\s*|\s*[-–—:|,/]+$/g, '').trim();

  if (isShouting(s, 5)) s = smartCase(s, false);
  return s;
}

function cleanCompany(rawCompany) {
  let s = decodeEntities(rawCompany);
  if (!s) return '';

  s = s.replace(/\bOrg_[A-Za-z0-9_]+\b/gi, ' ');
  s = s.replace(/([A-Za-z0-9])\(/g, '$1 (').replace(/\)([A-Za-z0-9])/g, ') $1');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  s = s.replace(/,,+/g, ',');

  // Check shouting before normalizing legal suffixes so we catch companies whose only lowercase is "Co., Ltd."
  const shouting = isShouting(s, 6);

  // Normalize Co., Ltd. and Plc variants
  s = s.replace(/,?\s*\bco[.,\s]+ltd\.?(?=\s|$|\))/gi, ' Co., Ltd.');
  s = s.replace(/\bplc\.?(?=\s|$|\))/gi, 'Plc');
  s = s.replace(/\s+/g, ' ').trim();

  if (shouting) {
    s = smartCase(s, true);
    // Ensure legal suffix stays exact after smartCase
    s = s.replace(/,?\s*\bco[.,\s]+ltd\.?(?=\s|$|\))/gi, ' Co., Ltd.');
    s = s.replace(/\bplc\.?(?=\s|$|\))/gi, 'Plc');
  }
  return s.replace(/\s+/g, ' ').replace(/^[-–—:|,/]+\s*|\s*[-–—:|,]+$/g, '').trim();
}

const LOCATION_CANON = [
  [/^(?:phnom\s*penh|pp)$/i, 'Phnom Penh'],
  [/^(?:sihanouk\s*ville|preah\s*sihanouk(?:ville)?|kompong\s*som|kampong\s*som)$/i, 'Preah Sihanouk'],
  [/^(?:siem\s*reap|siemreap)$/i, 'Siem Reap'],
  [/^(?:battambang|battambong)$/i, 'Battambang'],
  [/^(?:tboung\s*khmum|tbong\s*khmum)$/i, 'Tbong Khmum'],
  [/^(?:oddar\s*mean\s*chey|oudor\s*meanchey|oudormeanchey)$/i, 'Oddar Meanchey'],
  [/^(?:ratanakiri|rattanakiri|rattana(?:k)?)$/i, 'Ratanakiri'],
  [/^(?:preah\s*vihear?|presh\s*vihear|preshvihear)$/i, 'Preah Vihear'],
  [/^(?:banteay\s*mean\s*chey|banteay\s*meanchey)$/i, 'Banteay Meanchey'],
  [/^(?:kampong\s*cham|kompong\s*cham)$/i, 'Kampong Cham'],
  [/^(?:kampong\s*chhnang|kompong\s*chhnang)$/i, 'Kampong Chhnang'],
  [/^(?:kampong\s*speu|kompong\s*speu)$/i, 'Kampong Speu'],
  [/^(?:kampong\s*thom|kompong\s*thom)$/i, 'Kampong Thom'],
  [/^(?:kandal)$/i, 'Kandal'],
  [/^(?:kampot)$/i, 'Kampot'],
  [/^(?:kep)$/i, 'Kep'],
  [/^(?:koh\s*kong)$/i, 'Koh Kong'],
  [/^(?:kratie|kratié)$/i, 'Kratie'],
  [/^(?:mondulkiri|mondul\s*kiri)$/i, 'Mondulkiri'],
  [/^(?:pailin)$/i, 'Pailin'],
  [/^(?:prey\s*veng)$/i, 'Prey Veng'],
  [/^(?:pursat)$/i, 'Pursat'],
  [/^(?:stung\s*treng)$/i, 'Stung Treng'],
  [/^(?:svay\s*rieng)$/i, 'Svay Rieng'],
  [/^(?:takeo|takéo)$/i, 'Takeo'],
  [/^(?:poipet)$/i, 'Poipet']
];

function canonSingleLocation(part) {
  let p = decodeEntities(part)
    .replace(/\(\s*cambodia\s*\)/gi, '')
    .replace(/,?\s*\bcambodia\b/gi, '')
    .replace(/\bcity\b/gi, '')
    .replace(/\bprovince\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!p) return '';
  for (const [re, name] of LOCATION_CANON) {
    if (re.test(p)) return name;
  }
  return p;
}

function cleanLocation(rawLocation) {
  const s = decodeEntities(rawLocation);
  if (!s) return 'Cambodia';
  if (/\b(provinces|nationwide|all provinces|multiple provinces)\b/i.test(s)) return 'Multiple Provinces';

  const parts = s.split(/[\/,;]+/).map(canonSingleLocation).filter(Boolean);
  const uniq = [...new Set(parts)];
  if (!uniq.length) return 'Cambodia';
  if (uniq.length > 2) return 'Multiple Provinces';
  return uniq.join(' / ');
}

function cleanDescription(rawDesc, salaryLabel = '') {
  let s = decodeEntities(rawDesc);

  // Strip site boilerplate noise
  s = s.replace(/This Job has been (?:Verified )?as Real by the Company\.?/gi, ' ');
  s = s.replace(/Get\s+'[^']*'\s+by\s+Email/gi, ' ');
  s = s.replace(/Send me Similar Jobs/gi, ' ');
  s = s.replace(/Login to (?:view|see) Salary/gi, ' ');
  s = s.replace(/\bOrg_[A-Za-z0-9_]+\b/gi, ' ');
  s = s.replace(/\b0*\d+\s+Posts?\b/gi, ' ');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');

  const rawParts = s.split(/\s*[·•|]\s*/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const cleaned = [];
  const seen = new Set();

  for (let p of rawParts) {
    // Normalize short pure-salary segment
    if (p.length <= 35 && /(?:\$|usd)/i.test(p)) {
      const sal = extractSalary(p);
      if (sal.label) p = sal.label;
    }
    const key = p.toLowerCase();
    if (!key || seen.has(key)) continue;
    // Skip generic "Negotiable" if we already have an explicit salary figure
    if (salaryLabel && /^negotiable$/i.test(p)) continue;
    seen.add(key);
    cleaned.push(p);
  }

  if (salaryLabel && !cleaned.some(p => /\$/.test(p))) {
    cleaned.unshift(salaryLabel);
  }

  const joined = cleaned.join(' · ').replace(/\s+/g, ' ').trim();
  if (joined.length <= 360) return joined;
  return joined.slice(0, 360).replace(/\s+\S*$/, '').trim();
}

function detectKind(title, typeOrLevelHint = '') {
  const text = `${decodeEntities(title)} ${decodeEntities(typeOrLevelHint)}`;
  return /\b(intern|interns|internship|internships|trainee|trainees|traineeship|apprentice|apprenticeship)\b|កម្មសិក្សា|ហាត់ការ|实习/i.test(text)
    ? 'internship'
    : 'job';
}

function detectSchedule(text) {
  const s = decodeEntities(text);
  if (!s) return '';
  if (/\bpart[\s-]?time\b|兼职|ក្រៅម៉ោង/i.test(s)) return 'part-time';
  if (/\b(contract|freelance|consultant|consultancy|temporary|project[\s-]?based)\b|合同|临时/i.test(s)) return 'contract';
  if (/\b(full[\s-]?time|permanent)\b|全职|ពេញម៉ោង/i.test(s)) return 'full-time';
  return '';
}

function detectLevel(title, desc = '', kind = 'job') {
  if (kind === 'internship') return 'entry';
  const t = decodeEntities(title);
  const d = decodeEntities(desc);
  if (/\b(senior|sr\.?|manager|director|head of|chief|lead|principal|vp|vice president|gm|general manager|supervisor)\b|ប្រធាន|គ្រប់គ្រង|经理|主管|总监/i.test(t) ||
      /level:\s*senior/i.test(d)) {
    return 'senior';
  }
  if (/\b(junior|jr\.?|entry[\s-]?level|fresh\s*grad(?:uate)?|assistant|trainee|intern|clerk|receptionist)\b/i.test(t) ||
      /level:\s*junior|no experience|\b0\s*(?:[-–~to]+\s*1)?\s*years?\b|exp:\s*(?:no limit|fresh|below 1)/i.test(d)) {
    return 'entry';
  }
  if (/\b(mid[\s-]?level|officer|specialist|executive|coordinator|analyst|engineer|developer|accountant|designer|architect|representative)\b/i.test(t) ||
      /level:\s*medium|\b[1-4]\s*[-–~to]+\s*[2-6]\s*years?\b/i.test(d)) {
    return 'mid';
  }
  return '';
}

function detectLang(title) {
  const s = decodeEntities(title);
  if (/[\u1780-\u17FF]/.test(s)) return 'km';
  if (/[\u4E00-\u9FFF]/.test(s)) return 'zh';
  return 'en';
}

module.exports = {
  decodeEntities,
  extractSalary,
  cleanTitle,
  cleanCompany,
  cleanLocation,
  cleanDescription,
  detectKind,
  detectSchedule,
  detectLevel,
  detectLang
};
