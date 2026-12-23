// Tastatur- und Maustest mit echten Eingaben: Enter/Leertaste auf Brawler- und Modus-Karten, Escape (zurück, Dialoge, Pause an/aus),
// gehaltene Enter-Taste startet nur ein Spiel, ein Mausklick = genau ein Schuss, gehaltene Maustaste = Dauerfeuer, Aufgeben mit Sicherheitsfrage, Zurück-Taste des Browsers.
// Aufruf: npm run keys   oder   node tests/keyboard.mjs [breite] [höhe]   (Bilder in test-output/keyboard-BxH/)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const start = require('./serve.cjs');
const [W = '1280', H = '720'] = process.argv.slice(2);
const OUT = `test-output/keyboard-${W}x${H}/`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9000 + Math.floor(Math.random() * 100);
const srv = await start(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: +W, height: +H } });
const pg = await ctx.newPage();
const errs = [];
pg.on('pageerror', e => errs.push('Seitenfehler: ' + e.message));
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FEHL ') + msg); if (!cond) fails++; };
const scr = () => pg.evaluate(() => (document.querySelector('.scr.on') || {}).id);
const on = id => pg.evaluate(i => document.getElementById(i).classList.contains('on'), id);
await pg.goto(`http://127.0.0.1:${PORT}/index.html`);
await pg.waitForSelector('#playBtn', { state: 'visible' }); await pg.evaluate(() => { window.__ac.P.seen.tut = 1; window.__ac.P.special = 0; });   // ohne Extras: auf Glatteis stünde man nach dem Loslassen nicht sofort
await pg.waitForTimeout(300);

