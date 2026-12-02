export const currency = value => new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:0}).format(Number(value)||0);
export const shortDate = value => value && !Number.isNaN(Date.parse(value+'T12:00:00')) ? new Date(value+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}) : '—';
export const dayISO = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const clean = value => String(value||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const companyId = value => clean(value).replace(/ /g,'-');
export const isDue = c => !!c.reviewDate && c.reviewDate<=dayISO();
export const isNurture = c => /hold|closed|nurture|trigger.only|pending invite|invited|not interested/i.test(c.status||'');
export const allowedUrl = raw => {try { const s=new URL(String(raw||''));return ['http:','https:'].includes(s.protocol)?s.href:null; }catch{return null}};
export const emailsFrom = raw => String(raw||'').match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/ig)||[];
export const linkFrom = raw => (String(raw||'').match(/https?:\/\/[^\s;,)>]+/i)||[])[0]||'';
export function agencyStage(a) {
  const s=String(a.status||'').toLowerCase();
  if (/won|booked|commission/.test(s))return 'Commissioned';
  if (/brief|quot/.test(s))return 'Brief / Quote';
  if (/replied|conversation/.test(s))return 'Conversation';
  if (/sent|messaged|contacted/.test(s))return 'Introduced';
  return 'Research';
}
export const AGENCY_STAGES=['Research','Introduced','Conversation','Brief / Quote','Commissioned'];
export function jobStage(j) {
  const s=String(j.status||'').toLowerCase();
  if(j.section==='secured'){
    if (/delivered|completed|approved|paid|final feedback/.test(s))return 'Delivered / approval';
    return 'Booked / production';
  }
  if (/hold|delay|future/.test(s))return 'Held / delayed';
  if (/green light|go.ahead|go ahead/.test(s))return 'Go-ahead / scheduling';
  return 'Quoted / decision';
}
export const JOB_STAGES=['Quoted / decision','Go-ahead / scheduling','Held / delayed','Booked / production','Delivered / approval'];
export function ensureModel(input){
  const d={...input,contacts:input.contacts||[],agencies:input.agencies||[],jobs:input.jobs||[],archivedJobs:input.archivedJobs||[],activities:input.activities||[],scorecard:input.scorecard||[],metricSummary:input.metricSummary||{},today:input.today||[],stats:input.stats||{}};
  if(!d.accounts?.length){
    const map=new Map();
    function take(name,field,id){
      if(!name)return;
      const key=companyId(name);
      if(!key)return;
      if(!map.has(key))map.set(key,{id:key,name,contacts:[],agencies:[],jobs:[],activityCount:0,lastActivity:null});
      map.get(key)[field].push(id);
    }
    d.contacts.forEach(c=>take(c.company,'contacts',c.id));
    d.agencies.forEach(a=>take(a.agency,'agencies',a.id));
    [...d.jobs,...d.archivedJobs].forEach(j=>take(j.client,'jobs',j.id));
    d.accounts=[...map.values()].sort((a,b)=>b.jobs.length-a.jobs.length||b.contacts.length-a.contacts.length||a.name.localeCompare(b.name));
  }
  return d;
}
export function relatedActivities(d,type,item){
  let target=clean(type==='contact'?item.name:type==='agency'?item.agency:type==='account'?item.name:item.client);
  const company=clean(type==='contact'?item.company:type==='agency'?item.agency:type==='account'?item.name:item.client);
  return [...d.activities].filter(a=>{
    if(type==='contact')return clean(a.contact)===target;
    return clean(a.company)===company;
  }).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id-a.id);
}
export function relatedRecords(d,type,item){
  const name=type==='contact'?item.company:type==='agency'?item.agency:type==='account'?item.name:item.client;
  const key=companyId(name);
  return {
    contacts:d.contacts.filter(c=>companyId(c.company)===key && !(type==='contact' && c.id===item.id)),
    agencies:d.agencies.filter(a=>companyId(a.agency)===key && !(type==='agency'&&a.id===item.id)),
    jobs:[...d.jobs,...(d.archivedJobs||[])].filter(j=>companyId(j.client)===key && !(type==='deal'&&j.id===item.id))
  };
}
export function recordHref(type,id){return '/'+({contact:'contacts',account:'companies',agency:'agencies',deal:'deals'}[type]||type)+'/'+encodeURIComponent(id)}
export function noteEntries(text){
  // Source notes are prose, not true event logs; split only at explicit audit
  // separators and retain wording and source without inventing new emails.
  const chunks=String(text||'').split(/\s+\|\s+/).map(s=>s.trim()).filter(Boolean);
  return chunks.map((t,i)=>({id:i,text:t,date:(t.match(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/)||[])[0]||null}));
}
