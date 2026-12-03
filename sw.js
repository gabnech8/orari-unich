// Migration only: retire the worker installed by previous versions.
// No fetch interception and no offline cache are installed by this version.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const scope = self.registration.scope;
  try {
    for (const name of await caches.keys()) {
      if (!name.startsWith('orari-unich-')) continue;
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (request.url.startsWith(scope)) await cache.delete(request);
      }
      if ((await cache.keys()).length === 0) await caches.delete(name);
    }
  } finally {
    try { await self.clients.claim(); }
    finally { await self.registration.unregister(); }
  }
})()));
