import type { SessionId } from "./sessions";

export type Severity = "Critical" | "High" | "Medium" | "Low";
export type IssueStatus = "Open" | "Monitoring" | "Remediating" | "Resolved";

export interface Issue {
  id: string;
  title: string;
  session: SessionId;
  severity: Severity;
  owner: string;
  status: IssueStatus;
  openedAt: string;
  remediation?: Remediation;
}

export interface RemediationStep {
  label: string;
  done: boolean;
}

export interface Remediation {
  steps: RemediationStep[];
  /** Epoch ms when remediation started. */
  startedAt: number;
  escalated: boolean;
  log: { at: string; text: string }[];
}

export interface Handoff {
  id: string;
  from: SessionId;
  to: SessionId;
  author: string;
  note: string;
  at: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

// Fictional people and events for the demo.
export const SEED_ISSUES: Issue[] = [
  { id: "OPS-101", title: "Market data feed latency spike on APAC gateway", session: "night", severity: "High", owner: "Priya N.", status: "Monitoring", openedAt: "22:14" },
  { id: "OPS-102", title: "Firm XYZ order rejects: credit limit not reloaded after pause", session: "night", severity: "Critical", owner: "Marcus L.", status: "Open", openedAt: "21:06" },
  { id: "OPS-103", title: "Late corporate action file for ticker ABCD", session: "pre", severity: "Medium", owner: "Dana K.", status: "Open", openedAt: "05:40" },
  { id: "OPS-104", title: "Client portal slow during opening auction", session: "regular", severity: "Low", owner: "Sam R.", status: "Resolved", openedAt: "09:31" },
  { id: "OPS-106", title: "Night session halt on ticker WXYZ not lifted after volatility pause", session: "night", severity: "Critical", owner: "Priya N.", status: "Open", openedAt: "01:12" },
  { id: "OPS-105", title: "After-hours print flagged for review", session: "after", severity: "Medium", owner: "Alex T.", status: "Monitoring", openedAt: "17:22" },
];

export const SEED_HANDOFFS: Handoff[] = [
  { id: "H-3", from: "night", to: "pre", author: "Priya N.", note: "APAC gateway latency back under 2 ms since 02:30; keep OPS-101 on watch. OPS-102 still open, firm XYZ notified.", at: "03:55" },
  { id: "H-2", from: "after", to: "night", author: "Alex T.", note: "Pause checklist complete. Credit limits reload failed for one firm; raised OPS-102 for night team.", at: "20:58" },
  { id: "H-1", from: "regular", to: "after", author: "Sam R.", note: "Quiet close. OPS-104 resolved after portal cache restart.", at: "15:57" },
];

export const SEED_CHECKLIST: ChecklistItem[] = [
  { id: "c1", label: "Confirm all day-session orders cancelled or carried over", done: true },
  { id: "c2", label: "Reload firm credit limits for the night session", done: false },
  { id: "c3", label: "Apply scheduled system patches", done: true },
  { id: "c4", label: "Run end-of-day reconciliation", done: false },
  { id: "c5", label: "Verify market data feeds reconnect before 9 PM", done: false },
];

/** Minutes allowed to remediate a Critical issue. */
export const CRITICAL_TARGET_MINUTES = 30;

const DEFAULT_RUNBOOK = [
  "Acknowledge the issue and page the on-call lead",
  "Identify affected firms and tickers",
  "Apply the fix or workaround",
  "Confirm normal activity has resumed",
  "Notify affected firms and update the handoff log",
];

// Runbook steps per issue; anything not listed uses DEFAULT_RUNBOOK.
export const RUNBOOKS: Record<string, string[]> = {
  "OPS-102": [
    "Acknowledge and page the credit risk on-call",
    "Confirm which firms failed the post-pause credit limit reload",
    "Re-run the credit limit reload job for the affected firms",
    "Verify firm XYZ orders are accepted again",
    "Notify firm XYZ and record the root cause",
  ],
  "OPS-106": [
    "Acknowledge and page the market operations lead",
    "Confirm the volatility pause has expired for WXYZ",
    "Check the order book is balanced before resuming",
    "Lift the halt and publish the resume message",
    "Monitor WXYZ trading for 10 minutes",
  ],
};

export function runbookFor(issueId: string): string[] {
  return RUNBOOKS[issueId] ?? DEFAULT_RUNBOOK;
}
