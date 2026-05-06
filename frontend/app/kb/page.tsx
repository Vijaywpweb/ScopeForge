"use client";

import { useState } from "react";
import { addToKB } from "../../src/lib/api";

export default function KBPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kbDocs, setKbDocs] = useState<any[]>([]);
  const [kbFile, setKBFile] = useState<File | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [metadata, setMetadata] = useState({
    client: "",
    projectType: "",
    quality: "",
    tags: "",
  });

  const handleSubmit = async () => {
    if (!kbFile) {
      setError("Please select a file");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg("");
    try {
      const fd = new FormData();
      fd.append("file", kbFile);
      fd.append("client", metadata.client);
      fd.append("project_type", metadata.projectType);
      fd.append("quality", metadata.quality);
      fd.append("tags", metadata.tags);
      const res = await addToKB(fd);
      const docId = res?.data?.doc_id || res?.data?.id || "unknown";
      setSuccessMsg(`Added to KB. Doc ID: ${docId}`);
      setKbDocs((prev) => [...prev, { name: kbFile.name, doc_id: docId }]);
    } catch {
      setError("Failed to add document to KB");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sf-fadein">
      <h1 className="text-[28px] font-semibold tracking-tight mb-2">Knowledge Base</h1>
      <p className="text-[14px] text-[var(--ink-muted)] mb-6">Past SOWs feed semantic retrieval and cache behavior.</p>
      <div className="sf-card p-5">
        <div className="grid grid-cols-2 gap-3 mb-4">
          <input
            type="file"
            className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px] col-span-2"
            onChange={(e) => setKBFile(e.target.files?.[0] ?? null)}
          />
          <input
            className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
            placeholder="Client"
            value={metadata.client}
            onChange={(e) => setMetadata({ ...metadata, client: e.target.value })}
          />
          <input
            className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
            placeholder="Project Type"
            value={metadata.projectType}
            onChange={(e) => setMetadata({ ...metadata, projectType: e.target.value })}
          />
          <input
            className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
            placeholder="Quality"
            value={metadata.quality}
            onChange={(e) => setMetadata({ ...metadata, quality: e.target.value })}
          />
          <input
            className="rounded-lg border border-[var(--line)] bg-transparent p-2 text-[12px]"
            placeholder="Tags"
            value={metadata.tags}
            onChange={(e) => setMetadata({ ...metadata, tags: e.target.value })}
          />
          <button
            type="button"
            disabled={loading}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-lg border font-medium transition h-9 px-3.5 text-[13px] bg-[var(--accent)] text-white hover:opacity-90 border-transparent disabled:opacity-60 disabled:cursor-not-allowed col-span-2"
          >
            {loading ? "Uploading..." : "Add To KB"}
          </button>
        </div>
        {successMsg && <div className="text-[12px] text-[var(--ok)] mb-3">{successMsg}</div>}
        {error && <div className="text-[12px] text-[var(--err)] mb-3">{error}</div>}
        <div className="text-[12px] font-medium mb-3">Documents</div>
        <div className="space-y-2">
          {kbDocs.length === 0 && (
            <>
              <div className="sf-card-soft p-3">Acme Corp · Treasury Dashboard SOW</div>
              <div className="sf-card-soft p-3">Northwind Mobile Onboarding SOW</div>
              <div className="sf-card-soft p-3">Globex Data Pipeline Implementation</div>
            </>
          )}
          {kbDocs.map((doc, idx) => (
            <div key={`${doc.doc_id}-${idx}`} className="sf-card-soft p-3">
              {doc.name || "Uploaded Document"} · {doc.doc_id || "n/a"}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
