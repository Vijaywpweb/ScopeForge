"use client";

import mermaid from "mermaid";
import { useEffect, useMemo, useState } from "react";
import { downloadSOP, getSOPById, getSOPs } from "../../src/lib/api";

export default function LibraryPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sops, setSops] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedSOP, setSelectedSOP] = useState<any>(null);
  const [filterType, setFilterType] = useState("");
  const [sortVal, setSortVal] = useState("date");
  const dfdCode = useMemo(() => selectedSOP?.dfd_mermaid || "", [selectedSOP]);

  useEffect(() => {
    getSOPs({})
      .then((r) => setSops(r.data || []))
      .catch(() => setSops([]));
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      getSOPs({ search, type: filterType || undefined, sort: sortVal })
        .then((r) => setSops(r.data || []))
        .catch(() => {});
    }, 400);
    return () => clearTimeout(id);
  }, [search, filterType, sortVal]);

  useEffect(() => {
    if (!dfdCode) return;
    mermaid.initialize({ startOnLoad: false });
    mermaid.run({ querySelector: ".mermaid" });
  }, [dfdCode]);

  const handleSelectSOP = async (sop: any) => {
    setLoading(true);
    setError(null);
    try {
      const r = await getSOPById(sop.id || sop.sow_id || sop.run_id);
      setSelectedSOP(r.data);
    } catch {
      setError("Failed to load SOW");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (sop: any) => {
    try {
      const sopId = sop.id || sop.sow_id || sop.run_id;
      const res = await downloadSOP(sopId);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `sow_${sopId}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Download failed");
    }
  };

  return (
    <div className="sf-fadein">
      <h1 className="text-[28px] font-semibold tracking-tight mb-2">SOW Library</h1>
      <p className="text-[14px] text-[var(--ink-muted)] mb-6">Generated SOWs are versioned and scored.</p>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <input
          className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
          placeholder="Search client/project..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          <option value="web_app">Web App</option>
          <option value="mobile_app">Mobile App</option>
          <option value="api">API</option>
          <option value="data_platform">Data Platform</option>
        </select>
        <select
          className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
          value={sortVal}
          onChange={(e) => setSortVal(e.target.value)}
        >
          <option value="date">Date</option>
          <option value="score">Score</option>
          <option value="client">Client</option>
        </select>
      </div>
      <div className="sf-card overflow-hidden">
        <div className="grid grid-cols-5 gap-4 px-5 py-3 border-b border-[var(--line)] bg-[var(--bg-soft)] text-[10px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">
          <span>SOW ID</span><span>Client</span><span>Type</span><span>Date</span><span>Score</span>
        </div>
        {sops.map((sop, idx) => {
          const score = Number(sop.score ?? 0);
          const cacheType = String(sop.cache_hit_type || "miss").toLowerCase();
          return (
            <div
              key={sop.id || `${sop.client}-${idx}`}
              className="grid grid-cols-5 gap-4 px-5 py-3.5 border-b border-[var(--line)]/60 cursor-pointer"
              onClick={() => handleSelectSOP(sop)}
            >
              <span className="font-mono">{sop.id || sop.sow_id || sop.run_id || "-"}</span>
              <span>{sop.client || "-"}</span>
              <span>{sop.project_type || "-"}</span>
              <span>{sop.generated_at || sop.date || "-"}</span>
              <span className="flex items-center gap-2">
                <span className={score >= 0.8 ? "text-[var(--ok)]" : "text-[var(--err)]"}>{score.toFixed(2)}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-md border border-[var(--line)]">
                  {cacheType === "full" ? "FULL HIT" : cacheType === "partial" ? "PARTIAL" : "MISS"}
                </span>
                <button
                  type="button"
                  className="text-[10px] underline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(sop);
                  }}
                >
                  Download
                </button>
              </span>
            </div>
          );
        })}
      </div>
      {error && <div className="mt-3 text-[12px] text-[var(--err)]">{error}</div>}
      {selectedSOP && (
        <div className="sf-card p-5 mt-4">
          <div className="text-[12px] font-medium mb-3">Preview</div>
          <div className="text-[12px] whitespace-pre-wrap">{selectedSOP.sow_text || selectedSOP.text || "No text preview"}</div>
          {dfdCode && (
            <div className="mt-4">
              <div className="text-[12px] font-medium mb-2">DFD</div>
              <div className="mermaid">{`graph LR\n${dfdCode.replace(/^graph LR\s*/i, "")}`}</div>
            </div>
          )}
        </div>
      )}
      {loading && <div className="mt-3 text-[12px] text-[var(--ink-dim)]">Loading...</div>}
    </div>
  );
}
