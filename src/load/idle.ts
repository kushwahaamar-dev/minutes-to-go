/**
 * What the page does once the first city is on screen, so that none of it competes with the picture
 * and using the map afterwards asks for nothing: it keeps the site for offline use, and fetches the
 * accented letters of both typefaces, which the page otherwise loads only when a name needs them.
 */
export function afterFirstPicture(): void {
  void Promise.all(
    ['400 12px "Newsreader"', '500 12px "Schibsted Grotesk"'].map((font) =>
      document.fonts.load(font, "é"),
    ),
  ).catch(() => undefined);
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}
