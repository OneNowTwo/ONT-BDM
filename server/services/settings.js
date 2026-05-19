require('dotenv').config();
const db = require('../db/db');

const DEFAULTS = {
  GOOGLE_SHEETS_SPREADSHEET_ID: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || '1c7Z5RujELg_R1SmQSLlNKBnabdM5LTrZOn8Fa8BA7uw',
  SHEET_NAME: 'ONT CRM',
  DAILY_MAX_RAW_TARGETS: '150',
  DAILY_MAX_SHORTLISTED: '50',
  DAILY_MAX_AI_SCORED: '30',
  DAILY_MAX_DRAFTED: '10',
  DAILY_MAX_SYNCED_TO_SHEET: '20',
  MIN_HEURISTIC_SCORE: '5',
  MIN_AI_SCORE: '7',
  MAX_INPUT_TOKENS_PER_RUN: '50000',
  MAX_OUTPUT_TOKENS_PER_RUN: '10000',
  MAX_COST_CENTS_PER_RUN: '300',
  AUTO_SYNC_APPROVED_PROSPECTS: 'false',
  SEARCH_LOCATION_FOCUS: 'Sydney, NSW',
  TARGET_SECTOR_KEYWORDS: 'commercial property,industrial,logistics,office leasing,retail leasing,commercial sales',
  ENABLE_LEGACY_PIPELINE: 'false',
  AI_MODEL: process.env.AI_MODEL || 'claude-haiku-4-5-20251001',
};

function seedDefaults() {
  const insert = db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO NOTHING
  `);
  for (const [key, value] of Object.entries(DEFAULTS)) {
    insert.run(key, String(value));
  }
}

function get(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  if (row) return row.value;
  return DEFAULTS[key] ?? null;
}

function getInt(key, fallback = 0) {
  const v = parseInt(get(key), 10);
  return Number.isFinite(v) ? v : fallback;
}

function getBool(key) {
  return get(key) === 'true' || get(key) === '1';
}

function set(key, value) {
  db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, String(value));
}

function getAll() {
  seedDefaults();
  const rows = db.prepare('SELECT key, value FROM settings ORDER BY key').all();
  const out = { ...DEFAULTS };
  rows.forEach(r => { out[r.key] = r.value; });
  return out;
}

seedDefaults();

module.exports = { get, getInt, getBool, set, getAll, DEFAULTS };
