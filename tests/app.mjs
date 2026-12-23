// Startet die fertige Android-App auf einem echten Android und prüft, was sich am Computer nur nachstellen lässt: Start, Finger, Zurück-Taste, Teilen-Menü, Einladungslink, Selbst-Aktualisierung.
// Läuft bei GitHub im Emulator, bevor die App veröffentlicht wird (.github/workflows/android.yml). Aufruf: node tests/app.mjs ArenaClash.apk   (braucht adb und ein Gerät)
// Bilder in test-output/app/, mit BILDER=1 zusätzlich klein im Protokoll (Zeilen „BILD name teil base64“).
import { createRequire } from 'module';
import fs from 'fs';
import { execFileSync } from 'child_process';
import { HOME, V, fassung, gib } from './fassung.mjs';
const require = createRequire(import.meta.url), { _android } = require('playwright'), PKG = 'de.meiss.arenaclash', OUT = 'test-output/app/', apk = process.argv[2] || 'ArenaClash.apk'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const errs = [], ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; }, sleep = ms => new Promise(r => setTimeout(r, ms));
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 27, timeout: 120000 }), sh = c => adb('shell', c).toString().trim();
const oben = () => (sh('dumpsys activity activities').match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[=:].*/) || [''])[0], bis = async (f, ms = 8000) => { const end = Date.now() + ms; let r; while (!(r = await f()) && Date.now() < end) await sleep(200); return r; };
/* Foto vom ganzen Bildschirm, samt allem, was Android darüber zeigt */
const bild = n => { try { const p = OUT + n + '.png'; fs.writeFileSync(p, adb('exec-out', 'screencap', '-p')); execFileSync('python3', ['-c', `from PIL import Image\ni=Image.open('${p}').convert('RGB');i.thumbnail((760,760));i.save('${OUT + n}.jpg',quality=52)`]); if (process.env.BILDER) fs.readFileSync(OUT + n + '.jpg').toString('base64').match(/.{1,3000}/g).forEach((z, i) => console.log(`BILD ${n} ${i} ${z}`)); } catch (e) { console.log('Bild ' + n + ' ging nicht: ' + e.message.split('\n')[0]); } };
const starten = (...a) => sh(['am start -W', ...(a.length ? a : ['-n ' + PKG + '/.MainActivity'])].join(' '));
let dev; const seite = async () => { const w = await bis(() => { let id = ''; try { id = sh('pidof ' + PKG); } catch (e) {} return dev.webViews().find(w => String(w.pid()) === id); }, 60000); if (!w) throw new Error('Die App zeigt keine Seite'); const p = await w.page(); p.on('pageerror', e => errs.push(e.message)); await p.waitForFunction(() => window.__ac, null, { timeout: 60000 }); return p; };
const an = (p, id) => p.evaluate(i => document.getElementById(i).classList.contains('on'), id), warte = (p, f, a, ms = 9000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);

