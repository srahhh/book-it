/* Book It service worker: shows reminder notifications, opens the app when one is tapped, and keeps
   book covers. It doesn't cache pages; Book It needs the network to be useful. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let msg = {};
  try { msg = e.data ? e.data.json() : {}; } catch (_) { msg = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(msg.title || "Book It", {
    body: msg.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: msg.tag || "book-it",
    data: { url: msg.url || "/" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of open) {
      if (new URL(c.url).origin === self.location.origin && "focus" in c) {
        await c.focus();
        return c.navigate ? c.navigate(url) : undefined;
      }
    }
    return self.clients.openWindow(url);
  })());
});

// Book covers (Open Library, Apple Books, Goodreads...): cache-first, so once a cover has loaded it
// shows instantly on every page and every visit. Covers never change for a given address.
const COVERS = "covers-v1";
const MAX_COVERS = 400;
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.destination !== "image") return;
  if (new URL(req.url).origin === self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(COVERS);
    const hit = await cache.match(req);
    if (hit) return hit;
    // Ask with CORS so the stored copy is a normal response (opaque ones take up megabytes each).
    let res;
    try { res = await fetch(req.url, { mode: "cors", credentials: "omit" }); } catch (_) { return fetch(req); }
    if (res.ok) {
      cache.put(req, res.clone()).then(async () => {
        const keys = await cache.keys();
        for (const k of keys.slice(0, Math.max(0, keys.length - MAX_COVERS))) await cache.delete(k);
      });
    }
    return res;
  })());
});
