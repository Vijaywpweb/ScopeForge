"use client";
import { Search, Bell, Command } from "lucide-react";

export default function Topbar() {
  return (
    <header className="h-14 border-b border-[var(--line)] bg-[var(--bg-soft)]/60 backdrop-blur flex items-center px-6 gap-4">
      <div className="flex items-center gap-2 text-[12px] font-mono text-[var(--ink-dim)]">
        <span className="text-[var(--ink-muted)]">workspace</span>
        <span>/</span>
        <span className="text-[var(--ink)]">acme-corp</span>
      </div>
      <div className="flex-1 max-w-md mx-auto">
        <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-[var(--bg-card)] border border-[var(--line)] text-sm text-[var(--ink-muted)]">
          <Search className="w-3.5 h-3.5" />
          <span className="flex-1">Search runs, SOWs, tasks…</span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-soft)] border border-[var(--line)]">⌘K</kbd>
        </div>
      </div>
      <button className="w-9 h-9 grid place-items-center rounded-lg hover:bg-white/5 text-[var(--ink-muted)]"><Bell className="w-4 h-4" /></button>
      <div className="flex items-center gap-2.5 pl-3 border-l border-[var(--line)]">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#8B7CFF] to-[#FF7CC9] grid place-items-center text-[11px] font-semibold">SF</div>
        <div className="text-[12px] leading-tight">
          <div>Sarah Foley</div>
          <div className="text-[var(--ink-dim)] font-mono text-[10px]">admin</div>
        </div>
      </div>
    </header>
  );
}
