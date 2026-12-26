import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { pagesPlugin } from "./scripts/pages.ts";
import { serviceWorker } from "./scripts/service-worker.ts";
import { siteFiles } from "./scripts/site-files.ts";

const SHARED = [
  "/src/map/themes.ts",
  "/src/map/theme.ts",
  "/src/map/view.ts",
  "/src/look/",
  "/src/app/remember.ts",
  "/src/app/state.ts",
  "/src/core/types.ts",
  "/src/core/streetName.ts",
  "/src/corner/street.ts",
  "/src/corner/Named.tsx",
  "/src/corner/names.ts",
];

export default defineConfig({
  plugins: [preact(), siteFiles(), pagesPlugin(), serviceWorker()],
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // The English words are one file, and the small modules the first page and the lazy parts both use
        // are another: apart they were a dozen requests of a few hundred bytes each.
        manualChunks: (id) => {
          if (id.includes("/src/words/en/")) return "english";
          if (SHARED.some((part) => id.includes(part))) return "shared";
          return undefined;
        },
      },
    },
  },
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
});
