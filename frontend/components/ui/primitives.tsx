"use client";

import React, { ReactNode } from "react";

// ---------- Badge ----------
export function Badge({
  kind = "neutral",
  children,
  dot = false,
  className = "",
}: {
  kind?: "ok" | "warn" | "err" | "info" | "accent" | "neutral";
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  const map: Record<string, string> = {
    ok: "bg-[color-mix(in_srgb,var(--ok)_12%,transparent)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_25%,transparent)]",
    warn: "bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_25%,transparent)]",
    err: "bg-[color-mix(in_srgb,var(--err)_12%,transparent)] text-[var(--err)] border-[color-mix(in_srgb,var(--err)_25%,transparent)]",
    info: "bg-[color-mix(in_srgb,var(--info)_12%,transparent)] text-[var(--info)] border-[color-mix(in_srgb,var(--info)_25%,transparent)]",
    accent: "bg-[var(--accent-soft)] text-[var(--accent)] border-[color-mix(in_srgb,var(--accent)_25%,transparent)]",
    neutral: "bg-[var(--input-bg)] text-[var(--ink-muted)] border-[var(--line)]",
  };
  const dotColor: Record<string, string> = {
    ok: "bg-[var(--ok)]", warn: "bg-[var(--warn)]", err: "bg-[var(--err)]",
    info: "bg-[var(--info)]", accent: "bg-[var(--accent)]", neutral: "bg-[var(--ink-dim)]",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${map[kind]} ${className}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor[kind]}`} />}
      {children}
    </span>
  );
}

// ---------- Btn ----------
export function Btn({
  children,
  kind = "primary",
  size = "md",
  icon,
  onClick,
  className = "",
  disabled = false,
  type = "button",
}: {
  children?: ReactNode;
  kind?: "primary" | "ghost" | "soft" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const variants: Record<string, string> = {
    primary: "bg-[var(--accent)] text-white hover:opacity-90 border-transparent",
    ghost: "bg-transparent text-[var(--ink)] border-[var(--line-strong)] hover:bg-[var(--accent-soft)]",
    soft: "bg-[var(--accent-soft)] text-[var(--ink)] border-[var(--line)] hover:opacity-90",
    danger: "bg-[color-mix(in_srgb,var(--err)_15%,transparent)] text-[var(--err)] border-[color-mix(in_srgb,var(--err)_30%,transparent)] hover:bg-[color-mix(in_srgb,var(--err)_22%,transparent)]",
  };
  const sizes: Record<string, string> = {
    sm: "h-7 px-2.5 text-[12px]",
    md: "h-9 px-3.5 text-[13px]",
    lg: "h-11 px-5 text-[14px]",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-lg border font-medium transition ${variants[kind]} ${sizes[size]} ${className} disabled:opacity-60 disabled:cursor-not-allowed`}
    >
      {icon}{children}
    </button>
  );
}

// ---------- StatTile ----------
export function StatTile({
  label,
  value,
  sub,
  accent,
  trend,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: ReactNode;
  trend?: string;
}) {
  return (
    <div className="sf-card p-5 relative overflow-hidden">
      <div className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)]">{label}</div>
      <div className="flex items-baseline gap-2 mt-2">
        <div className="text-[32px] font-semibold tracking-tight">{value}</div>
        {trend && (
          <span className={`text-[11px] font-mono ${trend.startsWith("+") ? "text-emerald-400" : "text-rose-400"}`}>
            {trend}
          </span>
        )}
      </div>
      {sub && <div className="text-[12px] text-[var(--ink-muted)] mt-1">{sub}</div>}
      {accent && (
        <div className="absolute right-4 top-4 w-8 h-8 rounded-lg grid place-items-center bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/20">
          {accent}
        </div>
      )}
    </div>
  );
}

// ---------- StatusDot ----------
export function StatusDot({
  kind = "ok",
  pulse = false,
}: {
  kind?: "ok" | "warn" | "err" | "run" | "idle";
  pulse?: boolean;
}) {
  const map: Record<string, string> = {
    ok: "bg-[var(--ok)]",
    warn: "bg-[var(--warn)]",
    err: "bg-[var(--err)]",
    run: "bg-[var(--accent)]",
    idle: "bg-[var(--ink-dim)]",
  };
  return (
    <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${map[kind]} ${pulse ? "sf-pulse-ring" : ""}`} />
  );
}

// ---------- ProgressBar ----------
export function ProgressBar({
  value,
  color = "var(--accent)",
  height = 6,
}: {
  value: number;
  color?: string;
  height?: number;
}) {
  return (
    <div className="w-full rounded-full bg-[var(--input-bg)] overflow-hidden" style={{ height }}>
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  );
}

// ---------- Sparkline ----------
export function Sparkline({
  values,
  color = "var(--accent)",
  height = 36,
  fill = true,
}: {
  values: number[];
  color?: string;
  height?: number;
  fill?: boolean;
}) {
  if (!values || values.length < 2) return null;
  const w = 120, h = height;
  const max = Math.max(...values), min = Math.min(...values);
  const range = max - min || 1;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`)
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      {fill && <polygon points={`0,${h} ${pts} ${w},${h}`} fill={color} opacity="0.12" />}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- PageHeader ----------
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between mb-7">
      <div>
        {eyebrow && (
          <div className="text-[11px] font-mono text-[var(--ink-dim)] uppercase tracking-widest mb-2">{eyebrow}</div>
        )}
        <h1 className="text-[28px] font-semibold tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="text-[14px] text-[var(--ink-muted)] mt-1.5 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------- Section ----------
export function Section({
  title,
  hint,
  right,
  children,
  className = "",
}: {
  title: string;
  hint?: string;
  right?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="flex items-end justify-between mb-3">
        <div>
          <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
          {hint && <div className="text-[12px] text-[var(--ink-muted)] mt-0.5">{hint}</div>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

// ---------- ModeBtn ----------
export function ModeBtn({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 h-7 rounded-md text-[11px] font-medium transition ${
        active ? "bg-[var(--bg-card)] text-[var(--ink)] shadow-sm" : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
      }`}
    >
      {icon}{children}
    </button>
  );
}

// ---------- Chip ----------
export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] bg-[var(--accent-soft)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_22%,transparent)] font-mono">
      {children}
    </span>
  );
}

// ---------- ConfigToggle ----------
export function ConfigToggle({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint?: string;
  on?: boolean;
  onChange?: (v: boolean) => void;
}) {
  const [v, setV] = React.useState(!!on);
  const toggle = () => { setV(!v); onChange?.(!v); };
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-[13px]">{label}</div>
        {hint && <div className="text-[10px] text-[var(--ink-dim)] font-mono">{hint}</div>}
      </div>
      <button
        type="button"
        onClick={toggle}
        className={`w-9 h-5 rounded-full relative transition ${v ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]"}`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition ${v ? "left-[18px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

// ---------- Toggle (controlled) ----------
export function Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`w-9 h-5 rounded-full relative transition ${value ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]"}`}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition ${value ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}
