const CACHE = 'nightly-v15';
const FILES = ['./', './index.html', './manifest.json', './icon.svg', './roadmap-data.js', './roadmap.js', './roadmap.css', './nightly.css', './navigation.js', './home.gif', './internships.js', './internship-companies.js', './creator.js', './creator-board.js', './outreach-sheet.js', './dot-daily.js'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;700&display=swap';
const scope = new URL(self.registration.scope);

async function cacheFonts(cache) {
  const response = await fetch(FONT_CSS, { mode: 'cors', signal: AbortSignal.timeout(3000) });
  if (!response.ok) return;
  const css = await response.clone().text();
  await cache.put(FONT_CSS, response);
  const urls = new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(match => match[1]));
  await Promise.allSettled([...urls].map(async url => {
    const font = await fetch(url, { mode: 'cors', signal: AbortSignal.timeout(3000) });
    if (font.ok) await cache.put(url, font);
  }));
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(url => new Request(new URL(url, scope), { cache: 'reload' })));
    await cacheFonts(cache).catch(() => {});
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('nightly-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const isFont = url.href === FONT_CSS || url.origin === 'https://fonts.gstatic.com';
  const shell = url.origin === scope.origin && FILES.find(file => new URL(file, scope).pathname === url.pathname);
  if (request.method !== 'GET' || (!shell && !isFont)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = shell ? new URL(shell, scope) : request;
    const cached = await cache.match(key);
    if (isFont && cached) return cached;
    const controller = new AbortController();
    const timeout = cached ? setTimeout(() => controller.abort(), 3000) : null;
    try {
      const response = await fetch(request, { signal: controller.signal });
      if (!response.ok) return cached || response;
      try { await cache.put(key, response.clone()); } catch {}
      return response;
    } catch {
      return cached || Response.error();
    } finally {
      clearTimeout(timeout);
    }
  })());
});
