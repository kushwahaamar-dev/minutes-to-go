import { defineConfig, mergeConfig } from "vitest/config";
import base from "./vite.config.ts";

/** The shared Mac is often busy; a test that loads a whole city must not fail for waiting its turn. */
export default mergeConfig(
  base,
  defineConfig({ test: { testTimeout: 30_000, hookTimeout: 30_000 } }),
);
