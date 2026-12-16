# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

No single primary user: **each role's screens are designed for that role**, and no role's needs override another's by default (confirmed 2026-11-05). The roles, from the codebase and the MoH guideline:

- **Members of the public and health workers** reporting through the public form (`/add-alert`, alerts.health.go.ug): one report, often on a phone, often under stress, with no account.
- **Call-centre / hotline staff:** they log signals from the toll-free 0800-100-066 line and other channels into Raw Information. During outbreaks this runs 24/7.
- **District teams:** the DHO, DSFP and desk/field verifiers. They work the signal queues every day: triage, desk or field verification, risk assessment, feedback to the reporter. Each step runs against a deadline.
- **Regional teams (REOC / RPHEOC):** they own the signals in their region plus any extra districts assigned to them. They supervise districts and escalate High / Very High events to national.
- **National EOC / IES&PHE analysts and managers:** they watch the whole country through the dashboard, map, KPIs, regional performance reports, SpotReps and management decks.
- **Administrators:** they manage accounts, roles and permissions, dropdown lists, the EBS signal list and the health-facility register.
- **Partner systems:** EMS evacuation and the CPHL laboratory. They consume alerts through integrations, not through the UI.

## Product Purpose

alertsMIS carries an unverified health signal through Uganda's Event-Based Surveillance cycle: from report to triage, to verification as an event, to risk assessment, to a formal alert, and back to the reporter as feedback. Every step has a named owner and a clock from the *EBS Guidelines for Uganda* (MoH, IES&PHE, May 2026).

Success means:
- no signal is lost or left waiting unseen;
- each step happens inside its guideline deadline;
- the people accountable for a district, region or the nation can see where every signal stands, and can trust the numbers when they report up.

## Positioning

alertsMIS is the **Uganda Health Alert System (alerts.health.go.ug) in its own right**: a separate system, not a front end to ePHEM (confirmed 2026-11-05).

It brings these into one register and one pipeline:
- the public web form;
- hotline calls;
- the 6767 SMS / eIDSR feed;
- eCHIS VHT reports;
- Point-of-Entry screening.

Each signal states exactly one next step, and that step is enforced by the server. Reports, dashboard tiles and lists all read signals the same way, so a number someone clicks opens the matching list.

## Operating Context

- **Where it's used (confirmed):** desktops and laptops in EOCs and district offices, plus **phones in the field** during verification visits. Field connectivity is patchy.
- **Guideline clocks:**
  - report within 24h of detection;
  - triage within 24h of receipt;
  - verify within 12, 24 or 48h depending on triage priority;
  - risk assessment within 24h of verification.

  The UI shows overdue and SLA state against these clocks.
- **Pipeline stages** as staff name them:
  - Raw Information (intake);
  - the Signal Register's views: Untriaged, Triaged, Verified, Risk Assessed;
  - Alerts (signals that have finished the pipeline);
  - Discarded Events (discards recorded at the triage, desk or field level).
- **Identifiers:** staff quote signals by their **ALT code** (e.g. ALT19546), never by the database ID. Triage names the signal against the Annex I/II EBS signal list (e.g. CH1, FH5), and forwarding requires that code.
- **Geography:** region → district → division / subcounty → parish → village, plus the 16 health regions. The national facility register (`health_facilities`) holds about 8,700 rows.
- **Outputs people take away:**
  - SpotRep (DOCX, PDF, WhatsApp text);
  - Excel/CSV exports;
  - the regional/district performance report (PPT, PDF, Excel);
  - the management presentation deck (PPTX, PDF, Word);
  - per-signal PDF.

## Capabilities and Constraints

- **The guideline governs.** Where the product and *EBS Guidelines for Uganda* disagree, the guideline wins. Its vocabulary is a state machine:
  - raw information → **signal** → **event** (verified) → risk level → **alert**;
  - a rumour is a source, not a state.

  Condensed reference: `../uganda-ebs-operational-reference.md`, whose §12 logs points where the guideline contradicts itself.