try {
  sh('cmd connectivity airplane-mode enable'); sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0'); adb('logcat', '-c');   // ohne Internet: Hier zählt nur diese App-Datei, nicht der Stand auf der Seite
  console.log(adb('install', '-r', apk).toString().trim()); const t0 = Date.now(); starten(); [dev] = await _android.devices(); let pg = await seite();
  const info = await pg.evaluate(() => ({ v: AC.VERSION, app: window.acApp, chrome: (/Chrome\/([\d.]+)/.exec(navigator.userAgent) || [])[1], groesse: innerWidth + '×' + innerHeight, dichte: devicePixelRatio, rand: getComputedStyle(document.getElementById('safe')).padding, schirm: [...document.querySelectorAll('.scr.on')].map(e => e.id).join() })); console.log(`Android ${sh('getprop ro.build.version.release')}, ${JSON.stringify(info)}, bereit nach ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  ok(info.v === V && info.app === V && info.schirm === 'home', `App startet mit Fassung ${V}`); ok(new RegExp('versionName=' + V.replace(/\./g, '\\.')).test(sh('dumpsys package ' + PKG)), 'Android zeigt dieselbe Versionsnummer'); ok(/android.permission.VIBRATE: granted=true/.test(sh('dumpsys package ' + PKG)) && await pg.evaluate(() => navigator.vibrate(20)), 'Vibration ist erlaubt'); await sleep(1500); bild('1-start');

  /* Spielen mit echten Berührungen */
  await pg.evaluate(() => { __ac.setP({ name: 'Kim', trophies: 80, games: 5, mode: 'bounty', sel: 'junkie', special: 0 }); __ac.P.seen.tut = 1; __ac.P.settings.lvl = 1; __ac.startOffline({}); }); await warte(pg, () => __ac.S && __ac.S.view.time > 4.2, null, 40000);
  const st = await pg.evaluate(() => ({ x: __ac.ui.moveHome.x, y: __ac.ui.moveHome.y, d: devicePixelRatio, ax: __ac.ui.aimHome.x, ay: __ac.ui.aimHome.y, px: __ac.S.me.x, py: __ac.S.me.y, ton: AC.Audio.ctx ? AC.Audio.ctx.state : 'keiner' })), P = (x, y) => Math.round(x * st.d) + ' ' + Math.round(y * st.d);
  sh(`input touchscreen swipe ${P(st.x, st.y)} ${P(st.x + 60, st.y)} 1600`); const nach = await pg.evaluate(() => ({ x: __ac.S.me.x, y: __ac.S.me.y, ton: AC.Audio.ctx ? AC.Audio.ctx.state : 'keiner' })); ok(Math.hypot(nach.x - st.px, nach.y - st.py) > 40, `Linker Daumen läuft (${Math.round(Math.hypot(nach.x - st.px, nach.y - st.py))} Punkte)`); ok(nach.ton === 'running', 'Ton läuft (beim Start ' + st.ton + ')');
  await pg.evaluate(() => { window.__n = 0; const r = () => { window.__n++; requestAnimationFrame(r); }; r(); }); await sleep(3000); console.log('Bilder je Sekunde im Emulator (ohne Grafikkarte): ' + Math.round(await pg.evaluate(() => __n) / 3)); bild('2-spiel');

  /* Zurück-Taste */
  sh('input keyevent KEYCODE_BACK'); ok(await warte(pg, () => document.getElementById('pause').classList.contains('on') && __ac.S.paused), 'Zurück-Taste im Spiel: Pause'); bild('3-pause'); sh('input keyevent KEYCODE_BACK'); ok(await warte(pg, () => !document.getElementById('pause').classList.contains('on') && !__ac.S.paused), 'Noch einmal: weiterspielen');
  await pg.evaluate(() => { __ac.S.view.finish({ winTeam: 0 }); __ac.step(2); __ac.S.endAt = 1; __ac.step(1); }); await warte(pg, () => document.querySelector('#result.on')); await sleep(900); bild('4-ergebnis'); sh('input keyevent KEYCODE_BACK'); ok(await warte(pg, () => document.querySelector('#home.on')), 'Beim Ergebnis: ins Menü');
  await pg.evaluate(() => { window.__merk = 7; }); sh('input keyevent KEYCODE_BACK'); ok(await bis(() => !oben().includes(PKG)), 'Auf dem Startbildschirm: App geht in den Hintergrund'); starten(); ok(await bis(() => oben().includes(PKG)) && await pg.evaluate(() => window.__merk) === 7, 'Und macht danach dort weiter, wo sie war');

  /* Teilen-Menü */
  await pg.evaluate(() => document.getElementById('shareBtn').click()); ok(await bis(() => /[Cc]hooser|[Rr]esolver/.test(oben())), 'Teilen öffnet das Menü von Android: ' + (oben().match(/ ([\w.]+\/[\w.]+)/) || [])[1]); await sleep(1200); bild('5-teilen'); sh('input keyevent KEYCODE_BACK'); await bis(() => oben().includes(PKG));

  /* Einladungslink: App läuft schon, danach ganz neu gestartet */
  const link = c => starten('-a android.intent.action.VIEW', '-c android.intent.category.BROWSABLE', `-d arenaclash://raum/${c}`), drin = c => warte(pg, c => document.querySelector('#friends.on') && document.getElementById('joinCode').value === c && document.getElementById('fStatus').textContent.length > 5, c);
  link('ABCDE'); ok(await drin('ABCDE'), 'Einladungslink öffnet den Raum, wenn die App schon läuft'); bild('6-link'); sh('am force-stop ' + PKG); await sleep(800); link('FGHJK'); pg = await seite(); ok(await drin('FGHJK'), 'Einladungslink startet die App und öffnet den Raum'); ok((await pg.evaluate(() => __ac.P.name + __ac.P.trophies)).startsWith('Kim8'), 'Der Spielstand ist nach dem Neustart noch da');

  /* Selbst-Aktualisierung: Die Seite hat eine neuere Fassung */
  sh('am force-stop ' + PKG); await sleep(800); starten(); pg = await seite(); await pg.route(HOME + '**', r => gib(r, neu)); const neu = fassung('90.1.0'); await pg.evaluate(() => AC.Update.check()); const fertig = await pg.evaluate(() => AC.Update.ready); await pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }); await sleep(500);
  if (await pg.evaluate(() => AC.VERSION) === V) await pg.evaluate(() => document.getElementById('newsBar').click()); ok(fertig === '90.1.0' && await warte(pg, () => window.AC && AC.VERSION === '90.1.0' && window.__ac, null, 20000), 'Neue Fassung geladen und gestartet'); await sleep(1500); bild('7-neue-fassung');
  sh('am force-stop ' + PKG); await sleep(800); starten(); pg = await seite(); const s = await pg.evaluate(() => ({ v: AC.VERSION, app: window.acApp, start: performance.now(), name: __ac.P.name })); ok(s.v === '90.1.0' && s.app === V && s.name === 'Kim', `Nach dem Schließen startet die App ohne Internet gleich mit der neuen Fassung (${(s.start / 1000).toFixed(1)} s)`);
  await pg.evaluate(() => { __ac.startOffline({}); }); ok(await warte(pg, () => __ac.S && __ac.S.view.time > 1, null, 20000), 'Darin läuft eine Runde'); bild('8-runde');
} catch (e) { fails++; console.log('ABBRUCH ' + (e.stack || e)); bild('fehler'); }
const log = adb('logcat', '-d').toString().split('\n'), boese = log.filter(z => /FATAL EXCEPTION|AndroidRuntime.*(Exception|Error)|Uncaught|ANR in de\.meiss/.test(z)); ok(!boese.length, 'Keine Abstürze im Protokoll von Android'); if (boese.length) console.log(boese.slice(0, 12).join('\n')); fs.writeFileSync(OUT + 'logcat.txt', log.join('\n'));
if (errs.length) { fails++; console.log('Fehler im Spiel:', errs.slice(0, 6)); }
console.log(fails ? fails + ' FEHLER' : 'App-Test ok'); process.exit(fails ? 1 : 0);
