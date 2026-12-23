// Handy-Spieltest mit echten Touch-Gesten (CDP Input.dispatchTouchEvent): Menü per Tippen, linker Daumen = laufen,
// rechter Daumen = ziehen und loslassen (Schuss), kurz tippen = Auto-Ziel, Stern-Knopf ziehen = Super.
// Aufruf: node tests/playtest-touch.mjs <modus> <brawler> "<gerät>" <botstufe> <name>   z. B.  node tests/playtest-touch.mjs gems junkie "Pixel 7 landscape" 4 handy
// Geräte: Namen aus Playwright (z. B. "iPhone SE landscape", "Pixel 7"). Optionen: VIDEO=1, CPU=4 (Prozessor 4× bremsen, prüft den Sparmodus)
// Ergebnis: test-output/playtest/<name>-<modus>-<brawler>/ mit log.txt und Bildern
import { createRequire } from 'module';
import fs from 'fs';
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
  await host.evaluate(([m, l]) => { __ac.setP({ mode: m, name: 'Gastgeber', trophies: 0 }); __ac.P.settings.lvl = l; __ac.P.settings.sound = 0; __ac.P.settings.music = 0; }, [mode, +lvl]);
  const click = (p, s) => p.evaluate(q => document.querySelector(q).click(), s);
  await click(host, '#toFriends'); await click(host, '#createRoom'); await host.waitForFunction(() => __ac.L && __ac.L.code); const code = await host.innerText('#lCode');
  await pg.bringToFront(); await click(pg, '#toFriends'); await pg.fill('#joinCode', code); await click(pg, '#joinRoom'); await pg.waitForFunction(() => __ac.L && __ac.L.players.length > 1); await pg.waitForTimeout(400);
  await click(host, '#lStart'); await pg.waitForFunction(() => __ac.S && __ac.S.view); await host.evaluate(() => { __ac.S.me.isBot = true; });   // den Gastgeber spielt der Bot
  await pg.evaluate(() => { const v = __ac.S.view, W = AC.World.prototype; v.flowCache = new Map(); v.mapVer = 0; v.flow = W.flow; v.los = W.los; v.losMove = W.losMove; v.freeSpot = W.freeSpot; });   // Wegfindung für das Testgehirn
}
await pg.goto(`http://127.0.0.1:${PORT}/index.html${NETQ}`);
await pg.waitForSelector('#playBtn', { state: 'visible' }); await pg.evaluate(() => { window.__ac.P.seen.tut = 1; });   // ohne Einführung gleich in die Runde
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
const [BK, MK] = await pg.evaluate(() => [AC.BRAWLER_KEYS, AC.MODE_KEYS]);
const locked = await pg.evaluate(k => { const P = window.__ac.P; return !(P.settings.all || (AC.BRAWLERS[k].unlock || 0) <= (P.trophies || 0)); }, brawler);
if (locked) { await pg.tap('#setBtn'); await pg.waitForTimeout(300); await pg.tap('.seg[data-key="all"] button[data-v="1"]'); await pg.waitForTimeout(150); await pg.screenshot({ path: OUT + '01b-einstellungen.png' }); await pg.tap('#setClose'); await pg.waitForTimeout(300); }
for (let i = 0; i < 12; i++) { const cur = +(await pg.innerText('#lvlHome')); if (cur === +lvl) break; await pg.tap(cur < +lvl ? '#lvlUp' : '#lvlDown'); await pg.waitForTimeout(90); }
await pg.tap('#toBrawlers'); await pg.waitForTimeout(350);
const card = `#bgrid .bc:nth-child(${BK.indexOf(brawler) + 1})`;
await pg.locator(card).scrollIntoViewIfNeeded(); await pg.tap(card); await pg.waitForTimeout(250);
await pg.screenshot({ path: OUT + '02-brawler.png' });
const selTxt = await pg.innerText('#bdetail .btn:not(.blue)');
if (selTxt.includes('AUSWÄHLEN')) { await pg.locator('#bdetail .btn:not(.blue)').scrollIntoViewIfNeeded(); await pg.tap('#bdetail .btn:not(.blue)'); }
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
if (GAST) await alsGast(); else await pg.tap('#playBtn');
await pg.waitForFunction(() => window.__ac.S && window.__ac.S.view, null, { timeout: 8000 });
log('Spielstart nach', Date.now() - t0, 'ms');
setTimeout(async () => { try { log('Nach 20 s: lowFx', await pg.evaluate(() => !!AC.lowFx), 'Zoom', await pg.evaluate(() => +window.__ac.cam.scale.toFixed(3)), 'sichtbar', await pg.evaluate(() => Math.round(innerWidth / window.__ac.cam.scale) + '×' + Math.round(innerHeight / window.__ac.cam.scale) + ' Weltpixel')); } catch (e) {} }, 20000);

