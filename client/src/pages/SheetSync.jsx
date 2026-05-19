import React, { useEffect, useState } from 'react';
import { API_BASE } from '../config';

export default function SheetSync() {
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => fetch(`${API_BASE}/mvp/sheets/status`).then(r => r.json()).then(setStatus);
  useEffect(() => { load(); }, []);

  const syncApproved = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/mvp/sync/approved`, { method: 'POST' });
      setResult(await res.json());
      load();
    } finally { setBusy(false); }
  };

  const conn = status?.connection;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#F5F5F5' }}>ONT CRM Sync</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 20 }}>Google Sheet is your human-facing CRM. Sync is manual by default.</p>
      <div style={{ background: '#111', border: '1px solid #222', borderRadius: 8, padding: 20, marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: conn?.ok ? '#4ade80' : '#f87171' }}>
          {conn?.ok ? `Connected — ${conn.spreadsheetTitle}` : `Not connected: ${conn?.error || 'loading...'}`}
        </div>
        {status?.lastSync && (
          <div style={{ fontSize: 12, color: '#666', marginTop: 8 }}>
            Last sync: {status.lastSync.status} — {status.lastSync.message?.slice(0, 120)}
          </div>
        )}
      </div>
      <button type="button" disabled={busy} onClick={syncApproved} style={{ background: '#C9A84C', color: '#0D0D0D', border: 'none', padding: '10px 18px', borderRadius: 4, fontWeight: 700, cursor: 'pointer' }}>
        Sync approved prospects to Sheet
      </button>
      {result && (
        <pre style={{ marginTop: 16, fontSize: 12, color: '#aaa', background: '#0a0a0a', padding: 12, borderRadius: 6 }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}
