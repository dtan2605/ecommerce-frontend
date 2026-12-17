import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#ee4d2d",
          50: "#fff4f1",
          100: "#ffe7e1",
          200: "#ffc9bd",
          300: "#ffa08c",
          400: "#f7745a",
          500: "#ee4d2d",
          600: "#d83f20",
          700: "#b53218",
          800: "#912a16",
        },
        accent: {
          DEFAULT: "#2673dd",
          50: "#eef4fd",
          100: "#dbe8fb",
          500: "#2673dd",
          600: "#1c5fc0",
        },
        surface: {
          DEFAULT: "#f5f5f5",
          50: "#fafafa",
          100: "#f5f5f5",
          200: "#efefef",
          300: "#e4e4e4",
        },
        ink: {
          primary: "#1f1f1f",
          secondary: "#6b6b6b",
          muted: "#9a9a9a",
        },
        success: "#00ab56",
        warning: "#f59e0b",
      },
      fontFamily: {
        sans: [
          "Inter",
          "Be Vietnam Pro",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0, 0, 0, 0.05)",
        "card-hover": "0 4px 16px rgba(0, 0, 0, 0.09)",
        pop: "0 8px 28px rgba(0, 0, 0, 0.14)",
        header: "0 2px 10px rgba(0, 0, 0, 0.08)",
      },
      spacing: {
        4.5: "1.125rem",
        18: "4.5rem",
      },
      fontSize: {
        "2.5xl": ["1.75rem", "2.25rem"],
      },
      animation: {
        shimmer: "shimmer 1.5s infinite",
        "fade-in": "fadeIn 180ms ease-out",
        "slide-up": "slideUp 220ms ease-out",
        "scale-in": "scaleIn 140ms ease-out",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          from: { transform: "scale(0.96)", opacity: "0" },
          to: { transform: "scale(1)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
