"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Upload, Activity, Library, Database, LayoutDashboard, BarChart3, Settings, Hexagon } from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/generate", label: "Generate", icon: Upload },
  { href: "/progress", label: "Live Run", icon: Activity },
  { href: "/library", label: "SOW Library", icon: Library },
  { href: "/kb", label: "Knowledge Base", icon: Database },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-[240px] shrink-0 border-r border-[var(--line)] bg-[var(--bg-soft)] flex flex-col">
      <div className="px-5 py-6 flex items-center gap-2.5 border-b border-[var(--line)]">
        <div className="w-8 h-8 rounded-lg grid place-items-center bg-[var(--accent-soft)] border border-[var(--accent)]/30">
          <Hexagon className="w-4 h-4 text-[var(--accent)]" />
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight">ScopeForge</div>
          <div className="text-[10px] font-mono text-[var(--ink-dim)] uppercase tracking-widest">v5.2 · 17 agents</div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                active ? "bg-[var(--accent-soft)] text-[var(--ink)] border border-[var(--accent)]/20"
                       : "text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.03] border border-transparent"
              }`}>
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[var(--line)]">
        <div className="sf-card-soft p-3 text-[11px]">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[var(--ink-dim)] uppercase tracking-wider">System</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)] sf-pulse" />
          </div>
          <div className="space-y-1 font-mono text-[var(--ink-muted)]">
            <div className="flex justify-between"><span>ChromaDB</span><span className="text-[var(--ok)]">12ms</span></div>
            <div className="flex justify-between"><span>MySQL</span><span className="text-[var(--ok)]">8ms</span></div>
            <div className="flex justify-between"><span>LLM Router</span><span className="text-[var(--ok)]">ok</span></div>
          </div>
        </div>
      </div>
    </aside>
  );
}
