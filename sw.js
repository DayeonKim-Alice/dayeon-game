// 오프라인에서도 게임이 돌아가도록 모든 파일을 저장해 두는 서비스 워커
const CACHE = 'culprit-game-v3';   // 파일을 고치면 숫자를 올려야 설치된 앱도 새 내용으로 바뀜
const FILES = [
  './', 'index.html', 'style.css', 'app.js', 'data.js', 'manifest.webmanifest',
  'assets/start.png', 'assets/parchment.jpg',
  'assets/map1.jpg', 'assets/map2.jpg', 'assets/map3.jpg', 'assets/map4.jpg',
  'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/music.ogg', 'assets/music.wav',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
