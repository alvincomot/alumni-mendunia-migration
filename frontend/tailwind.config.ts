import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    "request-state-loading",
    "request-state-empty",
    "request-state-error",
    "request-state-permission",
    "request-state-inline",
    "request-state-centered",
    "skeleton-dashboard",
    "skeleton-table",
    "skeleton-detail",
    "status-neutral",
    "status-info",
    "status-success",
    "status-warning",
    "status-danger",
    "dialog-sm",
    "dialog-md",
    "metric-neutral",
    "metric-info",
    "metric-success",
    "metric-warning",
    "metric-danger",
    "dashboard-panel-auto",
    "dashboard-panel-md",
    "dashboard-panel-lg",
    "activity-icon-neutral",
    "activity-icon-info",
    "activity-icon-success",
    "activity-icon-warning",
    "activity-icon-danger",
    "progress-color-1",
    "progress-color-2",
    "progress-color-3",
    "progress-color-4",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Arial", "sans-serif"],
        heading: ["Plus Jakarta Sans", "Inter", "Arial", "sans-serif"],
      },
      colors: {
        background: "var(--canvas)",
        foreground: "var(--text)",
        card: {
          DEFAULT: "var(--surface)",
          foreground: "var(--text)",
        },
        popover: {
          DEFAULT: "var(--surface)",
          foreground: "var(--text)",
        },
        primary: {
          DEFAULT: "var(--nav)",
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "var(--surface-subtle)",
          foreground: "var(--nav)",
        },
        muted: {
          DEFAULT: "var(--surface-subtle)",
          foreground: "var(--muted)",
        },
        accent: {
          DEFAULT: "var(--accent-teal)",
          foreground: "#ffffff",
        },
        destructive: {
          DEFAULT: "var(--danger)",
          foreground: "#ffffff",
        },
        border: "var(--line)",
        input: "var(--line-strong)",
        ring: "var(--accent-teal)",
        success: {
          DEFAULT: "var(--success)",
          foreground: "var(--success-text)",
          surface: "var(--success-bg)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          foreground: "var(--warning-text)",
          surface: "var(--warning-bg)",
        },
        info: {
          DEFAULT: "var(--info)",
          surface: "var(--info-bg)",
        },
      },
      borderRadius: {
        control: "var(--radius-control)",
        panel: "var(--radius-panel)",
        overlay: "var(--radius-overlay)",
      },
      boxShadow: {
        surface: "var(--shadow-surface)",
        form: "var(--shadow-form)",
        overlay: "var(--shadow-overlay)",
      },
    },
  },
} satisfies Config;
