// Handy-Spieltest mit echten Touch-Gesten (CDP Input.dispatchTouchEvent): Menü per Tippen, linker Daumen = laufen,
// rechter Daumen = ziehen und loslassen (Schuss), kurz tippen = Auto-Ziel, Stern-Knopf ziehen = Super.
// Aufruf: node tests/playtest-touch.mjs <modus> <brawler> "<gerät>" <botstufe> <name>   z. B.  node tests/playtest-touch.mjs gems junkie "Pixel 7 landscape" 4 handy
// Geräte: Namen aus Playwright (z. B. "iPhone SE landscape", "Pixel 7"). Optionen: VIDEO=1, CPU=4 (Prozessor 4× bremsen, prüft den Sparmodus), REGEL=turbo (Spaßregel aus AC.RULES), KARTE=1 (fertige Karte 1 bis 6 oder der Code einer eigenen)
// Ergebnis: test-output/playtest/<name>-<modus>-<brawler>/ mit log.txt und Bildern
import { createRequire } from 'module';
import fs from 'fs';
import { brain } from './brain.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const start = require('./serve.cjs');
const [mode = 'gems', brawler = 'junkie', dev = 'Pixel 7 landscape', lvl = '4', tag = 'handy'] = process.argv.slice(2);
const PORT = 8900 + Math.floor(Math.random() * 90);
const OUT = `test-output/playtest/${tag}-${mode}-${brawler}/`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT + 'log.txt', s + '\n'); };
const srv = await start(PORT);
const browser = await chromium.launch();
const D = devices[dev]; if (!D) throw new Error('Gerät unbekannt: ' + dev);
const ctx = await browser.newContext({ ...D, recordVideo: process.env.VIDEO ? { dir: OUT, size: { width: D.viewport.width, height: D.viewport.height } } : undefined });
const pg = await ctx.newPage();
const W = D.viewport.width, H = D.viewport.height;
log('Gerät:', dev, W + '×' + H);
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
await pg.waitForTimeout(500);
await pg.screenshot({ path: OUT + '01-start.png' });
if (await pg.evaluate(() => getComputedStyle(document.getElementById('rotate')).display !== 'none')) { log('Hinweis „Handy drehen“ sichtbar → „Trotzdem spielen“'); await pg.tap('#rotOk'); await pg.waitForTimeout(250); }
log('Touch-Modus beim Start:', await pg.evaluate(() => matchMedia('(pointer:coarse)').matches));
// Knöpfe groß genug für den Daumen? (mind. 44×44 CSS-Pixel)
// Tippfläche: sichtbarer Knopf plus unsichtbare Vergrößerung über ::after mit negativem inset.
// inset zählt ab der Innenkante des Rahmens, und overflow:hidden am Knopf schneidet die Vergrößerung ab.
const small = await pg.evaluate(() => [...document.querySelectorAll('#home button, #home .btn')].filter(b => b.offsetParent).map(b => {
  const r = b.getBoundingClientRect(), cs = getComputedStyle(b), a = getComputedStyle(b, '::after');
  const hit = a.content !== 'none' && a.position === 'absolute' && a.pointerEvents !== 'none' && cs.overflow === 'visible';
  const grow = side => hit ? Math.max(0, -(parseFloat(a[side]) || 0) - parseFloat(cs['border-' + side + '-width'])) : 0;
  return { id: b.id || b.textContent.trim().slice(0, 12), w: Math.round(r.width + grow('left') + grow('right')), h: Math.round(r.height + grow('top') + grow('bottom')) };
}).filter(r => r.w < 44 || r.h < 44));
log('Zu kleine Knöpfe auf dem Startbildschirm:', small.length ? JSON.stringify(small) : 'keine');
const outside = await pg.evaluate(() => [...document.querySelectorAll('#home button, #home .btn')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.textContent.trim().slice(0, 12), r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] }; }).filter(o => o.r[0] < 0 || o.r[1] < 0 || o.r[2] > innerWidth || o.r[3] > innerHeight));
log('Knöpfe außerhalb des Bildschirms:', outside.length ? JSON.stringify(outside) : 'keine');

