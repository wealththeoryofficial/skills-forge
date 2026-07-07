import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        ink: {
          DEFAULT: "#0B0E14",
          soft: "#151A24",
        },
        paper: "#F5F3EE",
        mint: {
          DEFAULT: "#00D9A3",
          dim: "#0BA37D",
        },
        coral: {
          DEFAULT: "#FF5470",
          dim: "#D6415A",
        },
        slate: {
          DEFAULT: "#6C7A93",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  plugins: [],
};
export default config;
