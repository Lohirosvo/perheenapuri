/* Perheenapuri – service worker
   Tallentaa vain sovelluksen omat tiedostot, jotta sovellus aukeaa ilman verkkoa.
   Ei tallenna käyttäjän tietoja eikä muiden sivustojen sisältöä (esim. OpenStreetMap).

   HUOM: lohirosvo.github.io on yksi alkuperä (origin). Kaikkien sen alla olevien sovellusten
   (hoitajanapuri, perheenapuri, …) välimuistit ovat samassa CacheStoragessa. Siksi tämä
   tiedosto poistaa VAIN omalla etuliitteellään alkavat vanhat välimuistit. */
'use strict';
const PREFIX = 'perheenapuri-';
const CACHE = PREFIX + 'v1.0.0';            // Nosta versiota aina, kun mikä tahansa tiedosto muuttuu.
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Vain oman sovelluksen polku. Muut sivustot ja muut lohirosvo.github.io-sovellukset ohitetaan.
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;

  // Sivulataus: verkko ensin (päivitykset tulevat heti), välimuisti jos verkkoa ei ole.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
          return res;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Muut omat tiedostot: välimuisti ensin.
  event.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
