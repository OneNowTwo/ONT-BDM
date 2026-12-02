import React,{useRef,useState} from 'react';
import {decryptSaved,encryptAndSave,removeSaved} from './vault';

function validate(payload){
 if(!payload||payload.format!=='ont-crm-private-readonly'||payload.version!==1)throw new Error('Choose the ONT-CRM-private-readonly JSON export, not the public demo file.');
 const keys=['contacts','agencies','jobs','activities','scorecard','archivedJobs','accounts'];
 for(const key of keys)if(!Array.isArray(payload[key]))throw new Error('Invalid CRM export: missing '+key+'.');
 if(!payload.sheets||typeof payload.sheets!=='object'||Object.keys(payload.sheets).length<14)throw new Error('Incomplete CRM export. Expected all 14 original tabs.');
 if(payload.contacts.length<100)throw new Error('The export does not contain the full contact register.');
 const seen=new Set();
 for(const c of payload.contacts){if(!c.name||seen.has(c.id))throw new Error('Export has an invalid or duplicate contact row.');seen.add(c.id)}
 const secured=payload.jobs.filter(j=>j.section==='secured').reduce((n,j)=>n+Number(j.value||0),0);
 const open=payload.jobs.filter(j=>j.section==='open').reduce((n,j)=>n+Number(j.value||0),0);
 if(Math.abs(secured-Number(payload.stats?.secured))>.011||Math.abs(open-Number(payload.stats?.open))>.011)throw new Error('The financial summary does not reconcile with the exported job rows.');
 return payload;
}
export default function LocalDataPanel({onLoad,onReset,hasLocal,savedAvailable,onSaved,onDeleted,onClose}){
 const ref=useRef(null);
 const [error,setError]=useState(''),[state,setState]=useState('main'),[secret,setSecret]=useState(''),[secret2,setSecret2]=useState(''),[busy,setBusy]=useState(false),[name,setName]=useState('');
 const [payload,setPayload]=useState(null);
 async function filePicked(e){
  const file=e.target.files?.[0];e.target.value='';
  if(!file)return;
  setError('');setBusy(true);
  try{
   if(file.size>12*1024*1024)throw new Error('The file is larger than expected. Choose the 1–2 MB ONT export.');
   if(!/\.json$/i.test(file.name))throw new Error('Please select the private ONT JSON export.');
   const parsed=validate(JSON.parse(await file.text()));
   setPayload(parsed);setName(file.name);onLoad(parsed);setState('loaded');
  }catch(err){setError(err.message)}
  finally{setBusy(false)}
 }
 async function save(){
  if(!payload){setError('Import the source file before saving an encrypted copy.');return}
  if(secret.length<12){setError('Use at least 12 characters for the local passphrase.');return}
  if(secret!==secret2){setError('Passphrases do not match.');return}
  setError('');setBusy(true);
  try{await encryptAndSave(payload,secret);onSaved();setSecret('');setSecret2('');setState('saved')}
  catch(err){setError(err.message)}finally{setBusy(false)}
 }
 async function unlock(){
  setError('');setBusy(true);
  try{const parsed=validate(await decryptSaved(secret));onLoad(parsed);setSecret('');setState('loaded')}
  catch(err){setError(err.message)}finally{setBusy(false)}
 }
 async function forget(){
  setError('');setBusy(true);
  try{await removeSaved();onDeleted();setState('main')}catch(err){setError(err.message)}finally{setBusy(false)}
 }
 return <div className="pro-local-shade" onClick={onClose}><section className="pro-local-panel" role="dialog" aria-modal="true" aria-label="Private ONT CRM data" onClick={e=>e.stopPropagation()}>
  <div className="pro-local-header"><div><span className="pro-eyebrow">ON-DEVICE DATA</span><h2>Load the real ONT CRM.</h2></div><button onClick={onClose} aria-label="Close data manager">×</button></div>
  <p className="pro-local-description">The private export is read <strong>inside this browser</strong>. It is not sent to Render, GitHub or another server, and the original Google Sheet is never modified.</p>
  <div className="pro-local-status"><span className={hasLocal?'on':''}/><div><strong>{hasLocal?'Your real CRM data is loaded':'Currently viewing sample records'}</strong><small>{hasLocal?'The local file is active in this browser tab.':'Load the read-only JSON file exported from your spreadsheet.'}</small></div></div>
  <input ref={ref} type="file" hidden accept=".json,application/json" onChange={filePicked}/>
  {(state==='main'||state==='loaded'||state==='saved')&&<>
   <button className="pro-local-primary" disabled={busy} onClick={()=>{setError('');ref.current?.click()}}>{busy?'Reading file…':hasLocal?'Replace with updated private export':'Choose private CRM file'} <span>↗</span></button>
   {hasLocal&&<div className="pro-local-options"><button onClick={()=>setState('encrypt')}>Keep an encrypted copy on this phone</button><button onClick={()=>{onReset();setPayload(null);setState('main')}}>Return to fictional demo</button></div>}
   {savedAvailable&&<div className="pro-local-options"><button onClick={()=>{setState('unlock');setSecret('');setError('')}}>Unlock previously saved encrypted copy</button><button onClick={forget}>Delete saved copy from this device</button></div>}
  </>}
  {state==='encrypt'&&<form onSubmit={e=>{e.preventDefault();save()}} className="pro-local-form"><p>Optional: keep an <strong>AES-256-GCM encrypted</strong> copy in your phone’s browser. You’ll need this passphrase whenever you unlock it. If you lose it, re-import the original file.</p><label>New passphrase (12+ characters)<input type="password" autoComplete="new-password" value={secret} onChange={e=>setSecret(e.target.value)} required minLength={12}/></label><label>Confirm passphrase<input type="password" autoComplete="new-password" value={secret2} onChange={e=>setSecret2(e.target.value)} required minLength={12}/></label><button disabled={busy} className="pro-local-primary" type="submit">{busy?'Encrypting…':'Encrypt and save on this device'}</button><button type="button" className="pro-local-cancel" onClick={()=>setState('loaded')}>Cancel</button></form>}
  {state==='unlock'&&<form onSubmit={e=>{e.preventDefault();unlock()}} className="pro-local-form"><p>This copy is encrypted. Enter the passphrase you created on this phone to restore your records.</p><label>Device passphrase<input type="password" autoComplete="current-password" value={secret} onChange={e=>setSecret(e.target.value)} required/></label><button className="pro-local-primary" type="submit" disabled={busy}>{busy?'Unlocking…':'Unlock private CRM'}</button><button type="button" className="pro-local-cancel" onClick={()=>setState('main')}>Back</button></form>}
  {state==='saved'&&<div className="pro-local-success">Your private copy is encrypted and saved in this browser. It is not synced to Google Sheets or any server.</div>}
  {state==='loaded'&&<div className="pro-local-success">Loaded {name||'private CRM export'} successfully. Close this panel and use the full CRM with your actual records.</div>}
  {error&&<div className="pro-local-error" role="alert">{error}</div>}
  <div className="pro-local-foot">For automatic daily updates, the private server still needs a Google Sheets Viewer connection. This manual import is a point-in-time snapshot; new spreadsheet changes require importing a fresh file.</div>
 </section></div>;
}
