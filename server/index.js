require('dotenv').config();
const express = require('express');
const path = require('path');


const app = express();
const PORT = process.env.PORT || 3001;

// Same-origin browser requests only. Never expose private CRM API via wildcard CORS.
// The dashboard uses HTTP-only authenticated sessions.
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use('/api', require('./middleware/crmAuth').guard);
const crmRouter = require('./routes/crm');
app.use('/api/crm', crmRouter);


// Private CRM-only release: legacy outreach, mail, scheduler, database and
// write-capable endpoints are NOT loaded. They cannot run or be invoked.

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Serve React client in production
const clientDist = path.join(__dirname, '../client/dist');
const fs = require('fs');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  const indexPath = path.join(clientDist, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send(`
      <html><body style="background:#0D0D0D;color:#F5F5F5;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;flex-direction:column;gap:12px">
        <div style="font-size:18px;font-weight:700;color:#C9A84C">One Now Two BDM</div>
        <div style="font-size:13px;color:#555">API running. Client build pending — check server logs.</div>
        <div style="font-size:12px;color:#333;margin-top:8px">GET /api/health to verify API</div>
      </body></html>
    `);
  }
});

app.listen(PORT, () => {
  console.log(`[Server] One Now Two BDM running on http://localhost:${PORT}`);
  console.log('[Server] Private CRM read-only mode; legacy agent is not loaded');
  crmRouter._verifySnapshot().then(counts => console.log('[CRM] Private sheet source verified: '+JSON.stringify(counts)))
    .catch(e => console.error('[CRM] Private sheet source could not be validated: '+e.message));
});

module.exports = app;
