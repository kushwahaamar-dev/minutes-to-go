import { createHash } from "node:crypto";

/**
 * Starts a city page's two files with the page, before the app's script has arrived. It sits in the
 * head of the page, and its hash is in the Content-Security-Policy of vercel.json (a test keeps the two
 * together). The app takes each answer once, in src/load/fetch.ts. A preload would not do: WebKit does
 * not hand a preloaded file to `fetch` and fetches it a second time.
 */
export const EARLY = `window.__early={};for(const f of document.currentScript.dataset.files.split(" "))window.__early[f]=fetch(f).catch(()=>{})`;

export const earlyHash = () =>
  `'sha256-${createHash("sha256").update(EARLY).digest("base64")}'`;
