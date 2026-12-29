// Vorübergehend: Woran friert das nachgestellte Android 14 beim Truhenfenster ein? Öffnet die Truhe immer wieder und meldet, wie oft es gut geht. Kommt wieder weg.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
const { _android } = createRequire(import.meta.url)('playwright'), PKG = 'de.meiss.arenaclash', V = process.env, N = +V.N || 12, sleep = ms => new Promise(r => setTimeout(r, ms));
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 27, timeout: 25000 }), sh = c => adb('shell', c).toString().trim();
const t0 = Date.now(), sag = m => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s  ' + m); let n = 0, wo = 'Start';
try {
  sh('cmd connectivity airplane-mode enable'); sh('settings put global hide_error_dialogs 1'); sh('settings put secure immersive_mode_confirmations confirmed'); await sleep(12000);
  if (V.SCHALTER) sh(`echo '_ ${V.SCHALTER}' > /data/local/tmp/webview-command-line; chmod 644 /data/local/tmp/webview-command-line; getprop ro.build.type`);
  execFileSync('adb', ['install', '-r', 'ArenaClash.apk'], { timeout: 120000 }); sh('am start -W -n ' + PKG + '/.MainActivity'); const [dev] = await _android.devices();
  let w; for (let i = 0; i < 60 && !w; i++) { w = dev.webViews().find(x => x.pkg() === PKG); await sleep(500); } const pg = await w.page(); await pg.waitForFunction(() => window.__ac, null, { timeout: 60000 });
  if (V.WEB) {   // andere Spieldateien unterschieben, ohne die App neu zu bauen
    const TYP = { js: 'text/javascript', html: 'text/html', json: 'application/json', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' }, raus = {
      immer: { 'main.js': t => t.replace("&&!(op.done&&isOn('hero'))", '') }, versteckt: { 'index.html': t => t.replace('</head>', '<style>body:has(#hero.on) #open{visibility:hidden}</style></head>') },
      klein: { 'index.html': t => t.replace(/(<canvas id="heCv"[^>]*?) width="\d+" height="\d+"/, '$1 width="300" height="300"') } }[V.TAUSCH] || {}; let n = 0;
    await pg.route('https://localhost/**', r => { const f = new URL(r.request().url()).pathname.slice(1) || 'index.html', d = (V.WEB === 'main' && f === 'main.js' ? 'alt/' : V.WEB === 'alt' ? 'alt/' : 'neu/') + f; if (!fs.existsSync(d)) return r.continue(); n++; let b = fs.readFileSync(d); if (raus[f]) { const t = raus[f](String(b)); if (t === String(b)) console.log('TAUSCH greift nicht: ' + f); b = Buffer.from(t); } return r.fulfill({ body: b, contentType: TYP[f.split('.').pop()] || 'text/plain' }); });
    await pg.reload(); await pg.waitForFunction(() => window.__ac, null, { timeout: 60000 }); console.log('Dateien untergeschoben: ' + n + ', Fassung ' + await pg.evaluate(() => AC.VERSION)); }
  if (V.GRENZE) { await pg.addInitScript(g => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, a) { if (t === '2d' && this.width * this.height <= g) a = Object.assign({ willReadFrequently: true }, a); return o.call(this, t, a); }; }, +V.GRENZE); await pg.reload(); await pg.waitForFunction(() => window.__ac, null, { timeout: 60000 }); }
  await pg.evaluate(([css, two]) => { if (css) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); } if (two) Object.defineProperty(CanvasRenderingContext2D.prototype, 'filter', { get: () => 'none', set() {} }); __ac.setP({ name: 'Kim', trophies: 80, games: 5, own: { flora: 1, volt: 1 } }); __ac.P.seen.tut = 1; }, [V.CSS || '', V.ZWEI || '']);
  const links = await pg.evaluate(() => 0), st = await pg.evaluate(() => devicePixelRatio), [k, l] = sh('wm size').match(/(\d+)x(\d+)\s*$/).slice(1).map(Number).sort((a, b) => a - b), rand = l - Math.round(await pg.evaluate(() => innerWidth) * st);
  const tipp = async s => { const q = await pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s); sh('input tap ' + Math.round(rand + q[0] * st) + ' ' + Math.round(q[1] * st)); }, bild = () => { if (V.BILD !== '0') adb('exec-out', 'screencap', '-p'); };
  const da = async (id, an = true) => pg.waitForFunction(([i, an]) => document.getElementById(i).classList.contains('on') === an, [id, an], { timeout: 15000 });
  for (n = 0; n < N; n++) {
    wo = 'Truhen'; await pg.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const p = __ac.P; p.own = { flora: 1, volt: 1 }; p.chests = ['kristall', 'holz']; p.pity = 29; p.lv = {}; p.xp = { junkie: 30 }; p.coins = 500; __ac.show('home', false); });
    await tipp('#chestBtn'); await da('chests'); await sleep(500); bild(); wo = 'Öffnen'; await tipp('#cGrid [data-k=kristall]'); await da('open'); await sleep(1700); bild(); wo = 'Neuer Brawler'; await da('hero'); await sleep(700); bild(); sh('input keyevent KEYCODE_BACK'); await da('hero', false); await sleep(400); bild();
    wo = 'Zurück'; sh('input keyevent KEYCODE_BACK'); await da('open', false); sh('input keyevent KEYCODE_BACK'); await da('home'); wo = 'Brawler'; await pg.evaluate(() => { __ac.P.sel = 'junkie'; __ac.show('brawlers', false); }); await sleep(400); await tipp('#bgrid [data-k=junkie]'); await sleep(900); bild();
    sag('Runde ' + (n + 1) + ' geschafft');
  }
  console.log('ERGEBNIS ' + V.NAME + ': ' + N + ' Runden ohne Hänger'); process.exit(0);
} catch (e) { console.log('ERGEBNIS ' + V.NAME + ': hängt in Runde ' + (n + 1) + ' bei „' + wo + '“ nach ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s: ' + String(e.message).split('\n')[0]); process.exit(1); }
