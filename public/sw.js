const CACHE_NAME = 'zipbook-v0.067.2';
// /installation and /book documents always use the network.
// Install only static assets: no extra tenant lookup for /book while the
// visitor's first booking data requests are competing for connections.
const CORE_ASSETS = [
  '/offline.html', '/favicon.ico', '/icons/icon-192.png',
  '/icons/icon-512.png', '/apple-touch-icon.png', '/og-image.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await Promise.allSettled(CORE_ASSETS.map(path => cache.add(path)));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('zipbook-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    // Supported browsers can begin the document network request while the
    // installed app's service worker starts up. Unsupported ones use fetch.
    try { await self.registration.navigationPreload?.enable(); } catch { /* Optional. */ }
    await self.clients.claim();
  })());
});

function isNavigationRequest(request) {
  return request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html');
}

async function immutableAsset(request, event) {
  const cache = await caches.open(CACHE_NAME).catch(() => null);
  const cached = await cache?.match(request).catch(() => undefined);
  if (cached) return cached;
  const response = await fetch(request);
  const policy = response.headers.get('cache-control') || '';
  // Production Next.js fingerprinted assets only; no development bundles,
  // HTML, booking data, auth, tenant-specific branding or frame policies.
  if (cache && response.ok && !response.redirected && /(?:^|,\s*)immutable(?:,|$)/i.test(policy) && !/private|no-store/i.test(policy)) {
    event.waitUntil(cache.put(request, response.clone()).catch(() => undefined));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  if (isNavigationRequest(event.request)) {
    // All documents are live network responses: never replay stale tenant,
    // account, authorization or frame policy HTML. Offline is non-interactive.
    event.respondWith((async () => {
      try {
        const preloaded = await Promise.resolve(event.preloadResponse).catch(() => undefined);
        return preloaded || await fetch(event.request, { cache: 'no-store' });
      } catch {
        const cache = await caches.open(CACHE_NAME).catch(() => null);
        return await cache?.match('/offline.html').catch(() => undefined) || new Response('You are offline. Please reconnect to use ZipBook.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(immutableAsset(event.request, event));
    return;
  }
  // Unversioned icons and other explicitly static resources remain
  // network-first so owner changes and release artwork are not stale.
  const staticAsset = url.pathname.startsWith('/icons/') || [
    '/favicon.ico', '/apple-touch-icon.png', '/og-image.png'
  ].includes(url.pathname);
  if (!staticAsset) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME).catch(() => null);
    try {
      const response = await fetch(event.request);
      if (cache && response.ok && !response.redirected) {
        event.waitUntil(cache.put(event.request, response.clone()).catch(() => undefined));
      }
      return response;
    } catch {
      return await cache?.match(event.request).catch(() => undefined) || Response.error();
    }
  })());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'ZipBook update',
    body: 'You have a new booking update.',
    url: '/book',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-72.png'
  };

  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || '/icons/icon-192.png',
    badge: payload.badge || '/icons/icon-72.png',
    tag: payload.tag || 'zipbook-booking-update',
    renotify: true,
    data: {
      url: payload.url || '/book',
      bookingId: payload.bookingId || ''
    }
  };

  event.waitUntil(self.registration.showNotification(payload.title || 'ZipBook update', options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || '/book', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client && client.url.startsWith(self.location.origin)) {
          client.navigate(targetUrl).catch(() => undefined);
          return client.focus();
        }
      }

      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      return undefined;
    })
  );
});
