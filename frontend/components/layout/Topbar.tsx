"use client";

import { Search, Bell, Sun, Moon, LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";

function crumbsFromPath(path: string): string[] {
  const segs = path.split("/").filter(Boolean);
  if (segs.length === 0) return ["workspace", "dashboard"];
  return ["workspace", ...segs];
}

export default function Topbar() {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const crumbs = crumbsFromPath(pathname);

  return (
    <header className="h-14 border-b border-[var(--line)] bg-[var(--bg-soft)] flex items-center px-6 gap-4 sticky top-0 z-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[12px] font-mono">
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && <span className="text-[var(--ink-dim)]">/</span>}
            <span className={i === crumbs.length - 1 ? "text-[var(--ink)]" : "text-[var(--ink-muted)]"}>{c}</span>
          </span>
        ))}
      </div>

      {/* Search */}
      <div className="flex-1 max-w-md mx-auto">
        <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-[var(--bg-card)] border border-[var(--line)] text-[13px] text-[var(--ink-muted)]">
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="flex-1">Search runs, SOWs, tasks…</span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-soft)] border border-[var(--line)]">⌘K</kbd>
        </div>
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggle}
        title="Toggle theme"
        className="w-9 h-9 grid place-items-center rounded-lg hover:bg-[var(--accent-soft)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Notifications */}
      <button className="w-9 h-9 grid place-items-center rounded-lg hover:bg-[var(--accent-soft)] text-[var(--ink-muted)] hover:text-[var(--ink)] relative">
        <Bell className="w-4 h-4" />
        <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
      </button>

      {/* User */}
      <div className="flex items-center gap-2.5 pl-3 border-l border-[var(--line)]">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--pink)] grid place-items-center text-[11px] font-semibold text-white">
          SF
        </div>
        <div className="text-[12px] leading-tight">
          <div className="text-[var(--ink)]">Sarah Foley</div>
          <div className="text-[var(--ink-dim)] font-mono text-[10px]">admin · acme</div>
        </div>
        <button
          title="Sign out"
          className="ml-1 text-[var(--ink-dim)] hover:text-[var(--err)] transition"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
