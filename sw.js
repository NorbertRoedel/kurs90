const CACHE = "kurs90-pwa-v30";
const SHELL = [
  "./KURS-90-NEU.html",
  "./foods-extra.json",
  "./foods-bls.json",
  "./manifest.webmanifest",
  "./msal-browser.min.js",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./apple-touch-icon.png"
];

function isSyncRequest(url) {
  try {
    const path = new URL(url, self.location.href).pathname;
    return /kurs90-sync\.json$/i.test(path)
      || /kurs90-backup/i.test(path)
      || /kurs90-konflikt/i.test(path)
      || /kurs90-auto-backup/i.test(path)
      || /kurs90-server-version/i.test(path)
      || /Kurs-90-daten\.json$/i.test(path);
  } catch (e) {
    return false;
  }
}

function isHtmlRequest(url) {
  try {
    return /\.html$/i.test(new URL(url, self.location.href).pathname);
  } catch (e) {
    return false;
  }
}

function shouldHandle(request) {
  if (request.method !== "GET") return false;
  if (request.headers && request.headers.get("Authorization")) return false;
  let url;
  try { url = new URL(request.url); } catch (e) { return false; }
  if (url.origin !== self.location.origin) return false;
  if (isSyncRequest(request.url)) return false;
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (const item of SHELL) {
        try { await cache.add(item); } catch (e) {}
      }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (!shouldHandle(req)) return;
  if (isHtmlRequest(req.url)) {
    event.respondWith(
      fetch(req, { cache: "no-store" }).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req).then((cached) => cached || caches.match("./KURS-90-NEU.html")))
    );
    return;
  }
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then((cached) => {
      if (cached) return cached;
      if (req.mode === "navigate") return caches.match("./KURS-90-NEU.html");
      return cached;
    }))
  );
});
