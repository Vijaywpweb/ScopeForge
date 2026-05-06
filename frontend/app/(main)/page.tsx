"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Sparkles, RefreshCw, CheckSquare, Plus, Download } from "lucide-react";
import {
  Badge, Btn, StatTile, StatusDot, ProgressBar, Sparkline, PageHeader, Section,
} from "@/components/ui/primitives";
import { getStatsSummary, getActiveRuns, getSOPs } from "@/src/lib/api";

function ActiveRunRow({
  id, client, type_, step, pct, tasks, cache,
}: {
  id: string; client: string; type_: string; step: string;
  pct: number; tasks: string; cache: "full" | "partial" | "miss";
}) {
  const ck = { full: "ok", partial: "warn", miss: "neutral" }[cache] as "ok" | "warn" | "neutral";
  return (
    <div className="sf-card-soft p-3.5 flex items-center gap-4">
      <StatusDot kind="run" pulse />
      <div className="font-mono text-[11px] text-[var(--ink-muted)] w-24 shrink-0">{id}</div>
      <div className="w-40 shrink-0">
        <div className="text-[13px] font-medium">{client}</div>
        <div className="text-[11px] text-[var(--ink-dim)]">{type_}</div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-[11px] mb-1.5 font-mono">
          <span className="text-[var(--ink-muted)]">{step}</span>
          <span className="text-[var(--ink-dim)]">tasks {tasks}</span>
        </div>
        <ProgressBar value={pct} height={4} />
      </div>
      <Badge kind={ck}>{cache} cache</Badge>
      <Link href={`/progress/${id}`}>
        <Btn kind="ghost" size="sm">Open</Btn>
      </Link>
    </div>
  );
}

