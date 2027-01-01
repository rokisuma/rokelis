// Keeps every file of the game on the device. A file is downloaded again only when it has changed.
const FILES = {
  "index.html": "6196c030428f",
  "index.js": "c430d0e8fbfd",
  "index.wasm": "ff9a6dd12862",
  "index.audio.worklet.js": "5b476a9c9ce6",
  "index.audio.position.worklet.js": "9563a71ccf01",
  "game.json": "60c090632015",
  "manifest.json": "a4c341ee5040",
  "icon-180.png": "f9138fc32b99",
  "icon-192.png": "00da5180b1b7",
  "icon-512.png": "285b228934c8"
};
const STORE = 'bastion-3d'; // the first game at this host has its own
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
