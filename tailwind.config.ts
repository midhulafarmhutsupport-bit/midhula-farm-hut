import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { ink: "#07070b", amber: "#f0a81c", magenta: "#c2188b", wa: "#25d366" }, fontFamily: { display: ["Bricolage Grotesque", "system-ui", "sans-serif"], body: ["DM Sans", "system-ui", "sans-serif"] } } },
  plugins: [],
};
export default config;
