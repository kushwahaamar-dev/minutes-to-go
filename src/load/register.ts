/**
 * Asks the browser to keep the site for offline use. Called once the first city is on screen,
 * so that saving never competes with the picture. A browser that refuses is not a problem.
 */
export function keepOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}
