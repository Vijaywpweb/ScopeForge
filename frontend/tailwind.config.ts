import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      colors: {
        bg: { DEFAULT: "#0B0D10", soft: "#111418", card: "#15191F", line: "#1F2530" },
        ink: { DEFAULT: "#E6E8EC", muted: "#9097A1", dim: "#5B6470" },
        accent: { DEFAULT: "#8B7CFF", soft: "#3B3470", deep: "#5B4DDC" },
        ok: "#4ADE80",
        warn: "#F5C451",
        err: "#FF6E7A",
      },
      borderRadius: { xl2: "14px" },
    },
  },
  plugins: [],
};
export default config;
