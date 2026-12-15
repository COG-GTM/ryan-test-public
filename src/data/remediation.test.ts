import { describe, expect, it } from "vitest";
import { addUpdate, canResolve, minutesLeft, startRemediation, toggleStep } from "./remediation";
import { SEED_ISSUES, RUNBOOKS } from "./seed";

const critical = SEED_ISSUES.find((i) => i.id === "OPS-102")!;
const t0 = Date.UTC(2026, 11, 15, 2, 0);

describe("remediation", () => {
  it("starts with the issue's runbook and moves it to Remediating", () => {
    const r = startRemediation(critical, t0, "21:00");
    expect(r.status).toBe("Remediating");
    expect(r.remediation!.steps.map((s) => s.label)).toEqual(RUNBOOKS["OPS-102"]);
    expect(r.remediation!.log[0].text).toBe("Remediation started");
  });

  it("only allows resolving once every step is done", () => {
    let r = startRemediation(critical, t0, "21:00");
    expect(canResolve(r)).toBe(false);
    r.remediation!.steps.forEach((_, i) => (r = toggleStep(r, i, "21:05")));
    expect(canResolve(r)).toBe(true);
    r = toggleStep(r, 0, "21:06");
    expect(canResolve(r)).toBe(false);
  });

  it("tracks the 30 minute target and escalation", () => {
    const r = addUpdate(startRemediation(critical, t0, "21:00"), "Escalated", "21:10", true);
    expect(r.remediation!.escalated).toBe(true);
    expect(minutesLeft(r, t0 + 10 * 60_000)).toBe(20);
    expect(minutesLeft(r, t0 + 45 * 60_000)).toBe(-15);
    expect(minutesLeft(r, t0 + 29.5 * 60_000)).toBe(1);
    expect(minutesLeft(r, t0 + 30.5 * 60_000)).toBe(-1);
  });

  it("gives every open issue a runbook and a severity-based target", () => {
    const open = SEED_ISSUES.filter((i) => i.status !== "Resolved");
    for (const issue of open) {
      expect(startRemediation(issue, t0, "21:00").remediation!.steps.length).toBeGreaterThan(0);
    }
    const high = startRemediation(SEED_ISSUES.find((i) => i.id === "OPS-101")!, t0, "21:00");
    expect(high.remediation!.steps.map((s) => s.label)).toEqual(RUNBOOKS["OPS-101"]);
    expect(minutesLeft(high, t0 + 30 * 60_000)).toBe(90);
  });
});
