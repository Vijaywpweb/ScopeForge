"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Wand2, Zap, Upload, Type, X, File as FileIcon } from "lucide-react";
import {
  Badge, Btn, StatusDot, ProgressBar, PageHeader, ModeBtn, Chip, ConfigToggle,
} from "@/components/ui/primitives";
import { startGeneration } from "@/src/lib/api";

// ── helper components ─────────────────────────────────────────

function SideField({
  label, value, onChange, placeholder, select, options, textarea,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; select?: boolean; options?: string[]; textarea?: boolean;
}) {
  const cls = "w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg text-[13px] outline-none focus:border-[var(--accent)] text-[var(--ink)]";
  return (
    <div>
      <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={2}
          placeholder={placeholder} className={`${cls} px-3 py-2 resize-none`} />
      ) : select ? (
        <select value={value} onChange={(e) => onChange(e.target.value)} className={`${cls} h-10 px-3`}>
          {options?.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder} className={`${cls} h-10 px-3`} />
      )}
    </div>
  );
}

// ── pipeline steps ────────────────────────────────────────────
const PIPELINE_STEPS = [
  ["0a", "Preflight", "Health gate"], ["0", "Planner", "ExecutionPlan"],
  ["0b", "Task Creator", "Plan → tasks"], ["1", "Orchestrator", "Validate · route"],
  ["2", "Doc Parser", "Extract text"], ["3", "Chunker", "Embed → ChromaDB"],
  ["4", "KB Retriever", "Top-5 context"], ["4b", "Semantic Cache", "Skip if hit"],
  ["5", "Template", "Load sections"], ["6", "Data Lookup", "Pricing · MySQL"],
  ["7", "Drafter + DFD", "11 sections"], ["8", "Validator", "Score ≥ 80%"],
  ["8→7", "Retry Coord", "Max 3"], ["bg", "Task Tracker", "Live xlsx"],
  ["9", "Formatter", "7-sheet"], ["10", "Audit", "MySQL + cache"],
];

const PROVIDERS = ["Anthropic", "OpenAI", "Gemini", "Groq", "HuggingFace"];

// ── main page ─────────────────────────────────────────────────

