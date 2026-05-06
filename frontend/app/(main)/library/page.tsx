"use client";

import mermaid from "mermaid";
import { useEffect, useMemo, useState } from "react";
import { Filter, Download, ExternalLink } from "lucide-react";
import {
  Badge, Btn, StatTile, ProgressBar, PageHeader,
} from "@/components/ui/primitives";
import { downloadSOP, getSOPById, getSOPs } from "@/src/lib/api";

// ── Design demo data (shown when API returns empty) ───────────
const DEMO_SOWS = [
  { id: "SOW-2841", client: "Acme Corp",      project_type: "Web App",       generated_at: "2026-05-04", score: 0.942, attempts: 1, cache_hit_type: "miss",    status: "passed" },
  { id: "SOW-2840", client: "Northwind",      project_type: "Mobile App",    generated_at: "2026-05-04", score: 0.886, attempts: 2, cache_hit_type: "partial",  status: "passed" },
  { id: "SOW-2839", client: "Globex",         project_type: "Data Pipeline", generated_at: "2026-05-03", score: 0.910, attempts: 1, cache_hit_type: "full",     status: "passed" },
  { id: "SOW-2838", client: "Initech",        project_type: "Web App",       generated_at: "2026-05-03", score: 0.784, attempts: 3, cache_hit_type: "miss",     status: "failed" },
  { id: "SOW-2837", client: "Stark",          project_type: "ML Platform",   generated_at: "2026-05-02", score: 0.961, attempts: 1, cache_hit_type: "full",     status: "passed" },
  { id: "SOW-2836", client: "Wayne Ent.",     project_type: "Web App",       generated_at: "2026-05-02", score: 0.839, attempts: 2, cache_hit_type: "partial",  status: "passed" },
  { id: "SOW-2835", client: "Cyberdyne",      project_type: "IoT",           generated_at: "2026-05-01", score: 0.812, attempts: 1, cache_hit_type: "miss",     status: "passed" },
  { id: "SOW-2834", client: "Tyrell Corp",    project_type: "ML Platform",   generated_at: "2026-05-01", score: 0.905, attempts: 1, cache_hit_type: "full",     status: "passed" },
];

interface SOP {
  id: string; client: string; project_type: string; generated_at: string;
  score: number; attempts: number; cache_hit_type: string; status: string;
  sow_text?: string; dfd_mermaid?: string;
}

