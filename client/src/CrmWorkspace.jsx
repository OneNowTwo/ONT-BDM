import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import './crm.css';
import './brand.css';
import { TodayWorkspace, AgencyWorkspace, RelationshipTimeline } from './Workspaces';
import PipelineWorkspace from './PipelineWorkspace';
import { demoData } from './demoData';
const PUBLIC_PREVIEW = import.meta.env.VITE_PUBLIC_PREVIEW === 'true';

const money = value => new Intl.NumberFormat('en-AU', { style:'currency', currency:'AUD', maximumFractionDigits:0 }).format(value || 0);
const prettyDate = date => date ? new Date(date+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}) : 'Not scheduled';
const navigation = [
  { to:'/', label:'Today', glyph:'◫' },
  { to:'/contacts', label:'Contacts', glyph:'◎' },
  { to:'/agencies', label:'Agencies', glyph:'◇' },
  { to:'/pipeline', label:'Pipeline', glyph:'▤' },
];
function initial(value) { return String(value || '?').trim().slice(0,1).toUpperCase(); }
function url(value) { try { const x=new URL(value); return ['https:','http:'].includes(x.protocol)?x.href:null; } catch { return null; } }
function contactLinks(value) {
  const v=String(value||'');
  const email=v.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0];
  const linked=v.match(/https?:\/\/(?:[\w.-]*linkedin\.com)[^\s;,)]*/i)?.[0];
  return { email, linked:url(linked) };
}
function Pill({ children, kind='' }) { return <span className={'crm-pill crm-pill-'+kind}>{children}</span>; }
function Empty({ children }) { return <div className="crm-empty">{children}</div>; }
function Icon({ name }) {
  const common={width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round'};
  const paths={
    search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    right:<path d="m9 18 6-6-6-6"/>,
    close:<path d="M18 6 6 18M6 6l12 12"/>,
    refresh:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 9a8 8 0 0 1 14-2l1 5M4 12l1 5a8 8 0 0 0 14-2"/></>,
    external:<><path d="M14 4h6v6M20 4l-9 9"/><path d="M20 13v7H4V4h7"/></>,
    arrow:<path d="M5 12h14m-7-7 7 7-7 7"/>,
    lock:<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    menu:<path d="M4 7h16M4 12h16M4 17h16"/>,
    check:<path d="m5 12 5 5L20 7"/>,
  };
  return <svg {...common} aria-hidden="true">{paths[name]||paths.right}</svg>;
}
function Drawer({ item, type, close }) {
  if (!item) return null;
  const agency=type==='agency', job=type==='job';
  const links=contactLinks(agency?[item.email,item.linkedin].join(' '):item.contact);
  const name=agency?item.agency:job?item.client:item.name;
  return <div className="crm-scrim" onClick={close}>
    <aside className="crm-drawer" role="dialog" aria-modal="true" aria-label={name} onClick={e=>e.stopPropagation()}>
      <div className="crm-drawer-head">
        <div className="crm-drawer-kicker">{agency?'AGENCY PARTNER':job?'PRODUCTION OPPORTUNITY':'CONTACT RECORD'}</div>
        <button className="crm-iconbtn" onClick={close} aria-label="Close detail"><Icon name="close"/></button>
      </div>
      <div className="crm-drawer-profile"><div className="crm-avatar big">{initial(name)}</div>
        <div><h2>{name}</h2><p>{agency?item.buyer:job?item.project:item.role}</p></div></div>
      <div className="crm-drawer-tags"><Pill kind={job?item.section:agency?'agency':item.temperature?.toLowerCase()}>{job?item.section:agency?item.status:item.temperature || 'Unrated'}</Pill>
        {!job && <Pill>{agency?item.priority:item.status}</Pill>}</div>
      {agency && <div className="crm-info-grid"><span>Location</span><b>{item.location||'—'}</b><span>Last touch</span><b>{prettyDate(item.lastTouch)}</b><span>Review</span><b>{prettyDate(item.reviewDate)}</b></div>}
      {!agency && !job && <div className="crm-info-grid"><span>Company</span><b>{item.company||'—'}</b><span>Last contact</span><b>{prettyDate(item.lastContact)}</b><span>Review date</span><b>{prettyDate(item.reviewDate)}</b><span>LinkedIn</span><b>{item.linkedinStatus||'Unverified'}</b></div>}
      {job && <div className="crm-info-grid"><span>Value ex GST</span><b>{money(item.value)}</b><span>Stage</span><b>{item.status}</b><span>Timing</span><b>{item.timing||'Unconfirmed'}</b></div>}
      <div className="crm-actions">
        {links.email && <a className="crm-actionlink" href={'mailto:'+links.email}>Email <Icon name="arrow"/></a>}
        {links.linked && <a className="crm-actionlink" href={links.linked} target="_blank" rel="noreferrer">LinkedIn <Icon name="external"/></a>}
        {agency && url(item.website) && <a className="crm-actionlink" href={url(item.website)} target="_blank" rel="noreferrer">Website <Icon name="external"/></a>}
        {agency && url(item.portfolio) && <a className="crm-actionlink" href={url(item.portfolio)} target="_blank" rel="noreferrer">Portfolio <Icon name="external"/></a>}
      </div>
      <section className="crm-detail-section"><h3>{job?'Next step':agency?'Recommended next action':'Review guidance'}</h3>
        <p>{job?item.nextAction:agency?item.nextAction:item.reviewDate?'Review the contact history before considering a follow-up. A review date never authorises an automatic chase.':'Trigger-led nurture; do not fabricate a follow-up date.'}</p></section>
      {agency && <section className="crm-detail-section"><h3>Why this agency</h3><p>{item.fit}</p></section>}
      <section className="crm-detail-section"><h3>{job?'Project notes':agency?'Research & history':'Complete contact notes'}</h3>
        {job?<p className="crm-preserve-lines">{item.notes||'No notes.'}</p>:<RelationshipTimeline notes={agency?[item.history,item.notes].filter(Boolean).join(' | '):item.notes}/>}</section>
      {!job && !agency && item.linkedinNotes && <section className="crm-detail-section"><h3>LinkedIn history</h3><p>{item.linkedinNotes}</p></section>}
      <p className="crm-footnote">Read-only copy of the live ONT Sheet. Update the master CRM for now.</p>
    </aside></div>;
}
function Login({ onLogin, configured }) {
  const [password,setPassword]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  async function submit(e) {
    e.preventDefault();setLoading(true);setError('');
    try { const r=await fetch('/api/crm/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to sign in');
      setPassword('');onLogin();
    }catch(err){setError(err.message)}finally{setLoading(false)}
  }
  return <div className="crm-login"><div className="crm-login-card">
    <div className="crm-brandmark">ONT<span>.</span></div><div className="crm-login-eyebrow">PRIVATE WORKSPACE</div>
    <h1>Business, in focus.</h1><p>Contacts, agency relationships and your live production pipeline in one place.</p>
    <form onSubmit={submit}><label htmlFor="crm-password">Workspace password</label><input id="crm-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" placeholder="Enter your password" required/>
      <button className="crm-primary" type="submit" disabled={loading||configured===false}>{loading?'Signing in…':'Open workspace'} <Icon name="arrow"/></button></form>
    {error && <div className="crm-error">{error}</div>}
    {configured===false && <div className="crm-error">Workspace password has not been configured on the server yet. Add CRM_DASHBOARD_PASSWORD in Render.</div>}
    <div className="crm-login-note"><Icon name="lock"/> Private, read-only access · Google Sheets remains the source of truth</div>
  </div></div>;
}
function Layout({ children, page, refreshed, onRefresh, onLogout }) {
  const [mobileOpen,setMobileOpen]=useState(false);
  return <div className="crm-shell">
    <aside className={'crm-sidebar'+(mobileOpen?' show':'')}>
      <div className="crm-logo"><span>ONE NOW TWO<span className="crm-logo-dot">.</span></span><small>BUSINESS DEVELOPMENT</small></div>
      <div className="crm-sidebar-caption">WORKSPACE</div>
      <nav>{navigation.map(n=><NavLink key={n.to} end to={n.to} onClick={()=>setMobileOpen(false)} className={({isActive})=>'crm-navitem'+(isActive?' selected':'')}><span className="crm-navglyph">{n.glyph}</span>{n.label}<Icon name="right"/></NavLink>)}</nav>
      <div className="crm-sidebar-bottom"><div className="crm-source"><span className="crm-online-dot"/>Google Sheets · Live source</div>
        <button className="crm-logout" onClick={onLogout}>Sign out</button></div>
    </aside>
    {mobileOpen && <button className="crm-mobile-cover" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
    <div className="crm-main">
      <header className="crm-topbar"><button aria-label="Open navigation" className="crm-menu-btn" onClick={()=>setMobileOpen(true)}><Icon name="menu"/></button>
        <div className="crm-breadcrumb">Workspace <span>/</span> <b>{page}</b></div>
        <div className="crm-top-actions"><span>Synced {refreshed ? new Date(refreshed).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'}):'—'}</span>
          <button className="crm-iconbtn" aria-label="Refresh live data" title="Refresh data" onClick={onRefresh}><Icon name="refresh"/></button></div>
      </header>
      <main className="crm-page">{children}</main>
    </div>
    <nav className="crm-bottomnav">{navigation.map(n=><NavLink key={n.to} to={n.to} end className={({isActive})=>isActive?'current':''}><span>{n.glyph}</span>{n.label}</NavLink>)}</nav>
  </div>;
}
function Today({ data, openJob, openAgency, openContact }) {
  const day = new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Sydney'});
  return <><div className="crm-eyebrow">{day.toUpperCase()}</div><div className="crm-heading-row">
    <div><h1>Good morning.</h1><p>What matters commercially, without the noise.</p></div><span className="crm-readonly">LIVE SHEET · READ ONLY</span></div>
    <div className="crm-stat-grid">
      <div className="crm-stat"><span>SECURED / ACTIVE</span><strong>{money(data.stats.secured)}</strong><small>Includes work already delivered</small></div>
      <div className="crm-stat"><span>OPEN PIPELINE</span><strong>{money(data.stats.open)}</strong><small>Includes held and speculative work</small></div>
      <div className="crm-stat"><span>AGENCY CONVERSATIONS</span><strong>{data.stats.agencyReplies}</strong><small>From {data.stats.contactedAgencies} agency introductions</small></div>
      <div className="crm-stat"><span>CONTACTS</span><strong>{data.stats.contacts}</strong><small>One master relationship register</small></div>
    </div>
    <div className="crm-section-head"><div><h2>Today’s focus</h2><p>Review priorities—not automatic reminders to send another message.</p></div><Pill>{data.today.length} items to assess</Pill></div>
    <div className="crm-task-list">{data.today.length===0?<Empty>No scheduled reviews. Check agency research or current production tasks.</Empty>:data.today.slice(0,12).map(t=><button className="crm-task" key={t.id} onClick={()=>{
      const job=t.id.startsWith('job-')?data.jobs.find(x=>'job-'+x.id===t.id):null;
      const agency=t.id.startsWith('agency-')?data.agencies.find(x=>'agency-'+x.id===t.id):null;
      const contact=t.id.startsWith('contact-')?data.contacts.find(x=>'contact-'+x.id===t.id):null;
      if(job)openJob(job);if(agency)openAgency(agency);if(contact)openContact(contact);
    }}><span className={'crm-task-indicator priority-'+t.priority}/><span className="crm-task-body"><span className="crm-task-type">{t.type}</span><strong>{t.title}</strong><small>{t.subtitle}</small><em>{t.detail}</em></span><Icon name="right"/></button>)}</div>
    {data.today.length>12 && <p className="crm-muted" style={{marginTop:12}}>Showing 12 of {data.today.length} candidates. Use Contacts for older reviews.</p>}
    <div className="crm-footnote">Pipeline figures are recorded amounts, not a cash-flow or probability-weighted forecast. The dashboard never sends messages automatically.</div>
  </>;
}
function Contacts({ data, onOpen }) {
  const [q,setQ]=useState(''),[filter,setFilter]=useState('All'),[limit,setLimit]=useState(60);
  const filtered=useMemo(()=>data.contacts.filter(c=> {
    const target=(c.name+' '+c.company+' '+c.role+' '+c.notes).toLowerCase();
    return target.includes(q.toLowerCase()) && (filter==='All'||c.temperature===filter||filter==='Due reviews'&&c.reviewDate&&c.reviewDate<=new Date().toLocaleDateString('en-CA',{timeZone:'Australia/Sydney'}));
  }),[data.contacts,q,filter]);
  return <><div className="crm-heading-row"><div><div className="crm-eyebrow">RELATIONSHIP INTELLIGENCE</div><h1>Contacts</h1><p>One person, one history. Search the full master CRM.</p></div><Pill>{filtered.length} records</Pill></div>
    <div className="crm-toolbar"><div className="crm-search"><Icon name="search"/><input aria-label="Search contacts" value={q} onChange={e=>{setQ(e.target.value);setLimit(60)}} placeholder="Name, company, role or notes…"/></div><select aria-label="Filter contacts" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(60)}}>{['All','Hot','Warm','Cold','Due reviews'].map(a=><option key={a}>{a}</option>)}</select></div>
    <div className="crm-record-list">{filtered.slice(0,limit).map(c=><button className="crm-record" key={c.id} onClick={()=>onOpen(c)}><div className="crm-avatar">{initial(c.name)}</div><span className="crm-record-main"><strong>{c.name}</strong><small>{c.company} {c.role?'· '+c.role:''}</small></span><span className="crm-record-meta"><Pill kind={c.temperature.toLowerCase()}>{c.temperature||'—'}</Pill><small>{c.reviewDate?prettyDate(c.reviewDate):c.status}</small></span><Icon name="right"/></button>)}</div>
    {!filtered.length&&<Empty>No contacts match those filters.</Empty>}
    {limit<filtered.length&&<button className="crm-load" onClick={()=>setLimit(n=>n+60)}>Show more contacts ({filtered.length-limit} remaining)</button>}
  </>;
}
function Agencies({ data, onOpen }) {
  const [q,setQ]=useState(''),[filter,setFilter]=useState('All');
  const choices=['All','A — Priority','B — Explore','C — Qualify','Replied','Sent','Contact needed'];
  const filtered=data.agencies.filter(a=>(a.agency+' '+a.buyer+' '+a.profile+' '+a.evidence).toLowerCase().includes(q.toLowerCase())&&(filter==='All'||a.status===filter||a.priority===filter));
  return <><div className="crm-heading-row"><div><div className="crm-eyebrow">REPEATABLE PRODUCTION PARTNERSHIPS</div><h1>Agency partners</h1><p>Research first. Reach the right decision-maker. Measure briefs, not impressions.</p></div><Pill>{data.stats.contactedAgencies} contacted</Pill></div>
    <div className="crm-toolbar"><div className="crm-search"><Icon name="search"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search agencies or campaigns…" aria-label="Search agencies"/></div><select aria-label="Filter agencies" value={filter} onChange={e=>setFilter(e.target.value)}>{choices.map(a=><option key={a}>{a}</option>)}</select></div>
    <div className="crm-agency-grid">{filtered.map(a=><button className="crm-agency-card" key={a.id} onClick={()=>onOpen(a)}>
      <div className="crm-agency-top"><div className="crm-agency-monogram">{initial(a.agency)}</div><Pill kind={a.status==='Replied'?'warm':''}>{a.status}</Pill></div>
      <strong>{a.agency}</strong><small>{a.profile} · {a.location}</small><p>{a.fit}</p><div className="crm-agency-bottom"><span>{a.buyer||'Decision-maker research needed'}</span><Icon name="right"/></div>
    </button>)}</div>{!filtered.length&&<Empty>No agencies match the filter.</Empty>}
  </>;
}
function Pipeline({ data, onOpen }) {
  const [section,setSection]=useState('All');
  const jobs=data.jobs.filter(j=>section==='All'||section===j.section);
  return <><div className="crm-heading-row"><div><div className="crm-eyebrow">PRODUCTION / QUOTES</div><h1>Pipeline</h1><p>Booked work and open opportunities shown separately.</p></div><Pill>Excluding GST</Pill></div>
    <div className="crm-stat-grid two"><div className="crm-stat"><span>RECORDED SECURED</span><strong>{money(data.stats.secured)}</strong></div><div className="crm-stat"><span>RECORDED OPEN</span><strong>{money(data.stats.open)}</strong></div></div>
    <div className="crm-tabs">{['All','secured','open'].map(t=><button key={t} className={section===t?'active':''} onClick={()=>setSection(t)}>{t==='All'?'All projects':t==='secured'?'Secured / active':'Open / contingent'}</button>)}</div>
    <div className="crm-record-list">{jobs.map(j=><button key={j.id} className="crm-record crm-job" onClick={()=>onOpen(j)}><div className={'crm-job-marker '+j.section}/><div className="crm-record-main"><strong>{j.client}</strong><small>{j.project}</small><span className="crm-job-status">{j.status}</span></div><span className="crm-job-value">{money(j.value)}</span><Icon name="right"/></button>)}</div>{!jobs.length&&<Empty>No jobs in this section.</Empty>}
    <p className="crm-footnote">Historical and speculative amounts remain in the live Sheet. A client green light does not automatically mean a shoot is scheduled or funds are received.</p>
  </>;
}
export default function CrmWorkspace() {
  const location=useLocation();
  const [session,setSession]=useState(null),[data,setData]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const [selected,setSelected]=useState(null);
  const section=location.pathname==='/contacts'?'Contacts':location.pathname==='/agencies'?'Agencies':location.pathname==='/pipeline'?'Pipeline':'Today';
  function check() { fetch('/api/crm/session').then(r=>r.json()).then(setSession).catch(()=>setSession({authenticated:false,configured:false})); }
  useEffect(()=>{ if(PUBLIC_PREVIEW) { setSession({ authenticated:true, configured:true }); setData(demoData); } else { check(); } },[]);
  async function reload() {
    setLoading(true);setError('');
    try {const r=await fetch('/api/crm/snapshot',{cache:'no-store'});if(r.status===401){setSession({authenticated:false,configured:true});return}
      const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load Google Sheet');setData(d);
    }catch(e){setError(e.message)}finally{setLoading(false)}
  }
  useEffect(()=>{if(session?.authenticated && !PUBLIC_PREVIEW)reload()},[session?.authenticated]);
  async function logout(){if(PUBLIC_PREVIEW)return;await fetch('/api/crm/logout',{method:'POST'});setSession({authenticated:false,configured:true});setData(null)}
  if(session===null)return <div className="crm-loading">Opening ONT workspace…</div>;
  if(!session.authenticated)return <Login onLogin={check} configured={session.configured}/>;
  return <Layout page={section} refreshed={data?.syncedAt} onRefresh={PUBLIC_PREVIEW?()=>{}:reload} onLogout={logout}>
    {PUBLIC_PREVIEW && <div style={{background:'#3d3020',border:'1px solid #695239',padding:'12px 15px',borderRadius:9,fontSize:12,color:'#f0d5aa',marginBottom:22,lineHeight:1.6}}>UI PREVIEW — Fictional people and projects. Figures illustrate the dashboard; this is not connected to your private CRM.</div>}
    {loading&&!data?<div className="crm-loading">Loading your live CRM…</div>:error?<div className="crm-error large">{error}<p>Check service-account permission to the ONT CRM spreadsheet. No sample or fabricated client data is shown.</p><button onClick={reload}>Retry</button></div>:data?<>
      {section==='Today'&&<TodayWorkspace data={data} openJob={i=>setSelected({type:'job',item:i})} openAgency={i=>setSelected({type:'agency',item:i})} openContact={i=>setSelected({type:'contact',item:i})}/>}
      {section==='Contacts'&&<Contacts data={data} onOpen={i=>setSelected({type:'contact',item:i})}/>}
      {section==='Agencies'&&<AgencyWorkspace data={data} onOpen={i=>setSelected({type:'agency',item:i})}/>}
      {section==='Pipeline'&&<PipelineWorkspace data={data} onOpen={i=>setSelected({type:'job',item:i})}/>}
      <div className="crm-footer"><span>{PUBLIC_PREVIEW ? "Public UI demonstration · Fictional records only" : "Read-only MVP · Synced from your ONT Google Sheet"}</span>{!PUBLIC_PREVIEW && <a href={data.sheetUrl} target="_blank" rel="noreferrer">Open source spreadsheet <Icon name="external"/></a>}</div>
      <Drawer item={selected?.item} type={selected?.type} close={()=>setSelected(null)}/>
    </>:null}
  </Layout>;
}
