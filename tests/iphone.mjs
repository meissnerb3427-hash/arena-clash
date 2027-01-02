// Startet die iPhone-App im Simulator und prüft, was sich am Computer nur nachstellen lässt: Start, echte Finger, Ton, 3D-Grafik, Teilen-Menü, Einladungslink, Hintergrund, Sicherung des Spielstands, iPad.
// Läuft bei GitHub auf vier Macs nebeneinander (.github/workflows/iphone.yml). Vorher: bash tools/ios/bauen.sh pruefen   Aufruf: node tests/iphone.mjs [iphone|teilen|ipad|grafik], ohne Angabe alles nacheinander. „vorab iphone“ fährt nur schon einmal den Simulator hoch
// Drei Helfer: Dieses Programm denkt, die Sonde in der App (tests/iphone/sonde.js) sieht nach, der Finger (tests/iphone/Finger.swift) tippt. Bilder in test-output/iphone/, mit BILDER=1 zusätzlich klein im Protokoll.
// Der Mac bei GitHub ist klein (3 Kerne, 7 GB, nachgestellte Grafikkarte). Beim ersten Mal war er so überlastet, dass nicht einmal das Protokoll ankam. Deshalb: warten, bis der frische Simulator mit Aufräumen fertig ist, das Spiel malt langsamer (__takt in der Sonde),
// und am Ende geht der Simulator immer aus. Schlägt ein Abschnitt fehl, geht es mit dem nächsten weiter.
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFile, spawn } from 'child_process'; import { V } from './fassung.mjs';
const PKG = 'de.meiss.arenaclash', APP = 'build-ios/dd/Build/Products/Release-iphonesimulator/App.app', OUT = path.resolve('test-output/iphone') + '/', VORAB = process.argv[2] === 'vorab', NUR = process.argv[VORAB ? 3 : 2], T0 = Date.now(), MINUTEN = 22; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const errs = [], sleep = ms => new Promise(r => setTimeout(r, ms)), sag = t => console.log(String(Math.round((Date.now() - T0) / 1000)).padStart(4) + ' s  ' + t), ok = (c, m) => { sag((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; return c; };
const lauf = (was, a, ms = 120000) => new Promise((gut, schlecht) => execFile(was, a, { maxBuffer: 1 << 27, timeout: ms, killSignal: 'SIGKILL' }, (e, aus, err) => e ? schlecht(new Error(`${was} ${a.slice(0, 3).join(' ')}: ` + (e.killed ? `nach ${ms / 1000} s abgebrochen` : (err || e.message).trim().split('\n').pop()))) : gut(aus))), sim = (...a) => lauf('xcrun', ['simctl', ...a]);
/* Womit ist der Mac beschäftigt? */
const last = async () => { const z = (await lauf('ps', ['-Aceo', 'pcpu,rss,comm', '-r']).catch(() => '')).split('\n').slice(1, 7).map(l => l.trim().split(/\s+/)).map(([c, r, ...n]) => `${n.join(' ')} ${Math.round(parseFloat(c))} % ${Math.round(r / 1024)} MB`), s = await lauf('sysctl', ['-n', 'vm.swapusage']).catch(() => ''); sag(`     Last ${os.loadavg()[0].toFixed(1)}, ausgelagert ${(/used = (\S+)/.exec(s) || [])[1] || '?'}: ${z.join(' · ')}`); };

/* Leitung zur Sonde: Die App fragt nach Aufträgen und schickt das Ergebnis zurück */
let nr = 0, wartet = null, liegt = null; const offen = new Map(), srv = VORAB ? null : http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*');
  if (q.url === '/auftrag') { if (liegt) { r.end(JSON.stringify(liegt)); liegt = null; return; } wartet = r; r.on('close', () => { if (wartet === r) wartet = null; }); setTimeout(() => { if (wartet === r) { wartet = null; r.end('{}'); } }, 4000); return; }
  let b = ''; q.on('data', d => b += d); q.on('end', () => { r.end('ok'); if (!b) return; const d = JSON.parse(b); errs.push(...d.seite || []); const f = offen.get(d.n); offen.delete(d.n); if (f) f(d); });
}).listen(9460);
const tu = (f, a, ms = 30000) => new Promise((gut, schlecht) => { const j = { n: ++nr, f: f.toString(), a }, z = setTimeout(() => { offen.delete(j.n); if (liegt === j) liegt = null; schlecht(new Error('Die App antwortet nicht auf ' + j.f.slice(0, 80))); }, ms); offen.set(j.n, d => { clearTimeout(z); d.fehler ? schlecht(new Error(d.fehler + ' bei ' + j.f.slice(0, 80))) : gut(d.wert); }); if (wartet) { wartet.end(JSON.stringify(j)); wartet = null; } else liegt = j; });
const bis = async (f, a, ms = 20000) => { const ende = Date.now() + ms; let r; do { r = await tu(f, a, Math.max(3000, ende - Date.now())).catch(() => null); if (r) return r; await sleep(150); } while (Date.now() < ende); return r; }, spur = async n => sag('     Das kam an: ' + (await tu(n => (window.__finger || []).slice(-n), n).catch(() => ['nichts lesbar'])).join(' · ')), an = async (id, ms) => { const da = await bis(i => document.getElementById(i).classList.contains('on'), id, ms); if (!da) await spur(12); return da; };

