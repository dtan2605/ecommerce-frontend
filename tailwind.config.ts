import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#FF424E",
          50: "#FFF0F1",
          100: "#FFE0E2",
          200: "#FFC2C5",
          500: "#FF424E",
          600: "#E63A45",
          700: "#CC333D",
        },
        accent: {
          DEFAULT: "#1877F2",
          50: "#E8F0FE",
          500: "#1877F2",
          600: "#1565D0",
        },
        surface: {
          DEFAULT: "#F5F5F5",
          50: "#FAFAFA",
          100: "#F5F5F5",
          200: "#EEEEEE",
        },
        text: {
          primary: "#222222",
          secondary: "#808089",
        },
        success: "#00AB56",
        warning: "#FF8C00",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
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
        "fade-in": "fadeIn 200ms ease-out",
        "slide-up": "slideUp 250ms ease-out",
        "scale-in": "scaleIn 150ms ease-out",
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
          from: { transform: "scale(0.95)" },
          to: { transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
