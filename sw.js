/* Arena Clash – startet auch ohne Internet und bei sehr schlechtem Netz. VERSION zählt tools/release.py bei jeder Fassung hoch.
   Mit Netz kommt immer die neueste Fassung. Gespeichert wird eine Fassung nur ganz: Jede Datei muss zur Prüfsumme in version.json passen, sonst versucht es der Browser beim nächsten Öffnen noch einmal.
   So mischen sich nie alte und neue Dateien, auch nicht in den ersten Minuten nach einem Update. */
const VERSION='ac2-v32';
const FILES=['./','./index.html','./manifest.webmanifest','./lilita-one.woff2','./peerjs.min.js',
  './data.js','./rewards.js','./progress.js','./world.js','./boss.js','./special.js','./trick.js','./maps.js','./audio.js','./shapes.js','./gl.js','./figures.js','./render.js','./client.js','./net.js','./friends.js','./update.js','./main.js',
  './icon-192.png','./icon-512.png'];
const hole=f=>fetch(f,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(f+': '+r.status);return r;});   // no-cache: beim Server nachfragen, ob die Datei noch aktuell ist
const summe=async r=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
async function speichern(){
  const soll=(await(await hole('./version.json')).json()).files;
  const neu=await Promise.all(FILES.map(async f=>{const r=await hole(f),h=soll[f==='./'?'index.html':f.slice(2)];if(h&&await summe(r.clone())!==h)throw new Error('Prüfsumme: '+f);return[f,r];}));
  const c=await caches.open(VERSION);for(const[f,r]of neu)await c.put(f,r);
}
self.addEventListener('install',e=>{e.waitUntil(speichern().then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const gespeichert=r=>caches.match(r,{ignoreSearch:true,cacheName:VERSION});   // nicht caches.open: Das legte den Speicher einer alten Fassung nach dem Wechsel leer wieder an
const alt=new Set();   // Seiten, die mit der gespeicherten Fassung laufen: Sie bekommen auch alle weiteren Dateien von dort
/* Die Seite selbst: Antwortet das Netz 4 Sekunden lang nicht (oder gar nicht), startet die gespeicherte Fassung */
function seite(e){
  const r=e.request,halt=new AbortController(),netz=fetch(r.url,{cache:'no-cache',credentials:'same-origin',signal:halt.signal}).then(a=>a.redirected?fetch(r):a);
  return new Promise(fertig=>{
    const nimm=async()=>{const x=await gespeichert(r);if(x)alt.add(e.resultingClientId);return x;};
    const zeit=setTimeout(()=>nimm().then(x=>{if(x){fertig(x);halt.abort();}}),4000);   // abbrechen, sonst wartet beim nächsten Neuladen die neue Anfrage auf diese
    netz.then(async a=>{clearTimeout(zeit);fertig(a.ok?a:await nimm()||a);},async()=>{clearTimeout(zeit);fertig(await nimm()||Response.error());});
  });
}
/* Jede weitere Datei. Der Browser hält Skripte auch im Arbeitsspeicher vor und fragte beim Neuladen bis zu zehn Minuten lang gar nicht erst nach: Mit no-cache in der Antwort tut er es immer */
const frei=a=>{const h=new Headers(a.headers);h.set('cache-control','no-cache');return new Response(a.body,{status:a.status,statusText:a.statusText,headers:h});};
const datei=async e=>{
  if(alt.has(e.clientId)){const x=await gespeichert(e.request);if(x)return frei(x);}
  try{const a=await fetch(e.request,{cache:'no-cache'});if(a.ok)return frei(a);return await gespeichert(e.request)||a;}catch(f){return await gespeichert(e.request)||Response.error();}
};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/version.json'))return;
  e.respondWith(e.request.mode==='navigate'?seite(e):datei(e));
});
