const express = require('express');
const router = express.Router();
const db = require('../db/db');
const settings = require('../services/settings');
const sheetsSync = require('../services/sheetsSync');
const { runMvpPipeline } = require('../pipeline/mvpPipeline');
const { requestPipelineCancel, isPipelineCancelRequested } = require('../pipelineCancel');

// GET /api/mvp/runs — pipeline run history
router.get('/runs', (req, res) => {
  const runs = db.prepare('SELECT * FROM pipeline_runs ORDER BY id DESC LIMIT 30').all();
  res.json({ runs });
});

// GET /api/mvp/runs/current — active or latest run status
router.get('/runs/current', (req, res) => {
  const running = db.prepare(`
    SELECT * FROM pipeline_runs WHERE status = 'running' ORDER BY id DESC LIMIT 1
  `).get();
  if (running) {
    return res.json({ run: running, active: true });
  }
  const latest = db.prepare('SELECT * FROM pipeline_runs ORDER BY id DESC LIMIT 1').get();
  res.json({ run: latest || null, active: false });
});

// POST /api/mvp/runs/tonight — Run Tonight
router.post('/runs/tonight', (req, res) => {
  if (global.agentRunning) {
    return res.status(409).json({ error: 'A run is already in progress' });
  }
  res.json({ success: true, message: 'Run Tonight started' });
  runMvpPipeline('tonight').catch(err => console.error('[MVP]', err));
});

// POST /api/mvp/runs/now — Run Now
router.post('/runs/now', (req, res) => {
  if (global.agentRunning) {
    return res.status(409).json({ error: 'A run is already in progress' });
  }
  res.json({ success: true, message: 'Run started' });
  runMvpPipeline('now').catch(err => console.error('[MVP]', err));
});

// POST /api/mvp/runs/cancel
router.post('/runs/cancel', (req, res) => {
  if (!global.agentRunning) {
    return res.json({ success: false, message: 'No run in progress' });
  }
  requestPipelineCancel();
  res.json({ success: true, message: 'Cancel requested' });
});

// GET /api/mvp/runs/status
router.get('/runs/status', (req, res) => {
  res.json({ running: !!global.agentRunning, cancelRequested: isPipelineCancelRequested() });
});

// GET /api/mvp/morning-report
router.get('/morning-report', (req, res) => {
  const prospects = db.prepare(`
    SELECT * FROM pipeline_prospects
    WHERE status = 'morning_report'
    ORDER BY ai_score DESC, heuristic_score DESC
    LIMIT 20
  `).all();
  res.json({ prospects });
});

// GET /api/mvp/prospects
router.get('/prospects', (req, res) => {
  const { status, q, limit = 100 } = req.query;
  let sql = 'SELECT * FROM pipeline_prospects WHERE 1=1';
  const params = [];
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (q) {
    sql += ' AND (name LIKE ? OR company LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY updated_at DESC LIMIT ?';
  params.push(Number(limit));
  const prospects = db.prepare(sql).all(...params);
  res.json({ prospects });
});

// GET /api/mvp/prospects/:id
router.get('/prospects/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

// PATCH /api/mvp/prospects/:id
router.patch('/prospects/:id', (req, res) => {
  const allowed = [
    'status', 'notes', 'suggested_linkedin_dm', 'suggested_email',
    'suggested_angle', 'sheet_sync_status',
  ];
  const updates = [];
  const params = [];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates.push(`${key} = ?`);
      params.push(req.body[key]);
    }
  }
  if (updates.length === 0) return res.status(400).json({ error: 'No updates' });
  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(req.params.id);
  db.prepare(`UPDATE pipeline_prospects SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  res.json(db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id));
});

// POST /api/mvp/prospects/:id/approve — mark approved (sync separately)
router.post('/prospects/:id/approve', (req, res) => {
  db.prepare(`
    UPDATE pipeline_prospects SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(req.params.id);
  const p = db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id);
  if (settings.getBool('AUTO_SYNC_APPROVED_PROSPECTS')) {
  }
  res.json(p);
});

// POST /api/mvp/prospects/:id/skip
router.post('/prospects/:id/skip', (req, res) => {
  db.prepare(`
    UPDATE pipeline_prospects SET status = 'skipped', updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(req.params.id);
  res.json(db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id));
});

// POST /api/mvp/prospects/:id/not-useful
router.post('/prospects/:id/not-useful', (req, res) => {
  db.prepare(`
    UPDATE pipeline_prospects SET status = 'not_useful', updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(req.params.id);
  res.json(db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id));
});

