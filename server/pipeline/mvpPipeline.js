require('dotenv').config();
const db = require('../db/db');
const settings = require('../services/settings');
const sheetsSync = require('../services/sheetsSync');
const { runDiscovery } = require('./discovery');
const { scoreTarget } = require('./heuristicScore');
const { runAiForProspects } = require('./aiShortlist');
const { clearPipelineCancel, isPipelineCancelRequested } = require('../pipelineCancel');
const { duplicateKey } = require('./normalize');

function logEvent(runId, event, detail = {}) {
  const row = db.prepare('SELECT log_json FROM pipeline_runs WHERE id = ?').get(runId);
  const log = row?.log_json ? JSON.parse(row.log_json) : [];
  log.push({ at: new Date().toISOString(), event, ...detail });
  db.prepare('UPDATE pipeline_runs SET log_json = ? WHERE id = ?').run(JSON.stringify(log), runId);
}

function setStage(runId, stage) {
  db.prepare('UPDATE pipeline_runs SET current_stage = ? WHERE id = ?').run(stage, runId);
  console.log(`[MVP] Stage: ${stage}`);
}

function createBudget(runId) {
  const maxIn = settings.getInt('MAX_INPUT_TOKENS_PER_RUN', 50000);
  const maxOut = settings.getInt('MAX_OUTPUT_TOKENS_PER_RUN', 10000);
  const maxCost = settings.getInt('MAX_COST_CENTS_PER_RUN', 300);

  const totals = () => db.prepare(`
    SELECT actual_input_tokens, actual_output_tokens, estimated_cost_cents
    FROM pipeline_runs WHERE id = ?
  `).get(runId) || { actual_input_tokens: 0, actual_output_tokens: 0, estimated_cost_cents: 0 };

  return {
    isExceeded() {
      const t = totals();
      return t.actual_input_tokens >= maxIn
        || t.actual_output_tokens >= maxOut
        || t.estimated_cost_cents >= maxCost;
    },
    wouldExceed(addIn, addOut) {
      const t = totals();
      const estAddCost = Math.ceil((addIn / 1_000_000) * 100 + (addOut / 1_000_000) * 500);
      return (t.actual_input_tokens + addIn) > maxIn
        || (t.actual_output_tokens + addOut) > maxOut
        || (t.estimated_cost_cents + estAddCost) > maxCost;
    },
  };
}

