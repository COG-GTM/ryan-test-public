import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Footnote,
  PageLayout,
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
  type ChecklistItem,
  type Handoff,
  type Issue,
  type Severity,
} from "./data/seed";

const SEVERITY_VARIANT: Record<Severity, "destructive" | "warning" | "blue" | "default"> = {
  Critical: "destructive",
  High: "warning",
  Medium: "blue",
  Low: "default",
};

const sessionLabel = (id: SessionId) => SESSIONS.find((s) => s.id === id)?.label ?? id;
const sessionOptions = SESSIONS.map((s) => ({ value: s.id, label: s.label }));

function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : initial;
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue] as const;
}

export default function App() {
  const [issues, setIssues] = usePersisted<Issue[]>("handoff.issues", SEED_ISSUES);
  const [handoffs, setHandoffs] = usePersisted<Handoff[]>("handoff.notes", SEED_HANDOFFS);
  const [checklist, setChecklist] = usePersisted<ChecklistItem[]>("handoff.checklist", SEED_CHECKLIST);
  const [status, setStatus] = useState(() => liveStatus());
  const [from, setFrom] = useState<string>("night");
  const [to, setTo] = useState<string>("pre");
  const [note, setNote] = useState("");

  useEffect(() => {
    const t = setInterval(() => setStatus(liveStatus()), 30_000);
    return () => clearInterval(t);
  }, []);

  const open = issues.filter((i) => i.status !== "Resolved");
  const critical = open.filter((i) => i.severity === "Critical").length;
  const doneCount = checklist.filter((c) => c.done).length;

  const addHandoff = () => {
    if (!note.trim()) return;
    const { hour, minute } = nowET();
    const at = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    setHandoffs([
      { id: `H-${Date.now()}`, from: from as SessionId, to: to as SessionId, author: "You", note: note.trim(), at },
      ...handoffs,
    ]);
    setNote("");
  };

  const resolve = (id: string) =>
    setIssues(issues.map((i) => (i.id === id ? { ...i, status: "Resolved" } : i)));

  const toggle = (id: string) =>
    setChecklist(checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)));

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

        <StatsRow>
          <StatCard label="Open issues">
            <StatCardValue>{open.length}</StatCardValue>
            <StatCardCaption>open or monitoring</StatCardCaption>
          </StatCard>
          <StatCard label="Critical">
            <StatCardValue>{critical}</StatCardValue>
            <StatCardCaption>need action this shift</StatCardCaption>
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
                    <Badge variant={SEVERITY_VARIANT[i.severity]}>{i.severity}</Badge>
                  </TableCell>
                  <TableCell>{i.owner}</TableCell>
                  <TableCell>
                    <Badge variant={i.status === "Resolved" ? "success" : "default"}>{i.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {i.status !== "Resolved" && (
                      <Button size="sm" variant="secondary" onClick={() => resolve(i.id)}>
                        Resolve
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
                  <SimpleSelect value={from} onValueChange={setFrom} options={sessionOptions} />
                </label>
                <label>
                  To
                  <SimpleSelect value={to} onValueChange={setTo} options={sessionOptions} />
                </label>
              </div>
              <Textarea
                placeholder="What does the next shift need to know?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
              <div>
                <Button variant="primary-accent" onClick={addHandoff} disabled={!note.trim()}>
                  Log handoff
                </Button>
              </div>
            </div>
            <ul className="feed">
              {handoffs.map((h) => (
                <li key={h.id}>
                  <div className="muted">
                    {h.at} ET · {sessionLabel(h.from)} → {sessionLabel(h.to)} · {h.author}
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
                    <input type="checkbox" checked={c.done} onChange={() => toggle(c.id)} />
                    {c.label}
                  </label>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Footnote>
          Synthetic, fictional data for a demo. Changes are saved in this browser only.{" "}
          <button className="link" onClick={reset}>
            Reset demo data
          </button>
        </Footnote>
      </div>
    </PageLayout>
  );
}
