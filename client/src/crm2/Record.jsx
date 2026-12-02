import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {currency,shortDate,isDue,isNurture,relatedActivities,relatedRecords,recordHref,emailsFrom,allowedUrl,linkFrom,noteEntries,clean,agencyStage,jobStage} from './model';
import {Badge,Blank,Chip,Initial} from './pages';

function field(label,value){return <div className="pro-field" key={label}><span>{label}</span><strong>{value||'—'}</strong></div>;}
function notesFor(type,item){
 if(type==='contact')return item.notes;
 if(type==='agency')return [item.history,item.notes].filter(Boolean).join(' | ');
 if(type==='deal')return item.notes;
 return '';
}
function historyCard(events){
 return <div className="pro-history">{events.length?events.map(e=><div className="pro-historyitem" key={e.id}><span className="pro-historydot"/><div><small>{e.date||'Date not specified'} · CRM source notes</small><p>{e.text}</p></div></div>):<Blank title="No source notes" subtitle="No separate notes were recorded for this object."/>}</div>;
}
function ActivityRows({activities}){
 const [filter,setFilter]=useState('All');
 const rows=activities.filter(a=>filter==='All'||a.channel===filter);
 return <><div className="pro-filterbar smaller">{['All','Email','LinkedIn','Mixed','Phone'].map(f=><button key={f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{f}</button>)}</div>
  <div className="pro-history">{rows.length?rows.map(a=><div className="pro-historyitem" key={a.id}><span className="pro-historydot verified"/><div><small>{shortDate(a.date)} · {a.channel} · BDM Metrics verified log</small><strong>{a.contact}</strong><p>{a.notes||'Activity recorded.'}</p><div className="pro-eventtags">{a.replied==='Yes'&&<Chip>Replied</Chip>}{a.opportunity==='Yes'&&<Chip tone="attention">Opportunity</Chip>}{a.meeting==='Yes'&&<Chip>Meeting</Chip>}</div></div></div>):<Blank title="No BDM events in this view" subtitle="CRM notes may contain additional background. This does not imply no correspondence occurred."/>}</div></>;
}
function RelatedItems({type,records}){
 return <div className="pro-related-grid">{[
  ['Related contacts','contact',records.contacts,c=>c.name,c=>c.role||c.status],
  ['Agency relationships','agency',records.agencies,a=>a.agency,a=>a.status],
  ['Jobs and opportunities','deal',records.jobs,j=>j.project,j=>j.status],
 ].map(([title,kind,items,name,desc])=><section className="pro-panel" key={title}><div className="pro-panel-label">{title.toUpperCase()}</div>{items.length?items.map(x=><Link key={x.id} className="pro-relateditem" to={recordHref(kind,x.id)}><Initial name={name(x)}/><span><strong>{name(x)}</strong><small>{desc(x)}</small></span><span>↗</span></Link>):<p className="pro-muted">No exact-match associated records.</p>}</section>)}</div>;
}
function logo(name){return String(name||'?').slice(0,1).toUpperCase();}
function safeContact(item,type){
 let raw=type==='agency'?[item.email,item.linkedin].join(' '):type==='contact'?item.contact:'';
 return {email:emailsFrom(raw)[0]||'',linkedin:allowedUrl(linkFrom(raw))};
}
function NextStep({type,item,reviewDate}){
 let text=type==='agency'?item.nextAction:type==='deal'?item.nextAction:type==='contact'?isDue(item)?'Review prior correspondence and decide whether a genuine campaign reason exists to reconnect. Do not automatically chase an overdue date.':'Await a specific relevant opportunity or agreed review date.':'Check the account history and associated opportunities before making contact.';
 return <div className="pro-nextbox"><div className="pro-panel-label">RECOMMENDED REVIEW</div><p>{text||'No verified next step is recorded.'}</p>{reviewDate&&<small>Calendar review: {shortDate(reviewDate)}</small>}</div>;
}
export default function RecordPage({data,type,id,preview}){
 const collection={contact:data.contacts,account:data.accounts,agency:data.agencies,deal:[...data.jobs,...(data.archivedJobs||[])]}[type]||[];
 const item=collection.find(x=>String(x.id)===String(id));
 const [tab,setTab]=useState('Overview');
 const [copied,setCopied]=useState(false);
 if(!item)return <div className="pro-page"><h1>Record not found</h1><Link to="/">Return to Today</Link></div>;
 const title=type==='contact'?item.name:type==='account'?item.name:type==='agency'?item.agency:item.client;
 const sub=type==='contact'?[item.role,item.company].filter(Boolean).join(' · '):type==='agency'?item.profile:type==='deal'?item.project:type==='account'?'Account overview':'';
 const state=type==='contact'?item.status:type==='agency'?item.status:type==='deal'?item.status:'Company';
 const activities=relatedActivities(data,type,item);
 const records=relatedRecords(data,type,item);
 const reviewDate=item.reviewDate||null;
 const notes=noteEntries(notesFor(type,item));
 const person=safeContact(item,type);
 const back=type==='contact'?'/contacts':type==='account'?'/companies':type==='agency'?'/agencies':'/deals';
 const label=type==='contact'?'Contact':type==='account'?'Company':type==='agency'?'Agency partner':'Opportunity';
 const scorecard=data.scorecard.find(s=>clean(s.account)===clean(title));
 async function copyEmail(){
  if(!person.email)return;
  try{await navigator.clipboard.writeText(person.email);setCopied(true)}catch{setCopied(false)}
 }
 return <div className="pro-record">
  <div className="pro-record-breadcrumb"><Link to={back}>‹ {label}s</Link><span>/</span><span>{title}</span></div>
  <div className="pro-recordhero"><div className="pro-recordmain"><div className="pro-recordtop"><Initial name={title}/><div><span className="pro-eyebrow">{label.toUpperCase()} · SOURCE RECORD</span><h1>{title}</h1><p>{sub||'No secondary description recorded'}</p></div></div><div className="pro-recordbadges"><Badge value={state}/>{type==='contact'&&<Badge value={item.temperature||'Unrated'}/>}
   {type==='deal'&&<Chip tone={item.section==='secured'?'positive':'attention'}>{item.section==='secured'?'Secured / recorded':item.section==='archive'?'Historical / archived':'Open / contingent'}</Chip>}</div></div>
   <div className="pro-record-actions">{person.email&&<a href={'mailto:'+person.email} className="pro-solidbtn">Email contact ↗</a>}{person.linkedin&&<a href={person.linkedin} target="_blank" rel="noreferrer" className="pro-ghostbtn">LinkedIn ↗</a>}{person.email&&<button className="pro-ghostbtn" onClick={copyEmail}>{copied?'Email copied':'Copy email'}</button>}{type==='deal'&&<strong className="pro-heroamount">{currency(item.value)}</strong>}</div>
  </div>
  <div className="pro-record-highlights">{type==='contact'?<>{field('Company',item.company)}{field('Last contact',shortDate(item.lastContact))}{field('Next review',shortDate(item.reviewDate))}{field('LinkedIn status',item.linkedinStatus)}</>:
   type==='agency'?<>{field('Buyer',item.buyer)}{field('Last touch',shortDate(item.lastTouch))}{field('Review date',shortDate(item.reviewDate))}{field('Priority',item.priority)}</>:
   type==='deal'?<>{field('Value ex GST',currency(item.value))}{field('Stage',jobStage(item))}{field('Campaign timing',item.timing)}{field('Contact route',item.contact)}</>:
   <>{field('Contact records',String(item.contacts.length))}{field('Agency records',String(item.agencies.length))}{field('Associated jobs',String(item.jobs.length))}{field('Last activity',shortDate(item.lastActivity))}</>}
  </div>
  <div className="pro-recordgrid">
   <section className="pro-recordprimary"><div className="pro-recordtabs">{['Overview','Activity','Related','Notes'].map(t=><button key={t} className={t===tab?'selected':''} onClick={()=>setTab(t)}>{t}{t==='Activity'&&<small>{activities.length}</small>}</button>)}</div>
    <div className="pro-recordbody">
    {tab==='Overview'&&<>
      <NextStep type={type} item={item} reviewDate={reviewDate}/>
      <div className="pro-sectiontitle"><div><h2>Recent activity</h2><p>From your BDM Metrics event log.</p></div><button onClick={()=>setTab('Activity')}>All activity ↗</button></div>
      <ActivityRows activities={activities.slice(0,3)}/>
      <div className="pro-sectiontitle"><div><h2>Connected records</h2><p>Matched by exact company name, not assumed ownership.</p></div><button onClick={()=>setTab('Related')}>View related ↗</button></div>
      <RelatedItems records={records}/>
      {scorecard&&<div className="pro-nextbox"><div className="pro-panel-label">REPEAT WORK SCORECARD</div><strong>{scorecard.opportunity}</strong><p>{scorecard.nextStep}</p><small>{scorecard.successMeasure}</small></div>}
    </>}
    {tab==='Activity'&&<><h2 className="pro-record-sectiontitle">Recorded interactions</h2><p className="pro-muted">Entries are taken from the BDM Metrics log. A missing entry does not imply that no email was exchanged.</p><ActivityRows activities={activities}/></>}
    {tab==='Related'&&<><h2 className="pro-record-sectiontitle">Related relationships & work</h2><RelatedItems records={records}/></>}
    {tab==='Notes'&&<><h2 className="pro-record-sectiontitle">CRM source history</h2><div className="pro-notice">Source notes are preserved verbatim and separated into readable entries, not represented as independently verified emails.</div>{historyCard(notes)}{type==='contact'&&item.linkedinNotes&&<><h2 className="pro-record-sectiontitle">LinkedIn notes</h2>{historyCard(noteEntries(item.linkedinNotes))}</>}</>}
    </div>
   </section>
   <aside className="pro-recordside"><div className="pro-panel"><div className="pro-panel-label">AT A GLANCE</div><h3>About this record</h3>{type==='contact'?<><div className="pro-side-field"><span>Role</span><b>{item.role||'—'}</b></div><div className="pro-side-field"><span>Company</span><Link to={recordHref('account',clean(item.company).replace(/ /g,'-'))}>{item.company||'—'} ↗</Link></div><div className="pro-side-field"><span>Contact detail</span><b>{item.contact||'—'}</b></div></>:type==='agency'?<><div className="pro-side-field"><span>Market</span><b>{item.location}</b></div><div className="pro-side-field"><span>Relevant work</span><b>{item.evidence}</b></div><div className="pro-side-field"><span>Production angle</span><b>{item.fit}</b></div></>:type==='deal'?<><div className="pro-side-field"><span>Project</span><b>{item.project}</b></div><div className="pro-side-field"><span>Status</span><b>{item.status}</b></div><div className="pro-side-field"><span>Timing</span><b>{item.timing||'Unconfirmed'}</b></div></>:<><div className="pro-side-field"><span>Contacts</span><b>{item.contacts.length}</b></div><div className="pro-side-field"><span>Projects</span><b>{item.jobs.length}</b></div></>}</div>
    <div className="pro-panel"><div className="pro-panel-label">SOURCE & PROVENANCE</div><h3>Data integrity</h3><p>{preview?'Public demonstration: fictional records, structured like the ONT CRM.':'Read-only from the ONT Google Sheet; no mutation has been made.'}</p><p>Activities are sourced from BDM Metrics. LinkedIn invitations and financial approvals are only as verified as the recorded notes.</p></div>
    {type==='agency'&&item.productionFit&&<div className="pro-panel"><div className="pro-panel-label">PRODUCTION CAPABILITY</div><p>{item.productionFit}</p></div>}
   </aside>
  </div>
 </div>;
}
