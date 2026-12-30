// Spieltest wie ein Mensch am PC: Menü per Klick, dann eine ganze Runde mit echter Tastatur (WASD) und Maus (zielen, klicken).
// Ein „Gehirn“ liest nur den Spielzustand (so wie ein Mensch den Bildschirm) und entscheidet, wohin gelaufen und geschossen wird.
// Aufruf: node tests/playtest.mjs <modus> <brawler> <breite> <höhe> <botstufe> <name>   z. B.  node tests/playtest.mjs gems mira 1024 600 5 laptop
// Optionen (Umgebungsvariablen): VIDEO=1 (Video aufnehmen), HOLD=1 (Maustaste halten = Dauerfeuer), SUPKEY=right (Super per Rechtsklick), WELT=night (Welt festlegen: meadow, desert, snow, autumn, night, volcano), REGEL=turbo (Spaßregel aus AC.RULES, geht auch mit GAST), KARTE=1 (fertige Karte 1 bis 6 oder der Code einer eigenen)
// Ergebnis: test-output/playtest/<name>-<modus>-<brawler>/ mit log.txt, Bildern (Start, Spiel, besiegt, Ergebnis) und ggf. stuck-N.png
import { createRequire } from 'module';
import fs from 'fs';
import { brain } from './brain.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const start = require('./serve.cjs');
const [mode = 'bounty', brawler = 'junkie', W = '1280', H = '720', lvl = '4', tag = 'pc'] = process.argv.slice(2);
const PORT = 8800 + Math.floor(Math.random() * 150);
const OUT = `test-output/playtest/${tag}-${mode}-${brawler}/`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT + 'log.txt', s + '\n'); };
const srv = await start(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: +W, height: +H }, recordVideo: process.env.VIDEO ? { dir: OUT, size: { width: Math.round(W / 2), height: Math.round(H / 2) } } : undefined });
const pg = await ctx.newPage();
const errs = [];
pg.on('pageerror', e => errs.push('Seitenfehler: ' + e.message));
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
pg.on('requestfailed', r => errs.push('Anfrage fehlgeschlagen: ' + r.url()));
// GAST="60,50,2" (Verzögerung ms, Schwankung ms, Verlust %): nicht allein spielen, sondern als Gast in einem Raum, den ein zweites Fenster als Gastgeber öffnet
const GAST = process.env.GAST, NETQ = GAST ? (([l, j, o]) => `?local=1&lag=${l || 0}&jit=${j || 0}&loss=${o || 0}`)(GAST.split(',')) : '';
async function alsGast() {
  const host = await ctx.newPage(); host.on('pageerror', e => errs.push('Gastgeber: ' + e.message));
  await host.goto(`http://127.0.0.1:${PORT}/index.html${NETQ}`); await host.waitForFunction(() => window.__ac);
  await host.evaluate(([m, l, r]) => { __ac.setP({ mode: m, name: 'Gastgeber', trophies: 0, rule: r }); __ac.P.settings.lvl = l; __ac.P.settings.sound = 0; __ac.P.settings.music = 0; }, [mode, +lvl, process.env.REGEL || '']);
  const click = (p, s) => p.evaluate(q => document.querySelector(q).click(), s);
  await click(host, '#toFriends'); await click(host, '#createRoom'); await host.waitForFunction(() => __ac.L && __ac.L.code); const code = await host.innerText('#lCode');
  await pg.bringToFront(); await click(pg, '#toFriends'); await pg.fill('#joinCode', code); await click(pg, '#joinRoom'); await pg.waitForFunction(() => __ac.L && __ac.L.players.length > 1); await pg.waitForTimeout(400);
  await click(host, '#lStart'); await pg.waitForFunction(() => __ac.S && __ac.S.view); await host.evaluate(() => { __ac.S.me.isBot = true; });   // den Gastgeber spielt der Bot
  await pg.evaluate(() => { const v = __ac.S.view, W = AC.World.prototype; v.flowCache = new Map(); v.mapVer = 0; v.flow = W.flow; v.los = W.los; v.losMove = W.losMove; v.freeSpot = W.freeSpot; });   // Wegfindung für das Testgehirn
}
await pg.goto(`http://127.0.0.1:${PORT}/index.html${NETQ}`);
await pg.waitForSelector('#playBtn', { state: 'visible' }); await pg.evaluate(([w, r]) => { window.__ac.P.seen.tut = 1; if (w) window.__ac.setP({ world: w }); if (r) window.__ac.setP({ rule: r }); }, [process.env.WELT || '', process.env.REGEL || '']);   // ohne Einführung gleich in die Runde
await pg.waitForTimeout(400);
await pg.screenshot({ path: OUT + '01-start.png' });

