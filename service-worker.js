// Service worker for offline caching and PWA updates.
const CACHE_NAME = 'simple-diary-pwa-v56-77';
// 只預快取主程式殼；admin.html 等頁面不進離線快取，避免舊版後臺被快取住。
const APP_SHELL = ['./', './index.html', './manifest.json', './icons/icon.svg', './icons/icon-192.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL.map(path => new Request(path, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('push', event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = { title: '簡潔記事', body: event.data ? event.data.text() : '你有一項行程提醒。' };
  }
  const title = payload.title || '簡潔記事｜行程提醒';
  const options = {
    body: payload.body || '你有一項行程即將開始。',
    icon: './icons/icon.svg',
    badge: './icons/icon.svg',
    data: { url: payload.url || './' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  // 以 registration.scope 為基準解析：部署在 GitHub Pages 子路徑時，
  // 用 origin 解析 './' 會跑到網域根目錄。且只允許本站 scope 內的網址。
  const scope = self.registration.scope;
  let target = scope;
  try {
    const resolved = new URL(event.notification.data?.url || './', scope);
    if (resolved.href.startsWith(scope)) target = resolved.href;
  } catch (error) { /* 保持 scope 首頁 */ }
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
    for (const client of clientList) {
      if (client.url.startsWith(scope) && 'focus' in client) {
        return Promise.resolve(client.navigate(target)).catch(() => {}).then(() => client.focus());
      }
    }
    return clients.openWindow(target);
  }));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;
  const relativePath = './' + url.pathname.slice(scopePath.length);
  const isAppShell = APP_SHELL.includes(relativePath) || relativePath === './';

  if (event.request.mode === 'navigate') {
    // 導覽：網路優先拿最新版；離線時只有主程式回退 index.html，
    // 其他頁面（如 admin.html）回退自己的快取，沒有就讓瀏覽器顯示離線錯誤，
    // 不要把 admin 離線開啟變成記事首頁。
    event.respondWith(
      fetch(new Request(event.request, { cache: 'no-store' })).then(response => {
        if (response && response.ok && isAppShell) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => caches.match(event.request).then(cached => {
        if (cached) return cached;
        if (isAppShell) return caches.match('./index.html');
        return Response.error();
      }))
    );
    return;
  }

  if (!isAppShell) return; // 非殼資源（API、後臺等）不攔截、不快取。

  // 殼內靜態資源（manifest、圖示）：快取優先、背景更新，開啟更快且離線可用。
  event.respondWith(
    caches.match(event.request).then(cached => {
      const network = fetch(event.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
