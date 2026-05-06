"use client";

import mermaid from "mermaid";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Download, X, Wand2, RefreshCw, Sparkles, Filter, ArrowDownToLine } from "lucide-react";
import {
  Badge, Btn, StatusDot, ProgressBar, Section,
} from "@/components/ui/primitives";
import { cancelRun, downloadTaskSheet, getRunPlan, getRunTasks, getRunTaskValidations } from "@/src/lib/api";

// ── Pipeline step data ────────────────────────────────────────
type StepState = "done" | "running" | "queued" | "failed";
interface Step {
  step: string; name: string; detail: string; state: StepState; tools: string;
}

const PIPELINE_STEPS: Step[] = [
  { step: "0a", name: "Preflight Agent", detail: "All 3 services healthy · 12ms", state: "done", tools: "T27" },
  { step: "0", name: "Planner Agent", detail: "ExecutionPlan generated · 184 tok", state: "done", tools: "T25" },
  { step: "0b", name: "Task Creator", detail: "18 tasks created", state: "done", tools: "T30" },
  { step: "1", name: "Orchestrator", detail: "File 2.4MB · type=pdf", state: "done", tools: "T01·T02" },
  { step: "2", name: "Doc Parser", detail: "PDF parsed · 12 pages", state: "done", tools: "T03" },
  { step: "3", name: "Chunker", detail: "17 chunks · 384-dim", state: "done", tools: "T08·T09·T10" },
  { step: "4", name: "KB Retriever", detail: "5 ranked chunks", state: "done", tools: "T11·T12" },
  { step: "4b", name: "Semantic Cache", detail: "PARTIAL HIT · 0.74", state: "done", tools: "T28" },
  { step: "5", name: "Template Fetcher", detail: "web_app · 11 sections", state: "done", tools: "T13" },
  { step: "6", name: "Data Lookup", detail: "Acme · $850/day", state: "done", tools: "T14·T15" },
  { step: "7", name: "SOW Drafter + DFD", detail: "Drafting 6/11…", state: "running", tools: "T16·T29" },
  { step: "8", name: "Validator", detail: "Schema · cosine · keyword", state: "queued", tools: "T17–T20" },
  { step: "8→7", name: "Retry Coordinator", detail: "Standby", state: "queued", tools: "T24" },
  { step: "bg", name: "Task Tracker", detail: "Live TaskSheet", state: "running", tools: "T26" },
  { step: "9", name: "Formatter", detail: "7-sheet builder", state: "queued", tools: "T21" },
  { step: "10", name: "Audit Logger", detail: "MySQL + ChromaDB", state: "queued", tools: "T22·T23" },
];

// ── StepCard ──────────────────────────────────────────────────
function StepCard({ step, name, detail, state, tools }: Step) {
  const sm: Record<StepState, { dot: "ok" | "run" | "idle" | "err"; label: string; c: string }> = {
    done:    { dot: "ok",   label: "DONE",    c: "text-[var(--ok)]" },
    running: { dot: "run",  label: "RUNNING", c: "text-[var(--accent)]" },
    queued:  { dot: "idle", label: "QUEUED",  c: "text-[var(--ink-dim)]" },
    failed:  { dot: "err",  label: "FAILED",  c: "text-[var(--err)]" },
  };
  const st = sm[state];
  return (
    <div className={`sf-card p-4 relative overflow-hidden ${state === "running" ? "border-[color-mix(in_srgb,var(--accent)_40%,transparent)]" : ""}`}>
      {state === "running" && <div className="absolute inset-x-0 top-0 h-[2px] sf-shimmer-bg" />}
      <div className="flex items-start gap-3">
        <div className="font-mono text-[10px] text-[var(--ink-dim)] uppercase tracking-widest pt-1 w-9 shrink-0">{step}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div className="font-medium text-[13px]">{name}</div>
            <div className="flex items-center gap-2">
              <StatusDot kind={st.dot} pulse={state === "running"} />
              <span className={`font-mono text-[10px] ${st.c}`}>{st.label}</span>
            </div>
          </div>
          <div className="text-[12px] text-[var(--ink-muted)] mt-1 truncate">{detail}</div>
          <div className="text-[10px] font-mono text-[var(--ink-dim)] mt-1.5">{tools}</div>
        </div>
      </div>
    </div>
  );
}

