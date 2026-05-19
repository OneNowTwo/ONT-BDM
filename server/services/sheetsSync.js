require('dotenv').config();
const settings = require('./settings');

function getGoogle() {
  return require('googleapis').google;
}
const db = require('../db/db');
const { normLinkedIn, normEmail, duplicateKey, parseContactField } = require('../pipeline/normalize');

const EXPECTED_HEADERS = [
  'NAME',
  'COMPANY',
  'NICHE',
  'CONTACT (linkedin / email)',
  'STATUS',
  'LAST CONTACT DATE',
  'FOLLOW UP ON',
  'NOTES',
];

const SHEET_STATUSES = [
  'New',
  'Messaged',
  'Replied',
  'Call Booked',
  'Closed',
  'No Response',
  'Conversation',
];

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  let key = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !key) return null;
  key = key.replace(/\\n/g, '\n');
  const { google } = getGoogle();
  return new google.auth.JWT(email, null, key, [
    'https://www.googleapis.com/auth/spreadsheets',
  ]);
}

function getSpreadsheetId() {
  return settings.get('GOOGLE_SHEETS_SPREADSHEET_ID');
}

function getSheetName() {
  return settings.get('SHEET_NAME') || 'ONT CRM';
}

async function getSheetsClient() {
  const auth = getAuth();
  if (!auth) return null;
  return getGoogle().sheets({ version: 'v4', auth });
}

async function verifyConnection() {
  const sheets = await getSheetsClient();
  if (!sheets) {
    return { ok: false, error: 'Missing GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_PRIVATE_KEY' };
  }
  try {
    const meta = await sheets.spreadsheets.get({ spreadsheetId: getSpreadsheetId() });
    const title = meta.data.properties?.title;
    const sheet = meta.data.sheets?.find(s => s.properties?.title === getSheetName());
    if (!sheet) {
      return { ok: false, error: `Sheet "${getSheetName()}" not found in spreadsheet` };
    }
    return { ok: true, spreadsheetTitle: title, sheetName: getSheetName() };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function readHeaderRow() {
  const sheets = await getSheetsClient();
  if (!sheets) throw new Error('Google Sheets not configured');
  const range = `'${getSheetName()}'!A1:H1`;
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range,
  });
  return (res.data.values && res.data.values[0]) || [];
}

function headersMatch(headers) {
  const norm = headers.map(h => (h || '').trim().toUpperCase());
  return EXPECTED_HEADERS.every((exp, i) => norm[i] === exp.toUpperCase());
}

async function loadCrmRows() {
  const sheets = await getSheetsClient();
  if (!sheets) {
    return { rows: [], duplicateKeys: new Set(), rowByKey: new Map(), error: 'not_configured' };
  }

  const headers = await readHeaderRow();
  if (!headersMatch(headers)) {
    return {
      rows: [],
      duplicateKeys: new Set(),
      rowByKey: new Map(),
      error: 'header_mismatch',
      headers,
    };
  }

  const range = `'${getSheetName()}'!A2:H`;
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range,
  });
  const values = res.data.values || [];
  const rows = [];
  const duplicateKeys = new Set();
  const rowByKey = new Map();

  values.forEach((row, idx) => {
    const sheetRow = idx + 2;
    const name = row[0] || '';
    const company = row[1] || '';
    const contact = row[3] || '';
    const { linkedin_url, email } = parseContactField(contact);
    const key = duplicateKey(name, company, linkedin_url, email);
    const record = {
      sheetRow,
      name,
      company,
      niche: row[2] || '',
      contact,
      status: row[4] || 'New',
      lastContact: row[5] || '',
      followUpOn: row[6] || '',
      notes: row[7] || '',
    };
    rows.push(record);
    if (key) {
      duplicateKeys.add(key);
      rowByKey.set(key, record);
    }
  });

  return { rows, duplicateKeys, rowByKey, error: null };
}

function contactForSheet(prospect) {
  if (prospect.linkedin_url) return prospect.linkedin_url.split('?')[0];
  if (prospect.email) return prospect.email;
  return prospect.contact_url || '';
}

function notesForNewRow(prospect) {
  const parts = [];
  if (prospect.notes) parts.push(prospect.notes);
  if (prospect.suggested_angle) parts.push(`Angle: ${prospect.suggested_angle}`);
  if (prospect.email && prospect.linkedin_url) {
    parts.push(`Email: ${prospect.email}`);
  }
  if (prospect.source_url) parts.push(`Source: ${prospect.source_url}`);
  return parts.join(' ').slice(0, 900);
}

async function appendProspect(prospect) {
  const sheets = await getSheetsClient();
  if (!sheets) throw new Error('Google Sheets not configured');

  const row = [
    prospect.name || '',
    prospect.company || '',
    prospect.niche || 'Commercial Property',
    contactForSheet(prospect),
    'New',
    '',
    '',
    notesForNewRow(prospect),
  ];

  const res = await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `'${getSheetName()}'!A:H`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] },
  });

  const updatedRange = res.data.updates?.updatedRange || '';
  const rowMatch = updatedRange.match(/!A(\d+)/);
  const sheetRow = rowMatch ? parseInt(rowMatch[1], 10) : null;
  return sheetRow;
}

async function updateRowStatus(sheetRow, { status, lastContact, followUpOn, noteAppend }) {
  const sheets = await getSheetsClient();
  if (!sheets || !sheetRow) throw new Error('Cannot update sheet row');

  if (status) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `'${getSheetName()}'!E${sheetRow}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [[status]] },
    });
  }
  if (lastContact) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `'${getSheetName()}'!F${sheetRow}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [[lastContact]] },
    });
  }
  if (followUpOn !== undefined) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `'${getSheetName()}'!G${sheetRow}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [[followUpOn || '']] },
    });
  }
  if (noteAppend) {
    const existing = await sheets.spreadsheets.values.get({
      spreadsheetId: getSpreadsheetId(),
      range: `'${getSheetName()}'!H${sheetRow}`,
    });
    const prev = existing.data.values?.[0]?.[0] || '';
    const combined = prev ? `${prev}\n${noteAppend}` : noteAppend;
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `'${getSheetName()}'!H${sheetRow}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [[combined.slice(0, 900)]] },
    });
  }
}

function todayAU() {
  return new Date().toLocaleDateString('en-AU', {
    day: '2-digit', month: '2-digit', year: '2-digit',
  });
}

module.exports = {
  EXPECTED_HEADERS,
  SHEET_STATUSES,
  verifyConnection,
  loadCrmRows,
  appendProspect,
  updateRowStatus,
  todayAU,
  contactForSheet,
};
