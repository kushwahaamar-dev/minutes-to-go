// Keeps the site working without a network. scripts/service-worker.ts fills in the three
// names below when it writes dist/sw.js.
const BUILD = "__BUILD__";
const SHELL_FILES = __SHELL__;
const STREET_FILES = __STREETS__;

const SHELL = `shell-${BUILD}`;
const KEPT = "kept";
/** A list or a page is fetched from the network; when that takes this long the saved copy answers. */
const WAIT_MS = 6000;

/** The address without its query: `/paris?from=a` and `/paris` are one page. */
const key = (url) => new Request(url.origin + url.pathname);

/** Saving is a courtesy: a full or refused store must never break an answer. */
async function save(name, request, response, page) {
  try {
    if (!response.ok) return;
    if (!page && /html/i.test(response.headers.get("content-type") ?? "")) return;
    await (await caches.open(name)).put(request, response);
  } catch {
    // quota, private mode, a body that stopped half way: nothing was saved, nothing is lost
  }
}

async function saved(name, request) {
  try {
    return await (await caches.open(name)).match(request);
  } catch {
    return undefined;
  }
}

/** The network first, the saved copy when there is no network or it is too slow. */
async function fresh(event, name, request, page, fallback) {
  // A list is asked of the server every time; the browser's own copy may be minutes old.
  const later = fetch(event.request, page ? undefined : { cache: "no-cache" }).then(
    (response) => {
      event.waitUntil(save(name, request, response.clone(), page));
      return response;
    },
  );
  later.catch(() => {});
  const slow = new Promise((resolve) => setTimeout(resolve, WAIT_MS, null));
  try {
    const first = await Promise.race([later, slow]);
    if (first) return first;
  } catch {
    // fall through to the saved copy
  }
  const copy = (await saved(name, request)) ?? (fallback && (await fallback()));
  if (!copy) return later;
  return markSaved(copy);
}

/** Tells the page the answer is a copy, and when it was taken. */
function markSaved(response) {
  const headers = new Headers(response.headers);
  headers.set("x-saved-on", response.headers.get("date") ?? new Date(0).toUTCString());
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** Files whose name carries their content: the saved copy is always right. */
async function forever(event, name, request) {
  const copy = await saved(name, request);
  if (copy) return copy;
  const response = await fetch(event.request);
  event.waitUntil(save(name, request, response.clone(), false));
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(SHELL_FILES)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("shell-") && name !== SHELL) await caches.delete(name);
      const kept = await caches.open(KEPT);
      for (const request of await kept.keys()) {
        const path = new URL(request.url).pathname;
        if (path.startsWith("/streets/") && !STREET_FILES.includes(path))
          await kept.delete(request);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (path === "/sw.js") return;
  if (path.startsWith("/assets/") || path.startsWith("/fonts/"))
    return event.respondWith(forever(event, SHELL, request));
  if (path.startsWith("/streets/"))
    return event.respondWith(forever(event, KEPT, request));
  if (path.startsWith("/lists/") || path === "/numbers.json")
    return event.respondWith(fresh(event, KEPT, key(url), false));
  if (request.mode === "navigate")
    return event.respondWith(
      fresh(event, SHELL, key(url), true, () => saved(SHELL, key(new URL("/", url)))),
    );
});
