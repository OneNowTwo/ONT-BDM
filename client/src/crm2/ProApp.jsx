import React,{useCallback,useEffect,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {demoData} from '../demoData';
import {ensureModel,recordHref,clean} from './model';
import {Home,Contacts,Companies,Agencies,Deals,Activity,Insights,Initial} from './pages';
import RecordPage from './Record';
import SourceLibrary from './SourceLibrary';
import LocalDataPanel from './LocalDataPanel';
import {hasVault} from './vault';
import './pro.css';
import './import.css';

const IS_PREVIEW=import.meta.env.VITE_PUBLIC_PREVIEW==='true';
const NAV=[
  {to:'/',label:'Today',icon:'▦'},
  {to:'/contacts',label:'Contacts',icon:'◉'},
  {to:'/companies',label:'Companies',icon:'▤'},
  {to:'/agencies',label:'Agencies',icon:'◈'},
  {to:'/deals',label:'Opportunities',icon:'◇'},
  {to:'/activity',label:'Activity',icon:'≋'},
  {to:'/insights',label:'Insights',icon:'▥'},
  {to:'/source',label:'Source tabs',icon:'▧'},
];
const getTitle=path=>{
 const seg=path.split('/').filter(Boolean)[0]||'';
 return ({contacts:'Contacts',companies:'Companies',agencies:'Agency partners',deals:'Opportunities',activity:'Activity',insights:'Insights',source:'Source tabs'})[seg]||'Today';
};
function Login({onSuccess,configured}){
 const [password,setPassword]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 async function submit(e){e.preventDefault();setBusy(true);setErr('');
   try{const r=await fetch('/api/crm/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
     const x=await r.json();if(!r.ok)throw new Error(x.error||'Sign in failed');
     setPassword('');onSuccess();
   }catch(e){setErr(e.message)}finally{setBusy(false)}
 }
 return <div className="pro-loginwrap"><div className="pro-loginpanel"><div className="pro-brand-icon">ONE NOW TWO<span>.</span></div><div className="pro-eyebrow">PRIVATE BUSINESS WORKSPACE</div><h1>Everything in its place.</h1><p>Contacts, companies, agency relationships, production opportunities and your BDM history in one working environment.</p><form onSubmit={submit}><label htmlFor="login-pass">Workspace password</label><input id="login-pass" autoComplete="current-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required/><button type="submit" disabled={busy||configured===false}>{busy?'Signing in…':'Open workspace ↗'}</button></form>{err&&<div className="pro-alert">{err}</div>}{configured===false&&<div className="pro-alert">The private workspace password is not configured on Render yet.</div>}<small>Private session · Read-only Google Sheets data</small></div></div>;
}
function SearchOverlay({data,onClose}){
 const [q,setQ]=useState('');
 const nav=useNavigate();
 const query=clean(q);
 const sections=[
  ['Contacts','contact',data.contacts,c=>c.name,c=>c.company],
  ['Companies','account',data.accounts,a=>a.name,a=>a.contacts.length+' recorded contacts'],
  ['Agencies','agency',data.agencies,a=>a.agency,a=>a.buyer||a.profile],
  ['Opportunities','deal',data.jobs,j=>j.client,j=>j.project]
 ];
 const results=sections.map(([label,type,arr,title,desc])=>({
  label,type,items:query?arr.filter(a=>clean(title(a)+' '+desc(a)).includes(query)).slice(0,6):[]
 }));
 function open(type,item){onClose();nav(recordHref(type,item.id));}
 useEffect(()=>{function key(e){if(e.key==='Escape')onClose();}document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[onClose]);
 return <div className="pro-searchmask" onClick={onClose}><div className="pro-searchdialog" role="dialog" aria-modal="true" aria-label="Search CRM" onClick={e=>e.stopPropagation()}><div className="pro-searchinput"><span>⌕</span><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search across the CRM…" aria-label="Global CRM search"/><button onClick={onClose} aria-label="Close search">ESC</button></div><div className="pro-searchresults">{!query?<div className="pro-searchhint">Search contacts, companies, agency partners and production opportunities. Press Esc to close.</div>:results.every(r=>!r.items.length)?<div className="pro-searchhint">No records match “{q}”.</div>:results.map(r=>r.items.length?<section key={r.type}><h3>{r.label}</h3>{r.items.map(item=><button key={item.id} onClick={()=>open(r.type,item)}><Initial name={r.type==='contact'?item.name:r.type==='agency'?item.agency:r.type==='deal'?item.client:item.name}/><span><strong>{r.type==='contact'?item.name:r.type==='agency'?item.agency:r.type==='deal'?item.client:item.name}</strong><small>{r.type==='contact'?item.company:r.type==='agency'?item.buyer:r.type==='deal'?item.project:item.contacts.length+' contacts'}</small></span><span>↗</span></button>)}</section>:null)}</div></div></div>;
}
function Main({data,refresh,refreshing,onLogout,localLoaded,onManageData}){
 const loc=useLocation();
 const [search,setSearch]=useState(false),[more,setMore]=useState(false),[menu,setMenu]=useState(false);
 const root=(loc.pathname.split('/').filter(Boolean)[0]||'');
 const detail=loc.pathname.split('/').filter(Boolean);
 const page=detail.length>1 && ['contacts','companies','agencies','deals'].includes(detail[0])?
  <RecordPage key={loc.pathname} type={{contacts:'contact',companies:'account',agencies:'agency',deals:'deal'}[detail[0]]} id={decodeURIComponent(detail[1])} data={data} preview={IS_PREVIEW&&!localLoaded}/>:root==='contacts'?<Contacts data={data}/>:root==='companies'?<Companies data={data}/>:root==='agencies'?<Agencies data={data}/>:root==='deals'?<Deals data={data}/>:root==='activity'?<Activity data={data}/>:root==='insights'?<Insights data={data}/>:root==='source'?<SourceLibrary data={data}/>:<Home data={data}/>;
 useEffect(()=>{function shortcut(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearch(x=>!x)}}window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut)},[]);
 const pageName=getTitle(loc.pathname);
 return <div className="pro-app"><aside className={'pro-sidebar '+(menu?'mobile-open':'')}><Link to="/" onClick={()=>setMenu(false)} className="pro-logo"><img className="pro-logo-img" src="https://raw.githubusercontent.com/OneNowTwo/onenowtow.com.au/main/client/src/assets/logo.png" alt="" aria-hidden="true" /><strong className="pro-logo-wordmark">ONE NOW TWO</strong><small>RELATIONSHIP STUDIO</small></Link><div className="pro-navlabel">WORKSPACE</div><nav className="pro-side-nav">{NAV.map(item=><Link key={item.to} to={item.to} onClick={()=>setMenu(false)} className={loc.pathname===item.to||item.to!=='/'&&loc.pathname.startsWith(item.to+'/')?'active':''}><i>{item.icon}</i><span>{item.label}</span>{loc.pathname===item.to&&<b>·</b>}</Link>)}</nav><div className="pro-sidefooter"><div className="pro-connection"><span/> {IS_PREVIEW?(localLoaded?'Private data · On this device':'Public demo records'):'Google Sheets · Read only'}</div>{!IS_PREVIEW&&<button onClick={onLogout}>Sign out</button>}<small>ONE NOW TWO / 2026</small></div></aside>
 <div className="pro-main"><header className="pro-topbar"><button className="pro-hamburger" aria-label="Open menu" onClick={()=>setMenu(x=>!x)}>☰</button><div className="pro-breadcrumb"><span>ONT CRM</span><b>/</b><strong>{pageName}</strong></div><button className="pro-global-search" onClick={()=>setSearch(true)}><span>⌕</span><b>Search anything</b><kbd>⌘ K</kbd></button><div className="pro-topright"><div className="pro-datastatus"><span/>{IS_PREVIEW?(localLoaded?'PRIVATE LOCAL':'DEMO'):'LIVE READ'}</div>{IS_PREVIEW&&<button className="pro-data-trigger" onClick={onManageData}>{localLoaded?'Manage data':'Load real CRM'}</button>}<button aria-label="Refresh CRM data" onClick={IS_PREVIEW?onManageData:refresh} disabled={refreshing} className="pro-refresh">{refreshing?'···':'↻'}</button><div className="pro-user">ONT</div></div></header>
  <main className="pro-content">{IS_PREVIEW&&(localLoaded?<div className="pro-preview-banner pro-private-banner"><strong>REAL ONT CRM · DEVICE ONLY</strong> · This private snapshot is loaded in your browser, not uploaded. Original Google Sheet unchanged. <button onClick={onManageData}>Manage data</button></div>:<div className="pro-preview-banner"><strong>DEMO MODE</strong> · Fictional names and projects. <button onClick={onManageData}>Load your real ONT CRM file ↗</button></div>)}{page}<footer className="pro-footer"><span>ONE NOW TWO · PRIVATE BUSINESS DEVELOPMENT</span><span>{IS_PREVIEW?(localLoaded?'Private snapshot loaded on this device':'Public demonstration records'):data.capturedAt?'Snapshot '+data.capturedAt:'Synced '+new Date(data.syncedAt).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})} · No automatic outreach</span></footer></main>
 </div>
 {search&&<SearchOverlay data={data} onClose={()=>setSearch(false)}/>}
 {menu&&<button className="pro-menu-backdrop" onClick={()=>setMenu(false)} aria-label="Close menu"/>}
 <nav className="pro-bottomnav">{[{to:'/',label:'Today',icon:'▦'},{to:'/contacts',label:'Contacts',icon:'◉'},{to:'/agencies',label:'Agencies',icon:'◈'},{to:'/deals',label:'Deals',icon:'◇'}].map(item=><Link key={item.to} to={item.to} className={loc.pathname===item.to?'selected':''}><i>{item.icon}</i>{item.label}</Link>)}<button onClick={()=>setMore(x=>!x)} className={more?'selected':''}><i>☷</i>More</button></nav>
 {more&&<><button className="pro-moreveil" aria-label="Close more" onClick={()=>setMore(false)}/><div className="pro-moresheet"><div className="pro-moresheet-head"><strong>Workspace</strong><button onClick={()=>setMore(false)}>×</button></div>{[{to:'/companies',label:'Companies'},{to:'/activity',label:'Activity history'},{to:'/insights',label:'Commercial insights'},{to:'/source',label:'Original 14 source tabs'}].map(n=><Link key={n.to} to={n.to} onClick={()=>setMore(false)}>{n.label} <span>›</span></Link>)}{IS_PREVIEW&&<button onClick={()=>{setMore(false);onManageData()}}>{localLoaded?'Manage private data':'Load private CRM'} <span>↗</span></button>}<button onClick={()=>{setMore(false);setSearch(true)}}>Search CRM <span>⌕</span></button>{!IS_PREVIEW&&<button onClick={onLogout}>Sign out <span>↗</span></button>}</div></>}
 </div>;
}
export default function ProCRM(){
 const [session,setSession]=useState(IS_PREVIEW?{authenticated:true,configured:true}:null);
 const [data,setData]=useState(IS_PREVIEW?ensureModel(demoData):null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const [localLoaded,setLocalLoaded]=useState(false),[dataPanel,setDataPanel]=useState(false),[vaultAvailable,setVaultAvailable]=useState(false);
 useEffect(()=>{if(IS_PREVIEW)hasVault().then(setVaultAvailable).catch(()=>{})},[]);
 const loadLocal=useCallback((payload)=>{setData(ensureModel(payload));setLocalLoaded(true)},[]);
 const resetLocal=useCallback(()=>{setData(ensureModel(demoData));setLocalLoaded(false)},[]);
 const check=useCallback(async()=>{
  if(IS_PREVIEW)return;
  try{const r=await fetch('/api/crm/session',{cache:'no-store'});const x=await r.json();setSession(x)}catch{setSession({authenticated:false,configured:false})}
 },[]);
 useEffect(()=>{check()},[check]);
 const refresh=useCallback(async()=>{
  if(IS_PREVIEW)return;
  setLoading(true);setError('');
  try{const r=await fetch('/api/crm/snapshot',{cache:'no-store'});if(r.status===401){setSession({authenticated:false,configured:true});setData(null);return;}
   const json=await r.json();if(!r.ok)throw new Error(json.error||'Could not connect to Google Sheets');setData(ensureModel(json));
  }catch(e){setError(e.message)}finally{setLoading(false)}
 },[]);
 useEffect(()=>{if(session?.authenticated&&!IS_PREVIEW)refresh()},[session?.authenticated,refresh]);
 async function logout(){await fetch('/api/crm/logout',{method:'POST'});setSession({authenticated:false,configured:true});setData(null);}
 if(!session)return <div className="pro-appboot">Opening ONT CRM…</div>;
 if(!session.authenticated)return <Login configured={session.configured} onSuccess={check}/>;
 if(error)return <div className="pro-appboot error"><strong>Unable to load the CRM</strong><p>{error}</p><p>Check the Google Sheets Viewer service-account permissions. No fictional information will be substituted for your private records.</p><button onClick={refresh}>Retry</button></div>;
 if(!data)return <div className="pro-appboot">Reading your live ONT CRM…</div>;
 return <><Main data={data} refresh={refresh} refreshing={loading} onLogout={logout} localLoaded={localLoaded} onManageData={()=>setDataPanel(true)}/>{IS_PREVIEW&&dataPanel&&<LocalDataPanel onLoad={loadLocal} onReset={resetLocal} hasLocal={localLoaded} savedAvailable={vaultAvailable} onSaved={()=>setVaultAvailable(true)} onDeleted={()=>setVaultAvailable(false)} onClose={()=>setDataPanel(false)}/>}</>;
}
