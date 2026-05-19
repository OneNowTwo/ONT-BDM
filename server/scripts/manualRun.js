require('dotenv').config();
const settings = require('../services/settings');
const { runMvpPipeline } = require('../pipeline/mvpPipeline');
const { runNightlyPipeline } = require('../cron');

const legacy = settings.getBool('ENABLE_LEGACY_PIPELINE');
console.log(`[Manual Run] Starting ${legacy ? 'legacy' : 'MVP'} pipeline...`);

const run = legacy ? runNightlyPipeline() : runMvpPipeline('now');

run
  .then(() => {
    console.log('[Manual Run] Pipeline complete.');
    process.exit(0);
  })
  .catch(err => {
    console.error('[Manual Run] Pipeline failed:', err);
    process.exit(1);
  });
