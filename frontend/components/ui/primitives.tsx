"use client";

import { ReactNode } from "react";

export function Badge({ kind = "neutral", children, dot = false }: { kind?: "ok" | "warn" | "err" | "info" | "accent" | "neutral"; children: ReactNode; dot?: boolean; }) {
  const map = {
    ok: "bg-[color-mix(in_srgb,var(--ok)_12%,transparent)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_25%,transparent)]",
    warn: "bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_25%,transparent)]",
    err: "bg-[color-mix(in_srgb,var(--err)_12%,transparent)] text-[var(--err)] border-[color-mix(in_srgb,var(--err)_25%,transparent)]",
    info: "bg-[color-mix(in_srgb,var(--info)_12%,transparent)] text-[var(--info)] border-[color-mix(in_srgb,var(--info)_25%,transparent)]",
    accent: "bg-[var(--accent-soft)] text-[var(--accent)] border-[color-mix(in_srgb,var(--accent)_25%,transparent)]",
    neutral: "bg-[var(--input-bg)] text-[var(--ink-muted)] border-[var(--line)]",
  };
  return <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${map[kind]}`}>{dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}{children}</span>;
}

export function Btn({ children, kind = "primary" }: { children: ReactNode; kind?: "primary" | "ghost" | "soft"; }) {
  const variants = {
    primary: "bg-[var(--accent)] text-white hover:opacity-90 border-transparent",
    ghost: "bg-transparent text-[var(--ink)] border-[var(--line-strong)] hover:bg-[var(--accent-soft)]",
    soft: "bg-[var(--accent-soft)] text-[var(--ink)] border-[var(--line)] hover:opacity-90",
  };
  return <button className={`inline-flex items-center gap-2 rounded-lg border font-medium transition h-9 px-3.5 text-[13px] ${variants[kind]}`}>{children}</button>;
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode; }) {
  return <section><div className="mb-3"><h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>{hint && <div className="text-[12px] text-[var(--ink-muted)] mt-0.5">{hint}</div>}</div>{children}</section>;
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string; }) {
  return <div className="sf-card p-5"><div className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">{label}</div><div className="text-[32px] font-semibold tracking-tight mt-2">{value}</div>{sub && <div className="text-[12px] text-[var(--ink-muted)] mt-1">{sub}</div>}</div>;
}
