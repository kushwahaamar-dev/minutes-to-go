/** Runs `run` once the first picture has been drawn and marked, so that nothing it fetches is counted as part of it. */
export function afterLit(run: () => void): void {
  const go = () => void setTimeout(run);
  if (typeof PerformanceObserver !== "function") return go();
  new PerformanceObserver((list, watch) => {
    if (!list.getEntries().some((e) => e.name === "city:lit")) return;
    watch.disconnect();
    go();
  }).observe({ type: "mark", buffered: true });
}

/**
 * What the page does once the first city is on screen, so that none of it competes with the picture
 * and using the map afterwards asks for nothing: it adds the second weight of both typefaces
 * (text set in it shows in the first weight, thickened, until then) and keeps the site for offline use.
 * The accented letters load on their own when a page uses them; here they are fetched ahead, in both weights, only when
 * the city's own names have some or the page is not in English, so a reader of one language never loads
 * the letters of another.
 */
export function afterFirstPicture(names: readonly string[]): void {
  document.documentElement.dataset.lit = "";
  const accents =
    document.documentElement.lang !== "en" ||
    names.some((n) => /[^\u0000-\u007f]/.test(n));
  const ahead = (weights: [number, number]) =>
    accents
      ? Promise.all(
          [
            `${weights[0]} 12px "Newsreader"`,
            `${weights[1]} 12px "Schibsted Grotesk"`,
          ].map((font) => document.fonts.load(font, "é")),
        ).catch(() => undefined)
      : undefined;
  void ahead([400, 500]);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/fonts/strong.css";
  link.onload = () => void ahead([700, 700]);
  document.head.append(link);
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}
