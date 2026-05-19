function normText(s) {
  return (s || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

function normLinkedIn(url) {
  if (!url || typeof url !== 'string') return '';
  let u = url.trim().toLowerCase();
  if (!u.includes('linkedin.com')) return '';
  u = u.split('?')[0].replace(/\/+$/, '');
  const m = u.match(/linkedin\.com\/in\/([^/]+)/);
  return m ? `linkedin.com/in/${m[1]}` : '';
}

function normEmail(email) {
  if (!email || typeof email !== 'string') return '';
  const e = email.trim().toLowerCase();
  return e.includes('@') ? e : '';
}

function duplicateKey(name, company, linkedinUrl, email) {
  const li = normLinkedIn(linkedinUrl);
  if (li) return `li:${li}`;
  const em = normEmail(email);
  if (em) return `em:${em}`;
  const n = normText(name);
  const c = normText(company);
  if (n && c) return `nc:${n}|${c}`;
  if (n) return `n:${n}`;
  return '';
}

function nameFromLinkedInUrl(url) {
  const m = (url || '').match(/linkedin\.com\/in\/([^/?]+)/i);
  if (!m) return '';
  return m[1]
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

function parseContactField(contact) {
  const raw = (contact || '').trim();
  if (!raw) return { linkedin_url: '', email: '' };
  if (/^https?:\/\//i.test(raw) && raw.includes('linkedin.com')) {
    return { linkedin_url: raw, email: '' };
  }
  if (raw.includes('@')) {
    return { linkedin_url: '', email: raw };
  }
  return { linkedin_url: raw, email: '' };
}

module.exports = {
  normText,
  normLinkedIn,
  normEmail,
  duplicateKey,
  nameFromLinkedInUrl,
  parseContactField,
};
