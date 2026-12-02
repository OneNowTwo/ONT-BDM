# ONT CRM — read-only live data and private-device snapshot

## Data contract (2 December 2026)

The existing ONT Google Sheet is the **only authoritative business record**. No code in this CRM writes to it. It is possible to use the platform in two different read-only modes:

### 1. Immediate private data on phone: local JSON import (works without Google credentials)

- A separate export of all 14 source tabs can be transformed into the private `ont-crm-private-readonly` JSON format v1.
- The export is delivered to the user as a **private ChatGPT attachment**; do not upload it to GitHub, Render static files, public websites or analytics.
- From the public UI demonstration, choose **Load real CRM** and select that JSON file from the phone's Files app.
- The browser validates the file structure, source tab count, contact IDs and secured/open job sums before rendering.
- Records are read in the current browser tab. The app makes **no upload request** containing imported data.
- Optionally choose **Keep an encrypted copy on this phone**. This encrypts the JSON using PBKDF2-SHA256 (260,000 iterations) and AES-256-GCM with an independent random salt/IV, and stores ciphertext in same-origin IndexedDB. The passphrase is not saved. The user unlocks it next time.
- Browser/private mode may clear storage; the original source export can always be imported again.
- **This is a point-in-time snapshot**, not live automatic sync. Re-export/re-import after business changes.

### 2. Automatic refresh (server behind authentication; not yet configured on Render)

`server/routes/crm.js` reads original sheets through the Google Sheets API with `https://www.googleapis.com/auth/spreadsheets.readonly` only:
- BDM SYSTEM, CRM, Agency Partners, LinkedIn Review, Follow-Ups, Hot Leads, Warm Leads, Old Flames, Jobs & Financials, MARTYN – CALL LIST, CRM Audit, BDM Metrics, CRM Rules, BDM Scorecard.
- 60-second server cache.
- Server access requires `CRM_DASHBOARD_PASSWORD` and Google service account Viewer access (`GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` configured only as private Render environment variables).
- Never expose the Sheet to `Anyone with the link`; share it only with that Viewer service account.
- Server APIs require a short-lived HTTP-only session cookie. Legacy write endpoints and scheduler are disabled in the CRM branch.
- Do not unsuspend the old ONT-BDM service just to test the UI; verify the credentials and permissions first.

## Source field provenance and date parsing

- Contacts: `CRM!A1:M513`, source row number is record ID. Source has 508 populated contact rows in the 2 Dec XLSX snapshot.
- Agencies: `Agency Partners!A7:T56`, preserve buyer, direct route, notes, proof, owner and outcome.
- Current opportunities: `Jobs & Financials` secured rows 7–13 and open rows 18–23; archived jobs 33–38 are a **separate section**.
- Financials: secured 26,545.00 AUD ex GST and open 41,222.73 AUD ex GST (total 67,767.73). The open value is not forecast cash.
- Event log: `BDM Metrics!A18:O172` contains 154 source events. This is not a full Gmail feed.
- Repeat-work: five entries under `BDM Scorecard!A19:G23`.
- The full original tab rows are preserved in **Source tabs**. Historical dates and lists are not automatic outreach instructions.
- Native XLSX Excel serial dates are normalised to Australian day/month/year for CRM, Old Flames and BDM Metrics. Other values remain source-derived.

## Privacy checklist

- [x] Public GitHub repositories contain only code and **fictional demo data**.
- [x] Real CRM is never compiled into JS bundles or public Render assets.
- [x] The local JSON importer uses the browser's File API and parses records in memory.
- [x] Optional encrypted IndexedDB vault requires passphrase entry.
- [x] Source workbook is not updated by read-only export, local import or server reader.
- [x] Live API uses readonly Google Sheets scope.
- [ ] Authenticated live Render deployment and Viewer credential connection must still be configured and tested.

## Verification before using for business decisions

Compare contact counts, secured and open sums, agency stages, older notes and a sample of job rows against the original spreadsheet. Some account joins use exact normalised company strings; unmatched aliases remain separate rather than silently merging people. Imported snapshots never overwrite the Sheet.
