const CACHE = 'hisabi-v113';
const SHELL = ['./', 'index.html', 'app.js?v=108', 'style.css?v=58', 'quote-bg.jpg', 'manifest.webmanifest', 'adhkar.js?v=2', 'quran.js?v=1', 'icon-192.png', 'icon-512.png', 'fonts/amiri-quran.woff2'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    // كمان نخزّن أي ملف index.html بيطلبه، عشان لو رقم النسخة اتغيّر مايبقاش فيه ناقص
    try {
      const r = await fetch('index.html', { cache: 'reload' });
      const t = await r.text();
      const urls = [...t.matchAll(/(?:src|href)="([^"?#]+)(?:\?[^"]*)?"/g)].map(m => m[1]).filter(u => !/^https?:|^data:|^#|^\//.test(u));
      await Promise.all(urls.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
      await c.put('index.html', new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(r => {
        const c = r.clone();
        caches.open(CACHE).then(x => x.put('index.html', c)).catch(() => {});
        return r;
      }).catch(() => caches.match('index.html').then(r => r || caches.match('./')))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => {
    if (hit) {
      fetch(e.request).then(r => { if (r && r.ok) caches.open(CACHE).then(x => x.put(e.request, r.clone())).catch(() => {}); }).catch(() => {});
      return hit;
    }
    return fetch(e.request).then(r => {
      if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)).catch(() => {}); }
      return r;
    });
  }));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'حسابي';
  const opts = {
    body: d.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: d.tag || 'hisabi-due',
    renotify: true,
    data: { url: d.url || './' }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if (c.url.indexOf(location.origin) === 0 && 'focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
