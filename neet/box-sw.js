// Lets her box open without internet. It looks after box.html only: the rest of the site is not touched.
// The newest files are always tried first; the saved copy is used when there is no connection.
const NAME = 'neet-box-3ed279', FILES = ['box.html', '../box.css', 'box.js', 'box.json', 'box-icon.png', '../style.css', '../extra.css', '../supabase.js', 'config.js', 'db.js', 'study.js', 'act.js', 'plan.js', 'money.js', '../our.js', '../our.css', 'way.js', '../waydata.js', '../way.css'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('neet-box-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !(u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), had = await c.match(e.request, { ignoreSearch: u.origin === location.origin });
    const net = fetch(e.request, u.origin === location.origin ? { cache: 'no-cache' } : {}).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r });
    if (!had) return net; net.catch(() => {});
    return Promise.race([net.catch(() => had), new Promise(ok => setTimeout(ok, 4000, had))]);
  })());
});
