-- MVP pipeline tables (local-first BDM). Legacy tables remain in schema.sql.

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT DEFAULT 'running',
  mode TEXT DEFAULT 'tonight',
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME,
  current_stage TEXT,
  error TEXT,
  raw_targets_found INTEGER DEFAULT 0,
  staged_prospects_created INTEGER DEFAULT 0,
  prospects_synced INTEGER DEFAULT 0,
  estimated_cost_cents INTEGER DEFAULT 0,
  actual_input_tokens INTEGER DEFAULT 0,
  actual_output_tokens INTEGER DEFAULT 0,
  log_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS raw_targets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER NOT NULL,
  source TEXT,
  source_url TEXT,
  search_query TEXT,
  title TEXT,
  snippet TEXT,
  raw_json TEXT,
  status TEXT DEFAULT 'new',
  discovered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (run_id) REFERENCES pipeline_runs(id)
);

CREATE TABLE IF NOT EXISTS pipeline_prospects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER,
  name TEXT,
  company TEXT,
  niche TEXT,
  contact_url TEXT,
  email TEXT,
  linkedin_url TEXT,
  website_url TEXT,
  source_url TEXT,
  source_query TEXT,
  notes TEXT,
  heuristic_score INTEGER DEFAULT 0,
  heuristic_reasons_json TEXT,
  ai_score INTEGER,
  ai_reasons_json TEXT,
  suggested_angle TEXT,
  suggested_linkedin_dm TEXT,
  suggested_email TEXT,
  status TEXT DEFAULT 'new',
  sheet_row_number INTEGER,
  sheet_sync_status TEXT DEFAULT 'pending',
  follow_up_on TEXT,
  duplicate_key TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (run_id) REFERENCES pipeline_runs(id)
);

CREATE TABLE IF NOT EXISTS outreach_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prospect_id INTEGER NOT NULL,
  action_type TEXT,
  status_value TEXT,
  action_date TEXT,
  follow_up_on TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (prospect_id) REFERENCES pipeline_prospects(id)
);

CREATE TABLE IF NOT EXISTS ai_usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER,
  stage TEXT,
  model TEXT,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  estimated_cost_cents INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (run_id) REFERENCES pipeline_runs(id)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sheet_sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER,
  sync_type TEXT,
  status TEXT,
  message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (run_id) REFERENCES pipeline_runs(id)
);

CREATE INDEX IF NOT EXISTS idx_raw_targets_run ON raw_targets(run_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_prospects_run ON pipeline_prospects(run_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_prospects_status ON pipeline_prospects(status);
CREATE INDEX IF NOT EXISTS idx_pipeline_prospects_dup ON pipeline_prospects(duplicate_key);