export default function LibraryPage() {
  const [sops, setSops] = useState<SOP[]>(DEMO_SOWS);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [sortVal, setSortVal] = useState("date");
  const [selectedSOP, setSelectedSOP] = useState<SOP | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dfdCode = useMemo(() => selectedSOP?.dfd_mermaid || "", [selectedSOP]);

  useEffect(() => {
    getSOPs({}).then((r) => { if (r.data?.length) setSops(r.data); }).catch(() => {});
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      getSOPs({ search, type: filterType || undefined, sort: sortVal })
        .then((r) => { if (r.data?.length) setSops(r.data); })
        .catch(() => {});
    }, 400);
    return () => clearTimeout(id);
  }, [search, filterType, sortVal]);

  useEffect(() => {
    if (dfdCode) {
      mermaid.initialize({ startOnLoad: false, theme: "dark" });
      mermaid.run({ querySelector: ".mermaid" }).catch(() => {});
    }
  }, [dfdCode]);

  const handleSelect = async (sop: SOP) => {
    setLoading(true); setError(null);
    try {
      const r = await getSOPById(sop.id);
      setSelectedSOP({ ...sop, ...r.data });
    } catch { setSelectedSOP(sop); }
    setLoading(false);
  };

  const handleDownload = async (sop: SOP, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      const res = await downloadSOP(sop.id);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = `sow_${sop.id}.xlsx`; a.click();
      URL.revokeObjectURL(url);
    } catch { setError("Download failed"); }
  };

  const avgScore = sops.length ? sops.reduce((s, x) => s + x.score, 0) / sops.length : 0;
  const passRate = sops.length ? (sops.filter((s) => s.status === "passed").length / sops.length) * 100 : 0;
  const cacheHit = sops.length ? (sops.filter((s) => s.cache_hit_type === "full").length / sops.length) * 100 : 0;

  return (
    <div className="sf-fadein">
      <PageHeader
        eyebrow="Archive"
        title="SOW Library"
        subtitle="Every generated SOW is versioned, scored, and re-embedded for the cache."
        actions={
          <>
            <Btn kind="ghost" icon={<Filter className="w-3.5 h-3.5" />}>Filter</Btn>
            <Btn kind="ghost" icon={<Download className="w-3.5 h-3.5" />}>Export</Btn>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatTile label="Total SOWs" value={sops.length.toLocaleString()} />
        <StatTile label="Avg Score" value={`${(avgScore * 100).toFixed(1)}%`} trend="+1.4%" />
        <StatTile label="Pass Rate" value={`${passRate.toFixed(1)}%`} trend="+0.8%" />
        <StatTile label="Cache Hit" value={`${cacheHit.toFixed(0)}%`} trend="+6%" />
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-9 px-3 text-[12px] gap-2 flex-1 max-w-xs">
          <svg xmlns="http://www.w3.org/2000/svg" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, project…" className="bg-transparent outline-none flex-1 text-[var(--ink)]" />
        </div>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
          className="h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--input-bg)] text-[12px] outline-none focus:border-[var(--accent)] text-[var(--ink)]">
          <option value="">All Types</option>
          <option>Web App</option><option>Mobile App</option><option>Data Pipeline</option>
          <option>ML Platform</option><option>IoT</option>
        </select>
        <select value={sortVal} onChange={(e) => setSortVal(e.target.value)}
          className="h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--input-bg)] text-[12px] outline-none focus:border-[var(--accent)] text-[var(--ink)]">
          <option value="date">Date</option><option value="score">Score</option><option value="client">Client</option>
        </select>
      </div>

      {/* Table */}
      <div className="sf-card overflow-hidden">
        <div className="grid grid-cols-[120px_1.4fr_1fr_110px_140px_60px_110px_90px_44px] gap-4 px-5 py-3 border-b border-[var(--line)] bg-[var(--bg-soft)] text-[10px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">
          <span>SOW ID</span><span>Client</span><span>Type</span><span>Date</span>
          <span>Score</span><span>Att.</span><span>Cache</span><span>Status</span><span />
        </div>
        {sops.map((sop, i) => {
          const ck = { full: "ok", partial: "warn", miss: "neutral" }[sop.cache_hit_type] as "ok" | "warn" | "neutral";
          return (
            <div
              key={sop.id || i}
              onClick={() => handleSelect(sop)}
              className="grid grid-cols-[120px_1.4fr_1fr_110px_140px_60px_110px_90px_44px] gap-4 px-5 py-3.5 border-b border-[var(--line)]/60 hover:bg-[var(--accent-soft)] last:border-0 items-center cursor-pointer"
            >
              <span className="font-mono text-[12px] text-[var(--ink-muted)]">{sop.id}</span>
              <span className="text-[13px] font-medium">{sop.client}</span>
              <span className="text-[12px] text-[var(--ink-muted)]">{sop.project_type}</span>
              <span className="font-mono text-[11px] text-[var(--ink-dim)]">{sop.generated_at}</span>
              <div className="flex items-center gap-2">
                <ProgressBar value={sop.score * 100} color={sop.score >= 0.8 ? "var(--ok)" : "var(--warn)"} height={4} />
                <span className="font-mono text-[12px] w-12 text-right">{(sop.score * 100).toFixed(1)}%</span>
              </div>
              <span className="font-mono text-[12px] text-[var(--ink-muted)]">{sop.attempts}/3</span>
              <Badge kind={ck}>{sop.cache_hit_type}</Badge>
              <Badge kind={sop.status === "passed" ? "ok" : "err"} dot>{sop.status}</Badge>
              <button onClick={(e) => handleDownload(sop, e)} title="Download"
                className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {error && <div className="mt-3 text-[12px] text-[var(--err)]">{error}</div>}

      {/* Preview panel */}
      {selectedSOP && (
        <div className="sf-card p-5 mt-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[13px] font-medium">{selectedSOP.client} · {selectedSOP.project_type}</div>
            <Btn kind="ghost" size="sm" icon={<Download className="w-3 h-3" />}
              onClick={() => handleDownload(selectedSOP)}>Download</Btn>
          </div>
          {loading ? (
            <div className="text-[12px] text-[var(--ink-muted)]">Loading…</div>
          ) : (
            <div className="text-[12px] whitespace-pre-wrap text-[var(--ink-muted)] leading-relaxed max-h-96 overflow-y-auto">
              {selectedSOP.sow_text || "Preview not available for this SOW."}
            </div>
          )}
          {dfdCode && (
            <div className="mt-4">
              <div className="text-[12px] font-medium mb-2">Data Flow Diagram</div>
              <div className="mermaid">{dfdCode}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
