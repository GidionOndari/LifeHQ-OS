/// <reference lib="webworker" />
declare const self: ServiceWorkerGlobalScope;
declare const BUILD_INFO: { version: string; buildId: string; timestamp: string };

const CACHE_NAME = `lifehq-${BUILD_INFO.version}-${BUILD_INFO.buildId}`;
const API_CACHE_NAME = 'lifehq-api-v1';
const STATIC_CACHE_NAME = 'lifehq-static-v1';
const BUILD_TIMESTAMP = BUILD_INFO.timestamp;

const STATIC_ASSETS = ['/', '/index.html', '/manifest.json', '/offline.html'];
const MAX_API_ENTRIES = 100;
const MAX_RETRY_ATTEMPTS = 5;
const BACKOFF_FACTOR = 1.5;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await Promise.all([
      caches.keys().then((keys) => Promise.all(keys.filter((key) => ![CACHE_NAME, API_CACHE_NAME, STATIC_CACHE_NAME].includes(key)).map((key) => caches.delete(key)))),
      self.clients.claim()
    ]);

    const currentVersion = BUILD_INFO.version;
    const lastVersion = await getLastVersionFromIndexedDB();
    if (lastVersion && lastVersion !== currentVersion) {
      const queue = await getOfflineQueue();
      const migratedQueue = queue.map((item) => ({
        ...item,
        version: currentVersion,
        requiresTransform: needsMigration(item, lastVersion, currentVersion)
      }));
      await storeMigratedQueue(migratedQueue);
      await setLastVersion(currentVersion);
      const clients = await self.clients.matchAll();
      clients.forEach((client) => client.postMessage({ type: 'SW_VERSION_MIGRATED', fromVersion: lastVersion, toVersion: currentVersion, queueSize: migratedQueue.length }));
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') {
    event.respondWith(queueOfflineRequest(event.request.clone()));
    return;
  }
  if (url.pathname.startsWith('/api/')) event.respondWith(handleAPIRequest(event));
  else if (STATIC_ASSETS.includes(url.pathname)) event.respondWith(handleStaticRequest(event));
  else event.respondWith(handleDynamicRequest(event));
});

async function handleStaticRequest(event) {
  const cache = await caches.open(STATIC_CACHE_NAME);
  const cached = await cache.match(event.request);
  if (cached) return cached;
  try {
    const response = await fetch(event.request);
    await cache.put(event.request, response.clone());
    await enforceCacheQuota(STATIC_CACHE_NAME);
    return response;
  } catch {
    return caches.match('/offline.html');
  }
}

async function handleDynamicRequest(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request);
  const network = fetch(event.request).then(async (response) => {
    await cache.put(event.request, response.clone());
    await enforceCacheQuota(CACHE_NAME);
    return response;
  }).catch(() => undefined);
  return cached || network || caches.match('/offline.html');
}

async function handleAPIRequest(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      const cache = await caches.open(API_CACHE_NAME);
      await cache.put(event.request, response.clone());
      await enforceAPICacheQuota();
      await enforceCacheQuota(API_CACHE_NAME);
    }
    return response;
  } catch {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    await queueOfflineRequest(event.request.clone());
    return caches.match('/offline.html');
  }
}

