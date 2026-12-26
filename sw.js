// QuickCart service worker — minimal, cache-light.
// Purpose: satisfy PWA installability requirements (Chrome/Edge/Android require an
// active service worker before showing the install prompt) and give a basic offline
// fallback. Deliberately network-first for everything so sellers/buyers never see
// stale product data or prices.

const CACHE_NAME = "quickcart-shell-v12";
const SHELL_ASSETS = [
  "index.html",
  "css/brand.css?v=5.6",
  "img/mark-3d.svg",
  "img/icon-192.png",
  "img/logo-mark.png",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.url.includes("/download/") || req.url.endsWith("/app.json")) return;

  // Network-first: always try the live network so prices/stock/content stay fresh.
  // Fall back to the cached shell only when offline (navigation requests), or to any
  // cached copy of the exact asset for non-navigation requests.
  event.respondWith(
    fetch(req)
      .then((res) => {
        // Opportunistically refresh the cache for same-origin shell assets.
        if (req.url.startsWith(self.location.origin)) {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") return caches.match("index.html");
          return undefined;
        })
      )
  );
});
