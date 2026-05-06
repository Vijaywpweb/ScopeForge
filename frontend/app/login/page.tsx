"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { Btn } from "@/components/ui/primitives";

function Field({
  label,
  value,
  onChange,
  type = "text",
  icon,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  icon?: React.ReactNode;
  suffix?: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-[11px] font-mono uppercase tracking-widest text-[var(--ink-dim)] mb-1.5 block">
        {label}
      </label>
      <div className="flex items-center bg-[var(--input-bg)] border border-[var(--line)] rounded-lg h-10 px-3 text-[13px] gap-2 focus-within:border-[var(--accent)] transition">
        {icon && <span className="text-[var(--ink-dim)]">{icon}</span>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 bg-transparent outline-none text-[var(--ink)]"
        />
        {suffix}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [email, setEmail] = useState("sarah@acme.com");
  const [pwd, setPwd] = useState("password");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);

  const handleLogin = () => {
    // Store a session token (mock)
    localStorage.setItem("sf-auth", "admin");
    router.push("/");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 sf-mesh-bg" style={{ background: "var(--bg)" }}>
      {/* Theme toggle */}
      <button
        onClick={toggle}
        className="absolute top-5 right-5 w-9 h-9 grid place-items-center rounded-lg border border-[var(--line)] bg-[var(--bg-soft)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-[400px] sf-fadein">
        {/* Logo */}
        <div className="flex items-center gap-2.5 justify-center mb-7">
          <div className="w-10 h-10 rounded-xl grid place-items-center bg-gradient-to-br from-[var(--accent)] to-[var(--accent-deep)] text-white">
            <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
          </div>
          <div className="text-[18px] font-semibold tracking-tight">ScopeForge</div>
        </div>

        <div className="sf-card p-7">
          <h1 className="text-[20px] font-semibold tracking-tight">Sign in</h1>
          <p className="text-[12px] text-[var(--ink-muted)] mt-1 mb-6">
            Enter your credentials to access your workspace.
          </p>

          <div className="space-y-3.5">
            <Field
              label="Email"
              value={email}
              onChange={setEmail}
              type="email"
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                </svg>
              }
            />
            <Field
              label="Password"
              value={pwd}
              onChange={setPwd}
              type={show ? "text" : "password"}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              }
              suffix={
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="text-[var(--ink-dim)] hover:text-[var(--ink)] transition"
                >
                  {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              }
            />

            <div className="flex items-center justify-between text-[12px]">
              <label className="flex items-center gap-2 text-[var(--ink-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Remember me
              </label>
              <button className="text-[var(--accent)] hover:underline underline-offset-4 text-[12px]">
                Forgot password?
              </button>
            </div>

            <Btn
              kind="primary"
              size="lg"
              className="w-full justify-center mt-2"
              onClick={handleLogin}
            >
              Sign in →
            </Btn>
          </div>

          <div className="hairline-grad my-5" />

          <div className="flex gap-2">
            <Btn kind="ghost" size="md" className="flex-1 justify-center" onClick={handleLogin}>SSO</Btn>
            <Btn kind="ghost" size="md" className="flex-1 justify-center" onClick={handleLogin}>Google</Btn>
            <Btn kind="ghost" size="md" className="flex-1 justify-center" onClick={handleLogin}>GitHub</Btn>
          </div>
        </div>

        <div className="text-[11px] text-[var(--ink-dim)] text-center mt-5 font-mono">
          v5.2 · multi-tenant · SOC2
        </div>
      </div>
    </div>
  );
}
