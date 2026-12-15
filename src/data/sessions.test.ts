import { describe, expect, it } from "vitest";
import { liveStatus } from "./sessions";

// 2026-12-15 is in EST (UTC-5).
const et = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 15, (h + 5) % 24, m));

describe("liveStatus", () => {
  it("reports the daily pause between 8 and 9 PM ET", () => {
    expect(liveStatus(et(20, 15))).toMatchObject({ label: "Daily pause", minutesLeft: 45, next: "Night" });
  });

  it("counts down to the end of the night session across midnight", () => {
    expect(liveStatus(et(23, 30))).toMatchObject({ label: "Night", minutesLeft: 4 * 60 + 30, next: "Pre-market" });
  });

  it("knows after-hours is followed by the pause", () => {
    expect(liveStatus(et(19, 0))).toMatchObject({ label: "After-hours", minutesLeft: 60, next: "Daily pause" });
  });
});
