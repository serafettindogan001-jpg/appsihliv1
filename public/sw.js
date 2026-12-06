const CACHE_NAME = 'sihli-dernek-v11';
const PRECACHE_ASSETS = [
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/pwa-badge-96x96.png',
  '/apple-touch-icon.png',
  '/splash-logo-1024x1024.png',
  '/icon.svg',
];

const IDB_NAME = 'sihli-notifications-db';
const IDB_STORE = 'scheduled';
const MEMBER_WATCH_STORE = 'memberWatch';
const DAILY_STORE = 'dailyNotifications';
let swScheduleTimer = null;

function openScheduledDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 3);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(MEMBER_WATCH_STORE)) {
        db.createObjectStore(MEMBER_WATCH_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(DAILY_STORE)) {
        db.createObjectStore(DAILY_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readScheduledItems() {
  try {
    const db = await openScheduledDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveScheduledItems(items) {
  try {
    const db = await openScheduledDb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.clear();
      (items || []).forEach((item) => {
        if (item && item.id) store.put(item);
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    // Ignore IDB failures
  }
}

async function checkDueScheduledInWorker() {
  const items = await readScheduledItems();
  if (!items.length) return;
  const now = Date.now();
  let changed = false;
  const remaining = [];

  for (const item of items) {
    const targetMs = Date.parse(item.scheduledForIso || '');
    if (item.status === 'Bekliyor' && Number.isFinite(targetMs) && targetMs <= now) {
      changed = true;
      await self.registration.showNotification(item.title || 'Şıhlı Yardımlaşma ve Dayanışma Derneği', {
        body: item.detail || '',
        icon: '/pwa-192x192.png',
        badge: '/pwa-badge-96x96.png',
        tag: `sihli-sched-${item.id}`,
        renotify: true,
        vibrate: [200, 100, 200],
        data: { targetTab: item.targetTab || 'announcements', url: '/' },
      });
    } else if (item.status === 'Bekliyor') {
      remaining.push(item);
    }
  }

  if (changed) {
    await saveScheduledItems(remaining);
  }
}

async function readWatchedMember() {
  try {
    const db = await openScheduledDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(MEMBER_WATCH_STORE, 'readonly');
      const req = tx.objectStore(MEMBER_WATCH_STORE).get('active');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function saveWatchedMember(watchData) {
  try {
    const db = await openScheduledDb();
    await new Promise((resolve) => {
      const tx = db.transaction(MEMBER_WATCH_STORE, 'readwrite');
      const store = tx.objectStore(MEMBER_WATCH_STORE);
      if (watchData && watchData.memberId) {
        store.put({ key: 'active', ...watchData });
      } else {
        store.delete('active');
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    // Ignore IDB failures
  }
}

async function checkWatchedMemberApproval() {
  const watched = await readWatchedMember();
  if (!watched || !watched.memberId) return;

  try {
    let statusVal = null;
    try {
      const apiRes = await fetch(
        `/api/member/status/${encodeURIComponent(watched.memberId)}?_ts=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (apiRes.ok) {
        const apiJson = await apiRes.json();
        statusVal = apiJson && apiJson.status ? apiJson.status : null;
      }
    } catch {
      // Fallback if API temporarily unreachable
    }

    if (!statusVal && watched.projectId && watched.databaseId) {
      const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        watched.projectId
      )}/databases/${encodeURIComponent(watched.databaseId)}/documents/memberStatus/${encodeURIComponent(
        watched.memberId
      )}`;
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        statusVal = json && json.fields && json.fields.status && json.fields.status.stringValue;
      }
    }

    if (statusVal === 'Onaylandı' || statusVal === 'Aktif') {
      await saveWatchedMember(null);
      await self.registration.showNotification('Üyeliğiniz Onaylandı!', {
        body: `${
          watched.memberName ? `${watched.memberName}, ` : ''
        }Şıhlı Yardımlaşma ve Dayanışma Derneği üyeliğiniz yönetici tarafından onaylandı. Uygulamayı açarak giriş yapabilirsiniz.`,
        icon: '/pwa-192x192.png',
        badge: '/pwa-badge-96x96.png',
        tag: `sihli-member-approved-${watched.memberId}`,
        renotify: true,
        vibrate: [250, 120, 250],
        data: { targetTab: 'home', url: '/?tab=home' },
      });
    }
  } catch {
    // Ignore transient offline errors
  }
}

async function readDailyItems() {
  try {
    const db = await openScheduledDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(DAILY_STORE, 'readonly');
      const req = tx.objectStore(DAILY_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveDailyItems(items) {
  try {
    const db = await openScheduledDb();
    await new Promise((resolve) => {
      const tx = db.transaction(DAILY_STORE, 'readwrite');
      const store = tx.objectStore(DAILY_STORE);
      store.clear();
      (items || []).forEach((item) => {
        if (item && item.id) store.put(item);
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    // Ignore IDB failures
  }
}

async function checkDueDailyInWorker() {
  const items = await readDailyItems();
  if (!items.length) return;
  const now = Date.now();
  let changed = false;
  const remaining = [];

  for (const item of items) {
    const targetMs = Number(item.scheduledAtMs) || Date.parse(item.scheduledForIso || '');
    if (Number.isFinite(targetMs) && targetMs <= now) {
      changed = true;
      // Avoid firing stale notifications older than 12 hours
      if (now - targetMs <= 12 * 60 * 60 * 1000) {
        const deepUrl = item.targetServiceTab
          ? `/?tab=${encodeURIComponent(item.targetTab || 'services')}&serviceTab=${encodeURIComponent(item.targetServiceTab)}`
          : `/?tab=${encodeURIComponent(item.targetTab || 'home')}`;
        await self.registration.showNotification(item.title || 'Şıhlı Yardımlaşma ve Dayanışma Derneği', {
          body: item.detail || '',
          icon: '/pwa-192x192.png',
          badge: '/pwa-badge-96x96.png',
          tag: item.id,
          renotify: false,
          vibrate: [200, 100, 200],
          data: {
            targetTab: item.targetTab || 'home',
            targetServiceTab: item.targetServiceTab,
            url: deepUrl,
          },
        });
      }
    } else if (Number.isFinite(targetMs)) {
      remaining.push(item);
    }
  }

  if (changed) {
    await saveDailyItems(remaining);
  }
}

function armWorkerScheduler() {
  if (swScheduleTimer) {
    clearInterval(swScheduleTimer);
  }
  swScheduleTimer = setInterval(() => {
    checkDueScheduledInWorker();
    checkDueDailyInWorker();
    checkWatchedMemberApproval();
  }, 15000);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
      .then(() => {
        armWorkerScheduler();
        return Promise.all([
          checkDueScheduledInWorker(),
          checkDueDailyInWorker(),
          checkWatchedMemberApproval(),
        ]);
      })
  );
});

const STATIC_MEDIA_EXT_RE = /\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|pdf)$/i;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache live API responses, Vite dev modules, or sw.js itself
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Only cache static images/icons/fonts/PDF cache-first; bundles use network-first
  if (STATIC_MEDIA_EXT_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

// Background / Closed-App Web Push handler (Lock Screen + Notification Bar)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Şıhlı Yardımlaşma ve Dayanışma Derneği',
    body: 'Yeni bir dernek duyurusu veya bildiriminiz var.',
    targetTab: 'announcements',
    tag: `sihli-push-${Date.now()}`,
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || parsed.detail || payload.body,
        targetTab: parsed.targetTab || 'announcements',
        tag: parsed.tag || payload.tag,
      };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-badge-96x96.png',
      tag: payload.tag,
      renotify: true,
      vibrate: [200, 100, 200],
      data: { targetTab: payload.targetTab, url: '/' },
    })
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sihli-check-scheduled' || event.tag === 'sihli-check-member-status') {
    event.waitUntil(
      Promise.all([
        checkDueScheduledInWorker(),
        checkDueDailyInWorker(),
        checkWatchedMemberApproval(),
      ])
    );
  }
});

self.addEventListener('periodicsync', (event) => {
  if (
    event.tag === 'sihli-scheduled-notifications' ||
    event.tag === 'sihli-check-member-status'
  ) {
    event.waitUntil(
      Promise.all([
        checkDueScheduledInWorker(),
        checkDueDailyInWorker(),
        checkWatchedMemberApproval(),
      ])
    );
  }
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SHOW_NOTIFICATION') {
    const deepUrl = data.targetServiceTab
      ? `/?tab=${encodeURIComponent(data.targetTab || 'services')}&serviceTab=${encodeURIComponent(data.targetServiceTab)}`
      : `/?tab=${encodeURIComponent(data.targetTab || 'home')}`;
    event.waitUntil(
      self.registration.showNotification(data.title || 'Şıhlı Yardımlaşma ve Dayanışma Derneği', {
        body: data.body || '',
        icon: '/pwa-192x192.png',
        badge: '/pwa-badge-96x96.png',
        tag: data.tag || `sihli-${Date.now()}`,
        renotify: true,
        vibrate: [200, 100, 200],
        data: {
          targetTab: data.targetTab || 'home',
          targetServiceTab: data.targetServiceTab,
          url: deepUrl,
        },
      })
    );
  } else if (data.type === 'SYNC_SCHEDULED') {
    event.waitUntil(
      saveScheduledItems(Array.isArray(data.items) ? data.items : []).then(() => {
        armWorkerScheduler();
        return checkDueScheduledInWorker();
      })
    );
  } else if (data.type === 'SYNC_DAILY') {
    event.waitUntil(
      saveDailyItems(Array.isArray(data.items) ? data.items : []).then(() => {
        armWorkerScheduler();
        return checkDueDailyInWorker();
      })
    );
  } else if (data.type === 'WATCH_MEMBER_STATUS') {
    event.waitUntil(
      saveWatchedMember(data.payload || null).then(() => {
        armWorkerScheduler();
        return checkWatchedMemberApproval();
      })
    );
  } else if (data.type === 'CLEAR_WATCH_MEMBER') {
    event.waitUntil(saveWatchedMember(null));
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const targetTab = notifData.targetTab || 'home';
  const targetServiceTab = notifData.targetServiceTab || undefined;
  const targetUrl = targetServiceTab
    ? `/?tab=${encodeURIComponent(targetTab)}&serviceTab=${encodeURIComponent(targetServiceTab)}`
    : `/?tab=${encodeURIComponent(targetTab)}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'NAVIGATE_TAB', targetTab, targetServiceTab });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