// ---------- Menü per Tippen ----------
const MK = await pg.evaluate(() => AC.MODE_KEYS);
await pg.evaluate(k => { const o = window.__ac.P.own; if (!AC.starter(k)) o[k] = 1; window.__ac.setP({}); }, brawler);   // gehört dir schon: Hier geht es ums Spielen, nicht ums Freischalten
// Bot-Stufe von Hand einstellen
await pg.tap('#lvlChip'); await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + '01b-stufe.png' }); await pg.tap(`#lvls button:nth-child(${lvl})`); await pg.waitForTimeout(120); if (await pg.isVisible('#lvlOk')) await pg.tap('#lvlOk'); await pg.waitForTimeout(200);
await pg.tap('#toBrawlers'); await pg.waitForTimeout(350);
const card = `#bgrid [data-k=${brawler}]`;
await pg.locator(card).scrollIntoViewIfNeeded(); await pg.tap(card); await pg.waitForTimeout(250);
await pg.screenshot({ path: OUT + '02-brawler.png' });
const selTxt = await pg.innerText('#bdetail .btn:not(.blue):not(.lvl)');
if (/WÄHLEN/.test(selTxt)) { await pg.locator('#bdetail .btn:not(.blue):not(.lvl)').scrollIntoViewIfNeeded(); await pg.tap('#bdetail .btn:not(.blue):not(.lvl)'); }
await pg.waitForTimeout(150);
await pg.tap('#brawlers [data-back]'); await pg.waitForTimeout(300);
await pg.tap('#toModes'); await pg.waitForTimeout(350);
await pg.screenshot({ path: OUT + '03-modi.png' });
const mc = `#mgrid .mc:nth-child(${MK.indexOf(mode) + 1})`; await pg.locator(mc).scrollIntoViewIfNeeded(); await pg.tap(mc); await pg.waitForTimeout(350);
await pg.screenshot({ path: OUT + '04-home.png' });
log('Menü:', JSON.stringify(await pg.evaluate(() => ({ name: document.querySelector('#bName').textContent, mode: document.querySelector('#modeName').textContent, lvl: document.querySelector('#lvlHome').textContent }))));
await pg.evaluate(() => { const f = window.__ptf = { n: 0, slow: 0, worst: 0, last: performance.now(), sum: 0 };
  const tick = t => { const d = t - f.last; f.last = t; if (d < 1000) { f.n++; f.sum += d; if (d > 50) f.slow++; if (d > f.worst) f.worst = d; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
if (process.env.CPU) { const c0 = await ctx.newCDPSession(pg); await c0.send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU }); log('CPU gebremst x' + process.env.CPU); }
const t0 = Date.now();
const KARTE = process.env.KARTE;
if (GAST) await alsGast(); else if (KARTE) {   // auf einer Karte aus dem Baukasten: 1 bis 6 = fertige Karte, sonst der Code einer eigenen. Der Weg führt durch das Menü
  if (!/^[1-6]$/.test(KARTE)) await pg.evaluate(c => window.__ac.setP({ maps: [{ c, n: 'Eigene Karte' }] }), KARTE);
  await pg.tap('#toModes'); await pg.waitForTimeout(250); await pg.tap('.mc2 .mc:last-child'); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '05-karten.png' });
  const f = pg.locator(/^[1-6]$/.test(KARTE) ? `#mpFix .mapc:nth-child(${KARTE})` : '#mpOwn .mapc:nth-child(2)'); await f.scrollIntoViewIfNeeded(); await f.tap(); await pg.waitForTimeout(250); await pg.tap(`#mwModes [data-v=${mode}]`); await pg.screenshot({ path: OUT + '06-karte.png' }); await pg.tap('#mwPlay');
} else await pg.tap('#playBtn');
await pg.waitForFunction(() => window.__ac.S && window.__ac.S.view, null, { timeout: 8000 });
log('Spielstart nach', Date.now() - t0, 'ms');
setTimeout(async () => { try { log('Nach 20 s: lowFx', await pg.evaluate(() => !!AC.lowFx), 'Zoom', await pg.evaluate(() => +window.__ac.cam.scale.toFixed(3)), 'sichtbar', await pg.evaluate(() => Math.round(innerWidth / window.__ac.cam.scale) + '×' + Math.round(innerHeight / window.__ac.cam.scale) + ' Weltpixel')); } catch (e) {} }, 20000);

