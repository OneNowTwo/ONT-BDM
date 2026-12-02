import React,{useState} from 'react';
const dollars=n=>new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:0}).format(n||0);
function bucket(job){
 if(job.section==='secured') return /delivered|approved|completed|paid/i.test(job.status)?'Delivered / approval':'Booked / production';
 if(/hold|delay/i.test(job.status))return 'Held / delayed';
 if(/green.light|go.ahead/i.test(job.status))return 'Go-ahead / scheduling';
 return 'Quoted / decision pending';
}
const stages=['Quoted / decision pending','Go-ahead / scheduling','Held / delayed','Booked / production','Delivered / approval'];
export default function PipelineWorkspace({data,onOpen}){
 const [focus,setFocus]=useState('All'),[query,setQuery]=useState('');
 const jobs=data.jobs.filter(j=>(focus==='All'||focus===bucket(j)||focus==='Open'&&j.section==='open'||focus==='Secured'&&j.section==='secured')&&(j.client+' '+j.project+' '+j.status).toLowerCase().includes(query.toLowerCase()));
 const open=data.jobs.filter(j=>j.section==='open');
 const secured=data.jobs.filter(j=>j.section==='secured');
 const held=open.filter(j=>bucket(j)==='Held / delayed');
 return <>
  <div className="crm-eyebrow">LIVE PRODUCTION / OPPORTUNITIES</div>
  <div className="crm-heading-row"><div><h1>Revenue & production.</h1><p>A clearer picture of work booked, in delivery, quoted and waiting.</p></div><span className="crm-pill">EX GST</span></div>
  <div className="crm-stat-grid">
   <div className="crm-stat"><span>SECURED VALUE</span><strong>{dollars(data.stats.secured)}</strong><small>{secured.length} recorded jobs</small></div>
   <div className="crm-stat"><span>OPEN / CONDITIONAL</span><strong>{dollars(data.stats.open)}</strong><small>{open.length} recorded opportunities</small></div>
   <div className="crm-stat"><span>HELD / DELAYED</span><strong>{held.length}</strong><small>Not an active sales forecast</small></div>
   <div className="crm-stat"><span>BOOKED REPEAT RATE</span><strong>—</strong><small>Not verified from job history</small></div>
  </div>
  <div className="crm-commandbar"><div><b>Pipeline by real commercial stage</b><p>Client permission, scope and payment are separate milestones.</p></div><button onClick={()=>setFocus('All')}>Reset view</button></div>
  <div className="crm-coverage">{stages.map(s=><button key={s} className={'crm-stage-chip'+(focus===s?' selected':'')} onClick={()=>setFocus(x=>x===s?'All':s)}><strong>{data.jobs.filter(j=>bucket(j)===s).length}</strong>{s}</button>)}</div>
  <div className="crm-toolbar"><div className="crm-search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input aria-label="Search production jobs" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Client, property or project status…"/></div><select value={focus} onChange={e=>setFocus(e.target.value)} aria-label="Filter stage">{['All','Open','Secured',...stages].map(x=><option key={x}>{x}</option>)}</select></div>
  <div className="crm-project-grid">{jobs.map(j=><button key={j.id} onClick={()=>onOpen(j)} className="crm-project-card">
   <div className="crm-project-card-top"><span>{j.section==='secured'?'SECURED / ACTIVE':'OPEN OPPORTUNITY'}</span><strong>{dollars(j.value)}</strong></div>
   <h3>{j.client}</h3><p>{j.project}</p><span className="crm-stage-name">{bucket(j)}</span>
   <div className="crm-project-card-bottom"><small>{j.status}</small><span>View brief ↗</span></div>
  </button>)}</div>
  {!jobs.length&&<div className="crm-empty">No projects in this stage.</div>}
  <div className="crm-notice">These are the recorded figures in ONT’s sheet. Held and unapproved quotes are still included in the open total; this page does not represent cash in the bank or a weighted forecast.</div>
 </>;
}
