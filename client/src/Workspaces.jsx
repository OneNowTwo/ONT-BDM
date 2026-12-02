import React,{useMemo,useState} from 'react';

const datestr = d => d ? new Date(d+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short'}) : 'Not scheduled';
const cash = n => new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:0}).format(n||0);
const stage = a => {
  if(['Won','Brief received','Quoted'].includes(a.status)) return 'Brief / quoted';
  if(a.status==='Replied') return 'Conversation';
  if(a.status==='Sent') return 'Introduced';
  return 'Research';
};
const KANBAN=['Research','Introduced','Conversation','Brief / quoted'];
function StateLabel({children}) { return <span className="crm-pill">{children}</span>; }

export function AgencyWorkspace({data,onOpen}) {
  const [view,setView]=useState('board'),[filter,setFilter]=useState('All'),[search,setSearch]=useState('');
  const agencies=useMemo(()=>data.agencies.filter(a=>(a.agency+' '+a.buyer+' '+a.profile+' '+a.history+' '+a.fit).toLowerCase().includes(search.toLowerCase())&&(filter==='All'||a.priority===filter)),[data.agencies,filter,search]);
  const counts=Object.fromEntries(KANBAN.map(key=>[key,agencies.filter(a=>stage(a)===key).length]));
  return <>
    <div className="crm-heading-row"><div><div className="crm-eyebrow">PRODUCTION PARTNERSHIPS / PIPELINE</div><h1>Agency development.</h1><p>From researched targets to briefs and second commissions.</p></div><StateLabel>{data.stats.agencies} agencies researched</StateLabel></div>
    <div className="crm-metric-strip"><span><strong>{data.stats.contactedAgencies}</strong> introductions</span><span><strong>{data.stats.agencyReplies}</strong> conversations</span><span><strong>0</strong> new commissions in this campaign</span></div>
    <div className="crm-toolbar"><div className="crm-search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input aria-label="Search agency targets" placeholder="Agency, buyer or relevant work…" value={search} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="Priority" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','A — Priority','B — Explore','C — Qualify'].map(x=><option key={x}>{x}</option>)}</select></div>
    <div className="crm-commandbar"><div><b>Agency account pipeline</b><p>Stages reflect verified outreach—not a forecast of work.</p></div><button onClick={()=>setView(x=>x==='board'?'list':'board')}>{view==='board'?'List view':'Board view'}</button></div>
    {view==='board'?<div className="crm-kanban">{KANBAN.map(k=><section className="crm-kanban-column" key={k}><div className="crm-kanban-header"><strong>{k}</strong><small>{counts[k]}</small></div>{agencies.filter(a=>stage(a)===k).map(a=><button key={a.id} className="crm-kanban-card" onClick={()=>onOpen(a)}><strong>{a.agency}</strong><span>{a.buyer || a.profile || 'Decision-maker not verified'}</span><em>{a.priority || '—'} · {a.reviewDate? 'Review '+datestr(a.reviewDate):'Trigger-led'}</em></button>)}{counts[k]===0&&<p style={{padding:'0 7px',fontSize:11,color:'#8b8f90'}}>No agencies in this stage</p>}</section>)}</div>
    :<div className="crm-record-list">{agencies.map(a=><button className="crm-record" key={a.id} onClick={()=>onOpen(a)}><span className="crm-avatar">{a.agency.slice(0,1)}</span><span className="crm-record-main"><strong>{a.agency}</strong><small>{a.buyer||a.profile}</small></span><StateLabel>{stage(a)}</StateLabel><span style={{color:'#65707a'}}>›</span></button>)}</div>}
    <div className="crm-notice">The next meaningful milestone is an actual production brief, not an appreciative reply. Open any agency to inspect the full history and verified next action.</div>
  </>;
}