function openOfflineQueue() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('lifehq-sw-queue', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('requests', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getOfflineQueue() {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readonly');
  return tx.objectStore('requests').getAll();
}

async function storeMigratedQueue(items) {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readwrite');
  const store = tx.objectStore('requests');
  for (const item of items) await store.put(item);
}

async function getLastVersionFromIndexedDB() {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readonly');
  const row = await tx.objectStore('requests').get('__sw_version__');
  return row?.version ?? null;
}

async function setLastVersion(version) {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readwrite');
  await tx.objectStore('requests').put({ id: '__sw_version__', version, updatedAt: Date.now() });
}

function needsMigration(item, lastVersion, currentVersion) {
  return String(lastVersion) !== String(currentVersion) && !item.requiresTransform;
}

const generateUUID = () => crypto.randomUUID();

async function queueOfflineRequest(request) {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readwrite');
  const store = tx.objectStore('requests');
  await store.put({ id: generateUUID(), url: request.url, method: request.method, headers: [...request.headers.entries()], body: await request.clone().text(), timestamp: Date.now(), retryCount: 0, nextRetry: Date.now() + 1000 });
  if ('sync' in self.registration) await self.registration.sync.register('sync-requests');
  return new Response(JSON.stringify({ queued: true, message: 'Request queued for sync when online' }), { status: 202, headers: { 'Content-Type': 'application/json' } });
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-requests') event.waitUntil(processOfflineQueue());
});

async function quarantinePoisonMessage(payload) {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readwrite');
  await tx.objectStore('requests').put({ id: `poison-${Date.now()}-${Math.random().toString(36).slice(2)}`, ...payload, status: 'quarantined' });
}

async function processOfflineQueue() {
  const db = await openOfflineQueue();
  const tx = db.transaction('requests', 'readwrite');
  const store = tx.objectStore('requests');
  const requests = await store.getAll();
  for (const request of requests) {
    if (String(request.id).startsWith('poison-') || request.id === '__sw_version__') continue;
    try {
      const response = await fetch(request.url, { method: request.method, headers: request.headers, body: request.body });
      if (response.ok) await store.delete(request.id);
      else {
        request.retryCount += 1;
        request.nextRetry = Date.now() + (1000 * Math.pow(BACKOFF_FACTOR, request.retryCount));
        if (request.retryCount < MAX_RETRY_ATTEMPTS) await store.put(request);
        else await store.delete(request.id);
      }
    } catch (error) {
      const msg = error?.message ?? String(error);
      if (msg.includes('corrupt') || msg.includes('malformed') || msg.includes('invalid')) {
        await quarantinePoisonMessage({ request, error: msg, timestamp: Date.now(), attemptCount: request.retryCount });
        await store.delete(request.id);
        continue;
      }
    }
  }
}

async function enforceAPICacheQuota() {
  const cache = await caches.open(API_CACHE_NAME);
  const keys = await cache.keys();
  if (keys.length <= MAX_API_ENTRIES) return;
  const entries = await Promise.all(keys.map(async (request) => {
    const response = await cache.match(request);
    return { request, timestamp: response?.headers.get('date') ? new Date(response.headers.get('date')).getTime() : 0 };
  }));
  entries.sort((a, b) => a.timestamp - b.timestamp);
  const toDelete = entries.slice(0, Math.floor(entries.length * 0.2));
  await Promise.all(toDelete.map((entry) => cache.delete(entry.request)));
}

async function enforceCacheQuota(cacheName, maxBytes = 50 * 1024 * 1024) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  let totalSize = 0;
  const entries = [];
  for (const request of keys) {
    const response = await cache.match(request);
    const contentLength = response?.headers.get('content-length');
    const size = contentLength ? parseInt(contentLength, 10) : 1024 * 1024;
    const date = response?.headers.get('date');
    entries.push({ request, size, timestamp: date ? new Date(date).getTime() : Date.now() });
    totalSize += size;
  }
  if (totalSize > maxBytes) {
    entries.sort((a, b) => a.timestamp - b.timestamp);
    let freed = 0;
    for (const entry of entries) {
      await cache.delete(entry.request);
      freed += entry.size;
      if (totalSize - freed < maxBytes * 0.8) break;
    }
  }
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'update-habits') event.waitUntil(Promise.resolve());
  if (event.tag === 'backup-reminder') event.waitUntil(Promise.resolve());
});

self.addEventListener('message', (event) => {
  if (event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data.type === 'CHECK_VERSION') event.source.postMessage({ type: 'VERSION', cacheName: CACHE_NAME, timestamp: BUILD_TIMESTAMP });
});
