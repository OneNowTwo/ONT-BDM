import React, { useState } from 'react';
import { API_BASE } from '../config';

const S = {
  card: { background: '#111', border: '1px solid #1e1e1e', borderRadius: 8, marginBottom: 12, padding: 16 },
  name: { fontSize: 15, fontWeight: 700, color: '#F5F5F5' },
  meta: { fontSize: 13, color: '#aaa', marginTop: 4 },
  label: { fontSize: 10, color: '#555', marginTop: 10, textTransform: 'uppercase' },
  text: { fontSize: 13, color: '#ccc', lineHeight: 1.5, marginTop: 4 },
  draft: { background: '#0a0a0a', border: '1px solid #222', borderRadius: 6, padding: 10, fontSize: 12, color: '#bbb', marginTop: 4 },
  row: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 },
  btn: { fontSize: 12, fontWeight: 600, padding: '8px 12px', borderRadius: 4, border: 'none', cursor: 'pointer' },
};

export default function MvpProspectCard({ prospect, onChange }) {
  const [busy, setBusy] = useState(false);
  const act = async (path) => {
    setBusy(true);
    try {
      await fetch(`${API_BASE}/mvp/prospects/${prospect.id}${path}`, { method: 'POST' });
      if (path === '/approve') await fetch(`${API_BASE}/mvp/sync/approved`, { method: 'POST' });
      onChange?.();
    } finally { setBusy(false); }
  };
  const copy = (t) => t && navigator.clipboard.writeText(t);
  let reasons = [];
  try { reasons = JSON.parse(prospect.ai_reasons_json || prospect.heuristic_reasons_json || '[]'); } catch { /* */ }
  return (
    <div style={S.card}>
      <div style={S.name}>{prospect.name}</div>
      <div style={S.meta}>{[prospect.niche, prospect.company].filter(Boolean).join(' · ')}</div>
      <div style={{ fontSize: 11, color: '#C9A84C', marginTop: 6 }}>H {prospect.heuristic_score} / AI {prospect.ai_score || '—'}</div>
      {prospect.source_query && <><div style={S.label}>Research log</div><div style={S.text}>{prospect.source_query}</div></>}
      {prospect.suggested_angle && <><div style={S.label}>Angle</div><div style={S.text}>{prospect.suggested_angle}</div></>}
      {reasons.length > 0 && <><div style={S.label}>Why</div><div style={S.text}>{reasons.join(' · ')}</div></>}
      {prospect.suggested_linkedin_dm && <><div style={S.label}>LinkedIn DM</div><div style={S.draft}>{prospect.suggested_linkedin_dm}</div></>}
      {prospect.suggested_email && <><div style={S.label}>Email</div><div style={S.draft}>{prospect.suggested_email}</div></>}
      <div style={S.row}>
        <button type="button" style={{ ...S.btn, background: '#C9A84C', color: '#0D0D0D' }} disabled={busy} onClick={() => act('/approve')}>Approve + Sync</button>
        <button type="button" style={{ ...S.btn, background: '#333', color: '#eee' }} onClick={() => copy(prospect.suggested_linkedin_dm)}>Copy DM</button>
        <button type="button" style={{ ...S.btn, background: '#333', color: '#eee' }} onClick={() => copy(prospect.suggested_email)}>Copy Email</button>
        <button type="button" style={{ ...S.btn, background: '#333', color: '#eee' }} disabled={busy} onClick={() => act('/skip')}>Skip</button>
      </div>
    </div>
  );
}