// ---------- Menü wie ein Mensch ----------
const keysList = await pg.evaluate(() => [AC.BRAWLER_KEYS, AC.MODE_KEYS]);
const MK = keysList[1];
await pg.evaluate(k => { const o = window.__ac.P.own; if (!AC.starter(k)) o[k] = 1; window.__ac.setP({}); }, brawler);   // gehört dir schon: Hier geht es ums Spielen, nicht ums Freischalten
// Bot-Stufe von Hand einstellen
await pg.click('#lvlChip'); await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + '01b-stufe.png' }); await pg.click(`#lvls button:nth-child(${lvl})`); await pg.waitForTimeout(120); if (await pg.isVisible('#lvlOk')) await pg.click('#lvlOk'); await pg.waitForTimeout(200);
await pg.click('#toBrawlers'); await pg.waitForTimeout(300);
await pg.click(`#bgrid [data-k=${brawler}]`); await pg.waitForTimeout(200);
const selTxt = await pg.innerText('#bdetail .btn:not(.blue):not(.lvl)');
if (/WÄHLEN/.test(selTxt)) await pg.click('#bdetail .btn:not(.blue):not(.lvl)');
await pg.waitForTimeout(150);
await pg.screenshot({ path: OUT + '02-brawler.png' });
await pg.click('#brawlers [data-back]'); await pg.waitForTimeout(250);
await pg.click('#toModes'); await pg.waitForTimeout(300);
await pg.screenshot({ path: OUT + '03-modi.png' });
await pg.click(`#mgrid .mc:nth-child(${MK.indexOf(mode) + 1})`); await pg.waitForTimeout(300);
await pg.screenshot({ path: OUT + '04-home.png' });
const homeInfo = await pg.evaluate(() => ({ name: document.querySelector('#bName').textContent, mode: document.querySelector('#modeName').textContent, lvl: document.querySelector('#lvlHome').textContent }));
log('Menü:', JSON.stringify(homeInfo));