export default function GeneratePage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"files" | "text">("files");
  const [files, setFiles] = useState<{ name: string; size: string; type: string; raw: File }[]>([]);
  const [drag, setDrag] = useState(false);
  const [reqText, setReqText] = useState("");
  const [profileMode, setProfileMode] = useState<"auto" | "quick" | "detailed">("auto");

  const [profile, setProfile] = useState({
    client: "Acme Corp", industry: "Fintech", size: "200–500",
    projectType: "Web Application", tier: "Premium",
    techStack: "React · Python · MySQL", notes: "SOC2 required. Reuse existing GraphQL gateway.",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (fList: FileList) => {
    const added = Array.from(fList).map((f) => ({
      name: f.name,
      size: f.size > 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : `${Math.round(f.size / 1024)} KB`,
      type: f.name.split(".").pop()?.toUpperCase() ?? "FILE",
      raw: f,
    }));
    setFiles((prev) => [...prev, ...added]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDrag(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const handleGenerate = async () => {
    setLoading(true); setError(null);
    try {
      let file_b64 = "", filename = "requirements.txt";
      if (mode === "files" && files.length > 0) {
        const f = files[0].raw;
        filename = f.name;
        file_b64 = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(String(reader.result).split(",")[1]);
          reader.onerror = rej;
          reader.readAsDataURL(f);
        });
      } else if (mode === "text" && reqText) {
        file_b64 = btoa(unescape(encodeURIComponent(reqText)));
      }
      const res = await startGeneration({
        filename, file_b64,
        config: { clientName: profile.client, projectType: profile.projectType, priority: "Medium" },
        company_profile: {
          name: profile.client, industry: profile.industry,
          size: profile.size, techStack: profile.techStack, notes: profile.notes,
        },
      });
      router.push(`/progress/${res.data.run_id}`);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setError(err?.response?.data?.detail || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sf-fadein">
      <PageHeader
        eyebrow="New Run · Step 0"
        title="Generate Statement of Work"
        subtitle="Drop one or more requirements docs — or paste text directly. We'll auto-detect the project type and pull a company profile."
      />

      <div className="grid grid-cols-3 gap-5">
        {/* Left column */}
        <div className="col-span-2 space-y-5">

          {/* Source material */}
          <div className="sf-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold">Source Material</h3>
              <div className="inline-flex p-0.5 rounded-lg bg-[var(--input-bg)] border border-[var(--line)]">
                <ModeBtn active={mode === "files"} onClick={() => setMode("files")} icon={<Upload className="w-3 h-3" />}>Files</ModeBtn>
                <ModeBtn active={mode === "text"} onClick={() => setMode("text")} icon={<Type className="w-3 h-3" />}>Plain Text</ModeBtn>
              </div>
            </div>

            {mode === "files" ? (
              <>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                  className={`relative rounded-xl border-2 border-dashed transition p-7 grid place-items-center text-center sf-grid-bg cursor-pointer ${
                    drag ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line-strong)]"
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl grid place-items-center bg-[var(--accent-soft)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] mb-2">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-[13px]">Drop files here, or <span className="text-[var(--accent)] hover:underline underline-offset-4">browse</span></div>
                  <div className="text-[11px] text-[var(--ink-dim)] mt-1 font-mono">Multi-select · PDF · DOCX · XLSX · IMG · AUDIO · TXT · 50MB each</div>
                  <input ref={fileRef} type="file" multiple className="hidden"
                    onChange={(e) => e.target.files && addFiles(e.target.files)} />
                </div>

                {files.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">
                      <span>{files.length} file{files.length > 1 ? "s" : ""} attached</span>
                      <button onClick={() => setFiles([])} className="text-[var(--err)] hover:underline">Clear all</button>
                    </div>
                    {files.map((f, i) => (
                      <div key={i} className="sf-card-soft px-3.5 py-2.5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg grid place-items-center bg-[var(--accent-soft)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] shrink-0">
                          <FileIcon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[13px] truncate">{f.name}</div>
                          <div className="text-[10px] font-mono text-[var(--ink-dim)]">{f.type} · {f.size} · ready</div>
                        </div>
                        <button onClick={() => setFiles(files.filter((_, j) => j !== i))}
                          className="text-[var(--ink-dim)] hover:text-[var(--err)] p-1.5">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div>
                <textarea
                  rows={10}
                  placeholder="Paste your requirements, RFP excerpt, meeting notes, or any plaintext brief here…"
                  value={reqText}
                  onChange={(e) => setReqText(e.target.value)}
                  className="w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg px-4 py-3 text-[13px] leading-relaxed font-mono outline-none focus:border-[var(--accent)] resize-none"
                />
                <div className="flex items-center justify-between mt-2 text-[11px] font-mono text-[var(--ink-dim)]">
                  <span>{reqText.split(/\s+/).filter(Boolean).length} words · {reqText.length} chars</span>
                  <Badge kind="accent">auto-chunked at 512</Badge>
                </div>
              </div>
            )}
          </div>

          {/* Company profile */}
          <div className="sf-card p-6">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-[14px] font-semibold">Company Profile</h3>
              <div className="inline-flex p-0.5 rounded-lg bg-[var(--input-bg)] border border-[var(--line)]">
                <ModeBtn active={profileMode === "auto"} onClick={() => setProfileMode("auto")}>Auto-detect</ModeBtn>
                <ModeBtn active={profileMode === "quick"} onClick={() => setProfileMode("quick")}>Quick</ModeBtn>
                <ModeBtn active={profileMode === "detailed"} onClick={() => setProfileMode("detailed")}>Detailed</ModeBtn>
              </div>
            </div>
            <p className="text-[12px] text-[var(--ink-muted)] mb-5">
              Fed to <span className="font-mono text-[var(--accent)]">T25 plan_builder_tool</span>.
            </p>

            {profileMode === "auto" && (
              <div className="sf-card-soft p-5 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg grid place-items-center bg-[var(--accent-soft)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] shrink-0 mt-0.5">
                  <Wand2 className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1">
                  <div className="text-[13px] font-medium">Detected from your source</div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 mb-3">Inferred from RFP content + matched against MySQL clients table.</div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip>{profile.client}</Chip>
                    <Chip>{profile.industry}</Chip>
                    <Chip>{profile.tier} tier</Chip>
                    <Chip>{profile.size} employees</Chip>
                    <Chip>SOC2 required</Chip>
                    <Chip>{profile.projectType}</Chip>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Btn size="sm" kind="ghost" onClick={() => setProfileMode("detailed")}>Edit detected fields</Btn>
                    <Btn size="sm" kind="soft">Re-detect</Btn>
                  </div>
                </div>
              </div>
            )}

            {profileMode === "quick" && (
              <div className="grid grid-cols-2 gap-3">
                <SideField label="Client" value={profile.client} onChange={(v) => setProfile({ ...profile, client: v })}
                  select options={["Acme Corp", "Northwind", "Globex", "Other"]} />
                <SideField label="Project Type" value={profile.projectType} onChange={(v) => setProfile({ ...profile, projectType: v })}
                  select options={["Web Application", "Mobile App", "Data Pipeline", "ML Platform", "IoT", "Other"]} />
              </div>
            )}

            {profileMode === "detailed" && (
              <div className="grid grid-cols-2 gap-3">
                <SideField label="Client" value={profile.client} onChange={(v) => setProfile({ ...profile, client: v })}
                  select options={["Acme Corp", "Northwind", "Globex", "Stark Industries", "Other"]} />
                <SideField label="Industry" value={profile.industry} onChange={(v) => setProfile({ ...profile, industry: v })}
                  select options={["Fintech", "Healthcare", "Retail", "Manufacturing", "Other"]} />
                <SideField label="Company Size" value={profile.size} onChange={(v) => setProfile({ ...profile, size: v })}
                  select options={["1–50", "50–200", "200–500", "500–2000", "2000+"]} />
                <SideField label="Project Type" value={profile.projectType} onChange={(v) => setProfile({ ...profile, projectType: v })}
                  select options={["Web Application", "Mobile App", "Data Pipeline", "ML Platform", "IoT", "Other"]} />
                <SideField label="Client Tier" value={profile.tier} onChange={(v) => setProfile({ ...profile, tier: v })}
                  select options={["Standard", "Premium", "Enterprise"]} />
                <SideField label="Tech Stack" value={profile.techStack} onChange={(v) => setProfile({ ...profile, techStack: v })} />
                <div className="col-span-2">
                  <SideField label="Notes for Planner" value={profile.notes}
                    onChange={(v) => setProfile({ ...profile, notes: v })} textarea />
                </div>
              </div>
            )}
          </div>

          {/* Pipeline preview */}
          <div className="sf-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold">What Will Run</h3>
              <Badge kind="neutral">17 agents · ~42s</Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[12px]">
              {PIPELINE_STEPS.map(([s, n, sub]) => (
                <div key={s + n} className="sf-card-soft px-3 py-2.5 flex items-center gap-2.5">
                  <div className="font-mono text-[10px] text-[var(--ink-dim)] w-9 shrink-0">{s}</div>
                  <div className="min-w-0">
                    <div className="text-[12px] truncate">{n}</div>
                    <div className="text-[10px] text-[var(--ink-dim)] truncate">{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Run config */}
          <div className="sf-card p-5 sf-mesh-bg">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="text-[12px] font-medium">Run Configuration</span>
            </div>
            <div className="space-y-3">
              <ConfigToggle label="Use Knowledge Base" hint="ChromaDB sow_knowledge" on />
              <ConfigToggle label="Semantic Cache" hint="Skip LLM on full hit" on />
              <ConfigToggle label="Generate DFD" hint="Mermaid in §11" on />
              <ConfigToggle label="MOCK_MODE" hint="No API calls" />
            </div>
          </div>

          {/* Estimated cost + CTA */}
          <div className="sf-card p-5">
            <div className="text-[12px] font-medium mb-3">Estimated Cost</div>
            <div className="text-[26px] font-semibold tracking-tight">$0.42</div>
            <div className="text-[11px] text-[var(--ink-muted)] mt-1">~3,820 tokens · cache may reduce to $0.00</div>
            <div className="hairline-grad my-3" />
            <Btn
              kind="primary"
              size="lg"
              className="w-full justify-center"
              icon={loading
                ? <span className="w-3.5 h-3.5 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                : <Wand2 className="w-3.5 h-3.5" />
              }
              onClick={handleGenerate}
              disabled={loading}
            >
              {loading ? "Generating…" : "Generate SOW →"}
            </Btn>
            <div className="text-[10px] text-[var(--ink-dim)] mt-2 text-center font-mono">POST /api/generate</div>
            {error && <div className="mt-3 text-[12px] text-[var(--err)]">{error}</div>}
          </div>

          {/* LLM priority */}
          <div className="sf-card p-5">
            <div className="text-[12px] font-medium mb-3">LLM Provider Priority</div>
            <div className="space-y-2 text-[12px]">
              {PROVIDERS.map((p, i) => (
                <div key={p} className="flex items-center gap-2.5 sf-card-soft px-2.5 py-1.5">
                  <span className="font-mono text-[10px] text-[var(--ink-dim)] w-4">{i + 1}</span>
                  <span className="flex-1">{p}</span>
                  <StatusDot kind={i < 3 ? "ok" : i === 3 ? "warn" : "idle"} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
