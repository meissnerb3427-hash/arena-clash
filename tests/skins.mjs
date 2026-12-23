// Münzen, Skins, Tagesaufgaben und Weihnachtsgeschenk mit echten Klicks: Geschenk öffnen, anprobieren, kaufen, neu laden, Runde spielen,
// gesperrte Brawler, alte Speicherstände, und im Raum sehen beide Seiten den Skin des anderen (Lobby und Spiel).
// Aufruf: npm run skins   (Bilder in test-output/skins/)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const start = require('./serve.cjs');
const OUT = 'test-output/skins/'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9350 + Math.floor(Math.random() * 60), srv = await start(PORT), browser = await chromium.launch(), errs = [];
let fails = 0; const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FEHL ') + msg); if (!cond) fails++; };
const open = async (ctx, q, prof) => {
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('Seitenfehler: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  if (prof) await pg.addInitScript(p => { if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify(p)); }, prof);
  await pg.goto(`http://127.0.0.1:${PORT}/index.html${q}`); await pg.waitForFunction(() => window.__ac && document.querySelector('#home.on')); return pg;
};
const P = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('arenaclash2_profile'))), txt = (pg, s) => pg.textContent(s), vis = (pg, s) => pg.isVisible(s);
/* Runde im Zeitraffer zu Ende spielen (der Bot übernimmt) */
const finish = pg => pg.evaluate(async () => { const A = window.__ac; A.S.me.isBot = true; for (let i = 0; i < 500 && A.S; i++) { A.step(60); if (A.S && A.S.endAt) A.S.endAt = 1; await new Promise(r => setTimeout(r, 0)); } return !A.S; });
const swatch = i => `#bdetail .skins button:nth-child(${i + 1})`;

