import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Footnote,
  PageLayout,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SimpleSelect,
  StatCard,
  StatCardCaption,
  StatCardValue,
  StatsRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@devin/ds-kit";
import { SESSIONS, liveStatus, nowET, type SessionId } from "./data/sessions";
import {
  SEED_CHECKLIST,
  SEED_HANDOFFS,
  SEED_ISSUES,
  TARGET_MINUTES,
  type ChecklistItem,
  type Handoff,
  type Issue,
  type Severity,
} from "./data/seed";
import {
  addUpdate,
  canResolve,
  minutesLeft,
  startRemediation,
  toggleStep,
} from "./data/remediation";

const SEVERITY_VARIANT: Record<
  Severity,
  "destructive" | "warning" | "blue" | "default"
> = {
  Critical: "destructive",
  High: "warning",
  Medium: "blue",
  Low: "default",
};

const sessionLabel = (id: SessionId) =>
  SESSIONS.find((s) => s.id === id)?.label ?? id;
const sessionOptions = SESSIONS.map((s) => ({ value: s.id, label: s.label }));

function clockET(): string {
  const { hour, minute } = nowET();
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function usePersisted<T>(
  key: string,
  initial: T,
  merge: (saved: T) => T = (saved) => saved,
) {
  const [value, setValue] = useState<T>(() => {
    const saved = localStorage.getItem(key);
    return saved ? merge(JSON.parse(saved) as T) : initial;
  });
  useEffect(
    () => localStorage.setItem(key, JSON.stringify(value)),
    [key, value],
  );
  return [value, setValue] as const;
}

function formatMinutes(m: number): string {
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`;
}

function TargetBadge({ issue, now }: { issue: Issue; now: number }) {
  const left = minutesLeft(issue, now);
  if (left === undefined)
    return <Badge variant="destructive">Not started</Badge>;
  if (left < 0)
    return (
      <Badge variant="warning-solid">{formatMinutes(-left)} overdue</Badge>
    );
  const nearlyDue = left <= TARGET_MINUTES[issue.severity] / 3;
  return (
    <Badge variant={nearlyDue ? "warning" : "blue"}>
      {formatMinutes(left)} left
    </Badge>
  );
}

export default function App() {
  const [issues, setIssues] = usePersisted<Issue[]>(
    "handoff.issues",
    SEED_ISSUES,
    (saved) => [
      ...saved,
      ...SEED_ISSUES.filter((seed) => !saved.some((i) => i.id === seed.id)),
    ],
  );
  const [handoffs, setHandoffs] = usePersisted<Handoff[]>(
    "handoff.notes",
    SEED_HANDOFFS,
  );
  const [checklist, setChecklist] = usePersisted<ChecklistItem[]>(
    "handoff.checklist",
    SEED_CHECKLIST,
  );
  const [status, setStatus] = useState(() => liveStatus());
  const [now, setNow] = useState(() => Date.now());
  const [from, setFrom] = useState<string>("night");
  const [to, setTo] = useState<string>("pre");
  const [note, setNote] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [update, setUpdate] = useState("");

  useEffect(() => {
    const t = setInterval(() => {
      setStatus(liveStatus());
      setNow(Date.now());
    }, 15_000);
    return () => clearInterval(t);
  }, []);

  const open = issues.filter((i) => i.status !== "Resolved");
  const openCritical = open.filter((i) => i.severity === "Critical");
  const doneCount = checklist.filter((c) => c.done).length;
  const active = issues.find((i) => i.id === activeId);

  const updateIssue = (id: string, fn: (i: Issue) => Issue) =>
    setIssues((prev) => prev.map((i) => (i.id === id ? fn(i) : i)));

  const logHandoff = (entry: Omit<Handoff, "id" | "at">) =>
    setHandoffs((prev) => [
      { ...entry, id: `H-${Date.now()}`, at: clockET() },
      ...prev,
    ]);

  const addHandoff = () => {
    if (!note.trim()) return;
    logHandoff({
      from: from as SessionId,
      to: to as SessionId,
      author: "You",
      note: note.trim(),
    });
    setNote("");
  };

  const openRemediation = (id: string) => {
    updateIssue(id, (i) => startRemediation(i, Date.now(), clockET()));
    setUpdate("");
    setActiveId(id);
  };

  const postUpdate = (escalate = false) => {
    if (!active) return;
    const text = escalate
      ? `Escalated to on-call lead${update.trim() ? `: ${update.trim()}` : ""}`
      : update.trim();
    if (!text) return;
    updateIssue(active.id, (i) => addUpdate(i, text, clockET(), escalate));
    setUpdate("");
  };

  const resolveRemediation = () => {
    if (!active) return;
    const minutes = Math.max(
      1,
      Math.round(
        (Date.now() - (active.remediation?.startedAt ?? Date.now())) / 60_000,
      ),
    );
    updateIssue(active.id, (i) => ({
      ...addUpdate(i, "Resolved", clockET()),
      status: "Resolved",
    }));
    logHandoff({
      from: active.session,
      to: active.session,
      author: "You",
      note: `Remediated ${active.id} (${active.title}) in ${minutes} min. All ${active.remediation?.steps.length ?? 0} runbook steps completed.`,
    });
    setActiveId(null);
  };

  const toggle = (id: string) =>
    setChecklist(
      checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    );

  const reset = () => {
    setIssues(SEED_ISSUES);
    setHandoffs(SEED_HANDOFFS);
    setChecklist(SEED_CHECKLIST);
  };

  return (
    <PageLayout
      fullWidth
      title="Nasdaq overnight operations handoff"
      subtitle="Shift handovers, open issues and the daily pause checklist across the 23/5 sessions. Synthetic data."
    >
      <div className="stack">
        <div className="banner">
          <div>
            <div className="muted">Live now (ET)</div>
            <div className="banner-title">
              {status.label} <span className="muted">· {status.hours}</span>
            </div>
          </div>
          <div className="right">
            <div className="muted">Next: {status.next}</div>
            <div className="banner-title">
              {Math.floor(status.minutesLeft / 60)}h {status.minutesLeft % 60}m
            </div>
          </div>
        </div>

        {openCritical.length > 0 && (
          <section className="alert">
            <h2>
              {openCritical.length} critical{" "}
              {openCritical.length === 1 ? "issue needs" : "issues need"}{" "}
              remediation
              <span className="muted">
                {" "}
                · target {TARGET_MINUTES.Critical} min from start
              </span>
            </h2>
            <ul>
              {openCritical.map((i) => (
                <li key={i.id}>
                  <span className="mono">{i.id}</span>
                  <span className="alert-title">{i.title}</span>
                  {i.remediation?.escalated && (
                    <Badge variant="purple">Escalated</Badge>
                  )}
                  <TargetBadge issue={i} now={now} />
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => openRemediation(i.id)}
                  >
                    {i.remediation
                      ? "Continue remediation"
                      : "Start remediation"}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <StatsRow>
          <StatCard label="Open issues">
            <StatCardValue>{open.length}</StatCardValue>
            <StatCardCaption>
              {open.filter((i) => i.status === "Remediating").length} in
              remediation
            </StatCardCaption>
          </StatCard>
          <StatCard label="Critical">
            <StatCardValue>{openCritical.length}</StatCardValue>
            <StatCardCaption>
              {openCritical.filter((i) => i.status === "Remediating").length} in
              remediation
            </StatCardCaption>
          </StatCard>
          <StatCard label="Handoffs logged">
            <StatCardValue>{handoffs.length}</StatCardValue>
            <StatCardCaption>last 24 hours</StatCardCaption>
          </StatCard>
          <StatCard label="Pause checklist">
            <StatCardValue>
              {doneCount}/{checklist.length}
            </StatCardValue>
            <StatCardCaption>8 – 9 PM ET tasks done</StatCardCaption>
          </StatCard>
        </StatsRow>

        <section className="panel">
          <h2>Open issues</h2>
          <Table rowLines flush>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Issue</TableHead>
                <TableHead>Session</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Fix target</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {issues.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="mono">{i.id}</TableCell>
                  <TableCell>{i.title}</TableCell>
                  <TableCell>{sessionLabel(i.session)}</TableCell>
                  <TableCell>
                    <Badge variant={SEVERITY_VARIANT[i.severity]}>
                      {i.severity}
                    </Badge>
                  </TableCell>
                  <TableCell>{i.owner}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        i.status === "Resolved"
                          ? "success"
                          : i.status === "Remediating"
                            ? "orange"
                            : "default"
                      }
                    >
                      {i.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {i.status === "Resolved" ? (
                      <span className="muted">Done</span>
                    ) : i.remediation ? (
                      <TargetBadge issue={i} now={now} />
                    ) : (
                      <span className="muted">
                        {formatMinutes(TARGET_MINUTES[i.severity])}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {i.status !== "Resolved" && (
                      <Button
                        size="sm"
                        variant={
                          i.severity === "Critical"
                            ? "destructive"
                            : "secondary"
                        }
                        onClick={() => openRemediation(i.id)}
                      >
                        {i.remediation ? "Continue" : "Remediate"}
                      </Button>
                    )}
                    {i.status === "Resolved" && i.remediation && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setActiveId(i.id)}
                      >
                        View remediation
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        <div className="grid">
          <section className="panel">
            <h2>Shift handoffs</h2>
            <div className="form">
              <div className="row">
                <label>
                  From
                  <SimpleSelect
                    value={from}
                    onValueChange={setFrom}
                    options={sessionOptions}
                  />
                </label>
                <label>
                  To
                  <SimpleSelect
                    value={to}
                    onValueChange={setTo}
                    options={sessionOptions}
                  />
                </label>
              </div>
              <Textarea
                placeholder="What does the next shift need to know?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
              <div>
                <Button
                  variant="primary-accent"
                  onClick={addHandoff}
                  disabled={!note.trim()}
                >
                  Log handoff
                </Button>
              </div>
            </div>
            <ul className="feed">
              {handoffs.map((h) => (
                <li key={h.id}>
                  <div className="muted">
                    {h.at} ET ·{" "}
                    {h.from === h.to
                      ? sessionLabel(h.from)
                      : `${sessionLabel(h.from)} → ${sessionLabel(h.to)}`}{" "}
                    · {h.author}
                  </div>
                  <div>{h.note}</div>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <h2>Daily pause checklist (8 – 9 PM ET)</h2>
            <ul className="checklist">
              {checklist.map((c) => (
                <li key={c.id}>
                  <label className={c.done ? "done" : undefined}>
                    <input
                      type="checkbox"
                      checked={c.done}
                      onChange={() => toggle(c.id)}
                    />
                    {c.label}
                  </label>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Footnote>
          Synthetic, fictional data for a demo. Changes are saved in this
          browser only.{" "}
          <button className="link" onClick={reset}>
            Reset demo data
          </button>
        </Footnote>
      </div>

      <Sheet open={!!active} onOpenChange={(o) => !o && setActiveId(null)}>
        <SheetContent side="right" defaultWidth={520}>
          {active?.remediation && (
            <>
              <SheetHeader hasPadding>
                <SheetTitle>Remediate {active.id}</SheetTitle>
                <SheetDescription>{active.title}</SheetDescription>
              </SheetHeader>
              <SheetBody scrollable>
                <div className="stack sheet">
                  <div className="meta">
                    <Badge variant={SEVERITY_VARIANT[active.severity]}>
                      {active.severity}
                    </Badge>
                    <Badge
                      variant={
                        active.status === "Resolved" ? "success" : "orange"
                      }
                    >
                      {active.status}
                    </Badge>
                    {active.remediation.escalated && (
                      <Badge variant="purple">Escalated</Badge>
                    )}
                    {active.status !== "Resolved" && (
                      <TargetBadge issue={active} now={now} />
                    )}
                    <span className="muted">
                      Target {formatMinutes(TARGET_MINUTES[active.severity])}
                    </span>
                    <span className="muted">
                      Owner {active.owner} · {sessionLabel(active.session)}{" "}
                      session
                    </span>
                  </div>

                  <div>
                    <h3>
                      Runbook (
                      {active.remediation.steps.filter((s) => s.done).length}/
                      {active.remediation.steps.length})
                    </h3>
                    <ol className="checklist steps">
                      {active.remediation.steps.map((s, idx) => (
                        <li key={s.label}>
                          <label className={s.done ? "done" : undefined}>
                            <input
                              type="checkbox"
                              checked={s.done}
                              disabled={active.status === "Resolved"}
                              onChange={() =>
                                updateIssue(active.id, (i) =>
                                  toggleStep(i, idx, clockET()),
                                )
                              }
                            />
                            {s.label}
                          </label>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {active.status !== "Resolved" && (
                    <div className="form">
                      <Textarea
                        placeholder="Add an update (what you tried, who you contacted)"
                        value={update}
                        onChange={(e) => setUpdate(e.target.value)}
                        rows={2}
                      />
                      <div className="row-buttons">
                        <Button
                          variant="secondary"
                          onClick={() => postUpdate()}
                          disabled={!update.trim()}
                        >
                          Add update
                        </Button>
                        <Button
                          variant="warning-muted"
                          onClick={() => postUpdate(true)}
                          disabled={active.remediation.escalated}
                        >
                          Escalate to on-call lead
                        </Button>
                        <Button
                          variant="primary-accent"
                          onClick={resolveRemediation}
                          disabled={!canResolve(active)}
                        >
                          Mark resolved
                        </Button>
                      </div>
                      {!canResolve(active) && (
                        <div className="muted">
                          Complete every runbook step to resolve.
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <h3>Timeline</h3>
                    <ul className="feed">
                      {[...active.remediation.log].reverse().map((l, idx) => (
                        <li key={idx}>
                          <span className="muted mono">{l.at} ET</span> {l.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </SheetBody>
            </>
          )}
        </SheetContent>
      </Sheet>
    </PageLayout>
  );
}