/* Der Finger: Aufträge und Antworten über eine Datei */
let FD = '', hn = 0, fn = 0, hand = null, udid = '';
const finger = async (was, ms = 90000) => {
  const los = Date.now(), n = ++fn; fs.writeFileSync(FD + '.neu', n + ' ' + was); fs.renameSync(FD + '.neu', FD);
  while (Date.now() < los + ms) {
    let t = ''; try { t = fs.readFileSync(FD + '.ok', 'utf8'); } catch (e) {}
    if (t.startsWith(n + ' ')) { const s = Math.round((Date.now() - los) / 1000); if (s > 8) sag('     langsam: ' + was + ', ' + s + ' s'); return t.slice(String(n).length + 1); }
    if (!hand || hand.exitCode !== null) throw new Error('Der Finger ist weg: ' + fs.readFileSync(FD + '-log.txt', 'utf8').slice(-1500)); await sleep(60);
  } throw new Error('Der Finger antwortet nicht: ' + was);
};
/* Apples Werkzeug in Gang setzen. Jede Hand hat ihre eigene Datei: Lebt eine alte im Simulator noch, hört sie nicht mehr zu */
const neueHand = async () => {
  if (hand && hand.exitCode === null) hand.kill('SIGKILL'); FD = OUT + 'finger' + ++hn; fn = 0; for (const f of ['.ok', '']) fs.rmSync(FD + f, { force: true });
  const log = fs.openSync(FD + '-log.txt', 'w'); hand = spawn('xcodebuild', ['test-without-building', '-project', 'build-ios/finger/Finger.xcodeproj', '-scheme', 'Finger', '-destination', 'id=' + udid, '-derivedDataPath', 'build-ios/dd-finger', '-collect-test-diagnostics', 'never'], { env: { ...process.env, TEST_RUNNER_FINGER_DATEI: FD }, stdio: ['ignore', log, log] });
  const ende = Date.now() + 300000; while (!fs.existsSync(FD + '.ok')) { if (Date.now() > ende || hand.exitCode !== null) throw new Error('Der Finger startet nicht: ' + fs.readFileSync(FD + '-log.txt', 'utf8').slice(-3000)); await sleep(300); } sag('     Finger bereit');
};
/* Der überlastete Simulator verliert selten eine Berührung (2. Januar 2027, beides in einer Nacht): Einmal brach iOS sie eine Tausendstelsekunde nach dem Aufsetzen ab (touchcancel), einmal kam gar nichts in der App an.
   Die Sonde hört vor dem Spiel zu, das Spiel kann also nichts dafür, und ein Mensch tippt noch einmal. Kam der Finger normal an (touchend), zählt dieser eine Tipp, auch wenn danach nichts passiert */
