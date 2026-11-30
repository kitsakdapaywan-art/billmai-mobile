// แจ้งเบาะแส: เก็บไฟล์แอปไว้ในเครื่อง ใช้งานได้แม้ไม่มีเน็ต
// ข้อมูลเคสและรูป/วิดีโออยู่ใน IndexedDB ของเครื่อง ไม่ผ่าน service worker
const CACHE = 'report1584-1.1.0';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('report1584-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// รับไฟล์ที่แชร์มาจากแอปอื่น (Android: แชร์ > แจ้งเบาะแส) เก็บไว้ให้หน้า "บันทึกใหม่" หยิบไปใช้
function openDB() { return new Promise((ok, no) => { const r = indexedDB.open('report1584', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('cases', {keyPath: 'id'}); const m = d.createObjectStore('media', {keyPath: 'id'}); m.createIndex('caseId', 'caseId'); d.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function receiveShare(request) {
  try {
    const form = await request.formData();
    const files = form.getAll('media').filter(f => f && f.size);
    const db = await openDB();
    await new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(files, 'shared'); t.oncomplete = ok; t.onerror = () => no(t.error); });
  } catch (err) {}
  return Response.redirect(new URL('./#new/shared', self.registration.scope).href, 303);
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) { e.respondWith(receiveShare(e.request)); return; }
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
});
