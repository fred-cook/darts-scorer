// Bump the version when publishing changes to any cached file.
const prefix = `darts-scorer:${self.registration.scope}:`;
const cacheName = prefix + "v4";
const files = [
  "index.html", "scorer.html", "game.html", "styles.css", "setup.js", "scorer.js",
  "checkout-table.js", "offline.js", "manifest.webmanifest",
  "icon-192.png", "icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map((file) => new Request(file, { cache: "reload" })));
    // Switch only after the full release is available, even with an old tab open.
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (url.href === self.registration.scope) url.pathname += "index.html";
  if (!url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(url)) || fetch(event.request);
  })());
});