const sicher = async f => { for (let i = 0; i < 3; i++) { const t = await tu(() => performance.now()); await f();
  const kam = await tu(async t => { for (let i = 0; i < 60; i++) { const l = (window.__finger || []).filter(z => /^touch/.test(z) && +z.split(' ')[1] >= Math.floor(t)).map(z => z.split(' ')[0]); if (l.includes('touchend')) return 'da'; if (l[l.length - 1] === 'touchcancel') return 'ab'; await new Promise(r => setTimeout(r, 100)); } return ''; }, t, 60000);
  if (kam === 'da') return; sag('     ' + (kam ? 'iOS hat die Berührung selbst abgebrochen' : 'Von der Berührung kam in der App nichts an') + ', noch einmal'); } };
const tipp = (s, lang) => sicher(async () => { const q = await tu(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s); await finger((lang ? 'druecken ' : 'tippen ') + q.map(Math.round).join(' ') + (lang ? ' ' + lang : '')); });   // lang: so viele Sekunden gedrückt halten
const bild = async (n, quer = true) => { try { const p = OUT + n + '.png'; await lauf('xcrun', ['simctl', 'io', udid, 'screenshot', p], 50000); const k = fs.readFileSync(p), hoch = k.readUInt32BE(16) < k.readUInt32BE(20);
  await lauf('sips', [...(quer === hoch ? ['-r', '270'] : []), '-s', 'format', 'jpeg', '-s', 'formatOptions', '45', '-Z', '820', p, '--out', OUT + n + '.jpg']); if (process.env.BILDER) fs.readFileSync(OUT + n + '.jpg').toString('base64').match(/.{1,3000}/g).forEach((z, i) => console.log(`BILD ${n} ${i} ${z}`)); } catch (e) { sag('     Bild ' + n + ' ging nicht: ' + e.message); } };

