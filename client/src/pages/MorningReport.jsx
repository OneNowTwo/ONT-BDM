import React, { useEffect, useState } from 'react';
import { API_BASE } from '../config';
import MvpProspectCard from '../components/MvpProspectCard';

export default function MorningReport() {
  const [prospects, setProspects] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/mvp/morning-report`);
      const { prospects: p } = await res.json();
      setProspects(p);
    } catch { /* */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const today = new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#F5F5F5' }}>Morning Report</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 24 }}>{today} — {prospects.length} qualified prospect(s)</p>
      {loading && <p style={{ color: '#555' }}>Loading...</p>}
      {!loading && prospects.length === 0 && (
        <p style={{ color: '#555' }}>No prospects in morning report. Run Tonight first, or check Local DB for staged rows.</p>
      )}
      {prospects.map(p => (
        <MvpProspectCard key={p.id} prospect={p} onChange={load} />
      ))}
    </div>
  );
}
