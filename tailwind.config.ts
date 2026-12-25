import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#f0f7f2", 100: "#dcebe1", 200: "#b9d7c3",
          300: "#8fbfa1", 400: "#5fa27c", 500: "#3d8560",
          600: "#2c6b4c", 700: "#23553e", 800: "#1d4432", 900: "#0f2a1e",
        },
        graphite: {
          50: "#f6f6f7", 100: "#e2e3e5", 200: "#c5c7cb", 300: "#a0a3aa",
          400: "#7b7f88", 500: "#5f636c", 600: "#4b4e56", 700: "#3d4046",
          800: "#2a2c30", 900: "#18191c",
        },
        amber: {
          400: "#fbbf24", 500: "#f59e0b", 600: "#d97706",
        },
        steel: {
          400: "#94a3b8", 500: "#64748b", 600: "#475569",
        },
        signal: "#dc2626",
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
