/* 화면 파일을 휴대폰 안(IndexedDB)에 저장해 인터넷 없이 엽니다.
   열 때마다 뒤에서 새 파일을 받아 보고, 달라졌으면 저장한 뒤 화면에 알립니다.
   같은 주소를 쓰는 다른 앱이 캐시를 비워도 지워지지 않도록 Cache 저장소는 쓰지 않습니다. */
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('wine-shell', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('f');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const run = async (mode, fn) => {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction('f', mode), q = fn(t.objectStore('f'));
    t.oncomplete = () => { db.close(); ok(q.result); };
    t.onerror = t.onabort = () => { db.close(); no(t.error); };
  });
};
const saved = () => run('readonly', s => s.get('html'));
const page = html => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

async function refresh() {
  try {
    const r = await fetch('./', { cache: 'no-cache' });
    const html = await r.text();
    // 와이파이 로그인 화면 같은 엉뚱한 응답은 저장하지 않습니다
    if (!r.ok || r.redirected || !html.includes('window.WEBAPP=1') || !html.trimEnd().endsWith('</html>')) return 'fail';
    const old = await saved();
    if (old === html) return 'same';
    await run('readwrite', s => s.put(html, 'html'));
    return old ? 'new' : 'same';
  } catch (e) { return 'fail'; }
}
async function tell(m) { for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage(m); }

self.addEventListener('install', e => e.waitUntil(refresh().then(r => { if (r === 'fail') throw Error('첫 저장 실패'); return self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(refresh().then(tell)); });
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(saved().catch(() => null).then(html => html ? page(html) : fetch(e.request)));
});
