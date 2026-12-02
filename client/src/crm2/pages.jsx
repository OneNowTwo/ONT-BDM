import React,{useMemo,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {currency,shortDate,isDue,isNurture,agencyStage,jobStage,AGENCY_STAGES,JOB_STAGES,recordHref,clean,companyId} from './model';

export function Heading({eyebrow,title,description,action}){
 return <div className="pro-heading"><div><div className="pro-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action&&<div className="pro-heading-action">{action}</div>}</div>;
}
export function Chip({children,tone=''}){return <span className={'pro-chip '+(tone?'tone-'+tone:'')}>{children}</span>;}
export function Blank({title='No matching records',subtitle='Try another filter or search term.'}){return <div className="pro-blank"><strong>{title}</strong><span>{subtitle}</span></div>;}
export function Initial({name}){return <span className="pro-initial" aria-hidden="true">{String(name||'?').slice(0,1).toUpperCase()}</span>;}
export function Metric({label,value,sub}){return <div className="pro-metric"><span>{label}</span><strong>{value}</strong><small>{sub}</small></div>;}
export function Badge({value}){const s=String(value||'').toLowerCase();return <Chip tone={/won|paid|booked|complete|hot|secured/.test(s)?'positive':/hold|delay|pending|nurture|research/.test(s)?'neutral':/replied|conversation|quoted|review|warm/.test(s)?'attention':''}>{value||'Not set'}</Chip>;}
function SearchField({value,onChange,placeholder='Search records…'}){return <div className="pro-searchfield"><span aria-hidden="true">⌕</span><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></div>;}
function Tabs({options,value,onChange}){return <div className="pro-segment" role="group" aria-label="Record filter">{options.map(t=><button type="button" className={t===value?'selected':''} onClick={()=>onChange(t)} key={t}>{t}</button>)}</div>;}
function CardLink({to,title,subtitle,meta,chip,amount}){return <Link className="pro-listrow" to={to}><Initial name={title}/><span className="pro-listrow-main"><strong>{title}</strong><small>{subtitle}</small></span><span className="pro-listrow-end">{chip&&<Badge value={chip}/>} {amount!=null&&<b>{currency(amount)}</b>}{meta&&<small>{meta}</small>}</span><span className="pro-chevron">›</span></Link>;}
function SectionTitle({label,detail,link}){return <div className="pro-sectiontitle"><div><h2>{label}</h2>{detail&&<p>{detail}</p>}</div>{link&&<Link to={link}>View all <span aria-hidden="true">↗</span></Link>}</div>;}
function jobQueue(d){return d.jobs.map(j=>({...j,stage:jobStage(j)}));}
const DATE_NOTE='Review date ≠ instruction to send another message';

export function Home({data}){
 const [focus,setFocus]=useState('Decisions');
 const jobs=jobQueue(data);
 const flagged=jobs.filter(j=>j.section==='open'&&['Quoted / decision','Go-ahead / scheduling'].includes(j.stage));
 const delivery=jobs.filter(j=>j.section==='secured'&&/await|due|delivered|review|approved|scheduled|booked|final/i.test(j.status));
 const engaged=data.agencies.filter(a=>['Conversation','Brief / Quote'].includes(agencyStage(a)));
 const reviews=data.contacts.filter(c=>isDue(c)&&!isNurture(c));
 const groups={'Decisions':flagged,'Production':delivery,'Relationships':engaged,'Review dates':reviews};
 const list=groups[focus]||[];
 const count=(data.metricSummary||{})['Outreach sent']||'—';
 const recent=[...data.activities].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id-a.id).slice(0,4);
 const liveJobs=data.jobs.filter(j=>j.section==='secured').length;
 return <>
  <Heading eyebrow={new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Sydney'}).toUpperCase()+' · ONT WORKSPACE'} title="Good morning." description="The commercial picture, your important decisions and the people behind the work." action={<Chip>GOOGLE SHEETS · READ ONLY</Chip>}/>
  <div className="pro-metrics"><Metric label="Secured / recorded" value={currency(data.stats.secured)} sub={liveJobs+' active or completed jobs'}/><Metric label="Open pipeline" value={currency(data.stats.open)} sub="Includes held and undecided quotes"/><Metric label="Agency conversations" value={data.stats.agencyReplies??0} sub={(data.stats.contactedAgencies??0)+' introductions in current cohort'}/><Metric label="Contacts" value={data.stats.contacts??data.contacts.length} sub="Master relationship register"/></div>
  <div className="pro-home-grid">
    <section className="pro-maincol">
      <SectionTitle label="Your work queue" detail="Prioritised from real jobs and recorded relationship stages."/>
      <div className="pro-filterbar">{Object.keys(groups).map(g=><button key={g} className={focus===g?'active':''} onClick={()=>setFocus(g)}>{g}<span>{groups[g].length}</span></button>)}</div>
      <div className="pro-listbox">{list.slice(0,12).map(x=>{
        const type=focus==='Relationships'?'agency':focus==='Review dates'?'contact':'deal';
        const id=x.id, name=type==='agency'?x.agency:type==='contact'?x.name:x.client;
        const subtitle=type==='agency'?x.buyer:type==='contact'?x.company:x.project;
        const state=type==='agency'?x.status:type==='contact'?x.status:x.status;
        const comment=type==='agency'?x.nextAction:type==='contact'?'Review recorded history before taking any action.':x.nextAction;
        return <Link className="pro-queueitem" key={focus+id} to={recordHref(type,id)}><span className={'pro-queue-line '+(type==='deal'?'business':'relationship')}/><span className="pro-queuebody"><span className="pro-queue-top"><strong>{name}</strong><Badge value={state}/></span><small>{subtitle}</small><p>{comment||'Open the record to review the latest information.'}</p></span><span className="pro-chevron">›</span></Link>
      })}{list.length===0&&<Blank title="Nothing in this queue" subtitle="The live data has no records matching this stage right now."/>}</div>
      {list.length>12&&<p className="pro-footnote">Showing the 12 highest records in this category. Open the full list to review the remainder.</p>}
      {focus==='Review dates'&&<div className="pro-notice">{DATE_NOTE}. Overdue dates are a reason to examine the history, not a bulk email campaign.</div>}
      <SectionTitle label="Latest BDM activity" detail="Recorded events from the BDM Metrics tab—not a live Gmail feed." link="/activity"/>
      <div className="pro-listbox">{recent.length?recent.map(a=><div className="pro-eventmini" key={a.id}><span className="pro-eventdot"/><div><strong>{a.contact}</strong><small>{a.company} · {a.channel} · {shortDate(a.date)}</small><p>{a.notes||a.outcome||'Activity recorded'}</p></div></div>):<Blank title="No activity log in this preview" subtitle="Connected mode reads the real BDM Metrics event log."/>}</div>
    </section>
    <aside className="pro-aside">
      <div className="pro-panel"><div className="pro-panel-label">PIPELINE HEALTH</div><h3>Commercial stages</h3><div className="pro-healthrows">{JOB_STAGES.map(s=><div key={s}><span>{s}</span><b>{jobs.filter(j=>j.stage===s).length}</b></div>)}</div><p>Amounts are not weighted forecasts. A green light and a booked shoot are different milestones.</p><Link to="/deals">Explore opportunities ↗</Link></div>
      <div className="pro-panel"><div className="pro-panel-label">REPEAT WORK</div><h3>Relationship opportunities</h3>{data.scorecard.length?data.scorecard.slice(0,4).map(s=><div className="pro-brief" key={s.id}><strong>{s.account}</strong><small>{s.stage}</small><p>{s.nextStep}</p></div>):<p>Connected CRM mode reads the repeat-work scorecard. The public preview does not contain confidential account history.</p>}<Link to="/insights">View commercial insights ↗</Link></div>
      <div className="pro-panel pro-panel-soft"><div className="pro-panel-label">BDM RHYTHM</div><h3>Consistency over activity.</h3><p><b>{count}</b> logged outreach interactions across the historical metrics period. The goal is repeat commissions, not endlessly increasing the number of contacts.</p><Link to="/agencies">Open agency pipeline ↗</Link></div>
    </aside>
  </div>
 </>;
}

export function Contacts({data}){
 const navigate=useNavigate();
 const [tab,setTab]=useState('All'),[query,setQuery]=useState(''),[sort,setSort]=useState('Recent contact'),[limit,setLimit]=useState(60);
 const [views,setViews]=useState(()=>{try{const saved=JSON.parse(window.localStorage.getItem('ont-contact-views-v1')||'[]');return Array.isArray(saved)?saved:[]}catch{return []}});
 const [showSave,setShowSave]=useState(false),[viewName,setViewName]=useState('');
 function saveView(e){e.preventDefault();const name=viewName.trim();if(!name)return;
  const next=[...views.filter(v=>v.name!==name),{name,tab,query,sort}].slice(-8);
  setViews(next);try{window.localStorage.setItem('ont-contact-views-v1',JSON.stringify(next))}catch{}
  setViewName('');setShowSave(false);
 }
 function applyView(v){setTab(v.tab);setQuery(v.query);setSort(v.sort);setLimit(60)}
 const tabs=['All','Hot','Warm','Due review','Nurture'];
 const records=useMemo(()=>{
 const list=data.contacts.filter(c=>{
  const match=(c.name+' '+c.company+' '+c.role+' '+c.status).toLowerCase().includes(query.toLowerCase());
  if(!match)return false;
  if(tab==='Hot'||tab==='Warm')return c.temperature===tab;
  if(tab==='Due review')return isDue(c)&&!isNurture(c);
  if(tab==='Nurture')return isNurture(c);
  return true;
 });
 return [...list].sort((a,b)=>sort==='Name'?a.name.localeCompare(b.name):sort==='Company'?a.company.localeCompare(b.company):(b.lastContact||'').localeCompare(a.lastContact||''));
 },[data.contacts,tab,query,sort]);
 return <>
 <Heading eyebrow="RELATIONSHIP MANAGEMENT" title="Contacts" description="Your actual master CRM—every interaction in context, without duplicate outreach." action={<Chip>{data.contacts.length} records</Chip>}/>
 <Tabs options={tabs} value={tab} onChange={t=>{setTab(t);setLimit(60)}}/>
 <div className="pro-savedviews"><span>MY VIEWS</span>{views.map(v=><button key={v.name} onClick={()=>applyView(v)}>{v.name}</button>)}<button className="pro-saveview-trigger" onClick={()=>setShowSave(x=>!x)}>＋ Save this view</button><small>Saved on this device</small></div>
 {showSave&&<form className="pro-saveview-form" onSubmit={saveView}><label>View name <input aria-label="Saved view name" value={viewName} maxLength={45} onChange={e=>setViewName(e.target.value)} placeholder="e.g. Warm agency buyers" autoFocus required/></label><button type="submit">Save filter</button><button type="button" onClick={()=>setShowSave(false)}>Cancel</button></form>}

 <div className="pro-toolbar"><SearchField value={query} onChange={v=>{setQuery(v);setLimit(60)}} placeholder="Search name, account, role or status…"/><label className="pro-selectwrap">Sort <select value={sort} onChange={e=>setSort(e.target.value)}>{['Recent contact','Name','Company'].map(s=><option key={s}>{s}</option>)}</select></label></div>
 <div className="pro-tablewrap"><table className="pro-table"><thead><tr><th>Contact</th><th>Account</th><th>Status</th><th>Last contact</th><th>Review date</th><th>Priority</th></tr></thead><tbody>{records.slice(0,limit).map(c=><tr key={c.id} onClick={()=>navigate(recordHref('contact',c.id))} tabIndex="0" onKeyDown={e=>{if(e.key==='Enter')navigate(recordHref('contact',c.id))}} role="link"><td><Link to={recordHref('contact',c.id)} onClick={e=>e.stopPropagation()}><Initial name={c.name}/><span><strong>{c.name}</strong><small>{c.role||'—'}</small></span></Link></td><td>{c.company}</td><td><Badge value={c.status}/></td><td>{shortDate(c.lastContact)}</td><td>{shortDate(c.reviewDate)}</td><td><Badge value={c.temperature||'Unrated'}/></td></tr>)}</tbody></table>{!records.length&&<Blank/>}</div>
 <div className="pro-mobile-list">{records.slice(0,limit).map(c=><CardLink key={c.id} to={recordHref('contact',c.id)} title={c.name} subtitle={c.company+' · '+(c.role||c.status)} chip={c.temperature} meta={c.reviewDate?'Review '+shortDate(c.reviewDate):c.status}/>)}</div>
 <div className="pro-listfooter"><span>{Math.min(records.length,limit)} of {records.length} contacts</span>{records.length>limit&&<button onClick={()=>setLimit(l=>l+60)}>Load 60 more</button>}</div>
 </>;
}

export function Companies({data}){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[limit,setLimit]=useState(70);
 const accounts=data.accounts.filter(a=>{
  if(!a.name.toLowerCase().includes(query.toLowerCase()))return false;
  if(filter==='With opportunities')return a.jobs.length>0;
  if(filter==='Agency partners')return a.agencies.length>0;
  if(filter==='Multiple contacts')return a.contacts.length>1;
  return true;
 });
 return <>
 <Heading eyebrow="CONNECTED RELATIONSHIPS" title="Companies" description="Contacts, agency approaches and production work connected by exact company names." action={<Chip>{data.accounts.length} accounts</Chip>}/>
 <Tabs options={['All','With opportunities','Agency partners','Multiple contacts']} value={filter} onChange={setFilter}/>
 <div className="pro-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search companies and agencies…"/><span className="pro-muted">{accounts.length} matching</span></div>
 <div className="pro-company-grid">{accounts.slice(0,limit).map(a=><Link to={recordHref('account',a.id)} key={a.id} className="pro-company-card"><div className="pro-companyhead"><Initial name={a.name}/><span className="pro-companylink">↗</span></div><h3>{a.name}</h3><div className="pro-companymeta"><span><b>{a.contacts.length}</b> contacts</span><span><b>{a.jobs.length}</b> jobs</span><span><b>{a.agencies.length}</b> agency records</span></div>{a.lastActivity&&<small>Last recorded event {shortDate(a.lastActivity)}</small>}</Link>)}</div>
 {!accounts.length&&<Blank/>}<div className="pro-listfooter"><span>Showing {Math.min(accounts.length,limit)} of {accounts.length}</span>{accounts.length>limit&&<button onClick={()=>setLimit(l=>l+70)}>Show more companies</button>}</div>
 <div className="pro-notice">Company associations are made only where the name matches the source spreadsheet. Similar business names are not silently merged.</div>
 </>;
}

export function Agencies({data}){
 const [mode,setMode]=useState('Board'),[query,setQuery]=useState(''),[priority,setPriority]=useState('All');
 const records=data.agencies.filter(a=> (a.agency+' '+a.buyer+' '+a.profile+' '+a.fit).toLowerCase().includes(query.toLowerCase())&&(priority==='All'||a.priority===priority));
 return <>
 <Heading eyebrow="REPEATABLE PRODUCTION RELATIONSHIPS" title="Agency partners" description="A separate pipeline for building relationships that can generate repeat film commissions." action={<Chip>{data.agencies.length} researched</Chip>}/>
 <div className="pro-microstats"><span><b>{data.stats.contactedAgencies}</b> contacted</span><span><b>{data.stats.agencyReplies}</b> responded</span><span><b>{records.filter(a=>agencyStage(a)==='Commissioned').length}</b> commissioned in this agency cohort</span></div>
 <div className="pro-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Agency, contact, campaign sector…"/><label className="pro-selectwrap">Priority <select value={priority} onChange={e=>setPriority(e.target.value)}>{['All','A — Priority','B — Explore','C — Qualify'].map(t=><option key={t}>{t}</option>)}</select></label><div className="pro-mode">{['Board','List'].map(m=><button className={m===mode?'selected':''} key={m} onClick={()=>setMode(m)}>{m}</button>)}</div></div>
 {mode==='Board'?<div className="pro-board">{AGENCY_STAGES.map(stage=><section key={stage} className="pro-board-column"><div className="pro-board-head"><strong>{stage}</strong><span>{records.filter(a=>agencyStage(a)===stage).length}</span></div>{records.filter(a=>agencyStage(a)===stage).map(a=><Link to={recordHref('agency',a.id)} className="pro-board-card" key={a.id}><strong>{a.agency}</strong><small>{a.buyer||a.profile||'Decision-maker research needed'}</small><div><Chip>{a.priority||'Research'}</Chip>{a.reviewDate&&<span className="pro-muted">Review {shortDate(a.reviewDate)}</span>}</div></Link>)}</section>)}</div>
 :<div className="pro-listbox">{records.map(a=><CardLink key={a.id} to={recordHref('agency',a.id)} title={a.agency} subtitle={a.buyer||a.profile||'No verified buyer'} chip={agencyStage(a)} meta={a.reviewDate?'Review '+shortDate(a.reviewDate):'No routine chase'}/>)}</div>}
 <div className="pro-notice">A positive reply is a conversation, not an opportunity or a win. Agency stages come from the recorded source—not inferred intent.</div>
 </>;
}

export function Deals({data}){
 const [view,setView]=useState('Board'),[status,setStatus]=useState('All'),[query,setQuery]=useState('');
 const records=data.jobs.filter(j=>(status==='All'||status==='Open'&&j.section==='open'||status==='Secured'&&j.section==='secured')&&(j.client+' '+j.project+' '+j.status).toLowerCase().includes(query.toLowerCase()));
 const stages=JOB_STAGES;
 return <>
 <Heading eyebrow="JOBS & FINANCIALS" title="Opportunities" description="See what’s quoted, awaiting approval, booked and delivered—with the right commercial distinctions." action={<Chip>EXCLUDING GST</Chip>}/>
 <div className="pro-metrics compact"><Metric label="Secured / completed" value={currency(data.stats.secured)} sub="Recorded value, not bank receipts"/><Metric label="Open / contingent" value={currency(data.stats.open)} sub="Includes held and delayed quotes"/><Metric label="Open opportunities" value={data.jobs.filter(j=>j.section==='open').length} sub="Not all are actively progressing"/><Metric label="Booked projects" value={data.jobs.filter(j=>j.section==='secured').length} sub="Includes delivered jobs"/></div>
 <div className="pro-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Project, client or stage…"/><label className="pro-selectwrap">Status <select value={status} onChange={e=>setStatus(e.target.value)}>{['All','Open','Secured'].map(t=><option key={t}>{t}</option>)}</select></label><div className="pro-mode">{['Board','List'].map(m=><button key={m} className={view===m?'selected':''} onClick={()=>setView(m)}>{m}</button>)}</div></div>
 {view==='Board'?<div className="pro-board pro-deals-board">{stages.map(s=><section className="pro-board-column" key={s}><div className="pro-board-head"><strong>{s}</strong><span>{records.filter(j=>jobStage(j)===s).length}</span></div><div className="pro-board-total">{currency(records.filter(j=>jobStage(j)===s).reduce((n,j)=>n+j.value,0))}</div>{records.filter(j=>jobStage(j)===s).map(j=><Link to={recordHref('deal',j.id)} key={j.id} className="pro-board-card"><strong>{j.client}</strong><small>{j.project}</small><b className="pro-dealvalue">{currency(j.value)}</b><div><Chip tone={j.section==='secured'?'positive':'attention'}>{j.section==='secured'?'Secured':'Open'}</Chip></div></Link>)}</section>)}</div>
 :<div className="pro-listbox">{records.map(j=><CardLink to={recordHref('deal',j.id)} key={j.id} title={j.client} subtitle={j.project} chip={jobStage(j)} amount={j.value}/>)}</div>}
 <div className="pro-notice">This is a recorded pipeline, not a sales forecast. No invented close probability, margin or payment status is displayed.</div>
 {data.archivedJobs?.length>0&&<><SectionTitle label="Historical / archived jobs" detail="Completed, paid, lost and future-budget records kept separate from the live financial pipeline."/><div className="pro-listbox">{data.archivedJobs.map(j=><CardLink key={j.id} to={recordHref('deal',j.id)} title={j.client} subtitle={j.project} chip={j.status} amount={j.value}/>)}</div></>}

 </>;
}

export function Activity({data}){
 const [channel,setChannel]=useState('All'),[query,setQuery]=useState(''),[limit,setLimit]=useState(50);
 const rows=[...data.activities].filter(a=>(channel==='All'||a.channel===channel)&&(a.contact+' '+a.company+' '+a.notes+' '+a.outcome).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id-a.id);
 return <>
 <Heading eyebrow="VERIFIED SOURCE ACTIVITY" title="Activity history" description="One chronological record of the interactions logged in your BDM Metrics sheet." action={<Chip>{data.activities.length} events</Chip>}/>
 <div className="pro-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Contact, company or activity notes…"/><label className="pro-selectwrap">Channel <select value={channel} onChange={e=>setChannel(e.target.value)}>{['All','Email','LinkedIn','Phone','Mixed','Meeting'].map(t=><option key={t}>{t}</option>)}</select></label></div>
 <div className="pro-activityfeed">{rows.slice(0,limit).map(a=><div className="pro-event" key={a.id}><div className="pro-event-glyph">{a.channel==='Email'?'✉':a.channel==='LinkedIn'?'in':a.channel==='Phone'?'☎':'·'}</div><div className="pro-event-body"><div className="pro-event-top"><strong>{a.contact}</strong><span>{shortDate(a.date)} · {a.channel}</span></div><small>{a.company} {a.outcome?'· '+a.outcome:''}</small><p>{a.notes||'Interaction logged'}</p><div className="pro-eventtags">{a.replied==='Yes'&&<Chip>Reply recorded</Chip>}{a.opportunity==='Yes'&&<Chip tone="attention">Opportunity recorded</Chip>}{a.meeting==='Yes'&&<Chip>Meeting</Chip>}</div></div></div>)}{!rows.length&&<Blank title="No logged events match this filter" subtitle="The CRM notes may contain additional history not in the BDM Metrics event log."/>}</div>
 <div className="pro-listfooter"><span>{Math.min(limit,rows.length)} of {rows.length} logged interactions</span>{rows.length>limit&&<button onClick={()=>setLimit(x=>x+50)}>Load 50 more</button>}</div>
 <div className="pro-notice">This is the historical BDM event log. It does not yet import live Gmail threads or LinkedIn inbox messages. The outcome flags are preserved from the source data.</div>
 </>;
}

export function Insights({data}){
 const m=data.metricSummary||{};
 const stats=[['Outreach logged',m['Outreach sent']||'—'],['Replies to outbound',m['Replies to outbound']||'—'],['Positive replies',m['Positive outbound replies']||'—'],['Meetings booked',m['Meetings booked']||'—'],['Opportunities recorded',m['Opportunities created']||'—'],['Wins logged',m['Wins']||'—']];
 return <>
 <Heading eyebrow="BDM SCORECARD" title="Commercial insights" description="An evidence-led view of relationship building and second commissions, without confusing activity with revenue." action={<Chip>TRACKING PERIODS MAY DIFFER</Chip>}/>
 <div className="pro-insight-grid">{stats.map(([k,v])=><div className="pro-insight" key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>
 <div className="pro-notice">Activity-log wins and the current secured-project list measure different things. Do not add them together or assume all outreach resulted from this month's agency campaign.</div>
 <SectionTitle label="Repeat-work scorecard" detail="The accounts where a second independent paid job would demonstrate a recurring source of work."/>
 <div className="pro-repeat-grid">{data.scorecard.length?data.scorecard.map(s=><div className="pro-repeat-card" key={s.id}><span className="pro-eyebrow">{s.stage}</span><h3>{s.account}</h3><p><b>Existing proof</b> {s.proof}</p><p><b>Next opportunity</b> {s.opportunity}</p><div className="pro-repeat-next">{s.nextStep}</div><small>Success: {s.successMeasure}</small></div>):<Blank title="Scorecard not in this public preview" subtitle="The secure CRM reads the five repeat-work records from the actual BDM Scorecard."/>}</div>
 </>;
}
