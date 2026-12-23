/* Arena Clash – Offline-Cache. Bei jeder neuen Version VERSION hochzählen. */
const VERSION='ac2-v17';
const FILES=['./','./index.html','./manifest.webmanifest','./lilita-one.woff2','./peerjs.min.js',
  './data.js','./rewards.js','./world.js','./boss.js','./special.js','./audio.js','./render.js','./client.js','./net.js','./main.js',
  './icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(VERSION).then(ca=>ca.put(e.request,c));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
