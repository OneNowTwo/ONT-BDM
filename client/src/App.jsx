import React,{useEffect} from 'react';
const DESTINATION='https://ont-crm-private-live.onrender.com';
export default function App(){
  useEffect(()=>{
    // Public demo endpoint now forwards to the real password-protected CRM.
    // Never include records or login credentials in this client bundle.
    window.location.replace(DESTINATION+window.location.pathname+window.location.search+window.location.hash);
  },[]);
  return <main style={{fontFamily:'Inter,system-ui,sans-serif',background:'#f8f6f1',color:'#293951',minHeight:'100vh',display:'grid',placeItems:'center',padding:24}}>
    <div style={{textAlign:'center'}}>
      <h1 style={{fontFamily:'Georgia,serif',fontSize:38,fontWeight:400}}>Opening your private ONT CRM.</h1>
      <p style={{fontSize:13}}>The public demo has been replaced with your secure real-data workspace.</p>
      <a href={DESTINATION} style={{fontSize:13,color:'#293951'}}>Continue to ONT CRM</a>
    </div>
  </main>;
}
