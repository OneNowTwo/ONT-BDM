require('dotenv').config();
const db = require('../db/db');
const { claudeMessage, extractText } = require('../services/claude');
const settings = require('../services/settings');

const SYSTEM = `You score BDM prospects for One Now Two, a Sydney commercial property video production business.
Return ONLY valid JSON: { "prospects": [ ... ] }
Each item must match the input id and include:
ai_score (1-10), reasons (string array), suggested_angle, notes (concise for spreadsheet),
linkedin_dm (short, human, max 80 words), email (short, max 120 words).
Tone: simple, human, not salesy, Sydney business owner. No AI mentions.`;

function estimateCostCents(inputTokens, outputTokens) {
  // Haiku 4.5 rough list pricing (cents per 1M tokens)
  const inCost = (inputTokens / 1_000_000) * 100;
  const outCost = (outputTokens / 1_000_000) * 500;
  return Math.ceil(inCost + outCost);
}

function logUsage(runId, stage, model, usage) {
  const input = usage?.input_tokens || 0;
  const output = usage?.output_tokens || 0;
  const cents = estimateCostCents(input, output);
  db.prepare(`
    INSERT INTO ai_usage_log (run_id, stage, model, input_tokens, output_tokens, estimated_cost_cents)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(runId, stage, model, input, output, cents);

  db.prepare(`
    UPDATE pipeline_runs SET
      actual_input_tokens = COALESCE(actual_input_tokens, 0) + ?,
      actual_output_tokens = COALESCE(actual_output_tokens, 0) + ?,
      estimated_cost_cents = COALESCE(estimated_cost_cents, 0) + ?
    WHERE id = ?
  `).run(input, output, cents, runId);

  return { input, output, cents };
}

async function scoreAndDraftBatch(runId, prospects, budget) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('[AI] No ANTHROPIC_API_KEY — skipping AI stage');
    return prospects;
  }

  const model = settings.get('AI_MODEL');
  const payload = prospects.map(p => ({
    id: p.id,
    name: p.name,
    company: p.company,
    niche: p.niche,
    linkedin_url: p.linkedin_url,
    source_query: p.source_query,
    heuristic_score: p.heuristic_score,
    snippet: p.notes,
  }));

  const response = await claudeMessage({
    model,
    maxTokens: 4000,
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Score and draft outreach for these prospects (batch). Return JSON with key "prospects":\n${JSON.stringify(payload, null, 2)}`,
    }],
  });

  const usage = logUsage(runId, 'ai_shortlist', model, response.usage);
  if (budget && budget.wouldExceed(usage.input, usage.output)) {
    throw new Error('Budget exceeded during AI shortlist');
  }

  let parsed;
  try {
    const text = extractText(response);
    const clean = text.replace(/```json\n?|```\n?/g, '').trim();
    const match = clean.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(match ? match[0] : clean);
  } catch (err) {
    console.error('[AI] Parse error:', err.message);
    return prospects;
  }

  const byId = new Map((parsed.prospects || []).map(r => [r.id, r]));
  const update = db.prepare(`
    UPDATE pipeline_prospects SET
      ai_score = ?, ai_reasons_json = ?, suggested_angle = ?, notes = ?,
      suggested_linkedin_dm = ?, suggested_email = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  const minAi = settings.getInt('MIN_AI_SCORE', 7);
  for (const p of prospects) {
    const r = byId.get(p.id);
    if (!r) continue;
    const status = (r.ai_score || 0) >= minAi ? 'morning_report' : 'ai_rejected';
    update.run(
      r.ai_score,
      JSON.stringify(r.reasons || []),
      r.suggested_angle || null,
      r.notes || p.notes,
      r.linkedin_dm || null,
      r.email || null,
      status,
      p.id,
    );
  }

  return prospects;
}

async function runAiForProspects(runId, prospectRows, budget) {
  const batchSize = 5;
  const maxDrafted = settings.getInt('DAILY_MAX_DRAFTED', 10);
  const maxAi = settings.getInt('DAILY_MAX_AI_SCORED', 30);
  const sorted = [...prospectRows]
    .sort((a, b) => (b.heuristic_score || 0) - (a.heuristic_score || 0))
    .slice(0, maxAi);

  for (let i = 0; i < sorted.length && i < maxDrafted; i += batchSize) {
    const batch = sorted.slice(i, i + batchSize);
    await scoreAndDraftBatch(runId, batch, budget);
    await new Promise(r => setTimeout(r, 1500));
  }
}

module.exports = { runAiForProspects, logUsage, estimateCostCents };
