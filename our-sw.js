// Our Day on her phone: shows notifications, and lets the page open without internet.
const NAME = 'our-day-1', FILES = ['our.html', 'our.css', 'our-her.css', 'our.js', 'our-her.js', 'act.js', 'supabase.js', 'config.js', 'our-icon.png', 'our.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('our-day-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !FILES.includes(u.pathname.split('/').pop())) return;
  e.respondWith((async () => { const c = await caches.open(NAME), had = await c.match(e.request, { ignoreSearch: true }), net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r }); if (!had) return net; net.catch(() => {}); return Promise.race([net.catch(() => had), new Promise(ok => setTimeout(ok, 4000, had))]) })());
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {} const name = d.name || 'Our Day', say = String(d.say || 'Something new').replace(/^: /, '');
  e.waitUntil(self.registration.showNotification(d.kind === 'msg' ? name : `${name} ${String(d.say || '')}`.replace(' : ', ': '), { body: d.kind === 'msg' ? say : 'Our Day', icon: 'our-icon.png', tag: d.kind === 'msg' ? 'm' + d.id : 'act', renotify: true, data: { tab: d.kind === 'msg' ? 'talk' : 'his' } }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); const tab = e.notification.data?.tab || 'his'; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const w = l.find(c => c.url.includes('our.html')); if (w) { w.postMessage({ tab }); return w.focus() } return self.clients.openWindow('our.html#' + tab) })) });
