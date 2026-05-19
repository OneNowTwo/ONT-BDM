const settings = require('../services/settings');
const { normText, normLinkedIn, nameFromLinkedInUrl } = require('./normalize');

const POSITIVE = [
  { re: /sydney|nsw|new south wales/i, pts: 2, reason: 'Sydney/NSW signal' },
  { re: /commercial property|commercial real estate|cre\b/i, pts: 3, reason: 'Commercial property' },
  { re: /industrial|logistics|warehouse/i, pts: 2, reason: 'Industrial/logistics' },
  { re: /office leasing|retail leasing|leasing executive/i, pts: 2, reason: 'Leasing focus' },
  { re: /commercial sales|sales and leasing/i, pts: 2, reason: 'Commercial sales' },
  { re: /property marketing|asset manager|development manager/i, pts: 2, reason: 'Relevant role type' },
  { re: /colliers|jll|cbre|cushman|savills|knight frank|ray white commercial|rwc\b|burgess rawson/i, pts: 2, reason: 'Known agency' },
  { re: /director|head of|senior|partner|principal/i, pts: 1, reason: 'Senior/decision-maker title' },
  { re: /linkedin\.com\/in\//i, pts: 2, reason: 'LinkedIn profile URL' },
];

const NEGATIVE = [
  { re: /residential only|buyers agent|buyer's agent/i, pts: -4, reason: 'Residential/buyers agent' },
  { re: /recruiter|recruitment|student|intern\b/i, pts: -3, reason: 'Irrelevant role' },
  { re: /mortgage|home loan|residential sales agent/i, pts: -2, reason: 'Residential skew' },
];

function textBlob(target) {
  return [target.title, target.snippet, target.source_url, target.search_query].filter(Boolean).join(' ');
}

function rawToProspectFields(target) {
  const url = target.source_url || '';
  const linkedin = url.includes('linkedin.com/in/') ? url.split('?')[0] : '';
  const name = target.title?.split('|')[0]?.split(' - ')[0]?.trim()
    || nameFromLinkedInUrl(linkedin)
    || '';
  let company = '';
  const titleLower = (target.title || '').toLowerCase();
  for (const agency of ['colliers', 'jll', 'cbre', 'cushman', 'savills', 'knight frank', 'ray white']) {
    if (titleLower.includes(agency)) {
      company = agency.replace(/\b\w/g, c => c.toUpperCase());
      break;
    }
  }
  if (!company && target.snippet) {
    const at = target.snippet.match(/at ([A-Z][A-Za-z\s&]+)/);
    if (at) company = at[1].trim().slice(0, 80);
  }

  let niche = 'Commercial Property';
  const blob = textBlob(target);
  if (/industrial|logistics|warehouse/i.test(blob)) niche = 'Industrial & Logistics Sales Agent';
  else if (/office leasing/i.test(blob)) niche = 'Office Leasing';
  else if (/retail leasing/i.test(blob)) niche = 'Retail Leasing';
  else if (/property marketing/i.test(blob)) niche = 'Property Marketing';
  else if (/commercial sales/i.test(blob)) niche = 'Commercial Sales and Leasing';

  return { name, company, niche, linkedin_url: linkedin, source_url: url, source_query: target.search_query };
}

function scoreTarget(target, { sheetDupKeys = new Set(), localDupKeys = new Set() } = {}) {
  const blob = textBlob(target);
  const reasons = [];
  let score = 0;

  for (const rule of POSITIVE) {
    if (rule.re.test(blob)) {
      score += rule.pts;
      reasons.push(`+${rule.pts}: ${rule.reason}`);
    }
  }
  for (const rule of NEGATIVE) {
    if (rule.re.test(blob)) {
      score += rule.pts;
      reasons.push(`${rule.pts}: ${rule.reason}`);
    }
  }

  const fields = rawToProspectFields(target);
  const li = normLinkedIn(fields.linkedin_url);
  const dupKey = li ? `li:${li}` : `raw:${normText(fields.name)}|${normText(fields.company)}`;

  if (sheetDupKeys.has(dupKey) || localDupKeys.has(dupKey)) {
    score = -10;
    reasons.push('Duplicate (sheet or local DB)');
  }

  const minScore = settings.getInt('MIN_HEURISTIC_SCORE', 5);
  return { score, reasons, fields, dupKey, passes: score >= minScore };
}

module.exports = { scoreTarget, rawToProspectFields, textBlob };
