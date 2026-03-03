// ─────────────────────────────────────────────────────────────────────────────
// service-worker.js  –  GIC Broadband PWA Service Worker
// ─────────────────────────────────────────────────────────────────────────────

const CACHE_NAME = "gic-v1";

// App shell files to cache immediately
const SHELL_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./firebase.js",
  "./customer-login.html",
  "./customer-form.html",
  "./admin.html",
  "./admin.js",
  "./manifest.json"
];

// ── INSTALL ───────────────────────────────────────────────────────────────────
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_FILES).catch(() => {}))
  );
  self.skipWaiting();
});

// ── ACTIVATE ──────────────────────────────────────────────────────────────────
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── FETCH STRATEGY: Network-first, fall back to cache ────────────────────────
self.addEventListener("fetch", event => {
  // Don't intercept Firebase API requests
  const url = event.request.url;
  if (
    url.includes("firestore.googleapis.com") ||
    url.includes("identitytoolkit.googleapis.com") ||
    url.includes("gstatic.com") ||
    url.includes("googleapis.com") ||
    url.includes("nominatim.openstreetmap.org") ||
    url.includes("wa.me") ||
    event.request.method !== "GET"
  ) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Cache successful responses
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      })
      .catch(() => caches.match(event.request).then(cached => {
        if (cached) return cached;
        // Offline fallback
        if (event.request.destination === "document") {
          return new Response(`
            <!DOCTYPE html><html><head><meta charset="UTF-8"><title>GIC Broadband – Offline</title>
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <style>
              body{margin:0;font-family:'Outfit',sans-serif;background:#05060f;color:#e8ecf5;
                display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:2rem}
              .icon{font-size:3rem;margin-bottom:1rem}
              h2{font-size:1.5rem;margin-bottom:.5rem}
              p{color:#8b9abf;margin-bottom:2rem}
              a{display:inline-block;padding:.75rem 1.75rem;background:#00c8b4;color:#000;border-radius:50px;font-weight:700;text-decoration:none}
            </style></head><body>
            <div>
              <div class="icon">📡</div>
              <h2>You're Offline</h2>
              <p>Please check your internet connection and try again.</p>
              <a onclick="location.reload()">Try Again</a>
            </div>
            </body></html>`,
            { headers: { "Content-Type": "text/html" } }
          );
        }
      }))
  );
});

// ── PUSH NOTIFICATIONS ────────────────────────────────────────────────────────
self.addEventListener("push", event => {
  const data = event.data?.json() || { title: "GIC Broadband", body: "New notification" };
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body:    data.body,
      icon:    "https://ui-avatars.com/api/?name=GIC&size=192&background=00c8b4&color=05060f",
      badge:   "https://ui-avatars.com/api/?name=GIC&size=72&background=00c8b4&color=05060f",
      tag:     "gic-notification",
      vibrate: [200, 100, 200]
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/"));
});
