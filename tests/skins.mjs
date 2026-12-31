// Münzen, Skins, Tagesaufgaben und Weihnachtsgeschenk mit echten Klicks: Geschenk öffnen, anprobieren, kaufen, neu laden, Runde spielen,
// gesperrte Brawler, alte Speicherstände, Silvester (Countdown, Mitternacht, Partyhüte), Ur-Look (nur bis zum 3. Januar 2027), und im Raum sehen beide Seiten den Skin des anderen (Lobby und Spiel).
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
const looks = async pg => { if (await pg.isVisible('.dtabs')) await pg.click('.dtabs [data-v=l]'); };   // kleine Bildschirme: Reiter LOOKS
const swatch = i => `#bdetail .skins button[data-i="${i}"]`;

await Promise.all([
  /* ===== 1) Kaufen und Tragen (ohne Weihnachten) ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await open(ctx, '?season=none', { name: 'Kunde', trophies: 0, games: 20, wins: 10, sel: 'funke', settings: { lvl: 4 }, own: {}, ur: 1, seen: { ur: 1 } });
    ok((await P(pg)).coins === 350 && await txt(pg, '#pCoins') === '350', 'Alter Speicherstand bekommt Münzen für 20 Runden und 10 Siege nachträglich (350)');
    ok(!(await vis(pg, '#giftBtn')), 'Außerhalb der Weihnachtszeit gibt es kein Geschenk');
    ok(await vis(pg, '#skinTag'), 'Hinweis SKINS am Brawler-Knopf'); await pg.click('#toBrawlers');
    await pg.click(swatch(2)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'NOCH 50  SAMMELN' && await pg.isDisabled('#bdetail .btn:not(.blue)'), 'Zu teuer: Knopf sagt, wie viele Münzen fehlen');
    await pg.click(swatch(1)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'KAUFEN · 200 ', 'Anprobieren: Knopf wird zu KAUFEN'); ok(await txt(pg, '#bdetail .sname') === 'Blaue Flamme', 'Name des Skins steht da');
    let p = await pg.evaluate(() => __ac.P); ok(!p.skin.funke && p.coins === 350, 'Anprobieren kostet nichts'); await pg.screenshot({ path: OUT + '1-anprobe.png' });
    await pg.click('#bdetail .btn:not(.blue)'); p = await P(pg); ok(p.coins === 150 && p.skin.funke === 1 && p.skins.funke.join() === '1', 'Kaufen: 200 Münzen weg, Skin gehört dir und sitzt'); await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + '2-gekauft.png' });
    ok(await txt(pg, '#bCoins') === '150' && await txt(pg, '#bdetail .btn:not(.blue)') === 'AUSGEWÄHLT', 'Anzeige stimmt nach dem Kauf'); await pg.dblclick('#bdetail .btn:not(.blue)'); ok((await P(pg)).coins === 150, 'Doppelklick kauft nicht noch einmal');
    await pg.click(swatch(0)); ok((await P(pg)).skin.funke === 0, 'Zurück zum Standard-Look'); await pg.click(swatch(1)); ok((await P(pg)).skin.funke === 1, 'Und wieder an, ohne zu bezahlen');
    await pg.click(swatch(3)); ok(await txt(pg, '#bdetail .btn:not(.blue)') === 'GIBT ES AN WEIHNACHTEN' && await pg.isDisabled('#bdetail .btn:not(.blue)'), 'Weihnachts-Skin gibt es nur in der Weihnachtszeit');
    await pg.click('#bgrid [data-k=stachel]'); ok(/^NOCH 780/.test(await txt(pg, '#bdetail .btn:not(.blue)')), 'Gesperrter Brawler: Der Knopf sagt, wie viele Trophäen fehlen'); await pg.click(swatch(1)); ok(/^NOCH 780/.test(await txt(pg, '#bdetail .btn:not(.blue)')) && await txt(pg, '#bdetail .sname') === 'Rosa Kaktus', 'Gesperrter Brawler: Skins ansehen ja, kaufen nein');
    await pg.focus('#bgrid [data-k=funke]'); await pg.keyboard.press('Enter'); await pg.focus(swatch(0)); await pg.keyboard.press('Enter'); ok((await P(pg)).skin.funke === 0 && await pg.evaluate(() => document.activeElement.getAttribute('aria-pressed') === 'true'), 'Mit der Tastatur bedienbar, Auswahl bleibt im Fokus'); await pg.click(swatch(1));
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
    await pg.evaluate(() => { const T = AC.dailyTasks(AC.dayOf()), m = T.find(t => t.mode).mode; __ac.P.day = null; __ac.P.mix = 1; __ac.P.mode = AC.MODE_KEYS.find(k => k !== m); }); await pg.click('#taskBtn'); await pg.waitForTimeout(100); await pg.screenshot({ path: OUT + '5-aufgaben.png' });
    ok(await pg.locator('#taskList .task').count() === 3, 'Drei Aufgaben im Fenster'); await pg.locator('#taskList button.task').first().click(); ok(await pg.evaluate(() => __ac.P.mode === AC.dailyTasks(AC.dayOf()).find(t => t.mode).mode && !__ac.P.mix && !document.getElementById('tasks').classList.contains('on')), 'WÄHLEN stellt den Modus der Aufgabe ein');
    await pg.click('#tasksHome'); ok(await vis(pg, '#taskList'), 'Karte auf dem Startbildschirm öffnet das Fenster'); await pg.keyboard.press('Escape'); ok(!(await vis(pg, '#taskList')), 'Escape schließt es');
    await ctx.close();
  })(),
  /* ===== 2) Weihnachten ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); await ctx.clock.install({ time: new Date(2027, 0, 5, 12) }); const pg = await open(ctx, '?season=xmas');   // 5. Januar: noch Weihnachtszeit, aber zu spät für den Ur-Look
    ok(await txt(pg, '#pCoins') === '100', 'Neuer Spieler startet mit 100 Münzen'); ok(await vis(pg, '#giftBtn'), 'Weihnachtszeit: Geschenk auf dem Startbildschirm');
    await pg.tap('#giftBtn'); await pg.waitForTimeout(900); await pg.screenshot({ path: OUT + '6-geschenk.png' }); let p = await P(pg); ok(p.coins === 300 && p.gifts.join() === 'xmas', 'Geschenk: 200 Münzen und die Mützen'); ok(await pg.evaluate(() => { const r = document.getElementById('giftLater').getBoundingClientRect(); return r.bottom <= innerHeight; }), 'Beide Knöpfe sind auf dem Handy quer zu sehen');
    await pg.tap('#giftWear'); p = await P(pg); ok(Object.keys(p.skin).length === 22 && Object.values(p.skin).every(i => i === 3), 'MÜTZEN AUFSETZEN: alle 22 Brawler'); ok(!(await vis(pg, '#giftBtn')), 'Das Geschenk gibt es nur einmal');
    await pg.reload(); await pg.waitForFunction(() => window.__ac); ok(!(await vis(pg, '#giftBtn')), 'Auch nach dem Neuladen');
    await pg.evaluate(() => { __ac.P.mode = 'showdown'; __ac.startOffline({ theme: 'snow' }); }); await pg.waitForTimeout(500); ok(await pg.evaluate(() => __ac.S.me.skin === 3), 'Im Spiel sitzt die Mütze'); await pg.screenshot({ path: OUT + '7-spiel-winter.png' });
    await pg.goto(`http://127.0.0.1:${PORT}/index.html?season=none`); await pg.waitForFunction(() => window.__ac); p = await P(pg); ok(Object.values(p.skin).every(i => i === 0) && p.gifts.join() === 'xmas', 'Nach Weihnachten kommen die Mützen in den Schrank, gehören einem aber weiter');
    await ctx.close();
  })(),
  /* ===== 3) Silvester: Countdown, Mitternacht, Geschenk, Feuerwerk nach einem Sieg, danach kommt die vorige Kopfbedeckung zurück ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); await ctx.clock.install({ time: new Date(2026, 11, 31, 23, 58, 0) });   // Die Uhr steht erst kurz vor Mitternacht still, wenn die Seite geladen ist: Auf einem ausgelasteten Rechner dauerte das Laden sonst über Mitternacht hinaus
    const pg = await open(ctx, '', { name: 'Kracher', trophies: 40, coins: 100, games: 3, wins: 1, sel: 'nova', skin: { nova: 3, funke: 1 }, skins: { funke: [1] }, gifts: ['xmas'], giftY: 2026, hats: 1, st: {}, own: { flora: 1 }, ur: 1, seen: { tut: 1, skins: 1, stats: 1, ur: 1 } }), bar = () => txt(pg, '#nyBar'), ink = id => pg.evaluate(id => { const c = document.getElementById(id), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) n++; return n; }, id);
    await pg.clock.pauseAt(new Date(2026, 11, 31, 23, 59, 54)); await pg.clock.runFor(400); ok(/^Noch \d+ Sekunden!$/.test(await bar()), 'Silvester kurz vor Mitternacht: ' + await bar()); ok(await vis(pg, '#giftBtn.party') && await pg.getAttribute('#giftBtn', 'aria-label') === 'Silvestergeschenk öffnen', 'Silvestergeschenk liegt da, obwohl das Weihnachtsgeschenk schon offen ist');
    await pg.evaluate(() => { window.__pops = []; const p = AC.Audio.play; AC.Audio.play = (n, v) => { __pops.push(n); return p(n, v); }; }); await pg.clock.resume(); await pg.clock.runFor(9000); ok(await bar() === 'Frohes neues Jahr 2027!', 'Um Mitternacht wechselt der Countdown zum Gruß'); const n = await pg.evaluate(() => __pops.filter(x => x === 'pop').length), r = await pg.evaluate(() => __pops.filter(x => x === 'rankup').length); ok(r === 1 && n >= 4, `Mitternacht: eine Fanfare und ${n} Knaller`); ok(await ink('snow') > 150, 'Feuerwerk am Himmel (' + await ink('snow') + ')'); await pg.screenshot({ path: OUT + '11-mitternacht.png' });
    await pg.evaluate(() => { window.__d = [AC.Fireworks.prototype.draw, AC.drawBrawler]; AC.Fireworks.prototype.draw = AC.drawBrawler = () => { }; }); await pg.clock.runFor(18000); await pg.evaluate(() => { [AC.Fireworks.prototype.draw, AC.drawBrawler] = __d; __pops.length = 0; });   // Zeit vergeht, ohne zu zeichnen (schneller)
    await pg.clock.runFor(3000); ok(!(await pg.evaluate(() => __pops.length)), 'Danach läuft das Feuerwerk im Menü leise weiter'); await pg.touchscreen.tap(12, 200); await pg.clock.runFor(1500); ok(await pg.evaluate(() => __pops.join()) === 'rocket,pop', 'Auf den Himmel tippen startet eine Rakete');
    await pg.tap('#giftBtn'); await pg.clock.runFor(900); ok(await txt(pg, '#giftTtl') === 'Frohes neues Jahr 2027!', 'Fenster: ' + await txt(pg, '#giftTtl')); await pg.screenshot({ path: OUT + '12-silvester.png' }); let p = await P(pg); ok(p.coins === 200 && p.gifts.join() === 'xmas,party', 'Geschenk: 100 Münzen und die Partyhüte'); await pg.tap('#giftWear'); p = await P(pg); ok(Object.values(p.skin).length === 22 && Object.values(p.skin).every(i => i === 6), 'PARTYHÜTE AUFSETZEN: alle 22 Brawler'); ok(!(await vis(pg, '#giftBtn')), 'Das Geschenk gibt es nur einmal');
    await pg.evaluate(() => { __ac.P.mode = 'gems'; __ac.startOffline({}); __ac.S.view.finish({ winTeam: 0 }); __ac.step(2); __ac.S.endAt = 1; __ac.step(1); }); await pg.waitForSelector('#result.on'); await pg.clock.runFor(3500); ok(await ink('winCv') > 60, 'Nach einem Sieg steigt hinter dem Ergebnis Feuerwerk auf'); await pg.screenshot({ path: OUT + '13-sieg.png' });
    const am = async (...d) => { await ctx.clock.setFixedTime(new Date(...d)); await pg.reload(); await pg.waitForFunction(() => window.__ac); return P(pg); };
    p = await am(2027, 0, 3, 9); ok(p.skin.nova === 3 && p.skin.funke === 1 && !p.skin.rex && !p.party && !(await vis(pg, '#nyBar')), 'Am 3. Januar ist wieder auf dem Kopf, was vorher dort war'); p = await am(2027, 0, 7, 9); ok(p.skin.nova === 0 && p.skin.funke === 1 && !p.hats, 'Am 7. Januar kommt auch die Weihnachtsmütze in den Schrank'); await ctx.close();
    /* Mitternacht im Raum, in einem Menü oder mitten in der Runde: zehn, neun, acht … und dann Feuerwerk über allem */
    const c3 = await browser.newContext({ viewport: { width: 568, height: 320 }, hasTouch: true, isMobile: true }), kurz = new Date(2026, 11, 31, 23, 59, 57); await c3.clock.install({ time: kurz }); const q = await open(c3, '');
    for (const wo of ['mitten in der Runde', 'in einem Menü']) { const spiel = wo.startsWith('mitten'); await q.evaluate(spiel => { if (spiel) { __ac.P.mode = 'gems'; __ac.startOffline({}); } else __ac.show('modes'); }, spiel); await q.clock.runFor(1300); const t = await txt(q, '#toast'); await q.clock.runFor(2300);
      const b = await q.evaluate(() => __ac.S ? (__ac.ui.banner || {}).text : document.querySelector('#toast').textContent); await q.clock.runFor(1500); const n = await q.evaluate(() => { const c = document.getElementById('nyCv'), d = c.hidden ? [] : c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 130) n++; return n; });
      ok(/^Noch \d Sekunden?!$/.test(t) && /^frohes neues jahr( 2027)?!$/i.test(b) && n > 60, `Mitternacht ${wo}: „${t}“, dann „${b}“ und Feuerwerk (${n})`); await q.screenshot({ path: OUT + (spiel ? '14-runde' : '15-menue') + '.png' }); if (spiel) { await c3.clock.setSystemTime(kurz); await q.reload(); await q.waitForFunction(() => window.__ac); } }
    await q.evaluate(() => { AC.Fireworks.prototype.draw = () => { }; }); await q.clock.runFor(13000); ok(await q.evaluate(() => document.getElementById('nyCv').hidden), 'Danach verschwindet das Feuerwerk über dem Menü wieder'); await c3.close();
    /* „Bewegung reduzieren“ im Gerät: kein Feuerwerk, kein Schnee, sanfte Effekte, aber der Gruß steht da */
    const c2 = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' }); await c2.clock.install({ time: new Date(2026, 11, 31, 23, 30) });   // feste Uhrzeit: Nur in der Stunde vor Mitternacht geht der Gruß allen anderen Bändern vor
    const ruhig = await open(c2, ''); await ruhig.waitForFunction(() => document.getElementById('nyBar').offsetParent, null, { timeout: 9000 }).catch(() => {}); ok(await vis(ruhig, '#nyBar') && await ruhig.evaluate(() => AC.soft === true && __ac.P.settings.flash === 0), 'Bewegung reduzieren: Gruß ja, Lichtblitze von Anfang an auf Sanft'); ok(await ruhig.evaluate(() => { const c = document.getElementById('snow'); return !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(x => x); }), 'Bewegung reduzieren: kein Feuerwerk'); await c2.close();
  })(),
  /* ===== Reiter auf kleinen Bildschirmen: Können, Werte, Looks. Auf Handys mit normaler Größe passt alles ohne Scrollen, auf großen Bildschirmen steht alles untereinander ===== */
  (async () => {
    for (const [w, h, t] of [[844, 390, 1], [390, 844, 1], [1024, 600, 0], [1280, 720, 0], [320, 568, 1]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!t, isMobile: !!t }), pg = await open(ctx, '?season=none', { name: 'Reiter', trophies: 500, games: 3, wins: 1, coins: 900, sel: 'nova', settings: { lvl: 4 }, seen: { tut: 1, rot: 1, ur: 1 }, ur: 1, st: {}, own: { flora: 1, volt: 1, gummi: 1, glut: 1, frost: 1, rex: 1 } }), wo = w + 'x' + h + ': ';
      if (await vis(pg, '#rotOk')) await pg.tap('#rotOk'); await pg.click('#toBrawlers'); await pg.waitForTimeout(200);
      const da = () => pg.evaluate(() => { const v = s => [...document.querySelectorAll('#bdetail ' + s)].filter(e => e.offsetParent).length, d = document.querySelector('.dbody'); return [v('.ab'), v('.stat'), v('.rk'), v('.skins button')].join() + (d.scrollHeight - d.clientHeight > 1 ? ' scrollt' : ''); });
      if (w === 1280) { ok(!(await vis(pg, '.dtabs')) && await da() === '3,4,1,8', wo + 'alles auf einen Blick, keine Reiter (' + await da() + ')'); await ctx.close(); continue; }
      ok(await da() === '0,0,0,8', wo + 'Der Hinweis SKINS führt zu den Looks (' + await da() + ')'); const y = () => pg.evaluate(() => Math.round(document.querySelector('#bdetail .brow').getBoundingClientRect().top)), y0 = await y();
      await pg.click('.dtabs [data-v=a]'); await pg.waitForTimeout(80); let d = await da(); ok(w < 360 ? /^3,0,0,0/.test(d) && await pg.evaluate(() => document.querySelector('.dbody').classList.contains('more')) : d === '3,0,0,0', wo + 'KÖNNEN zeigt Angriff, Super und Trick' + (w < 360 ? ', der Rand läuft weich aus' : ' ohne Scrollen') + ' (' + d + ')'); await pg.screenshot({ path: OUT + 'reiter-' + w + '.png' });
      await pg.click('.dtabs [data-v=v]'); d = await da(); ok(/^0,4,1,0/.test(d) && await y() === y0, wo + 'WERTE zeigt Rang und Werte, der Knopf bleibt stehen (' + d + ')'); await pg.click('#bgrid [data-k=funke]'); ok(/^0,4/.test(await da()), wo + 'Beim nächsten Brawler bleibt der Reiter offen');
      await pg.click('#brawlers [data-back]'); await pg.click('#toBrawlers'); ok(/^3,0/.test(await da()), wo + 'Neu geöffnet beginnt die Seite beim Können'); await ctx.close();
    }
  })(),
  /* ===== 4) Mit Freunden: beide sehen den Skin des anderen ===== */
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 } }), q = '?local=1&season=none', a = await open(ctx, q); await a.evaluate(() => { const p = __ac.P; p.name = 'Anna'; p.sel = 'nova'; p.skins = { nova: [2], funke: [1] }; p.skin = { nova: 2 }; p.mode = 'zone'; });
    await a.click('#toFriends'); await a.fill('#fName', 'Anna'); await a.click('#createRoom'); await a.waitForSelector('#lobby.on'); const code = await txt(a, '#lCode');
    const b = await open(ctx, q); await b.evaluate(() => { const p = __ac.P; p.sel = 'junkie'; p.skins = { junkie: [1] }; p.skin = { junkie: 1, brocken: 2 }; p.ur = 1; });
    await b.click('#toFriends'); await b.fill('#fName', 'Ben'); await b.fill('#joinCode', code); await b.click('#joinRoom'); await b.waitForSelector('#lobby.on');
    const look = pg => pg.evaluate(() => __ac.L.players.map(p => p.name + ':' + p.brawler + p.skin).join(' ')); await a.waitForFunction(() => __ac.L.players.length === 2);
    ok(await look(a) === 'Anna:nova2 Ben:junkie1' && await look(b) === 'Anna:nova2 Ben:junkie1', 'Lobby: beide sehen beide Skins (' + await look(b) + ')');
    await b.click('#lBrawler'); await b.click('#bgrid [data-k=brocken]'); await b.click('#bdetail .btn:not(.blue)'); await a.waitForFunction(() => __ac.L.players[1].brawler === 'brocken'); ok(await look(a) === 'Anna:nova2 Ben:brocken0', 'Nicht gekaufter Skin wird nicht getragen');
    await a.click('#lBrawler'); await looks(a); await a.click(swatch(0)); await b.waitForFunction(() => __ac.L.players[0].skin === 0); ok(true, 'Skin-Wechsel in der Lobby kommt sofort beim Freund an'); await a.click(swatch(2)); await a.click('#bdetail .btn:not(.blue)'); await a.waitForSelector('#lobby.on');
    await b.click('#lBrawler'); await b.click('#bgrid [data-k=brocken]'); await looks(b); await b.click(swatch(7)); await a.waitForFunction(() => __ac.L.players[1].skin === 7); ok(await look(a) === 'Anna:nova2 Ben:brocken7', 'Ur-Look: Auch wer ihn selbst nicht hat, sieht ihn beim Freund'); await b.click('#bdetail .btn:not(.blue)'); await b.waitForSelector('#lobby.on'); await b.screenshot({ path: OUT + '8-lobby.png' });
    await a.click('#lStart'); await b.waitForFunction(() => __ac.S && __ac.S.kind === 'client'); const units = pg => pg.evaluate(() => __ac.S.view.units.map(u => u.type + (u.skin | 0)).sort().join(' '));
    ok(await units(a) === await units(b) && (await units(b)).includes('nova2') && (await units(b)).includes('brocken7'), 'Im Spiel haben alle sechs Figuren bei beiden denselben Look: ' + await units(b)); await b.waitForTimeout(700); await b.screenshot({ path: OUT + '9-gast.png' });
    const ca = (await P(a)).coins, cb = (await P(b)).coins; await a.evaluate(() => { const w = __ac.S.view; w.score[0] = 100; w.timeLeft = .05; }); await a.waitForSelector('#result.on', { timeout: 15000 }); await b.waitForSelector('#result.on', { timeout: 15000 });
    ok((await P(a)).coins > ca && (await P(b)).coins > cb, `Beide bekommen Münzen (+${(await P(a)).coins - ca} und +${(await P(b)).coins - cb})`); await b.screenshot({ path: OUT + '10-gast-ergebnis.png' }); await ctx.close();
  })(),
  /* ===== 5) Ur-Look: Geschenk für alle, die bis zum 3. Januar 2027 spielen (gestellte Uhr) ===== */
  (async () => {
    const auf = async (zeit, q, prof) => { const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); await ctx.clock.install({ time: new Date(...zeit) }); return [ctx, await open(ctx, q, prof)]; };
    const reihe = async pg => { await pg.tap('#toBrawlers'); await looks(pg); return pg.evaluate(() => [...document.querySelectorAll('#bdetail .skins button')].map(b => b.getAttribute('aria-label') || b.textContent).join(' | ')); };
    const [c1, pg] = await auf([2027, 0, 3, 21], '?season=none'); ok(await vis(pg, '#giftBtn.ur') && /erste/.test(await pg.getAttribute('#giftBtn', 'aria-label')), 'Letzter Tag, ganz neuer Spieler: Das Geschenk für die ersten Spieler liegt da');
    await pg.tap('#giftBtn'); await pg.waitForTimeout(900); ok(await txt(pg, '#giftTtl') === 'Du bist von Anfang an dabei!' && /ZUNDER ANZIEHEN/.test(await txt(pg, '#giftWear')) && await pg.evaluate(() => document.getElementById('giftLater').getBoundingClientRect().bottom <= innerHeight), 'Fenster erklärt den Ur-Look, beide Knöpfe sind zu sehen'); await pg.screenshot({ path: OUT + '16-ur.png' });
    await pg.tap('#giftWear'); let p = await P(pg); ok(p.ur === 1 && p.seen.ur && p.skin.funke === 7 && Object.values(p.skin).filter(i => i === 7).length === 1 && p.coins === 100, 'ANZIEHEN: Nur der gewählte Brawler trägt ihn, Münzen bleiben gleich'); ok(!(await vis(pg, '#giftBtn')), 'Das Geschenk gibt es nur einmal');
    let r = await reihe(pg); ok(r.split(' | ').length === 8 && /Ur-Funke/.test(r.split(' | ')[1]) && await txt(pg, '#bdetail .sname') === 'Ur-Funke', 'Acht Looks, der zweite heißt wie früher: ' + await txt(pg, '#bdetail .sname')); await pg.screenshot({ path: OUT + '17-ur-looks.png' });
    await pg.tap('#bgrid [data-k=nova]'); await looks(pg); await pg.tap(swatch(7)); await pg.tap('#bgrid [data-k=plopp]'); await looks(pg); await pg.tap(swatch(7)); ok(await txt(pg, '#bdetail .sname') === 'Ur-Plopp', 'Auch bei Brawlern, die man noch nicht hat, ist er schon da'); p = await P(pg); ok(p.skin.nova === 7, 'Mit einem Tipp angezogen');
    await pg.evaluate(() => { __ac.P.mode = 'gems'; __ac.startOffline({}); }); await pg.waitForTimeout(500); ok(await pg.evaluate(() => __ac.S.me.skin === 7 && __ac.S.view.units.slice(1).every(u => u.skin !== 7)), 'Im Spiel trägt ihn die eigene Figur, kein Bot'); await pg.screenshot({ path: OUT + '18-ur-spiel.png' });
    await c1.clock.setFixedTime(new Date(2027, 5, 1, 12)); await pg.reload(); await pg.waitForFunction(() => window.__ac); p = await P(pg); ok(p.ur === 1 && p.skin.funke === 7 && p.skin.nova === 7 && !(await vis(pg, '#giftBtn')), 'Im Sommer 2027 ist er immer noch da'); await c1.close();
    const [c2, neu] = await auf([2027, 0, 4, 0, 1], '?season=none'); ok(!(await vis(neu, '#giftBtn')) && !(await P(neu) || {}).ur, 'Am 4. Januar bekommt ihn kein neuer Spieler mehr'); r = await reihe(neu); ok(r.split(' | ').length === 7 && !/Ur-/.test(r), 'Er steht dann auch nicht als unerreichbar in der Liste'); await neu.screenshot({ path: OUT + '19-ohne-ur.png' }); await c2.close();
    const [c3, alt] = await auf([2027, 1, 10, 12], '', { name: 'Spät', trophies: 12, top: 12, coins: 5, games: 12, wins: 6, sel: 'nova', st: {}, own: {}, ver: '5.0', seen: { tut: 1, skins: 1, stats: 1 } }); ok(await vis(alt, '#giftBtn.ur') && (await P(alt)).ur === 1, 'Wer schon mit Version 5.0 gespielt hat und erst im Februar wiederkommt, bekommt ihn auch dann noch'); await alt.tap('#giftBtn'); await alt.tap('#giftLater'); ok(!(await vis(alt, '#giftBtn')) && !(await P(alt)).skin.nova, 'SPÄTER: nichts angezogen, das Geschenk ist trotzdem offen'); await c3.close();
  })()
]);
if (errs.length) { fails++; console.log('Fehlermeldungen:', errs.slice(0, 6)); }
await browser.close(); srv.close(); console.log(fails ? fails + ' FEHLER' : 'Skins-Test ok'); process.exit(fails ? 1 : 0);
