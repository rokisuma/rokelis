// Keeps every file of the game on the device. A file is downloaded again only when it has changed.
const FILES = {
  "index.html": "68420e46ca4e",
  "index.js": "c430d0e8fbfd",
  "index.wasm": "ff9a6dd12862",
  "index.audio.worklet.js": "5b476a9c9ce6",
  "index.audio.position.worklet.js": "9563a71ccf01",
  "game.json": "5c71837d5202",
  "manifest.json": "87f85d3c1588",
  "icon-180.png": "74f3352f4520",
  "icon-192.png": "b1b0cc072b0e",
  "icon-512.png": "763f19488efa"
};
const STORE = 'bastion';
const base = new URL('./', location).href;
const key = name => base + name + '?' + FILES[name];

async function get(name) {
  const store = await caches.open(STORE);
  const kept = await store.match(key(name));
  if (kept) return kept;
  const fresh = await fetch(base + (name === 'index.html' ? '' : name), {cache: 'no-cache'});
  if (fresh.ok) await store.put(key(name), fresh.clone());
  return fresh;
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  const store = await caches.open(STORE), wanted = new Set(Object.keys(FILES).map(key));
  for (const old of await store.keys()) if (!wanted.has(old.url)) await store.delete(old);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(base)) return;
  const name = url.pathname.slice(new URL(base).pathname.length) || 'index.html';
  if (name in FILES) event.respondWith(get(name));
});
self.addEventListener('message', event => {
  // Only what is missing is touched: opening the big files for nothing would hold back the next update.
  if (event.data === 'fill') event.waitUntil((async () => {
    const store = await caches.open(STORE), have = new Set((await store.keys()).map(kept => kept.url));
    for (const name in FILES) if (!have.has(key(name))) await get(name).then(fresh => fresh.arrayBuffer()).catch(() => {});
  })());
});
