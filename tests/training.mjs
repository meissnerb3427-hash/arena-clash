// Trainingsplatz und Einführung mit echten Eingaben: neue Spieler lernen Laufen, Schießen und Super (PC und Handy), überspringen,
// gesperrte Brawler testen, im Training wechseln. Trophäen und Rundenzahl dürfen sich dabei nie ändern.
// Aufruf: npm run training   (Bilder in test-output/training/)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const start = require('./serve.cjs');
const OUT = 'test-output/training/'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9450 + Math.floor(Math.random() * 45), srv = await start(PORT), browser = await chromium.launch(), errs = [];
let fails = 0;
const open = async (ctx, prof) => {
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('Seitenfehler: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(p => { if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify(p)); }, { name: 'Neu', settings: { lvl: 2, sound: 0, music: 0 }, ...prof });
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?season=none`); await pg.waitForFunction(() => window.__ac && document.querySelector('#home.on')); await pg.evaluate(() => document.fonts.ready); return pg;
};
const P = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('arenaclash2_profile'))), mode = pg => pg.evaluate(() => __ac.S && __ac.S.view.mode);
const step = (pg, i) => pg.waitForFunction(i => { const s = __ac.S && __ac.S.tut; return s && s.i === i && s.wait <= 0; }, i, { timeout: 25000 });
/* Stelle der Welt in Bildschirmpunkten */
const at = (pg, f) => pg.evaluate(f => { const c = __ac.cam, p = new Function('S', 'return ' + f)(__ac.S); return { x: (p.x - c.x) * c.scale + innerWidth / 2, y: (p.y - c.y) * c.scale + innerHeight / 2 }; }, f);
/* Der Kasten der Einführung darf weder Figur noch Ziel verdecken */
const frei = async (pg, f) => { await pg.waitForTimeout(450); const p = await at(pg, f), b = await pg.locator('#tut').boundingBox(); return p.y - 22 > b.y + b.height || p.x < b.x || p.x > b.x + b.width; };

/* ===== PC: Einführung mit Tastatur und Maus, danach gleich die erste Runde ===== */
const pc = async (w, h) => {
  const name = 'pc' + w, ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + name.padEnd(8) + m); if (!c) fails++; };
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }), pg = await open(ctx, {}), shot = n => pg.screenshot({ path: `${OUT}${name}-${n}.png` });
  await pg.click('#playBtn'); ok(await mode(pg) === 'training', 'Erstes SPIELEN öffnet die Einführung'); await pg.waitForTimeout(500); await shot(0);
  await step(pg, 0); ok(await frei(pg, 'S.view.guide') && await frei(pg, 'S.me'), 'Schritt 1: Kreis und Figur sind frei zu sehen'); await shot(1);
  await pg.keyboard.down('KeyA'); await pg.keyboard.down('KeyW'); await pg.waitForFunction(() => __ac.S.me.y < 13.8 * 48 || __ac.S.tut.wait > 0); await pg.keyboard.up('KeyW'); await pg.waitForFunction(() => __ac.S.tut.wait > 0, null, { timeout: 25000 }); await pg.keyboard.up('KeyA');
  await step(pg, 1); ok(await frei(pg, 'S.view.units[1]'), 'Schritt 2: Die Puppe ist frei zu sehen'); await shot(2);
  await pg.keyboard.press('Space'); ok(await pg.evaluate(() => __ac.S.me.supN) === 0, 'Super geht vor Schritt 3 noch nicht');
  let n = 0; for (; n < 14 && await pg.evaluate(() => __ac.S.tut.i === 1 && __ac.S.tut.wait <= 0); n++) { const p = await at(pg, 'S.view.units[1]'); await pg.mouse.move(p.x, p.y); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(420); }
  await step(pg, 2); ok(true, 'Puppe mit ' + n + ' Klicks besiegt'); await pg.waitForTimeout(300); await shot(3); await pg.keyboard.press('KeyQ'); ok(await pg.evaluate(() => __ac.S.me.trN) === 0, 'Trick geht vor Schritt 4 noch nicht'); await pg.keyboard.press('Space'); await pg.waitForTimeout(250); await shot(4);
  await step(pg, 3); ok(/Trick/.test(await pg.textContent('#tutTxt')) && /4 von 4/.test(await pg.textContent('#tutN')) && await pg.evaluate(() => __ac.S.me.ammo) === 0 && await frei(pg, 'S.me'), 'Schritt 4: Funke hat keine Schüsse mehr, der Text erklärt den Trick'); await shot('4b');
  await pg.keyboard.press('KeyQ'); await pg.waitForTimeout(120); ok(await pg.evaluate(() => __ac.S.me.trN === 1 && __ac.S.me.ammo === 3), 'Q löst ihn aus: sofort drei neue Schüsse');
  await pg.waitForSelector('#done.on', { timeout: 25000 }); await pg.waitForTimeout(300); await shot(5); const p = await P(pg);
  ok(p.coins === 150 && p.chests.join() === 'silber' && p.seen.tut && !p.games && !p.trophies, 'Geschafft: 50 Münzen und eine Silbertruhe, keine Trophäen, keine Runde gezählt');
  await pg.click('#doneGo'); ok(await mode(pg) === p.mode && await pg.isHidden('#tut') && await pg.isHidden('#swapBtn') && await pg.isVisible('#emoBtn'), 'Danach beginnt die erste echte Runde'); await ctx.close();
};
/* ===== Handy: Einführung mit Fingern, weiter üben, Brawler wechseln, beenden ===== */
const handy = async (dev, name) => {
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + name.padEnd(8) + m); if (!c) fails++; };
  const ctx = await browser.newContext({ ...devices[dev], defaultBrowserType: undefined }), pg = await open(ctx, {}), cdp = await ctx.newCDPSession(pg), shot = n => pg.screenshot({ path: `${OUT}${name}-${n}.png` });
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ id: 1, radiusX: 9, radiusY: 9, force: 1, ...p })) });
  const tap = async p => { await send('touchStart', [p]); await pg.waitForTimeout(40); await send('touchEnd', [p]); };
  const ui = k => pg.evaluate(k => ({ x: Math.round(__ac.ui[k].x), y: Math.round(__ac.ui[k].y) }), k);
  await pg.evaluate(() => { const r = document.getElementById('rotate'); if (getComputedStyle(r).display !== 'none') document.getElementById('rotOk').click(); });
  await pg.tap('#playBtn'); await step(pg, 0); ok(await frei(pg, 'S.view.guide') && await frei(pg, 'S.me'), 'Schritt 1: Kreis und Figur sind frei zu sehen'); await pg.waitForTimeout(300); await shot(1);
  ok(/linken Daumen/.test(await pg.textContent('#tutTxt')), 'Text erklärt die Finger-Steuerung');
  const L = await ui('moveHome'); await send('touchStart', [L]); await send('touchMove', [{ x: L.x - 50, y: L.y - 34 }]); await pg.waitForFunction(() => __ac.S.tut.wait > 0, null, { timeout: 25000 }); await send('touchEnd', [{ x: L.x - 50, y: L.y - 34 }]);
  await step(pg, 1); ok(await frei(pg, 'S.view.units[1]'), 'Schritt 2: Die Puppe ist frei zu sehen'); await pg.waitForTimeout(500); await shot(2); const R = await ui('aimHome');
  let n = 0; for (; n < 14 && await pg.evaluate(() => __ac.S.tut.i === 1 && __ac.S.tut.wait <= 0); n++) { await tap(R); await pg.waitForTimeout(400); }
  await step(pg, 2); ok(true, 'Puppe mit ' + n + '-mal Tippen besiegt'); await pg.waitForTimeout(500); await shot(3); await tap(await ui('superBtn'));
  await step(pg, 3); await pg.waitForTimeout(500); await shot('4b'); const K = await pg.evaluate(() => { const b = __ac.ui.trickBtn; return { x: b.x, y: b.y, r: b.r }; }), kasten = await pg.locator('#tut').boundingBox();
  ok(/türkisen Knopf/.test(await pg.textContent('#tutTxt')) && await frei(pg, 'S.me') && (K.y - K.r > kasten.y + kasten.height || K.x + K.r < kasten.x || K.x - K.r > kasten.x + kasten.width), 'Schritt 4: Der türkise Knopf ist frei zu sehen');
  await tap({ x: Math.round(K.x), y: Math.round(K.y) }); await pg.waitForTimeout(150); ok(await pg.evaluate(() => __ac.S.me.trN === 1 && __ac.S.me.ammo === 3), 'Antippen löst den Trick aus');
  await pg.waitForSelector('#done.on', { timeout: 25000 }); await pg.waitForTimeout(400); await shot(5); ok(await pg.evaluate(() => { const b = document.querySelector('#done .box'); return b.scrollHeight <= b.clientHeight + 1; }), 'Schluss-Fenster passt ohne Scrollen');
  await pg.tap('#doneStay'); ok(await mode(pg) === 'training' && await pg.isVisible('#swapBtn'), 'WEITER ÜBEN bleibt auf dem Trainingsplatz'); await pg.waitForTimeout(500); await shot(6);
  await pg.tap('#swapBtn'); await pg.waitForSelector('#swap.on'); await pg.waitForTimeout(150); await shot(7); ok(await pg.evaluate(() => { const b = document.querySelector('#swap .box'); return b.scrollHeight <= b.clientHeight + 1; }), 'Alle 22 Brawler passen ohne Scrollen ins Fenster');
  await pg.tap('#swapGrid button:nth-child(' + (await pg.evaluate(() => AC.BRAWLER_KEYS.indexOf('rex')) + 1) + ')'); ok(await pg.evaluate(() => __ac.S.me.type === 'rex' && __ac.S.me.hp === AC.BRAWLERS.rex.hp && !__ac.S.paused), 'Im Training auf den gesperrten Rex gewechselt'); await pg.waitForTimeout(500);
  await tap(await ui('superBtn')); await pg.waitForTimeout(500); ok(await pg.evaluate(() => __ac.S.view.turrets.length) === 1, 'Super von Rex ist gleich geladen und stellt den Geschützturm auf'); await shot(8);
  await pg.tap('#pauseBtn'); ok(await pg.textContent('#quit') === 'TRAINING BEENDEN' && await pg.isVisible('#pauseTut'), 'Pause: TRAINING BEENDEN und EINFÜHRUNG ANSEHEN'); await pg.tap('#quit');
  const p = await P(pg); ok(await pg.isVisible('#home') && !p.trophies && !p.games && p.sel === 'funke', 'Zurück im Menü: nichts verloren, eigener Brawler unverändert'); await ctx.close();
};
/* ===== Überspringen, Karte bei den Modi, gesperrten Brawler aus der Auswahl testen ===== */
const rest = async () => {
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + 'rest'.padEnd(8) + m); if (!c) fails++; };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await open(ctx, {}), shot = n => pg.screenshot({ path: `${OUT}rest-${n}.png` });
  await pg.click('#playBtn'); await step(pg, 0); await pg.click('#tutSkip'); ok(await mode(pg) === 'showdown' && await pg.isHidden('#tut'), 'ÜBERSPRINGEN startet sofort die Runde');
  await pg.reload(); await pg.waitForFunction(() => window.__ac); await pg.click('#playBtn'); ok(await mode(pg) === 'showdown', 'Danach kommt die Einführung nicht noch einmal'); await pg.reload(); await pg.waitForFunction(() => window.__ac);
  await pg.click('#toModes'); await shot('modi'); ok(await pg.locator('#mgrid .mc').count() === await pg.evaluate(() => AC.MODE_KEYS.length + 3) && /Zufall/.test(await pg.textContent('#mgrid > .mc:nth-last-child(2)')) && (await pg.locator('.mc2 .mc .n').allTextContents()).join() === 'Training,Karten' && /^Trainingsplatz: /.test(await pg.getAttribute('.mc2 .mc:first-child', 'aria-label')), 'Zufall, Training und Karten stehen bei den Modi');
  await pg.click('.mc2 .mc:first-child'); ok(await mode(pg) === 'training' && await pg.isHidden('#tut') && (await P(pg)).mode === 'showdown', 'Karte startet das Training, der gewählte Modus bleibt'); await pg.waitForTimeout(700); await shot('start');
  await pg.keyboard.press('KeyB'); ok(await pg.isVisible('#swap'), 'Taste B öffnet den Brawler-Wechsel'); await shot('wechsel'); await pg.keyboard.press('Escape'); ok(await pg.isHidden('#swap') && !(await pg.evaluate(() => __ac.S.paused)), 'Escape schließt ihn wieder');
  await pg.keyboard.press('Escape'); await pg.click('#pauseTut'); await step(pg, 0); ok(true, 'EINFÜHRUNG ANSEHEN in der Pause startet sie noch einmal'); await pg.click('#tutSkip'); ok(await mode(pg) === 'training', 'Überspringen bleibt dann auf dem Trainingsplatz');
  await pg.keyboard.press('Escape'); await pg.click('#quit'); ok(await pg.isVisible('#modes'), 'Beenden führt zurück zu den Modi'); await pg.click('#modes [data-back]');
  // gesperrter Brawler mit einem Skin, der einem nicht gehört
  await pg.click('#toBrawlers'); await pg.click('#bgrid [data-k=stachel]'); await pg.click('#bdetail .skins button:nth-child(2)'); await shot('auswahl');
  await pg.click('#bdetail .btn.blue'); ok(await pg.evaluate(() => __ac.S.view.mode === 'training' && __ac.S.me.type === 'stachel' && __ac.S.me.skin === 1), 'TESTEN: gesperrter Brawler mit fremdem Skin läuft im Training');
  await pg.waitForTimeout(500); for (let k = 0; k < 5; k++) { const p = await at(pg, 'S.view.units[1]'); await pg.mouse.move(p.x, p.y); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(450); }
  const d = await pg.evaluate(() => [__ac.S.view.dps(), __ac.S.view.bestDps]); ok(d[1] > 200, 'Schadensanzeige zählt mit: ' + d.join(' / ')); await shot('schaden');
  await pg.keyboard.press('Escape'); await pg.click('#quit'); const p = await P(pg);
  ok(await pg.isVisible('#brawlers') && /Stachel/.test(await pg.textContent('#bdetail h2')) && !p.trophies && !p.games && p.coins === 100 && p.sel === 'funke', 'Zurück in der Auswahl, nichts gekauft und nichts verändert'); await ctx.close();
};
await Promise.all([pc(1280, 720), pc(1024, 600), handy('iPhone SE landscape', 'se-quer'), handy('iPhone 13', 'hoch'), handy('Pixel 7 landscape', 'pixel'), rest()].map(p => p.catch(e => { fails++; console.log('FEHL ' + e.message.split('\n').slice(0, 3).join(' | ')); })));
await browser.close(); srv.close();
if (errs.length) { fails++; console.log('Fehler im Browser:\n' + [...new Set(errs)].join('\n')); }
console.log(fails ? 'Training-Test: ' + fails + ' Fehler' : 'Training-Test ok'); process.exit(fails ? 1 : 0);
