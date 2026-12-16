// Offline shell. Never cache anything dynamic: server functions and API routes always go to the network.
const SHELL = 'pulad-shell-v3'
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon.png']).catch(() => {}))) })
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const sameOrigin = url.origin === location.origin
  if (sameOrigin && (url.pathname.startsWith('/_serverFn') || url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin'))) return
  const isVideo = /\.(mp4|webm)(\?|$)/.test(req.url)
  if (!sameOrigin && !isVideo) return
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/')))
    return
  }
  const cacheable = isVideo || (sameOrigin && /\/(assets|_web|node_modules)\//.test(url.pathname)) || (sameOrigin && /\.(svg|png|webmanifest|css|js)(\?|$)/.test(url.pathname))
  if (!cacheable) return
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)) } return res })))
})
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('/')))) })
