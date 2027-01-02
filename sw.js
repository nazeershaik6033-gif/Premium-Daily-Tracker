// Service worker: offline support + reminder notifications.
//
// Caching rules
// - The page (navigations, index.html) and the app code (js/, css/): network first, so an online open
//   always gets the latest build and never mixes a new page with old code. The cached copy is used only
//   when the network fails or takes longer than 6 s. The app-code list is read from index.html at
//   install time, so adding a <script src="js/..."> there is all a new file needs.
// - lib/ (payslip and PDF readers): cache first, in their own cache.
// - Versioned libraries from CDNs (React, SheetJS) and Google Fonts: cache first.
// - Other same-origin files (icons, manifest): served from cache, refreshed in the background.
// - Everything else (AI APIs, Google Drive, …) is not touched.

const CACHE = 'etp-shell-v2';
// Readers in lib/ (payslips, PDFs): big and unchanging, so kept apart and never fetched twice.
const LIB_CACHE = 'etp-lib-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/prop-types/15.8.1/prop-types.min.js',
  'https://cdn.sheetjs.com/xlsx-0.20.2/package/dist/xlsx.full.min.js',
];
const CACHE_FIRST_HOSTS = ['cdnjs.cloudflare.com', 'unpkg.com', 'cdn.sheetjs.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // One failed file must not stop the others (or the install).
    const code = await appCodeFiles();
    await Promise.all([...SHELL, ...code].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    // A CDN that doesn't answer must not hold up the install: after 6 s carry on. What is missing is cached on first use.
    const libs = Promise.all(LIBS.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    await Promise.race([libs, new Promise(r => setTimeout(r, 6000))]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => /^etp-(shell|lib)-/.test(k) && k !== CACHE && k !== LIB_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Every js/… and css/… file index.html loads.
async function appCodeFiles() {
  try {
    const html = await (await fetch('index.html', { cache: 'reload' })).text();
    return [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  } catch (e) { return []; }
}

const okToCache = r => r && (r.ok || r.type === 'opaque');

async function networkFirstPage(req) { return networkFirst(req, 'index.html'); }

// key: the cache entry to keep it under (the page is always stored as index.html).
async function networkFirst(req, key) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(res => {
    if (res.ok) c.put(key || req, res.clone());
    return res;
  });
  try {
    return await Promise.race([
      net,
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000)),
    ]);
  } catch (err) {
    const hit = key ? ((await c.match(key)) || (await c.match('./'))) : await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    return net; // nothing cached yet: keep waiting for the network
  }
}

async function cacheFirst(req, name) {
  const c = await caches.open(name || CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (okToCache(res)) c.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, e) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, { ignoreSearch: true });
  const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const scopePath = new URL(self.registration.scope).pathname;
  if (req.mode === 'navigate' || (sameOrigin && (url.pathname === scopePath || url.pathname.endsWith('/index.html')))) {
    e.respondWith(networkFirstPage(req));
  } else if (sameOrigin && /\/(js|css)\/[^/]+(\/[^/]+)?\.(js|css)$/.test(url.pathname)) {
    e.respondWith(networkFirst(req));
  } else if (sameOrigin && /\/lib\/(ocr|pdf)\/[^/]+$/.test(url.pathname)) {
    e.respondWith(cacheFirst(req, LIB_CACHE));
  } else if (CACHE_FIRST_HOSTS.includes(url.hostname)) {
    e.respondWith(cacheFirst(req));
  } else if (sameOrigin && !url.pathname.endsWith('/sw.js')) {
    e.respondWith(staleWhileRevalidate(req, e));
  }
});

// ---- Reminders ----

self.addEventListener('periodicsync', e => {
  if (e.tag === 'expense-reminder') e.waitUntil(triggerReminder());
});

async function triggerReminder() {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (clients.length > 0) { clients[0].postMessage({ type: 'REMINDER_TICK' }); return; }
  return self.registration.showNotification('💰 Expense Reminder', {
    body: "Time to log today's expenses! Tap to open.",
    tag: 'daily-reminder',
    requireInteraction: false,
    actions: [{ action: 'open', title: 'Open App' }, { action: 'dismiss', title: 'Dismiss' }],
  });
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cls => {
      for (const c of cls) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow('./');
    })
  );
});

self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data?.type === 'CLAIM') e.waitUntil(self.clients.claim());
  if (e.data?.type === 'SHOW_REMINDER') {
    self.registration.showNotification(e.data.title || '💰 Expense Reminder', {
      body: e.data.body || "Time to log today's expenses!",
      tag: e.data.tag || 'daily-reminder',
      requireInteraction: false,
      actions: [{ action: 'open', title: 'Open App' }],
    });
  }
});