// ── TaskCard ──────────────────────────────────────────────────
interface Task {
  id: string; title: string; agent: string; tools: string[]; priority: number;
  status: "passed" | "running" | "pending" | "failed"; score?: number; note?: string;
}

function TaskCard({ task }: { task: Task }) {
  const sm = {
    passed:  { kind: "ok" as const, label: "PASSED" },
    running: { kind: "accent" as const, label: "RUNNING" },
    pending: { kind: "neutral" as const, label: "PENDING" },
    failed:  { kind: "err" as const, label: "FAILED" },
  };
  const st = sm[task.status];
  return (
    <div className={`sf-card p-4 ${task.status === "running" ? "border-[color-mix(in_srgb,var(--accent)_40%,transparent)]" : ""}`}>
      <div className="flex items-center gap-4">
        <div className="font-mono text-[11px] text-[var(--ink-muted)] w-20 shrink-0">{task.id}</div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-[13px]">{task.title}</div>
          <div className="flex items-center gap-2 mt-1 text-[11px] font-mono text-[var(--ink-dim)] flex-wrap">
            <span>{task.agent}</span>
            <span>·</span>
            <span>{task.tools.join(" · ")}</span>
            <span>·</span>
            <span>P{task.priority}</span>
            {task.note && <><span>·</span><span className="text-[var(--warn)]">{task.note}</span></>}
          </div>
        </div>
        {task.score !== undefined && (
          <div className="w-32 shrink-0">
            <div className="flex items-center gap-2">
              <ProgressBar
                value={task.score * 100}
                color={task.score >= 0.8 ? "var(--ok)" : task.score >= 0.6 ? "var(--warn)" : "var(--err)"}
                height={4}
              />
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">{task.score.toFixed(2)}</span>
            </div>
          </div>
        )}
        <Badge kind={st.kind}>{st.label}</Badge>
      </div>
    </div>
  );
}

