export type SessionId = "night" | "pre" | "regular" | "after";

export interface Session {
  id: SessionId;
  label: string;
  hours: string;
  /** Hours (ET, 0-23) that belong to this session. */
  etHours: number[];
}

// 23/5 schedule in US Eastern Time. 20:00-21:00 ET is the daily pause.
export const SESSIONS: Session[] = [
  { id: "night", label: "Night", hours: "9 PM – 4 AM ET", etHours: [21, 22, 23, 0, 1, 2, 3] },
  { id: "pre", label: "Pre-market", hours: "4 – 9:30 AM ET", etHours: [4, 5, 6, 7, 8] },
  { id: "regular", label: "Regular", hours: "9:30 AM – 4 PM ET", etHours: [9, 10, 11, 12, 13, 14, 15] },
  { id: "after", label: "After-hours", hours: "4 – 8 PM ET", etHours: [16, 17, 18, 19] },
];

/** Trading hours in display order, starting with the night session. */
export const TRADING_HOURS: number[] = SESSIONS.flatMap((s) => s.etHours);

export function sessionForHour(hour: number): Session | undefined {
  return SESSIONS.find((s) => s.etHours.includes(hour));
}

export function formatHour(hour: number): string {
  const suffix = hour < 12 ? "AM" : "PM";
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${suffix}`;
}

/** Current hour and minute in US Eastern Time. */
export function nowET(date: Date = new Date()): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { hour: get("hour"), minute: get("minute") };
}

/** Live status: which session is open, or "Daily pause" from 8 to 9 PM ET. Ignores weekends. */
export function liveStatus(date: Date = new Date()): { label: string; hours: string; minutesLeft: number; next: string } {
  const { hour, minute } = nowET(date);
  const session = sessionForHour(hour);
  if (!session) return { label: "Daily pause", hours: "8 – 9 PM ET", minutesLeft: 60 - minute, next: "Night" };
  const idx = TRADING_HOURS.indexOf(hour);
  let end = idx;
  while (end + 1 < TRADING_HOURS.length && sessionForHour(TRADING_HOURS[end + 1])?.id === session.id) end++;
  const minutesLeft = (end - idx + 1) * 60 - minute;
  const nextIdx = SESSIONS.findIndex((s) => s.id === session.id) + 1;
  return { label: session.label, hours: session.hours, minutesLeft, next: SESSIONS[nextIdx]?.label ?? "Daily pause" };
}