- **Access is decided by the server.** Roles are admin-defined: about 33 permission codes, scoped national, region, or district. REOC scope is a region plus any extra districts assigned to it. The UI only hides what a role can't use; it never grants access.
- **Confidential signals** are visible only within their district (or to a named list of people). They still count in every total, and appear elsewhere as de-identified placeholders.
- **External feeds are read-only mirrors** (eIDSR / 6767, eCHIS, POE). They are never normalized, copied or shadowed. Reconciliation goes through read-only views.
- **Integrations:**
  - EMS evacuation webhook and partner pull feed (`docs/EMS_INTEGRATION.md`);
  - CPHL ALIS lab requests (`docs/LAB_INTEGRATION.md`).
- **Not built yet:**
  - CSV import (`/dashboard/upload` says so honestly; there is no import endpoint);
  - dark mode;
  - automatic sending of reporter feedback (the system records that feedback was given; it does not send it).
- **Undecided:**
  - whether the sidebar "Add Alert" should open the staff intake form (`/dashboard/add-alert`) instead of the public one;
  - several guideline ambiguities logged in the reference §12.

## Brand Commitments

- **Identity:** Ministry of Health Uganda. The coat-of-arms logo is `public/logo.png`.
  - Staff product name: "Uganda Health Alert Management System (alertsMIS)".
  - Public name: "Uganda Health Alert System".
- **Binding choices the user has made:**
  - the crimson brand colour for primary and next-step actions (a blue "action" colour was tried and reverted);
  - the POE frontend's typeface, copied exactly: the system font stack (`ui-sans-serif, system-ui, …`), with POE's text-input design (h-9, 6px radius, 3:1 field border, 2px focus outline). This replaced Public Sans on 2026-12-15 at the user's request, so the platforms match;
  - the black/yellow/red flag stripe on public headers;
  - the MoH-mock gradient KPI tiles on the dashboard.
- **Voice:** plain, operational English in the guideline's own terms (signal, event, triage, verification, risk assessment, alert, feedback). Controls name the step they take.

## Evidence on Hand

- **The guideline:** the condensed operational reference at `../uganda-ebs-operational-reference.md`.
- **Real operational data:** about 19,500 signals, 400+ accounts, and the facility and geography registers, in the local DB loaded from the production dump.
- **Integration contracts:** `docs/EMS_INTEGRATION.md` and `docs/LAB_INTEGRATION.md`.
- **Absent, so never fabricate:**
  - user testimonials;
  - adoption or usage metrics;
  - outcome claims (e.g. "outbreaks detected faster");
  - partner logos beyond MoH;
  - uptime or performance figures.

## Product Principles

1. **The guideline is the spec.** Steps, names, owners and clocks come from the MoH EBS guideline, not from what is convenient to build.
2. **One signal, one next step.** Every row says what the signal needs next. The UI never offers a move the pipeline would reject, and doesn't offer the same move twice.
3. **Every number reconciles.** Dashboard tiles, reports and lists share one reading of a signal. Clicking a count opens the list behind it, and the totals add up.
4. **Each role gets its own tool.** Screens serve the role that uses them, with no role treated as primary. Scope and confidentiality are enforced on the server, never left to the UI.
5. **Nothing silently disappears.** Discards, escalations, confidential placeholders and feed records stay recorded, countable and traceable through the audit trail.

## Accessibility & Inclusion

- **Standard:** WCAG 2.2 AA. Text and controls meet contrast minimums, everything works from the keyboard, focus is visible, and reduced motion is honoured.
- **Field use** on phones over patchy connections means layouts must work at about 390px wide, and screens must stay usable while data is slow or offline-adjacent.
- **Names and places are multilingual:** Luganda characters (ŋ), Arabic and Chinese names, and very long village names. These must render without breaking layout or reordering adjacent text.
