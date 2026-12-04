const express = require('express');
const { google } = require('googleapis');
const auth = require('../middleware/crmAuth');

const router = express.Router();
const SHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID || '1c7Z5RujELg_R1SmQSLlNKBnabdM5LTrZOn8Fa8BA7uw';
let cache = null;
let cachedAt = 0;

router.post('/login', auth.login);
router.post('/logout', auth.logout);
router.get('/session', auth.session);

const read = (row, i) => String(row?.[i] ?? '').trim();
function dateValue(value) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(String(value))) return String(value).slice(0,10);
  const m = String(value).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return null;
  const year = m[3].length === 2 ? Number(m[3]) + 2000 : Number(m[3]);
  if (Number(m[2]) > 12 || Number(m[1]) > 31) return null;
  return [year, m[2].padStart(2,'0'), m[1].padStart(2,'0')].join('-');
}
function dollars(v) { return Number(String(v || '').replace(/[^0-9.-]/g,'')) || 0; }

function parsedContacts(rows) {
  return rows.slice(1).map((r, index) => ({
    id: index + 2, name: read(r,0), company: read(r,1), role: read(r,2),
    contact: read(r,3), status: read(r,4), lastContact: dateValue(read(r,5)),
    reviewDate: dateValue(read(r,6)), reviewRaw: read(r,6),
    notes: read(r,7), linkedinNotes: read(r,8),
    linkedinStatus: read(r,9), connectedOn: dateValue(read(r,10)),
    temperature: read(r,11)
  })).filter(c => !!c.name);
}
function parsedAgencies(rows) {
  return rows.map((r, index) => ({
    id: index + 7, priority: read(r,0), agency: read(r,1),
    location: read(r,2), profile: read(r,3), evidence: read(r,4),
    fit: read(r,5), buyer: read(r,6), email: read(r,7),
    linkedin: read(r,8), website: read(r,9), portfolio: read(r,10),
    history: read(r,11), status: read(r,12), lastTouch: dateValue(read(r,13)),
    reviewDate: dateValue(read(r,14)), nextAction: read(r,15),
    productionFit: read(r,16), notes: read(r,17)
  })).filter(a => a.agency);
}
function parsedJobs(rows) {
  // Fixed rows from the user's established source-of-truth sheet.
  // Data deliberately keeps won and open categories separate.
  return [
    ...rows.slice(6,13).map((r,i) => ({ section:'secured', row:i+7, r })),
    ...rows.slice(17,23).map((r,i) => ({ section:'open', row:i+18, r }))
  ].filter(x => read(x.r,0)).map(x => {
    // Four older secured entries were authored with their timing/contact shifted
    // one column left. Correct only those known source rows in the *view layer*;
    // leave the Sheet untouched and retain the original history.
    const shifted = x.section === 'secured' && [7,8,10,12].includes(x.row);
    const nextIndex = [7,10].includes(x.row) ? 7 : 6;
    const noteParts = shifted ? [read(x.r,6),read(x.r,7),read(x.r,8)]
      : [read(x.r,8)];
    const nextAction = shifted ? read(x.r,nextIndex) : read(x.r,7);
    return { id:x.row, section:x.section, client:read(x.r,0),
      project:read(x.r,1), value:dollars(read(x.r,2)), status:read(x.r,3),
      timing:read(x.r,shifted?4:5), contact:read(x.r,shifted?5:6),
      nextAction, notes:noteParts.filter(x=>x && x!==nextAction).join('\n\n')
    };
  });
}

function parsedArchivedJobs(rows) {
  // Rows 33–38 are the original ARCHIVE — COMPLETED / PAID / LOST section.
  return rows.slice(32,38).map((r,i)=>({section:'archive',id:i+33,r}))
    .filter(x=>read(x.r,0)).map(x=>({
      id:x.id,section:x.section,client:read(x.r,0),project:read(x.r,1),
      value:dollars(read(x.r,2)),status:read(x.r,3),timing:read(x.r,4),
      contact:read(x.r,5),nextAction:'Historical record — no active follow-up',
      notes:read(x.r,6)
    }));
}
function parsedActivities(rows) {
  return rows.slice(17).map((r, index) => ({
    id: index + 18, date: dateValue(read(r,0)), contact: read(r,1),
    company: read(r,2), source: read(r,3), channel: read(r,4),
    outbound: read(r,5), connection: read(r,6), replied: read(r,7),
    positive: read(r,8), meeting: read(r,9), opportunity: read(r,10),
    outcome: read(r,11), opportunityValue: dollars(read(r,12)),
    revenueWon: dollars(read(r,13)), notes: read(r,14)
  })).filter(a => a.date && a.contact);
}
function parsedScorecard(rows) {
  return rows.slice(1).filter(r => read(r,0)).map((r,index)=>({
    id:index+19, account:read(r,0), proof:read(r,1),
    opportunity:read(r,2), stage:read(r,3), nextStep:read(r,4),
    successMeasure:read(r,5), review:read(r,6)
  }));
}
function parsedMetricSummary(rows) {
  const out = {};
  for (const r of rows.slice(3,15)) {
    const key = read(r,0);
    if (key) out[key] = read(r,1);
  }
  return out;
}
function normalizeName(value) {
  return String(value||'').trim().toLocaleLowerCase('en-AU').replace(/[^a-z0-9]+/g,' ').trim();
}
function companyKey(value) { return normalizeName(value).replace(/ /g,'-'); }
function buildAccounts(contacts, agencies, jobs, activities) {
  const groups = new Map();
  const ensure = name => {
    const key=companyKey(name);
    if (!key) return null;
    if (!groups.has(key)) groups.set(key,{
      id:key, name:String(name).trim(), contacts:[], agencies:[], jobs:[],
      activityCount:0, lastActivity:null
    });
    return groups.get(key);
  };
  for (const c of contacts) { const a=ensure(c.company); if(a)a.contacts.push(c.id); }
  for (const a of agencies) { const g=ensure(a.agency); if(g)g.agencies.push(a.id); }
  for (const j of jobs) { const g=ensure(j.client); if(g)g.jobs.push(j.id); }
  for (const e of activities) {
    const g = groups.get(companyKey(e.company));
    if(!g)continue;
    g.activityCount++;
    if(e.date && (!g.lastActivity || g.lastActivity<e.date))g.lastActivity=e.date;
  }
  return [...groups.values()].sort((a,b)=>(b.jobs.length-a.jobs.length)||(b.agencies.length-a.agencies.length)||(b.contacts.length-a.contacts.length)||a.name.localeCompare(b.name));
}

