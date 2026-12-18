import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0F766E", dark: "#0b5e58", light: "#ccfbf1" },
        surface: "#F3F4F6",
        warn: "#F59E0B",
        danger: "#EF4444",
        success: "#10B981",
      },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', "Inter", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
