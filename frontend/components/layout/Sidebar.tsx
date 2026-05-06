"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Upload, Activity, Library, Database, LayoutDashboard, BarChart3, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { getHealth } from "@/src/lib/api";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/generate", label: "Generate", icon: Upload },
  { href: "/progress", label: "Live Run", icon: Activity },
  { href: "/library", label: "SOW Library", icon: Library },
  { href: "/kb", label: "Knowledge Base", icon: Database },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface HealthRow {
  name: string;
  ms: number | null;
  status: "ok" | "err";
}

function HealthItem({ name, ms, status }: HealthRow) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[var(--ink-muted)]">{name}</span>
      {status === "ok" && ms !== null ? (
        <span className="text-[var(--ok)]">{ms}ms</span>
      ) : (
        <span className="text-[var(--err)]">down</span>
      )}
    </div>
  );
}

function StatusDot({ kind = "ok", pulse = false }: { kind?: "ok" | "warn" | "err" | "run" | "idle"; pulse?: boolean }) {
  const map: Record<string, string> = {
    ok: "bg-[var(--ok)]", warn: "bg-[var(--warn)]", err: "bg-[var(--err)]",
    run: "bg-[var(--accent)]", idle: "bg-[var(--ink-dim)]",
  };
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${map[kind]} ${pulse ? "sf-pulse-ring" : ""}`} />;
}

export default function Sidebar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<HealthRow[]>([
    { name: "ChromaDB", ms: null, status: "ok" },
    { name: "MySQL", ms: null, status: "ok" },
    { name: "Anthropic", ms: null, status: "ok" },
  ]);
  const [allOk, setAllOk] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getHealth();
        const d = res.data;
        const rows: HealthRow[] = [
          { name: "ChromaDB", ms: d.chromadb?.latency_ms ?? null, status: d.chromadb?.status === "ok" ? "ok" : "err" },
          { name: "MySQL", ms: d.mysql?.latency_ms ?? null, status: d.mysql?.status === "ok" ? "ok" : "err" },
          { name: "Anthropic", ms: d.anthropic?.latency_ms ?? null, status: d.anthropic?.status === "ok" ? "ok" : "err" },
        ];
        setHealth(rows);
        setAllOk(rows.every((r) => r.status === "ok"));
      } catch {
        // keep defaults
      }
    };
    fetch();
    const id = setInterval(fetch, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className="w-[240px] shrink-0 border-r border-[var(--line)] bg-[var(--bg-soft)] flex flex-col h-screen sticky top-0">
      {/* Branding */}
      <div className="px-5 py-5 flex items-center gap-2.5 border-b border-[var(--line)]">
        <div className="w-9 h-9 rounded-xl grid place-items-center bg-gradient-to-br from-[var(--accent)] to-[var(--accent-deep)] text-white">
          <svg xmlns="http://www.w3.org/2000/svg" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          </svg>
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight">ScopeForge</div>
          <div className="text-[10px] font-mono text-[var(--ink-dim)] uppercase tracking-widest">v5.2 · 17 agents</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition text-left ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--ink)] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--accent-soft)] border border-transparent"
              }`}
            >
              <Icon className="w-[15px] h-[15px] shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <span className="w-1 h-4 rounded-full bg-[var(--accent)]" />}
            </Link>
          );
        })}
      </nav>

      {/* System Health */}
      <div className="p-3 border-t border-[var(--line)]">
        <div className="sf-card-soft p-3 text-[11px]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-mono text-[var(--ink-dim)] uppercase tracking-widest">System Health</span>
            <StatusDot kind={allOk ? "ok" : "err"} pulse={allOk} />
          </div>
          <div className="space-y-1.5 font-mono text-[var(--ink-muted)]">
            {health.map((h) => (
              <HealthItem key={h.name} {...h} />
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
