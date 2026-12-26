/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        sidebar: {
          DEFAULT: "var(--sidebar)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
        chart: {
          1: "var(--chart-1)",
          2: "var(--chart-2)",
          3: "var(--chart-3)",
          4: "var(--chart-4)",
          5: "var(--chart-5)",
        },
      },
      ringOffsetColor: {
        background: "var(--background)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      fontSize: {
        display: [
          "clamp(2.5rem, 5.2vw, 3.5rem)",
          { lineHeight: "1.1", letterSpacing: "-0.035em" },
        ],
        section: [
          "clamp(2rem, 3.6vw, 2.5rem)",
          { lineHeight: "1.2", letterSpacing: "-0.03em" },
        ],
        title: ["1.5rem", { lineHeight: "1.35", letterSpacing: "-0.02em" }],
        "body-lg": ["1.125rem", { lineHeight: "1.7" }],
        body: ["1rem", { lineHeight: "1.75" }],
        label: ["0.75rem", { lineHeight: "1.5", letterSpacing: "0.08em" }],
        caption: ["0.75rem", { lineHeight: "1.5" }],
      },
      transitionProperty: {
        translate: "translate",
      },
      backgroundImage: {
        noise: "url('/img/hero-pattern.svg')",
        gradient: "radial",
      },
      gridTemplateRows: {
        card: "repeat(4, auto)",
      },
      gridTemplateCol: {
        card: "60% 40%",
      },
      lineHeight: {
        subhead: "1.1",
        head: "1.3",
        text: "1.5",
      },
      letterSpacing: {
        head: "-0.03em",
        text: "0.03em",
      },
      boxShadow: {
        top: "0px -10px 15px -3px rgba(0,0,0,0.2)",
      },
    },
  },
  plugins: [],
};
