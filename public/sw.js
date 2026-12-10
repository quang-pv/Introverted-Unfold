// Service worker: cho app mở được khi không có mạng.
// - Trang (HTML): lấy từ mạng trước để luôn có bản mới, mất mạng thì dùng bản đã lưu.
// - File trong /assets/ (tên có mã băm, không bao giờ đổi): lấy từ bộ nhớ trước.
// - File khác (icon, manifest): dùng bản đã lưu, đồng thời tải bản mới ở nền.
// Dữ liệu người dùng nằm trong IndexedDB, không liên quan đến bộ nhớ đệm này.
const CACHE = 'noi-chuyen-v13'
const SHELL = ['/', '/manifest.webmanifest', '/favicon.png', '/icons/heart.png', '/logo.jpg', '/icons/icon-192.png', '/icons/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('/', copy))
          return res
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
            return res
          }),
      ),
    )
    return
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const fresh = fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
          return res
        })
        .catch(() => hit)
      return hit || fresh
    }),
  )
})
