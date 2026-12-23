/*
 * Replaces /sw.js on the retired Vercel site (see vercel.json). Installed apps
 * would otherwise keep opening cached pages and never reach the redirect.
 *
 * It does not reload open tabs, so nobody loses unsaved input. The next launch
 * goes to the network and gets redirected.
 */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.registration.unregister();
    })(),
  );
});
