import React,{useMemo,useState} from 'react';
import {Heading,Chip,Blank} from './pages';
const DEFAULT_ORDER=['CRM','Agency Partners','Jobs & Financials','BDM Metrics','BDM Scorecard','Follow-Ups','Hot Leads','Warm Leads','Old Flames','MARTYN – CALL LIST','LinkedIn Review','CRM Audit','BDM SYSTEM','CRM Rules'];
export default function SourceLibrary({data}){
 const sheets=data.sheets||{};
 const options=DEFAULT_ORDER.filter(name=>Array.isArray(sheets[name]));
 const [tab,setTab]=useState(options.includes('CRM')?'CRM':options[0]||''),[query,setQuery]=useState(''),[limit,setLimit]=useState(35);
 const rows=Array.isArray(sheets[tab])?sheets[tab]:[];
 const all=useMemo(()=>rows.map((cells,i)=>({i,cells})).filter(row=>
  !query||row.cells.some(x=>String(x??'').toLocaleLowerCase().includes(query.toLocaleLowerCase()))
 ),[rows,query]);
 const maxCols=Math.min(21,Math.max(...all.slice(0,100).map(x=>x.cells.length),1));
 const headers=tab==='CRM'?['NAME','COMPANY','ROLE / NICHE','LINKEDIN / EMAIL','BDM STATUS','LAST CONTACT','FOLLOW UP ON','NOTES','LINKEDIN NOTES','LINKEDIN STATUS','CONNECTED ON','LEAD TEMP']:
  tab==='Agency Partners'?(sheets[tab]?.[5]||[]):tab==='BDM Metrics'?(sheets[tab]?.[16]||[]):[];
 return <>
  <Heading eyebrow="SOURCE PROVENANCE / READ ONLY" title="All source tabs" description="Original exported Sheet values, including the operating system, audit history, rules and archives. Nothing here can be edited." action={<Chip>{options.length} original tabs</Chip>}/>
  {!options.length?<Blank title="No raw Sheet archive in this session" subtitle="Load a private ONT CRM data export to browse every original tab. Live mode currently shows the main operational sections."/>:<>
   <div className="pro-library-tabs">{options.map(name=><button key={name} className={tab===name?'selected':''} onClick={()=>{setTab(name);setQuery('');setLimit(35)}}>{name}</button>)}</div>
   <div className="pro-library-info"><strong>{tab}</strong><span>{rows.length} exported rows · Source content is unmodified</span></div>
   <div className="pro-toolbar"><div className="pro-searchfield"><span>⌕</span><input aria-label="Search within selected source tab" placeholder="Search this tab, including history and notes…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(35)}}/></div></div>
   <div className="pro-source-tablewrap" role="region" aria-label={'Original '+tab+' source values'} tabIndex="0">
    <table className="pro-source-table"><thead><tr><th>Row</th>{Array.from({length:maxCols},(_,i)=><th key={i}>{headers[i]||String.fromCharCode(65+i)}</th>)}</tr></thead><tbody>{all.slice(0,limit).map(({i,cells})=><tr key={i}><td className="pro-source-rowid">{i+1}</td>{Array.from({length:maxCols},(_,n)=><td key={n} title={String(cells[n]??'')}>{String(cells[n]??'')}</td>)}</tr>)}</tbody></table>
   </div>
   <div className="pro-listfooter"><span>{Math.min(limit,all.length)} of {all.length} rows</span>{all.length>limit&&<button onClick={()=>setLimit(n=>n+35)}>Load 35 more</button>}</div>
   <div className="pro-notice">This is a read-only snapshot of the original source. Formula-derived lists and archived notes may include historical items; do not treat old follow-up dates as new instructions.</div>
  </>}
 </>;
}
