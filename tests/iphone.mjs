// Startet die iPhone-App im Simulator und prüft, was sich am Computer nur nachstellen lässt: Start, echte Finger, Ton, 3D-Grafik, Teilen-Menü, Einladungslink, Hintergrund, Sicherung des Spielstands, iPad.
// Läuft bei GitHub auf einem Mac (.github/workflows/iphone.yml). Vorher: bash tools/ios/bauen.sh pruefen   Aufruf: node tests/iphone.mjs [iphone|ipad|grafik], ohne Angabe alles nacheinander
// iphone und ipad spielen mit einfacher Grafik, die 3D-Welt kommt einzeln an die Reihe (grafik): Der Mac bei GitHub hat nur eine nachgestellte Grafikkarte. Alles zusammen blieb er einmal ganz stehen, ohne Protokoll. Einzeln sieht man, woran es liegt.
// Drei Teile: Dieses Programm denkt, die Sonde in der App (tests/iphone/sonde.js) sieht nach, der Finger (tests/iphone/Finger.swift) tippt. Bilder in test-output/iphone/, mit BILDER=1 zusätzlich klein im Protokoll.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync, spawn } from 'child_process'; import { V } from './fassung.mjs';
const PKG = 'de.meiss.arenaclash', APP = 'build-ios/dd/Build/Products/Release-iphonesimulator/App.app', OUT = path.resolve('test-output/iphone') + '/', NUR = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const T0 = Date.now(), uhr = () => String(Math.round((Date.now() - T0) / 1000)).padStart(4) + ' s  ', errs = [], ok = (c, m) => { console.log(uhr() + (c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; return c; }, sleep = ms => new Promise(r => setTimeout(r, ms)), sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { maxBuffer: 1 << 27, timeout: 240000, stdio: ['ignore', 'pipe', 'pipe'] }).toString();

/* Leitung zur Sonde: Die App fragt nach Aufträgen und schickt das Ergebnis zurück */
let nr = 0, wartet = null, liegt = null; const offen = new Map(), srv = http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*');
  if (q.url === '/auftrag') { if (liegt) { r.end(JSON.stringify(liegt)); liegt = null; return; } wartet = r; r.on('close', () => { if (wartet === r) wartet = null; }); setTimeout(() => { if (wartet === r) { wartet = null; r.end('{}'); } }, 4000); return; }
  let b = ''; q.on('data', d => b += d); q.on('end', () => { r.end('ok'); if (!b) return; const d = JSON.parse(b); errs.push(...d.seite || []); const f = offen.get(d.n); offen.delete(d.n); if (f) f(d); });
}).listen(9460);
const tu = (f, a, ms = 15000) => new Promise((gut, schlecht) => { const j = { n: ++nr, f: f.toString(), a }, z = setTimeout(() => { offen.delete(j.n); if (liegt === j) liegt = null; schlecht(new Error('Die App antwortet nicht auf ' + j.f.slice(0, 80))); }, ms); offen.set(j.n, d => { clearTimeout(z); d.fehler ? schlecht(new Error(d.fehler + ' bei ' + j.f.slice(0, 80))) : gut(d.wert); }); if (wartet) { wartet.end(JSON.stringify(j)); wartet = null; } else liegt = j; });
const bis = async (f, a, ms = 12000) => { const ende = Date.now() + ms; let r; do { r = await tu(f, a, Math.max(3000, ende - Date.now())).catch(() => null); if (r) return r; await sleep(150); } while (Date.now() < ende); return r; }, an = (id, ms) => bis(i => document.getElementById(i).classList.contains('on'), id, ms);

