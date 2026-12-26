/**
 * What the page does once the first city is on screen, so that none of it competes with the picture
 * and using the map afterwards asks for nothing: it adds the second weight of both typefaces
 * (text set in it shows in the first weight, thickened, until then) and keeps the site for offline use.
 * The accented letters load on their own when a page uses them; here they are fetched ahead only when
 * the city's own names have some or the page is not in English, so a reader of one language never loads
 * the letters of another.
 */
export function afterFirstPicture(names: readonly string[]): void {
  if (
    document.documentElement.lang !== "en" ||
    names.some((n) => /[^\u0000-\u007f]/.test(n))
  )
    void Promise.all(
      ['400 12px "Newsreader"', '500 12px "Schibsted Grotesk"'].map((font) =>
        document.fonts.load(font, "é"),
      ),
    ).catch(() => undefined);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/fonts/strong.css";
  document.head.append(link);
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}
