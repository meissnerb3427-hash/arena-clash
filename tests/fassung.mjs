// Gemeinsam für update.mjs und app.mjs: die Spieldateien dieses Ordners und daraus gebaute „neuere Fassungen“
import fs from 'fs';
import crypto from 'crypto';
const ROOT = new URL('../', import.meta.url);
export const HOME = 'https://meissnerb3427-hash.github.io/arena-clash/', lies = f => fs.readFileSync(new URL(f, ROOT)), sum = t => crypto.createHash('sha256').update(t).digest('hex');
const html = lies('index.html').toString();
export const SPIEL = [...html.slice(html.lastIndexOf('</style>')).matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(m => m[1]), basis = {};
for (const f of ['index.html', ...SPIEL]) basis[f] = lies(f).toString(); for (const f of ['lilita-one.woff2', 'icon-192.png', 'manifest.webmanifest', 'version.json']) basis[f] = lies(f);
export const V = /AC\.VERSION = '([^']+)'/.exec(basis['data.js'])[1];
/* Eine andere Fassung des Spiels: neue Nummer, eigene Neuigkeit, auf Wunsch noch etwas anders. apk = älteste App-Datei, die sie selbst laden darf */
export const fassung = (v, tun, apk = V) => { const f = { ...basis }; f['data.js'] = f['data.js'].replace(/AC\.VERSION = '[^']+'/, `AC.VERSION = '${v}'`).replace('AC.NEWS = [', `AC.NEWS = [{v:'${v.replace(/\.0$/, '')}',t:['Testneuigkeit.']},`); f['index.html'] = f['index.html'].replace(/\}\)\(window,'[^']+'\);/, `})(window,'${v}');`).replaceAll('.js?v=' + V, '.js?v=' + v); if (tun) tun(f);
  f['version.json'] = JSON.stringify({ v, apk, files: Object.fromEntries(['index.html', ...SPIEL].map(n => [n, sum(f[n])])) }); return f; };
export const TYP = { html: 'text/html', js: 'text/javascript', json: 'application/json', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
/* Antwort auf eine abgefangene Anfrage */
export const gib = (r, f) => { const n = new URL(r.request().url()).pathname.split('/').pop() || 'index.html'; return f[n] === undefined ? r.fulfill({ status: 404, body: '404' }) : r.fulfill({ status: 200, body: f[n], headers: { 'content-type': TYP[n.split('.').pop()] || 'text/plain', 'access-control-allow-origin': '*' } }); };