function pauseRun(runId, reason) {
  db.prepare(`
    UPDATE pipeline_runs SET status = 'paused', error = ?, completed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(reason, runId);
  logEvent(runId, 'run_paused_budget', { reason });
}

async function runMvpPipeline(mode = 'tonight') {
  if (global.agentRunning) {
    console.log('[MVP] Pipeline already running');
    return null;
  }

  global.agentRunning = true;
  clearPipelineCancel();

  const insertRun = db.prepare(`
    INSERT INTO pipeline_runs (status, mode, current_stage)
    VALUES ('running', ?, 'start_run')
  `);
  const { lastInsertRowid: runId } = insertRun.run(mode);

  logEvent(runId, 'run_started', { mode });

  try {
    setStage(runId, 'load_existing_sheet_crm');
    logEvent(runId, 'sheet_loaded');
    const crm = await sheetsSync.loadCrmRows();
    if (crm.error === 'header_mismatch') {
      logEvent(runId, 'sheet_sync_failed', { error: 'header_mismatch', headers: crm.headers });
    } else if (crm.error === 'not_configured') {
      logEvent(runId, 'sheet_sync_failed', { error: 'not_configured' });
    } else {
      logEvent(runId, 'duplicate_index_created', { sheetRows: crm.rows.length });
    }

    const sheetDupKeys = crm.duplicateKeys || new Set();
    const localDupRows = db.prepare(`
      SELECT duplicate_key FROM pipeline_prospects WHERE duplicate_key IS NOT NULL AND duplicate_key != ''
    `).all();
    const localDupKeys = new Set(localDupRows.map(r => r.duplicate_key));

    if (isPipelineCancelRequested()) throw new Error('Cancelled');

    setStage(runId, 'discovery');
    logEvent(runId, 'discovery_started');
    const rawCount = await runDiscovery(runId, {
      maxTargets: settings.getInt('DAILY_MAX_RAW_TARGETS', 150),
    });
    logEvent(runId, 'raw_targets_saved', { count: rawCount });

    if (isPipelineCancelRequested()) throw new Error('Cancelled');

    setStage(runId, 'dedupe');
    logEvent(runId, 'dedupe_started');
    const rawTargets = db.prepare('SELECT * FROM raw_targets WHERE run_id = ?').all(runId);
    const maxShortlist = settings.getInt('DAILY_MAX_SHORTLISTED', 50);
    let staged = 0;
    let skippedDup = 0;

    const insertProspect = db.prepare(`
      INSERT INTO pipeline_prospects (
        run_id, name, company, niche, contact_url, linkedin_url, email,
        source_url, source_query, notes, heuristic_score, heuristic_reasons_json,
        status, duplicate_key, sheet_sync_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    setStage(runId, 'heuristic_score');
    for (const raw of rawTargets) {
      if (isPipelineCancelRequested() || staged >= maxShortlist) break;

      const { score, reasons, fields, dupKey, passes } = scoreTarget(raw, {
        sheetDupKeys,
        localDupKeys,
      });

      if (sheetDupKeys.has(dupKey) || localDupKeys.has(dupKey)) {
        skippedDup += 1;
        insertProspect.run(
          runId, fields.name, fields.company, fields.niche,
          fields.linkedin_url || raw.source_url,
          fields.linkedin_url || null, null,
          raw.source_url, raw.search_query, raw.snippet,
          score, JSON.stringify(reasons), 'already_in_crm', dupKey, 'skipped',
        );
        continue;
      }

      if (!passes) {
        insertProspect.run(
          runId, fields.name, fields.company, fields.niche,
          fields.linkedin_url || raw.source_url,
          fields.linkedin_url || null, null,
          raw.source_url, raw.search_query, raw.snippet,
          score, JSON.stringify(reasons), 'skipped', dupKey, 'pending',
        );
        continue;
      }

      localDupKeys.add(dupKey);
      insertProspect.run(
        runId, fields.name, fields.company, fields.niche,
        fields.linkedin_url || raw.source_url,
        fields.linkedin_url || null, null,
        raw.source_url, raw.search_query, raw.snippet,
        score, JSON.stringify(reasons), 'shortlisted', dupKey, 'pending',
      );
      staged += 1;
    }

    db.prepare('UPDATE pipeline_runs SET staged_prospects_created = ? WHERE id = ?').run(staged, runId);
    logEvent(runId, 'heuristic_scoring_complete', { staged, skippedDup });
    logEvent(runId, 'duplicates_skipped', { count: skippedDup });

    if (isPipelineCancelRequested()) throw new Error('Cancelled');

    const budget = createBudget(runId);
    if (budget.isExceeded()) {
      pauseRun(runId, 'Budget exceeded before AI stage');
      return runId;
    }

    setStage(runId, 'ai_shortlist');
    logEvent(runId, 'ai_shortlist_started');
    const toAi = db.prepare(`
      SELECT * FROM pipeline_prospects
      WHERE run_id = ? AND status = 'shortlisted'
      ORDER BY heuristic_score DESC
    `).all(runId);

    await runAiForProspects(runId, toAi, budget);
    logEvent(runId, 'ai_shortlist_complete');

    if (budget.isExceeded()) {
      pauseRun(runId, 'Budget exceeded after AI');
      return runId;
    }

    setStage(runId, 'generate_drafts');
    logEvent(runId, 'drafts_generated');

    setStage(runId, 'prepare_morning_report');
    const reportCount = db.prepare(`
      SELECT COUNT(*) as c FROM pipeline_prospects
      WHERE run_id = ? AND status = 'morning_report'
    `).get(runId).c;
    logEvent(runId, 'morning_report_ready', { count: reportCount });

    if (settings.getBool('AUTO_SYNC_APPROVED_PROSPECTS')) {
      setStage(runId, 'optional_sync_to_sheet');
      // sync only approved — none yet at end of run
    }

    db.prepare(`
      UPDATE pipeline_runs SET
        status = 'complete',
        current_stage = 'complete_run',
        completed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(runId);
    logEvent(runId, 'run_complete', { reportCount });

  } catch (err) {
    const msg = err.message || String(err);
    console.error('[MVP] Pipeline error:', msg);
    db.prepare(`
      UPDATE pipeline_runs SET status = 'failed', error = ?, completed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(msg, runId);
    logEvent(runId, 'run_failed', { error: msg });
  } finally {
    global.agentRunning = false;
  }

  return runId;
}

module.exports = { runMvpPipeline, logEvent, setStage };