// ---------- Gehirn (liest nur) ----------
await pg.evaluate(() => {
  window.__ptBrain = function () {
    const S = window.__ac.S; if (!S) return { menu: true };
    const v = S.view, me = S.me, cam = window.__ac.cam, A = window.AC, T = A.T, BR = A.BRAWLERS, iw = innerWidth, ih = innerHeight;
    const o = { t: +v.time.toFixed(2), over: !!v.over, alive: me.alive, hp: Math.round(me.hp), maxHp: Math.round(me.maxHp), ammo: +me.ammo.toFixed(2), sup: +me.sup.toFixed(2),
      x: Math.round(me.x), y: Math.round(me.y), kills: me.kills || 0, deaths: me.deaths || 0, gems: me.gems || 0, cubes: me.cubes || 0, score: v.score ? v.score.slice() : null, paused: !!S.paused };
    if (!me.alive || v.over) return o;
    const b = BR[me.type], range = b.range, dist = (a, c, d, e) => Math.hypot(d - a, e - c);
    const scr = (x, y) => ({ sx: (x - cam.x) * cam.scale + iw / 2, sy: (y - cam.y) * cam.scale + ih / 2 });
    const ens = v.units.filter(u => u.alive && u.id !== me.id && (!v.teams || u.team !== me.team) && v.visibleTo(u, me));
    let tg = null, td = 1e9; for (const u of ens) { const d = dist(me.x, me.y, u.x, u.y); if (d < td) { td = d; tg = u; } }
    const carrier = v.ball ? (v.ballCarrierId ? v.ballCarrierId() : (v.ball.carrier && v.ball.carrier.id)) : null, iCarry = carrier === me.id;
    // Ziel wählen
    let goal = null, why = '';
    const cx = v.MW * T / 2, cy = v.MH * T / 2;
    if (me.hp < me.maxHp * .35) { const h = v.pickups.filter(p => p.kind === 'heal').sort((a, c) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, c.x, c.y))[0];
      if (h && dist(me.x, me.y, h.x, h.y) < 700) { goal = h; why = 'Heilpilz'; } else if (v.teams && me.spawn) { goal = me.spawn; why = 'zurück'; } }
    if (!goal && v.mode === 'showdown') {
      const s = v.safeHalf ? v.safeHalf() : 1e9; if (Math.abs(me.x - cx) > s - 60 || Math.abs(me.y - cy) > s - 60) { goal = { x: cx, y: cy }; why = 'Gift'; }
      if (!goal) { const c = v.pickups.filter(p => p.kind === 'cube').sort((a, c2) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, c2.x, c2.y))[0]; if (c && dist(me.x, me.y, c.x, c.y) < 600) { goal = c; why = 'Würfel'; } }
      if (!goal && !tg) { let bx = null, bd = 1e9; for (let i = 0; i < v.map.length; i++) if (v.map[i] === 4) { const x = (i % v.MW) * T + T / 2, y = Math.floor(i / v.MW) * T + T / 2, d = dist(me.x, me.y, x, y); if (d < bd) { bd = d; bx = { x, y, box: true }; } }
        if (bx) { goal = bx; why = 'Kiste'; } }
      if (!goal) { goal = { x: cx, y: cy }; why = 'Mitte'; }
    }
    if (!goal && v.mode === 'gems') { const gm = v.pickups.filter(p => p.kind === 'gem').sort((a, c) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, c.x, c.y))[0];
      if (me.gems >= 6 && me.spawn) { goal = me.spawn; why = 'Steine sichern'; } else if (gm) { goal = gm; why = 'Edelstein'; } else { goal = { x: cx, y: cy }; why = 'Mine'; } }
    if (!goal && v.hold) { const h = v.hold, z = h.next && h.left < 2.5 ? { x: h.nx, y: h.ny } : { x: h.x, y: h.y }, s = v.time * .8 + me.id; goal = { x: z.x + Math.cos(s) * 50, y: z.y + Math.sin(s) * 50 }; why = dist(me.x, me.y, h.x, h.y) < h.r ? 'Zone halten' : 'zur Zone'; }
    if (!goal && v.mode === 'ball') { const B = v.ball, gy = me.team === 0 ? T * .4 : v.MH * T - T * .4;
      if (iCarry) { goal = { x: cx, y: gy }; why = 'aufs Tor'; } else if (carrier == null || v.units.find(u => u.id === carrier && u.team !== me.team)) { goal = { x: B.x, y: B.y }; why = 'Ball'; }
      else { goal = { x: cx, y: (B.y + gy) / 2 }; why = 'mitlaufen'; } }
    if (!goal) { goal = tg ? tg : { x: cx, y: cy }; why = tg ? 'Gegner' : 'Mitte'; }
    // Laufrichtung über das Wegfeld (wie man um Wände herumläuft)
    let mx = goal.x - me.x, my = goal.y - me.y;
    if (v.flow) { const gx = Math.floor(goal.x / T), gy = Math.floor(goal.y / T), d = v.flow(gx, gy), ix = Math.floor(me.x / T), iy = Math.floor(me.y / T), cur = d[iy * v.MW + ix];
      if (cur > 1) { let bx = null, bd = cur; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = ix + dx, ny = iy + dy; if (nx < 0 || ny < 0 || nx >= v.MW || ny >= v.MH) continue;
          if (dx && dy && (d[iy * v.MW + nx] < 0 || d[ny * v.MW + ix] < 0)) continue; const dd = d[ny * v.MW + nx]; if (dd >= 0 && dd < bd) { bd = dd; bx = [nx, ny]; } }
        if (bx) { mx = bx[0] * T + T / 2 - me.x; my = bx[1] * T + T / 2 - me.y; } } }
    let fight = false;
    if (tg && !iCarry && why !== 'Heilpilz' && why !== 'Gift') { // Kampf: Abstand halten und seitlich ausweichen
      const want = range * (b.want || .6), dx = tg.x - me.x, dy = tg.y - me.y, d = Math.hypot(dx, dy) || 1, side = Math.sin(v.time * 1.3) > 0 ? 1 : -1;
      if (d < range * 1.15) { fight = true; const f = d > want * 1.1 ? 1 : d < want * .7 ? -1 : 0; mx = dx / d * f - dy / d * side * .8; my = dy / d * f + dx / d * side * .8; } }
    if (Math.hypot(mx, my) < (goal.box ? range * .5 : 30) && !fight) { mx = 0; my = 0; }
    const l = Math.hypot(mx, my) || 1; o.mv = [+(mx / l).toFixed(2), +(my / l).toFixed(2)]; if (!mx && !my) o.mv = [0, 0];
    o.why = fight ? 'Kampf' : why;
    // Zielen und schießen
    let aimAt = null, fire = false, sup = false;
    const lob = me.type === 'brocken';
    if (iCarry) { const gy = me.team === 0 ? T * .4 : v.MH * T - T * .4; aimAt = { x: cx, y: gy }; fire = dist(me.x, me.y, cx, gy) < 460; }
    else if (tg) { const d = td, tt = lob ? .55 + d / 1400 : d / (b.bulletSpeed || 1000); aimAt = { x: tg.x + (tg.vx || 0) * tt * .8, y: tg.y + (tg.vy || 0) * tt * .8 };
      const clear = lob || v.los(me.x, me.y, tg.x, tg.y); fire = d < range * .95 && clear && me.ammo >= 1;
      const sr = A.AIM[me.type] && A.AIM[me.type].s ? (A.AIM[me.type].s.r || range) : range; sup = me.sup >= 1 && d < Math.max(160, sr * .9) && (clear || lob); }
    else if (goal.box) { aimAt = goal; fire = dist(me.x, me.y, goal.x, goal.y) < range * .9 && me.ammo >= 1 && v.los(me.x, me.y, goal.x, goal.y); }
    if (aimAt) { const s = scr(aimAt.x, aimAt.y); o.aim = [Math.round(Math.max(2, Math.min(iw - 2, s.sx))), Math.round(Math.max(2, Math.min(ih - 2, s.sy)))]; }
    o.fire = fire; o.doSup = sup; { const p = scr(me.x, me.y); o.ps = [Math.round(p.sx), Math.round(p.sy)]; } if (aimAt) { o.aimW = [aimAt.x - me.x, aimAt.y - me.y]; } o.close = tg ? td < range * .45 : false; o.tg = tg ? { id: tg.id, d: Math.round(td), type: tg.type } : null;
    return o;
  };
});

