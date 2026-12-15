import { TARGET_MINUTES, runbookFor, type Issue } from "./seed";

export function startRemediation(issue: Issue, now: number, at: string): Issue {
  if (issue.remediation) return { ...issue, status: "Remediating" };
  return {
    ...issue,
    status: "Remediating",
    remediation: {
      steps: runbookFor(issue.id).map((label) => ({ label, done: false })),
      startedAt: now,
      escalated: false,
      log: [{ at, text: "Remediation started" }],
    },
  };
}

export function toggleStep(issue: Issue, index: number, at: string): Issue {
  if (!issue.remediation) return issue;
  const steps = issue.remediation.steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s));
  const step = steps[index];
  const text = `${step.done ? "Completed" : "Reopened"}: ${step.label}`;
  return { ...issue, remediation: { ...issue.remediation, steps, log: [...issue.remediation.log, { at, text }] } };
}

export function addUpdate(issue: Issue, text: string, at: string, escalate = false): Issue {
  if (!issue.remediation) return issue;
  return {
    ...issue,
    remediation: {
      ...issue.remediation,
      escalated: issue.remediation.escalated || escalate,
      log: [...issue.remediation.log, { at, text }],
    },
  };
}

export function canResolve(issue: Issue): boolean {
  const steps = issue.remediation?.steps ?? [];
  return steps.length > 0 && steps.every((s) => s.done);
}

/** Minutes left before the severity target is missed (negative when overdue). */
export function minutesLeft(issue: Issue, now: number): number | undefined {
  if (!issue.remediation) return undefined;
  const msLeft = TARGET_MINUTES[issue.severity] * 60_000 - Math.max(0, now - issue.remediation.startedAt);
  return msLeft > 0 ? Math.ceil(msLeft / 60_000) : Math.floor(msLeft / 60_000);
}
