"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getAnalytics } from "../../src/lib/api";
import { StatTile } from "@/components/ui/primitives";

export default function AnalyticsPage() {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ from: "", to: "", type: "" });
  const [volumeData, setVolumeData] = useState<any[]>([]);
  const [scoreData, setScoreData] = useState<any[]>([]);
  const [passFailData, setPassFailData] = useState<any[]>([]);
  const [retryData, setRetryData] = useState<any[]>([]);
  const [cacheData, setCacheData] = useState<any[]>([]);
  const [typesData, setTypesData] = useState<any[]>([]);
  const [taskValData, setTaskValData] = useState<any[]>([]);
  const [costData, setCostData] = useState<any[]>([]);

  const loadChart = async (key: string, type: string, setter: (v: any[]) => void, transform?: (v: any[]) => any[]) => {
    setLoading((prev) => ({ ...prev, [key]: true }));
    try {
      const r = await getAnalytics(type, filters);
      const data = Array.isArray(r.data) ? r.data : [];
      setter(transform ? transform(data) : data);
    } catch {
      setError("Failed to load analytics");
      setter([]);
    } finally {
      setLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  useEffect(() => {
    loadChart("volume", "volume", setVolumeData);
    loadChart("scores", "scores", setScoreData, (rows) => {
      const buckets = Array.from({ length: 10 }).map((_, i) => ({
        range: `${i * 10}-${i * 10 + 9}`,
        count: 0,
      }));
      rows.forEach((r: any) => {
        const score = Number(r.score || 0);
        const idx = Math.max(0, Math.min(9, Math.floor(score * 10)));
        buckets[idx].count += 1;
      });
      return buckets;
    });
    loadChart("passfail", "passfail", setPassFailData);
    loadChart("retries", "retries", setRetryData);
    loadChart("cache", "cache", setCacheData);
    loadChart("types", "types", setTypesData);
    loadChart("taskval", "task_validation", setTaskValData);
    loadChart("cost", "provider_cost", setCostData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.from, filters.to, filters.type]);

  const summary = useMemo(() => {
    const totalVolume = volumeData.reduce((a, b) => a + Number(b.count || 0), 0);
    const totalPass = passFailData.reduce((a, b) => a + Number(b.passed || 0), 0);
    const totalFail = passFailData.reduce((a, b) => a + Number(b.failed || 0), 0);
    const totalCost = costData.reduce((a, b) => a + Number(b.total_cost || 0), 0);
    return { totalVolume, totalPass, totalFail, totalCost };
  }, [volumeData, passFailData, costData]);

  const renderCard = (key: string, title: string, data: any[], chart: React.ReactNode) => (
    <div className="sf-card p-5">
      <div className="text-[12px] font-medium mb-3">{title}</div>
      {loading[key] ? (
        <div className="h-[300px] sf-card-soft animate-pulse" />
      ) : data.length === 0 ? (
        <div className="h-[300px] grid place-items-center text-[12px] text-[var(--ink-dim)]">No data yet</div>
      ) : (
        chart
      )}
    </div>
  );

  return (
    <div className="sf-fadein">
      <h1 className="text-[28px] font-semibold tracking-tight mb-2">Analytics</h1>
      <p className="text-[14px] text-[var(--ink-muted)] mb-6">Validation rates, retries, cache efficiency, provider routing.</p>
      <div className="grid grid-cols-3 gap-3 mb-6">
        <input
          type="date"
          className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
          value={filters.from}
          onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value }))}
        />
        <input
          type="date"
          className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
          value={filters.to}
          onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value }))}
        />
        <input
          className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
          placeholder="Type"
          value={filters.type}
          onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}
        />
      </div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatTile label="SOWs Generated" value={String(summary.totalVolume)} />
        <StatTile label="Passed" value={String(summary.totalPass)} />
        <StatTile label="Failed" value={String(summary.totalFail)} />
        <StatTile label="Provider Cost" value={`$${summary.totalCost.toFixed(2)}`} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {renderCard(
          "volume",
          "SOW Volume",
          volumeData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={volumeData}>
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#8B7CFF" />
            </BarChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "scores",
          "Score Distribution",
          scoreData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={scoreData}>
              <XAxis dataKey="range" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#4ADE80" />
            </BarChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "passfail",
          "Pass/Fail",
          passFailData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={passFailData}>
              <XAxis dataKey="project_type" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="passed" fill="#4ADE80" />
              <Bar dataKey="failed" fill="#FF6E7A" />
            </BarChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "retries",
          "Retries",
          retryData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={retryData}>
              <XAxis dataKey="attempts" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#F5C451" />
            </BarChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "cache",
          "Cache Hits",
          cacheData,
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={cacheData} dataKey="count" nameKey="cache_hit_type" outerRadius={110}>
                {cacheData.map((_: any, i: number) => (
                  <Cell key={i} fill={["#4ADE80", "#F5C451", "#FF6E7A"][i % 3]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "types",
          "Project Types",
          typesData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={typesData}>
              <XAxis dataKey="project_type" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#60A5FA" />
            </BarChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "taskval",
          "Task Validation",
          taskValData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={taskValData}>
              <XAxis dataKey="agent" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="passed" fill="#4ADE80" />
              <Bar dataKey="total" fill="#8B7CFF" />
            </BarChart>
          </ResponsiveContainer>
        )}
        {renderCard(
          "cost",
          "Provider Cost",
          costData,
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={costData}>
              <XAxis dataKey="provider_used" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="total_cost" fill="#FF7CC9" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      {error && <div className="mt-4 text-[12px] text-[var(--err)]">{error}</div>}
    </div>
  );
}
