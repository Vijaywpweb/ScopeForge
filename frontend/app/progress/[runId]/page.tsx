"use client";

import mermaid from "mermaid";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { cancelRun, downloadTaskSheet, getRunPlan, getRunTasks } from "../../../src/lib/api";
import { Badge } from "@/components/ui/primitives";

export default function ProgressPage() {
  const { runId } = useParams<{ runId: string }>();
  const router = useRouter();
  const [loading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runData, setRunData] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("pipeline");
  const dfdCode = useMemo(() => {
    if (!String(runData?.current_step || "").includes("drafting_complete")) {
      return "";
    }
    return runData?.plan?.dfd?.dfd_mermaid || plan?.dfd?.dfd_mermaid || "";
  }, [runData, plan]);

  useEffect(() => {
    if (!runId) return;
    let done = false;
    const es = new EventSource(`/api/generate/${runId}/stream`);
    es.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data);
        setRunData(d);
        setTasks(d.task_list || []);
        if (d.current_step === "audit_complete" || d.current_step === "failed") {
          done = true;
          es.close();
          if (d.current_step === "failed") setError(d.error || "Pipeline failed");
        }
      } catch {
        setError("Invalid stream payload");
      }
    };
    es.onerror = () => {
      if (!done) setError("Stream disconnected");
      es.close();
    };
    return () => es.close();
  }, [runId]);

  useEffect(() => {
    if (runId) {
      getRunPlan(runId)
        .then((r: { data: unknown }) => setPlan(r.data))
        .catch(() => setError("Unable to fetch plan"));
      getRunTasks(runId)
        .then((r: { data: unknown[] }) => setTasks(r.data || []))
        .catch(() => setError("Unable to fetch tasks"));
    }
  }, [runId]);

  useEffect(() => {
    if (dfdCode) {
      mermaid.initialize({ startOnLoad: false });
      mermaid.run({ querySelector: ".mermaid" });
    }
  }, [dfdCode]);

  const handleDownloadTaskSheet = async () => {
    if (!runId) return;
    try {
      const res = await downloadTaskSheet(runId);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `tasks_${runId}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("TaskSheet download failed");
    }
  };

  const handleCancel = async () => {
    if (!runId) return;
    try {
      await cancelRun(runId);
      router.push("/generate");
    } catch {
      setError("Cancel failed");
    }
  };

  const currentStep = String(runData?.current_step || "");
  const score = runData?.score ?? 0;
  const retryCount = Number(runData?.retry_count || 0);
  const cacheHitType = String(runData?.cache_result?.hit_type || "miss").toLowerCase();
  const stepClass = (stepKey: string) =>
    currentStep.includes(stepKey) ? "sf-card-soft p-3 border-[color-mix(in_srgb,var(--accent)_40%,transparent)]" : "sf-card-soft p-3";

  return (
    <div className="sf-fadein">
      <h1 className="text-[26px] font-semibold tracking-tight">Acme Corp · Web Application</h1>
      <p className="text-[13px] text-[var(--ink-muted)] mt-1 mb-4">
        Run: {runId || "N/A"} · Score: {typeof score === "number" ? score.toFixed(2) : score}
      </p>
      {retryCount > 0 && (
        <div className="sf-card-soft p-3 mb-4 text-[12px]">
          Retry in progress: {retryCount} · score {typeof score === "number" ? score.toFixed(2) : score}
        </div>
      )}
      {error && <div className="sf-card-soft p-3 mb-4 text-[12px] text-[var(--err)]">{error}</div>}
      <div className="sf-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[12px] font-medium">Pipeline</div>
          <div className="flex items-center gap-2">
            <Badge kind="accent" dot>LIVE</Badge>
            <Badge kind={cacheHitType === "full" ? "ok" : cacheHitType === "partial" ? "warn" : "neutral"}>
              {cacheHitType === "full" ? "FULL HIT" : cacheHitType === "partial" ? "PARTIAL HIT" : "MISS"}
            </Badge>
          </div>
        </div>
        <div className="space-y-2">
          <div className={stepClass("preflight")}>Preflight Agent · {currentStep.includes("preflight") ? "RUNNING" : "DONE"}</div>
          <div className={stepClass("plan")}>Planner Agent · {currentStep.includes("plan") ? "RUNNING" : "DONE"}</div>
          <div className={stepClass("draft")}>SOW Drafter + DFD · {currentStep.includes("draft") ? "RUNNING" : "QUEUED"}</div>
          <div className={stepClass("valid")}>Validator · {currentStep.includes("valid") ? "RUNNING" : "QUEUED"}</div>
        </div>
        <div className="flex items-center gap-2 mt-4">
          <button
            type="button"
            onClick={() => setActiveTab("pipeline")}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-8 px-3 text-[12px] bg-transparent text-[var(--ink)] border-[var(--line-strong)]"
          >
            Pipeline
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tasks")}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-8 px-3 text-[12px] bg-transparent text-[var(--ink)] border-[var(--line-strong)]"
          >
            Task Log
          </button>
          <button
            type="button"
            onClick={handleDownloadTaskSheet}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-8 px-3 text-[12px] bg-transparent text-[var(--ink)] border-[var(--line-strong)] disabled:opacity-60"
          >
            Download TaskSheet
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-8 px-3 text-[12px] bg-transparent text-[var(--err)] border-[var(--line-strong)] disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>

      {activeTab === "tasks" && (
        <div className="sf-card p-5 mt-4">
          <div className="text-[12px] font-medium mb-3">Task Log</div>
          <div className="space-y-2">
            {tasks.map((task) => (
              <div key={task.task_id || task.id} className="sf-card-soft p-3 flex items-center justify-between">
                <div>
                  <div className="text-[13px]">{task.task_id || "TASK"}</div>
                  <div className="text-[11px] text-[var(--ink-dim)]">{task.title || "Untitled"} · {task.agent || "Agent"}</div>
                </div>
                <Badge>{String(task.status || "pending").toUpperCase()}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {dfdCode && (
        <div className="sf-card p-5 mt-4">
          <div className="text-[12px] font-medium mb-3">DFD</div>
          <div className="mermaid">{`graph LR\n${dfdCode.replace(/^graph LR\s*/i, "")}`}</div>
        </div>
      )}
      {loading && <div className="text-[12px] text-[var(--ink-dim)] mt-3">Loading...</div>}
    </div>
  );
}