function KPI({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[12px]">
      <span className="text-[var(--ink-muted)]">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

function ProviderRow({ name, model, status, share, latency }: {
  name: string; model: string; status: "ok" | "warn" | "idle"; share: number; latency: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[12px] mb-1">
        <div className="flex items-center gap-2">
          <StatusDot kind={status} />
          <span className="font-medium">{name}</span>
          <span className="text-[var(--ink-dim)] font-mono text-[10px]">{model}</span>
        </div>
        <span className="font-mono text-[var(--ink-muted)]">{latency}</span>
      </div>
      <ProgressBar value={share} height={3} />
    </div>
  );
}

function ErrorRow({ code, msg, run, time }: { code: string; msg: string; run: string; time: string }) {
  return (
    <div className="flex items-start gap-2.5 text-[12px]">
      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[color-mix(in_srgb,var(--err)_12%,transparent)] text-[var(--err)] border border-[color-mix(in_srgb,var(--err)_25%,transparent)] mt-0.5 shrink-0">
        {code}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[var(--ink)] truncate">{msg}</div>
        <div className="text-[10px] font-mono text-[var(--ink-dim)] mt-0.5">{run} · {time}</div>
      </div>
    </div>
  );
}

const THROUGHPUT = [6, 8, 7, 9, 11, 10, 13, 12, 14, 12, 15, 14, 12, 13, 15, 16, 14, 13, 15, 17, 16, 15, 14, 12];

export default function DashboardPage() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [activeRuns, setActiveRuns] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, aRes] = await Promise.all([getStatsSummary(), getActiveRuns()]);
        setStats(sRes.data || {});
        setActiveRuns(aRes.data || []);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
    const id = setInterval(async () => {
      try { const r = await getActiveRuns(); setActiveRuns(r.data || []); } catch { /* ignore */ }
    }, 5_000);
    return () => clearInterval(id);
  }, []);

  const thisMonth = stats.this_month ?? 247;
  const avgScore = stats.avg_score != null ? `${(Number(stats.avg_score) * 100).toFixed(1)}%` : "86.4%";
  const cacheHit = stats.cache_hit_rate != null ? `${Math.round(Number(stats.cache_hit_rate) * 100)}%` : "34%";
  const taskVal = stats.avg_task_score != null ? `${(Number(stats.avg_task_score) * 100).toFixed(1)}%` : "97.1%";

  return (
    <div className="sf-fadein">
      <PageHeader
        eyebrow="Workspace · Acme Corp"
        title="Dashboard"
        subtitle="Live operations across the 17-agent SOW pipeline. All systems healthy."
        actions={
          <>
            <Btn kind="ghost" icon={<Download className="w-3.5 h-3.5" />}>Export</Btn>
            <Link href="/generate">
              <Btn kind="primary" icon={<Plus className="w-3.5 h-3.5" />}>New SOW</Btn>
            </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatTile label="SOWs This Month" value={thisMonth} sub="+38 vs last" trend="+18.2%" accent={<FileText className="w-3.5 h-3.5" />} />
        <StatTile label="Avg Match Score" value={avgScore} sub="threshold ≥ 80%" trend="+2.1%" accent={<Sparkles className="w-3.5 h-3.5" />} />
        <StatTile label="Cache Hit Rate" value={cacheHit} sub="$8,420 saved" trend="+6%" accent={<RefreshCw className="w-3.5 h-3.5" />} />
        <StatTile label="Task Validation" value={taskVal} sub="4,820 checks" trend="+0.4%" accent={<CheckSquare className="w-3.5 h-3.5" />} />
      </div>

      {/* Active runs + Throughput */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="sf-card p-5 col-span-2">
          <Section title="Active Runs" hint={`${activeRuns.length} in flight · auto-refresh 5s`} right={<Badge kind="accent" dot>LIVE</Badge>}>
            {loading ? (
              <div className="text-[13px] text-[var(--ink-muted)] py-2">Loading…</div>
            ) : activeRuns.length === 0 ? (
              <div className="text-[13px] text-[var(--ink-muted)] py-4 text-center">No active runs</div>
            ) : (
              <div className="space-y-2">
                {activeRuns.map((r, i) => (
                  <ActiveRunRow
                    key={String(r.run_id ?? i)}
                    id={String(r.run_id ?? "run_unknown")}
                    client={String(r.client ?? "Unknown")}
                    type_={String(r.project_type ?? "Web App")}
                    step={String(r.current_step ?? "Running")}
                    pct={Number(r.progress_pct ?? 50)}
                    tasks={`${r.tasks_done ?? 0}/${r.tasks_total ?? "?"}`}
                    cache={(r.cache_type as "full" | "partial" | "miss") ?? "miss"}
                  />
                ))}
              </div>
            )}
          </Section>
        </div>

        <div className="sf-card p-5">
          <Section title="Throughput" hint="SOWs / hour · 24h">
            <div className="flex items-end justify-between gap-2 mt-1">
              <div>
                <div className="text-[28px] font-semibold tracking-tight">12.4</div>
                <div className="text-[11px] text-[var(--ink-muted)] font-mono">avg/hr</div>
              </div>
              <Sparkline values={THROUGHPUT} height={50} />
            </div>
            <div className="hairline-grad my-4" />
            <div className="space-y-2.5">
              <KPI label="Median latency" value="42.3s" />
              <KPI label="P95 latency" value="1m 18s" />
              <KPI label="Tokens / SOW" value="3,820" />
              <KPI label="Avg retries" value="1.2" />
            </div>
          </Section>
        </div>
      </div>

      {/* Agent perf + Provider routing + Errors */}
      <div className="grid grid-cols-3 gap-4">
        <div className="sf-card p-5">
          <Section title="Agent Performance" hint="last 24h pass rate">
            <div className="space-y-3">
              {([
                ["Preflight", 100, "ok"], ["Planner", 99, "ok"], ["Task Creator", 98, "ok"],
                ["Doc Parser", 96, "ok"], ["SOW Drafter", 89, "warn"], ["Validator", 94, "ok"],
                ["DFD Generator", 91, "warn"], ["Audit Logger", 100, "ok"],
              ] as [string, number, string][]).map(([n, v, k]) => (
                <div key={n}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="text-[var(--ink-muted)]">{n}</span>
                    <span className="font-mono">{v}%</span>
                  </div>
                  <ProgressBar value={v} color={k === "ok" ? "var(--ok)" : "var(--warn)"} height={4} />
                </div>
              ))}
            </div>
          </Section>
        </div>

        <div className="sf-card p-5">
          <Section title="LLM Provider Routing" hint="circuit breaker · last 1h">
            <div className="space-y-2.5">
              <ProviderRow name="Anthropic" model="claude-sonnet-4.5" status="ok" share={62} latency="142ms" />
              <ProviderRow name="OpenAI" model="gpt-4o" status="ok" share={24} latency="189ms" />
              <ProviderRow name="Google" model="gemini-2.5-pro" status="ok" share={11} latency="312ms" />
              <ProviderRow name="Groq" model="llama-3.1-70b" status="warn" share={3} latency="89ms" />
              <ProviderRow name="HuggingFace" model="mistral-large" status="idle" share={0} latency="—" />
            </div>
          </Section>
        </div>

        <div className="sf-card p-5">
          <Section title="Recent Errors" hint="dead-letter · 7 days" right={<Btn kind="ghost" size="sm">View all</Btn>}>
            <div className="space-y-2.5">
              <ErrorRow code="ERR_017" msg="Task Validator POST failed twice" run="run_8a2f" time="2m ago" />
              <ErrorRow code="ERR_009" msg="LLM rate limit on Anthropic" run="run_ff31" time="14m ago" />
              <ErrorRow code="ERR_006" msg="MySQL conn fail · FALLBACK_PRICING" run="run_22ab" time="1h ago" />
              <ErrorRow code="ERR_015" msg="Preflight: ChromaDB unreachable" run="run_77cd" time="3h ago" />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
