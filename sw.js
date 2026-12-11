/* ==========================================================================
   IV PRODUCTION v3 — Smart Service Worker (Replaces old SW-unregister hack)
   - HTML / version.txt : Network-First (always gets latest release)
   - Static JS / CSS    : Stale-While-Revalidate (instant boot + background update)
   - Media / Fonts      : Cache-First (0 repeated egress)
   ========================================================================== */
const CACHE_STATIC = 'iv-static-v3';
const CACHE_MEDIA = 'iv-media-v3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_STATIC && k !== CACHE_MEDIA)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never intercept Firestore / Google APIs dynamic RPCs
  if (url.hostname.includes('firestore.googleapis.com') || url.hostname.includes('identitytoolkit')) {
    return;
  }

  // 1. version.txt & HTML shells -> Network First
  if (url.pathname.endsWith('version.txt') || url.pathname.endsWith('.html') || url.pathname === '/') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_STATIC).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // 2. Media & Fonts -> Cache First
  if (
    url.hostname.includes('fonts.gstatic.com') ||
    url.pathname.match(/\.(mp3|m4a|opus|webp|png|jpg|jpeg|woff2)$/i)
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_MEDIA).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // 3. CSS / JS -> Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_STATIC).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
