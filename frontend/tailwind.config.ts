import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { night: "#080D18", deep: "#101827", surface: "#172235", ivory: "#F5F2EA", muted: "#A7B1C2", gold: "#D6B77A", sea: "#76B9D5", moss: "#83B89A" },
    fontFamily: { display: ["'Fraunces Variable'", "Georgia", "serif"], sans: ["'Inter Variable'", "system-ui", "sans-serif"] },
  } },
} satisfies Config;
