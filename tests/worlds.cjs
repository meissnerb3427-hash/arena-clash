// Besonderheiten der Welten (special.js): Verteilung, Fairness, jede einzeln und ganze Runden in allen Modi.
// Aufruf: node tests/worlds.cjs
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick']) require('../' + f + '.js');
const AC = globalThis.AC, assert = require('assert'), T = AC.T, X = AC.SPX, TI = AC.TILE, K = AC.BRAWLER_KEYS, DT = 1 / 60;
const MODES = ['showdown', 'gems', 'bounty', 'ball', 'zone'], WORLDS = AC.THEME_KEYS;
let fail = 0; const ok = (t, s) => console.log('ok  ' + t + (s ? ': ' + s : ''));
const test = (name, f) => { try { ok(name, f()); } catch (e) { fail++; console.error('FEHLER ' + name + ': ' + (e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const team = (mode, n = 6, pick = i => K[i % K.length], bot = () => true) => [...Array(n)].map((_, i) => ({ name: 'B' + i, brawler: pick(i), team: mode === 'showdown' ? i : i % 2, isBot: bot(i) }));
const world = (mode, theme, o = {}) => new AC.World(mode, team(mode, o.n, o.pick, o.bot), Object.assign({ lvl: 5, theme }, o.opt));
const tile = v => [Math.floor(v.x / T), Math.floor(v.y / T)];
/* Nach dem Zählen (LOS!) mit lauter stillstehenden Figuren, um einzelne Dinge nachzustellen */
function lab(theme, pick, mode = 'bounty') {
  const w = world(mode, theme, { pick, bot: () => false }); for (let i = 0; i < 260; i++) w.update(DT);
  for (const u of w.units) { u.shieldUntil = 0; u.ctrl.mx = u.ctrl.my = 0; } w.events.length = 0; return w;
}
const run = (w, s, f) => { const ev = []; for (let i = 0; i < s / DT; i++) { if (f) f(i); w.update(DT); ev.push(...w.events.splice(0)); w.tileChanges.length = 0; } return ev; };
/* Zwei freie Stellen in gerader Linie, zum Laufen und Messen */
const solid = AC.solidMove;

test('Texte und Werte', () => {
  for (const k of WORLDS) { const s = AC.SPECIALS[k]; assert(s && s.k && s.name && s.tip && s.tip.length < 62, k); assert(typeof AC.World.prototype['make_' + s.k] === 'function', k); }
  return WORLDS.map(k => AC.SPECIALS[k].name).join(', ');
});

test('Verteilung: spiegelgleich, alles erreichbar, wichtige Stellen frei', () => {
  let n = 0; const few = {};
  for (const th of WORLDS) for (const [mode, cnt] of [...MODES.map(m => [m, 6]), ['showdown', 2]]) for (let r = 0; r < 12; r++) {
    const w = world(mode, th, { n: cnt }), W = w.MW, H = w.MH, at = (x, y) => w.map[y * W + x], id = th + '/' + mode; n++;
    let own = w.sp.k === 'fire' ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = at(x, y); if (v < 6) continue; own++;
      const g = t => t >= TI.wind ? 'w' : t; assert.equal(g(at(W - 1 - x, y)), g(v), id + ' links/rechts'); assert.equal(g(at(x, H - 1 - y)), g(v), id + ' oben/unten');
      if (v >= TI.wind) { const d = AC.WIND_DIR[v - TI.wind], e = AC.WIND_DIR[at(W - 1 - x, H - 1 - y) - TI.wind]; assert(d[0] === -e[0] && d[1] === -e[1], id + ' Wind gegenüber'); }
      const px = x * T + T / 2, py = y * T + T / 2; assert(!w.spawns.flat().some(s => AC.dist(s.x, s.y, px, py) < T), id + ' auf Startplatz'); assert(!w.healSpots.some(s => AC.dist(s.x, s.y, px, py) < T), id + ' auf Heilpilz');
      if (v === TI.keg) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) assert(!solid(at(x + a, y + b)), id + ' Fass versperrt den Weg');
    }
    if (!own) few[id] = (few[id] || 0) + 1;
    { const s = tile(w.spawns.flat()[0]), da = w.reach(s[1] * W + s[0]); assert(!w.map.some((v, i) => v !== 1 && v !== 3 && !da[i]), id + ' zugemauerter Bereich'); }   // sonst säße Volt nach einem Blitzsprung fest
    // Wegsuche von einem Startplatz aus: jeder Pilz, jedes Tor und jede Landestelle ist zu Fuß erreichbar
    const s = tile(w.spawns.flat()[0]), L = w.links; w.links = null; w.mapVer++; const d = w.flow(s[0], s[1]); w.links = L;
    for (const p of w.sp.list) {
      const [a, b] = tile({ x: p.lx, y: p.ly }), [e, f] = tile(p); assert(d[b * W + a] >= 0 || w.sp.k === 'gate', id + ' Landestelle abgeschnitten');
      assert([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => d[(f + y) * W + e + x] >= 0), id + ' nicht erreichbar');
      if (w.sp.k === 'gate') { const q = w.sp.list.find(o => o.x === p.lx && o.y === p.ly); assert(q && q.lx === p.x && q.ly === p.y && q.c === p.c, id + ' Tor ohne Gegenstück'); }
      if (w.sp.k === 'jump') { const l = AC.dist(p.x, p.y, p.lx, p.ly) / T; assert(l >= X.jump.min - .01 && l <= X.jump.max + .01, id + ' Sprungweite'); if (mode !== 'showdown') assert(!w.spawns.flat().some(s => AC.dist(s.x, s.y, p.lx, p.ly) < 4 * T), id + ' landet im Startfeld'); }
    }
    // Der Gast baut sich daraus dieselbe Liste
    assert.deepEqual(AC.spFrom(JSON.parse(JSON.stringify(w.spNet()))), JSON.parse(JSON.stringify(w.sp)), id + ' Netz');
  }
  const bad = Object.entries(few).filter(([, c]) => c > 3); assert(!bad.length, 'zu oft leer: ' + JSON.stringify(bad));
  return n + ' Karten, davon ohne eigene Kacheln ' + Object.values(few).reduce((a, b) => a + b, 0);
});

test('Aus im Bosskampf, auf dem Trainingsplatz und mit dem Schalter', () => {
  for (const th of WORLDS) {
    for (const w of [new AC.World('boss', team('gems', 3).map(p => ({ ...p, team: 0 })), { theme: th }), new AC.World('training', team('gems', 1), { theme: th }), world('gems', th, { opt: { special: false } })])
      assert(!w.sp && ![...w.map].some(v => v > 5) && w.spNet() === 0, th + ' ' + w.mode);
    assert(AC.spFrom(0) === null);
  }
});

test('Sprungpilz: landet genau, in der Luft unverwundbar und ohne Schuss', () => {
  for (const k of K) {
    const w = lab('meadow', i => i === 0 ? k : 'funke'), [u, e] = w.units, p = w.sp.list[0]; u.x = p.x; u.y = p.y; const hp = u.hp;
    let shot = 0, air = 0; const ev = run(w, X.jump.dur + .1, i => {
      if (u.air) { air++; w.damage(u, 500, e); w.knock(u, e.x, e.y, 200); u.sup = 1; const a = u.ammo; w.attack(u, 0); w.superAtk(u, 0); if (u.ammo < a || u.sup < 1) shot++; }
    });
    assert(air > 30, k + ' fliegt nicht'); assert(!u.air && !u.dash, k + ' landet nicht'); assert(AC.dist(u.x, u.y, p.lx, p.ly) < 3, k + ' landet daneben'); assert.equal(u.hp, hp, k + ' in der Luft getroffen'); assert.equal(shot, 0, k + ' schießt in der Luft');
    assert(ev.filter(e => e.k === 'hop').length === 1 && ev.filter(e => e.k === 'land').length === 1, k + ' Ereignisse');
  }
  return 'alle 16 Brawler';
});

test('Mondtor: bringt ans andere Ende, wirkt erst nach dem Herausgehen wieder', () => {
  const w = lab('night'), u = w.units[0], p = w.sp.list[0]; u.x = p.x; u.y = p.y; let ev = run(w, .1);
  assert(AC.dist(u.x, u.y, p.lx, p.ly) < 4 && ev.some(e => e.k === 'gate' && e.id === u.id)); const hp = u.hp; w.damage(u, 300, w.units[1]); assert.equal(u.hp, hp, 'kein Schutz bei der Ankunft');
  ev = run(w, X.gate.cool + 1); assert(!ev.some(e => e.k === 'gate'), 'springt im Stehen zurück');
  w.damage(u, 300, w.units[1]); assert(u.hp < hp, 'Schutz endet nicht');
  u.x += X.gate.reach + 30; run(w, .1); u.x = p.lx; ev = run(w, .1); assert(ev.some(e => e.k === 'gate') && AC.dist(u.x, u.y, p.x, p.y) < 4, 'Rückweg');
  u.x += X.gate.reach + 30; run(w, .1); u.x = p.x; ev = run(w, .1); assert(!ev.some(e => e.k === 'gate'), 'keine Pause dazwischen');
});

test('Showdown: Pilze und Tore schließen, bevor man im Gas landet', () => {
  for (const th of ['meadow', 'night']) {
    const w = world('showdown', th, { bot: () => false }), L = w.sp.list; assert(L.length >= 4, th + ' zu wenige'); assert(L.every((_, i) => w.spotOpen(i)), th + ' am Anfang zu');
    for (const u of w.units) u.shieldUntil = 1e9; let closed = 0;
    for (let i = 0; i < 60 * 200 && !w.over; i++) { w.update(DT); w.events.length = 0; if (i % 30) continue; const h = w.safeHalf(), c = w.MW * T / 2; L.forEach((p, k) => { const inside = Math.abs(p.lx - c) < h && Math.abs(p.ly - c) < h; if (w.spotOpen(k)) assert(inside, th + ' offen, obwohl das Ziel im Gas liegt'); else closed++; }); }
    assert(closed > 0, th + ' schließt nie');
  }
});

test('Pulverfass: verletzt nur Gegner, zündet Nachbarn an, kommt wieder', () => {
  const w = lab('desert'), [a, e, f] = w.units, k = w.kegSpots[0]; assert(k, 'kein Fass');   // a und f Team 0, e Team 1
  a.x = k.x - 60; a.y = k.y; f.x = k.x; f.y = k.y - 60; e.x = k.x + 60; e.y = k.y; const hp = [a.hp, f.hp, e.hp];
  const n = [k.i + 3, k.x + 3 * T]; w.map[n[0]] = TI.keg; w.kegSpots.push({ i: n[0], x: n[1], y: k.y, next: 0 });   // ein zweites daneben: 3 Kacheln weiter, also außerhalb der Explosion
  w.lightKeg(k.i, a); w.lightKeg(k.i, e); assert.equal(w.kegs.size, 1, 'doppelt gezündet'); assert.equal(w.kegs.get(k.i).team, 0);
  let ev = run(w, X.keg.fuse - .05); assert.equal(e.hp, hp[2], 'zu früh'); ev = run(w, .1);
  assert.equal(a.hp, hp[0], 'trifft den Schützen'); assert.equal(f.hp, hp[1], 'trifft Mitspieler'); assert(hp[2] - e.hp >= X.keg.dmg * .9, 'Gegner heil: ' + (hp[2] - e.hp)); assert(ev.some(q => q.k === 'boom' && q.c === 8)); assert.equal(w.map[k.i], 0);
  // Kette: ein Fass in Reichweite der Explosion fängt mit kurzer Lunte Feuer und gehört demselben
  const w2 = lab('desert'), k2 = w2.kegSpots[0], j = k2.i + 2; w2.map[j] = TI.keg; w2.kegSpots.push({ i: j, x: k2.x + 2 * T, y: k2.y, next: 0 }); w2.lightKeg(k2.i, w2.units[0]); ev = run(w2, X.keg.fuse + .05);
  assert(w2.kegs.has(j) && w2.kegs.get(j).team === 0, 'Nachbar brennt nicht'); assert.equal(ev.filter(q => q.k === 'fuse').pop().d, Math.round(X.keg.chain * 100), 'Nachbar mit langer Lunte'); run(w2, X.keg.chain + .05); assert.equal(w2.map[j], 0);
  assert.equal(typeof w2.chain, 'function', 'Merker überschreibt eine Methode');
  // Nachwachsen: nicht, solange jemand auf der Stelle steht
  for (const u of w.units) { u.x = w.spawns[u.team][0].x; u.y = w.spawns[u.team][0].y; u.shieldUntil = 1e9; } a.x = k.x; a.y = k.y; run(w, X.keg.back + 3); assert.equal(w.map[k.i], 0, 'wächst in eine Figur'); a.x = w.spawns[0][0].x; a.y = w.spawns[0][0].y; run(w, 2.5); assert.equal(w.map[k.i], TI.keg, 'kommt nicht wieder');
});

test('Jeder Brawler kann ein Fass mit seinem Angriff zünden', () => {
  const no = []; for (const k of K) {
    let lit = false; for (let r = 0; r < 4 && !lit; r++) {
      const w = lab('desert', () => k), u = w.units[0], q = w.kegSpots.find(s => [1, 2].every(d => !solid(w.tile(Math.floor(s.x / T) - d, Math.floor(s.y / T)))) && !solid(w.tile(Math.floor(s.x / T) - 1, Math.floor(s.y / T) + 1))); if (!q) continue;
      for (const o of w.units) if (o !== u) { o.x = w.spawns[1][0].x; o.y = w.spawns[1][0].y; }
      u.x = q.x - 78; u.y = q.y; for (let i = 0; i < 5 && !lit; i++) { u.ammo = 3; w.attack(u, 0, q.x, q.y); if (run(w, .9).some(e => e.k === 'fuse')) lit = true; u.x = q.x - 78; u.y = q.y; }
    } if (!lit) no.push(k);
  } assert(!no.length, 'zünden nicht: ' + no.join(', '));
});

test('Glatteis: man rutscht nach und ist etwas schneller', () => {
  const stop = ice => { const w = lab('snow'); w.sp.floor = true; w.healSpots = []; const u = w.units[0]; for (let y = 1; y < w.MH - 1; y++) for (let x = 1; x < w.MW - 1; x++) w.map[y * w.MW + x] = ice ? TI.ice : 0; for (const o of w.units) if (o !== u) { o.x = T * 2; o.y = T * 2; }
    u.x = 5 * T; u.y = w.MH / 2 * T; u.ctrl.mx = 1; run(w, 1.6); const v = u.vx; u.ctrl.mx = 0; const x = u.x; run(w, 1.5); return [v, u.x - x]; };
  const a = stop(true), b = stop(false); assert(a[0] > b[0] * 1.03 && a[0] < b[0] * 1.2, 'Tempo ' + a[0] + ' / ' + b[0]); assert(b[1] < 6 && a[1] > 40 && a[1] < 150, 'Bremsweg ' + a[1].toFixed(0) + ' / ' + b[1].toFixed(0));
  return 'Bremsweg ' + a[1].toFixed(0) + ' statt ' + b[1].toFixed(0) + ' Punkte';
});

test('Windbahn: schiebt an, aber auch der Langsamste kommt dagegen an', () => {
  const slow = K.slice().sort((a, b) => AC.BRAWLERS[a].speed - AC.BRAWLERS[b].speed)[0];
  const v = (tileNo, mx) => { const w = lab('autumn', () => slow), u = w.units[0]; for (let y = 1; y < w.MH - 1; y++) for (let x = 1; x < w.MW - 1; x++) w.map[y * w.MW + x] = tileNo; for (const o of w.units) if (o !== u) { o.x = T * 2; o.y = T * 2; } u.x = w.MW / 2 * T; u.y = w.MH / 2 * T; u.ctrl.mx = mx; const x = u.x; run(w, .8); return (u.x - x) / .8; };
  const n = v(0, 1), mit = v(TI.wind, 1), gegen = -v(TI.wind, -1), still = v(TI.wind, 0); assert(mit > n * 1.3 && gegen > n * .35 && still > 60 && still < 130, [n, mit, gegen, still].map(Math.round).join('/'));
  return slow + ': ' + Math.round(n) + ' ohne, ' + Math.round(mit) + ' mit und ' + Math.round(gegen) + ' gegen den Wind';
});

test('Torjagd: Der Ball gleitet auf Eis weiter und treibt im Wind', () => {
  const roll = (th, no, vx) => { const w = lab(th, () => 'funke', 'ball'), b = w.ball; for (let y = 1; y < w.MH - 1; y++) for (let x = 1; x < w.MW - 1; x++) w.map[y * w.MW + x] = no; w.units.forEach(u => { u.x = w.spawns[u.team][0].x; u.y = w.spawns[u.team][0].y; });
    b.x = w.MW / 2 * T; b.y = w.MH / 2 * T; b.vx = vx; b.vy = 0; b.carrier = null; const x = b.x; let t = 0; for (; t < 240 && !b.carrier; t++) { w.update(DT); w.events.length = 0; } return b.x - x; };
  const a = roll('snow', 0, 200), e = roll('snow', TI.ice, 200), i = roll('autumn', TI.wind, 0); assert(e > a * 1.4, 'Eis ' + a.toFixed(0) + ' / ' + e.toFixed(0)); assert(i > 60, 'Wind ' + i.toFixed(0)); return 'normal ' + a.toFixed(0) + ', Eis ' + e.toFixed(0) + ', Wind ' + i.toFixed(0) + ' Punkte';
});

test('Feuerregen: angekündigt, für alle ausweichbar, für beide Teams gleich', () => {
  const slow = Math.min(...K.map(k => AC.BRAWLERS[k].speed)), way = X.fire.r + 20; assert(way / slow < X.fire.fall - .3, 'zu knapp: ' + (way / slow).toFixed(2) + ' s nötig');
  const w = lab('volcano'), F = w.fire; F.t = X.fire.warn + .05; F.on = false; let ev = run(w, .2); assert(ev.some(e => e.k === 'quake'), 'kein Grollen'); assert(!w.lobs.length); run(w, X.fire.warn - .1);
  const l = w.lobs.filter(q => q.kind === 'ember'); assert(l.length >= 4 && l.length % 2 === 0, l.length + ' Brocken');
  const cx = w.MW * T, cy = w.MH * T, near = t => w.units.filter(u => u.team === t).reduce((n, u) => n + l.filter(q => AC.dist(q.x1, q.y1, u.x, u.y) < 4).length, 0); assert.equal(near(0), near(1), 'ein Team bekommt mehr');
  for (const u of w.units) { u.hp = 1; } const sc = w.score.slice(); ev = run(w, X.fire.fall + 1.5); const dead = ev.filter(e => e.k === 'die'); assert(dead.every(e => !e.by), 'Punkte für Feuer');
  let rounds = 0, pair = 0; for (let r = 0; r < 40; r++) { const q = world('gems', 'volcano'); q.fireRain(); const m = q.lobs; rounds++; for (const a of m.slice(2)) if (m.some(b => Math.abs(b.x1 + a.x1 - q.MW * T) < 1 && Math.abs(b.y1 + a.y1 - q.MH * T) < 1)) pair++; assert(m.every(a => !q.spawns.flat().some(s => AC.dist(s.x, s.y, a.x1, a.y1) < T * 2.4) || m.indexOf(a) < 2), 'trifft das Startfeld'); }
  assert(pair > rounds * 4, 'nicht spiegelgleich'); return 'Weg heraus ' + (way / slow).toFixed(2) + ' s, Zeit ' + X.fire.fall + ' s';
});

test('Rückstoß und Sturm enden nie in einer Mauer (auch bei 30 Bildern je Sekunde)', () => {
  let n = 0; for (const dt of [1 / 60, 1 / 30]) for (const th of WORLDS) for (const m of ['bounty', 'ball']) {
    const w = world(m, th, { opt: { lvl: 9 }, pick: i => ['bollwerk', 'funke', 'brocken', 'wirbel', 'bumm', 'stachel'][i] });
    for (let i = 0; i < 40 / dt && !w.over; i++) { w.update(dt); w.events.length = 0; for (const u of w.units) if (u.alive && !u.dash) { n++; assert(!solid(w.tileAt(u.x, u.y)), th + ' ' + u.type + ' steckt in der Mauer'); } }
  } return n + ' Stellungen';
});

test('Kaktuswand unter den Füßen: Wer landet, zurückkommt oder gerettet wird, zertritt sie', () => {
  const wall = (w, x, y) => { for (const [a, b] of [[0, 0], [0, -1], [0, 1]]) { const i = (Math.floor(y / T) + b) * w.MW + Math.floor(x / T) + a, v = w.map[i]; if (v === 0 || v === 2) { w.tempWalls.push({ i, prev: v, until: w.time + 7 }); w.setTile(i, 5); } } };
  const free = (w, u, x, y, t) => { assert(AC.dist(u.x, u.y, x, y) < 9, t + ': steht ' + Math.round(AC.dist(u.x, u.y, x, y)) + ' Punkte daneben'); assert(!solid(w.tileAt(u.x, u.y)), t + ': steckt fest'); };
  for (const k of K) {   // Sprungpilz: vorher war dort ein Busch, der ist danach wieder da
    const w = lab('meadow', () => k), u = w.units[0], p = w.sp.list[0], i = Math.floor(p.ly / T) * w.MW + Math.floor(p.lx / T); w.map[i] = 2; u.x = p.x; u.y = p.y; run(w, .1); wall(w, p.lx, p.ly); assert.equal(w.map[i], 5); const ev = run(w, X.jump.dur + .05);
    free(w, u, p.lx, p.ly, k + ' Landung'); assert.equal(w.map[i], 2, 'Busch weg'); assert(ev.some(e => e.k === 'wilt')); assert(w.tempWalls.every(q => q.i !== i)); }
  const w = lab('snow'), u = w.units[1]; w.die(u, w.units[0]); wall(w, u.spawn.x, u.spawn.y); u.respawnAt = w.time + .1; run(w, .3); assert(u.alive); free(w, u, u.spawn.x, u.spawn.y, 'Zurückkommen');
  const b = new AC.World('boss', team('boss', 3).map(q => ({ ...q, team: 0 })), { lvl: 3 }), d = b.units[0], x = 9.5 * T, y = 12.5 * T; for (let r = 0; r < 260; r++) b.update(DT); d.x = x; d.y = y; b.damage(d, 1e6, b.boss.u); d.shieldUntil = 0; if (d.alive) b.die(d, b.boss.u); wall(b, x, y); b.revive(d, [b.units[1]]); assert(d.alive); free(b, d, x, y, 'Gerettet');
});

test('Aktionen eines Gastes während des Flugs warten bis zur Landung', () => {
  const w = lab('meadow'), u = w.units[0], p = w.sp.list[0]; u.x = p.x; u.y = p.y; run(w, .1); assert(u.air); u.ammo = 3;
  w.remoteAct(u, { t: 'f', n: 7, a: 0, x: u.x + 200, y: u.y }); assert(u.sq !== 7 && u.wait && u.wait.length === 1, 'wartet nicht'); run(w, X.jump.dur + .2); assert.equal(u.sq, 7, 'nicht bestätigt'); assert(!u.wait || !u.wait.length);
  // Besiegt, bevor sie dran war: trotzdem bestätigen, sonst wartet der Gast ewig
  u.x = p.x; u.y = p.y; u.spT = 0; u.spLock = false; run(w, .1); assert(u.air, 'zweiter Sprung'); w.remoteAct(u, { t: 'f', n: 8, a: 0, x: u.x, y: u.y }); w.die(u, null); assert.equal(u.sq, 8);
});

test('Ganze Runden: jede Welt in jedem Modus geht zu Ende, Bots benutzen alles', () => {
  const use = {}, dmg = {}; let sum = {};
  for (const [a, th] of WORLDS.entries()) for (const [b, mode] of MODES.entries()) {
    const w = world(mode, th, { opt: { lvl: [3, 6, 10][(a + b) % 3] }, pick: i => K[(i * 5 + a * 7 + b * 3) % K.length] }); let i = 0;
    for (; i < 60 * 300 && !w.over; i++) { w.update(DT); for (const e of w.events) { if (['hop', 'gate', 'fuse', 'quake'].includes(e.k)) use[th] = (use[th] || 0) + 1; if (e.k === 'dmg') sum[th] = (sum[th] || 0) + (e.v || 0); } w.events.length = 0; w.tileChanges.length = 0; if (i % 6 === 0) w.snap(); }
    assert(w.over, th + '/' + mode + ' endet nicht'); assert(w.units.every(u => isFinite(u.x) && isFinite(u.y)), th + '/' + mode + ' Stelle ungültig');
  }
  for (const th of ['meadow', 'desert', 'night', 'volcano']) assert(use[th] > 3, th + ' wird nicht benutzt: ' + use[th]);
  return Object.entries(use).map(([k, v]) => AC.SPECIALS[k].name + ' ' + v + '×').join(', ');
});

console.log(fail ? fail + ' Fehler' : 'Welten ok'); process.exit(fail ? 1 : 0);
