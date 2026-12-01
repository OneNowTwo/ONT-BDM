# ONT CRM — private relationship workspace (v1)

This branch introduces a **mobile-first, read-only ONT CRM interface** on the existing `ONT-BDM` Express + React/Vite application. It does **not** replace the live Google Sheet or copy sensitive customer data into GitHub.

## What works in this first version

- **Today:** ranks current job/quote reviews before contact-calendar reminders; a review date is not permission to email someone.
- **Contacts:** searchable master CRM with temperature, status, review dates and complete history drawer.
- **Agency partners:** browsable 50-agency research list, including decision-makers, research, priority, correspondence history and next action.
- **Pipeline:** secured and open sections stay distinct; values excluding GST are read directly from the live Sheet.
- **Private sign-in:** a server-side password check, short-lived HTTP-only SameSite cookie and API-level authentication. No client information is bundled into the frontend.
- **Manual refresh:** Sheet is read with a 60-second server cache. The interface is read-only: editing, sending emails, syncing LinkedIn and automatically assigning follow-up dates are intentionally **not** enabled.

## Set up locally or on Render

1. Use the `feature/ont-crm-platform-v1` branch, or merge after review and CI passes.
2. Supply **all three required private server environment variables**:
   - `CRM_DASHBOARD_PASSWORD`: a unique, long secret; never commit this.
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: service-account email with **Viewer** access to the ONT CRM Google Sheet.
   - `GOOGLE_PRIVATE_KEY`: service-account private key; ordinary PEM or escaped `\\n` format.
3. `GOOGLE_SHEETS_SPREADSHEET_ID` defaults to the existing ONT CRM Sheet ID (configurable in `.env`).
4. At the repository root, run `npm install` then `npm start`; the server serves a built client and API on port 3001. Alternatively run `npm run client` separately during development.
5. Visit the app, sign in and confirm that the same names, amounts and stages appear as in the live Google Sheet. The app has no fictional demo contacts.
6. Keep the Sheet as master until the workspace has passed accuracy, privacy and mobile checks. No data migration is required for v1.

## Security / rollout

**Do not expose this to the public without configuring the password and service-account permission.** The repository is public, but no customer information, passwords or key material are included in code. All `/api` endpoints except the public health check and session/login endpoints are now gated behind the authenticated cookie, including older agent routes. The legacy nightly-agent code remains in the repository; ensure its existing environment keys and scheduler are reviewed before deploying. This branch is not an unattended-send CRM.

The code should be reviewed in a pull request and tested in a staging deployment first. A configured password and service-account permissions cannot be verified from source code alone.

## Operating limitations

- Gmail correspondence still lives in Gmail. V1 surfaces the **human-verified notes already stored in the master CRM** rather than claiming a Gmail sync.
- LinkedIn acceptance is only as reliable as the source spreadsheet or a user-confirmed action; the app does not scrape LinkedIn.
- The `Jobs & Financials` range contains a recorded pipeline, including held opportunities and delivered work. It is **not** a probability-weighted sales forecast or cash-flow report.
- For v2, first validate the read-only view and then plan permissioned row updates, activity history, Gmail read-only sync, job-level profitability and accurate cash forecasting. Keep destructive edits and sending messages separate from general browsing.

## Legacy BDM agent

The older nightly lead research UI remains in `client/src/pages` and `server/routes`, but is not linked from the new workspace. Old APIs now require the same signed-in browser session. Review and disable automatic scheduled jobs in production if you no longer want the legacy agent active.

## Quality checks

Run `npm run build` and `npm run check` on the branch. On a test deployment: check password is mandatory, unauthenticated `/api/crm/snapshot` returns 401, authorized records match the Sheet, and a phone-sized viewport has usable navigation, lists and details.
