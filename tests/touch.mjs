// Touch-Test: Laufen, Zielen, Schießen, Super, Trick und Emotes mit echten Fingern (hoch und quer), und die eigene Figur bleibt am Kartenrand frei zu sehen.
// Aufruf: npm run touch
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const start = require('./serve.cjs');
const PORT = 9250 + Math.floor(Math.random() * 100);
const srv = await start(PORT), browser = await chromium.launch();
let fail = 0;
const run = async dev => {
  const ctx = await browser.newContext({ ...devices[dev], defaultBrowserType: undefined }), pg = await ctx.newPage(), errs = [];
  const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FEHLER'), dev.padEnd(20), n, x); if (!c) fail++; };
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => localStorage.setItem('arenaclash2_profile', JSON.stringify({ name: 'Du', trophies: 0, own: {}, sel: 'funke', mode: 'bounty', special: 0, seen: { tut: 1 }, settings: { lvl: 1, sound: 0, music: 0 } })));
  await pg.goto(`http://localhost:${PORT}/index.html`); await pg.waitForFunction(() => window.__ac);
  await pg.evaluate(() => { if (getComputedStyle(document.getElementById('rotate')).display !== 'none') document.getElementById('rotOk').click(); });
  await pg.tap('#playBtn'); await pg.waitForFunction(() => window.__ac.S && window.__ac.S.view.time > .3);
  // Gegner weg und eine freie Stelle mitten auf der Karte, damit nur die eigenen Eingaben zählen
  await pg.evaluate(() => { const w = __ac.S.view, me = __ac.S.me; for (const u of w.units) if (u !== me) { u.alive = false; u.respawnAt = 1e9; }
    let x = w.MW * 24, y = w.MH * 24; for (let r = 0; r < 500 && !w.freeSpot(x, y, 60); r += 8) x += 8; me.x = x; me.y = y; });
  const cdp = await ctx.newCDPSession(pg), F = {};
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ ...p, radiusX: 9, radiusY: 9, force: 1 })) });
  const all = () => Object.entries(F).map(([id, p]) => ({ id: +id, x: p.x, y: p.y }));
  const down = (id, p) => { F[id] = { ...p }; return send('touchStart', all()); }, move = (id, p) => { F[id] = { ...p }; return send('touchMove', all()); };
  const up = id => { const p = F[id]; delete F[id]; return send('touchEnd', [{ id, ...p }]); };
  const drag = async (id, p, dx, dy) => { await down(id, p); await pg.waitForTimeout(30); await move(id, { x: p.x + dx, y: p.y + dy }); await pg.waitForTimeout(40); await up(id); await pg.waitForTimeout(80); };
  const st = () => pg.evaluate(() => { const m = __ac.S.me; return { x: m.x, y: m.y, ammo: m.ammo, sup: m.sup, bullets: __ac.S.view.bullets.length, emo: m._emo }; });
  const full = (sup = 0) => pg.evaluate(s => { const m = __ac.S.me; m.ammo = 3; m.sup = s; __ac.S.view.bullets.length = 0; }, sup);
  const pos = await pg.evaluate(() => { const u = __ac.ui, p = o => ({ x: Math.round(o.x), y: Math.round(o.y) }); return { L: p(u.moveHome), R: p(u.aimHome), S: p(u.superBtn), d: Math.hypot(u.aimHome.x - u.superBtn.x, u.aimHome.y - u.superBtn.y) - u.superBtn.r - 16 }; });
  ok('Zielkreis und Super-Knopf liegen auseinander', pos.d > 20, Math.round(pos.d) + ' px');
  let a, b;
  await full(); await drag(1, pos.R, 50, 0); b = await st(); ok('Ziehen und loslassen = 1 Schuss', b.ammo < 2.3 && b.ammo >= 2, 'Munition ' + b.ammo.toFixed(2));
  await full(); await drag(1, pos.S, -50, 0); b = await st(); ok('Vom leeren Stern gezogen = normaler Schuss', b.ammo < 2.3 && b.ammo >= 2, 'Munition ' + b.ammo.toFixed(2));
  await full(.5); await drag(1, pos.S, 0, 0); b = await st(); ok('Leeren Stern angetippt = kein Schuss', b.ammo === 3, 'Munition ' + b.ammo.toFixed(2));
  await full(1); await drag(1, pos.S, -60, 0); b = await st(); ok('Voller Stern gezogen = Super', b.ammo === 3 && b.sup < 1, 'Super ' + b.sup.toFixed(2));
  await pg.waitForTimeout(700);   // Funkes Super ist ein Sprint, der erst enden muss
  // Trick-Knopf: liegt frei, Antippen löst aus, Festhalten auch (ohne auf das Loslassen zu warten). Wer vom Knopf wegzieht, zielt oder läuft ganz normal
  const K = await pg.evaluate(() => { const u = __ac.ui, b = u.trickBtn, r = [...document.querySelectorAll('#pauseBtn,#emoBtn')].map(e => e.getBoundingClientRect()); return { x: Math.round(b.x), y: Math.round(b.y), r: b.r, stern: Math.hypot(b.x - u.superBtn.x, b.y - u.superBtn.y) - b.r - u.superBtn.r, ziel: Math.hypot(b.x - u.aimHome.x, b.y - u.aimHome.y) - b.r - 20, lauf: Math.hypot(b.x - u.moveHome.x, b.y - u.moveHome.y) - b.r - 20, rand: Math.min(b.x, innerWidth - b.x, innerHeight - b.y) - b.r, frei: r.every(q => b.x + b.r < q.left || b.x - b.r > q.right || b.y + b.r < q.top || b.y - b.r > q.bottom) }; });
  ok('Trick-Knopf liegt frei', K.stern > 4 && K.ziel > 0 && K.lauf > 0 && K.rand >= 4 && K.frei && K.r >= 24, `Abstand Stern ${Math.round(K.stern)}, Zielkreis ${Math.round(K.ziel)}, Laufkreis ${Math.round(K.lauf)}, Rand ${Math.round(K.rand)}, Radius ${Math.round(K.r)}`);
  const tr = (ammo, w = 0) => pg.evaluate(([a, w]) => { const m = __ac.S.me; m.dash = null; m.ammo = a; m.sup = 0; m.trN = 0; m.trT = __ac.S.view.time + w; __ac.S.view.bullets.length = 0; }, [ammo, w]), trN = () => pg.evaluate(() => __ac.S.me.trN);
  await tr(0); await down(1, K); await pg.waitForTimeout(40); await up(1); await pg.waitForTimeout(60); b = await st(); ok('Antippen löst den Trick aus', await trN() === 1 && b.ammo === 3, 'Munition ' + b.ammo.toFixed(2));
  await tr(0); await down(1, K); await pg.waitForFunction(() => __ac.S.me.trN === 1, null, { timeout: 2000 }).catch(() => {}); ok('Festhalten löst ihn auch aus', await trN() === 1); await up(1);
  await tr(3, 9); await down(1, K); await up(1); await pg.waitForTimeout(60); b = await st(); ok('In der Pause passiert beim Antippen nichts', await trN() === 0 && b.ammo === 3 && !b.bullets);
  const links = K.x < await pg.evaluate(() => innerWidth / 2); 
  // Wer länger als 130 ms still auf dem Knopf bleibt, löst den Trick aus. Auf einem voll ausgelasteten Rechner kommt die Bewegung manchmal erst danach an, dann war es kein Wegziehen: noch einmal
  await pg.evaluate(() => { window.__tt = {}; addEventListener('touchstart', () => __tt.a = performance.now(), true); addEventListener('touchmove', () => __tt.b = performance.now(), true); });
  let zug = 999; for (let i = 0; i < 25 && zug > 100; i++) { if (i) await pg.waitForTimeout(300); await tr(3); a = await st(); await drag(1, K, 0, -55); b = await st(); zug = await pg.evaluate(() => __tt.b - __tt.a); }
  ok('Weggezogen = kein Trick, sondern ' + (links ? 'Laufen' : 'ein Schuss'), await trN() === 0 && (links ? b.ammo === 3 : b.ammo < 2.4), 'Munition ' + b.ammo.toFixed(2) + ', nach ' + Math.round(zug) + ' ms weggezogen');
  a = await st(); await down(0, pos.L); await move(0, { x: pos.L.x + 45, y: pos.L.y }); await pg.waitForFunction(x => __ac.S.me.x - x > 30, a.x, { timeout: 4000 }).catch(() => {}); b = await st(); ok('Linker Daumen läuft', b.x - a.x > 30, Math.round(b.x - a.x) + ' px');
  await full(); await drag(1, pos.R, 0, -50); b = await st(); ok('Schießen beim Laufen', b.ammo < 2.4, 'Munition ' + b.ammo.toFixed(2));
  await tr(0); a = await st(); await down(1, K); await pg.waitForTimeout(40); await up(1); await pg.waitForTimeout(150); b = await st(); ok('Trick beim Laufen, der Daumen läuft weiter', await trN() === 1 && b.x > a.x + 8, Math.round(b.x - a.x) + ' px');
  const emo = await pg.evaluate(() => { const r = document.getElementById('emoBtn').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await down(2, emo); await up(2); await pg.waitForTimeout(80); ok('Emote-Tafel beim Laufen öffnen', await pg.evaluate(() => document.getElementById('emoPanel').classList.contains('on')));
  await up(0); await pg.waitForTimeout(120); a = await st(); await pg.waitForTimeout(150); b = await st(); ok('Losgelassen = steht', Math.abs(b.x - a.x) < 2);
  // Kamera: Auch in den Ecken der Karte liegt die eigene Figur nicht unter Super-Knopf, Pause, Emotes oder Punktestand
  const eck = await pg.evaluate(() => { const v = __ac.S.view, me = __ac.S.me, u = __ac.ui, c = __ac.cam, w = v.MW * 48, h = v.MH * 48, bad = [], R = ['pauseBtn', 'emoBtn'].map(i => document.getElementById(i).getBoundingClientRect());
    for (const [n, fx, fy] of [['links oben', 0, 0], ['oben', .5, 0], ['rechts oben', 1, 0], ['links', 0, .5], ['rechts', 1, .5], ['links unten', 0, 1], ['unten', .5, 1], ['rechts unten', 1, 1]]) {
      me.x = 72 + (w - 144) * fx; me.y = 72 + (h - 144) * fy; __ac.step(80); const s = c.scale, x = (me.x - c.x) * s + innerWidth / 2, y = (me.y - c.y) * s + innerHeight / 2, no = t => bad.push(n + ' ' + t + ' (' + Math.round(x) + ',' + Math.round(y) + ')');
      if (Math.hypot(x - u.superBtn.x, y - u.superBtn.y) < u.superBtn.r + 20 * s) no('unter dem Super-Knopf'); if (Math.hypot(x - u.trickBtn.x, y - u.trickBtn.y) < u.trickBtn.r + 20 * s) no('unter dem Trick-Knopf');
      if (R.some(r => x > r.left - 14 * s && x < r.right + 14 * s && y > r.top - 14 * s && y < r.bottom + 20 * s)) no('unter Pause/Emotes');
      if (y - 50 * s < 50) no('unter dem Punktestand'); if (x < 30 || x > innerWidth - 30 || y > innerHeight - 30) no('außerhalb');
      for (const k of ['moveHome', 'aimHome']) if (Math.hypot(x - u[k].x, y - u[k].y) < 28) no('unter dem Daumen'); }
    return bad; });
  ok('Figur am Kartenrand frei zu sehen', !eck.length, eck.join(' | '));
  ok('Keine Fehler im Browser', !errs.length, errs.join(' | '));
  await ctx.close();
};
try { await Promise.all([run('iPhone 13'), run('iPhone SE'), run('iPhone SE landscape'), run('Pixel 7 landscape')]); } finally { await browser.close(); srv.close(); }
if (fail) { console.error(fail + ' Fehler'); process.exit(1); } console.log('Alle Touch-Prüfungen ok');
