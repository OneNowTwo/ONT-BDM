import React, { useEffect, useState } from 'react';
import { API_BASE } from '../config';

const btn = (primary) => ({
  fontSize: 13, fontWeight: 700, padding: '12px 20px', borderRadius: 6, border: 'none', cursor: 'pointer',
  background: primary ? '#C9A84C' : '#222', color: primary ? '#0D0D0D' : '#ccc', marginRight: 8,
});

export default function RunTonight() {
  const [run, setRun] = useState(null);
  const [running, setRunning] = useState(false);

  const load = async () => {
    try {
      const [cur, st] = await Promise.all([
        fetch(`${API_BASE}/mvp/runs/current`).then(r => r.json()),
        fetch(`${API_BASE}/mvp/runs/status`).then(r => r.json()),
      ]);
      setRun(cur.run);
      setRunning(st.running);
    } catch { /* */ }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  const start = async (path) => {
    await fetch(`${API_BASE}/mvp/runs/${path}`, { method: 'POST' });
    setRunning(true);
    load();
  };

  const cancel = async () => {
    await fetch(`${API_BASE}/mvp/runs/cancel`, { method: 'POST' });
    load();
  };

  const log = run?.log_json ? JSON.parse(run.log_json) : [];

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#F5F5F5', marginBottom: 8 }}>Run Tonight</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 24 }}>
        Cheap Google discovery → save raw targets → dedupe vs ONT CRM sheet → heuristic score → AI only on shortlist.
      </p>
      <div style={{ marginBottom: 24 }}>
        <button type="button" style={btn(true)} disabled={running} onClick={() => start('tonight')}>Run Tonight</button>
        <button type="button" style={btn(false)} disabled={running} onClick={() => start('now')}>Run Now</button>
        {running && <button type="button" style={btn(false)} onClick={cancel}>Cancel</button>}
      </div>
      {run && (
        <div style={{ background: '#111', border: '1px solid #222', borderRadius: 8, padding: 20 }}>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 12 }}>
            Status: <strong style={{ color: running ? '#f59e0b' : '#4ade80' }}>{run.status}</strong>
            {' · '}Stage: {run.current_stage || '—'}
          </div>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 13, color: '#aaa' }}>
            <span>Raw targets: {run.raw_targets_found ?? 0}</span>
            <span>Staged: {run.staged_prospects_created ?? 0}</span>
            <span>Synced: {run.prospects_synced ?? 0}</span>
            <span>Est. cost: {(run.estimated_cost_cents ?? 0) / 100} AUD (approx)</span>
            <span>Tokens in/out: {run.actual_input_tokens ?? 0} / {run.actual_output_tokens ?? 0}</span>
          </div>
          {run.error && <div style={{ color: '#f87171', marginTop: 12, fontSize: 12 }}>{run.error}</div>}
          {log.length > 0 && (
            <div style={{ marginTop: 16, fontSize: 11, color: '#555', maxHeight: 200, overflow: 'auto' }}>
              {log.slice(-12).map((e, i) => (
                <div key={i}>{e.at} — {e.event}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
