const CACHE = 'glow-v3'
self.addEventListener('install', (e) => { self.skipWaiting() })
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  e.respondWith(
    fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res })
      .catch(() => caches.match(req).then((r) => r || caches.match('./')))
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  if (e.action === 'snooze') {
    const label = (e.notification.data && e.notification.data.label) || ''
    e.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
        if (cs.length) { cs[0].postMessage({ type: 'snooze', label }); return }
        return self.clients.openWindow('./?snooze=' + encodeURIComponent(label))
      })
    )
    return
  }
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      if (cs.length) return cs[0].focus()
      return self.clients.openWindow('./')
    })
  )
})
