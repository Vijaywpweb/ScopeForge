"use client";

import { useState, useRef } from "react";
import { Plus, Download, Search, Upload, Edit, Trash2, ExternalLink, Check, X } from "lucide-react";
import { Badge, Btn, StatTile, PageHeader } from "@/components/ui/primitives";
import { addToKB, deleteFromKB } from "@/src/lib/api";

// ── types ─────────────────────────────────────────────────────
interface KBItem {
  id: string; title: string; client: string; type: string;
  score: number; vectors: number; tags: string[]; updated: string;
}

// ── initial demo data ─────────────────────────────────────────
const INITIAL: KBItem[] = [
  { id: "kb_8a14", title: "Acme Corp · Treasury Dashboard SOW", client: "Acme Corp", type: "Web App", score: 94.2, vectors: 412, tags: ["fintech", "graphql", "soc2"], updated: "2 days ago" },
  { id: "kb_7f02", title: "Northwind Mobile Onboarding SOW", client: "Northwind", type: "Mobile App", score: 88.6, vectors: 284, tags: ["onboarding", "react-native"], updated: "5 days ago" },
  { id: "kb_6c91", title: "Globex Data Pipeline Implementation", client: "Globex", type: "Data Pipeline", score: 91.0, vectors: 512, tags: ["airflow", "snowflake"], updated: "1 week ago" },
  { id: "kb_5b3d", title: "Stark Industries ML Platform v2", client: "Stark Industries", type: "ML Platform", score: 96.1, vectors: 684, tags: ["ml", "kubernetes", "gpu"], updated: "2 weeks ago" },
  { id: "kb_4a22", title: "Wayne Enterprises Internal Portal", client: "Wayne Enterprises", type: "Web App", score: 83.9, vectors: 228, tags: ["internal", "auth"], updated: "3 weeks ago" },
  { id: "kb_3917", title: "Cyberdyne IoT Telemetry Service", client: "Cyberdyne", type: "IoT", score: 81.2, vectors: 341, tags: ["iot", "mqtt"], updated: "1 month ago" },
];

// ── KBRow ─────────────────────────────────────────────────────
function KBRow({ item, onEdit, onDelete }: { item: KBItem; onEdit: () => void; onDelete: () => void }) {
  const [confirmDel, setConfirmDel] = useState(false);
  return (
    <div className="grid grid-cols-[1.6fr_1fr_110px_90px_1fr_130px_100px] gap-4 px-5 py-3.5 border-b border-[var(--line)]/60 hover:bg-[var(--accent-soft)] last:border-0 items-center">
      <div className="min-w-0">
        <div className="text-[13px] font-medium truncate">{item.title}</div>
        <div className="text-[10px] font-mono text-[var(--ink-dim)] mt-0.5">{item.id} · {item.vectors} vectors</div>
      </div>
      <span className="text-[12px] text-[var(--ink-muted)] truncate">{item.client}</span>
      <Badge kind="neutral">{item.type}</Badge>
      <span className="font-mono text-[12px]">{item.score.toFixed(1)}%</span>
      <div className="flex flex-wrap gap-1">
        {item.tags.slice(0, 3).map((t) => (
          <span key={t} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--input-bg)] text-[var(--ink-muted)] border border-[var(--line)]">{t}</span>
        ))}
      </div>
      <span className="font-mono text-[11px] text-[var(--ink-dim)]">{item.updated}</span>
      <div className="flex items-center gap-1 justify-end">
        {confirmDel ? (
          <>
            <button onClick={onDelete} className="px-2 h-7 rounded-md bg-[color-mix(in_srgb,var(--err)_15%,transparent)] text-[var(--err)] text-[11px] font-medium border border-[color-mix(in_srgb,var(--err)_30%,transparent)]">Confirm</button>
            <button onClick={() => setConfirmDel(false)} className="px-2 h-7 rounded-md text-[var(--ink-muted)] text-[11px]">Cancel</button>
          </>
        ) : (
          <>
            <button onClick={onEdit} title="Edit" className="w-7 h-7 grid place-items-center rounded-md hover:bg-[var(--accent-soft)] text-[var(--ink-muted)] hover:text-[var(--accent)]"><Edit className="w-3.5 h-3.5" /></button>
            <button onClick={() => setConfirmDel(true)} title="Delete" className="w-7 h-7 grid place-items-center rounded-md hover:bg-[color-mix(in_srgb,var(--err)_12%,transparent)] text-[var(--ink-muted)] hover:text-[var(--err)]"><Trash2 className="w-3.5 h-3.5" /></button>
            <button title="Open" className="w-7 h-7 grid place-items-center rounded-md hover:bg-[var(--accent-soft)] text-[var(--ink-muted)] hover:text-[var(--ink)]"><ExternalLink className="w-3.5 h-3.5" /></button>
          </>
        )}
      </div>
    </div>
  );
}

