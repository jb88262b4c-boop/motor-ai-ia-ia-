import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#16233B",
        inksoft: "#22334F",
        paper: "#FAFAF8",
        line: "#E3E6E1",
        accent: "#2E5EAA",
        cumple: "#1E7F5C",
        parcial: "#B7791F",
        nocumple: "#A93030",
      },
      fontFamily: {
        serif: ["'IBM Plex Serif'", "Georgia", "serif"],
        sans: ["'IBM Plex Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