/* Gerät aussuchen, hochfahren, App und Finger hinein */
async function waehle(art) {
  const alle = Object.entries(JSON.parse(await sim('list', 'devices', 'available', '-j')).devices).filter(([k]) => /iOS/.test(k)).sort((a, b) => b[0].localeCompare(a[0], 'en', { numeric: true }));
  for (const [k, l] of alle) for (const m of art === 'ipad' ? [/^iPad \(A\d+\)/, /^iPad/] : [/^iPhone \d+$/, /^iPhone/]) { const d = l.find(x => m.test(x.name)); if (d) return { ...d, os: k.replace(/.*iOS-/, 'iOS ').replace('-', '.') }; } throw new Error('Kein Simulator gefunden');
}
async function geraet(art) {
  const d = await waehle(art); udid = d.udid; sag(`${d.name}, ${d.os}`); if (d.state === 'Shutdown') await sim('boot', udid); await lauf('xcrun', ['simctl', 'bootstatus', udid, '-b'], 600000); sag('     hochgefahren'); await sim('spawn', udid, 'killall', 'diagnosticd').catch(() => {});
  await ruhe(6, 240); await last(); await sim('install', udid, APP); await neueHand(); await start(); await last();
}
async function weg() { if (hand) { await finger('ende', 15000).catch(() => {}); for (let i = 0; i < 60 && hand.exitCode === null; i++) await sleep(250); if (hand.exitCode === null) hand.kill('SIGKILL'); hand = null; } await lauf('xcrun', ['simctl', 'shutdown', 'all'], 60000).catch(e => sag('     ' + e.message)); }
let TAKT = 50; const start = async () => { await finger('starten'); if (!await bis(() => !!window.__ac, null, 60000)) throw new Error('Die App zeigt keine Seite'); await tu(t => { __takt = t; }, TAKT); };   // TAKT: so viele Millisekunden wartet das Spiel vor jedem Bild (Sonde)
const ruhe = async (g, s) => { const e = Date.now() + s * 1000; while (os.loadavg()[0] > g && Date.now() < e) await sleep(4000); };   // warten, bis der Mac wieder Luft hat, höchstens s Sekunden
/* Ein Abschnitt. Geht darin etwas schief, startet die App neu und der nächste ist dran. Fällt nur Apples Werkzeug aus (es stürzt unter Last ab oder antwortet nicht mehr), sagt das nichts über das Spiel: Dann bekommt es eine neue Hand, und der Abschnitt fängt einmal von vorn an */
const teil = async (name, f, zweites) => {
  sag('--- ' + name); const vorher = fails; let e; try { return await f(); } catch (x) { e = x; }
  const werkzeug = /^Der Finger/.test(e.message), nochmal = werkzeug && !zweites && fails === vorher;
  if (nochmal) { sag('     Apples Werkzeug ist ausgefallen, der Abschnitt fängt von vorn an: ' + e.message.trim().split('\n').pop().slice(0, 300)); await last(); } else { ok(false, name + ', abgebrochen: ' + e.message); await bild('fehler-' + fails); if (!werkzeug) try { console.log(await finger('baum')); } catch (x) {} }
  try { if (werkzeug) { await ruhe(60, 90); await neueHand(); } await start(); } catch (x) { if (nochmal) ok(false, name + ', abgebrochen: ' + x.message); else sag('     ' + x.message.slice(0, 200)); return; }
  if (nochmal) await teil(name, f, true);
};
let zu = false; const schluss = async () => { if (zu) return; zu = true; clearTimeout(uhr); await last(); await weg(); ok(!errs.length, 'Keine Fehler auf der Seite' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : '')); console.log(fails ? `${fails} FEHLER` : 'iPhone ok'); process.exit(fails ? 1 : 0); }, uhr = setTimeout(() => { ok(false, `Nach ${MINUTEN} Minuten ist Schluss`); schluss(); }, VORAB ? 1e6 : MINUTEN * 60000);

const lage = () => tu(() => ({ v: AC.VERSION, laden: AC.LADEN, art: Capacitor.getPlatform(), b: innerWidth, h: innerHeight, d: devicePixelRatio, rand: ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(getComputedStyle(document.getElementById('safe'))['padding' + k])), schirm: [...document.querySelectorAll('.scr.on')].map(e => e.id).join(), gl: !!document.createElement('canvas').getContext('webgl2'), finger: matchMedia('(pointer:coarse)').matches, ua: navigator.userAgent, rtc: !!window.RTCPeerConnection, ort: location.href, netz: isSecureContext, apk: document.getElementById('setApk').hidden, inst: document.getElementById('installBtn').hidden }));
const bilderJeSekunde = () => tu(() => new Promise(r => { const takt = __takt; __takt = 0; setTimeout(() => { let n = 0, t0 = performance.now(), l = t0, m = 0; const z = t => { n++; m = Math.max(m, t - l); l = t; if (t - t0 < 4000) requestAnimationFrame(z); else { __takt = takt; r({ fps: Math.round(n / (t - t0) * 1000), laengstes: Math.round(m), gfx: __ac.gfx && { n: __ac.gfx.n, an: __ac.gfx.on }, karte: (() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; })() }); } }; requestAnimationFrame(z); }, 300); }), null, 40000);
/* Spielstand einrichten, auf Wunsch gleich mit einer Runde. Einfache Grafik, wenn nichts anderes verlangt ist */
const kim = o => tu(o => { __ac.setP({ name: 'Kim', trophies: 80, games: 5, mode: o.mode || 'bounty', sel: 'junkie', special: 0, own: { flora: 1, volt: 1 } }); __ac.P.seen.tut = 1; __ac.P.settings.gfx = o.gfx === undefined ? 2 : o.gfx; __ac.lvl = 1; document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); if (o.start) __ac.startOffline({}); else __ac.show('home', false); }, o);
const runde = async o => { await kim({ ...o, start: 1 }); if (!await bis(() => __ac.S && __ac.S.view.time > 4.2, null, 60000)) throw new Error('Die Runde beginnt nicht'); };
const gewonnen = () => tu(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); __ac.S.paused = false; __ac.S.view.finish({ winTeam: 0 }); __ac.step(2); __ac.S.endAt = 1; __ac.step(1); }).then(() => bis(() => document.querySelector('#result.on')));

