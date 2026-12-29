const CACHE_NAME = 'year-end-party-quiz-v5'
const BASE = new URL('./', self.location).pathname

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        new Request(BASE, { cache: 'reload' }),
        new Request(`${BASE}index.html`, { cache: 'reload' }),
        new Request(`${BASE}favicon.svg`, { cache: 'reload' }),
      ]),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  )
  self.clients.claim()
})

function isDevModule(url) {
  return (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/.vite/')
  )
}

function isFreshDocument(request, url) {
  return (
    request.mode === 'navigate' ||
    url.pathname === BASE ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/sw.js')
  )
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isDevModule(url)) return

  const fresh = isFreshDocument(request, url)
  event.respondWith(
    fetch(fresh ? request.url : request, fresh ? { cache: 'no-store' } : undefined)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match(`${BASE}index.html`))),
  )
})
