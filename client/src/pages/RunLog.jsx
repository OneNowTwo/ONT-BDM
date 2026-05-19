import React, { useEffect, useState } from 'react';
import { API_BASE } from '../config';

const styles = {
  title: { fontSize: 24, fontWeight: 700, color: '#F5F5F5', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#555', marginBottom: 20 },
  card: { background: '#111', border: '1px solid #1e1e1e', borderRadius: 8, padding: '16px 20px', marginBottom: 10 },
  empty: { textAlign: 'center', color: '#444', padding: '60px 0' },
};

function formatDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function RunLog() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/mvp/runs`)
      .then(r => r.json())
      .then(({ runs: list }) => { setRuns(list); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 style={styles.title}>Run Log</h1>
      <p style={styles.subtitle}>MVP pipeline runs (raw targets saved immediately per query)</p>
      {loading && <p style={styles.empty}>Loading...</p>}
      {!loading && runs.length === 0 && <p style={styles.empty}>No runs yet.</p>}
      {runs.map(r => {
        let log = [];
        try { log = r.log_json ? JSON.parse(r.log_json) : []; } catch { /* */ }
        return (
          <div key={r.id} style={styles.card}>
            <div style={{ fontWeight: 600, color: '#F5F5F5' }}>
              {formatDateTime(r.started_at)} — {r.status} — {r.mode}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 8 }}>
              Stage: {r.current_stage || '—'} · Raw: {r.raw_targets_found} · Staged: {r.staged_prospects_created} ·
              Tokens: {r.actual_input_tokens}/{r.actual_output_tokens} · ~${((r.estimated_cost_cents || 0) / 100).toFixed(2)}
            </div>
            {r.error && <div style={{ color: '#f87171', fontSize: 12, marginTop: 8 }}>{r.error}</div>}
            {log.length > 0 && (
              <div style={{ fontSize: 11, color: '#555', marginTop: 8 }}>
                {log.slice(-5).map((e, i) => <div key={i}>{e.event}</div>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
