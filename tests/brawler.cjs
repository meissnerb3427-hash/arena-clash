// Angriffe und Supers mit eigener Mechanik (Angelhaken, Tunnel, Bumerang, Gespenster, Hühner, Riesentrank) und die Level im Kampf.
// Aufruf: node tests/brawler.cjs   (alle Brawler zusammen prüft tests/sim.cjs, die Tricks tests/tricks.cjs)
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick']) require('../' + f + '.js');
const AC = globalThis.AC, assert = require('assert'), T = AC.T, K = AC.BRAWLER_KEYS, BR = AC.BRAWLERS, DT = 1 / 60, dist = (a, b) => AC.dist(a.x, a.y, b.x, b.y);
let fail = 0; const ok = (t, s) => console.log('ok  ' + t + (s ? ': ' + s : ''));
const test = (name, f) => { try { ok(name, f()); } catch (e) { fail++; console.error('FEHLER ' + name + ': ' + (e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg}: ${typeof a === 'number' ? +a.toFixed(1) : a} statt ${b}`);
/* Leerer Platz: u greift an, g Gegner rechts von ihm, m Mitspieler links. Niemand bewegt sich von selbst */
function platz(k, { mode = 'bounty', gegner = 'rex', d = 100, lv = 1, glv = 1 } = {}) {
  const w = new AC.World(mode, [{ name: 'U', brawler: k, team: 0, lv }, { name: 'G', brawler: gegner, team: 1, lv: glv }, { name: 'M', brawler: 'funke', team: 0 }, { name: 'H', brawler: 'rex', team: 1 }], { lvl: 5, theme: 'snow', special: false }), [u, g, m, h] = w.units;
  for (let i = 0; i < w.map.length; i++) if (!w.isBorder(i % w.MW, Math.floor(i / w.MW)) && w.map[i] !== 0) w.setTile(i, 0);
  for (let i = 0; i < 260; i++) w.update(DT);
  const X = (Math.floor(w.MW / 2) + .5) * T - 3 * T, Y = (Math.floor(w.MH / 2) + .5) * T; w.healSpots = []; w.pickups = []; w.tileChanges.length = 0; stell(w, u, X, Y); stell(w, g, X + d, Y); stell(w, m, X - 150, Y + 300); stell(w, h, X, Y + 700);
  for (const o of w.units) { o.shieldUntil = 0; o.ang = 0; o.hp = o.maxHp; o.sup = 0; } w.events.length = 0;
  const lauf = (s, f) => { const ev = []; for (let i = 0; i < Math.round(s / DT); i++) { if (f) f(i); w.update(DT); ev.push(...w.events.splice(0)); w.tileChanges.length = 0; } return ev; };
  return { w, u, g, m, h, X, Y, lauf, atk: (x = g.x, y = g.y) => { u.ammo = 3; return w.attack(u, Math.atan2(y - u.y, x - u.x), x, y); }, sup: (x = g.x, y = g.y) => { u.sup = 1; return w.superAtk(u, Math.atan2(y - u.y, x - u.x), x, y); }, mauer: (dx, v = 1) => { for (let y = 1; y < w.MH - 1; y++) w.setTile(y * w.MW + Math.floor(X / T) + dx, v); } };
}
function stell(w, o, x, y) { o.x = x; o.y = y; o.vx = o.vy = 0; w.pushed(o); }
const weg = o => o.maxHp - o.hp, zahl = (k, i = 0) => +BR[k].atk.match(/\d{3,}/g)[i];   // Schaden aus dem Text (dass er stimmt, prüft tests/sim.cjs)

test('Hein: Kugelfisch trifft aus der Ferne härter', () => {
  const a = platz('hein', { d: 60 }), b = platz('hein', { d: 440 }); a.atk(); a.lauf(1); b.atk(); b.lauf(1); const [n, f] = [zahl('hein'), zahl('hein', 1)]; assert(weg(a.g) >= n && weg(a.g) < n * 1.27, 'nah: ' + weg(a.g)); assert(weg(b.g) > f * .9 && weg(b.g) <= f, 'fern: ' + weg(b.g));
  const c = platz('hein', { d: 420 }); c.g.y += 38; c.atk(c.X + 420, c.Y); c.lauf(1); assert(weg(c.g) > 0, 'aufgeblasen ist er breiter'); return `nah ${Math.round(weg(a.g))}, fern ${Math.round(weg(b.g))}`;
});
test('Hein: Angelhaken zieht den Ersten heran, auch mit Ball, den Boss nicht', () => {
  const p = platz('hein', { d: 480 }), { w, u, g } = p; p.sup(); const ev = p.lauf(1.6); assert.equal(weg(g), 700); assert(ev.some(e => e.k === 'reel' && e.a === u.id && e.b === g.id)); const d = dist(u, g); assert(d > u.r + g.r - 1 && d < 75, 'steht vor ihm: ' + d.toFixed(0)); assert(!g.dash);
  const x = g.x; p.lauf(.6, () => { g.ctrl.mx = 1; }); assert(g.x > x + 40, 'läuft danach wieder weg');
  const q = platz('hein', { d: 480 }); q.mauer(5); q.sup(); q.lauf(1.5); assert.equal(weg(q.g), 0, 'nicht durch Mauern');
  const r = platz('hein', { mode: 'ball', d: 300 }), B = r.w.ball; B.x = r.g.x; B.y = r.g.y; B.vx = B.vy = 0; r.lauf(.2); assert.equal(B.carrier, r.g); r.sup(); r.lauf(.6); assert(B.carrier !== r.g, 'verliert den Ball');
});
test('Buddel: Schaufel trifft alle vor ihm, nicht hinter ihm', () => {
  const p = platz('buddel'), { w, u, g, h, m } = p; stell(w, h, p.X + 60, p.Y - 80); stell(w, m, p.X + 50, p.Y); p.atk(); assert.equal(weg(g), 1300); assert.equal(weg(h), 1300); assert.equal(m.hp, m.maxHp); assert(g.x > p.X + 110, 'Schubs'); stell(w, g, p.X - 90, p.Y); g.hp = g.maxHp; p.atk(p.X + 100, p.Y); assert.equal(weg(g), 0, 'hinter ihm');
});
test('Buddel: gräbt sich unter Mauern durch, ist dabei sicher und kommt am Ziel heraus', () => {
  const p = platz('buddel', { d: 300 }), { w, u, g } = p; p.mauer(3); p.mauer(4, 3); p.sup(); assert(u.air && u.dig); p.lauf(.2); w.damage(u, 900, g); assert.equal(weg(u), 0, 'unter der Erde trifft ihn nichts'); assert.equal(p.atk(), false); const ev = p.lauf(1); assert(!u.air && !u.dig && !u.dash); assert(ev.some(e => e.k === 'emerge')); assert.equal(weg(g), 1400); assert(dist(u, g) < 130, 'am Ziel'); assert(w.freeSpot(u.x, u.y, u.r - 1));
  for (let i = 0; i < 60; i++) { const q = platz('buddel'), a = i / 60 * 6.28; for (let j = 0; j < 60; j++) q.w.setTile((1 + Math.floor(Math.random() * (q.w.MH - 2))) * q.w.MW + 1 + Math.floor(Math.random() * (q.w.MW - 2)), 1); q.w.setTile(Math.floor(q.u.y / T) * q.w.MW + Math.floor(q.u.x / T), 0); q.sup(q.X + Math.cos(a) * 430, q.Y + Math.sin(a) * 430); q.lauf(1.2); assert(!q.u.air && q.w.freeSpot(q.u.x, q.u.y, q.u.r - 2), 'landet in einer Mauer'); }
});
test('Kiwi: Bumerang trifft hin und zurück, kehrt auch an einer Mauer um und fliegt durch sie zurück', () => {
  const p = platz('kiwi', { d: 200 }), { w, u, g, h } = p; stell(w, h, p.X + 330, p.Y); const Z = zahl('kiwi'); p.atk(); p.lauf(.35); assert.equal(weg(g), Z); p.lauf(1.2); assert.equal(weg(g), 2 * Z); assert.equal(weg(h), 2 * Z); assert.equal(w.bullets.length, 0, 'wieder da');
  const q = platz('kiwi', { d: 100 }); q.mauer(4); q.atk(); q.lauf(1.2); assert.equal(weg(q.g), 2 * Z); assert.equal(q.w.bullets.length, 0); const r = platz('kiwi', { d: 200 }); stell(r.w, r.g, r.X + 200, r.Y + 200); r.atk(r.X + 400, r.Y); r.lauf(.3); stell(r.w, r.u, r.X, r.Y + 420); r.lauf(1.5); assert.equal(r.w.bullets.length, 0, 'findet seinen Werfer, auch wenn der weiterläuft');
  const s = platz('kiwi', { d: 200 }); s.atk(); s.lauf(.2); s.w.die(s.u, null); s.lauf(1); assert.equal(s.w.bullets.length, 0, 'verschwindet, wenn der Werfer besiegt ist');
});
test('Kiwi: Bumerang-Kreis läuft mit', () => {
  const p = platz('kiwi', { d: 70 }), { w, u, g, m } = p; stell(w, m, p.X, p.Y - 40); p.sup(); p.lauf(1); near(weg(g), 1000, 251, 'Schaden in einer Sekunde'); assert.equal(m.hp, m.maxHp); stell(w, u, p.X, p.Y - 260); g.hp = g.maxHp; p.lauf(1); assert.equal(weg(g), 0, 'läuft mit ihr weg'); const z = w.zones[0]; near(z.y, u.y, 6, 'Mitte'); assert.equal(w.snap().z[0][9], u.id, 'Gäste wissen, wem er gehört'); p.lauf(2.2); assert(!w.zones.length, 'nach 4 s vorbei');
});
test('Buh: Geister schweben durch Mauern, vor dem Schreck rennen alle weg', () => {
  const p = platz('buh', { d: 250 }), { w, u, g } = p; p.mauer(3); p.atk(); p.lauf(1); assert.equal(weg(g), 2 * zahl('buh'));
  const q = platz('buh', { d: 120 }); q.sup(); assert.equal(weg(q.g), 500); q.lauf(.1); assert(q.g.scared && q.w.snap().u.find(a => a[0] === q.g.id)[9] & 262144); assert.equal(q.w.attack(q.g, 0, 0, 0), false, 'kann nicht angreifen'); q.lauf(1.3, () => { q.g.ctrl.mx = -1; }); assert(dist(q.g, q.u) > 300, 'rennt weg, egal wohin man lenkt: ' + dist(q.g, q.u).toFixed(0)); q.lauf(.2); assert(!q.g.scared && !q.g.dash); const x = q.g.x; q.lauf(.4, () => { q.g.ctrl.mx = -1; }); assert(q.g.x < x - 30, 'danach gehorcht er wieder'); assert.equal(q.m.hp, q.m.maxHp);
});
test('Kasimir: Karten treffen sich dort, wohin man zielt, und Hühner können nichts', () => {
  for (const d of [180, 300, 440]) { const p = platz('kasimir', { d }); p.atk(); p.lauf(1); assert.equal(weg(p.g), 3 * zahl('kasimir'), 'alle drei Karten auf ' + d); }
  const p = platz('kasimir', { d: 250 }), { w, u, g } = p; p.sup(); p.lauf(.75); assert.equal(weg(g), 600); assert(g.hen); g.ammo = 3; g.sup = 1; assert.equal(w.attack(g, 0, 0, 0), false); assert.equal(w.superAtk(g, 0, 0, 0), false); assert.equal(w.trick(g, 0), false); const x = g.x; p.lauf(1, () => { g.ctrl.mx = 1; }); near(g.x - x, BR.rex.speed * AC.MORPH.hen.speed, 14, 'etwas langsamer'); g.ctrl.mx = 0; p.lauf(1); assert(!g.hen); assert(w.attack(g, 0, 0, 0), 'danach geht wieder alles');
  const q = platz('kasimir', { mode: 'ball', d: 250 }), B = q.w.ball; B.x = q.g.x; B.y = q.g.y; B.vx = B.vy = 0; q.lauf(.2); assert.equal(B.carrier, q.g); q.sup(); q.lauf(.8); assert(B.carrier !== q.g, 'ein Huhn hält keinen Ball'); q.lauf(.8); assert(B.carrier !== q.g);
});
test('Plopp: Blasen bleiben in der Luft hängen, der Riesentrank macht stark', () => {
  const p = platz('plopp', { d: 900 }), { w, u } = p; p.atk(p.X + 400, p.Y); const v = () => Math.hypot(w.bullets[0].vx, w.bullets[0].vy), v0 = v(); p.lauf(1.2); assert.equal(w.bullets.length, 3); assert(v() < v0 * .25, 'langsam'); p.lauf(2.5); assert.equal(w.bullets.length, 0, 'zerplatzen');
  const q = platz('plopp', { d: 120 }), g = q.g; q.u.hp = 1000; q.sup(); assert.equal(q.u.hp, 1800); q.lauf(.1); assert(q.u.big); q.w.damage(q.u, 1000, g); assert.equal(q.u.hp, 1800 - 600, 'steckt mehr ein'); q.w.damage(g, 1000, q.u); assert.equal(weg(g), 1350, 'mehr Schaden'); q.lauf(6); assert(!q.u.big);
});
test('Boss: lässt sich nicht ziehen, erschrecken, verwandeln oder schrumpfen', () => {
  for (const k of ['hein', 'buh', 'kasimir', 'plopp', 'buddel']) {
    const w = new AC.World('boss', [k, 'rex', 'flora'].map((b, i) => ({ name: 'P' + i, brawler: b, team: 0 })), { lvl: 5 }); for (let i = 0; i < 60 * (AC.BOSS.intro + 1); i++) w.update(DT); const u = w.units[0], G = w.boss.u; w.bossBot = () => {}; G.dash = null; u.hp = u.maxHp; u.stunUntil = 0; u.dash = null; stell(w, u, G.x, G.y + G.r + 90); const hp = G.hp, y = G.y; u.sup = 1; assert(w.superAtk(u, -Math.PI / 2, G.x, G.y), k); u.shieldUntil = 1e9;
    for (let i = 0; i < 60; i++) { w.update(DT); assert(!G.hen && !G.scared && !G.tiny && !(G.dash && G.dash.by), k); } if (k !== 'plopp') assert(G.hp < hp, k + ' macht Schaden'); if (!u.dash) { u.trT = 0; u.hen = u.big = false; u.henUntil = 0; stell(w, u, G.x, G.y + G.r + 60); w.trick(u, 0); for (let i = 0; i < 50; i++) w.update(DT); assert(!G.tiny && !G.stun, k + ' Trick'); }
  }
});

test('Level: je Stufe 5 % mehr Leben, Schaden und Heilung, der Super lädt gleich schnell', () => {
  for (const [lv, f] of [[1, 1], [5, 1.2], [10, 1.45]]) {
    const p = platz('nova', { lv, d: 200 }), { w, u, g } = p; near(u.maxHp, BR.nova.hp * f, 1, 'Leben'); p.atk(); p.lauf(.8); near(weg(g), BR.nova.atk.match(/\d{3,}/)[0] * f, 1.5, 'Schaden'); near(u.sup, +BR.nova.atk.match(/\d{3,}/)[0] / BR.nova.superCost, .004, 'Super');
    const q = platz('frost', { lv }); q.u.hp = 500; q.w.trick(q.u, 0); near(q.u.hp, 500 + AC.TRICKS.frost.heal * f, 1.5, 'Heilung'); const s = platz('buddel', { lv, d: 90 }); s.sup(); s.lauf(1); near(weg(s.g), 1400 * f, 1.5, 'Super-Schaden');
  }
  const w = new AC.World('training', [{ name: 'U', brawler: 'funke', team: 0, lv: 4 }], {}), u = w.units[0]; near(u.maxHp, BR.funke.hp * 1.15, 1, 'Trainingsplatz'); w.swap(u, 'rex', 0, 7); near(u.maxHp, BR.rex.hp * 1.3, 1, 'nach dem Tausch'); assert.equal(u.lv, 7);
  for (const lv of [undefined, null, 0, -3, 99, 'x', 2.7]) { const v = new AC.World('bounty', [{ name: 'A', brawler: 'nova', team: 0, lv }, { name: 'B', brawler: 'nova', team: 1 }], {}).units[0]; assert(v.lv >= 1 && v.lv <= 10 && Number.isInteger(v.lv) && v.maxHp > 0, 'unsinnige Angabe: ' + lv); }
});
test('Level: Kraftwürfel im Showdown und das Ergebnis kennen das Level', () => {
  const ps = [...Array(6)].map((_, i) => ({ name: 'B' + i, brawler: K[i], team: i, isBot: true, lv: i + 1 })), w = new AC.World('showdown', ps, { lvl: 6 }); let würfel = 0;
  while (!w.over && w.time < 200) { w.update(DT); w.events.length = 0; w.tileChanges.length = 0; for (const u of w.units) if (u.cubes) { würfel++; near(u.maxHp, BR[u.type].hp * u.pw * (1 + .1 * u.cubes), 3, u.type); } } assert(würfel > 0); assert.deepEqual(w.result.units.map(u => u.lv).sort(), [1, 2, 3, 4, 5, 6]);
});
console.log(fail ? fail + ' Fehler' : 'Brawler ok'); process.exit(fail ? 1 : 0);
