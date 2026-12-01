const crypto = require('crypto');

// Cookie-backed, short-lived session. No API or Sheet data is available until
// CRM_DASHBOARD_PASSWORD is explicitly configured on the server.
const SESSION_HOURS = 12;
const sessions = new Map();
const rateLimit = new Map();

function password() { return process.env.CRM_DASHBOARD_PASSWORD || ''; }
function safeEqual(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}
function readCookie(req) {
  const raw = req.headers.cookie || '';
  const match = raw.match(/(?:^|;\s*)ont_crm=([^;]+)/);
  return match ? match[1] : '';
}
function authorized(req) {
  const token = readCookie(req);
  const expiry = sessions.get(token);
  if (!token || !expiry) return false;
  if (expiry <= Date.now()) { sessions.delete(token); return false; }
  return true;
}
function cookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict', path: '/', maxAge: SESSION_HOURS * 3600000 };
}
function guard(req, res, next) {
  if (req.path === '/health') return next();
  if (req.path === '/crm/login' || req.path === '/crm/session' || req.path === '/crm/logout') return next();
  if (!authorized(req)) return res.status(401).json({ error: 'Sign in to ONT CRM first.' });
  // This version is intentionally read-only. The old agent endpoints are not
  // authorised to send emails, change statuses, or write to the Google Sheet.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !req.path.startsWith('/crm/')) {
    return res.status(403).json({ error: 'Legacy write and agent actions are disabled in CRM read-only mode.' });
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.get('origin');
    const host = req.get('host');
    let sameOrigin = false;
    try { sameOrigin = !!origin && !!host && new URL(origin).host === host; } catch {}
    if (!sameOrigin) {
      return res.status(403).json({ error: 'Same-origin requests only.' });
    }
  }
  next();
}
function login(req, res) {
  const ip = req.ip || 'unknown';
  const state = rateLimit.get(ip) || { attempts: 0, until: 0 };
  if (Date.now() < state.until) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  if (!password()) return res.status(503).json({ error: 'CRM_DASHBOARD_PASSWORD is not configured on the server.' });
  if (typeof req.body?.password !== 'string' || !safeEqual(req.body.password, password())) {
    state.attempts += 1;
    if (state.attempts >= 5) { state.until = Date.now() + 15 * 60 * 1000; state.attempts = 0; }
    rateLimit.set(ip, state);
    return res.status(401).json({ error: 'Incorrect password.' });
  }
  rateLimit.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_HOURS * 3600000);
  res.cookie('ont_crm', token, cookieOptions());
  res.json({ authenticated: true });
}
function logout(req, res) {
  sessions.delete(readCookie(req));
  res.clearCookie('ont_crm', cookieOptions());
  res.json({ authenticated: false });
}
function session(req, res) { res.json({ authenticated: authorized(req), configured: !!password() }); }

module.exports = { guard, login, logout, session };
