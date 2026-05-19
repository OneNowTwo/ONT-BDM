require('dotenv').config();
const db = require('../db/db');
const { runActor } = require('../services/apify');
const { SEARCH_QUERIES } = require('./searchQueries');
const { isPipelineCancelRequested } = require('../pipelineCancel');
const settings = require('../services/settings');

const GOOGLE_SEARCH_ACTOR = 'apify/google-search-scraper';
const GAP_MS = 3000;

const insertRaw = db.prepare(`
  INSERT INTO raw_targets (run_id, source, source_url, search_query, title, snippet, raw_json, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, 'new')
`);

async function googleSearch(query, maxResults = 10) {
  if (!process.env.APIFY_API_TOKEN) {
    console.warn('[Discovery] No APIFY_API_TOKEN — skipping search');
    return [];
  }
  try {
    return await runActor(GOOGLE_SEARCH_ACTOR, {
      queries: query,
      maxPagesPerQuery: 1,
      resultsPerPage: maxResults,
    }, 90);
  } catch (err) {
    console.error(`[Discovery] Search failed for "${query}":`, err.message);
    return [];
  }
}

function extractTargetsFromResults(results, searchQuery) {
  const items = [];
  for (const row of results || []) {
    const url = row.url || row.link || '';
    const title = row.title || '';
    const snippet = row.description || row.snippet || '';
    if (!url) continue;

    const isLinkedIn = url.includes('linkedin.com/in/');
    items.push({
      source: isLinkedIn ? 'google_linkedin' : 'google',
      source_url: url,
      search_query: searchQuery,
      title,
      snippet,
      raw_json: JSON.stringify(row),
    });
  }
  return items;
}

/**
 * Run discovery — saves each raw target to SQLite immediately (crash-safe).
 */
async function runDiscovery(runId, { maxTargets, onSaved } = {}) {
  const limit = maxTargets || settings.getInt('DAILY_MAX_RAW_TARGETS', 150);
  let saved = 0;

  for (const query of SEARCH_QUERIES) {
    if (isPipelineCancelRequested()) break;
    if (saved >= limit) break;

    console.log(`[Discovery] Query: ${query}`);
    const results = await googleSearch(query, 12);
    const targets = extractTargetsFromResults(results, query);

    for (const t of targets) {
      if (isPipelineCancelRequested() || saved >= limit) break;
      insertRaw.run(
        runId,
        t.source,
        t.source_url,
        t.search_query,
        t.title,
        t.snippet,
        t.raw_json,
      );
      saved += 1;
      if (onSaved) onSaved(saved);
    }

    await new Promise(r => setTimeout(r, GAP_MS));
  }

  db.prepare('UPDATE pipeline_runs SET raw_targets_found = ? WHERE id = ?').run(saved, runId);
  return saved;
}

module.exports = { runDiscovery, SEARCH_QUERIES };
