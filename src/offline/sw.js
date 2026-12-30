/**
 * Keeps the program itself on the device, so the journal opens without a connection. It holds no
 * entries and never touches requests to the database. The build fills in the two names in capitals.
 */
const CACHE = 'journal-__VERSION__'
const FILES = __FILES__
const PATIENCE = 4000
/** Servers may say that a file varies with who asks. These do not, and must be found for any request. */
const ANY = { ignoreVary: true }

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)))
})

// A new version takes over once no page of the old one is open, so no page loses the files it needs.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith('journal-') && n !== CACHE).map((n) => caches.delete(n)))))
})

/** The newest page if it comes in time, otherwise the one kept here. */
async function page(request) {
  const kept = await (await caches.open(CACHE)).match('/', ANY)
  const fresh = fetch(request)
  if (!kept) return fresh
  const slow = new Promise((resolve) => { setTimeout(() => resolve(kept), PATIENCE) })
  return Promise.race([fresh, slow]).catch(() => kept)
}

/** These names change with their contents, so a kept file is always the right one. */
async function asset(request) {
  const cache = await caches.open(CACHE)
  const kept = await cache.match(request, ANY)
  if (kept) return kept
  const fresh = await fetch(request)
  if (fresh.ok) await cache.put(request, fresh.clone())
  return fresh
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') event.respondWith(page(request))
  else if (url.pathname.startsWith('/assets/')) event.respondWith(asset(request))
  else if (FILES.includes(url.pathname)) event.respondWith(fetch(request).catch(async () => (await caches.match(request, ANY)) ?? Response.error()))
})