// ---------- Spielschleife mit echten Touch-Gesten ----------
const cdp = await ctx.newCDPSession(pg);
const fingers = {};  // id -> {x,y}
const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ x: p.x, y: p.y, id: p.id, radiusX: 9, radiusY: 9, force: 1 })) });
const all = () => Object.entries(fingers).map(([id, p]) => ({ id: +id, x: p.x, y: p.y }));
const down = async (id, x, y) => { fingers[id] = { x, y }; await send('touchStart', all()); };
const move = async (id, x, y) => { fingers[id] = { x, y }; await send('touchMove', all()); };
const up = async id => { const p = fingers[id]; if (!p) return; delete fingers[id]; await send('touchEnd', [{ id, x: p.x, y: p.y }]); };
// Daumen liegen dort, wo das Spiel die Kreise zeigt (links laufen, rechts zielen, Stern = Super)
const pos = await pg.evaluate(() => { const u = window.__ac.ui, p = o => ({ x: Math.round(o.x), y: Math.round(o.y) }); return { ML: p(u.moveHome), AR: p(u.aimHome), SB: p(u.superBtn) }; });
const { ML, AR, SB } = pos;
const stats = { shots: 0, taps: 0, supers: 0, stuck: 0, deathsSeen: 0, whys: {} };
let lastPos = null, stillT = 0, firstDeathShot = false, lastLog = 0, lastShot = 0, moving = false;
const shotsAt = [3, 25, 55, 90];
const tStart = Date.now();
let st = null;
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
while (Date.now() - tStart < 210000) {
  st = await pg.evaluate(() => window.__ptBrain());
  if (st.menu) break;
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
