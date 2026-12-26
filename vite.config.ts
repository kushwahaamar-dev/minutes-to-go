import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { siteFiles } from "./scripts/site-files.ts";

export default defineConfig({
  plugins: [preact(), siteFiles()],
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { plain: "looks/plain/index.html" } },
  },
  // MapLibre 6 finds its worker by address; pre-bundling breaks that in dev.
  optimizeDeps: { exclude: ["maplibre-gl"] },
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
});
