import React, { useEffect, useState } from 'react';
import { API_BASE } from '../config';

const FILTERS = ['', 'morning_report', 'shortlisted', 'approved', 'synced', 'already_in_crm', 'skipped'];

export default function LocalProspects() {
  const [filter, setFilter] = useState('');
  const [prospects, setProspects] = useState([]);

  useEffect(() => {
    const url = filter ? `${API_BASE}/mvp/prospects?status=${filter}` : `${API_BASE}/mvp/prospects?limit=200`;
    fetch(url).then(r => r.json()).then(d => setProspects(d.prospects));
  }, [filter]);

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#F5F5F5' }}>Local prospects</h1>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '16px 0' }}>
        {FILTERS.map(f => (
          <button key={f || 'all'} type="button" onClick={() => setFilter(f)} style={{
            fontSize: 12, padding: '6px 12px', borderRadius: 4, border: '1px solid #333',
            background: filter === f ? '#C9A84C' : '#111', color: filter === f ? '#0D0D0D' : '#888', cursor: 'pointer',
          }}>
            {f || 'all'}
          </button>
        ))}
      </div>
      <table style={{ width: '100%', fontSize: 12, color: '#ccc', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ color: '#666', textAlign: 'left' }}>
            <th style={{ padding: 8 }}>Name</th><th>Company</th><th>H</th><th>AI</th><th>Status</th><th>Query</th>
          </tr>
        </thead>
        <tbody>
          {prospects.map(p => (
            <tr key={p.id} style={{ borderTop: '1px solid #1a1a1a' }}>
              <td style={{ padding: 8 }}>{p.name}</td>
              <td>{p.company}</td>
              <td>{p.heuristic_score}</td>
              <td>{p.ai_score ?? '—'}</td>
              <td>{p.status}</td>
              <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.source_query}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