/* Der Finger: Aufträge und Antworten über eine Datei */
const FD = OUT + 'finger'; let fn = 0, hand = null;
const finger = async (was, ms = 60000) => {
  const los = Date.now(), n = ++fn; if (los - T0 > 20 * 60000) throw new Error('Nach 20 Minuten ist Schluss, dran war: ' + was);
  fs.writeFileSync(FD + '.neu', n + ' ' + was); fs.renameSync(FD + '.neu', FD);
  while (Date.now() < los + ms) {
    let t = ''; try { t = fs.readFileSync(FD + '.ok', 'utf8'); } catch (e) {}
    if (t.startsWith(n + ' ')) { const s = Math.round((Date.now() - los) / 1000); if (s > 8) console.log(uhr() + '     langsam: ' + was + ', ' + s + ' s'); return t.slice(String(n).length + 1); }
    await sleep(40);
  } throw new Error('Der Finger antwortet nicht: ' + was);
};
const tipp = async s => { const q = await tu(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s); await finger('tippen ' + q.map(Math.round).join(' ')); };
let udid = ''; const bild = async (n, quer = true) => { try { const p = OUT + n + '.png'; sim('io', udid, 'screenshot', p); const g = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', p]).toString().match(/\d+(?=\s*$)/gm).map(Number); if (quer === g[0] < g[1]) execFileSync('sips', ['-r', '270', p]);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '45', '-Z', '820', p, '--out', OUT + n + '.jpg']); if (process.env.BILDER) fs.readFileSync(OUT + n + '.jpg').toString('base64').match(/.{1,3000}/g).forEach((z, i) => console.log(`BILD ${n} ${i} ${z}`)); } catch (e) { console.log('Bild ' + n + ' ging nicht: ' + e.message.split('\n')[0]); } };
async function geraet(art) {
  const alle = Object.entries(JSON.parse(sim('list', 'devices', 'available', '-j')).devices).filter(([k]) => /iOS/.test(k)).sort((a, b) => b[0].localeCompare(a[0], 'en', { numeric: true }));
  let d, os; for (const [k, l] of alle) { d = art === 'ipad' ? l.find(x => /^iPad/.test(x.name)) : l.find(x => /^iPhone \d+$/.test(x.name)) || l.find(x => /^iPhone/.test(x.name)); if (d) { os = k.replace(/.*iOS-/, 'iOS ').replace('-', '.'); break; } }
  udid = d.udid; console.log(`\n${d.name}, ${os}`); if (d.state !== 'Booted') sim('boot', udid); sim('bootstatus', udid, '-b'); sim('install', udid, APP); for (const f of ['.ok', '']) fs.rmSync(FD + f, { force: true }); fn = 0;
  const log = fs.openSync(OUT + 'finger-' + art + '.txt', 'w'); hand = spawn('xcodebuild', ['test-without-building', '-project', 'build-ios/finger/Finger.xcodeproj', '-scheme', 'Finger', '-destination', 'id=' + udid, '-derivedDataPath', 'build-ios/dd-finger'], { env: { ...process.env, TEST_RUNNER_FINGER_DATEI: FD }, stdio: ['ignore', log, log] });
  const ende = Date.now() + 240000; while (!fs.existsSync(FD + '.ok')) { if (Date.now() > ende || hand.exitCode !== null) { console.log(fs.readFileSync(OUT + 'finger-' + art + '.txt', 'utf8').slice(-3000)); throw new Error('Der Finger startet nicht'); } await sleep(300); }
}
async function weg() { try { await finger('ende', 15000); } catch (e) {} await Promise.race([new Promise(r => hand.exitCode !== null ? r() : hand.on('exit', r)), sleep(20000)]); if (hand.exitCode === null) hand.kill(); sim('shutdown', udid); }
const start = async () => { const t = Date.now(); await finger('starten', 90000); if (!await bis(() => !!window.__ac, null, 60000)) throw new Error('Die App zeigt keine Seite'); return Date.now() - t; };
const lage = () => tu(() => ({ v: AC.VERSION, laden: AC.LADEN, art: Capacitor.getPlatform(), b: innerWidth, h: innerHeight, d: devicePixelRatio, rand: ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(getComputedStyle(document.getElementById('safe'))['padding' + k])), schirm: [...document.querySelectorAll('.scr.on')].map(e => e.id).join(), gl: !!document.createElement('canvas').getContext('webgl2'), finger: matchMedia('(pointer:coarse)').matches, ua: navigator.userAgent, rtc: !!window.RTCPeerConnection, ort: location.href, netz: isSecureContext, apk: document.getElementById('setApk').hidden, inst: document.getElementById('installBtn').hidden }));
const bilderJeSekunde = () => tu(() => new Promise(r => { let n = 0, t0 = performance.now(), l = t0, m = 0; const z = t => { n++; m = Math.max(m, t - l); l = t; if (t - t0 < 4000) requestAnimationFrame(z); else r({ fps: Math.round(n / (t - t0) * 1000), laengstes: Math.round(m), gfx: __ac.gfx && { n: __ac.gfx.n, an: __ac.gfx.on }, karte: (() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; })() }); }; requestAnimationFrame(z); }), null, 30000);
const runde = o => tu(o => { __ac.setP({ name: 'Kim', trophies: 80, games: 5, mode: o.mode || 'bounty', sel: 'junkie', special: 0, own: { flora: 1, volt: 1 } }); __ac.P.seen.tut = 1; __ac.P.settings.gfx = o.gfx === undefined ? 2 : o.gfx; __ac.lvl = 1; document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); __ac.startOffline(o.start || {}); }, o);

