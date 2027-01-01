// Touch-Test: Laufen, Zielen, Schießen, Super, Trick und Emotes mit echten Fingern (hoch und quer), und die eigene Figur bleibt am Kartenrand frei zu sehen.
// Aufruf: npm run touch
import { createRequire } from 'module';
import { pfeile, bosskamera } from './pfeile.mjs';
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
  for (const m of ['showdown', 'zone', 'boss']) { const r = await pfeile(pg, m); ok('Pfeile am Rand: ' + m, r.ok, r.ok ? r.n + ' an sieben Stellen' : JSON.stringify(r)); }
  const ka = await bosskamera(pg); ok('Boss weit weg: beide ganz im Bild', ka.ok, ka.bad.join(' | '));
  ok('Keine Fehler im Browser', !errs.length, errs.join(' | '));
  await ctx.close();
};
/* Knöpfe in den Menüs: Ein Tipp löst genau einmal aus, auch wenn das Gerät keinen Klick schickt (langer Druck, überlastet) oder ihn erst später nachreicht */
const knoepfe = async () => {
  const ctx = await browser.newContext({ ...devices['Pixel 7 landscape'], defaultBrowserType: undefined }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FEHLER'), 'Knöpfe'.padEnd(20), n, x); if (!c) fail++; };
  await pg.addInitScript(() => { localStorage.setItem('arenaclash2_profile', JSON.stringify({ name: 'Du', trophies: 0, own: {}, sel: 'funke', mode: 'bounty', special: 0, seen: { tut: 1 }, settings: { lvl: 1, sound: 0, music: 0 } }));
    addEventListener('click', e => { if (window.__ohne && e.isTrusted) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); });   // __ohne: So sieht es aus, wenn das Handy keinen Klick schickt
  await pg.goto(`http://localhost:${PORT}/index.html`); await pg.waitForFunction(() => window.__ac); const cdp = await ctx.newCDPSession(pg), warte = ms => pg.waitForTimeout(ms), send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 0 }] : [] });
  await pg.evaluate(() => { for (const id of ['setBtn', 'pauseBtn']) { const b = document.getElementById(id); b.__n = 0; } const b = document.getElementById('setBtn'), f = b.onclick; b.onclick = e => { b.__n++; f.call(b, e); }; });
  /* Einmal drücken: wie lange, ob ein Klick vom Gerät kommt, was zwischendurch passiert. Liefert, wie oft der Knopf ausgelöst hat */
  const druck = async ({ ms = 40, ohne = false, weg = 0, mitten = null, danach = null }) => {
    const p = await pg.evaluate(o => { __ohne = o; document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const b = document.getElementById('setBtn'); b.disabled = false; b.__n = 0; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, ohne); await warte(200);
    await send('touchStart', p); if (weg) await send('touchMove', [p[0] + weg, p[1]]); if (mitten) await pg.evaluate(mitten); await warte(ms); await send('touchEnd'); await warte(250); if (danach) await danach(p); await warte(150); return pg.evaluate(() => document.getElementById('setBtn').__n); };
  const maus = async p => { await pg.evaluate(() => { __ohne = false; }); for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 }); };
  for (const [n, soll, o] of [['kurzer Tipp', 1, {}], ['langer Druck', 1, { ms: 900 }], ['kurzer Tipp ohne Klick vom Gerät', 1, { ohne: true }], ['langer Druck ohne Klick vom Gerät', 1, { ms: 900, ohne: true }], ['Klick kommt viel zu spät', 1, { ohne: true, danach: maus }],
    ['Finger rutscht vom Knopf', 0, { ohne: true, weg: 45 }], ['Knopf ist gesperrt', 0, { ohne: true, mitten: () => { document.getElementById('setBtn').disabled = true; } }], ['inzwischen liegt ein Fenster darüber', 0, { ohne: true, mitten: () => { document.getElementById('confirm').classList.add('on'); } }],
    ['Liste rollt noch, der Tipp hält sie nur an', 0, { ohne: true, mitten: null, rollt: 1 }]]) {
    if (o.rollt) { await pg.evaluate(() => { window.__r = setInterval(() => document.getElementById('home').dispatchEvent(new Event('scroll')), 30); }); await warte(100); }
    const n1 = await druck(o); if (o.rollt) await pg.evaluate(() => clearInterval(window.__r)); ok(`${n}: löst ${soll ? 'einmal' : 'nicht'} aus`, n1 === soll, n1 === soll ? '' : n1 + '×'); }
  /* Langer Druck: Das eigene Menü des Handys bleibt bei Knöpfen zu, in Eingabefeldern (Einfügen) geht es auf */
  const menue = async sel => { const p = await pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); await send('touchStart', p); const zu = await pg.evaluate(s => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector(s).dispatchEvent(e); return e.defaultPrevented; }, sel); await send('touchEnd'); await warte(300); return zu; };
  const zu = f => pg.evaluate(f => { __ohne = false; document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); if (f) __ac.show(f, false); }, f).then(() => warte(300));
  await zu(); ok('Menü des Handys: bei Knöpfen zu', await menue('#setBtn')); await zu('friends'); ok('Menü des Handys: im Namensfeld offen', !(await menue('#fName'))); await zu('home');
  /* Knöpfe über dem Spielfeld lösen schon beim Berühren aus, also nicht noch einmal beim Loslassen */
  await pg.evaluate(() => { document.activeElement.blur(); __ac.startOffline(); __ac.step(200); __ohne = true; }); await warte(200); const q = await pg.evaluate(() => { const r = document.getElementById('pauseBtn').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await send('touchStart', q); await warte(700); await send('touchEnd'); await warte(400); ok('Pause-Knopf lang gedrückt: Pause geht auf und bleibt offen', await pg.evaluate(() => document.getElementById('pause').classList.contains('on') && __ac.S.paused)); ok('Keine Fehler im Browser', !errs.length, errs.join(' | ')); await ctx.close();
};
try { await Promise.all([knoepfe(), run('iPhone 13'), run('iPhone SE'), run('iPhone SE landscape'), run('Pixel 7 landscape')]); } finally { await browser.close(); srv.close(); }
if (fail) { console.error(fail + ' Fehler'); process.exit(1); } console.log('Alle Touch-Prüfungen ok');