/* Ist etwas mit diesem Namen da? Auf dem überlasteten Mac dauert das Aufgehen manchmal lange, deshalb höchstens ms lang immer wieder nachsehen */
const da = async (n, ms = 75000) => { const t0 = Date.now(); while (await finger('gibt ' + n) !== 'ja') if (Date.now() > t0 + ms) return false; const s = Math.round((Date.now() - t0) / 1000); if (s > 8) sag(`     ${n} war erst nach ${s} s da`); return true; };
/* Teilen-Menü zumachen: rechts neben das Fenster tippen (links liegt das Kameraloch), den Knopf drücken oder es nach unten wischen, wie es gerade klappt. Mit dem Menü darüber ist der kleine Mac überlastet und braucht für eine Berührung oft viele Sekunden, deshalb nach jedem Versuch länger nachsehen. Bleibt es offen, geht danach nichts mehr */
const zuMenue = async () => {
  const t0 = Date.now(), wege = ['tippen 850 200', 'schirm 850 200', 'knopf Schließen', 'ziehen 437 24 437 390 0'];
  for (let i = 0; Date.now() < t0 + 170000; i++) { const weg = wege[i % wege.length]; await finger(weg); for (let j = 0; j < 4; j++) { await sleep(2000); if (await finger('gibt ActivityListView') === 'nein') { ok(true, `Das Teilen-Menü geht wieder zu (${weg}, nach ${Math.round((Date.now() - t0) / 1000)} s)`); return; } } }
  ok(false, 'Das Teilen-Menü geht nicht zu'); console.log(await finger('baum'));
};

