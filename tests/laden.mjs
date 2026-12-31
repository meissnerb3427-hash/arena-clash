// Die Fassungen für Google Play und den App Store (AC.LADEN in data.js): nichts, was nach Drogen aussieht, keine fremden App-Dateien, auf dem iPhone keine Selbst-Aktualisierung,
// Namensfilter, Sicherung des Spielstands, Datenschutz-Seite. Und: Webseite und eigene APK bleiben genau, wie sie sind.   Aufruf: npm run laden
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url), { chromium, devices } = require('playwright'), start = require('./serve.cjs');
const PORT = 9850 + Math.floor(Math.random() * 45), srv = await start(PORT), br = await chromium.launch(), OUT = new URL('../test-output/laden/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const errs = [], ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; };
const PROFIL = { name: 'Kim', trophies: 900, top: 900, games: 40, sel: 'junkie', mode: 'gems', world: 'meadow', special: 0, coins: 9000, seen: { tut: 1, ur: 1, skins: 1, trick: 3 }, st: {}, ur: 1, ver: '', own: { junkie: 1, flora: 1, volt: 1, gummi: 1, glut: 1, mira: 1, frost: 1, wirbel: 1, rex: 1, schatten: 1, bumm: 1, bollwerk: 1, stachel: 1 } };
/* Seite öffnen, wie sie in der App läuft: Gerät, Kennwort im Browsernamen, Brücke zu den eingebauten Teilen (merkt sich, was gerufen wurde) */
async function auf(laden, { geraet = laden === 'ios' ? 'iPhone 13 landscape' : 'Pixel 7 landscape', app = !!laden, profil = PROFIL, q = '', ctx } = {}) {
  const d = { ...devices[geraet] }; delete d.defaultBrowserType; if (laden) d.userAgent += ' ArenaClashStore'; const c = ctx || await br.newContext({ ...d, serviceWorkers: 'block', deviceScaleFactor: 1 }), pg = await c.newPage(); pg.netz = [];
  pg.on('pageerror', e => errs.push(laden + ': ' + e.message)); pg.on('request', r => { if (!r.url().startsWith('http://localhost:' + PORT)) pg.netz.push(r.url()); }); await pg.route(u => u.hostname !== 'localhost', r => r.abort());
  await pg.addInitScript(([app, p, art]) => { window.__nat = []; window.__voll = 0; window.__offen = []; if (app) window.Capacitor = { getPlatform: () => art, nativePromise: (_, n, o) => { __nat.push([n, o]); return Promise.resolve({}); } }; Element.prototype.requestFullscreen = function () { __voll++; return Promise.resolve(); }; window.open = u => { __offen.push(String(u)); return null; };
    if (p && !localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify(p)); }, [app, profil, laden === 'ios' ? 'ios' : 'android']);
  await pg.goto(`http://localhost:${PORT}/index.html?season=none${q}`); await pg.waitForFunction(() => window.__ac, null, { timeout: 8000 }); return pg;
}
const VERBOTEN = { ios: /junkie|joint|(^|[^b])rauch|kiff|android|\bapk\b|google|play store/i, play: /junkie|joint|(^|[^b])rauch|kiff|\bapk\b|iphone|app store/i };

/* Zählt das Rosa des Lollis bei Junkie/Zottel in jedem Look und drei Blickrichtungen */
const ROSA = () => { const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d', { willReadFrequently: true }), r = []; for (let s = 0; s <= AC.SKIN_UR; s++) for (const a of [.2, 1.57, 2.6]) { g.clearRect(0, 0, 200, 200); g.save(); g.translate(100, 130); g.scale(2, 2); AC.drawBrawler(g, 'junkie', a, 0, { t: 1, noBlink: 1, skin: s }); g.restore(); const d = g.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 1] > 80 && d[i + 1] < 110 && d[i + 2] > 185 && d[i + 2] < 215) n++; r.push(n); } return r; };

try {
  const n = await auf('', { app: false, geraet: 'Pixel 7 landscape' }), sonst = await n.evaluate(ROSA);
  for (const l of ['ios', 'play']) {
    const pg = await auf(l), W = l === 'ios' ? 'App Store' : 'Google Play'; await pg.waitForTimeout(1600);
    ok(await pg.evaluate(() => AC.LADEN) === l, W + ': am Kennwort im Browsernamen erkannt');
    /* Jeden Bildschirm und jedes Fenster zeigen, alle sichtbaren Texte und Beschriftungen einsammeln */
    const texte = await pg.evaluate(async () => {
      const alle = [], P = __ac.P, warte = ms => new Promise(r => setTimeout(r, ms)), nimm = wo => { for (const z of document.body.innerText.split('\n')) if (z.trim()) alle.push(wo + ': ' + z.trim()); for (const e of document.querySelectorAll('[aria-label],[title],[placeholder]')) if (e.offsetParent) alle.push(wo + ': ' + (e.getAttribute('aria-label') || '') + ' ' + (e.title || '') + ' ' + (e.placeholder || '')); };
      const zu = () => document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on'));
      for (const s of ['home', 'modes', 'friends', 'stats', 'chests', 'maps']) { zu(); __ac.show(s, false); await warte(60); nimm(s); }
      for (const k of AC.BRAWLER_KEYS) { zu(); __ac.setP({ sel: k }); __ac.show('home', false); __ac.show('brawlers', false); await warte(20); for (const b of document.querySelectorAll('.dtabs button')) { b.click(); nimm('Brawler ' + k); } for (const b of document.querySelectorAll('#bDetail [aria-label^="Skin"]')) { b.click(); nimm('Looks ' + k); } }
      zu(); __ac.show('home', false); for (const b of ['setBtn', 'evBtn', 'taskBtn']) { const e = document.getElementById(b); if (e) { e.click(); await warte(60); nimm(b); zu(); } }
      document.getElementById('homeVer').click(); await warte(40); nimm('Neuigkeiten'); zu();
      __ac.openSettings && __ac.openSettings(); await warte(40); document.getElementById('setMove').click(); await warte(40); nimm('Umzug'); zu();
      for (const t of ['gems', 'showdown', 'ball', 'zone', 'boss', 'bounty']) for (const a of AC.dailyTasks ? [t] : []) alle.push('Modus ' + a + ': ' + AC.MODES[a].short);
      for (let d = 20800; d < 20900; d++) for (const t of AC.dailyTasks(d)) alle.push('Aufgabe: ' + t.text); for (const k in AC.TRICKS) alle.push('Trick ' + k + ': ' + AC.TRICKS[k].name + ' ' + AC.TRICKS[k].tip + ' ' + AC.TRICKS[k].txt); return alle;
    });
    const schlimm = [...new Set(texte.filter(t => VERBOTEN[l].test(t.replace(/^[^:]*: /, ''))))]; ok(texte.length > 1200 && !schlimm.length, `${W}: ${texte.length} Texte auf allen Bildschirmen gelesen, nichts Verbotenes dabei` + (schlimm.length ? '\n       ' + schlimm.slice(0, 12).join('\n       ') : ''));
    ok(texte.some(t => /Zottel/.test(t)), W + ': Junkie heißt dort Zottel'); ok(await pg.evaluate(() => ['setApk', 'installBtn'].every(i => document.getElementById(i).hidden)) && await pg.evaluate(() => getComputedStyle(document.getElementById('setInstall')).display === 'none'), W + ': kein Link zu App-Dateien, kein „App installieren“');
    /* Lolli statt Joint, in jeder Blickrichtung und in jedem Look */
    const lolli = await pg.evaluate(ROSA); ok(lolli.length === sonst.length && lolli.every((n, i) => n > sonst[i] + 8), `${W}: Lolli statt Joint, in ${lolli.length} Bildern nachgezählt (mindestens ${Math.min(...lolli.map((n, i) => n - sonst[i]))} rosa Punkte mehr)`);

    /* Eine Runde starten: Vollbild gibt es nur, wo es hingehört */
    await pg.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); __ac.setP({ sel: 'junkie', mode: 'gems' }); __ac.show('home', false); __voll = 0; }); await pg.tap('#playBtn'); await pg.waitForFunction(() => __ac.S); await pg.waitForTimeout(900); const v = await pg.evaluate(() => ({ v: __voll, m: __ac.S.me.type })); ok(l === 'ios' ? !v.v : v.v > 0, l === 'ios' ? 'App Store: Das Spiel verlangt kein eigenes Vollbild (auf dem iPad beendet es jedes Wischen nach unten)' : 'Google Play: Vollbild beim Start der Runde'); await pg.evaluate(() => { for (let i = 0; i < 260; i++) __ac.step(1); __ac.S.me.sup = 1; }); await pg.screenshot({ path: OUT + l + '-spiel.jpg', type: 'jpeg', quality: 80 });

    if (l === 'ios') {
      const n = await pg.evaluate(async () => { __nat.length = 0; AC.settings.vib = 1; const alt = navigator.vibrate; Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true }); AC.vibrate(50); AC.vibrate([20, 30, 70]); __ac.setP({ coins: 777 }); __ac.setP({ coins: 778 }); await new Promise(r => setTimeout(r, 2400)); return { n: __nat, p: localStorage.getItem('arenaclash2_profile') }; }), m = n.n.filter(x => x[0] === 'merken');
      ok(JSON.stringify(n.n.filter(x => x[0] === 'zittern').map(x => x[1].ms)) === '[50,70]', 'App Store: Vibration über die App'); ok(m.length === 1 && m[0][1].text === n.p && JSON.parse(n.p).coins === 778, 'App Store: Spielstand liegt zusätzlich bei der App, zwei Änderungen kurz hintereinander ergeben eine Sicherung');
      ok(await pg.evaluate(() => AC.Update.check()) === '' && !pg.netz.some(u => /version\.json|\.js/.test(u)), 'App Store: Das Spiel holt sich keine neue Fassung am Laden vorbei' + (pg.netz.length ? ' (Netz: ' + [...new Set(pg.netz.map(u => u.split('/')[2]))].join(', ') + ')' : ''));
    } else {
      ok(pg.netz.some(u => /version\.json/.test(u)), 'Google Play: sieht nach neuen Fassungen'); await pg.evaluate(() => { __ac.S = null; __ac.show('home', false); AC.Update.apk = '9.9.9'; document.getElementById('newsBar').hidden = false; document.getElementById('newsBar').click(); }); ok(await pg.evaluate(() => __offen[0]) === 'https://play.google.com/store/apps/details?id=de.meiss.arenaclash', 'Google Play: Braucht eine Fassung eine neue App, geht es zum Play Store');
    }

    /* Namen */
    const namen = await pg.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const f = n => { __ac.openSettings(); document.getElementById('sName').value = n; document.getElementById('setClose').click(); return __ac.P.name; }; __ac.show('home', false); return ['Mia', 'H1tl3r', 'F.u.c.k', 'Ben 7', 'Marschall'].map(f).concat(AC.mapName('Arschloch'), AC.mapName('Vulkanburg')); }); ok(JSON.stringify(namen) === JSON.stringify(['Mia', 'Mia', 'Mia', 'Ben 7', 'Marschall', '', 'Vulkanburg']), W + ': Namensfilter ' + JSON.stringify(namen));
    const ds = await pg.evaluate(() => { __ac.openSettings(); const a = document.getElementById('setDs'), r = a.getBoundingClientRect(); a.scrollIntoView(); return { u: a.href, z: a.target, h: r.height, da: !!a.offsetParent }; }); ok(ds.da && ds.u === 'https://meissnerb3427-hash.github.io/arena-clash/datenschutz.html' && ds.z === '_blank' && ds.h >= 36, W + ': Datenschutz steht in den Einstellungen'); await pg.waitForTimeout(150); await pg.screenshot({ path: OUT + l + '-einstellungen.jpg', type: 'jpeg', quality: 80 }); await pg.context().close();
  }

  /* Freund mit der normalen Fassung macht einen Raum auf und heißt unanständig: Wer aus dem Laden kommt, liest „Spieler“ */
  const c = await br.newContext({ viewport: { width: 900, height: 500 }, serviceWorkers: 'block' }), wirt = await auf('', { ctx: c, app: false, q: '&local=1', profil: { ...PROFIL, name: 'Fickfack' } }); await wirt.evaluate(() => { __ac.show('friends'); document.getElementById('createRoom').click(); }); await wirt.waitForFunction(() => __ac.L && __ac.L.code && __ac.L.players.length); const code = await wirt.evaluate(() => __ac.L.code), gast = await auf('', { ctx: c, app: false, q: '&local=1&laden=ios&raum=' + code });
  await gast.waitForFunction(() => document.querySelector('#lobby.on') && __ac.L.players.length > 1, null, { timeout: 15000 }); const wer = await gast.evaluate(() => __ac.L.players.map(p => p.name)), dort = await wirt.evaluate(() => __ac.L.players.map(p => p.name)); ok(wer[0] === 'Spieler' && dort[0] === 'Fickfack', 'Im Raum: Gast aus dem App Store liest „Spieler“, der Gastgeber mit der normalen Fassung behält seinen Namen');
  await wirt.evaluate(() => document.getElementById('lStart').click()); await gast.waitForFunction(() => __ac.S && __ac.S.view.units.length, null, { timeout: 15000 }); ok(await gast.evaluate(() => !__ac.S.view.units.some(u => /fick/i.test(u.name))), 'und in der Runde auch'); await c.close();

  /* Webseite und eigene APK: alles wie immer */
  const w = await n.evaluate(() => ({ l: AC.LADEN, n: AC.BRAWLERS.junkie.name, a: AC.BRAWLERS.junkie.atk, s: AC.SKINS.junkie[0].name, g: AC.grob('Hitler'), d: document.getElementById('setDs').getAttribute('href') })); ok(w.l === '' && w.n === 'Junkie' && /Rauchkringel/.test(w.a) && w.s === 'Weltraum-Junkie' && !w.g && w.d === 'datenschutz.html', 'Webseite und APK für Freunde: Junkie bleibt Junkie, kein Filter');

  /* Texte für die Läden: nicht zu lang, keine verbotenen Wörter, und die Zahlen stimmen noch mit dem Spiel überein */
  const tx = JSON.parse(fs.readFileSync(new URL('../tools/laden/texte.json', import.meta.url), 'utf8')), lang = tx.beschreibung.join('\n'), L = [['Play: Titel', tx.play.titel, 30], ['Play: kurz', tx.play.kurz, 80], ['Apple: Name', tx.apple.name, 30], ['Apple: Ersatzname', tx.apple.ersatzname, 30], ['Apple: Untertitel', tx.apple.untertitel, 30], ['Apple: Stichworte', tx.apple.stichworte, 100], ['Apple: Werbetext', tx.apple.werbetext, 170], ['Beschreibung', lang, 4000], ['Hinweise für die Prüfer', tx.pruefer.join('\n'), 4000]], zuLang = L.filter(([, t, n]) => !t || t.length > n);
  ok(!zuLang.length, 'Store-Texte: alle Längen passen' + zuLang.map(([n, t, m]) => ` (${n}: ${t.length} von ${m})`).join('')); const alleTexte = L.map(x => x[1]).join('\n'), boese = alleTexte.match(/\b(junkie|joint|rauch|droge|weed|smok|android|google|play store|brawl stars|supercell)/i); ok(!boese, 'Store-Texte: nichts, was dort nicht hingehört' + (boese ? ' (' + boese[0] + ')' : ''));
  const zahl = await n.evaluate(() => ({ b: Object.keys(AC.BRAWLERS).length, frei: Object.values(AC.BRAWLERS).filter(b => !b.way && !b.unlock).length, m: Object.keys(AC.MODES).filter(k => k !== 'training').length, w: AC.THEME_KEYS.length, g: AC.MODES.gems.goal, e: AC.EMOTES.length, t: AC.dailyTasks(AC.dayNo ? AC.dayNo() : 20818).length }));
  ok(zahl.b === 22 && zahl.frei === 4 && zahl.m === 6 && zahl.w === 6 && zahl.e === 8 && zahl.t === 3 && /22 Brawler/.test(tx.play.kurz.replace('verrückte ', '')) && /Vier hast du sofort/.test(lang) && /SECHS MODI/.test(lang) && /SECHS WELTEN/.test(lang) && /zehn Edelsteine/.test(lang), 'Store-Texte: Die Zahlen stimmen noch ' + JSON.stringify(zahl));

  /* Die Datenschutz-Seite */
  for (const [b, h] of [[320, 568], [390, 844], [1280, 720]]) { await n.setViewportSize({ width: b, height: h }); await n.goto(`http://localhost:${PORT}/datenschutz.html`); const s = await n.evaluate(() => ({ breit: document.documentElement.scrollWidth - innerWidth, h: [...document.querySelectorAll('h1')].map(e => e.textContent), anker: [...document.querySelectorAll('a[href^="#"]')].every(a => document.querySelector(a.getAttribute('href'))), t: document.body.innerText })); ok(s.breit <= 0 && s.h.join() === 'Datenschutz,Privacy' && s.anker && !/@/.test(s.t), `Datenschutz-Seite auf ${b}×${h}: passt, Deutsch und Englisch, keine E-Mail-Adresse`); if (b === 390) await n.screenshot({ path: OUT + 'datenschutz.jpg', type: 'jpeg', quality: 80 }); }
} catch (e) { fails++; console.log('ABBRUCH ' + (e.stack || e)); }
ok(!errs.length, 'Keine Fehler auf der Seite' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 5).join(' | ') : ''));
await br.close(); srv.close(); console.log(fails ? fails + ' FEHLER' : 'Store-Fassung ok'); process.exit(fails ? 1 : 0);
