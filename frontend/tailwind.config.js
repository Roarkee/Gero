/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // The night palette and the colours below are theme variables (see
        // index.css). Dark values are the default everywhere; inside the signed-in
        // app, html.theme-light swaps in the light ones. Brand pages stay dark.
        // 400 is the faintest text colour that still reads at 4.5:1 on 700–950.
        night: {
          50: "rgb(var(--night-50) / <alpha-value>)", // primary text
          300: "rgb(var(--night-300) / <alpha-value>)", // secondary text
          400: "rgb(var(--night-400) / <alpha-value>)", // muted text
          500: "rgb(var(--night-500) / <alpha-value>)", // strong borders, glow
          600: "rgb(var(--night-600) / <alpha-value>)", // hairlines
          700: "rgb(var(--night-700) / <alpha-value>)", // raised cards
          800: "rgb(var(--night-800) / <alpha-value>)", // panels
          900: "rgb(var(--night-900) / <alpha-value>)", // page background, inputs
          950: "rgb(var(--night-950) / <alpha-value>)", // header, footer, deep bands, the app frame
        },
        // Hairlines and tints: white over dark, ink over light.
        fg: "rgb(var(--fg) / calc(<alpha-value> * var(--fg-boost)))",
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          soft: "rgb(var(--accent-soft) / <alpha-value>)", // text on an accent tint
        },
        // Status colours. DEFAULT for dots, bars and icons; soft for text.
        good: { DEFAULT: "rgb(var(--good) / <alpha-value>)", soft: "rgb(var(--good-soft) / <alpha-value>)" },
        warning: { DEFAULT: "rgb(var(--warning) / <alpha-value>)", soft: "rgb(var(--warning-soft) / <alpha-value>)" },
        danger: { DEFAULT: "rgb(var(--danger) / <alpha-value>)", soft: "rgb(var(--danger-soft) / <alpha-value>)" },
        // The raised work surface inside the app frame (night-950).
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        primary: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
          950: "#1e1b4b",
        },
        secondary: {
          50:  "#ecfdf5",
          100: "#d1fae5",
          200: "#a7f3d0",
          300: "#6ee7b7",
          400: "#34d399",
          500: "#10b981",
          600: "#059669",
          700: "#047857",
          800: "#065f46",
          900: "#064e3b"
        },
        gray: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#0f172a",
          950: "#020617",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        // Brand pages (landing, sign-in, public). Loaded in index.html.
        brand: ['"Geist"', "Inter", "system-ui", "sans-serif"],
        "brand-mono": ['"Geist Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        soft: "0 2px 8px rgba(0, 0, 0, 0.08)",
        medium: "0 4px 12px rgba(0, 0, 0, 0.12)",
        large: "0 8px 24px rgba(0, 0, 0, 0.16)",
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
        "slide-down": "slideDown 0.3s ease-out",
        marquee: "marquee 40s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideDown: {
          "0%": { transform: "translateY(-10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        // Scrolls a row that holds its items twice, so the loop is seamless.
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};
