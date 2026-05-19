const express = require('express');
const router = express.Router();
const db = require('../db/db');
const { runNightlyPipeline } = require('../cron');
const { requestPipelineCancel } = require('../pipelineCancel');
const settings = require('../services/settings');

// GET /api/runs — get run history
router.get('/', (req, res) => {
  const runs = db.prepare(
    'SELECT * FROM research_runs ORDER BY ran_at DESC LIMIT 30'
  ).all();
  res.json({ runs });
});

// POST /api/runs/trigger — legacy pipeline (disabled unless ENABLE_LEGACY_PIPELINE=true)
router.post('/trigger', async (req, res) => {
  if (!settings.getBool('ENABLE_LEGACY_PIPELINE')) {
    return res.status(410).json({
      error: 'Legacy pipeline disabled. Use POST /api/mvp/runs/now or /api/mvp/runs/tonight',
    });
  }
  if (global.agentRunning) {
    return res.status(409).json({ error: 'Agent is already running' });
  }

  res.json({ success: true, message: 'Legacy agent run started.' });

  runNightlyPipeline().catch(err => {
    console.error('[Manual Run] Pipeline error:', err);
  });
});

// GET /api/runs/status — is the agent currently running?
router.get('/status', (req, res) => {
  res.json({ running: !!global.agentRunning });
});

// POST /api/runs/cancel — request graceful stop (checked between pipeline steps)
router.post('/cancel', (req, res) => {
  if (!global.agentRunning) {
    return res.json({ success: false, message: 'No pipeline is running.' });
  }
  requestPipelineCancel();
  res.json({
    success: true,
    message: 'Cancel requested. The run will stop after the current API call finishes.',
  });
});

module.exports = router;
