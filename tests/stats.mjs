// Statistik und Ränge im Browser: neuer Spieler, alter Speicherstand (Neuigkeit nach dem Update), Runde spielen, Aufstieg mit Belohnung, Rang-Looks,
// Tastatur (Fokus in Fenstern), und im Raum sehen beide den Rang des anderen. Dazu: Passt alles auf zehn Bildschirme?
// Aufruf: npm run stats   (Bilder in test-output/stats/)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const start = require('./serve.cjs');
const OUT = 'test-output/stats/'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9600 + Math.floor(Math.random() * 50), srv = await start(PORT), browser = await chromium.launch(), errs = [];
let fails = 0; const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FEHL ') + msg); if (!cond) fails++; };
const open = async (ctx, q, prof) => {
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('Seitenfehler: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  if (prof) await pg.addInitScript(p => { if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify(p)); }, prof);
  await pg.goto(`http://127.0.0.1:${PORT}/index.html${q}`); await pg.waitForFunction(() => window.__ac && document.querySelector('#home.on')); return pg;
};
const P = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('arenaclash2_profile'))), txt = (pg, s) => pg.textContent(s), vis = (pg, s) => pg.isVisible(s), scr = pg => pg.evaluate(() => (document.querySelector('.scr.on') || {}).id);
/* Runde sofort beenden: win = eigenes Team gewinnt, k = Besiegte */
const end = async (pg, win, k = 3) => { await pg.evaluate(([win, k]) => { const A = window.__ac, v = A.S.view, me = A.S.me; Object.assign(me, { kills: k, deaths: 2, dmgDone: 9400, supN: 3, gemN: 4 }); v.finish({ winTeam: win ? me.team : 1 - me.team }); A.step(2); A.S.endAt = 1; A.step(1); }, [win, k]); await pg.waitForSelector('#result.on'); };
const focus = pg => pg.evaluate(() => document.activeElement.id || document.activeElement.className || document.activeElement.tagName);
const full = { name: 'Testspieler', trophies: 412, coins: 1240, bt: { funke: 120, junkie: 90 }, sel: 'junkie', mode: 'gems', games: 143, wins: 81, seen: { tut: 1, skins: 1, stats: 1 }, boss: { 1: 83, 2: 95, 3: 121 }, giftY: 2099, settings: { lvl: 4 }, own: { flora: 1, volt: 1, gummi: 1, glut: 1, frost: 1, rex: 1, mira: 1, wirbel: 1 }, lv: { junkie: 3 },
  st: { k: 731, d: 402, dmg: 1200000, sup: 512, best: 37, sec: 17460, run: 3, runMax: 9, kMax: 11, b: { funke: { p: 1620, n: 60, w: 38 }, junkie: { p: 236, n: 22, w: 12 }, nova: { p: 640, n: 31, w: 17 }, rex: { p: 31, n: 3, w: 1 } }, m: { showdown: { n: 50, w: 12 }, gems: { n: 41, w: 30 }, ball: { n: 18, w: 15 } } } };