function classifyReview(c) {
  const status = c.status.toLowerCase();
  if (/hold|closed|pending invite|invited - pending/.test(status)) return 'blocked';
  if (/nurture|trigger only|no proactive/.test(status)) return 'trigger';
  const notes = c.notes.toLowerCase();
  if (/no (?:generic|automatic|routine) (?:chase|follow.up)|do not (?:pitch|chase|contact)|await.*(?:reply|decision)/.test(notes)) return 'review';
  return 'review';
}
function makeToday(contacts, agencies, jobs) {
  // No "send this email" automation: dates are review triggers, not permission to chase.
  const today = new Date().toLocaleDateString('en-CA', { timeZone:'Australia/Sydney', year:'numeric', month:'2-digit', day:'2-digit' });
  const tasks = [];
  for (const job of jobs) {
    if (job.section === 'open' && /(client go.ahead|owner|quoted|funding)/i.test(job.status)) {
      tasks.push({ id:'job-'+job.id, type:'Opportunity review', title:job.client, subtitle:job.project,
        detail:job.nextAction, link:'/pipeline?section=open', priority:1 });
    } else if (job.section === 'secured' && /await|review|requested|approved|delivered/i.test(job.status)) {
      tasks.push({ id:'job-'+job.id, type:'Delivery / operations', title:job.client,
        subtitle:job.project, detail:job.nextAction, link:'/pipeline?section=secured', priority:2 });
    }
  }
  for (const agency of agencies) {
    if (agency.status === 'Replied' && agency.reviewDate && agency.reviewDate <= today) {
      tasks.push({ id:'agency-'+agency.id, type:'Agency review — not automatic follow-up',
        title:agency.agency, subtitle:agency.buyer, detail:agency.nextAction,
        link:'/agencies', priority:2 });
    }
  }
  for (const c of contacts) {
    if (c.reviewDate && c.reviewDate <= today && classifyReview(c) === 'review') {
      tasks.push({ id:'contact-'+c.id, type:'CRM history review', title:c.name,
        subtitle:c.company, detail:c.notes.slice(-320), link:'/contacts', priority:c.reviewDate === today || c.temperature === 'Hot' ? 3 : 5 });
    }
  }
  return tasks.sort((a,b)=>a.priority-b.priority).slice(0,35);
}
// Read a private, server-side Google Sheets snapshot. The source values live ONLY
// in Render environment variables (not GitHub or the browser bundle). This is
// deliberately read-only and a point-in-time snapshot, never a background sync.
function envSourceSheets() {
  const count=Number(process.env.CRM_SOURCE_PART_COUNT||0);
  if(!count)return null;
  if(!Number.isSafeInteger(count)||count<1||count>150)throw new Error('Invalid private CRM part count.');
  const parts=[];
  for(let i=0;i<count;i++){
    const chunk=process.env['CRM_SOURCE_PART_'+String(i).padStart(3,'0')];
    if(typeof chunk!=='string'||!chunk)throw new Error('Incomplete private CRM data. Missing part '+i);
    parts.push(chunk);
  }
  const decoded=JSON.parse(parts.join(''));
  if(!decoded?.sheets || Object.keys(decoded.sheets).length!==14)throw new Error('Private source is missing tabs.');
  const sheets=decoded.sheets;
  for(const name of ['CRM','Agency Partners','Jobs & Financials','BDM Metrics','BDM Scorecard']){
    if(!Array.isArray(sheets[name]))throw new Error('Required private sheet missing: '+name);
  }
  return { sheets, capturedAt: decoded.capturedAt || 'Unspecified' };
}
async function snapshot() {
  if (cache && Date.now() - cachedAt < 60000) return cache;
  const importedSource=envSourceSheets();
  const sourceRanges = [
    ["BDM SYSTEM","'BDM SYSTEM'!A1:E122"],
    ["CRM","'CRM'!A1:M513"],
    ["Agency Partners","'Agency Partners'!A1:T130"],
    ["LinkedIn Review","'LinkedIn Review'!A1:H451"],
    ["Follow-Ups","'Follow-Ups'!A1:I200"],
    ["Hot Leads","'Hot Leads'!A1:I300"],
    ["Warm Leads","'Warm Leads'!A1:I300"],
    ["Old Flames","'Old Flames'!A1:O197"],
    ["Jobs & Financials","'Jobs & Financials'!A1:J196"],
    ["MARTYN – CALL LIST","'MARTYN – CALL LIST'!A1:R150"],
    ["CRM Audit","'CRM Audit'!A1:U700"],
    ["BDM Metrics","'BDM Metrics'!A1:O260"],
    ["CRM Rules","'CRM Rules'!A1:D46"],
    ["BDM Scorecard","'BDM Scorecard'!A18:G100"]
  ];
  let rawSheets;
  if(importedSource){
    rawSheets=importedSource.sheets;
  } else {
    const email=process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const key=(process.env.GOOGLE_PRIVATE_KEY||'').replace(/\\n/g,'\n');
    if(!email||!key)throw new Error('Read-only CRM source is not configured.');
    const client=new google.auth.JWT(email,null,key,['https://www.googleapis.com/auth/spreadsheets.readonly']);
    const googleSheets=google.sheets({version:'v4',auth:client});
    const response=await googleSheets.spreadsheets.values.batchGet({
      spreadsheetId:SHEET_ID,ranges:sourceRanges.map(([,range])=>range),
      valueRenderOption:'FORMATTED_VALUE'
    });
    const results=response.data.valueRanges||[];
    rawSheets=Object.fromEntries(sourceRanges.map(([name],i)=>[name,results[i]?.values||[]]));
  }
  const contacts = parsedContacts(rawSheets["CRM"]||[]);
  const agencies = parsedAgencies((rawSheets["Agency Partners"]||[]).slice(6));
  const jobs = parsedJobs(rawSheets["Jobs & Financials"]||[]);
  const archivedJobs = parsedArchivedJobs(rawSheets["Jobs & Financials"]||[]);
  const activities = parsedActivities(rawSheets["BDM Metrics"]||[]);
  const scorecard = parsedScorecard(rawSheets["BDM Scorecard"]||[]);
  const metricSummary = parsedMetricSummary(rawSheets["BDM Metrics"]||[]);
  const accounts = buildAccounts(contacts, agencies, [...jobs,...archivedJobs], activities);
  const secured = jobs.filter(j=>j.section==='secured').reduce((a,j)=>a+j.value,0);
  const open = jobs.filter(j=>j.section==='open').reduce((a,j)=>a+j.value,0);
  const payload = {
    source:importedSource?'Google Sheets snapshot — private, read only':'Google Sheets — live, read only', version:2,
    capturedAt:importedSource?.capturedAt||null,
    syncedAt:new Date().toISOString(),
    sheetUrl:'https://docs.google.com/spreadsheets/d/'+SHEET_ID+'/edit',
    stats:{ contacts:contacts.length, agencies:agencies.length,
      contactedAgencies:agencies.filter(a=>['Sent','Replied','Brief received','Quoted','Won'].includes(a.status)).length,
      agencyReplies:agencies.filter(a=>['Replied','Brief received','Quoted'].includes(a.status)).length,
      secured, open, total:secured+open,
      dueReviews:contacts.filter(c=>c.reviewDate && c.reviewDate <= new Date().toLocaleDateString('en-CA',{timeZone:'Australia/Sydney'}) && classifyReview(c)==='review').length },
    contacts, agencies, jobs, archivedJobs, activities, accounts, scorecard, metricSummary,
    sheets:rawSheets, sourceSheetNames:sourceRanges.map(([name])=>name),
    today:makeToday(contacts,agencies,jobs)
  };
  cache = payload; cachedAt = Date.now();
  return payload;
}
router.get('/snapshot', auth.requireOwner, async (req, res) => {
  try { res.set('Cache-Control','private, no-store'); res.json(await snapshot()); }
  catch (err) { console.error('[CRM] Snapshot load failed:', err.message);
    res.status(503).json({ error:'CRM source unavailable. Check service-account access and Sheet settings.' }); }
});

router._parsers = { dateValue, dollars, parsedContacts, parsedAgencies, parsedJobs, parsedArchivedJobs, parsedActivities, parsedScorecard, parsedMetricSummary, companyKey, buildAccounts };
router._verifySnapshot = async () => { const s=await snapshot(); return { contacts:s.contacts.length, agencies:s.agencies.length, jobs:s.jobs.length, archivedJobs:s.archivedJobs.length, activities:s.activities.length, sourceTabs:Object.keys(s.sheets||{}).length, secured:s.stats.secured, open:s.stats.open }; };
module.exports = router;
