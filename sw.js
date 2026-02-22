// PokéTrade Buddy – Service Worker v9
const CACHE_NAME = "poketrade-v9";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/api.js",
  "./js/card-search.js",
  "./js/card-compare.js",
  "./js/trade-eval.js",
  "./js/recommend.js",
  "./js/settings.js",
  "./js/app.js",
  "./manifest.json",
  "./images/icon-192.png",
  "./images/icon-512.png",
];

// Install – cache static shell
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

// Activate – clean old caches
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Fetch – network first for API, cache first for static
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);

  // API calls – always go to network (don't cache stale prices)
  if (url.hostname === "api.pokemontcg.io") {
    e.respondWith(fetch(e.request));
    return;
  }

  // Static assets – cache first, fallback to network
  e.respondWith(
    caches.match(e.request).then((cached) => {
      return (
        cached ||
        fetch(e.request).then((resp) => {
          // Cache new static assets on the fly
          if (resp.ok && e.request.method === "GET") {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
          }
          return resp;
        })
      );
    }),
  );
});