// FPS-Messung (nur messen)
await pg.evaluate(() => { const f = window.__ptf = { n: 0, slow: 0, worst: 0, last: performance.now(), sum: 0 };
  const tick = t => { const d = t - f.last; f.last = t; if (d < 1000) { f.n++; f.sum += d; if (d > 50) f.slow++; if (d > f.worst) f.worst = d; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
const t0 = Date.now();
const KARTE = process.env.KARTE;
if (GAST) await alsGast(); else if (KARTE) {   // auf einer Karte aus dem Baukasten: 1 bis 6 = fertige Karte, sonst der Code einer eigenen. Der Weg führt durch das Menü
  if (!/^[1-6]$/.test(KARTE)) await pg.evaluate(c => window.__ac.setP({ maps: [{ c, n: 'Eigene Karte' }] }), KARTE);
  await pg.click('#toModes'); await pg.waitForTimeout(250); await pg.click('.mc2 .mc:last-child'); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '05-karten.png' });
  const f = pg.locator(/^[1-6]$/.test(KARTE) ? `#mpFix .mapc:nth-child(${KARTE})` : '#mpOwn .mapc:nth-child(2)'); await f.scrollIntoViewIfNeeded(); await f.click(); await pg.waitForTimeout(250); await pg.click(`#mwModes [data-v=${mode}]`); await pg.screenshot({ path: OUT + '06-karte.png' }); await pg.click('#mwPlay');
} else await pg.click('#playBtn');
await pg.waitForFunction(() => window.__ac.S && window.__ac.S.view, null, { timeout: 5000 });
log('Spielstart nach', Date.now() - t0, 'ms');

// ---------- Gehirn (liest nur) ----------
await pg.evaluate(brain);

// ---------- Spielschleife mit echten Eingaben ----------
const held = new Set();
const setKey = async (k, on) => { if (on && !held.has(k)) { held.add(k); await pg.keyboard.down(k); } else if (!on && held.has(k)) { held.delete(k); await pg.keyboard.up(k); } };
const stats = { shots: 0, supers: 0, tricks: 0, stuck: 0, deathsSeen: 0, frames: 0, whys: {} };
let mouseHeld = false;
let lastPos = null, stillT = 0, shot = { at: [] }, firstDeathShot = false, lastLog = 0, lastShot = 0;
const shotsAt = [3, 25, 55, 90];
const tStart = Date.now();
let st = null, bossSt = ''; const bossN = {};
while (Date.now() - tStart < 210000) {
  st = await pg.evaluate(() => window.__ptBrain());
  if (st.menu) break;
  // Bosskampf: von jedem Angriff bis zu zwei Bilder kurz vor dem Einschlag (boss-<Zustand>-N.png)
  if (st.boss && st.boss.k > (st.boss.st === 'stun' ? .2 : .55) && st.boss.st !== 'walk' && st.boss.st !== 'rest' && st.boss.st !== bossSt && (bossN[st.boss.st] || 0) < 2) { bossSt = st.boss.st; const n = bossN[bossSt] = (bossN[bossSt] || 0) + 1; await pg.screenshot({ path: OUT + `boss-${bossSt}-${n}.png` }); }
  if (st.boss && st.boss.st === 'walk') bossSt = '';
  const el = (Date.now() - tStart) / 1000;
  if ((st.over || !st.alive) && mouseHeld) { mouseHeld = false; await pg.mouse.up(); }
  if (st.over) { for (const k of [...held]) await setKey(k, false); break; }
  if (!st.alive) { for (const k of [...held]) await setKey(k, false);
    if (!firstDeathShot) { firstDeathShot = true; stats.deathsSeen++; await pg.screenshot({ path: OUT + '06-besiegt.png' }); log('Besiegt bei t=' + st.t); }
    await pg.waitForTimeout(150); continue; }
  const [mx, my] = st.mv || [0, 0];
  await setKey('KeyW', my < -.38); await setKey('KeyS', my > .38); await setKey('KeyA', mx < -.38); await setKey('KeyD', mx > .38);
  if (st.aim) await pg.mouse.move(st.aim[0], st.aim[1]);
  if (process.env.HOLD) { // Maustaste gedrückt halten (Dauerfeuer des Spiels)
    if (st.fire && !mouseHeld) { mouseHeld = true; await pg.mouse.down(); stats.shots++; } else if (!st.fire && mouseHeld) { mouseHeld = false; await pg.mouse.up(); } }
  else if (st.fire && Date.now() - lastShot > 260) { lastShot = Date.now(); await pg.mouse.down(); await pg.mouse.up(); stats.shots++; }
  if (st.doSup) { if (process.env.SUPKEY === 'right' && st.aim) await pg.mouse.click(st.aim[0], st.aim[1], { button: 'right' }); else await pg.keyboard.press('Space'); stats.supers++; }
  if (st.doTrick) { await pg.keyboard.press('KeyQ'); if (++stats.tricks <= 2) { await pg.waitForTimeout(90); await pg.screenshot({ path: OUT + `trick-${stats.tricks}.png` }); } }
  stats.whys[st.why] = (stats.whys[st.why] || 0) + 1;
  // Hängen geblieben? (Tasten gedrückt, aber kaum Bewegung)
  if (lastPos && (mx || my) && Math.hypot(st.x - lastPos[0], st.y - lastPos[1]) < 2) { stillT += 1; if (stillT === 25) { stats.stuck++; log('Hängt fest bei', st.x, st.y, 'Grund', st.why); await pg.screenshot({ path: OUT + `stuck-${stats.stuck}.png` }); } } else stillT = 0;
  lastPos = [st.x, st.y];
  if (shotsAt.length && el >= shotsAt[0]) { shotsAt.shift(); await pg.screenshot({ path: OUT + `05-spiel-${Math.round(el)}s.png` }); }
  if (el - lastLog >= 10) { lastLog = el; log(`t=${st.t}s Leben ${st.hp}/${st.maxHp} Munition ${st.ammo} Super-Ladung ${st.sup} Kills ${st.kills} Tode ${st.deaths} Punkte ${JSON.stringify(st.score)} Edelst. ${st.gems} Würfel ${st.cubes} Ziel ${st.why}${st.boss ? ' Boss ' + st.boss.hp + ' % Phase ' + (st.boss.ph + 1) : ''}`); }
  await pg.waitForTimeout(45);
}
for (const k of [...held]) await setKey(k, false);
// Ergebnis abwarten
try { await pg.waitForSelector('#result.on, #result:not([hidden])', { timeout: 8000 }); } catch (e) {}
await pg.waitForTimeout(900);
await pg.screenshot({ path: OUT + '07-ergebnis.png' });
const res = await pg.evaluate(() => ({ screen: (document.querySelector('.scr.on') || {}).id, title: (document.querySelector('#rTitle') || {}).textContent, delta: (document.querySelector('#rDelta') || {}).textContent, sub: (document.querySelector('#rSub') || {}).textContent }));
const fps = await pg.evaluate(() => { const f = window.__ptf; return { fps: Math.round(1000 / (f.sum / f.n)), slow: f.slow, worst: Math.round(f.worst), frames: f.n }; });
log('Ergebnis:', JSON.stringify(res));
log('Letzter Stand:', JSON.stringify(st));
log('Statistik:', JSON.stringify(stats), 'Bilder/s:', JSON.stringify(fps));
if (res.screen === 'result') { await pg.click('#rNext'); await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '08-danach.png' });
  log('Nach WEITER:', await pg.evaluate(() => (document.querySelector('.scr.on') || {}).id), 'Trophäen', await pg.innerText('#pTro')); }
log('Fehler:', errs.length ? JSON.stringify(errs.slice(0, 10)) : 'keine');
await ctx.close(); await browser.close(); srv.close();