// ── KBModal ───────────────────────────────────────────────────
interface KBModalData { title: string; client: string; type: string; score: number; tags: string[]; }

function KBModal({
  item, onClose, onSave,
}: {
  item: KBItem | null;
  onClose: () => void;
  onSave: (data: KBModalData) => void;
}) {
  const [data, setData] = useState<KBModalData>(
    item
      ? { title: item.title, client: item.client, type: item.type, score: item.score, tags: [...item.tags] }
      : { title: "", client: "", type: "Web App", score: 90, tags: [] }
  );
  const [tagInput, setTagInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof KBModalData>(k: K, v: KBModalData[K]) => setData({ ...data, [k]: v });

  const handleFile = async (f: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("client", data.client);
      fd.append("project_type", data.type);
      fd.append("tags", data.tags.join(","));
      await addToKB(fd);
    } catch { /* ignore */ }
    setUploading(false);
  };

  const TYPE_OPTS = ["Web App", "Mobile App", "Data Pipeline", "ML Platform", "IoT", "Other"];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-6 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="sf-card p-6 w-full max-w-[560px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[16px] font-semibold">{item ? "Update document" : "Add document to knowledge base"}</h3>
          <button onClick={onClose} className="text-[var(--ink-muted)] hover:text-[var(--ink)]"><X className="w-4 h-4" /></button>
        </div>

        <div className="space-y-3.5">
          {/* Drop zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className="rounded-xl border-2 border-dashed border-[var(--line-strong)] p-5 grid place-items-center text-center sf-grid-bg cursor-pointer hover:border-[var(--accent)] transition"
          >
            <div className="w-9 h-9 rounded-lg grid place-items-center bg-[var(--accent-soft)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] mb-2">
              {uploading ? <span className="w-3.5 h-3.5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /> : <Upload className="w-4 h-4" />}
            </div>
            <div className="text-[12px]">Upload SOW file (optional) — <span className="text-[var(--accent)]">browse</span></div>
            <div className="text-[10px] text-[var(--ink-dim)] font-mono mt-0.5">PDF · DOCX · TXT · auto-embedded on save</div>
            <input ref={fileRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[["Title", "title", "e.g. Treasury Dashboard SOW"], ["Client", "client", "Acme Corp"]].map(([l, k, ph]) => (
              <div key={k}>
                <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">{l}</label>
                <input
                  value={data[k as "title" | "client"]}
                  onChange={(e) => set(k as "title" | "client", e.target.value)}
                  placeholder={ph} className="w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-10 px-3 text-[13px] outline-none focus:border-[var(--accent)] text-[var(--ink)]" />
              </div>
            ))}
            <div>
              <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">Project Type</label>
              <select value={data.type} onChange={(e) => set("type", e.target.value)}
                className="w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-10 px-3 text-[13px] outline-none focus:border-[var(--accent)] text-[var(--ink)]">
                {TYPE_OPTS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">Final Score</label>
              <input type="number" value={data.score} onChange={(e) => set("score", Number(e.target.value))}
                className="w-full bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-10 px-3 text-[13px] outline-none focus:border-[var(--accent)] font-mono text-[var(--ink)]" />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">Tags</label>
            <div className="bg-[var(--input-bg)] border border-[var(--line)] rounded-lg p-2 flex flex-wrap gap-1.5 min-h-[40px]">
              {data.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-mono border border-[color-mix(in_srgb,var(--accent)_25%,transparent)]">
                  {t}
                  <button onClick={() => set("tags", data.tags.filter((x) => x !== t))} className="hover:text-[var(--err)]"><X className="w-2.5 h-2.5" /></button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tagInput.trim()) {
                    set("tags", [...data.tags, tagInput.trim()]);
                    setTagInput("");
                  }
                }}
                placeholder="Type and press Enter…"
                className="flex-1 bg-transparent outline-none text-[13px] min-w-[120px] text-[var(--ink)]"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
          <Btn kind="primary" onClick={() => onSave(data)} icon={<Check className="w-3.5 h-3.5" />}>
            {item ? "Update" : "Add to KB"}
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────
export default function KBPage() {
  const [items, setItems] = useState<KBItem[]>(INITIAL);
  const [editing, setEditing] = useState<string | null>(null); // null | "new" | id
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const types = ["all", ...Array.from(new Set(INITIAL.map((x) => x.type)))];
  const filtered = items
    .filter((x) => filter === "all" || x.type === filter)
    .filter((x) => !search || x.title.toLowerCase().includes(search.toLowerCase()) || x.client.toLowerCase().includes(search.toLowerCase()) || x.tags.some((t) => t.includes(search.toLowerCase())));

  const handleDelete = async (id: string) => {
    setItems(items.filter((x) => x.id !== id));
    try { await deleteFromKB(id); } catch { /* ignore if backend missing */ }
  };

  const handleSave = (data: KBModalData) => {
    if (editing === "new") {
      const newItem: KBItem = {
        ...data,
        id: `kb_${Math.random().toString(36).slice(2, 6)}`,
        vectors: 0,
        updated: "just now",
      };
      setItems([newItem, ...items]);
    } else if (editing) {
      setItems(items.map((x) => x.id === editing ? { ...x, ...data, updated: "just now" } : x));
    }
    setEditing(null);
  };

  const totalVectors = items.reduce((s, x) => s + x.vectors, 0);

  return (
    <div className="sf-fadein">
      <PageHeader
        eyebrow="ChromaDB · sow_knowledge"
        title="Knowledge Base"
        subtitle="Past SOWs feed the semantic cache and KB retriever. Add, update, or remove entries to shape what the agents see."
        actions={
          <>
            <Btn kind="ghost" icon={<Download className="w-3.5 h-3.5" />}>Export</Btn>
            <Btn kind="primary" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setEditing("new")}>Add Document</Btn>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatTile label="Documents" value={items.length} sub="across 6 collections" />
        <StatTile label="Vectors" value={totalVectors.toLocaleString()} sub="384-dim · all-MiniLM-L6-v2" />
        <StatTile label="Storage" value="1.84 GB" sub="persistent client" />
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
        {types.map((t) => (
          <button key={t} onClick={() => setFilter(t)}
            className={`px-3 h-8 rounded-lg text-[12px] border transition whitespace-nowrap ${
              filter === t
                ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[color-mix(in_srgb,var(--accent)_30%,transparent)]"
                : "bg-[var(--bg-card)] text-[var(--ink-muted)] border-[var(--line)] hover:text-[var(--ink)]"
            }`}>
            {t === "all" ? "All types" : t}
            {t === "all" && <span className="ml-1.5 font-mono text-[10px] text-[var(--ink-dim)]">{items.length}</span>}
          </button>
        ))}
        <div className="ml-auto">
          <div className="flex items-center bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-8 px-2.5 text-[12px] gap-2 w-64">
            <Search className="w-3 h-3 text-[var(--ink-dim)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, client, tag…"
              className="bg-transparent outline-none flex-1 text-[var(--ink)]" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="sf-card overflow-hidden">
        <div className="grid grid-cols-[1.6fr_1fr_110px_90px_1fr_130px_100px] gap-4 px-5 py-3 border-b border-[var(--line)] bg-[var(--bg-soft)] text-[10px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">
          <span>Title</span><span>Client</span><span>Type</span><span>Score</span>
          <span>Tags</span><span>Updated</span><span className="text-right">Actions</span>
        </div>
        {filtered.map((item) => (
          <KBRow
            key={item.id}
            item={item}
            onEdit={() => setEditing(item.id)}
            onDelete={() => handleDelete(item.id)}
          />
        ))}
        {filtered.length === 0 && (
          <div className="px-5 py-12 text-center text-[var(--ink-muted)] text-[13px]">
            No documents ·{" "}
            <button className="text-[var(--accent)] hover:underline" onClick={() => setEditing("new")}>
              add the first one
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {editing !== null && (
        <KBModal
          item={editing === "new" ? null : (items.find((x) => x.id === editing) ?? null)}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
