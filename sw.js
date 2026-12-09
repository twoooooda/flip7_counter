"use strict";

const CACHE_PREFIX = "flip7-static-";
const CACHE = CACHE_PREFIX + "v10";
const ENTRY = new URL("./index.html", self.registration.scope);
const SHELL = new URL("./index.html?v=10", self.registration.scope).href;
const ASSETS = [
  SHELL, "./style.css?v=10", "./app.js?v=10", "./manifest.webmanifest?v=10",
  "./assets/barlow-condensed-800.woff2", "./assets/apple-touch-icon.png",
  "./assets/icon-192.png", "./assets/icon-512.png", "./assets/icon-maskable.png",
].map((path) => new URL(path, self.registration.scope).href);

self.addEventListener("install", (event) => {
  // A new release activates once all tabs using the previous one are closed.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const oldCaches = (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE);
    await Promise.all(oldCaches.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function loadPage(request) {
  const response = await fetch(request, { cache: "no-cache" }).catch(() => null);
  if (response?.ok) return response;
  return (await caches.match(SHELL, { cacheName: CACHE })) ?? response ?? Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const hrefWithoutQuery = url.origin + url.pathname;
  if (request.mode === "navigate" && (hrefWithoutQuery === self.registration.scope || hrefWithoutQuery === ENTRY.href)) {
    event.respondWith(loadPage(request));
  } else if (ASSETS.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then((cache) => cache.match(request)).then((cached) => cached ?? fetch(request)));
  }
});