export function TodayWorkspace({data,openJob,openAgency,openContact}) {
  const [active,setActive]=useState('Commercial priorities'),[showAll,setShowAll]=useState(false);
  const day = new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Sydney'});
  const tasks=data.today||[];
  const groups=['Commercial priorities','Live jobs','Relationship reviews'];
  const choose=t=>{
    if(t.id.startsWith('job-'))openJob(data.jobs.find(j=>'job-'+j.id===t.id));
    if(t.id.startsWith('agency-'))openAgency(data.agencies.find(j=>'agency-'+j.id===t.id));
    if(t.id.startsWith('contact-'))openContact(data.contacts.find(j=>'contact-'+j.id===t.id));
  };
  const filtered=tasks.filter(t=>active==='Commercial priorities'?t.priority<=2:active==='Live jobs'?t.id.startsWith('job-'):!t.id.startsWith('job-'));
  const visible=showAll?filtered:filtered.slice(0,6);
  const secured=data.jobs.filter(j=>j.section==='secured');
  const open=data.jobs.filter(j=>j.section==='open');
  const warm=data.agencies.filter(a=>['Replied','Brief received','Quoted'].includes(a.status));
  return <>
    <div className="crm-eyebrow">{day.toUpperCase()} · BUSINESS DEVELOPMENT</div>
    <div className="crm-heading-row"><div><h1>Make the next move.</h1><p>What matters today, what is waiting, and where the next job might come from.</p></div><StateLabel>READ-ONLY WORKSPACE</StateLabel></div>
    <div className="crm-stat-grid">
      <div className="crm-stat"><span>SECURED / COMPLETED</span><strong>{cash(data.stats.secured)}</strong><small>Recorded jobs, not unpaid invoices</small></div>
      <div className="crm-stat"><span>OPEN OPPORTUNITIES</span><strong>{cash(data.stats.open)}</strong><small>Includes unapproved and held quotes</small></div>
      <div className="crm-stat"><span>AGENCY CONVERSATIONS</span><strong>{data.stats.agencyReplies}</strong><small>{data.stats.contactedAgencies} researched intros made</small></div>
      <div className="crm-stat"><span>REVIEW QUEUE</span><strong>{data.stats.dueReviews??'—'}</strong><small>Review required, not permission to chase</small></div>
    </div>
    <div className="crm-workspace-grid">
      <section>
        <div className="crm-section-head"><div><h2>Action centre</h2><p>Relevant opportunities first. Historical dates never create automatic outreach.</p></div><StateLabel>{tasks.length} surfaced</StateLabel></div>
        <div className="crm-action-tabs">{groups.map(g=><button key={g} className={g===active?'active':''} onClick={()=>{setActive(g);setShowAll(false)}}>{g}</button>)}</div>
        <div className="crm-task-list">
          {visible.length?visible.map(t=><button key={t.id} className="crm-task" onClick={()=>choose(t)}>
            <span className={'crm-task-indicator priority-'+t.priority}/><span className="crm-task-body"><span className="crm-task-type">{t.type}</span><strong>{t.title}</strong><small>{t.subtitle}</small><em>{t.detail}</em></span><span style={{color:'#82909c'}}>›</span></button>)
          :<div className="crm-empty">Nothing due in this category. Review the agency pipeline or current client work.</div>}
        </div>
        {filtered.length>visible.length&&<button className="crm-load" onClick={()=>setShowAll(true)}>Show all {filtered.length} reviews</button>}
        <div className="crm-subpanel crm-topline" style={{marginTop:23}}>
          <h3>Why this queue is different</h3>
          <p>There is no generic “follow up everyone overdue” button. Work that could become revenue or needs delivery comes first. A polite reply without a live brief is recorded but doesn't become a fabricated task.</p>
        </div>
      </section>
      <aside>
        <div className="crm-subpanel"><div className="crm-eyebrow">CURRENT COMMERCIAL POSITION</div><h3>Work in motion</h3>
          <div className="crm-signal-row"><strong>Secured jobs recorded</strong><span>{secured.length}</span></div>
          <div className="crm-signal-row"><strong>Open opportunities</strong><span>{open.length}</span></div>
          <div className="crm-signal-row"><strong>Agency conversations</strong><span>{warm.length}</span></div>
          <div className="crm-signal-row"><strong>New agency commissions</strong><span>0 in outreach cohort</span></div>
          <p style={{marginTop:17}}>Snapshot of recorded work. It excludes actual bank reconciliation and does not promise forward revenue.</p>
        </div>
        <div className="crm-subpanel"><div className="crm-eyebrow">WEEKLY OPERATING RHYTHM</div><h3>Build consistency.</h3>
          <div className="crm-steps"><div className="crm-step"><span className="crm-step-number">01</span><span>Clear incoming client requests and protect current delivery.</span></div><div className="crm-step"><span className="crm-step-number">02</span><span>Review real warm decisions, quotes and agreed timing.</span></div><div className="crm-step"><span className="crm-step-number">03</span><span>Make 3–5 highly relevant agency introductions across the week.</span></div><div className="crm-step"><span className="crm-step-number">04</span><span>Measure briefs and second paid commissions—not just outreach totals.</span></div></div>
        </div>
        <div className="crm-subpanel"><h3>Next relationship lever</h3><p>One successful agency job followed by a second independent booking is stronger evidence of a repeatable channel than a retainer conversation that never progresses.</p></div>
      </aside>
    </div>
  </>;
}

export function historyEvents(text) {
  const chunks=String(text||'').split(/\s+\|\s+/).map(x=>x.trim()).filter(Boolean);
  return chunks.map((chunk,i)=>{
    const match=chunk.match(/(?:^|\s)(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/);
    return {id:i,date:match?.[1]||'Historical note',text:chunk};
  });
}

export function RelationshipTimeline({notes}) {
  const events=historyEvents(notes);
  return <div className="crm-timeline">
    {events.length?events.map(e=><div className="crm-timeline-entry" key={e.id}><small>{e.date}</small><p>{e.text}</p></div>):
    <p style={{fontSize:12,color:'#858b90'}}>No recorded history.</p>}
  </div>;
}
