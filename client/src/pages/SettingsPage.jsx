import React, { useEffect, useState } from 'react';
import { API_BASE } from '../config';

const KEYS = [
  'DAILY_MAX_RAW_TARGETS', 'DAILY_MAX_SHORTLISTED', 'DAILY_MAX_AI_SCORED', 'DAILY_MAX_DRAFTED',
  'DAILY_MAX_SYNCED_TO_SHEET', 'MIN_HEURISTIC_SCORE', 'MIN_AI_SCORE', 'MAX_COST_CENTS_PER_RUN',
  'AUTO_SYNC_APPROVED_PROSPECTS', 'GOOGLE_SHEETS_SPREADSHEET_ID',
];

export default function SettingsPage() {
  const [settings, setSettings] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mvp/settings`).then(r => r.json()).then(setSettings);
  }, []);

  const save = async () => {
    await fetch(`${API_BASE}/mvp/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#F5F5F5' }}>Settings</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 20 }}>Budget limits and sync behaviour.</p>
      {KEYS.map(key => (
        <div key={key} style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 11, color: '#888', display: 'block' }}>{key}</label>
          <input
            value={settings[key] ?? ''}
            onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
            style={{ width: '100%', maxWidth: 400, marginTop: 4, padding: 8, background: '#111', border: '1px solid #333', color: '#eee', borderRadius: 4 }}
          />
        </div>
      ))}
      <button type="button" onClick={save} style={{ background: '#C9A84C', color: '#0D0D0D', border: 'none', padding: '10px 18px', borderRadius: 4, fontWeight: 700, marginTop: 12 }}>
        Save
      </button>
      {saved && <span style={{ marginLeft: 12, color: '#4ade80', fontSize: 12 }}>Saved</span>}
    </div>
  );
}
