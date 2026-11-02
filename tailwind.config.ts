import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./config/**/*.{js,ts}",
    "./src/aura/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "var(--aura-bg)",
        paper: "var(--aura-ink)",
        accent: {
          DEFAULT: "var(--aura-accent)",
          fg: "var(--aura-on-accent)",
          strong: "var(--aura-accent-strong)",
          soft: "var(--aura-accent-soft)",
        },
        secondary: "var(--aura-ink)",
        surface: {
          DEFAULT: "var(--aura-surface)",
          raised: "var(--aura-surface-2)",
          high: "var(--aura-surface-3)",
        },
        line: "var(--aura-line)",
        "line-strong": "var(--aura-line-strong)",
        muted: "var(--aura-ink-3)",
        danger: "var(--aura-danger)",
        success: "var(--aura-success)",
        warn: "var(--aura-warn)",
      },
      fontFamily: {
        display: ["var(--aura-font-display)"],
        sans: ["var(--aura-font-sans)"],
      },
      letterSpacing: {
        tighterx: "-0.06em",
      },
      maxWidth: {
        site: "1180px",
        prose: "68ch",
      },
      borderRadius: {
        card: "22px",
      },
    },
  },
  plugins: [],
};

export default config;