// ── ValidationView ────────────────────────────────────────────
const VALIDATION_ROWS = [
  ["00:00:42.812", "TASK-009", "post", "pass", "schema_valid · output_not_empty · quality 0.91", "proceed"],
  ["00:00:42.788", "TASK-009", "post", "run",  "running checks (5)…", ""],
  ["00:00:41.221", "TASK-008", "pre",  "pass", "inputs valid · deps met", "proceed"],
  ["00:00:40.014", "TASK-007", "post", "pass", "quality 1.00", "proceed"],
  ["00:00:38.402", "TASK-006", "post", "pass", "template loaded", "proceed"],
  ["00:00:37.117", "TASK-005", "post", "pass", "cache partial=0.74", "proceed"],
  ["00:00:31.110", "TASK-002", "post", "retry","quality 0.61 < 0.80 → retry", "retry"],
];
function ValidationView() {
  const cm: Record<string, string> = { pass: "text-[var(--ok)]", fail: "text-[var(--err)]", run: "text-[var(--accent)]", retry: "text-[var(--warn)]" };
  const sym: Record<string, string> = { pass: "✓", fail: "✗", run: "●", retry: "↻" };
  return (
    <div className="sf-card p-5">
      <Section title="Validation Stream" hint="real-time PRE/POST checks via SSE" right={<Badge kind="accent" dot>LIVE</Badge>}>
        <div className="font-mono text-[11px] space-y-1.5 max-h-[480px] overflow-y-auto pr-2">
          {VALIDATION_ROWS.map(([t, k, p, res, m, a], i) => (
            <div key={i} className="flex gap-3 items-start py-1 border-b border-[var(--line)]/40 last:border-0">
              <span className="text-[var(--ink-dim)] w-20 shrink-0">{t}</span>
              <span className="text-[var(--ink-muted)] w-16 shrink-0">{k}</span>
              <span className="text-[var(--ink-dim)] uppercase w-9 shrink-0">{p}</span>
              <span className={`${cm[res]} w-3 shrink-0`}>{sym[res]}</span>
              <span className="flex-1 text-[var(--ink)]">{m}</span>
              {a && <span className="text-[var(--ink-dim)]">→ {a}</span>}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

// ── DFDView ───────────────────────────────────────────────────
function DFDView({ mermaidCode }: { mermaidCode: string }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="sf-card p-6 col-span-2 sf-grid-bg min-h-[300px]">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[13px] font-medium">Data Flow Diagram · §11</span>
          <Badge kind="info">mermaid · graph LR</Badge>
        </div>
        {mermaidCode ? (
          <div className="mermaid">{mermaidCode}</div>
        ) : (
          <div className="text-[12px] text-[var(--ink-muted)] mt-8 text-center">DFD available after drafting completes</div>
        )}
      </div>
      <div className="sf-card-soft p-5 font-mono text-[11px] overflow-auto">
        <div className="text-[var(--ink-dim)] mb-2 uppercase tracking-widest">mermaid source</div>
        <pre className="whitespace-pre-wrap text-[var(--ink-muted)] leading-relaxed">
          {mermaidCode || "graph LR\n  Client --> Web\n  Web --> API\n  API --> Core\n  Core --> DB"}
        </pre>
      </div>
    </div>
  );
}

// ── LogsView ──────────────────────────────────────────────────
const LOG_LINES = [
  "[00:00:42.812] INFO  task_validator     TASK-009 post=pass score=0.91 action=proceed",
  "[00:00:41.221] INFO  task_validator     TASK-008 pre=pass checks=5 action=proceed",
  "[00:00:39.806] INFO  data_lookup        client=Acme tier=premium",
  "[00:00:37.117] INFO  semantic_cache     hit_type=partial similarity=0.74",
  "[00:00:33.812] INFO  chunker            chunks=17 dim=384",
  "[00:00:31.110] WARN  task_validator     TASK-002 post=fail retry=true",
  "[00:00:26.402] INFO  planner            plan='Acme Web App' complexity=MED",
  "[00:00:25.001] INFO  preflight          chromadb=12ms mysql=8ms anthropic=142ms",
];
function LogsView() {
  return (
    <div className="sf-card-soft p-5 font-mono text-[11px] leading-relaxed">
      {LOG_LINES.map((l, i) => {
        const lv = l.match(/(INFO|WARN|DEBUG|ERROR)/)?.[0] || "INFO";
        const lc: Record<string, string> = { INFO: "text-[var(--info)]", WARN: "text-[var(--warn)]", DEBUG: "text-[var(--ink-dim)]", ERROR: "text-[var(--err)]" };
        return (
          <div key={i} className="flex gap-2 py-0.5">
            <span className="text-[var(--ink-dim)]">{l.slice(0, 15)}</span>
            <span className={`${lc[lv]} w-12`}>{lv}</span>
            <span className="text-[var(--ink)]">{l.slice(22)}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Demo tasks ────────────────────────────────────────────────
const DEMO_TASKS: Task[] = [
  { id: "TASK-001", title: "Read source document", agent: "Orchestrator", tools: ["T01", "T02"], priority: 1, status: "passed", score: 1.0 },
  { id: "TASK-002", title: "Parse PDF to text", agent: "Doc Parser", tools: ["T03"], priority: 1, status: "passed", score: 0.99 },
  { id: "TASK-003", title: "Chunk · embed · index", agent: "Chunker", tools: ["T08", "T09", "T10"], priority: 2, status: "passed", score: 1.0 },
  { id: "TASK-004", title: "Retrieve KB context", agent: "KB Retriever", tools: ["T11", "T12"], priority: 3, status: "passed", score: 0.94 },
  { id: "TASK-005", title: "Check semantic cache", agent: "Semantic Cache", tools: ["T28"], priority: 3, status: "passed", score: 0.74, note: "PARTIAL HIT" },
  { id: "TASK-006", title: "Load template", agent: "Template Fetcher", tools: ["T13"], priority: 2, status: "passed", score: 1.0 },
  { id: "TASK-007", title: "Lookup pricing", agent: "Data Lookup", tools: ["T14", "T15"], priority: 2, status: "passed", score: 1.0 },
  { id: "TASK-008", title: "Draft SOW Sections 1–11", agent: "SOW Drafter", tools: ["T16", "T29"], priority: 1, status: "running" },
  { id: "TASK-009", title: "Generate DFD", agent: "SOW Drafter", tools: ["T29"], priority: 2, status: "running" },
  { id: "TASK-010", title: "Validate output", agent: "Validator", tools: ["T17", "T18", "T19", "T20"], priority: 1, status: "pending" },
  { id: "TASK-011", title: "Build feedback if score < 80%", agent: "Retry Coordinator", tools: ["T24"], priority: 3, status: "pending" },
  { id: "TASK-012", title: "Build 7-sheet XLSX", agent: "Formatter", tools: ["T21"], priority: 1, status: "pending" },
];

// ── Main page ─────────────────────────────────────────────────
export default function ProgressPage() {
  const { runId } = useParams<{ runId: string }>();
  const router = useRouter();
  const [tab, setTab] = useState("pipeline");
  const [error, setError] = useState<string | null>(null);
  const [runData, setRunData] = useState<Record<string, unknown>>({});
  const [tasks, setTasks] = useState<Task[]>(DEMO_TASKS);
  const [dfdCode, setDfdCode] = useState("");

  useEffect(() => {
    if (!runId) return;
    let done = false;
    const es = new EventSource(`/api/generate/${runId}/stream`);
    es.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data);
        setRunData(d);
        if (d.task_list?.length) setTasks(d.task_list);
        if (d.plan?.dfd?.dfd_mermaid) setDfdCode(d.plan.dfd.dfd_mermaid);
        if (d.current_step === "audit_complete" || d.current_step === "failed") {
          done = true; es.close();
          if (d.current_step === "failed") setError(String(d.error || "Pipeline failed"));
        }
      } catch { /* ignore parse errors */ }
    };
    es.onerror = () => { if (!done) setError("Stream disconnected"); es.close(); };
    return () => es.close();
  }, [runId]);

  useEffect(() => {
    if (runId) {
      getRunPlan(runId).then((r) => {
        const d = r.data as Record<string, unknown>;
        const dfd = (d?.dfd as Record<string, unknown>)?.dfd_mermaid;
        if (typeof dfd === "string") setDfdCode(dfd);
      }).catch(() => {});
      getRunTasks(runId).then((r) => {
        if (Array.isArray(r.data) && r.data.length) setTasks(r.data as Task[]);
      }).catch(() => {});
    }
  }, [runId]);

  useEffect(() => {
    if (dfdCode && tab === "dfd") {
      mermaid.initialize({ startOnLoad: false, theme: "dark" });
      mermaid.run({ querySelector: ".mermaid" }).catch(() => {});
    }
  }, [dfdCode, tab]);

  const handleDownload = async () => {
    if (!runId) return;
    try {
      const res = await downloadTaskSheet(runId);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = `tasks_${runId}.xlsx`; a.click();
      URL.revokeObjectURL(url);
    } catch { setError("Download failed"); }
  };

  const handleCancel = async () => {
    if (!runId) return;
    try { await cancelRun(runId); router.push("/generate"); } catch { setError("Cancel failed"); }
  };

  const score = runData?.score as number | undefined;
  const cacheHit = String((runData?.cache_result as Record<string, unknown>)?.hit_type ?? "miss");
  const cacheKind = cacheHit === "full" ? "ok" : cacheHit === "partial" ? "warn" : "neutral";
  const passedTasks = tasks.filter((t) => t.status === "passed").length;
  const runningTasks = tasks.filter((t) => t.status === "running").length;
  const pendingTasks = tasks.filter((t) => t.status === "pending").length;
  const failedTasks = tasks.filter((t) => t.status === "failed").length;
  const pct = tasks.length ? Math.round((passedTasks / tasks.length) * 100) : 62;

  const TABS = [
    ["pipeline", "Pipeline", "17"], ["tasks", "Task Log", String(tasks.length)],
    ["validation", "Validations", "36"], ["dfd", "DFD", ""], ["logs", "Logs", ""],
  ];

  return (
    <div className="sf-fadein">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest mb-2">
            <span className="text-[var(--ink-dim)]">{runId}</span>
            <span className="text-[var(--ink-dim)]">·</span>
            <span className="text-[var(--accent)]">RUNNING</span>
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight">
            {String(runData?.client ?? "Acme Corp")} · {String(runData?.project_type ?? "Web Application")}
          </h1>
          <p className="text-[13px] text-[var(--ink-muted)] mt-1">
            Started 00:00:42 ago · attempt {Number(runData?.retry_count ?? 1)} of 3 · ~18s remaining
          </p>
        </div>
        <div className="flex gap-2">
          <Btn kind="ghost" icon={<Download className="w-3.5 h-3.5" />} onClick={handleDownload}>TaskSheet</Btn>
          <Btn kind="danger" icon={<X className="w-3.5 h-3.5" />} onClick={handleCancel}>Cancel Run</Btn>
        </div>
      </div>

      {error && <div className="sf-card-soft p-3 mb-4 text-[12px] text-[var(--err)]">{error}</div>}

      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {/* Execution plan */}
        <div className="sf-card p-5 col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Wand2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="text-[12px] font-medium">Execution Plan</span>
              <Badge kind="info">Acme — Fintech Web App</Badge>
            </div>
            <Badge kind="warn">MED complexity</Badge>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px]">
            {[["Token budget", "6,000"], ["Agents needed", "11"], ["Retry strategy", "exp · max 3"], ["Provider", "Anthropic"]].map(([l, v]) => (
              <div key={l} className="flex justify-between">
                <span className="text-[var(--ink-muted)]">{l}</span>
                <span className="font-mono">{v}</span>
              </div>
            ))}
          </div>
          <div className="hairline-grad my-3" />
          <div className="text-[11px] font-mono text-[var(--ink-dim)] uppercase tracking-widest mb-2">company-specific steps</div>
          <ol className="text-[12px] space-y-1 text-[var(--ink-muted)] list-decimal list-inside marker:text-[var(--ink-dim)] marker:font-mono">
            <li>Reuse Acme&apos;s existing GraphQL gateway</li>
            <li>Add SOC2 audit log section</li>
            <li>Skip mobile · web-only</li>
          </ol>
        </div>

        {/* Semantic cache */}
        <div className="sf-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 text-[var(--warn)]" />
              <span className="text-[12px] font-medium">Semantic Cache</span>
            </div>
            <Badge kind={cacheKind} dot>{cacheHit.toUpperCase()} HIT</Badge>
          </div>
          <div className="text-[26px] font-semibold tracking-tight font-mono">0.74</div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">cosine similarity · 3 sections injected</div>
          <div className="hairline-grad my-3" />
          <div className="text-[11px] text-[var(--ink-muted)]">Tokens saved: <span className="font-mono text-[var(--ink)]">~1,520</span></div>
        </div>

        {/* Match score */}
        <div className="sf-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[var(--ok)]" />
              <span className="text-[12px] font-medium">Match Score</span>
            </div>
            <span className="font-mono text-[10px] text-[var(--ink-dim)]">attempt 1/3</span>
          </div>
          <div className="text-[26px] font-semibold tracking-tight font-mono">
            {score != null ? `${(score * 100).toFixed(1)}%` : "— · — %"}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">computing… (cosine × 0.6) + (kw × 0.4)</div>
          <div className="hairline-grad my-3" />
          <ProgressBar value={pct} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-[var(--line)] mb-6 px-1">
        {TABS.map(([id, label, n]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`pb-3 pt-1 text-[13px] font-medium transition flex items-center gap-2 ${tab === id ? "tab-active" : "tab-inactive"}`}>
            {label}
            {n && <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--input-bg)] text-[var(--ink-dim)]">{n}</span>}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "pipeline" && (
        <div className="grid grid-cols-2 gap-3">
          {PIPELINE_STEPS.map((s) => <StepCard key={s.step + s.name} {...s} />)}
        </div>
      )}

      {tab === "tasks" && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Badge kind="ok" dot>{passedTasks} passed</Badge>
            <Badge kind="accent" dot>{runningTasks} running</Badge>
            <Badge kind="neutral" dot>{pendingTasks} pending</Badge>
            <Badge kind="err" dot>{failedTasks} failed</Badge>
            <div className="ml-auto flex items-center gap-2">
              <Btn kind="soft" size="sm" icon={<Filter className="w-3 h-3" />}>All agents</Btn>
              <Btn kind="ghost" size="sm" icon={<ArrowDownToLine className="w-3 h-3" />} onClick={handleDownload}>Export log</Btn>
            </div>
          </div>
          <div className="space-y-2.5">
            {tasks.map((t) => <TaskCard key={t.id} task={t} />)}
          </div>
        </div>
      )}

      {tab === "validation" && <ValidationView />}
      {tab === "dfd" && <DFDView mermaidCode={dfdCode} />}
      {tab === "logs" && <LogsView />}
    </div>
  );
}
