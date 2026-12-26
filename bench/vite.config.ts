import { defineConfig } from "vite";

const reader =
  process.env.MTG_CITY_READER ?? new URL("./no-reader.ts", import.meta.url).pathname;

export default defineConfig({
  root: "bench",
  build: { target: "es2022", outDir: "dist", emptyOutDir: true },
  worker: { format: "es" },
  resolve: { alias: { "@city": reader } },
});