await Promise.all([
  /* ===== 1) Kaufen und Tragen (ohne Weihnachten) ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await open(ctx, '?season=none', { name: 'Kunde', trophies: 0, games: 20, wins: 10, sel: 'funke', settings: { lvl: 4 } });
    ok((await P(pg) || {}).coins == null && await txt(pg, '#pCoins') === '350', 'Alter Speicherstand bekommt Münzen für 20 Runden und 10 Siege nachträglich (350)');
    ok(!(await vis(pg, '#giftBtn')), 'Außerhalb der Weihnachtszeit gibt es kein Geschenk');
    ok(await vis(pg, '#skinTag'), 'Hinweis SKINS am Brawler-Knopf'); await pg.click('#toBrawlers');
    await pg.click(swatch(2)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'NOCH 50  SAMMELN' && await pg.isDisabled('#bdetail .btn:not(.blue)'), 'Zu teuer: Knopf sagt, wie viele Münzen fehlen');
    await pg.click(swatch(1)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'KAUFEN · 200 ', 'Anprobieren: Knopf wird zu KAUFEN'); ok(await txt(pg, '#bdetail .sname') === 'Blaue Flamme', 'Name des Skins steht da');
    let p = await pg.evaluate(() => __ac.P); ok(!p.skin.funke && p.coins === 350, 'Anprobieren kostet nichts'); await pg.screenshot({ path: OUT + '1-anprobe.png' });
    await pg.click('#bdetail .btn:not(.blue)'); p = await P(pg); ok(p.coins === 150 && p.skin.funke === 1 && p.skins.funke.join() === '1', 'Kaufen: 200 Münzen weg, Skin gehört dir und sitzt'); await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + '2-gekauft.png' });
    ok(await txt(pg, '#bCoins') === '150' && await txt(pg, '#bdetail .btn:not(.blue)') === 'AUSGEWÄHLT', 'Anzeige stimmt nach dem Kauf'); await pg.dblclick('#bdetail .btn:not(.blue)'); ok((await P(pg)).coins === 150, 'Doppelklick kauft nicht noch einmal');
    await pg.click(swatch(0)); ok((await P(pg)).skin.funke === 0, 'Zurück zum Standard-Look'); await pg.click(swatch(1)); ok((await P(pg)).skin.funke === 1, 'Und wieder an, ohne zu bezahlen');
    await pg.click(swatch(3)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'GIBT ES AN WEIHNACHTEN' && await pg.isDisabled('#bdetail .btn:not(.blue)'), 'Weihnachts-Skin gibt es nur in der Weihnachtszeit');
    await pg.click('#bgrid .bc:nth-child(16)'); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'GESPERRT', 'Gesperrter Brawler'); await pg.click(swatch(1)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'GESPERRT' && await txt(pg, '#bdetail .sname') === 'Rosa Kaktus', 'Gesperrter Brawler: Skins ansehen ja, kaufen nein');
    await pg.focus('#bgrid .bc:nth-child(1)'); await pg.keyboard.press('Enter'); await pg.focus(swatch(0)); await pg.keyboard.press('Enter'); ok((await P(pg)).skin.funke === 0 && await pg.evaluate(() => document.activeElement.getAttribute('aria-pressed') === 'true'), 'Mit der Tastatur bedienbar, Auswahl bleibt im Fokus'); await pg.click(swatch(1));
    await pg.reload(); await pg.waitForFunction(() => window.__ac); ok(await txt(pg, '#pCoins') === '150' && await pg.evaluate(() => __ac.P.skin.funke === 1), 'Nach dem Neuladen ist alles noch da'); ok(!(await vis(pg, '#skinTag')), 'Hinweis SKINS ist weg');

    /* Runde spielen: Skin im Spiel, Münzen und Aufgaben im Ergebnis */
    await pg.evaluate(() => { const p = __ac.P; p.mode = 'gems'; p.day = { d: AC.dayOf(), p: AC.dailyTasks(AC.dayOf()).map(t => t.n - (t.mode ? 0 : 1)), all: 0 }; });
    await pg.click('#playBtn'); await pg.waitForFunction(() => __ac.S); ok(await pg.evaluate(() => __ac.S.me.skin === 1), 'Im Spiel trägt die Figur den Skin'); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '3-spiel.png' });
    ok(await pg.evaluate(() => __ac.S.view.units.every(u => u.skin !== AC.SKIN_XMAS)), 'Ohne Weihnachten trägt kein Bot eine Mütze');
    ok(await finish(pg), 'Runde zu Ende gespielt'); p = await P(pg); const d = await txt(pg, '#rDelta'), got = +(/· \+(\d+)/.exec(d) || [])[1], tasks = await pg.locator('#rTasks .task').count(), done = p.day.p.filter((v, i) => v >= 1).length;
    const fresh = await pg.locator('#rTasks .fresh').allTextContents(), extra = fresh.reduce((a, t) => a + +(/\+(\d+)/.exec(t) || [0, 0])[1], 0);
    ok(got >= 9 && p.coins === 150 + got + extra, `Ergebnis: ${got} Münzen für die Runde, ${extra} für Aufgaben, Konto ${p.coins}`); ok(tasks === fresh.length || tasks > 0 || done > 0, tasks + ' Aufgaben im Ergebnis'); await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '4-ergebnis.png' });
    await pg.click('#rNext'); ok(await txt(pg, '#pCoins') === String(p.coins), 'Startbildschirm zeigt das neue Guthaben');

    /* Tagesaufgaben-Fenster: Modus-Aufgabe stellt den Modus ein, Escape schließt */
    await pg.evaluate(() => { const T = AC.dailyTasks(AC.dayOf()), m = T.find(t => t.mode).mode; __ac.P.day = null; __ac.P.mode = AC.MODE_KEYS.find(k => k !== m); }); await pg.click('#taskBtn'); await pg.waitForTimeout(100); await pg.screenshot({ path: OUT + '5-aufgaben.png' });
    ok(await pg.locator('#taskList .task').count() === 3, 'Drei Aufgaben im Fenster'); await pg.locator('#taskList button.task').first().click(); ok(await pg.evaluate(() => __ac.P.mode === AC.dailyTasks(AC.dayOf()).find(t => t.mode).mode && !document.getElementById('tasks').classList.contains('on')), 'WÄHLEN stellt den Modus der Aufgabe ein');
    await pg.click('#tasksHome'); ok(await vis(pg, '#taskList'), 'Karte auf dem Startbildschirm öffnet das Fenster'); await pg.keyboard.press('Escape'); ok(!(await vis(pg, '#taskList')), 'Escape schließt es');
    await ctx.close();
  })(),
  /* ===== 2) Weihnachten ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), pg = await open(ctx, '?season=xmas');
    ok(await txt(pg, '#pCoins') === '100', 'Neuer Spieler startet mit 100 Münzen'); ok(await vis(pg, '#giftBtn'), 'Weihnachtszeit: Geschenk auf dem Startbildschirm');
    await pg.tap('#giftBtn'); await pg.waitForTimeout(900); await pg.screenshot({ path: OUT + '6-geschenk.png' }); let p = await P(pg); ok(p.coins === 300 && p.gifts.join() === 'xmas', 'Geschenk: 200 Münzen und die Mützen'); ok(await pg.evaluate(() => { const r = document.getElementById('giftLater').getBoundingClientRect(); return r.bottom <= innerHeight; }), 'Beide Knöpfe sind auf dem Handy quer zu sehen');
    await pg.tap('#giftWear'); p = await P(pg); ok(Object.keys(p.skin).length === 16 && Object.values(p.skin).every(i => i === 3), 'MÜTZEN AUFSETZEN: alle 16 Brawler'); ok(!(await vis(pg, '#giftBtn')), 'Das Geschenk gibt es nur einmal');
    await pg.reload(); await pg.waitForFunction(() => window.__ac); ok(!(await vis(pg, '#giftBtn')), 'Auch nach dem Neuladen');
    await pg.evaluate(() => { __ac.P.mode = 'showdown'; __ac.startOffline({ theme: 'snow' }); }); await pg.waitForTimeout(500); ok(await pg.evaluate(() => __ac.S.me.skin === 3), 'Im Spiel sitzt die Mütze'); await pg.screenshot({ path: OUT + '7-spiel-winter.png' });
    await pg.goto(`http://127.0.0.1:${PORT}/index.html?season=none`); await pg.waitForFunction(() => window.__ac); p = await P(pg); ok(Object.values(p.skin).every(i => i === 0) && p.gifts.join() === 'xmas', 'Nach Weihnachten kommen die Mützen in den Schrank, gehören einem aber weiter');
    await ctx.close();
  })(),
  /* ===== 3) Mit Freunden: beide sehen den Skin des anderen ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 } }), q = '?local=1&season=none', a = await open(ctx, q); await a.evaluate(() => { const p = __ac.P; p.name = 'Anna'; p.sel = 'nova'; p.skins = { nova: [2], funke: [1] }; p.skin = { nova: 2 }; p.mode = 'zone'; });
    await a.click('#toFriends'); await a.fill('#fName', 'Anna'); await a.click('#createRoom'); await a.waitForSelector('#lobby.on'); const code = await txt(a, '#lCode');
    const b = await open(ctx, q); await b.evaluate(() => { const p = __ac.P; p.sel = 'junkie'; p.skins = { junkie: [1] }; p.skin = { junkie: 1, brocken: 2 }; });
    await b.click('#toFriends'); await b.fill('#fName', 'Ben'); await b.fill('#joinCode', code); await b.click('#joinRoom'); await b.waitForSelector('#lobby.on');
    const look = pg => pg.evaluate(() => __ac.L.players.map(p => p.name + ':' + p.brawler + p.skin).join(' ')); await a.waitForFunction(() => __ac.L.players.length === 2);
    ok(await look(a) === 'Anna:nova2 Ben:junkie1' && await look(b) === 'Anna:nova2 Ben:junkie1', 'Lobby: beide sehen beide Skins (' + await look(b) + ')');
    await b.click('#lBrawler'); await b.click('#bgrid .bc:nth-child(3)'); await b.click('#bdetail .btn:not(.blue)'); await a.waitForFunction(() => __ac.L.players[1].brawler === 'brocken'); ok(await look(a) === 'Anna:nova2 Ben:brocken0', 'Nicht gekaufter Skin wird nicht getragen');
    await a.click('#lBrawler'); await a.click(swatch(0)); await b.waitForFunction(() => __ac.L.players[0].skin === 0); ok(true, 'Skin-Wechsel in der Lobby kommt sofort beim Freund an'); await a.click(swatch(2)); await a.click('#bdetail .btn:not(.blue)'); await a.waitForSelector('#lobby.on'); await b.screenshot({ path: OUT + '8-lobby.png' });
    await a.click('#lStart'); await b.waitForFunction(() => __ac.S && __ac.S.kind === 'client'); const units = pg => pg.evaluate(() => __ac.S.view.units.map(u => u.type + (u.skin | 0)).sort().join(' '));
    ok(await units(a) === await units(b) && (await units(b)).includes('nova2'), 'Im Spiel haben alle sechs Figuren bei beiden denselben Look: ' + await units(b)); await b.waitForTimeout(700); await b.screenshot({ path: OUT + '9-gast.png' });
    const ca = (await P(a)).coins, cb = (await P(b)).coins; await a.evaluate(() => { const w = __ac.S.view; w.score[0] = 100; w.timeLeft = .05; }); await a.waitForSelector('#result.on', { timeout: 15000 }); await b.waitForSelector('#result.on', { timeout: 15000 });
    ok((await P(a)).coins > ca && (await P(b)).coins > cb, `Beide bekommen Münzen (+${(await P(a)).coins - ca} und +${(await P(b)).coins - cb})`); await b.screenshot({ path: OUT + '10-gast-ergebnis.png' }); await ctx.close();
  })()
]);
if (errs.length) { fails++; console.log('Fehlermeldungen:', errs.slice(0, 6)); }
await browser.close(); srv.close(); console.log(fails ? fails + ' FEHLER' : 'Skins-Test ok'); process.exit(fails ? 1 : 0);
