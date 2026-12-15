# Plan: Nasdaq overnight operations handoff board

Build Lab, Team 2 (Ryan Baker, Johannes Roecher, Kelly Hall, Stu Ritchie). Due 3:15 PM.

## Target user and problem

A Nasdaq market-operations analyst working one shift of the 23/5 day. Under 23/5 the market only stops for one hour (8–9 PM ET), so problems carry across Night, Pre-market, Regular and After-hours shifts. The analyst needs one place to see what is open, what the last shift said, and what must happen during the daily pause.

## Product goal

A single-page board on synthetic data with a live session banner, an open issues table, a shift handoff log and the daily pause checklist, hosted on a live Devin Apps URL.

## Definition of done

- The four tickets below are merged through reviewed pull requests.
- Every PR has a plain-English summary, a screenshot and a note on how it was tested.
- `npm test` and `npm run build` pass on `main`.
- The live URL loads and a teammate has clicked through every panel.

## Already in the starter (main)

- Session schedule (`src/data/sessions.ts`): Night 9 PM–4 AM, Pre-market 4–9:30 AM, Regular 9:30 AM–4 PM, After-hours 4–8 PM ET, pause 8–9 PM.
- Synthetic issues, handoffs and pause checklist (`src/data/seed.ts`), saved in the browser with a "Reset demo data" link.
- Live session banner, open issues table, shift handoff form and feed, daily pause checklist.

## Tickets (one owner, one PR each)

| # | Ticket | Acceptance criteria | Owner | Reviewer |
|---|---|---|---|---|
| 1 | Issue remediation | Every open issue has a step-by-step runbook, a fix target by severity, escalation and a timeline; it can only be resolved once every step is done, and resolving logs to the handoff feed | Kelly Hall | TBD |
| 2 | Log a new issue | Form to add an issue with title, session, severity and owner; it appears in the table and the counts update | TBD | TBD |
| 3 | Filters | Filter the issues table by session, severity and owner; counts above the table follow the filter | TBD | TBD |
| 4 | Shift report + deploy | "Copy shift report" button that builds a plain-text summary of open issues and the last handoff; deploy `main` with Devin Apps and add the URL to the README | TBD | TBD |

Tickets 1, 2 and 4 are independent. Ticket 3 touches the table, so merge it after ticket 1 or rebase on it.

## Starter prompts for Devin

- Plan: "Read PLAN.md in the repo and propose how to implement ticket N. Wait for my OK."
- Build: "Implement ticket N from PLAN.md. Open a PR with a screenshot, a plain-English summary and how you tested it."
- Iterate: "Address the review comments on PR #X."

## Risks

- Merge conflicts in `src/App.tsx`: put new panels in their own file under `src/components/` and only add one line to `App.tsx`.
- Scope creep: no backend, no real market data, no logins.

## Out of scope

Real Nasdaq data, authentication, a database, mobile layouts beyond basic responsiveness.
