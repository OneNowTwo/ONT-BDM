// Encrypted local vault for an OPTIONAL device-only copy of the ONT CRM.
// Never sends, stores remotely, or logs plaintext CRM records.
const DB_NAME='ont-crm-device-vault-v1';
const STORE='encryptedSnapshots';
const RECORD='ont-private-snapshot';
const ITERATIONS=260000;
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB_NAME,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('Cannot open browser storage'));
 });
}
async function transaction(mode,fn){
 const db=await openDB();
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,mode);
   let answer;
   tx.oncomplete=()=>resolve(answer);
   tx.onerror=()=>reject(tx.error||new Error('Browser vault error'));
   try{const req=fn(tx.objectStore(STORE));req.onsuccess=()=>{answer=req.result};req.onerror=()=>reject(req.error)}catch(err){reject(err)}
  });
 }finally{db.close()}
}
const bytesToBase64=bytes=>{
 let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(binary);
};
const base64ToBytes=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
async function derive(pass,salt){
 if(!crypto?.subtle)throw new Error('This browser cannot encrypt private records securely.');
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function hasVault(){
 try{return !!(await transaction('readonly',store=>store.get(RECORD)))}catch{return false}
}
export async function encryptAndSave(input,password){
 if(String(password||'').length<12)throw new Error('Use at least 12 characters for the device password.');
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await derive(password,salt);
 const plaintext=new TextEncoder().encode(JSON.stringify(input));
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plaintext));
 const snapshot={format:'ont-crm-encrypted-local-v1',salt:bytesToBase64(salt),iv:bytesToBase64(iv),ciphertext:bytesToBase64(ciphertext),savedAt:new Date().toISOString()};
 await transaction('readwrite',store=>store.put(snapshot,RECORD));
 return snapshot.savedAt;
}
export async function decryptSaved(password){
 const saved=await transaction('readonly',store=>store.get(RECORD));
 if(!saved)throw new Error('No encrypted copy was saved on this device.');
 try{
  const key=await derive(password,base64ToBytes(saved.salt));
  const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:base64ToBytes(saved.iv)},key,base64ToBytes(saved.ciphertext));
  return JSON.parse(new TextDecoder().decode(decoded));
 }catch{throw new Error('Could not unlock the saved data. Check the passphrase.')}
}
export async function removeSaved(){await transaction('readwrite',store=>store.delete(RECORD))}
