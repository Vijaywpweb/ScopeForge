"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getActiveRuns, getHealth, getSOPs, getStatsSummary } from "../src/lib/api";
import { StatTile, Section, Badge, Btn } from "@/components/ui/primitives";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [activeRuns, setActiveRuns] = useState<any[]>([]);
  const [recentSOPs, setRecentSOPs] = useState<any[]>([]);

  useEffect(() => {
    const fetchHealth = () =>
      getHealth()
        .then((r) => setHealth(r.data))
        .catch(() => setHealth(null));
    fetchHealth();
    const id = setInterval(fetchHealth, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    getStatsSummary()
      .then((r) => setStats(r.data))
      .catch(() => setStats(null));
    getSOPs({ limit: 5, sort: "date" })
      .then((r) => setRecentSOPs(r.data || []))
      .catch(() => setRecentSOPs([]));
  }, []);

  useEffect(() => {
    const fetchRuns = () =>
      getActiveRuns()
        .then((r) => setActiveRuns(r.data || []))
        .catch(() => {});
    fetchRuns();
    const id = setInterval(fetchRuns, 5000);
    return () => clearInterval(id);
  }, []);

  const healthServices = useMemo(() => {
    const source = health || {};
    return [
      { key: "chromadb", label: "ChromaDB" },
      { key: "mysql", label: "MySQL" },
      { key: "anthropic", label: "Anthropic" },
    ].map((item) => ({
      ...item,
      status: source?.[item.key]?.status || "fail",
      latency_ms: source?.[item.key]?.latency_ms ?? "-",
    }));
  }, [health]);

  const thisMonthCount = stats?.this_month_count ?? stats?.count ?? 0;
  const avgScore = stats?.avg_score ?? 0;
  const cacheHitRate = stats?.cache_hit_breakdown?.find?.((x: any) => x.cache_hit_type === "full")?.cnt ?? 0;
  const validationScore = avgScore;

  return (
    <div className="sf-fadein">
      <div className="flex items-start justify-between mb-7">
        <div>
          <div className="text-[11px] font-mono text-[var(--ink-dim)] uppercase tracking-widest mb-2">Workspace · Acme Corp</div>
          <h1 className="text-[28px] font-semibold tracking-tight leading-tight">Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <div onClick={() => router.push("/generate")}><Btn>New SOW</Btn></div>
          <div onClick={() => router.push("/kb")}><Btn kind="ghost">Upload KB</Btn></div>
          <div onClick={() => router.push("/library")}><Btn kind="ghost">View Library</Btn></div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatTile label="SOWs This Month" value={String(thisMonthCount)} sub="Live from /api/stats/summary" />
        <StatTile label="Avg Match Score" value={`${Number(avgScore || 0).toFixed(2)}`} sub="threshold ≥ 80%" />
        <StatTile label="Cache Hit Rate" value={String(cacheHitRate)} sub="full cache hits" />
        <StatTile label="Task Validation" value={`${Number(validationScore || 0).toFixed(2)}`} sub="avg score proxy" />
      </div>
      <div className="sf-card p-5">
        <Section title="Active Runs" hint="3 in flight · auto-refresh 5s">
          <div className="space-y-2">
            {activeRuns.length === 0 && (
              <div className="sf-card-soft p-3.5 flex items-center justify-between"><span>No active runs</span><Badge dot>IDLE</Badge></div>
            )}
            {activeRuns.map((run) => (
              <div
                key={run.run_id}
                className="sf-card-soft p-3.5 flex items-center justify-between cursor-pointer"
                onClick={() => router.push(`/progress/${run.run_id}`)}
              >
                <span>{run.run_id}</span>
                <Badge kind="accent" dot>{String(run.current_step || "RUNNING").toUpperCase()}</Badge>
              </div>
            ))}
          </div>
        </Section>
        <div className="hairline-grad my-4" />
        <Section title="System Health" hint="Auto refresh 30s">
          <div className="space-y-2">
            {healthServices.map((svc) => (
              <div key={svc.key} className="sf-card-soft p-3.5 flex items-center justify-between">
                <span>{svc.label}</span>
                <Badge kind={svc.status === "ok" ? "ok" : "err"}>{svc.status === "ok" ? `${svc.latency_ms}ms` : "FAIL"}</Badge>
              </div>
            ))}
          </div>
        </Section>
        <div className="hairline-grad my-4" />
        <Section title="Recent SOPs" hint="Latest 5">
          <div className="space-y-2">
            {recentSOPs.length === 0 && (
              <div className="sf-card-soft p-3.5 flex items-center justify-between"><span>No SOPs found</span><Badge dot>EMPTY</Badge></div>
            )}
            {recentSOPs.map((sop, idx) => (
              <div
                key={sop.id || `${sop.client}-${idx}`}
                className="sf-card-soft p-3.5 flex items-center justify-between cursor-pointer"
                onClick={() => router.push("/library")}
              >
                <span>{sop.client || "Unknown Client"} · {sop.project_type || "SOW"}</span>
                <Badge>{sop.score !== undefined ? `${Number(sop.score).toFixed(2)}` : "VIEW"}</Badge>
              </div>
            ))}
          </div>
        </Section>
      </div>
      {error && <div className="mt-4 text-[12px] text-[var(--err)]">{error}</div>}
      <button type="button" onClick={() => setLoading((v) => !v)} className="hidden" aria-hidden="true" />
    </div>
  );
}
