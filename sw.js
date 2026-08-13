const CACHE_NAME = 'arbeitszeit-v1';
const DATEIEN = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Beim Installieren: alle wichtigen Dateien in den Cache (Zwischenspeicher) legen
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(DATEIEN))
  );
});

// Bei jeder Anfrage: erst schauen, ob's im Cache liegt (=offline verfügbar), sonst aus dem Netz laden
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((antwort) => {
      return antwort || fetch(event.request);
    })
  );
});