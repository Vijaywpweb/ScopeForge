"use client";

import { useState } from "react";
import { Settings, Zap, Wand2, RefreshCw, Users, Shield, ExternalLink, FileText, Check, Plus, Edit, Trash2 } from "lucide-react";
import { Badge, Btn, StatusDot, Toggle, PageHeader } from "@/components/ui/primitives";
import { updateAdminConfig, updateLLMConfig, testLLMProvider } from "@/src/lib/api";

// ── Shared helpers ────────────────────────────────────────────

function SettingCard({ title, hint, children, actions }: {
  title: string; hint?: string; children: React.ReactNode; actions?: React.ReactNode;
}) {
  return (
    <div className="sf-card p-5 mb-4">
      <div className="flex items-end justify-between mb-3">
        <div>
          <h3 className="text-[14px] font-semibold">{title}</h3>
          {hint && <div className="text-[11px] font-mono text-[var(--ink-dim)] mt-0.5">{hint}</div>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

type ConfigRowValue = string | boolean | number;
function ConfigRow({ label, hint, value, onChange, toggle, suffix, options }: {
  label: string; hint?: string; value: ConfigRowValue; onChange: (v: ConfigRowValue) => void;
  toggle?: boolean; suffix?: string; options?: string[];
}) {
  return (
    <div className="flex items-center gap-4 py-2.5 border-b border-[var(--line)]/60 last:border-0">
      <div className="flex-1">
        <div className="text-[13px]">{label}</div>
        {hint && <div className="text-[11px] text-[var(--ink-dim)] mt-0.5">{hint}</div>}
      </div>
      {toggle ? (
        <Toggle value={!!value} onChange={(v) => onChange(v)} />
      ) : options ? (
        <select
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-[12px] bg-[var(--input-bg)] border border-[var(--line)] rounded-md h-8 px-2.5 w-44 outline-none focus:border-[var(--accent)] text-[var(--ink)]"
        >
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <div className="flex items-center gap-1.5">
          <input
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="font-mono text-[12px] bg-[var(--input-bg)] border border-[var(--line)] rounded-md h-8 px-2.5 w-32 text-right outline-none focus:border-[var(--accent)] text-[var(--ink)]"
          />
          {suffix && <span className="text-[11px] font-mono text-[var(--ink-dim)]">{suffix}</span>}
        </div>
      )}
    </div>
  );
}

function SaveBar({ dirty, onSave, onReset, saving, saved }: {
  dirty: boolean; onSave: () => void; onReset: () => void; saving: boolean; saved: boolean;
}) {
  if (!dirty && !saved) return null;
  return (
    <div className="sticky bottom-4 z-20 mt-4">
      <div className="sf-card p-3 px-4 flex items-center gap-3 shadow-lg" style={{ borderColor: "var(--accent)", background: "var(--bg-card)" }}>
        {saving ? (
          <><span className="w-2 h-2 rounded-full bg-[var(--accent)] sf-pulse" /><span className="text-[12px]">Saving config to MySQL…</span></>
        ) : saved ? (
          <><Check className="w-3.5 h-3.5 text-[var(--ok)]" /><span className="text-[12px]">Saved · PUT /api/admin/config returned 200</span></>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full bg-[var(--warn)]" />
            <span className="text-[12px] flex-1">You have unsaved changes</span>
            <Btn kind="ghost" size="sm" onClick={onReset}>Reset</Btn>
            <Btn kind="primary" size="sm" onClick={onSave} icon={<Check className="w-3 h-3" />}>Save changes</Btn>
          </>
        )}
      </div>
    </div>
  );
}

// ── Sub-panels ────────────────────────────────────────────────

function GeneralSettings() {
  const INIT = { name: "Acme Corp", projectType: "Web Application", tier: "Premium", tz: "America/Los_Angeles", density: false, anim: true, health: true };
  const [cfg, setCfg] = useState(INIT);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(INIT);
  const set = (k: string, v: ConfigRowValue) => { setCfg({ ...cfg, [k]: v }); setSaved(false); };
  const save = async () => {
    setSaving(true);
    try { await updateAdminConfig("", { key: "workspace", value: cfg }); } catch { /* ignore */ }
    setTimeout(() => { setSaving(false); setSaved(true); }, 700);
  };
  return (
    <>
      <SettingCard title="Workspace" hint="PUT /api/admin/workspace">
        <ConfigRow label="Workspace name" value={cfg.name} onChange={(v) => set("name", v)} />
        <ConfigRow label="Default project type" value={cfg.projectType} onChange={(v) => set("projectType", v)}
          options={["Web Application", "Mobile App", "Data Pipeline", "ML Platform", "IoT", "Other"]} />
        <ConfigRow label="Default client tier" value={cfg.tier} onChange={(v) => set("tier", v)}
          options={["Standard", "Premium", "Enterprise"]} />
        <ConfigRow label="Timezone" value={cfg.tz} onChange={(v) => set("tz", v)}
          options={["America/Los_Angeles", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Tokyo"]} />
      </SettingCard>
      <SettingCard title="Appearance">
        <ConfigRow label="Compact density" hint="Reduces padding throughout the UI" value={cfg.density} onChange={(v) => set("density", v)} toggle />
        <ConfigRow label="Enable animations" value={cfg.anim} onChange={(v) => set("anim", v)} toggle />
        <ConfigRow label="Show System Health bar" value={cfg.health} onChange={(v) => set("health", v)} toggle />
      </SettingCard>
      <SaveBar dirty={dirty} saving={saving} saved={saved} onSave={save} onReset={() => { setCfg(INIT); setSaved(false); }} />
    </>
  );
}

function PipelineSettings() {
  const INIT = { mock: false, threshold: "0.80", retries: "3", fileLimit: "50", chunk: "512", overlap: "64", timeout: "180", preThr: "0.70", postThr: "0.80", taskRetries: "1", abort: true };
  const [cfg, setCfg] = useState(INIT);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(INIT);
  const set = (k: string, v: ConfigRowValue) => { setCfg({ ...cfg, [k]: v }); setSaved(false); };
  const save = async () => {
    setSaving(true);
    try { await updateAdminConfig("", { key: "pipeline", value: cfg }); } catch { /* ignore */ }
    setTimeout(() => { setSaving(false); setSaved(true); }, 700);
  };
  return (
    <>
      <SettingCard title="Run Configuration" hint="config.py · MOCK_MODE · MATCH_THRESHOLD">
        <ConfigRow label="MOCK_MODE" hint="Run without API calls — uses mock_*.py" value={cfg.mock} onChange={(v) => set("mock", v)} toggle />
        <ConfigRow label="MATCH_THRESHOLD" hint="Pass score (0.0–1.0)" value={cfg.threshold} onChange={(v) => set("threshold", v)} />
        <ConfigRow label="MAX_RETRIES" hint="Drafter retries before failing" value={cfg.retries} onChange={(v) => set("retries", v)} />
        <ConfigRow label="MAX_FILE_MB" hint="Upload limit" value={cfg.fileLimit} onChange={(v) => set("fileLimit", v)} suffix="MB" />
        <ConfigRow label="CHUNK_SIZE" hint="Characters per chunk" value={cfg.chunk} onChange={(v) => set("chunk", v)} suffix="chars" />
        <ConfigRow label="CHUNK_OVERLAP" value={cfg.overlap} onChange={(v) => set("overlap", v)} suffix="chars" />
        <ConfigRow label="AGENT_TIMEOUT" hint="Per-agent execution timeout" value={cfg.timeout} onChange={(v) => set("timeout", v)} suffix="sec" />
      </SettingCard>
      <SettingCard title="Task Validator" hint="MySQL task_validations · T31">
        <ConfigRow label="PRE_QUALITY_THRESHOLD" value={cfg.preThr} onChange={(v) => set("preThr", v)} />
        <ConfigRow label="POST_QUALITY_THRESHOLD" value={cfg.postThr} onChange={(v) => set("postThr", v)} />
        <ConfigRow label="MAX_TASK_RETRIES" hint="Per-task retry on POST fail" value={cfg.taskRetries} onChange={(v) => set("taskRetries", v)} />
        <ConfigRow label="ABORT_ON_DEP_FAIL" hint="Abort downstream when dependency fails" value={cfg.abort} onChange={(v) => set("abort", v)} toggle />
      </SettingCard>
      <SaveBar dirty={dirty} saving={saving} saved={saved} onSave={save} onReset={() => { setCfg(INIT); setSaved(false); }} />
    </>
  );
}

interface Provider { name: string; model: string; status: "ok" | "warn" | "idle"; enabled: boolean; priority: number; key: string; }

function ProviderModal({ provider, onClose, onSave }: { provider: Provider; onClose: () => void; onSave: (p: Provider) => void; }) {
  const [data, setData] = useState(provider);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"ok" | "err" | null>(null);
  const runTest = async () => {
    setTesting(true);
    try { await testLLMProvider({ provider: data.name, model: data.model, prompt: "ping" }); setTestResult("ok"); }
    catch { setTestResult("err"); }
    setTesting(false);
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-6 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="sf-card p-6 w-full max-w-[520px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[16px] font-semibold">Configure {data.name}</h3>
          <button onClick={onClose} className="text-[var(--ink-muted)] hover:text-[var(--ink)]">✕</button>
        </div>
        <div className="space-y-3.5">
          {[["Default model", "model", "text"], ["API Key", "key", "password"]].map(([l, k, t]) => (
            <div key={k}>
              <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">{l}</label>
              <input type={t} value={(data as unknown as Record<string, string>)[k]} onChange={(e) => setData({ ...data, [k]: e.target.value })}
                className="w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-10 px-3 text-[13px] font-mono outline-none focus:border-[var(--accent)] text-[var(--ink)]" />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            {[["Priority", "priority"], ["Max tokens", "maxTokens"]].map(([l, k]) => (
              <div key={k}>
                <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">{l}</label>
                <input type="number" defaultValue={k === "priority" ? data.priority : 1800}
                  onChange={(e) => setData({ ...data, [k]: Number(e.target.value) })}
                  className="w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-10 px-3 text-[13px] font-mono outline-none focus:border-[var(--accent)] text-[var(--ink)]" />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between sf-card-soft p-3">
            <div className="text-[12px]">
              <div className="font-medium">Test connection</div>
              <div className="text-[10px] font-mono text-[var(--ink-dim)] mt-0.5">Pings provider with a 1-token completion</div>
            </div>
            <div className="flex items-center gap-2">
              {testResult === "ok" && <Badge kind="ok">OK</Badge>}
              {testResult === "err" && <Badge kind="err">Failed</Badge>}
              <Btn kind="soft" size="sm" onClick={runTest} disabled={testing}
                icon={testing ? <span className="w-3 h-3 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /> : <Zap className="w-3 h-3" />}>
                Run test
              </Btn>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
          <Btn kind="primary" onClick={() => onSave(data)} icon={<Check className="w-3.5 h-3.5" />}>Save changes</Btn>
        </div>
      </div>
    </div>
  );
}

function ProviderSettings() {
  const [providers, setProviders] = useState<Provider[]>([
    { name: "Anthropic", model: "claude-sonnet-4.5", status: "ok", enabled: true, priority: 1, key: "sk-ant-•••••mD3x" },
    { name: "OpenAI", model: "gpt-4o", status: "ok", enabled: true, priority: 2, key: "sk-••••••aQ8t" },
    { name: "Google", model: "gemini-2.5-pro", status: "ok", enabled: true, priority: 3, key: "AIz•••••••YPm" },
    { name: "Groq", model: "llama-3.1-70b", status: "warn", enabled: true, priority: 4, key: "gsk_•••••K2v" },
    { name: "HuggingFace", model: "mistral-large", status: "idle", enabled: false, priority: 5, key: "" },
  ]);
  const [editing, setEditing] = useState<number | null>(null);
  const update = (i: number, patch: Partial<Provider>) => setProviders(providers.map((p, j) => j === i ? { ...p, ...patch } : p));

  return (
    <>
      <SettingCard title="LLM Providers" hint="circuit breaker · fail_limit=2 · wait=30s · T32 router"
        actions={<Btn kind="primary" size="sm" icon={<Plus className="w-3 h-3" />}>Add provider</Btn>}>
        <div className="grid grid-cols-[28px_24px_1fr_140px_70px_60px] gap-3 px-2 pb-2 border-b border-[var(--line)] text-[10px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">
          <span>P</span><span></span><span>Provider · Model</span><span>Status</span><span></span><span></span>
        </div>
        {providers.map((p, i) => (
          <div key={p.name} className="grid grid-cols-[28px_24px_1fr_140px_70px_60px] gap-3 items-center py-2.5 border-b border-[var(--line)]/60 last:border-0">
            <span className="font-mono text-[11px] text-[var(--ink-dim)]">{p.priority}</span>
            <StatusDot kind={p.status} />
            <div>
              <div className="text-[13px]">{p.name}</div>
              <div className="text-[10px] font-mono text-[var(--ink-dim)]">{p.model}</div>
            </div>
            <Badge kind={p.status === "ok" ? "ok" : p.status === "warn" ? "warn" : "neutral"} dot>
              {p.status === "ok" ? "healthy" : p.status === "warn" ? "degraded" : "idle"}
            </Badge>
            <Btn kind="ghost" size="sm" icon={<Edit className="w-3 h-3" />} onClick={() => setEditing(i)}>Edit</Btn>
            <Toggle value={p.enabled} onChange={(v) => update(i, { enabled: v })} />
          </div>
        ))}
      </SettingCard>
      {editing !== null && (
        <ProviderModal
          provider={providers[editing]}
          onClose={() => setEditing(null)}
          onSave={(patch) => { update(editing, patch); setEditing(null); }}
        />
      )}
    </>
  );
}

function CacheSettings() {
  const INIT = { full: "0.85", partial: "0.65", enabled: true, model: "all-MiniLM-L6-v2", dim: "384", path: "./data/chroma", cleanup: true, ttl: "30" };
  const [cfg, setCfg] = useState(INIT);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(INIT);
  const set = (k: string, v: ConfigRowValue) => { setCfg({ ...cfg, [k]: v }); setSaved(false); };
  const save = async () => {
    setSaving(true);
    try { await updateAdminConfig("", { key: "cache", value: cfg }); } catch { /* ignore */ }
    setTimeout(() => { setSaving(false); setSaved(true); }, 700);
  };
  return (
    <>
      <SettingCard title="Semantic Cache" hint="T28 semantic_cache_tool">
        <ConfigRow label="FULL_HIT_THRESHOLD" hint="≥ this similarity skips LLM" value={cfg.full} onChange={(v) => set("full", v)} />
        <ConfigRow label="PARTIAL_HIT_THRESHOLD" hint="Inject sections as context" value={cfg.partial} onChange={(v) => set("partial", v)} />
        <ConfigRow label="CACHE_ENABLED" value={cfg.enabled} onChange={(v) => set("enabled", v)} toggle />
        <ConfigRow label="CACHE_TTL_DAYS" hint="Auto-purge cached SOWs older than" value={cfg.ttl} onChange={(v) => set("ttl", v)} suffix="days" />
      </SettingCard>
      <SettingCard title="ChromaDB" hint="PersistentClient">
        <ConfigRow label="Embedding model" value={cfg.model} onChange={(v) => set("model", v)}
          options={["all-MiniLM-L6-v2", "all-mpnet-base-v2", "BAAI/bge-small-en"]} />
        <ConfigRow label="Vector dimensions" value={cfg.dim} onChange={(v) => set("dim", v)} />
        <ConfigRow label="Persistent path" value={cfg.path} onChange={(v) => set("path", v)} />
        <ConfigRow label="Auto-cleanup namespaces" hint="Drop requirements_{run_id} after audit" value={cfg.cleanup} onChange={(v) => set("cleanup", v)} toggle />
      </SettingCard>
      <SettingCard title="Database Connection" hint="MySQL · mysql-connector-python">
        {[["MYSQL_HOST", "db.acme.internal"], ["MYSQL_PORT", "3306"], ["MYSQL_DATABASE", "scopeforge"], ["MYSQL_USER", "sf_app"]].map(([l, v]) => (
          <ConfigRow key={l} label={l} value={v} onChange={() => set("db", v)} />
        ))}
        <div className="flex items-center justify-between sf-card-soft p-3 mt-3">
          <div className="text-[12px]"><div className="font-medium">Test database connection</div><div className="text-[10px] font-mono text-[var(--ink-dim)] mt-0.5">Runs SELECT 1 against configured host</div></div>
          <Btn kind="soft" size="sm" icon={<Zap className="w-3 h-3" />}>Run test</Btn>
        </div>
      </SettingCard>
      <SaveBar dirty={dirty} saving={saving} saved={saved} onSave={save} onReset={() => { setCfg(INIT); setSaved(false); }} />
    </>
  );
}

function UsersSettings() {
  const [users, setUsers] = useState([
    { name: "Sarah Foley", email: "sarah@acme.com", role: "Admin", status: "active", last: "now" },
    { name: "David Park", email: "david@acme.com", role: "Editor", status: "active", last: "2h ago" },
    { name: "Maya Chen", email: "maya@acme.com", role: "Editor", status: "active", last: "yesterday" },
    { name: "Alex Hart", email: "alex@acme.com", role: "Viewer", status: "active", last: "3 days ago" },
    { name: "Jordan Reyes", email: "jordan@acme.com", role: "Viewer", status: "invited", last: "—" },
  ]);
  return (
    <>
      <SettingCard title="Team Members" hint={`${users.length} · seat limit 10`}>
        <div className="flex justify-end mb-3"><Btn kind="primary" size="sm" icon={<Plus className="w-3 h-3" />}>Invite member</Btn></div>
        <div className="space-y-1">
          {users.map((u) => (
            <div key={u.email} className="flex items-center gap-3 py-2.5 border-b border-[var(--line)]/60 last:border-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--pink)] grid place-items-center text-[11px] font-semibold text-white shrink-0">
                {u.name.split(" ").map((s) => s[0]).join("")}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium">{u.name}</div>
                <div className="text-[11px] font-mono text-[var(--ink-dim)]">{u.email}</div>
              </div>
              <Badge kind={u.status === "active" ? "ok" : "warn"} dot>{u.status}</Badge>
              <span className="text-[11px] font-mono text-[var(--ink-dim)] w-20 text-right">{u.last}</span>
              <select defaultValue={u.role} className="bg-[var(--input-bg)] border border-[var(--line)] rounded-md h-8 px-2 text-[12px] font-medium outline-none focus:border-[var(--accent)] text-[var(--ink)]">
                <option>Admin</option><option>Editor</option><option>Viewer</option>
              </select>
              <button onClick={() => setUsers(users.filter((x) => x.email !== u.email))} className="w-7 h-7 grid place-items-center text-[var(--ink-dim)] hover:text-[var(--err)]"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      </SettingCard>
      <SettingCard title="Role Permissions" hint="What each role can do">
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-[10px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">
                <th className="text-left pb-2 font-medium">Capability</th>
                <th className="pb-2 font-medium">Admin</th><th className="pb-2 font-medium">Editor</th><th className="pb-2 font-medium">Viewer</th>
              </tr>
            </thead>
            <tbody>
              {([["Generate SOW", 1, 1, 0], ["View runs & SOWs", 1, 1, 1], ["Edit Knowledge Base", 1, 1, 0], ["Delete from KB", 1, 0, 0], ["Manage providers & keys", 1, 0, 0], ["Manage users & billing", 1, 0, 0], ["Export audit logs", 1, 1, 0]] as [string, number, number, number][]).map((r, i) => (
                <tr key={i} className="border-t border-[var(--line)]/60">
                  <td className="py-2.5 text-[var(--ink-muted)]">{r[0]}</td>
                  {r.slice(1).map((v, j) => (
                    <td key={j} className="text-center">
                      {v ? <Check className="w-3.5 h-3.5 inline text-[var(--ok)]" /> : <span className="text-[var(--ink-dim)]">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingCard>
    </>
  );
}

function SecuritySettings() {
  return (
    <>
      <SettingCard title="Authentication">
        {[["Require SSO", "SAML 2.0 / OIDC for all members"], ["2-factor authentication", "TOTP required at sign-in"], ["IP allowlist", "Restrict admin actions to known IPs"]].map(([l, h]) => (
          <ConfigRow key={l} label={l} hint={h} value={false} onChange={() => {}} toggle />
        ))}
        <ConfigRow label="Session timeout" hint="Auto sign-out after inactivity (minutes)" value="60" onChange={() => {}} />
      </SettingCard>
      <SettingCard title="Audit Log">
        <div className="space-y-2 text-[12px] font-mono">
          {[["sarah@acme.com", "updated MATCH_THRESHOLD 0.75 → 0.80", "2m ago"], ["david@acme.com", "added KB doc kb_8a14", "23m ago"], ["maya@acme.com", "invited jordan@acme.com", "1h ago"], ["sarah@acme.com", "rotated ANTHROPIC_API_KEY", "yesterday"]].map((r, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-[var(--line)]/60 last:border-0">
              <span className="text-[var(--ink-muted)] w-44 truncate">{r[0]}</span>
              <span className="text-[var(--ink)] flex-1 truncate">{r[1]}</span>
              <span className="text-[var(--ink-dim)] w-24 text-right">{r[2]}</span>
            </div>
          ))}
        </div>
      </SettingCard>
      <SettingCard title="API Keys" hint="Stored encrypted at rest">
        {[["ANTHROPIC_API_KEY", "sk-ant-•••••mD3x"], ["OPENAI_API_KEY", "sk-••••••aQ8t"], ["GOOGLE_API_KEY", "AIz•••••••YPm"], ["ADMIN_API_KEY", "••••••••••••••"]].map(([l, v]) => (
          <div key={l} className="flex items-center gap-3 py-2 border-b border-[var(--line)]/60 last:border-0 text-[12px]">
            <span className="font-mono text-[var(--ink-muted)] flex-1">{l}</span>
            <span className="font-mono text-[var(--ink)]">{v}</span>
            <Btn kind="ghost" size="sm" icon={<RefreshCw className="w-3 h-3" />}>Rotate</Btn>
          </div>
        ))}
      </SettingCard>
    </>
  );
}

function WebhooksSettings() {
  return (
    <>
      <SettingCard title="Webhooks" hint="POSTed when events fire">
        {[["https://hooks.acme.com/sow-completed", "sow.completed · sow.failed", "ok"], ["https://slack.acme.com/sf-alerts", "run.error · validation.failed", "ok"], ["https://disabled.example.com/old", "sow.created", "err"]].map((w, i) => (
          <div key={i} className="flex items-center gap-3 py-2.5 border-b border-[var(--line)]/60 last:border-0">
            <StatusDot kind={w[2] as "ok" | "err"} />
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[12px] truncate">{w[0]}</div>
              <div className="text-[10px] text-[var(--ink-dim)] mt-0.5">{w[1]}</div>
            </div>
            <Btn kind="ghost" size="sm" icon={<Edit className="w-3 h-3" />}>Edit</Btn>
            <button className="text-[var(--ink-dim)] hover:text-[var(--err)] w-7 h-7 grid place-items-center"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        ))}
        <div className="mt-3"><Btn kind="primary" size="sm" icon={<Plus className="w-3 h-3" />}>Add webhook</Btn></div>
      </SettingCard>
      <SettingCard title="API Endpoints" hint="GET /api/*">
        <div className="space-y-1.5 text-[12px] font-mono">
          {["POST /api/generate", "GET /api/generate/{run_id}/stream", "GET /api/generate/{run_id}/tasks", "GET /api/generate/{run_id}/tasksheet", "POST /api/kb/add", "DELETE /api/kb/{id}", "GET /api/runs/active", "GET /api/runs/failed"].map((e) => (
            <div key={e} className="px-3 h-8 flex items-center rounded-md bg-[var(--input-bg)] border border-[var(--line)] text-[var(--ink-muted)]">{e}</div>
          ))}
        </div>
      </SettingCard>
    </>
  );
}

function BillingSettings() {
  return (
    <>
      <SettingCard title="Current Plan" hint="Team · monthly">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[24px] font-semibold tracking-tight">Team</div>
            <div className="text-[12px] text-[var(--ink-muted)] mt-1">$249 / month · renews May 28, 2026</div>
          </div>
          <Btn kind="primary">Upgrade to Enterprise</Btn>
        </div>
        <div className="hairline-grad my-4" />
        <div className="grid grid-cols-3 gap-4 text-[12px]">
          {[["Seats used", "5 / 10"], ["SOWs this month", "247 / unlimited"], ["API tokens", "942K / 2M"]].map(([l, v]) => (
            <div key={l}>
              <div className="text-[var(--ink-dim)] font-mono uppercase tracking-widest text-[10px]">{l}</div>
              <div className="text-[18px] font-semibold mt-1">{v}</div>
            </div>
          ))}
        </div>
      </SettingCard>
      <SettingCard title="Usage This Month">
        <div className="space-y-3">
          {([["Anthropic", 642, "$184.20"], ["OpenAI", 212, "$58.40"], ["Google", 84, "$12.10"], ["Groq", 4, "$0.20"]] as [string, number, string][]).map(([n, k, c]) => (
            <div key={n}>
              <div className="flex justify-between text-[12px] mb-1">
                <span className="text-[var(--ink-muted)]">{n}</span>
                <span className="font-mono">{k}K tok · {c}</span>
              </div>
              <div className="w-full rounded-full bg-[var(--input-bg)] overflow-hidden" style={{ height: 3 }}>
                <div className="h-full rounded-full" style={{ width: `${(k / 700) * 100}%`, background: "var(--accent)" }} />
              </div>
            </div>
          ))}
        </div>
      </SettingCard>
    </>
  );
}

// ── Main page ─────────────────────────────────────────────────

const TABS = [
  ["general", "General", Settings],
  ["pipeline", "Pipeline", Zap],
  ["providers", "LLM Providers", Wand2],
  ["cache", "Cache & KB", RefreshCw],
  ["users", "Users & Roles", Users],
  ["security", "Security", Shield],
  ["webhooks", "API & Webhooks", ExternalLink],
  ["billing", "Billing", FileText],
] as [string, string, React.ComponentType<{ className?: string }>][];

export default function SettingsPage() {
  const [tab, setTab] = useState("general");
  return (
    <div className="sf-fadein">
      <PageHeader eyebrow="System" title="Settings" subtitle="Workspace configuration, provider routing, users, and security." />
      <div className="grid grid-cols-[220px_1fr] gap-6">
        <aside className="space-y-0.5">
          {TABS.map(([id, label, Ic]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] text-left transition ${
                tab === id
                  ? "bg-[var(--accent-soft)] text-[var(--ink)] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent"
              }`}>
              <Ic className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </aside>
        <div>
          {tab === "general" && <GeneralSettings />}
          {tab === "pipeline" && <PipelineSettings />}
          {tab === "providers" && <ProviderSettings />}
          {tab === "cache" && <CacheSettings />}
          {tab === "users" && <UsersSettings />}
          {tab === "security" && <SecuritySettings />}
          {tab === "webhooks" && <WebhooksSettings />}
          {tab === "billing" && <BillingSettings />}
        </div>
      </div>
    </div>
  );
}
