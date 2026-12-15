# Plan: Nasdaq overnight activity dashboard

Build Lab, Team 2 (Ryan Baker, Johannes Roecher, Kelly Hall, Stu Ritchie). Due 3:15 PM.

## Target user and problem

A Nasdaq business or market-operations lead who needs to see how much trading now happens outside regular hours under 23/5, who is trading (which regions), and what they trade.

## Product goal

A single-page dashboard on synthetic data that shows volume by session, by hour, by region and by ticker, hosted on a live Devin Apps URL.

## Definition of done

- The four tickets below are merged through reviewed pull requests.
- Every PR has a plain-English summary, a screenshot and a note on how it was tested.
- `npm test` and `npm run build` pass on `main`.
- The live URL loads and a teammate has clicked through every chart.

## Already in the starter (main)

- Synthetic data generator (`src/data/generate.ts`): 20 trading days × 23 hours × 3 regions × 8 tickers, seeded so it never changes between runs.
- Session schedule (`src/data/sessions.ts`): Night 9 PM–4 AM, Pre-market 4–9:30 AM, Regular 9:30 AM–4 PM, After-hours 4–8 PM ET, pause 8–9 PM.
- Summary cards and an "average shares by hour" chart coloured by session.
- Unit tests for the generator (`npm test`).

## Tickets (one owner, one PR each)

| # | Ticket | Acceptance criteria | Owner | Reviewer |
|---|---|---|---|---|
| 1 | Region breakdown chart | Stacked bar or pie per session showing Americas / EMEA / APAC share; APAC is visibly largest in the Night session | TBD | TBD |
| 2 | Top overnight tickers table | Table of the 8 tickers ranked by Night-session shares, with share of each ticker's total volume; sortable by column | TBD | TBD |
| 3 | Filters | Region and ticker filters (and a day picker) at the top; every card and chart updates when they change | TBD | TBD |
| 4 | Night-session trend + deploy | Line chart of Night-session share per day over 20 days; deploy `main` with Devin Apps and add the URL to the README | TBD | TBD |

Tickets 1, 2 and 4 are independent. Ticket 3 touches every chart, so merge it last or rebase it after the others.

## Starter prompts for Devin

- Plan: "Read PLAN.md in COG-GTM/nasdaq-overnight-activity and propose how to implement ticket N. Wait for my OK."
- Build: "Implement ticket N from PLAN.md. Open a PR with a screenshot, a plain-English summary and how you tested it."
- Iterate: "Address the review comments on PR #X."

## Risks

- Merge conflicts in `src/App.tsx`: put each new chart in its own file under `src/components/` and only add one line to `App.tsx`.
- Scope creep: no backend, no real market data, no logins.

## Out of scope

Real Nasdaq data, authentication, a database, mobile layouts beyond basic responsiveness.
