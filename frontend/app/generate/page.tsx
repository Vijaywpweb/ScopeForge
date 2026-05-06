"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startGeneration } from "../../src/lib/api";
import { Badge } from "@/components/ui/primitives";

export default function GeneratePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [reqText, setReqText] = useState("");
  const [companyProfile, setCompanyProfile] = useState({
    name: "",
    industry: "",
    size: "",
    techStack: "",
    notes: "",
  });
  const [projectConfig, setProjectConfig] = useState({
    clientName: "",
    projectType: "web_app",
    priority: "Medium",
    budget: "",
    timeline: "",
  });

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      let file_b64 = "";
      let filename = "requirements.txt";
      if (file) {
        filename = file.name;
        file_b64 = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(String(reader.result).split(",")[1]);
          reader.onerror = rej;
          reader.readAsDataURL(file);
        });
        if (file.size > 50 * 1024 * 1024) {
          setError("File too large (max 50MB)");
          setLoading(false);
          return;
        }
      }
      const body: {
        filename: string;
        file_b64: string;
        config: typeof projectConfig;
        company_profile: typeof companyProfile;
      } = { filename, file_b64, config: projectConfig, company_profile: companyProfile };
      if (!file_b64 && reqText) {
        body.file_b64 = btoa(unescape(encodeURIComponent(reqText)));
        body.filename = "requirements.txt";
      }
      const res = await startGeneration(body);
      router.push(`/progress/${res.data.run_id}`);
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sf-fadein">
      <h1 className="text-[28px] font-semibold tracking-tight mb-2">Generate Statement of Work</h1>
      <p className="text-[14px] text-[var(--ink-muted)] mb-6">Drop requirements docs or paste text directly.</p>
      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 sf-card p-6">
          <div className="rounded-xl border-2 border-dashed border-[var(--line-strong)] p-7 grid place-items-center text-center sf-grid-bg">
            <div className="text-[13px]">Drop files here or browse</div>
            <div className="text-[11px] text-[var(--ink-dim)] mt-1 font-mono">PDF · DOCX · XLSX · TXT</div>
            <input
              type="file"
              className="mt-3 text-[12px]"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <textarea
            className="mt-4 w-full min-h-[120px] rounded-xl border border-[var(--line)] bg-transparent p-3 text-[13px]"
            placeholder="Paste requirement text..."
            value={reqText}
            onChange={(e) => setReqText(e.target.value)}
          />
          <div className="mt-1 text-[11px] text-[var(--ink-dim)]">{reqText.length} characters</div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Company name"
              value={companyProfile.name}
              onChange={(e) => setCompanyProfile({ ...companyProfile, name: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Industry"
              value={companyProfile.industry}
              onChange={(e) => setCompanyProfile({ ...companyProfile, industry: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Size"
              value={companyProfile.size}
              onChange={(e) => setCompanyProfile({ ...companyProfile, size: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Tech stack"
              value={companyProfile.techStack}
              onChange={(e) => setCompanyProfile({ ...companyProfile, techStack: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px] col-span-2"
              placeholder="Notes"
              value={companyProfile.notes}
              onChange={(e) => setCompanyProfile({ ...companyProfile, notes: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Client name"
              value={projectConfig.clientName}
              onChange={(e) => setProjectConfig({ ...projectConfig, clientName: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Project type"
              value={projectConfig.projectType}
              onChange={(e) => setProjectConfig({ ...projectConfig, projectType: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Priority"
              value={projectConfig.priority}
              onChange={(e) => setProjectConfig({ ...projectConfig, priority: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
              placeholder="Budget"
              value={projectConfig.budget}
              onChange={(e) => setProjectConfig({ ...projectConfig, budget: e.target.value })}
            />
            <input
              className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px] col-span-2"
              placeholder="Timeline"
              value={projectConfig.timeline}
              onChange={(e) => setProjectConfig({ ...projectConfig, timeline: e.target.value })}
            />
          </div>
        </div>
        <div className="sf-card p-5">
          <div className="text-[12px] font-medium mb-3">Estimated Cost</div>
          <div className="text-[26px] font-semibold tracking-tight">$0.42</div>
          <div className="hairline-grad my-3" />
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-9 px-3.5 text-[13px] bg-[var(--accent)] text-white hover:opacity-90 border-transparent disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading && <span className="w-3 h-3 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />}
            {loading ? "Generating..." : "Generate SOW"}
          </button>
          {error && <div className="mt-3 text-[12px] text-[var(--err)]">{error}</div>}
          <div className="mt-3"><Badge kind="accent">17 agents · ~42s</Badge></div>
        </div>
      </div>
    </div>
  );
}
