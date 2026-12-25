/* Marty VTC — service worker minimal, sans dépendance.
   Navigation : réseau d'abord, cache de secours, page /offline.
   Assets Next : cache d'abord (les noms sont versionnés par build). */

// À incrémenter à chaque mise en production qui change les assets précachés.
const VERSION = "marty-v4";
const OFFLINE_URL = "/offline";
// Même numéro que VERSION_ICONES dans lib/icones.ts.
const PRECACHE = [OFFLINE_URL, "/manifest.webmanifest", "/icons/icon.svg?v=4", "/icons/icon-192.png?v=4", "/icons/icon-512.png?v=4"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isPrivate(pathname) {
  return pathname.startsWith("/admin") || pathname.startsWith("/api") || pathname.startsWith("/compte") || pathname.startsWith("/connexion");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (!isPrivate(url.pathname) && response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          if (!isPrivate(url.pathname)) {
            const cached = await caches.match(request);
            if (cached) return cached;
          }
          return (
            (await caches.match(OFFLINE_URL)) ||
            new Response("Hors ligne", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/fonts/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
  }
});
