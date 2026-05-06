"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getAdminConfig,
  getFailedRuns,
  getLLMHealth,
  getLLMModels,
  getLLMProviders,
  retryRun,
  testLLMProvider,
  updateAdminConfig,
  updateLLMConfig,
} from "../../src/lib/api";

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminKey, setAdminKey] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem("adminKey") || "" : ""
  );
  const [providers, setProviders] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [fallbackOrder, setFallbackOrder] = useState<string[]>([]);
  const [healthResults, setHealthResults] = useState<any>(null);
  const [config, setConfig] = useState<Record<string, any>>({});
  const [failedRuns, setFailedRuns] = useState<any[]>([]);
  const [showAdminKeyModal, setShowAdminKeyModal] = useState(() => !adminKey);

  useEffect(() => {
    getLLMProviders()
      .then((r) => {
        const data = r.data || [];
        setProviders(data);
        if (!selectedProvider && data.length > 0) {
          setSelectedProvider(data[0].name);
        }
      })
      .catch(() => setProviders([]));
  }, [selectedProvider]);

  useEffect(() => {
    if (!selectedProvider) return;
    getLLMModels(selectedProvider)
      .then((r) => setModels(Array.isArray(r.data) ? r.data : []))
      .catch(() => setModels([]));
  }, [selectedProvider]);

  useEffect(() => {
    if (!adminKey) return;
    getAdminConfig(adminKey)
      .then((r) => {
        setConfig(r.data || {});
        const order = r.data?.LLM_FALLBACK_ORDER;
        if (Array.isArray(order)) setFallbackOrder(order);
      })
      .catch(() => {});
    getFailedRuns()
      .then((r) => setFailedRuns(r.data || []))
      .catch(() => setFailedRuns([]));
  }, [adminKey]);

  const healthRows = useMemo(() => {
    if (!healthResults || typeof healthResults !== "object") return [];
    return Object.entries(healthResults).map(([name, val]: any) => ({
      name,
      latency: val?.latency_ms ?? "-",
      available: !!val?.available,
      configured: !!val?.configured,
    }));
  }, [healthResults]);

  const onProviderChange = async (provider: string) => {
    setSelectedProvider(provider);
    if (!adminKey) return;
    try {
      await updateLLMConfig(adminKey, { key: "LLM_PROVIDER", value: provider });
    } catch {
      setError("Failed to update provider");
    }
  };

  const moveFallback = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= fallbackOrder.length) return;
    const next = [...fallbackOrder];
    [next[index], next[target]] = [next[target], next[index]];
    setFallbackOrder(next);
    if (!adminKey) return;
    try {
      await updateLLMConfig(adminKey, { key: "LLM_FALLBACK_ORDER", value: next });
    } catch {
      setError("Failed to update fallback order");
    }
  };

  const runTestAll = async () => {
    setLoading(true);
    try {
      const r = await getLLMHealth();
      setHealthResults(r.data);
      if (selectedProvider) {
        await testLLMProvider({ provider: selectedProvider, model: "", prompt: "ping" });
      }
    } catch {
      setError("Test all failed");
    } finally {
      setLoading(false);
    }
  };

  const onConfigChange = async (key: string, value: any) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    if (!adminKey) return;
    try {
      await updateAdminConfig(adminKey, { key, value });
    } catch {
      setError("Failed to update config");
    }
  };

  const saveAdminKey = () => {
    localStorage.setItem("adminKey", adminKey);
    setShowAdminKeyModal(false);
  };

  const handleRetry = async (runId: string) => {
    await retryRun(runId);
    router.push(`/progress/${runId}`);
  };

  return (
    <div className="sf-fadein">
      <h1 className="text-[28px] font-semibold tracking-tight mb-2">Settings</h1>
      <p className="text-[14px] text-[var(--ink-muted)] mb-6">Workspace configuration, provider routing, users, and security.</p>
      {showAdminKeyModal && (
        <div className="sf-card p-5 mb-4">
          <div className="text-[14px] font-semibold mb-2">Admin Key Required</div>
          <input
            className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px] w-full"
            placeholder="Enter admin key"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
          />
          <button
            type="button"
            onClick={saveAdminKey}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-9 px-3.5 text-[13px] bg-[var(--accent)] text-white hover:opacity-90 border-transparent mt-3"
          >
            Save Key
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="sf-card p-5">
          <div className="text-[14px] font-semibold mb-2">General</div>
          <div className="text-[12px] text-[var(--ink-muted)] mb-3">Workspace defaults, appearance and timezone controls.</div>
          <div className="space-y-2">
            {Object.entries(config).map(([key, value]) => (
              <input
                key={key}
                className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px] w-full"
                value={String(value ?? "")}
                onChange={(e) => onConfigChange(key, e.target.value)}
              />
            ))}
          </div>
        </div>
        <div className="sf-card p-5">
          <div className="text-[14px] font-semibold mb-2">Pipeline</div>
          <div className="text-[12px] text-[var(--ink-muted)] mb-3">Thresholds, retries, chunking and timeout settings.</div>
          <div className="space-y-2">
            {providers.map((p) => (
              <label key={p.name} className="flex items-center gap-2 text-[12px]">
                <input
                  type="radio"
                  name="provider"
                  checked={selectedProvider === p.name}
                  onChange={() => onProviderChange(p.name)}
                />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {fallbackOrder.map((item, idx) => (
              <div key={item} className="sf-card-soft p-2 flex items-center justify-between">
                <span className="text-[12px]">{item}</span>
                <div className="flex gap-1">
                  <button type="button" className="text-[11px]" onClick={() => moveFallback(idx, -1)}>Up</button>
                  <button type="button" className="text-[11px]" onClick={() => moveFallback(idx, 1)}>Down</button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={runTestAll}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-9 px-3.5 text-[13px] bg-[var(--accent)] text-white hover:opacity-90 border-transparent mt-3 disabled:opacity-60"
          >
            Test All
          </button>
          {healthRows.length > 0 && (
            <div className="mt-3 text-[12px]">
              {healthRows.map((row) => (
                <div key={row.name} className="flex justify-between py-1 border-b border-[var(--line)]/50">
                  <span>{row.name}</span>
                  <span>{row.available ? `${row.latency}ms` : "unavailable"}</span>
                </div>
              ))}
            </div>
          )}
          {models.length > 0 && (
            <div className="mt-3 text-[11px] text-[var(--ink-dim)]">
              Models: {models.map((m) => m.model_id || "").filter(Boolean).join(", ")}
            </div>
          )}
        </div>
      </div>
      <div className="sf-card p-5 mt-4">
        <div className="text-[14px] font-semibold mb-2">Failed Runs</div>
        <div className="space-y-2">
          {failedRuns.map((run) => (
            <div key={run.run_id} className="sf-card-soft p-3 flex items-center justify-between">
              <div>
                <div className="text-[12px]">{run.run_id}</div>
                <div className="text-[11px] text-[var(--ink-dim)]">{(run.error_log || []).join(" | ") || "No error log"}</div>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-8 px-3 text-[12px] bg-transparent text-[var(--ink)] border-[var(--line-strong)]"
                onClick={() => handleRetry(run.run_id)}
              >
                Retry
              </button>
            </div>
          ))}
        </div>
      </div>
      {error && <div className="mt-4 text-[12px] text-[var(--err)]">{error}</div>}
    </div>
  );
}