// POST /api/mvp/prospects/:id/action — CRM status + sheet update
router.post('/prospects/:id/action', async (req, res) => {
  const { statusValue, followUpOn, notes } = req.body;
  if (!sheetsSync.SHEET_STATUSES.includes(statusValue)) {
    return res.status(400).json({ error: 'Invalid status', allowed: sheetsSync.SHEET_STATUSES });
  }

  const prospect = db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id);
  if (!prospect) return res.status(404).json({ error: 'Not found' });

  const today = sheetsSync.todayAU();
  const noteLine = `${today}: Marked as ${statusValue} from dashboard.${notes ? ` ${notes}` : ''}`;

  db.prepare(`
    INSERT INTO outreach_actions (prospect_id, action_type, status_value, action_date, follow_up_on, notes)
    VALUES (?, 'status_update', ?, ?, ?, ?)
  `).run(req.params.id, statusValue, today, followUpOn || null, notes || null);

  const localStatus = statusValue.toLowerCase().replace(/\s+/g, '_');
  db.prepare(`
    UPDATE pipeline_prospects SET status = ?, follow_up_on = COALESCE(?, follow_up_on),
    updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(localStatus, followUpOn || null, req.params.id);

  let sheetError = null;
  if (prospect.sheet_row_number) {
    try {
      await sheetsSync.updateRowStatus(prospect.sheet_row_number, {
        status: statusValue,
        lastContact: today,
        followUpOn: followUpOn,
        noteAppend: noteLine,
      });
    } catch (err) {
      sheetError = err.message;
    }
  }

  res.json({
    prospect: db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id),
    sheetError,
  });
});

// POST /api/mvp/sync/approved — sync approved prospects to sheet
router.post('/sync/approved', async (req, res) => {
  const maxSync = settings.getInt('DAILY_MAX_SYNCED_TO_SHEET', 20);
  const crm = await sheetsSync.loadCrmRows();
  if (crm.error) {
    return res.status(400).json({ error: crm.error, headers: crm.headers });
  }

  const approved = db.prepare(`
    SELECT * FROM pipeline_prospects
    WHERE status = 'approved' AND sheet_sync_status != 'synced'
    ORDER BY ai_score DESC
    LIMIT ?
  `).all(maxSync);

  const results = { synced: 0, skipped: 0, errors: [] };

  for (const p of approved) {
    const key = p.duplicate_key;
    if (key && crm.duplicateKeys.has(key)) {
      const existing = crm.rowByKey.get(key);
      db.prepare(`
        UPDATE pipeline_prospects SET status = 'already_in_crm', sheet_row_number = ?,
        sheet_sync_status = 'skipped', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(existing?.sheetRow || null, p.id);
      results.skipped += 1;
      continue;
    }

    try {
      const sheetRow = await sheetsSync.appendProspect(p);
      db.prepare(`
        UPDATE pipeline_prospects SET sheet_row_number = ?, sheet_sync_status = 'synced',
        status = 'synced', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(sheetRow, p.id);
      if (key) crm.duplicateKeys.add(key);
      results.synced += 1;
    } catch (err) {
      results.errors.push({ id: p.id, error: err.message });
      db.prepare(`
        UPDATE pipeline_prospects SET sheet_sync_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(p.id);
    }
  }

  db.prepare(`
    INSERT INTO sheet_sync_log (sync_type, status, message)
    VALUES ('approved_batch', ?, ?)
  `).run(
    results.errors.length ? 'partial' : 'ok',
    JSON.stringify(results),
  );

  res.json(results);
});

// POST /api/mvp/sync/retry/:id
router.post('/sync/retry/:id', async (req, res) => {
  const p = db.prepare('SELECT * FROM pipeline_prospects WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  const crm = await sheetsSync.loadCrmRows();
  if (crm.error) return res.status(400).json({ error: crm.error });

  if (p.duplicate_key && crm.duplicateKeys.has(p.duplicate_key)) {
    return res.status(409).json({ error: 'Duplicate already in CRM' });
  }

  try {
    const sheetRow = await sheetsSync.appendProspect(p);
    db.prepare(`
      UPDATE pipeline_prospects SET sheet_row_number = ?, sheet_sync_status = 'synced',
      status = 'synced', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(sheetRow, p.id);
    res.json({ success: true, sheetRow });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/mvp/sheets/status
router.get('/sheets/status', async (req, res) => {
  const verify = await sheetsSync.verifyConnection();
  const lastLog = db.prepare('SELECT * FROM sheet_sync_log ORDER BY id DESC LIMIT 1').get();
  res.json({ connection: verify, lastSync: lastLog });
});

// GET /api/mvp/settings
router.get('/settings', (req, res) => {
  res.json(settings.getAll());
});

// PUT /api/mvp/settings
router.put('/settings', (req, res) => {
  for (const [key, value] of Object.entries(req.body)) {
    settings.set(key, value);
  }
  res.json(settings.getAll());
});

// GET /api/mvp/followups
router.get('/followups', (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, oa.follow_up_on, oa.status_value as last_status
    FROM pipeline_prospects p
    INNER JOIN outreach_actions oa ON oa.prospect_id = p.id
    WHERE oa.follow_up_on IS NOT NULL AND oa.follow_up_on != ''
    ORDER BY oa.follow_up_on ASC
  `).all();
  const today = new Date().toISOString().slice(0, 10);
  const due = rows.filter(r => (r.follow_up_on || '') <= today);
  res.json({ followups: due, all: rows });
});

module.exports = router;
