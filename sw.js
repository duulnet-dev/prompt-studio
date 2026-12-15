/* 오프라인에서도 열리도록 앱 파일을 저장해 둬요. 앱 파일을 고치면 VERSION을 올리세요. */
const VERSION = 'pw-claude-v1.1.0';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/data.js', 'js/builder-extra.js', 'js/storage.js', 'js/builder.js', 'js/app.js', 'img/CN-01.jpg','img/CN-02.jpg','img/IG-01.jpg','img/IG-02.jpg','img/IG-03.jpg','img/IG-04.jpg','img/IG-05.jpg','img/IG-06.jpg','img/LS-01.jpg','img/LS-02.jpg','img/LT-01.jpg','img/LT-02.jpg','img/PD-01.jpg','img/PD-02.jpg','img/PD-03.jpg','img/PF-01.jpg','img/PF-02.jpg','img/PF-03.jpg','img/SH-01.jpg','img/SH-02.jpg','img/SH-03.jpg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'pw-fonts').map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    e.respondWith(caches.open('pw-fonts').then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const res = await fetch(e.request); if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; }));
    return;
  }
  if (url.origin !== location.origin) return;
  // 앱 파일: 네트워크 먼저, 안 되면 저장본
  e.respondWith(fetch(e.request).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