// 1) Brawler-Menü nur mit Tastatur
await pg.focus('#toBrawlers'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(250);
ok(await scr() === 'brawlers', 'Enter auf BRAWLER öffnet die Brawler-Liste');
await pg.focus('#bgrid .bc:nth-child(2)'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
let st = await pg.evaluate(() => ({ sel: [...document.querySelectorAll('#bgrid .bc')].findIndex(c => c.classList.contains('sel')), foc: [...document.querySelectorAll('#bgrid .bc')].indexOf(document.activeElement), name: document.querySelector('#bdetail h2').textContent, role: document.querySelector('#bgrid .bc:nth-child(2)').getAttribute('role') }));
ok(st.sel === 1 && st.foc === 1, `Enter auf Karte 2 wählt sie aus und der Fokus bleibt dort (sel=${st.sel}, fokus=${st.foc}, ${st.name})`);
ok(st.role === 'button', 'Karten sind als Knopf ausgezeichnet (role=button)');
await pg.keyboard.press('Tab'); await pg.keyboard.press(' '); await pg.waitForTimeout(200);
st = await pg.evaluate(() => ({ sel: [...document.querySelectorAll('#bgrid .bc')].findIndex(c => c.classList.contains('sel')), name: document.querySelector('#bdetail h2').textContent }));
ok(st.sel === 2, `Tab und Leertaste wählen Karte 3 (sel=${st.sel}, ${st.name})`);
await pg.screenshot({ path: OUT + '01-brawler-tastatur.png' });
await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
ok(await scr() === 'home', 'Escape geht zurück zum Startbildschirm');

// 2) Modus mit Tastatur wählen
const MK = await pg.evaluate(() => AC.MODE_KEYS);
await pg.focus('#toModes'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(250);
ok(await scr() === 'modes', 'Enter auf MODUS öffnet die Modi');
await pg.focus('#mgrid .mc:nth-child(2)'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(250);
st = await pg.evaluate(() => ({ s: (document.querySelector('.scr.on') || {}).id, mode: window.__ac.P.mode }));
ok(st.s === 'home' && st.mode === MK[1], `Enter auf Modus 2 wählt ${MK[1]} und geht zurück (${st.s}, ${st.mode})`);

// 3) Einstellungen mit Escape schließen
await pg.click('#setBtn'); await pg.waitForTimeout(250);
ok(await on('settings'), 'Einstellungen offen');
// Lichtblitze: Normal oder Sanft, gilt sofort und bleibt gespeichert. „Fortschritt löschen“ setzt alles zurück, auch die Farben
const seg = (k, v) => pg.click(`#settings .seg[data-key="${k}"] button[data-v="${v}"]`), soft = () => pg.evaluate(() => [AC.soft, JSON.parse(localStorage.arenaclash2_profile).settings.flash, AC.COL.ally].join());
const col0 = await pg.evaluate(() => AC.COL.ally); ok(await soft() === `false,1,${col0}`, 'Lichtblitze stehen auf Normal'); await seg('flash', 0); await seg('cb', 1); const s1 = await soft(); ok(s1.startsWith('true,0,') && !s1.endsWith(col0), 'Lichtblitze auf Sanft und Farben auf Farbenblind gelten sofort');
await pg.click('#resetBtn'); await pg.click('#cYes'); await pg.waitForTimeout(150); ok(await soft() === `false,1,${col0}`, 'Fortschritt löschen stellt auch Lichtblitze und Farben zurück'); await pg.evaluate(m => { __ac.P.seen.tut = 1; __ac.P.special = 0; __ac.P.mode = m; }, MK[1]); await pg.click('#setBtn'); await pg.waitForTimeout(150);
await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
ok(!(await on('settings')), 'Escape schließt die Einstellungen');

// 4) Enter auf SPIELEN gedrückt halten: genau ein Spielstart, keine Mehrfach-Klicks
await pg.focus('#playBtn'); await pg.keyboard.down('Enter'); await pg.waitForTimeout(300);
await pg.evaluate(() => { window.__s0 = window.__ac.S; });
for (let i = 0; i < 6; i++) { await pg.keyboard.down('Enter'); await pg.waitForTimeout(120); }   // Wiederholungen (repeat=true)
await pg.keyboard.up('Enter'); await pg.waitForTimeout(200);
st = await pg.evaluate(() => ({ s: (document.querySelector('.scr.on') || {}).id || 'game', same: window.__s0 === window.__ac.S && !!window.__ac.S, act: document.activeElement && document.activeElement.tagName }));
ok(st.s === 'game' && st.same, `Gehaltenes Enter startet genau ein Spiel (${st.s}, gleiche Sitzung: ${st.same}, Fokus: ${st.act})`);

// 5) Escape: Pause an und aus
await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
st = await pg.evaluate(() => ({ p: document.getElementById('pause').classList.contains('on'), paused: window.__ac.S.paused, t: window.__ac.S.view.time }));
ok(st.p && st.paused, 'Escape öffnet die Pause und hält das Spiel an');
await pg.waitForTimeout(500);
const t2 = await pg.evaluate(() => window.__ac.S.view.time);
ok(Math.abs(t2 - st.t) < .05, `Spielzeit steht in der Pause (${st.t.toFixed(2)} → ${t2.toFixed(2)})`);
await pg.screenshot({ path: OUT + '02-pause.png' });
await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
st = await pg.evaluate(() => ({ p: document.getElementById('pause').classList.contains('on'), paused: window.__ac.S.paused, t: window.__ac.S.view.time }));
ok(!st.p && !st.paused && st.t > t2, 'Zweites Escape setzt das Spiel fort');

// 6) Dauerfeuer: Maustaste 1,2 s halten
const me0 = await pg.evaluate(() => { const c = window.__ac.cam, m = window.__ac.S.me; return { x: (m.x + 200 - c.x) * c.scale + innerWidth / 2, y: (m.y - c.y) * c.scale + innerHeight / 2, ammo: m.ammo }; });
await pg.mouse.move(me0.x, me0.y);
// Einzelner Klick wie ein Mensch (Taste 120 ms gedrückt) = genau ein Schuss
await pg.waitForTimeout(2200);
const a0 = await pg.evaluate(() => window.__ac.S.me.ammo);
await pg.mouse.down(); await pg.waitForTimeout(120); await pg.mouse.up(); await pg.waitForTimeout(60);
const a1 = await pg.evaluate(() => window.__ac.S.me.ammo);
ok(a0 - a1 > .6 && a0 - a1 < 1.4, `Ein Klick (120 ms) verbraucht genau 1 Munition (${a0.toFixed(2)} → ${a1.toFixed(2)})`);
await pg.waitForTimeout(2200);
const ammoTrace = [];
const aStart = await pg.evaluate(() => window.__ac.S.me.ammo);
await pg.mouse.down();
for (let i = 0; i < 12; i++) { await pg.waitForTimeout(100); ammoTrace.push(await pg.evaluate(() => +window.__ac.S.me.ammo.toFixed(2))); }
await pg.mouse.up();
let drops = 0; let prev = aStart; for (const a of ammoTrace) { if (a < prev - .5) drops++; prev = a; }
ok(drops >= 3 && ammoTrace[0] > aStart - 1.5, `Gehaltene Maustaste: 1 Schuss sofort, dann Dauerfeuer (${drops} Schüsse in 1,2 s, Munition ${aStart.toFixed(2)} → ${ammoTrace.join(' ')})`);

// 6a) Trick: Q löst ihn genau einmal aus, auch wenn die Taste gehalten wird. In der Pause danach steht da, wie lange noch, und die mittlere Maustaste geht auch
{ const tr = () => pg.evaluate(() => ({ n: __ac.S.me.trN, t: __ac.S.me.trT - __ac.S.view.time })), frei = () => pg.evaluate(() => { const m = __ac.S.me; m.alive = true; m.hp = m.maxHp; m.dash = null; m.air = false; m.stunUntil = 0; m.trT = 0; });
  const cd = await pg.evaluate(() => AC.TRICKS[__ac.S.me.type].cd); await frei(); const n0 = (await tr()).n; await pg.keyboard.down('KeyQ'); await pg.waitForTimeout(60); for (let i = 0; i < 4; i++) { await pg.keyboard.down('KeyQ'); await pg.waitForTimeout(30); } await pg.keyboard.up('KeyQ'); let t = await tr();
  ok(t.n === n0 + 1 && t.t > cd - 1.5 && t.t <= cd, `Q löst den Trick genau einmal aus, danach ${cd} s Pause (${t.t.toFixed(1)})`);
  await pg.keyboard.press('KeyQ'); await pg.waitForTimeout(40); t = await tr(); ok(t.n === n0 + 1, 'In der Pause passiert nichts');
  await frei(); await pg.mouse.down({ button: 'middle' }); await pg.mouse.up({ button: 'middle' }); await pg.waitForTimeout(60); t = await tr(); ok(t.n === n0 + 2, 'Die mittlere Maustaste löst ihn auch aus');
  await frei(); await pg.keyboard.press('Escape'); await pg.keyboard.press('KeyQ'); await pg.waitForTimeout(60); t = await tr(); ok(t.n === n0 + 2 && await on('pause'), 'In der Pause (Escape) geht er nicht'); await pg.keyboard.press('Escape'); }

// 6b) Emotes: Ziffer = sofort, E = Auswahl auf/zu, Escape schließt nur die Auswahl
await pg.evaluate(() => { const m = window.__ac.S.me; m.alive = true; m.hp = m.maxHp; m.shieldUntil = window.__ac.S.view.time + 20; });
await pg.keyboard.press('Digit3'); await pg.waitForTimeout(120);
st = await pg.evaluate(() => ({ e: window.__ac.S.me._emo, on: document.getElementById('emoPanel').classList.contains('on') }));
ok(st.e === 2 && !st.on, `Taste 3 zeigt sofort das Emote „Wütend“ (${st.e})`);
await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150);
ok(await on('emoPanel'), 'E öffnet die Emote-Auswahl');
await pg.screenshot({ path: OUT + '03-emotes.png' });
await pg.keyboard.press('Escape'); await pg.waitForTimeout(120);
st = await pg.evaluate(() => ({ on: document.getElementById('emoPanel').classList.contains('on'), p: document.getElementById('pause').classList.contains('on') }));
ok(!st.on && !st.p, 'Escape schließt die Auswahl, ohne zu pausieren');

// 7) Aufgeben mit Sicherheitsfrage (Testprofil mit Trophäen)
await pg.evaluate(() => window.__ac.setP({ trophies: 20 }));
const tro0 = await pg.evaluate(() => window.__ac.P.trophies);
await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
await pg.click('#quit'); await pg.waitForTimeout(250);
st = await pg.evaluate(() => ({ c: document.getElementById('confirm').classList.contains('on'), txt: document.getElementById('cText').textContent, paused: window.__ac.S && window.__ac.S.paused }));
ok(st.c && /aufgeben/i.test(st.txt) && st.paused, `AUFGEBEN fragt nach und das Spiel bleibt angehalten („${st.txt.replace(/\n/g, ' / ')}“)`);
await pg.screenshot({ path: OUT + '03-aufgeben-frage.png' });
await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
st = await pg.evaluate(() => ({ c: document.getElementById('confirm').classList.contains('on'), p: document.getElementById('pause').classList.contains('on'), s: (document.querySelector('.scr.on') || {}).id || 'game', tro: window.__ac.P.trophies }));
ok(!st.c && st.p && st.s === 'game' && st.tro === tro0, 'Escape bei der Frage = Nein: zurück in die Pause, keine Trophäen verloren');
await pg.click('#quit'); await pg.waitForTimeout(250);
await pg.click('#cYes'); await pg.waitForTimeout(400);
st = await pg.evaluate(() => ({ s: (document.querySelector('.scr.on') || {}).id, tro: window.__ac.P.trophies, S: !!window.__ac.S }));
ok(st.s === 'home' && !st.S && st.tro === tro0 - 4, `JA: zurück zum Start, ${tro0} → ${st.tro} Trophäen`);
await pg.screenshot({ path: OUT + '04-nach-aufgeben.png' });

// 8) Zurück-Taste des Browsers (am Handy auch das Wischen vom Rand): wirkt wie Escape, statt mitten in der Runde das Spiel zu verlassen
const zurueck = async () => { await pg.goBack({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(150); }, da = () => /index\.html/.test(pg.url());
await pg.click('#toBrawlers'); await zurueck(); ok(da() && await scr() === 'home', 'Zurück-Taste in der Brawler-Liste führt zum Startbildschirm');
await pg.click('#setBtn'); await zurueck(); ok(da() && !(await on('settings')) && await scr() === 'home', 'Zurück-Taste schließt ein Fenster');
await pg.click('#playBtn'); await pg.waitForFunction(() => window.__ac.S); await zurueck(); ok(da() && await on('pause') && await pg.evaluate(() => __ac.S.paused), 'Zurück-Taste mitten in der Runde: Pause statt Spiel weg');
await pg.click('#resume'); await zurueck(); ok(da() && await on('pause'), 'Das klappt auch ein zweites Mal'); await zurueck(); ok(da() && !(await on('pause')) && await pg.evaluate(() => !!__ac.S && !__ac.S.paused), 'Noch einmal Zurück: weiterspielen');
await pg.evaluate(() => { __ac.S.view.finish({ winTeam: 0 }); __ac.step(2); __ac.S.endAt = 1; __ac.step(1); }); await pg.waitForSelector('#result.on'); await zurueck(); ok(da() && await scr() === 'home', 'Beim Ergebnis führt Zurück ins Menü');
await zurueck(); await pg.waitForTimeout(300); ok(!da(), 'Auf dem Startbildschirm verlässt Zurück das Spiel ganz normal');

console.log('Fehler im Browser:', errs.length ? JSON.stringify(errs) : 'keine');
console.log(fails ? `${fails} Prüfung(en) fehlgeschlagen` : 'Alle Tastatur-Prüfungen ok');
await ctx.close(); await browser.close(); srv.close();
process.exit(fails ? 1 : 0);
