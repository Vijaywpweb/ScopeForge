"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Badge, Btn, StatTile, ProgressBar, PageHeader, Section } from "@/components/ui/primitives";
import { getAnalytics } from "@/src/lib/api";

// ── Static bar chart ──────────────────────────────────────────
function BarChart({ data }: { data: number[] }) {
  const max = Math.max(...data);
  return (
    <div className="flex items-end gap-1 h-44 mt-2">
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-sm bg-gradient-to-t from-[var(--accent-deep)] to-[var(--accent)] hover:opacity-80 transition"
          style={{ height: `${(v / max) * 100}%`, opacity: 0.4 + (i / data.length) * 0.6 }}
        />
      ))}
    </div>
  );
}

// ── Score distribution ────────────────────────────────────────
const SCORE_BUCKETS = [
  ["50–60", 4, "var(--err)"], ["60–70", 8, "var(--err)"],
  ["70–80", 12, "var(--warn)"], ["80–90", 38, "var(--ok)"], ["90–100", 38, "var(--ok)"],
] as [string, number, string][];

function ScoreDist() {
  const max = Math.max(...SCORE_BUCKETS.map((b) => b[1]));
  return (
    <div className="space-y-2.5 mt-1">
      {SCORE_BUCKETS.map(([l, v, c]) => (
        <div key={l}>
          <div className="flex justify-between text-[11px] font-mono mb-1">
            <span className="text-[var(--ink-muted)]">{l}</span>
            <span>{v}%</span>
          </div>
          <div className="w-full rounded bg-[var(--input-bg)] h-3 overflow-hidden">
            <div style={{ width: `${(v / max) * 100}%`, background: c }} className="h-full rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Donut chart ───────────────────────────────────────────────
function Donut({ data }: { data: [string, number, string][] }) {
  const total = data.reduce((s, d) => s + d[1], 0);
  let acc = 0;
  const r = 50, c = 60;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 120 120" width="120" height="120">
        {data.map(([, v, col], i) => {
          const start = (acc / total) * Math.PI * 2 - Math.PI / 2;
          acc += v;
          const end = (acc / total) * Math.PI * 2 - Math.PI / 2;
          const large = end - start > Math.PI ? 1 : 0;
          const x1 = c + r * Math.cos(start), y1 = c + r * Math.sin(start);
          const x2 = c + r * Math.cos(end), y2 = c + r * Math.sin(end);
          return <path key={i} d={`M ${c} ${c} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`} fill={col} opacity={0.85} />;
        })}
        <circle cx={c} cy={c} r={32} fill="var(--bg-card)" />
      </svg>
      <div className="space-y-1.5 text-[11px]">
        {data.map(([l, v, col]) => (
          <div key={l} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-sm" style={{ background: col }} />
            <span className="text-[var(--ink-muted)] flex-1">{l}</span>
            <span className="font-mono">{v}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Agent validation rows ─────────────────────────────────────
const AGENTS = [
  ["Preflight", 100], ["Planner", 99.4], ["Task Creator", 98.7], ["Doc Parser", 96.1],
  ["Chunker", 99.0], ["KB Retriever", 97.8], ["Semantic Cache", 99.9], ["Template", 100],
  ["Data Lookup", 95.2], ["SOW Drafter", 89.4], ["Validator", 94.3],
  ["DFD Generator", 91.6], ["Formatter", 99.8], ["Audit Logger", 100],
] as [string, number][];

const VOLUME_30D = [12, 14, 11, 18, 16, 14, 17, 22, 19, 15, 20, 24, 21, 18, 17, 23, 26, 22, 19, 20, 24, 28, 26, 22, 25, 29, 27, 24, 28, 32];

// ── Main page ─────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [filters, setFilters] = useState({ from: "", to: "", type: "" });
  const [volumeData, setVolumeData] = useState<{ count: number }[]>([]);
  const [passFailData, setPassFailData] = useState<{ passed?: number; failed?: number }[]>([]);
  const [costData, setCostData] = useState<{ total_cost?: number }[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [v, pf, c] = await Promise.all([
          getAnalytics("volume", filters),
          getAnalytics("passfail", filters),
          getAnalytics("provider_cost", filters),
        ]);
        if (Array.isArray(v.data) && v.data.length) setVolumeData(v.data);
        if (Array.isArray(pf.data) && pf.data.length) setPassFailData(pf.data);
        if (Array.isArray(c.data) && c.data.length) setCostData(c.data);
      } catch { /* use static data */ }
    };
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.from, filters.to, filters.type]);

  const summary = useMemo(() => ({
    totalVolume: volumeData.reduce((a, b) => a + Number(b.count || 0), 0) || 2184,
    totalPass: passFailData.reduce((a, b) => a + Number(b.passed || 0), 0),
    totalCost: costData.reduce((a, b) => a + Number(b.total_cost || 0), 0),
  }), [volumeData, passFailData, costData]);

  return (
    <div className="sf-fadein">
      <PageHeader
        eyebrow="Insights · last 30 days"
        title="Analytics"
        subtitle="Validation pass rates, retry patterns, cache efficiency, provider routing."
        actions={
          <>
            <Btn kind="ghost">Last 30 days</Btn>
            <Btn kind="ghost" icon={<Download className="w-3.5 h-3.5" />}>Export</Btn>
          </>
        }
      />

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatTile label="SOWs Generated" value={summary.totalVolume.toLocaleString()} trend="+12%" sub="vs prev period" />
        <StatTile label="Avg Validation" value="97.1%" trend="+0.4%" sub="task pass rate" />
        <StatTile label="Tokens / SOW" value="3,820" trend="−320" sub="cache savings" />
        <StatTile label="Cost Saved" value="$8,420" trend="+$1.2k" sub="from cache" />
      </div>

      {/* Date filters */}
      <div className="flex items-center gap-3 mb-6">
        <input type="date" value={filters.from} onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value }))}
          className="h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--input-bg)] text-[12px] outline-none focus:border-[var(--accent)] text-[var(--ink)]" />
        <span className="text-[var(--ink-dim)] text-[12px]">to</span>
        <input type="date" value={filters.to} onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value }))}
          className="h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--input-bg)] text-[12px] outline-none focus:border-[var(--accent)] text-[var(--ink)]" />
        <select value={filters.type} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}
          className="h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--input-bg)] text-[12px] outline-none focus:border-[var(--accent)] text-[var(--ink)]">
          <option value="">All project types</option>
          <option>Web App</option><option>Mobile App</option><option>Data Pipeline</option>
          <option>ML Platform</option><option>IoT</option>
        </select>
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="sf-card p-5 col-span-2">
          <Section title="SOW Volume" hint="daily · 30 days">
            <BarChart data={VOLUME_30D} />
          </Section>
        </div>
        <div className="sf-card p-5">
          <Section title="Score Distribution">
            <ScoreDist />
          </Section>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-2 gap-4">
        {/* Task validation by agent */}
        <div className="sf-card p-5">
          <Section title="Task Validation by Agent" hint="POST-check pass rate">
            <div className="space-y-2.5">
              {AGENTS.map(([a, v]) => (
                <div key={a} className="flex items-center gap-3">
                  <span className="text-[12px] w-32 truncate text-[var(--ink-muted)]">{a}</span>
                  <div className="flex-1">
                    <ProgressBar value={v} color={v >= 95 ? "var(--ok)" : v >= 90 ? "var(--warn)" : "var(--err)"} height={4} />
                  </div>
                  <span className="font-mono text-[11px] w-12 text-right">{v.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </Section>
        </div>

        {/* Right 2×2 grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="sf-card p-5">
            <Section title="Cache Performance">
              <Donut data={[["full", 34, "var(--ok)"], ["partial", 22, "var(--warn)"], ["miss", 44, "var(--ink-dim)"]]} />
            </Section>
          </div>
          <div className="sf-card p-5">
            <Section title="Retries">
              <Donut data={[["1 attempt", 78, "var(--accent)"], ["2 attempts", 17, "var(--info)"], ["3 attempts", 5, "var(--err)"]]} />
            </Section>
          </div>
          <div className="sf-card p-5 col-span-2">
            <Section title="Top Project Types">
              <div className="space-y-2 mt-1 text-[12px]">
                {([["Web App", 42], ["Mobile App", 21], ["Data Pipeline", 14], ["ML Platform", 11], ["IoT", 7], ["Other", 5]] as [string, number][]).map(([t, v]) => (
                  <div key={t}>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--ink-muted)]">{t}</span>
                      <span className="font-mono">{v}%</span>
                    </div>
                    <ProgressBar value={v} color="var(--accent)" height={3} />
                  </div>
                ))}
              </div>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}
