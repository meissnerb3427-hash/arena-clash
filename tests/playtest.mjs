// Spieltest wie ein Mensch am PC: Menü per Klick, dann eine ganze Runde mit echter Tastatur (WASD) und Maus (zielen, klicken).
// Ein „Gehirn“ liest nur den Spielzustand (so wie ein Mensch den Bildschirm) und entscheidet, wohin gelaufen und geschossen wird.
// Aufruf: node tests/playtest.mjs <modus> <brawler> <breite> <höhe> <botstufe> <name>   z. B.  node tests/playtest.mjs gems mira 1024 600 5 laptop
// Optionen (Umgebungsvariablen): VIDEO=1 (Video aufnehmen), HOLD=1 (Maustaste halten = Dauerfeuer), SUPKEY=right (Super per Rechtsklick)
// Ergebnis: test-output/playtest/<name>-<modus>-<brawler>/ mit log.txt, Bildern (Start, Spiel, besiegt, Ergebnis) und ggf. stuck-N.png
import { createRequire } from 'module';
import fs from 'fs';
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
  await host.evaluate(([m, l]) => { __ac.setP({ mode: m, name: 'Gastgeber', trophies: 0 }); __ac.P.settings.lvl = l; __ac.P.settings.sound = 0; __ac.P.settings.music = 0; }, [mode, +lvl]);
  const click = (p, s) => p.evaluate(q => document.querySelector(q).click(), s);
  await click(host, '#toFriends'); await click(host, '#createRoom'); await host.waitForFunction(() => __ac.L && __ac.L.code); const code = await host.innerText('#lCode');
  await pg.bringToFront(); await click(pg, '#toFriends'); await pg.fill('#joinCode', code); await click(pg, '#joinRoom'); await pg.waitForFunction(() => __ac.L && __ac.L.players.length > 1); await pg.waitForTimeout(400);
  await click(host, '#lStart'); await pg.waitForFunction(() => __ac.S && __ac.S.view); await host.evaluate(() => { __ac.S.me.isBot = true; });   // den Gastgeber spielt der Bot
  await pg.evaluate(() => { const v = __ac.S.view, W = AC.World.prototype; v.flowCache = new Map(); v.mapVer = 0; v.flow = W.flow; v.los = W.los; v.losMove = W.losMove; v.freeSpot = W.freeSpot; });   // Wegfindung für das Testgehirn
}
await pg.goto(`http://127.0.0.1:${PORT}/index.html${NETQ}`);
await pg.waitForSelector('#playBtn', { state: 'visible' }); await pg.evaluate(() => { window.__ac.P.seen.tut = 1; });   // ohne Einführung gleich in die Runde
await pg.waitForTimeout(400);
await pg.screenshot({ path: OUT + '01-start.png' });

// ---------- Menü wie ein Mensch ----------
const keysList = await pg.evaluate(() => [AC.BRAWLER_KEYS, AC.MODE_KEYS]);
const [BK, MK] = keysList;
const locked = await pg.evaluate(k => { const P = window.__ac.P; return !(P.settings.all || (AC.BRAWLERS[k].unlock || 0) <= (P.trophies || 0)); }, brawler);
if (locked) { // Einstellungen: Alle Brawler frei
  await pg.click('#setBtn'); await pg.waitForTimeout(250);
  await pg.click('.seg[data-key="all"] button[data-v="1"]'); await pg.waitForTimeout(150);
  await pg.click('#setClose'); await pg.waitForTimeout(250);
}
// Bot-Stufe mit − und + einstellen
for (let i = 0; i < 12; i++) {
  const cur = +(await pg.innerText('#lvlHome'));
  if (cur === +lvl) break;
  await pg.click(cur < +lvl ? '#lvlUp' : '#lvlDown'); await pg.waitForTimeout(80);
}
await pg.click('#toBrawlers'); await pg.waitForTimeout(300);
await pg.click(`#bgrid .bc:nth-child(${BK.indexOf(brawler) + 1})`); await pg.waitForTimeout(200);
const selTxt = await pg.innerText('#bdetail .btn:not(.blue)');
if (selTxt.includes('AUSWÄHLEN')) await pg.click('#bdetail .btn:not(.blue)');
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
if (GAST) await alsGast(); else await pg.click('#playBtn');
await pg.waitForFunction(() => window.__ac.S && window.__ac.S.view, null, { timeout: 5000 });
log('Spielstart nach', Date.now() - t0, 'ms');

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
    o.fire = fire; o.doSup = sup; o.tg = tg ? { id: tg.id, d: Math.round(td), type: tg.type } : null;
    return o;
  };
});

// ---------- Spielschleife mit echten Eingaben ----------
const held = new Set();
const setKey = async (k, on) => { if (on && !held.has(k)) { held.add(k); await pg.keyboard.down(k); } else if (!on && held.has(k)) { held.delete(k); await pg.keyboard.up(k); } };
const stats = { shots: 0, supers: 0, stuck: 0, deathsSeen: 0, frames: 0, whys: {} };
let mouseHeld = false;
let lastPos = null, stillT = 0, shot = { at: [] }, firstDeathShot = false, lastLog = 0, lastShot = 0;
const shotsAt = [3, 25, 55, 90];
const tStart = Date.now();
let st = null;
while (Date.now() - tStart < 210000) {
  st = await pg.evaluate(() => window.__ptBrain());
  if (st.menu) break;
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
  stats.whys[st.why] = (stats.whys[st.why] || 0) + 1;
  // Hängen geblieben? (Tasten gedrückt, aber kaum Bewegung)
  if (lastPos && (mx || my) && Math.hypot(st.x - lastPos[0], st.y - lastPos[1]) < 2) { stillT += 1; if (stillT === 25) { stats.stuck++; log('Hängt fest bei', st.x, st.y, 'Grund', st.why); await pg.screenshot({ path: OUT + `stuck-${stats.stuck}.png` }); } } else stillT = 0;
  lastPos = [st.x, st.y];
  if (shotsAt.length && el >= shotsAt[0]) { shotsAt.shift(); await pg.screenshot({ path: OUT + `05-spiel-${Math.round(el)}s.png` }); }
  if (el - lastLog >= 10) { lastLog = el; log(`t=${st.t}s Leben ${st.hp}/${st.maxHp} Munition ${st.ammo} Super-Ladung ${st.sup} Kills ${st.kills} Tode ${st.deaths} Punkte ${JSON.stringify(st.score)} Edelst. ${st.gems} Würfel ${st.cubes} Ziel ${st.why}`); }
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