// ---------- Gehirn (liest nur) ----------
await pg.evaluate(brain);

// ---------- Spielschleife mit echten Touch-Gesten ----------
const cdp = await ctx.newCDPSession(pg);
const fingers = {};  // id -> {x,y}
const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ x: p.x, y: p.y, id: p.id, radiusX: 9, radiusY: 9, force: 1 })) });
const all = () => Object.entries(fingers).map(([id, p]) => ({ id: +id, x: p.x, y: p.y }));
const down = async (id, x, y) => { fingers[id] = { x, y }; await send('touchStart', all()); };
const move = async (id, x, y) => { fingers[id] = { x, y }; await send('touchMove', all()); };
const up = async id => { const p = fingers[id]; if (!p) return; delete fingers[id]; await send('touchEnd', [{ id, x: p.x, y: p.y }]); };
// Daumen liegen dort, wo das Spiel die Kreise zeigt (links laufen, rechts zielen, Stern = Super)
const pos = await pg.evaluate(() => { const u = window.__ac.ui, p = o => ({ x: Math.round(o.x), y: Math.round(o.y) }); return { ML: p(u.moveHome), AR: p(u.aimHome), SB: p(u.superBtn), TB: p(u.trickBtn) }; });
const { ML, AR, SB, TB } = pos;
const stats = { shots: 0, taps: 0, supers: 0, tricks: 0, stuck: 0, deathsSeen: 0, whys: {} };
let lastPos = null, stillT = 0, firstDeathShot = false, lastLog = 0, lastShot = 0, moving = false;
const shotsAt = [3, 25, 55, 90];
const tStart = Date.now();
let st = null, bossSt = ''; const bossN = {};
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
while (Date.now() - tStart < 210000) {
  st = await pg.evaluate(() => window.__ptBrain());
  if (st.menu) break;
  // Bosskampf: von jedem Angriff bis zu zwei Bilder kurz vor dem Einschlag (boss-<Zustand>-N.png)
  if (st.boss && st.boss.k > (st.boss.st === 'stun' ? .2 : .55) && st.boss.st !== 'walk' && st.boss.st !== 'rest' && st.boss.st !== bossSt && (bossN[st.boss.st] || 0) < 2) { bossSt = st.boss.st; const n = bossN[bossSt] = (bossN[bossSt] || 0) + 1; await pg.screenshot({ path: OUT + `boss-${bossSt}-${n}.png` }); }
  if (st.boss && st.boss.st === 'walk') bossSt = '';
  const el = (Date.now() - tStart) / 1000;
  if (st.over || !st.alive) { for (const id of Object.keys(fingers)) await up(+id); moving = false; }
  if (st.over) break;
  if (!st.alive) { if (!firstDeathShot) { firstDeathShot = true; stats.deathsSeen++; await pg.screenshot({ path: OUT + '06-besiegt.png' }); log('Besiegt bei t=' + st.t); }
    await pg.waitForTimeout(150); continue; }
  const [mx, my] = st.mv || [0, 0];
  // Linker Daumen: auflegen und in Laufrichtung schieben (60 px), loslassen zum Stehenbleiben
  if (mx || my) { if (!moving) { moving = true; await down(0, ML.x, ML.y); } await move(0, ML.x + mx * 60, ML.y + my * 60); }
  else if (moving) { moving = false; await up(0); }
  // Rechter Daumen: in Zielrichtung ziehen und loslassen = Schuss; nah dran: kurz tippen = Auto-Ziel
  if (st.fire && st.aimW && Date.now() - lastShot > 300) { lastShot = Date.now();
    if (st.close && stats.shots % 3 === 2) { await down(1, AR.x, AR.y); await pg.waitForTimeout(40); await up(1); stats.taps++; }
    else { const [dx, dy] = norm(st.aimW[0], st.aimW[1]); const len = Math.min(90, 30 + Math.hypot(st.aimW[0], st.aimW[1]) / 6);
      await down(1, AR.x, AR.y); await pg.waitForTimeout(30); await move(1, AR.x + dx * len * .5, AR.y + dy * len * .5); await pg.waitForTimeout(30);
      await move(1, AR.x + dx * len, AR.y + dy * len); await pg.waitForTimeout(40); await up(1); }
    stats.shots++; }
  // Super: Stern-Knopf berühren, in Zielrichtung ziehen, loslassen
  if (st.doSup && st.aimW) { const sb = SB; const [dx, dy] = norm(st.aimW[0], st.aimW[1]);
    await down(2, sb.x, sb.y); await pg.waitForTimeout(40); await move(2, sb.x + dx * 50, sb.y + dy * 50); await pg.waitForTimeout(40);
    await move(2, sb.x + dx * 85, sb.y + dy * 85); await pg.waitForTimeout(60); await up(2); stats.supers++; }
  // Trick: türkisen Knopf antippen, der linke Daumen läuft dabei weiter
  if (st.doTrick) { await down(3, TB.x, TB.y); await pg.waitForTimeout(50); await up(3); if (++stats.tricks <= 2) { await pg.waitForTimeout(90); await pg.screenshot({ path: OUT + `trick-${stats.tricks}.png` }); } }
  stats.whys[st.why] = (stats.whys[st.why] || 0) + 1;
  if (lastPos && (mx || my) && Math.hypot(st.x - lastPos[0], st.y - lastPos[1]) < 2) { stillT += 1; if (stillT === 25) { stats.stuck++; log('Hängt fest bei', st.x, st.y, 'Grund', st.why); await pg.screenshot({ path: OUT + `stuck-${stats.stuck}.png` }); } } else stillT = 0;
  lastPos = [st.x, st.y];
  if (shotsAt.length && el >= shotsAt[0]) { shotsAt.shift(); await pg.screenshot({ path: OUT + `05-spiel-${Math.round(el)}s.png` }); }
  if (el - lastLog >= 10) { lastLog = el; log(`t=${st.t}s Leben ${st.hp}/${st.maxHp} Munition ${st.ammo} Super-Ladung ${st.sup} Kills ${st.kills} Tode ${st.deaths} Punkte ${JSON.stringify(st.score)} Edelst. ${st.gems} Würfel ${st.cubes} Ziel ${st.why}`); }
  await pg.waitForTimeout(45);
}
for (const id of Object.keys(fingers)) await up(+id);
// Ergebnis abwarten
try { await pg.waitForSelector('#result.on, #result:not([hidden])', { timeout: 8000 }); } catch (e) {}
await pg.waitForTimeout(900);
await pg.screenshot({ path: OUT + '07-ergebnis.png' });
const res = await pg.evaluate(() => ({ screen: (document.querySelector('.scr.on') || {}).id, title: (document.querySelector('#rTitle') || {}).textContent, delta: (document.querySelector('#rDelta') || {}).textContent, sub: (document.querySelector('#rSub') || {}).textContent }));
const fps = await pg.evaluate(() => { const f = window.__ptf; return { fps: Math.round(1000 / (f.sum / f.n)), slow: f.slow, worst: Math.round(f.worst), frames: f.n }; });
log('Ergebnis:', JSON.stringify(res));
log('Letzter Stand:', JSON.stringify(st));
log('Statistik:', JSON.stringify(stats), 'Bilder/s:', JSON.stringify(fps));
if (res.screen === 'result') { await pg.tap('#rNext'); await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '08-danach.png' });
  log('Nach WEITER:', await pg.evaluate(() => (document.querySelector('.scr.on') || {}).id), 'Trophäen', await pg.innerText('#pTro')); }
log('Fehler:', errs.length ? JSON.stringify(errs.slice(0, 10)) : 'keine');
await ctx.close(); await browser.close(); srv.close();