await Promise.all([
  /* ===== 1) Neuer Spieler: leer, aber verständlich ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await open(ctx, '?season=none'); await pg.waitForTimeout(900);
    ok(!(await vis(pg, '#rankNew')), 'Neuer Spieler bekommt keine Meldung über alte Runden'); ok(/Neuling.*0 \/ 30/.test(await txt(pg, '#rankHome')), 'Startbildschirm: Neuling 0 / 30'); ok(await vis(pg, '#statTag'), 'Hinweis NEU an den Trophäen');
    await pg.click('#statBtn'); ok(await scr(pg) === 'stats', 'Antippen der Trophäen öffnet die Statistik'); await pg.waitForTimeout(150); await pg.screenshot({ path: OUT + '1-leer.png' });
    ok((await pg.locator('#stModes .mt').allTextContents()).every(t => /noch nicht gespielt/.test(t)) && await pg.locator('#stModes .mt').count() === 6, 'Sechs Modi, alle noch nicht gespielt'); ok(!/NaN|undefined|Infinity/.test(await txt(pg, '#stats')), 'Keine Unsinns-Zahlen bei null Runden'); ok(!(await vis(pg, '#stOld')), 'Kein Hinweis auf alte Fassungen');
    ok(await pg.locator('#stRanks .rrow').count() === 3 || await pg.locator('#stRanks .rrow').count() > 0, 'Freie Brawler stehen in der Rangliste'); await pg.keyboard.press('Escape'); ok(await scr(pg) === 'home' && !(await vis(pg, '#statTag')), 'Escape geht zurück, Hinweis NEU ist weg');
    await pg.click('#rankHome'); ok(await scr(pg) === 'stats', 'Auch der Rang unter der Figur öffnet sie'); await pg.locator('#stRanks .rrow').nth(1).click(); ok(await scr(pg) === 'brawlers', 'Antippen eines Brawlers zeigt ihn'); await pg.click('#brawlers [data-back]'); ok(await scr(pg) === 'stats', 'ZURÜCK führt wieder zur Statistik'); await ctx.close();
  })(),
  /* ===== 2) Alter Speicherstand: einmal erzählen, Münzen nur einmal ===== */
  (async () => {
    const { st, own, lv, ...old } = full, ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), pg = await open(ctx, '?season=none', old); await pg.waitForSelector('#rankNew.on'); await pg.waitForTimeout(150); await pg.screenshot({ path: OUT + '2-neuigkeit.png' });
    let p = await P(pg); ok(p.coins > 1240 && p.st.b.funke.p > 250 && !p.st.news, 'Alter Speicherstand: Zunder startet mit ' + p.st.b.funke.p + ' Punkten, +' + (p.coins - 1240) + ' Münzen'); const c = p.coins;
    await pg.tap('#rnStats'); ok(await scr(pg) === 'stats' && await vis(pg, '#stOld'), 'STATISTIK öffnet die Seite, mit Hinweis ab wann gezählt wird'); await pg.reload(); await pg.waitForFunction(() => window.__ac); await pg.waitForTimeout(1000); p = await P(pg); ok(!(await vis(pg, '#rankNew')) && p.coins === c, 'Nach dem Neuladen nicht noch einmal'); await ctx.close();
  })(),
  /* ===== 3) Runden spielen: Punkte, Aufstieg, Look anziehen, Serie ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await open(ctx, '?season=none', full); let p0 = await P(pg);
    await pg.click('#toBrawlers'); await pg.click('#bdetail .skins button[data-i="4"]'); ok(await txt(pg, '#bdetail .brow .btn') === 'AB RANG GOLD' && await pg.isDisabled('#bdetail .brow .btn') && /noch 14 Punkte/.test(await txt(pg, '#bdetail .sname')), 'Sternen-Look vor Gold: ansehen ja, tragen nein, fehlende Punkte stehen da'); await pg.screenshot({ path: OUT + '3-look.png' }); await pg.keyboard.press('Escape');
    await pg.evaluate(() => { __ac.P.st.b.junkie.p = 150; }); await pg.click('#playBtn'); await pg.waitForFunction(() => __ac.S); ok(await pg.evaluate(() => __ac.S.me.rk === 2 && __ac.S.view.units.every(u => !u.isBot || !u.rk)), 'Im Spiel: eigener Rang am Namen, Bots ohne'); await end(pg, true); let p = await P(pg), t = await txt(pg, '#rTasks .rk');
    ok(p.st.b.junkie.p > 150 && t.includes('+' + (p.st.b.junkie.p - 150)) && t.includes(p.st.b.junkie.p + ' / 250'), 'Ergebnis zeigt die Rangpunkte: ' + t); ok(p.st.run === 4 && p.st.m.gems.n === 42 && p.st.m.gems.w === 31 && p.st.b.junkie.n === 23 && p.st.k === p0.st.k + 3 && p.games === 144, 'Statistik zählt die Runde mit'); await pg.waitForTimeout(1700); ok(!(await vis(pg, '#rankUp')), 'Ohne Aufstieg kein Fenster');
    // Aufstieg auf Gold: NOCHMAL sofort gedrückt, das Fenster kommt trotzdem zuerst. Nach 1,5 s geht es von selbst auf, auf einem vollen Rechner vor dem Tastendruck. Deshalb wartet es hier länger
    await pg.evaluate(() => { __ac.P.st.b.junkie.p = 245; const f = window.__uhr = window.setTimeout; window.setTimeout = (g, ms, ...a) => f(g, ms === 1500 ? 60000 : ms, ...a); }); await pg.click('#rAgain'); await pg.waitForFunction(() => __ac.S); await end(pg, false, 5); ok(/Rang Gold!/.test(await txt(pg, '#rTasks .rk')), 'Auch eine Niederlage bringt den Aufstieg'); await pg.keyboard.press('Tab'); await pg.focus('#rAgain'); await pg.keyboard.press('Enter'); ok(await vis(pg, '#rankUp') && !(await pg.evaluate(() => __ac.S)), 'NOCHMAL sofort gedrückt: erst kommt das Aufstiegs-Fenster'); await pg.evaluate(() => { window.setTimeout = window.__uhr; }); await pg.waitForTimeout(350); await pg.screenshot({ path: OUT + '4-aufstieg.png' });
    ok(await focus(pg) === 'ruWear' && await pg.evaluate(() => document.getElementById('result').inert), 'Tastatur-Fokus liegt im Fenster, dahinter ist nichts erreichbar'); await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); ok(await pg.evaluate(() => { const e = document.activeElement; return e === document.body || !!e.closest('#rankUp'); }), 'Tab verlässt das Fenster nicht'); await pg.click('#ruWear');
    ok(!(await vis(pg, '#rankUp')) && await pg.evaluate(() => !!__ac.S && __ac.S.me.skin === 4 && __ac.S.me.rk === 3 && !document.getElementById('pauseBtn').inert), 'ANZIEHEN: Sternen-Look sitzt, danach startet die Runde'); p = await P(pg); ok(p.st.run === 0 && p.skin.junkie === 4, 'Niederlage beendet die Siegesserie'); await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '5-spiel.png' });
    // Aufgeben beendet die Serie, Aufstieg mit Münzen öffnet sich von selbst
    await pg.evaluate(() => { __ac.P.st.run = 5; }); await pg.keyboard.press('Escape'); ok(await focus(pg) === 'resume', 'Pause: Fokus auf WEITER SPIELEN'); await pg.click('#quit'); ok(await focus(pg) === 'cNo', 'Sicherheitsfrage: Fokus auf NEIN, nicht auf JA'); await pg.click('#cYes'); await pg.waitForSelector('#home.on'); ok((await P(pg)).st.run === 0, 'Aufgeben beendet die Siegesserie');
    await pg.evaluate(() => { __ac.P.st.b.junkie.p = 495; __ac.P.mode = 'showdown'; }); const c = (await P(pg)).coins; await pg.click('#playBtn'); await pg.waitForFunction(() => __ac.S); await end(pg, true); await pg.waitForSelector('#rankUp.on', { timeout: 4000 }); ok(/Rang Platin/.test(await txt(pg, '#ruTitle')) && /\+100/.test(await txt(pg, '#ruTxt')) && !(await vis(pg, '#ruWear')), 'Aufstieg auf Platin: Fenster kommt von selbst, +100 Münzen'); ok((await P(pg)).coins >= c + 100, 'Münzen sind gutgeschrieben'); await pg.keyboard.press('Escape'); ok(!(await vis(pg, '#rankUp')) && await scr(pg) === 'result', 'Escape schließt es, das Ergebnis bleibt stehen');
    await pg.click('#rNext'); await pg.click('#setBtn'); ok(await pg.evaluate(() => document.activeElement.tagName !== 'INPUT'), 'Einstellungen: Handy-Tastatur klappt nicht von selbst auf'); await ctx.close();
  })(),
  /* ===== 4) Mit Freunden: Ränge in Lobby und Spiel, neuer Rang kommt an ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 } }), q = '?local=1&season=none', set = (pg, name, sel, p) => pg.evaluate(([name, sel, p]) => { Object.assign(__ac.P, { name, sel, mode: 'gems', trophies: 900, own: Object.fromEntries(AC.BRAWLER_KEYS.map(k => [k, 1])) }); __ac.P.st.b[sel] = { p, n: 1, w: 1 }; }, [name, sel, p]);
    const a = await open(ctx, q); await set(a, 'Anna', 'funke', 1700); await a.click('#toFriends'); await a.fill('#fName', 'Anna'); await a.click('#createRoom'); await a.waitForSelector('#lobby.on'); const code = await txt(a, '#lCode'); const b = await open(ctx, q); await set(b, 'Ben', 'mira', 495); await b.click('#toFriends'); await b.fill('#fName', 'Ben'); await b.fill('#joinCode', code); await b.click('#joinRoom'); await b.waitForSelector('#lobby.on'); await a.waitForFunction(() => __ac.L.players.length === 2);
    const rk = pg => pg.evaluate(() => __ac.L.players.map(p => p.name + p.rk).join(' ')); ok(await rk(a) === 'Anna6 Ben3' && await rk(b) === 'Anna6 Ben3', 'Lobby: beide sehen beide Ränge'); const karte = a.locator('#plist .pl', { hasText: 'Ben' }); ok(/Hexlinde, Level \d+, Gold/.test(await karte.getAttribute('aria-label')), 'Vorlesehilfen sagen den Rang als Wort'); await a.bringToFront(); await karte.click(); ok(/Hexlinde[^]*Gold/.test(await txt(a, '#maSub')), 'Auf der Karte steht er auch als Wort da, nicht nur als Bild'); await a.click('#maOk');
    await a.click('#lStart'); await b.waitForFunction(() => __ac.S); ok(await b.evaluate(() => __ac.S.view.units.map(u => u.rk).join('') === '630000'), 'Im Spiel sieht der Gast alle Ränge'); await a.waitForTimeout(300);
    await a.evaluate(() => { const S = __ac.S, v = S.view; v.units.find(u => u.name === 'Ben').kills = 6; v.finish({ winTeam: 0 }); }); await b.waitForSelector('#rankUp.on', { timeout: 15000 }); ok(/Platin/.test(await txt(b, '#ruTitle')), 'Aufstieg als Gast'); await a.waitForFunction(() => __ac.L.players[1].rk === 4, null, { timeout: 4000 }); ok(true, 'Der neue Rang kommt beim Gastgeber an');
    await a.waitForSelector('#result.on'); await a.click('#rNext'); await a.click('#lStart'); await b.waitForFunction(() => __ac.S); ok(await b.evaluate(() => !document.querySelector('.modal.on') && !document.getElementById('emoBtn').inert && __ac.S.me.rk === 4), 'Startet der Gastgeber, geht das Fenster beim Gast zu'); await ctx.close();
  })(),
  /* ===== 5) Passt alles auf den Bildschirm? ===== */
  ...[[320, 568], [360, 740], [390, 844], [568, 320], [640, 360], [740, 304], [844, 390], [768, 1024], [1024, 600], [1280, 720]].map(async ([W, H], n) => {
    await new Promise(r => setTimeout(r, 1500 + n * 500)); const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: W < 900, isMobile: W < 900 }), pg = await open(ctx, '?season=none', full), nm = W + '×' + H, bad = [];
    await pg.evaluate(() => { const b = document.querySelector('#rotate button'); if (b) b.click(); });
    const chk = (what, sel) => pg.evaluate(([what, sel]) => { const l = []; for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (!r.width) continue; if (r.left < -.5 || r.right > innerWidth + .5 || r.top < -.5 || r.bottom > innerHeight + .5) l.push(what + ': ' + (e.id || e.className || e.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); } return l; }, [what, sel]).then(l => bad.push(...l));
    await pg.waitForTimeout(120); await chk('Start', '#home button:not([hidden]),#home .pill'); await pg.evaluate(() => __ac.show('stats')); await pg.waitForTimeout(80);
    bad.push(...await pg.evaluate(() => { const s = document.getElementById('stats'), l = []; for (const e of s.querySelectorAll('.tile,.card,.rrow,.mt,.ld,.rn,.rv,.mn')) { const r = e.getBoundingClientRect(); if (r.left < -.5 || r.right > innerWidth + .5) l.push('Statistik: ' + e.className); if (e.scrollWidth > e.clientWidth + 1 && e.matches('.tile,.rn,.rv')) l.push('abgeschnitten: ' + e.textContent); } return l; })); await pg.screenshot({ path: OUT + `6-statistik-${W}x${H}.png` });
    await pg.evaluate(() => { __ac.show('home', false); __ac.P.st.b.junkie.p = 200; __ac.P.day = null; __ac.P.mix = 1; __ac.startOffline(); });   // mix: der höhere Knopf mit dem nächsten Modus
    await end(pg, true); await pg.waitForTimeout(250); await chk('Ergebnis', '#rAgain,#rNext,#rTitle,#rTable,#rTasks>*'); await pg.screenshot({ path: OUT + `7-ergebnis-${W}x${H}.png` });
    await pg.evaluate(() => { __ac.P.st.b.junkie.p = 248; __ac.startOffline(); }); await end(pg, true); await pg.waitForSelector('#rankUp.on'); await chk('Aufstieg', '#rankUp .box,#rankUp .btn:not([hidden]),#ruTitle,#ruBadge'); ok(!bad.length, nm + ': Start, Statistik, Ergebnis und Aufstieg passen' + (bad.length ? ' – ' + bad.slice(0, 5).join(' | ') : '')); await ctx.close();
  })
]);
ok(!errs.length, 'Keine Fehler in der Konsole' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 5).join(' | ') : ''));
await browser.close(); srv.close(); console.log(fails ? fails + ' FEHLER' : 'Statistik-Test ok'); process.exit(fails ? 1 : 0);