try {
  if (!NUR || NUR === 'iphone') {
    await geraet('iphone'); console.log('Start der App: ' + await start() + ' ms'); const i = await lage(); console.log(JSON.stringify(i));
    ok(i.v === V && i.schirm === 'home', 'App startet mit Fassung ' + V); ok(i.art === 'ios' && i.laden === 'ios', 'Das Spiel weiß, dass es die Fassung aus dem App Store ist'); ok(i.b > i.h && i.b >= 640, `Quer und bildschirmfüllend: ${i.b} × ${i.h}, Ränder ${i.rand.join('/')}`); ok(i.rtc, 'Verbindungen zu Freunden sind möglich (WebRTC)'); ok(i.gl, 'WebGL 2 ist da'); ok(i.apk && i.inst, 'Kein Link zur Android-App, kein „App installieren“');
    await sleep(1500); await bild('1-start'); await tipp('#setBtn'); ok(await an('settings'), 'Einstellungen gehen mit dem Finger auf'); await sleep(400); await bild('1b-einstellungen'); await tu(() => document.getElementById('settings').classList.remove('on'));

    /* Spielen mit echten Fingern */
    await runde({}); await bis(() => __ac.S && __ac.S.view.time > 4.2, null, 40000); const st = await tu(() => ({ x: __ac.ui.moveHome.x, y: __ac.ui.moveHome.y, ax: __ac.ui.aimHome.x, ay: __ac.ui.aimHome.y, px: __ac.S.me.x, py: __ac.S.me.y, am: __ac.S.me.ammo }));
    let nach, wege = 0; do { wege++; await finger(`ziehen ${st.x | 0} ${st.y | 0} ${(st.x + 60) | 0} ${st.y | 0} 1.2`); nach = await tu(() => ({ x: __ac.S.me.x, y: __ac.S.me.y, ton: AC.Audio.ctx ? AC.Audio.ctx.state : 'keiner' })); } while (wege < 5 && Math.hypot(nach.x - st.px, nach.y - st.py) <= 40);
    ok(Math.hypot(nach.x - st.px, nach.y - st.py) > 40, `Linker Daumen läuft (${Math.round(Math.hypot(nach.x - st.px, nach.y - st.py))} Punkte, ${wege}× gewischt)`); ok(nach.ton === 'running', 'Ton läuft nach der ersten Berührung: ' + nach.ton);
    await tu(() => { window.__sch = 0; const f = AC.Audio.play.bind(AC.Audio); AC.Audio.play = (n, ...a) => { if (/^shot_/.test(n)) window.__sch++; return f(n, ...a); }; }); const vor = await tu(() => __ac.S.me.ammo); await finger(`ziehen ${st.ax | 0} ${st.ay | 0} ${(st.ax - 50) | 0} ${(st.ay - 30) | 0} 0.2`); ok(await bis(v => __ac.S.me.ammo < v || __sch > 0, vor, 5000), 'Rechter Daumen zielt und schießt');
    const f = await bilderJeSekunde(); console.log('Bilder je Sekunde (Simulator auf einem Mac ohne eigene Grafikkarte): ' + JSON.stringify(f)); await bild('2-spiel');
    ok(!await tu(() => !!document.fullscreenElement), 'Kein zweites Vollbild über der App'); await tipp('#pauseBtn'); ok(await an('pause'), 'Pause-Knopf'); await sleep(300); await bild('3-pause'); await tu(() => document.getElementById('resume').click());

    /* Hintergrund: still, danach geht es dort weiter, wo man war */
    await tu(() => { const m = window.__merk = [], c = AC.Audio.ctx; document.addEventListener('visibilitychange', () => m.push('weg ' + document.hidden)); c.addEventListener('statechange', () => m.push('ton ' + c.state)); }); await finger('weg'); await sleep(5000); await finger('her'); await sleep(2500); const mit = await tu(() => __merk, null, 30000); console.log('Hintergrund: ' + JSON.stringify(mit)); ok(mit.includes('weg true') && mit.some(x => /ton (suspended|interrupted)/.test(x)), 'Im Hintergrund ist das Spiel still'); ok(await an('pause') || await tu(() => __ac.S.paused), 'und macht Pause');
    await tu(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); __ac.S.paused = false; __ac.S.view.finish({ winTeam: 0 }); __ac.step(2); __ac.S.endAt = 1; __ac.step(1); }); await bis(() => document.querySelector('#result.on')); await sleep(900); await bild('4-ergebnis'); ok(await bis(() => AC.Audio.ctx.state === 'running', null, 8000), 'Danach ist der Ton wieder da'); await tu(() => __ac.show('home', false));

    /* Teilen-Menü von iOS */
    await tipp('#shareBtn'); const menue = await finger('gibt ActivityListView'); await sleep(700); await bild('5-teilen'); if (!ok(menue === 'ja', 'Teilen öffnet das Menü von iOS')) console.log(await finger('baum')); if (await finger('knopf Close') !== 'ok') await finger('tippen 40 200'); await sleep(900);

    /* Einladungslink: App läuft schon, danach ganz neu gestartet */
    const link = async c => { sim('openurl', udid, 'arenaclash://raum/' + c); await sleep(700); return finger('knopf Open'); }, drin = c => bis(c => document.querySelector('#friends.on') && document.getElementById('joinCode').value === c, c, 20000);
    console.log('Nachfrage von iOS: ' + await link('ABCDE')); if (!ok(await drin('ABCDE'), 'Einladungslink öffnet den Raum, wenn die App schon läuft')) console.log(await finger('baum')); await sleep(600); await bild('6-link'); await finger('beenden'); await sleep(800); console.log('Nachfrage von iOS: ' + await link('FGHJK')); await bis(() => !!window.__ac, null, 60000); ok(await drin('FGHJK'), 'Einladungslink startet die App und öffnet den Raum'); ok(await tu(() => __ac.P.name + __ac.P.trophies).then(t => t.startsWith('Kim8')), 'Der Spielstand ist nach dem Neustart noch da');

    /* Sicherung: iOS hat den Speicher der Seite geleert, die App legt den Spielstand zurück */
    await tu(() => { __ac.P.coins = 4321; __ac.setP({ name: 'Lea' }); }); await sleep(3200); await finger('beenden'); await sleep(800); const daten = sim('get_app_container', udid, PKG, 'data').trim(), web = path.join(daten, 'Library', 'WebKit'); ok(daten.includes(udid) && fs.existsSync(web), 'Speicher der Seite gefunden'); fs.renameSync(web, path.join(OUT, 'WebKit-' + Date.now())); await start(); const zur = await tu(() => ({ n: __ac.P.name, c: __ac.P.coins })); ok(zur.n === 'Lea' && zur.c === 4321, 'Speicher weg: Die App holt den Spielstand aus ihrer Sicherung (' + JSON.stringify(zur) + ')');
    await weg();
  }
  if (!NUR || NUR === 'ipad') {
    await geraet('ipad'); await start(); let i = await lage(); console.log(JSON.stringify(i)); ok(i.v === V && i.schirm === 'home' && i.laden === 'ios', 'iPad: App startet'); await finger('drehen quer'); await sleep(800); i = await lage(); ok(i.b > i.h, `iPad quer: ${i.b} × ${i.h}`); await bild('7-ipad-quer'); await runde({ mode: 'gems' }); await bis(() => __ac.S && __ac.S.view.time > 4.2, null, 40000); await sleep(1500); await bild('8-ipad-spiel'); await tu(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); __ac.S.view.finish({ winTeam: 0 }); __ac.step(2); __ac.S.endAt = 1; __ac.step(1); }); await bis(() => document.querySelector('#result.on')); await tu(() => __ac.show('home', false));
    await finger('drehen hoch'); await sleep(800); i = await lage(); ok(i.b < i.h, `iPad hochkant: ${i.b} × ${i.h}`); await bild('9-ipad-hoch', false); await tipp('#shareBtn'); ok(await finger('gibt ActivityListView') === 'ja', 'iPad: Teilen-Menü (dort braucht es eine Stelle, an der es hängt)'); await sleep(500); await bild('10-ipad-teilen', false); await weg();
  }
  if (!NUR || NUR === 'grafik') {   // 3D-Welt: Automatisch, wie nach dem Einrichten
    await geraet('iphone'); await start(); await runde({ gfx: 0 }); await bis(() => __ac.S && __ac.S.view.time > 4.2, null, 60000); await sleep(2500); const g = await bilderJeSekunde(); console.log('3D-Welt: ' + JSON.stringify(g)); await bild('11-3d');
    ok(await tu(() => { const c = document.getElementById('gl'); return !__ac.gfx.on || c.width > 0 && getComputedStyle(c).display !== 'none'; }), 'Die Runde läuft, mit 3D-Welt oder von selbst vereinfacht'); await weg();
  }
} catch (e) { ok(false, 'Abgebrochen: ' + e.stack); await bild('fehler'); try { console.log(await finger('baum', 15000)); } catch (x) {} }
ok(!errs.length, 'Keine Fehler auf der Seite' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : '')); srv.close(); console.log(fails ? `${fails} FEHLER` : 'iPhone ok'); process.exit(fails ? 1 : 0);
