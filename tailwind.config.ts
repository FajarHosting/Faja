import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#080d19",
        panel: "#101827",
        brand: "#2563eb"
      }
    }
  },
  plugins: []
};
export default config;
