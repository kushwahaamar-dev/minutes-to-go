import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { pagesPlugin } from "./scripts/pages.ts";
import { serviceWorker } from "./scripts/service-worker.ts";
import { siteFiles } from "./scripts/site-files.ts";

export default defineConfig({
  plugins: [preact(), siteFiles(), pagesPlugin(), serviceWorker()],
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
  },
  // MapLibre 6 finds its worker by address; pre-bundling breaks that in dev.
  optimizeDeps: { exclude: ["maplibre-gl"] },
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
});
