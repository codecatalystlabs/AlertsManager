import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    // constants/, lib/ and hooks/ also contain JSX with Tailwind classes (e.g.
    // table column cells defined in constants/*.tsx). Without these globs those
    // classes are never generated and render unstyled — the cause of the missing
    // verified/status pills.
    "./constants/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Text-only inks for the two status hues. The --success/--warning fills
      // are right for bars, dots and tints, but as TEXT they measured ~3:1
      // (green) and ~2:1 (amber) on white — under WCAG AA. Overriding
      // textColor alone leaves every bg-/border- use of the tokens untouched.
      textColor: {
        success: { DEFAULT: "hsl(var(--success-ink) / <alpha-value>)" },
        warning: { DEFAULT: "hsl(var(--warning-ink) / <alpha-value>)" },
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground))",
          hover: "hsl(var(--primary-hover))",
        },
        success: {
          DEFAULT: "hsl(var(--success) / <alpha-value>)",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning) / <alpha-value>)",
          foreground: "hsl(var(--warning-foreground))",
        },
        // "Do this next" — not a status, an instruction. See --action.
        action: {
          DEFAULT: "hsl(var(--action) / <alpha-value>)",
          foreground: "hsl(var(--action-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
          hover: "hsl(var(--secondary-hover))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground))",
          hover: "hsl(var(--destructive-hover))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        // Editorial loader accent stripes (Uganda flag — red / yellow / green).
        "accent-red": "oklch(var(--accent-red))",
        "accent-yellow": "oklch(var(--accent-yellow))",
        "accent-green": "oklch(var(--accent-green))",
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Uganda identity accents. `red` is the brand primary (kept in sync
        // with --primary) so the 140+ existing `*-uganda-red` usages all adopt
        // the refined crimson. Yellow/black are sparing flag accents.
        uganda: {
          black: "#1A1A1A",
          yellow: "#FCDC04",
          red: "#C1272D",
          blue: "#0066CC",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Arial",
          "sans-serif",
        ],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
export default config
