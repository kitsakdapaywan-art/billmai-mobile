// BillMai-Mobile service worker: เก็บไฟล์แอปไว้ในเครื่อง ใช้งานได้แม้ไม่มีเน็ต
// ข้อมูลบิลอยู่ใน IndexedDB ของเครื่อง ไม่ผ่าน service worker
const CACHE = 'billmai-0.9.9';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './vendor/jsqr.js', './vendor/qrcode.js', './vendor/thai-address.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('billmai-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // ลองโหลดตัวใหม่จากเซิร์ฟเวอร์ก่อน ถ้าไม่มีเน็ตใช้ตัวที่เก็บไว้
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
});
