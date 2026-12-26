import { defineConfig } from "vite";

export default defineConfig({
  root: "bench",
  build: { target: "es2022", outDir: "dist", emptyOutDir: true },
  worker: { format: "es" },
});