const TEILE = {
  async iphone() {
    await geraet('iphone');
    await teil('Start', async () => {
      const i = await lage(); console.log(JSON.stringify(i)); ok(i.v === V && i.schirm === 'home', 'App startet mit Fassung ' + V); ok(i.art === 'ios' && i.laden === 'ios', 'Das Spiel weiß, dass es die Fassung aus dem App Store ist'); ok(i.b > i.h && i.b >= 640, `Quer und bildschirmfüllend: ${i.b} × ${i.h}, Ränder ${i.rand.join('/')}`); ok(i.rtc, 'Verbindungen zu Freunden sind möglich (WebRTC)'); ok(i.gl, 'WebGL 2 ist da'); ok(i.apk && i.inst, 'Kein Link zur Android-App, kein „App installieren“');
      await sleep(1000); await bild('1-start'); await tipp('#setBtn'); ok(await an('settings'), 'Einstellungen gehen mit dem Finger auf'); await sleep(400); await bild('1b-einstellungen'); const schliess = () => tu(() => document.getElementById('settings').classList.remove('on')); await schliess(); await sleep(500);
      await tipp('#setBtn', 1); ok(await an('settings'), 'Eine Sekunde auf einen Knopf drücken löst ihn aus'); await sleep(400); await spur(3); await schliess(); await last();
    });
    await teil('Spielen mit echten Fingern', async () => {
      await runde({}); const st = await tu(() => ({ x: __ac.ui.moveHome.x, y: __ac.ui.moveHome.y, ax: __ac.ui.aimHome.x, ay: __ac.ui.aimHome.y, px: __ac.S.me.x, py: __ac.S.me.y }));
      let nach, weit = 0, wege = 0; do { wege++; await finger(`ziehen ${st.x | 0} ${st.y | 0} ${(st.x + 60) | 0} ${st.y | 0} 1.2`); nach = await tu(() => ({ x: __ac.S.me.x, y: __ac.S.me.y, ton: AC.Audio.ctx ? AC.Audio.ctx.state : 'keiner' })); weit = Math.hypot(nach.x - st.px, nach.y - st.py); } while (wege < 5 && weit <= 40);
      ok(weit > 40, `Linker Daumen läuft (${Math.round(weit)} Punkte, ${wege}× gewischt)`); ok(nach.ton === 'running', 'Ton läuft nach der ersten Berührung: ' + nach.ton);
      const vor = await tu(() => { window.__sch = 0; const f = AC.Audio.play.bind(AC.Audio); AC.Audio.play = (n, ...a) => { if (/^shot_/.test(n)) window.__sch++; return f(n, ...a); }; return __ac.S.me.ammo; }); await sicher(() => finger(`ziehen ${st.ax | 0} ${st.ay | 0} ${(st.ax - 50) | 0} ${(st.ay - 30) | 0} 0.2`)); ok(await bis(v => __ac.S.me.ammo < v || __sch > 0, vor, 8000), 'Rechter Daumen zielt und schießt');
      sag('     Bilder je Sekunde (nachgestellte Grafikkarte): ' + JSON.stringify(await bilderJeSekunde())); await bild('2-spiel'); ok(!await tu(() => !!document.fullscreenElement), 'Kein zweites Vollbild über der App'); await tipp('#pauseBtn'); ok(await an('pause'), 'Pause-Knopf'); await sleep(300); await bild('3-pause'); await tu(() => document.getElementById('resume').click()); await last();
    });
    await teil('Hintergrund: still, danach geht es dort weiter, wo man war', async () => {
      if (!await tu(() => !!__ac.S)) await runde({}); await tu(() => { const m = window.__merk = [], c = AC.Audio.ctx; document.addEventListener('visibilitychange', () => m.push('weg ' + document.hidden)); if (c) c.addEventListener('statechange', () => m.push('ton ' + c.state)); }); await finger('weg'); await sleep(5000); await finger('her'); await sleep(2500);
      const mit = await tu(() => __merk); sag('     ' + JSON.stringify(mit)); ok(mit.includes('weg true') && mit.some(x => /ton (suspended|interrupted)/.test(x)), 'Im Hintergrund ist das Spiel still'); ok(await an('pause') || await tu(() => __ac.S.paused), 'und macht Pause');
      await gewonnen(); await sleep(900); await bild('4-ergebnis'); ok(await bis(() => AC.Audio.ctx.state === 'running', null, 10000), 'Danach ist der Ton wieder da');
    });
  },
  async teilen() {   // Hier zählen nur Knöpfe und Links, deshalb malt das Spiel kaum. Mit vollem Tempo und dem Teilen-Menü darüber antworteten nicht einmal mehr die Werkzeuge von Apple
    TAKT = 500; await geraet('iphone'); await kim({});
    await teil('Teilen-Menü von iOS', async () => { await tipp('#shareBtn'); const menue = await da('ActivityListView'); await sleep(700); await bild('5-teilen'); if (!ok(menue, 'Teilen öffnet das Menü von iOS')) console.log(await finger('baum')); await zuMenue(); await ruhe(60, 150); await last(); });
    const link = async c => { await lauf('xcrun', ['simctl', 'openurl', udid, 'arenaclash://raum/' + c], 240000); await sleep(700); sag('     Nachfrage von iOS: ' + await finger('knopf Open')); }, drin = c => bis(c => document.querySelector('#friends.on') && document.getElementById('joinCode').value === c, c, 120000);   // gemessen: Ein überlasteter Mac übergibt den Link der App erst nach 26 Sekunden, am 31.12.2026 waren es wohl mehr als 30
    /* Die Seite schreibt mit, wann die App sie ruft. Geht der Link verloren, sieht man daran, wo: liegt = der Code wartet noch in der App, dann kam ihr Ruf nicht an. Ist er abgeholt, hat ihn das Spiel bekommen und nichts daraus gemacht. Keine Spur und nichts da: Schon iOS hat ihn nicht ausgeliefert */
    await teil('Einladungslink, die App läuft schon', async () => {
      await tu(() => { const m = window.__lk = [], f = window.acLink, t0 = Date.now(), z = s => m.push(((Date.now() - t0) / 1000).toFixed(1) + ' s ' + s); window.acLink = () => { z('gerufen'); return f().then(() => z('abgefragt, offen ist ' + [...document.querySelectorAll('.scr.on')].map(e => e.id))); }; for (const e of ['focus', 'blur']) addEventListener(e, () => z(e)); document.addEventListener('visibilitychange', () => z(document.hidden ? 'verdeckt' : 'zu sehen')); });
      await link('ABCDE'); if (!ok(await drin('ABCDE'), 'Einladungslink öffnet den Raum')) console.log(await finger('baum')); sag('     Weg des Links: ' + JSON.stringify(await tu(async () => ({ spur: window.__lk, liegt: (await Capacitor.nativePromise('Spiel', 'link', {})).code, verdeckt: document.hidden })).catch(e => e.message))); await sleep(600); await bild('6-link');
    });
    await teil('Einladungslink startet die App', async () => { await finger('beenden'); await sleep(800); await link('FGHJK'); await bis(() => !!window.__ac, null, 60000); ok(await drin('FGHJK'), 'Einladungslink startet die App und öffnet den Raum'); ok(await tu(() => __ac.P.name + __ac.P.trophies) === 'Kim80', 'Der Spielstand ist nach dem Neustart noch da'); });
    await teil('Sicherung: iOS hat den Speicher der Seite geleert, die App legt den Spielstand zurück', async () => {
      await start(); await kim({}); await tu(() => { __ac.P.coins = 4321; __ac.setP({ name: 'Lea' }); }); await sleep(3500); await finger('beenden'); await sleep(800); const daten = (await sim('get_app_container', udid, PKG, 'data')).trim(), web = path.join(daten, 'Library', 'WebKit'); if (!ok(daten.includes(udid) && fs.existsSync(web), 'Speicher der Seite gefunden')) return;
      fs.renameSync(web, path.join(OUT, 'WebKit-' + Date.now())); await start(); const zur = await tu(() => ({ n: __ac.P.name, c: __ac.P.coins })); ok(zur.n === 'Lea' && zur.c === 4321, 'Speicher weg: Die App holt den Spielstand aus ihrer Sicherung (' + JSON.stringify(zur) + ')');
    });
  },
  async ipad() {
    await geraet('ipad');
    await teil('iPad quer', async () => { let i = await lage(); console.log(JSON.stringify(i)); ok(i.v === V && i.schirm === 'home' && i.laden === 'ios', 'iPad: App startet'); await finger('drehen quer'); await sleep(800); i = await lage(); ok(i.b > i.h, `iPad quer: ${i.b} × ${i.h}`); await bild('7-ipad-quer'); await last(); await runde({ mode: 'gems' }); await sleep(1500); await bild('8-ipad-spiel'); ok(await gewonnen(), 'Eine Runde bis zum Ergebnis'); });
    await teil('iPad hochkant', async () => { await kim({}); await finger('drehen hoch'); await sleep(800); const i = await lage(); ok(i.b < i.h, `iPad hochkant: ${i.b} × ${i.h}`); if (ok(await tu(() => document.getElementById('rotate').style.display === 'flex'), 'Rat, das Gerät quer zu halten')) await tipp('#rotOk'); await sleep(400); await bild('9-ipad-hoch', false); await tipp('#shareBtn'); if (!ok(await da('ActivityListView'), 'iPad: Teilen-Menü (dort braucht es eine Stelle, an der es hängt)')) console.log(await finger('baum')); await sleep(500); await bild('10-ipad-teilen', false); });
  },
  async grafik() {   // 3D-Welt mit „Auto“ wie nach dem Einrichten, volles Tempo
    await geraet('iphone');
    await teil('3D-Welt', async () => { await tu(() => { __takt = 0; }); await runde({ gfx: 0 }); await sleep(2500); sag('     ' + JSON.stringify(await bilderJeSekunde())); await bild('11-3d'); ok(await tu(() => { const c = document.getElementById('gl'); return !__ac.gfx.on || c.width > 0 && getComputedStyle(c).display !== 'none'; }), 'Die Runde läuft, mit 3D-Welt oder von selbst vereinfacht'); });
    /* iOS beendet bei knappem Speicher den Teil von Safari, der zeichnet. Hier tut es der Test, und zwar nur in seinem eigenen Simulator. Danach muss es ohne Zutun weitergehen, mit allen Bildern. Fehler aus dieser Zeit stehen im Protokoll, zählen aber nicht */
    await teil('Der Zeichner von iOS stürzt mitten in der Runde ab', async () => {
      const zeichner = async () => (await lauf('ps', ['-Ao', 'pid=,comm='])).split('\n').filter(l => /Simulator.*WebKit\.GPU/.test(l)).map(l => parseInt(l)), voll = () => tu(() => {
        const v = c => { if (!c) return -1; try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return Math.round(n / d.length * 400); } catch (e) { return -2; } }, R = __ac.renderer, l = __ac.S.me._lg;   // wie viel Prozent sind bemalt?
        return { zeit: +__ac.S.view.time.toFixed(1), wand: v(R.wall), busch: v(R.bushes[0]), boden: v(R.ground), karte: v(R.mini), figur: v(l && l.c) }; });
      await tu(() => { __takt = 50; }); await runde({ gfx: 2 }); await tu(() => { __ac.S.me.hp = __ac.S.me.maxHp = 1e6; }); await bild('12-vorher'); const vor = await voll(), alt = await zeichner(), davor = errs.splice(0); sag('     ' + JSON.stringify(vor) + ', Zeichner ' + alt.join(' '));
      for (const p of alt) process.kill(p, 'SIGKILL'); await sleep(9000); const nach = await voll(), neu = await zeichner(); await bild('13-nachher'); sag('     ' + JSON.stringify(nach) + ', Zeichner ' + neu.join(' ')); if (errs.length) sag('     Dabei gemeldet: ' + [...new Set(errs)].join(' | ')); errs.splice(0, errs.length, ...davor);
      ok(alt.length > 0 && !neu.some(p => alt.includes(p)), 'Der Zeichner war wirklich weg'); ok(nach.zeit > vor.zeit + 1, `Das Spiel läuft weiter (bei ${vor.zeit} s abgestürzt, jetzt ${nach.zeit} s)`); ok(['wand', 'busch', 'boden', 'karte', 'figur'].every(k => nach[k] > 0 && nach[k] >= vor[k] * .6), 'Mauern, Büsche, Boden, Minikarte und Figuren sind wieder da');
    });
  }
};
if (VORAB) { try { const d = await waehle(NUR); await sim('boot', d.udid); console.log(`${d.name}, ${d.os} fährt hoch`); } catch (e) { console.log(e.message); } process.exit(0); }
for (const t of NUR ? [NUR] : Object.keys(TEILE)) try { await TEILE[t](); await last(); await weg(); } catch (e) { ok(false, 'Abgebrochen: ' + e.message); await last(); await bild('fehler'); await weg(); }
await schluss();
