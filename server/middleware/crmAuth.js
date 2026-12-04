const crypto = require('crypto');

// Roles are assigned by the server only. The guest role is for interface review,
// and must never be allowed to read the private CRM Sheets snapshot.
const SESSION_HOURS = 12;
const sessions = new Map();
const rateLimit = new Map();

function credentials(role) {
  if (role === 'owner') return process.env.CRM_DASHBOARD_PASSWORD || '';
  if (role === 'guest' && process.env.CRM_GUEST_ENABLED !== 'false') {
    const expiry=process.env.CRM_GUEST_EXPIRES_AT;
    if(expiry && (!Number.isFinite(Date.parse(expiry)) || Date.now()>=Date.parse(expiry)))return '';
    return process.env.CRM_GUEST_PASSWORD || '';
  }
  return '';
}
function fingerprint(role) {
  const secret = credentials(role);
  return secret ? crypto.createHash('sha256').update(role + '\0' + secret).digest('hex') : '';
}
function safeEqual(a,b) {
  const left=crypto.createHash('sha256').update(String(a)).digest();
  const right=crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left,right);
}
function readCookie(req) {
  const match=(req.headers.cookie||'').match(/(?:^|;\s*)ont_crm=([a-f0-9]{64})(?:;|$)/);
  return match ? match[1] : '';
}
function sessionInfo(req) {
  const token=readCookie(req);
  if(!token)return null;
  const item=sessions.get(token);
  if(!item)return null;
  if(item.expiresAt<=Date.now() || !fingerprint(item.role) ||
    item.fingerprint!==fingerprint(item.role)) {
    sessions.delete(token);
    return null;
  }
  return {role:item.role,expiresAt:item.expiresAt};
}
function cookieOptions() {
  return {
    httpOnly:true, secure:process.env.NODE_ENV==='production',
    sameSite:'strict',path:'/',maxAge:SESSION_HOURS*3600000
  };
}
function sameOrigin(req) {
  const origin=req.get('origin'),host=req.get('host');
  if(!origin||!host)return false;
  try {
    const url=new URL(origin);
    return ['http:','https:'].includes(url.protocol) && url.host===host;
  } catch { return false; }
}
function noStore(res) {
  res.set('Cache-Control','no-store, private');
  res.set('Pragma','no-cache');
  res.set('Vary','Cookie');
}
function guard(req,res,next) {
  noStore(res);
  if(req.path==='/health')return next();
  if(['/crm/login','/crm/session','/crm/logout'].includes(req.path)) {
    if(req.method==='POST'&&!sameOrigin(req))
      return res.status(403).json({error:'Same-origin requests only.'});
    return next();
  }
  const user=sessionInfo(req);
  if(!user)return res.status(401).json({error:'Sign in to ONT CRM first.'});
  req.crmRole=user.role;
  // Fail closed: the guest role does not have permission to call any
  // private API route. It sees only fictional client-side demo records.
  if(user.role!=='owner')return res.status(403).json({error:'Guest accounts cannot access private CRM data.'});
  if(!['GET','HEAD','OPTIONS'].includes(req.method) && !req.path.startsWith('/crm/'))
    return res.status(403).json({error:'Legacy agent and write actions are disabled.'});
  if(!['GET','HEAD','OPTIONS'].includes(req.method) && !sameOrigin(req))
    return res.status(403).json({error:'Same-origin requests only.'});
  next();
}
function login(req,res) {
  noStore(res);
  const ip=req.ip||'unknown';
  const state=rateLimit.get(ip)||{attempts:0,until:0};
  if(Date.now()<state.until)
    return res.status(429).json({error:'Too many attempts. Try again later.'});
  const role=req.body?.role==='guest'?'guest':req.body?.role==='owner'||req.body?.role==null?'owner':null;
  const entered=req.body?.password;
  if(!credentials('owner'))return res.status(503).json({error:'Workspace is not configured.'});
  if(!role || !credentials(role) || typeof entered!=='string' || !safeEqual(entered,credentials(role))) {
    state.attempts++;
    if(state.attempts>=5){state.until=Date.now()+15*60*1000;state.attempts=0;}
    rateLimit.set(ip,state);
    return res.status(401).json({error:'Incorrect account or password.'});
  }
  rateLimit.delete(ip);
  // Revoke previous session after another sign-in on this browser.
  sessions.delete(readCookie(req));
  const token=crypto.randomBytes(32).toString('hex');
  sessions.set(token,{role,fingerprint:fingerprint(role),expiresAt:Date.now()+SESSION_HOURS*3600000});
  res.cookie('ont_crm',token,cookieOptions());
  return res.json({authenticated:true,role});
}
function logout(req,res) {
  noStore(res);
  sessions.delete(readCookie(req));
  res.clearCookie('ont_crm',cookieOptions());
  return res.json({authenticated:false});
}
function session(req,res) {
  noStore(res);
  const user=sessionInfo(req);
  return res.json({
    authenticated:!!user,
    role:user?.role||null,
    configured:!!credentials('owner'),
    guestAvailable:!!credentials('guest'),
    guestExpiresAt:process.env.CRM_GUEST_EXPIRES_AT||null
  });
}
function requireOwner(req,res,next) {
  const user=sessionInfo(req);
  if(!user)return res.status(401).json({error:'Sign in to ONT CRM first.'});
  if(user.role!=='owner')return res.status(403).json({error:'Owner access required.'});
  next();
}
module.exports={guard,login,logout,session,sessionInfo,requireOwner};
