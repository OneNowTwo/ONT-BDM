# ONT CRM 2.0 — product & interface review
2 December 2026

## Research basis

This design is an application of official CRM interaction patterns, rather than a visual copy of Salesforce or HubSpot.

| Product | Current relevant pattern | What ONT has adopted | What ONT deliberately excludes |
| --- | --- | --- | --- |
| Salesforce Lightning Sales Console | Highlights panel, split-view list navigation, related lists, opportunity path, activity timeline | Compact record hero, high-priority data, linked companies/contacts/opportunities, record tabs, dated history | Licensing-style complexity, irrelevant sales objects, made-up stage probabilities |
| HubSpot CRM (2026 updated record layout) | Header + main workspace + right sidebar; About/Activities/Revenue, contact/deal association cards | Full two-column record workspace; Activities, Related, Notes and Overview tabs; universal search and filtered lists | Predictive AI panels without verified source, automatic email capture without Gmail authorisation |
| HubSpot index pages | Saved views, table/board modes, configurable filters, quick record preview | Scoped CRM record filters, agency and opportunity board/list toggles, mobile record pages | Generic mass-outreach bulk actions |
| Pipedrive | Few concrete deal stages, stage-specific cards, stale deal visibility | Distinct quote / client green-light / booked / delivered / delayed stages; visible aging/review information | "Rotting" warnings generated just because a relationship has not recently replied; fake probabilities |

Current official sources (checked 2 Dec 2026):
- https://help.salesforce.com/s/articleView?id=sf.console_lex_sales_intro.htm&language=en_US&type=5
- https://trailhead.salesforce.com/content/learn/modules/lex_salesforce_basics/lex_salesforce_basics_getting_started
- https://knowledge.hubspot.com/records/understand-the-default-record-layout
- https://knowledge.hubspot.com/records/view-and-filter-records
- https://knowledge.hubspot.com/records/create-and-manage-saved-views
- https://knowledge.hubspot.com/records/work-with-records-in-the-hubspot-mobile-app
- https://support.pipedrive.com/en/article/pipeline-view
- https://support.pipedrive.com/en/article/how-can-i-customize-my-pipeline-stages

## ONT-specific core product decision

One Now Two is **not** a SaaS sales team or retainer-led agency. Most production is commissioned by asset or campaign. The CRM therefore must optimise for:

1. Existing live project delivery and collections
2. Warm relationships that can generate **second standalone paid jobs**
3. Agency/direct production briefs and verified commercial conversations
4. Researched and contextual first outreach
5. Nurture with a genuine campaign trigger, not repeated scheduled cold calls

This is why an expired review date does not authorise email. We explicitly show **recorded evidence** and **inferred next review** separately.

## Sheet-to-CRM data contract

Authenticated preview reads **the existing ONT Sheet**, not new copied tables. As at 2 December:

| UI object | Live tab / range | Notes |
| --- | --- | --- |
| Contacts | `CRM!A1:L` | 507 populated name rows observed in range A1:L513; source BDM scorecard showed 508 historically. No record invented to reconcile counts. |
| Companies | Exact nonblank company-name grouping across CRM, Agency Partners and Jobs & Financials | Associations can be incomplete because company labels vary. Never silently merge related-sounding businesses. |
| Agencies | `Agency Partners!A7:T56` | 50 researched agency accounts, status from STAGE (column M), buyer/proof/next step preserved. |
| Opportunities & jobs | `Jobs & Financials!A1:J24` | Secured and open ranges remain distinct. No automated probability or margin calculation. |
| Activity | `BDM Metrics!A18:O260` | 154 visible logged BDM events as of this audit; NOT a full Gmail or LinkedIn activity import. |
| Commercial scorecard | `BDM Scorecard!A18:G23` | Five repeat-work examples and their actual milestones. |
| Financial KPIs | Job-row sums, in AUD ex GST | Secured/completed plus open/contingent; not cash in bank or expected revenue. |

The public static preview is built from a **synthetic, privacy-safe transformation** of the CRM's actual distribution and structure. Names, organisations, roles, contact details, free-text correspondence and project titles are replaced. It is intentionally not a publicly accessible dump of the real ONT client list.

## Navigation and record model

- **Today:** needs decision, production, relationship, review-date queues; current commercial KPIs, repeat-work insight and latest BDM events.
- **Contacts:** searchable/sortable contacts, tabs for Hot, Warm, due reviews and nurture; links to full record pages.
- **Companies:** generated relation-centric accounts linking contacts, jobs and agency entries where strings match exactly.
- **Agency partners:** progression Research → Introduced → Conversation → Brief / Quote → Commissioned; stage never promoted based solely on a reply.
- **Opportunities:** separate open vs secured, stages Quoted / decision → Go-ahead / scheduling → Booked / production → Delivered / approval, plus Held / delayed branch.
- **Activity history:** the BDM Metrics event log, with channel and outcomes preserved as source-reported flags, separate from CRM free-text notes.
- **Commercial insights:** outcome metrics and repeat-work scorecard, with explicit warnings about mixed tracking periods.
- **Record workspace:** Salesforce/HubSpot-style header, key highlights, Overview/Activity/Related/Notes tabs, sidebar context and safe contact actions.
- **Mobile:** persistent 5-way navigation, full-width search, touch-friendly records and bottom-sheet access to secondary sections.

## Interface identity from the real ONT website

Source is `OneNowTwo/onenowtow.com.au/client/src/index.css`, not generic CRM colour inspiration:

- Warm editorial page background `hsl(40 28% 97%)`
- Cream `hsl(40 30% 95%)`
- Navy `hsl(220 32% 24%)`
- Editorial headings `Cormorant Garamond`, functional copy `Inter`
- Light hairline borders, calm off-white surfaces, limited status-colour accents
- No dark black-and-gold dashboard and no novelty metrics or gradients

## Security and rollout

- The source repository is public. **No real contact details or client notes are committed.**
- Read-only Google Sheets API endpoint requires a private server-side Google service account with Viewer access.
- All API routes require authentication. Production needs `CRM_DASHBOARD_PASSWORD`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`.
- Legacy unattended pipeline actions and old write APIs are disabled in the CRM branch.
- The existing suspended Render service is **not** resumed or migrated as part of the design preview.
- Verify private credentials, accurate live data, mobile layouts and allowed actions before production rollout.

## Next investment, ordered by actual business utility

1. Verified live private deployment; confirm record counts, source data and company associations.
2. Permissioned write-back of **notes, last contact, follow-up decision and status**, with an immutable audit trail and anti-duplicate checks. Never write with ambiguous company or person mappings.
3. Read-only Gmail association, strictly respecting verified email addresses and user permission. Label a recorded Gmail message separately from manually entered CRM notes.
4. Job quote-to-invoice flow, receipts and direct costs to compute *real* profit and outstanding cash.
5. Repeat booking conversion, agency-commission cohorts and campaign-linked deal evidence.
6. Optional desktop split-view enhancement and custom saved filters once the mobile workflow proves useful.

## Acceptance checklist

- [x] Source-derived UX benchmark against Salesforce, HubSpot and Pipedrive
- [x] ONT website brand reference applied
- [x] Responsive multi-object navigation and full record pages
- [x] Account relationship aggregation from real Sheet source in private data API
- [x] Agency and deal board/list modes
- [x] Explicit BDM activity provenance
- [x] Public sample is anonymised and privacy-safe
- [ ] Private live deployment tested with real Viewer service account
- [ ] Source-backed edits and note logging
- [ ] Email association and banking reconciliation
- [ ] iOS browser/manual touch acceptance test
