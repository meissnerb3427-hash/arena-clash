// Tricks (trick.js): Tut jeder genau das, was sein Text sagt? Pausen, wann es nicht geht, Ball, Busch, Boss und Bots.
// Aufruf: node tests/tricks.cjs   (Gast und Gastgeber prüft tests/lag.cjs, SAAT=5 nimmt für die Runden der Bots andere Zufallszahlen, LOG=1 zeigt, wie oft ein Trick nichts brachte)
let zufall = Math.random; Math.random = () => zufall();   // vor dem Laden: Die Spieldateien merken sich Math.random
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick']) require('../' + f + '.js');
const AC = globalThis.AC, assert = require('assert'), T = AC.T, TR = AC.TRICKS, K = AC.BRAWLER_KEYS, BR = AC.BRAWLERS, DT = 1 / 60, dist = (a, b) => AC.dist(a.x, a.y, b.x, b.y);
let fail = 0; const ok = (t, s) => console.log('ok  ' + t + (s ? ': ' + s : ''));
const test = (name, f) => { try { ok(name, f()); } catch (e) { fail++; console.error('FEHLER ' + name + ': ' + (e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg}: ${typeof a === 'number' ? +a.toFixed(1) : a} statt ${b}`);

/* Leerer Platz: u probiert den Trick, g Gegner (100 Punkte rechts von u), m Mitspieler (100 Punkte links). Niemand bewegt sich von selbst */
function platz(k, { mode = 'bounty', gegner = 'rex', mit = 'funke', lvl = 5 } = {}) {
  const w = new AC.World(mode, [{ name: 'U', brawler: k, team: 0 }, { name: 'G', brawler: gegner, team: 1 }, { name: 'M', brawler: mit, team: 0 }], { lvl, theme: 'snow', special: false }), [u, g, m] = w.units;
  for (let i = 0; i < w.map.length; i++) if (!w.isBorder(i % w.MW, Math.floor(i / w.MW)) && w.map[i] !== 0) w.setTile(i, 0);
  for (let i = 0; i < 260; i++) w.update(DT);
  const X = w.MW * T / 2, Y = w.MH * T / 2; w.healSpots = []; w.pickups = []; w.tileChanges.length = 0; for (const [o, dx] of [[u, 0], [g, 100], [m, -100]]) stell(w, o, X + dx, Y);
  for (const o of w.units) { o.shieldUntil = 0; o.ang = 0; o.trT = 0; o.hp = o.maxHp; } w.events.length = 0;
  return { w, u, g, m, X, Y, lauf: (s, f) => { const ev = []; for (let i = 0; i < Math.round(s / DT); i++) { if (f) f(i); w.update(DT); ev.push(...w.events.splice(0)); w.tileChanges.length = 0; } return ev; }, los: () => w.trick(u, w.trickDir(u)) };
}
function stell(w, o, x, y) { o.x = x; o.y = y; o.vx = o.vy = 0; w.pushed(o); }

test('Texte: Name, kurzer Tipp, und jede Zahl stimmt', () => {
  assert.deepEqual(Object.keys(TR).sort(), [...K].sort(), 'jeder Brawler hat genau einen Trick'); const namen = new Set();
  for (const k of K) {
    const t = TR[k]; namen.add(t.name); assert(t.name.length <= 14, k + ' Name zu lang'); assert(t.tip.length <= 44, k + ' Tipp zu lang: ' + t.tip.length); assert(t.txt.length <= 84, k + ' Text zu lang: ' + t.txt.length); assert(!/[.!]$/.test(t.txt) && /^[a-zäöü]/.test(t.txt), k + ' Text ist die Fortsetzung von „' + BR[k].name + ' …“');
    assert(t.cd >= 8 && t.cd <= 22, k + ' Pause'); const zahl = (t.txt + ' ' + t.tip).match(/\d+/g) || [], werte = ['sec', 'dmg', 'heal', 'dps', 'n'].filter(q => t[q]).map(q => t[q]);
    for (const z of zahl) assert(werte.includes(+z), k + ': ' + z + ' steht im Text, aber nicht in den Werten'); for (const q of werte) assert(t.txt.includes(q), k + ': ' + q + ' fehlt im Text');
    if (t.back) assert(t.back === .5 && /halber Kraft/.test(t.txt), k + ' halbe Kraft');
  }
  assert.equal(namen.size, K.length, 'Namen doppelt'); return K.map(k => TR[k].name).join(', ');
});

const EINZELN = {
  funke() { const p = platz('funke'); p.u.ammo = .2; assert(p.los()); assert.equal(p.u.ammo, 3); },
  nova() {
    const p = platz('nova', { gegner: 'funke' }), { w, u, g } = p, hp = g.hp, x = g.x; stell(w, g, u.x + 60, u.y); u.ctrl.mx = 1; u.ang = Math.PI; assert(p.los()); u.ctrl.mx = 0; p.lauf(.4);   // läuft nach rechts und zielt nach links: Es zählt die Laufrichtung
    near(u.x - p.X, TR.nova.v * TR.nova.t, 30, 'Weg'); assert(!u.dash); assert.equal(g.hp, hp, 'rempelt niemanden an'); near(g.x, x - 40, 1, 'Gegner steht noch da');
    const q = platz('nova'); assert(q.los()); q.lauf(.4); assert(q.u.x < q.X - 150, 'im Stehen nach hinten');
  },
  brocken() {
    const p = platz('brocken'), { w, u, g, m } = p, hm = m.hp, x = g.x; assert(p.los()); assert.equal(g.maxHp - g.hp, TR.brocken.dmg); assert(g.x - x > 60, 'weggeschleudert'); assert.equal(m.hp, hm, 'Mitspieler'); near(m.x, p.X - 100, 1, 'Mitspieler bleibt stehen');
    near(u.sup, TR.brocken.dmg / BR.brocken.superCost * AC.SUPER_BACK, .005, 'lädt den Super nur zu einem Teil'); const q = platz('brocken'); stell(q.w, q.g, q.X + 260, q.Y); q.los(); assert.equal(q.g.hp, q.g.maxHp, 'zu weit weg');
  },
  junkie() {
    const weg = an => { const p = platz('junkie'); if (an) assert(p.los()); const x = p.u.x; p.lauf(1, () => { p.u.ctrl.mx = 1; }); return [p.u.x - x, p]; }, [a] = weg(false), [b, p] = weg(true); assert(b / a > 1.25, 'schneller: ' + (b / a).toFixed(2)); p.u.ctrl.mx = 0; p.lauf(TR.junkie.sec - .9); assert(!p.u.haste, 'hört wieder auf');
  },
  flora() {
    const p = platz('flora'), { w, u, g } = p; stell(w, g, p.X, p.Y + 400); u.ang = 0; assert(p.los()); p.lauf(1); assert.equal(w.pickups.length, 1); const z = w.pickups[0]; assert.equal(z.kind, 'heal'); assert(dist(z, u) < 120 && dist(z, u) > 20, 'liegt neben ihr: ' + dist(z, u).toFixed(0));
    g.hp = 1000; stell(w, g, z.x, z.y); p.lauf(.3); assert(g.hp > 1000 && !w.pickups.length, 'auch Gegner dürfen ihn essen');
    stell(w, g, p.X, p.Y + 400); for (let i = 0; i < 3; i++) { u.trT = 0; u.ang = i * 2; assert(p.los()); p.lauf(1); } assert.equal(w.pickups.length, TR.flora.max, 'höchstens zwei'); p.lauf(TR.flora.keep); assert.equal(w.pickups.length, 0, 'verwelkt');
  },
  volt() {
    const p = platz('volt'), { w, u } = p; let da; p.lauf(2.2); assert.equal(p.los(), false, 'im Stehen geht es nicht'); assert.equal(u.trT, 0, 'kostet dann auch nichts'); u.hp = 1500;
    p.lauf(3, i => { u.ctrl.mx = .3; u.lastHit = w.time; if (i === Math.round(1 / DT)) da = { x: u.x, y: u.y }; }); u.ctrl.mx = 0; const x = u.x; assert(p.los()); assert(x - u.x > 80, 'springt zurück'); near(u.x, da.x, 14, 'Stelle von vor 2 Sekunden'); assert.equal(u.hp, 1500); p.lauf(.2); assert.equal(p.los(), false);
  },
  gummi() {
    const p = platz('gummi'), { w, u, g } = p, schuss = () => w.shoot(g, Math.PI, 'pellet', 700, 400, 600); assert(p.los()); schuss(); let ev = p.lauf(.5); assert.equal(u.hp, u.maxHp, 'prallt ab'); assert.equal(g.maxHp - g.hp, 600 * TR.gummi.back, 'fliegt mit halber Kraft zurück'); assert(ev.some(e => e.k === 'boing'));
    g.hp = g.maxHp; w.shoot(g, Math.PI, 'rocket', 700, 400, 950, { r: 9, splash: 82 }); p.lauf(.5); assert.equal(u.hp, u.maxHp, 'Rakete prallt ab'); assert(g.hp < g.maxHp, 'Rakete kommt zurück'); p.lauf(TR.gummi.sec); g.hp = g.maxHp; schuss(); p.lauf(.5); assert.equal(u.maxHp - u.hp, 600, 'danach trifft es wieder');
  },
  glut() {
    const p = platz('glut'), { w, u, g, m } = p; stell(w, g, p.X, p.Y - 300); stell(w, m, p.X, p.Y); assert(p.los()); p.lauf(.8, () => { u.ctrl.mx = 1; }); u.ctrl.mx = 0; assert(w.zones.filter(z => z.kind === 'trail').length >= 4, 'Spur'); stell(w, g, p.X + 60, p.Y); g.hp = g.maxHp; p.lauf(1);
    near(g.maxHp - g.hp, TR.glut.dps, TR.glut.dps * .26, 'Schaden je Sekunde, auch wo Flammen übereinander liegen'); assert.equal(m.hp, m.maxHp, 'Mitspieler'); assert.equal(u.hp, u.maxHp); p.lauf(TR.glut.sec + TR.glut.keep); assert(!w.zones.length, 'Feuer geht aus');
  },
  mira() {
    const p = platz('mira'), { w, u, g } = p, X = Math.floor(p.X / T), Y = Math.floor(p.Y / T); stell(w, u, X * T + T / 2, Y * T + T / 2); stell(w, g, u.x, u.y + 300); for (const [dx, v] of [[2, 1], [3, 3]]) for (let y = Y - 4; y <= Y + 4; y++) w.setTile(y * w.MW + X + dx, v);   // Mauer und Wasser
    assert(p.los()); assert(u.air); p.lauf(.1); w.damage(u, 500, g); assert.equal(u.hp, u.maxHp, 'in der Luft trifft sie nichts'); p.lauf(1); assert(!u.air && Math.floor(u.x / T) >= X + 4, 'landet dahinter'); assert(w.freeSpot(u.x, u.y, u.r - 1));
    const q = platz('mira'); for (let i = 0; i < q.w.map.length; i++) if (!q.w.isBorder(i % q.w.MW, Math.floor(i / q.w.MW)) && Math.hypot(i % q.w.MW * T + T / 2 - q.X, Math.floor(i / q.w.MW) * T + T / 2 - q.Y) > 60) q.w.setTile(i, 3); assert.equal(q.los(), false, 'kein Platz'); assert.equal(q.u.trT, 0);
  },
  frost() {
    const p = platz('frost'), { w, u, g } = p; u.hp = 1000; const x = u.x; assert(p.los()); assert.equal(u.hp, 1000 + TR.frost.heal); w.damage(u, 900, g); assert.equal(u.hp, 1000 + TR.frost.heal, 'unverwundbar'); p.lauf(.5, () => { u.ctrl.mx = 1; }); w.knock(u, 1, 0, 80); near(u.x, x, .5, 'festgefroren');
    u.ammo = 3; assert.equal(w.attack(u, 0, u.x + 100, u.y), false, 'kann nicht schießen'); p.lauf(TR.frost.sec - .4); assert(!u.ice && u.x > x, 'taut auf'); const hp = u.hp; w.damage(u, 100, g); assert.equal(u.hp, hp - 100, 'danach trifft es wieder');
  },
  wirbel() {
    const p = platz('wirbel'), { w, u, g, m } = p; stell(w, g, p.X + 220, p.Y); assert(p.los()); near(g.x, p.X + 220 - TR.wirbel.pull, 3, 'herangezogen'); near(m.x, p.X - 100, 1, 'Mitspieler nicht'); assert.equal(g.hp, g.maxHp);
    const q = platz('wirbel'), X = Math.floor(q.X / T); stell(q.w, q.g, (X + 4) * T + T / 2, q.Y); for (let y = 0; y < q.w.MH; y++) q.w.setTile(y * q.w.MW + X + 3, 1); q.los(); assert(q.g.x > (X + 4) * T, 'nicht durch die Mauer'); const r = platz('wirbel'); stell(r.w, r.g, r.X + 60, r.Y); r.los(); assert(dist(r.g, r.u) >= r.g.r + r.u.r, 'steht nicht in ihm');
  },
  rex() {
    const p = platz('rex'), { w, u, g } = p; stell(w, g, p.X, p.Y - 500); u.sup = 1; assert(w.superAtk(u, 0, u.x + 80, u.y)); p.lauf(.5); const o = w.turrets[0]; assert(o); o.hp = 200; u.hp = 2000; assert(p.los()); assert.equal(u.hp, 2000 + TR.rex.heal); assert.equal(o.hp, o.maxHp, 'Geschützturm');
  },
  schatten() {
    const p = platz('schatten'), { w, u, g, m } = p; stell(w, g, p.X + 150, p.Y); assert(p.los()); assert.equal(w.bullets.length, TR.schatten.n); p.lauf(.5); assert.equal(g.maxHp - g.hp, TR.schatten.dmg); assert.equal(m.hp, m.maxHp);
  },
  bumm() {
    const p = platz('bumm'), { w, u, g, m } = p, F = () => w.zones.filter(z => z.kind === 'frog'); assert(p.los()); stell(w, u, p.X, p.Y - 200); stell(w, g, p.X, p.Y); p.lauf(TR.bumm.arm - .15); assert.equal(g.hp, g.maxHp, 'erst nach kurzer Zeit scharf'); let ev = p.lauf(.4); assert.equal(g.maxHp - g.hp, TR.bumm.dmg); assert(ev.some(e => e.k === 'boom')); assert(!F().length);
    stell(w, g, p.X, p.Y + 400); for (let i = 0; i < 4; i++) { u.trT = 0; stell(w, u, p.X + i * 90, p.Y); assert(p.los()); p.lauf(.1); } assert.equal(F().length, TR.bumm.max, 'höchstens drei'); stell(w, m, F()[0].x, F()[0].y); p.lauf(1.5); assert.equal(F().length, TR.bumm.max, 'das eigene Team löst ihn nicht aus'); ev = p.lauf(TR.bumm.keep); assert(!F().length && !ev.some(e => e.k === 'boom'), 'verschwindet ohne Knall');
  },
  bollwerk() {
    const p = platz('bollwerk'), { w, u, g, m } = p; assert(p.los()); p.lauf(.1); assert(u.haste && m.haste && !g.haste); p.lauf(TR.bollwerk.sec); assert(!u.haste && !m.haste); u.trT = 0; stell(w, m, p.X - 400, p.Y); p.los(); p.lauf(.1); assert(!m.haste, 'zu weit weg');
  },
  stachel() {
    const p = platz('stachel'), { w, u, g, m } = p; assert(p.los()); p.lauf(1); near(g.maxHp - g.hp, TR.stachel.dps, TR.stachel.dps * .26, 'Schaden je Sekunde'); assert(g.slow && !m.slow && !u.slow, 'nur Gegner werden langsamer'); assert.equal(m.hp, m.maxHp); p.lauf(TR.stachel.keep); assert(!w.zones.length);
  },
  hein() {
    const p = platz('hein'), { w, u, g, m } = p, x = g.x; assert(p.los()); assert.equal(g.maxHp - g.hp, TR.hein.dmg); assert.equal(m.hp, m.maxHp, 'Mitspieler'); g.ctrl.mx = 1; m.ctrl.mx = -1; p.lauf(TR.hein.hold - .1); near(g.x, x, 1, 'hängt fest'); assert(m.x < p.X - 150, 'Mitspieler läuft weiter');
    assert.equal(w.attack(g, Math.PI, u.x, u.y), false, 'kann im Netz nicht schießen'); p.lauf(.5); assert(g.x > x + 30, 'kommt wieder frei'); const q = platz('hein'); stell(q.w, q.g, q.X + 260, q.Y); q.los(); assert.equal(q.g.hp, q.g.maxHp, 'zu weit weg');
  },
  buddel() {
    const p = platz('buddel'), { w, u, g, m } = p, F = () => w.zones.filter(z => z.kind === 'pit'); assert(p.los()); stell(w, u, p.X, p.Y - 200); stell(w, g, p.X, p.Y); p.lauf(TR.buddel.arm - .15); assert.equal(g.hp, g.maxHp, 'erst nach kurzer Zeit scharf'); const ev = p.lauf(.3); assert.equal(g.maxHp - g.hp, TR.buddel.dmg); assert(ev.some(e => e.k === 'snap') && !F().length); assert(g.stun, 'steckt fest'); p.lauf(TR.buddel.hold); assert(!g.stun);
    stell(w, g, p.X, p.Y + 400); for (let i = 0; i < 4; i++) { u.trT = 0; stell(w, u, p.X + i * 90, p.Y); assert(p.los()); p.lauf(.1); } assert.equal(F().length, TR.buddel.max, 'höchstens zwei'); stell(w, m, F()[0].x, F()[0].y); p.lauf(1.5); assert.equal(F().length, TR.buddel.max, 'das eigene Team fällt nicht hinein'); p.lauf(TR.buddel.keep); assert(!F().length);
  },
  kiwi() {
    const p = platz('kiwi'), { w, u, g, m } = p, x = g.x; w.shoot(g, Math.PI, 'pellet', 700, 400, 600); w.shoot(m, Math.PI, 'pellet', 700, 400, 600); assert(p.los()); assert(g.x - x > 50, 'weggeschoben'); near(m.x, p.X - 100, 1, 'Mitspieler'); p.lauf(.05); assert.deepEqual(w.bullets.map(b => b.team), [0], 'nur Schüsse der Gegner sind weg'); p.lauf(.5); assert.equal(u.hp, u.maxHp); assert.equal(g.hp, g.maxHp);
  },
  buh() {
    const p = platz('buh'), { w, u, g, m } = p; stell(w, m, p.X, p.Y + 300); assert(p.los()); w.damage(u, 900, g); w.shoot(g, Math.PI, 'pellet', 700, 400, 600); p.lauf(.3); assert.equal(u.hp, u.maxHp, 'unverwundbar'); assert(w.bullets.length === 1 && w.bullets[0].x < u.x - 20, 'der Schuss fliegt durch ihn hindurch'); assert.equal(w.attack(u, 0, u.x + 90, u.y), false, 'kann nicht angreifen'); const x = u.x; p.lauf(.5, () => { u.ctrl.mx = 1; }); u.ctrl.mx = 0; assert(u.x > x + 50, 'kann laufen');
    p.lauf(TR.buh.sec - .7); assert(!u.ghost); w.damage(u, 100, g); assert.equal(u.maxHp - u.hp, 100, 'danach trifft es wieder');
  },
  kasimir() {
    const n = [0, 0, 0, 0]; for (let i = 0; i < 150; i++) { const p = platz('kasimir'), { u } = p; if (i % 3) { u.hp = 1000; u.ammo = 1; } assert(p.los()); const e = p.w.events.find(e => e.k === 'luck'); n[e.i]++; if (!(i % 3)) assert(e.i > 1, 'zieht nichts, was er nicht brauchen kann');
      if (e.i === 0) assert.equal(u.hp, 1000 + TR.kasimir.heal); else if (e.i === 1) assert.equal(u.ammo, 3); else { p.lauf(.1); assert(e.i === 2 ? u.haste : u.guard); p.lauf(e.i === 2 ? TR.kasimir.fast : TR.kasimir.guard); assert(!u.haste && !u.guard); } }
    assert(n.every(v => v > 8), 'jede Karte kommt vor: ' + n);
    const gast = [0, 0, 0, 0]; for (let n = 1; n <= 80; n++) { const { w, u } = platz('kasimir'); u.hp = 1000; u.ammo = 0; w.remoteAct(u, { t: 'K', n, a: 0, x: 0, y: 0, px: u.x, py: u.y, fe: u.fe }); const e = w.events.find(e => e.k === 'luck'); gast[e.i]++; if (n > 40) gast.lang = Math.max(gast.lang || 0, gast.z = e.i === gast.v ? gast.z + 1 : 1); gast.v = e.i; }
    assert(gast.every(v => v > 8) && gast.lang < 7, 'auch ein Gast zieht gemischte Karten: ' + gast + ', höchstens ' + gast.lang + ' gleiche nacheinander');
  },
  plopp() {
    const p = platz('plopp'), { w, u, g, m } = p; assert(p.los()); p.lauf(.1); assert(g.tiny && !m.tiny); w.damage(u, 1000, g); assert.equal(u.maxHp - u.hp, 500, 'halber Schaden'); u.hp = u.maxHp; p.lauf(TR.plopp.sec); assert(!g.tiny); w.damage(u, 1000, g); assert.equal(u.maxHp - u.hp, 1000); const q = platz('plopp'); stell(q.w, q.g, q.X + 300, q.Y); q.los(); assert(!q.g.tiny, 'zu weit weg');
  }
};
for (const k of K) test(BR[k].name + ' – ' + TR[k].name, () => { assert(EINZELN[k], 'Test fehlt'); EINZELN[k](); return BR[k].name + ' ' + TR[k].txt; });

test('Pause: danach dauert es genau so lange, wie angegeben', () => {
  for (const k of K) {
    const p = platz(k), { w, u } = p, ziel = () => { u.hist = [[w.time - 2, u.x - 120, u.y]]; };   // Volt braucht eine Stelle zum Zurückspringen
    ziel(); assert(p.los(), k); assert.equal(u.trN, 1); near(u.trT - w.time, TR[k].cd, .001, k); p.lauf(2.6); u.hist = null; ziel(); assert.equal(p.los(), false, k + ' zu früh'); assert.equal(u.trN, 1); p.lauf(TR[k].cd - 2.55); if (!u.alive) w.respawn(u); ziel(); assert(p.los(), k + ' wieder bereit'); assert.equal(u.trN, 2);
  }
  const w = new AC.World('training', [{ name: 'U', brawler: 'frost', team: 0 }], {}), u = w.units[0]; for (let i = 0; i < 60; i++) w.update(DT); assert(w.trick(u, 0)); near(u.trT - w.time, AC.TRAIN.trick, .001, 'Trainingsplatz'); w.swap(u, 'rex'); assert.equal(u.trT, 0, 'nach dem Tausch sofort bereit'); assert(!u.ice);
});

test('Wann es nicht geht: besiegt, betäubt, in der Luft, im Sprint, Runde vorbei', () => {
  for (const k of K) for (const [was, f] of [['besiegt', (w, u) => w.die(u, null)], ['betäubt', (w, u) => { u.stunUntil = w.time + 1; }], ['in der Luft', (w, u) => { u.air = true; }], ['im Sprint', (w, u) => { u.dash = { vx: 0, vy: 0, t: 1, hit: new Set() }; }], ['als Huhn', (w, u) => w.toHen(u, 1)], ['als Gespenst', (w, u) => { u.ghostUntil = w.time + 1; u.ghost = true; }], ['vorbei', w => { w.over = true; }]]) {
    const p = platz(k); p.u.hist = [[p.w.time - 2, p.u.x - 120, p.u.y]]; f(p.w, p.u); assert.equal(p.los(), false, k + ' ' + was); assert.equal(p.u.trN, 0);
  }
  const p = platz('gummi'); assert(p.los()); p.lauf(.1); p.w.die(p.u, p.g); assert(!p.u.rub); p.w.respawn(p.u); p.lauf(.1); assert(!p.u.rub, 'nach dem Einsteigen ist er weg'); assert(p.u.trT > p.w.time, 'die Pause läuft weiter');
});

test('Angriffs-Tricks verraten einen, die anderen nicht', () => {
  for (const k of K) { const p = platz(k), { w, u } = p; u.hist = [[w.time - 2, u.x - 120, u.y]]; u.invisUntil = u.shieldUntil = w.time + 9; assert(p.los()); const weg = u.invisUntil <= w.time; assert.equal(weg, !!TR[k].att, k); assert.equal(u.shieldUntil <= w.time, !!TR[k].att, k); }
});

test('Mit dem Ball: wer springt, verliert ihn', () => {
  for (const k of K) {
    const p = platz(k, { mode: 'ball' }), { w, u } = p; stell(w, p.g, p.X + 400, p.Y - 300); u.hist = [[w.time - 2, u.x - 120, u.y]]; const B = w.ball; B.x = u.x; B.y = u.y; B.vx = B.vy = 0; B.lock = 0; p.lauf(.2); assert.equal(B.carrier, u, k + ' hat den Ball'); u.hist = [[w.time - 2, u.x - 120, u.y]]; assert(p.los(), k); assert.equal(B.carrier === u, !TR[k].go && !TR[k].drop, k);
  }
});

test('Boss: lässt sich nicht verschieben, Schaden zählt, Eis hält alles ab', () => {
  const kampf = k => { const w = new AC.World('boss', [k, 'rex', 'flora'].map((b, i) => ({ name: 'P' + i, brawler: b, team: 0 })), { lvl: 5 }); for (let i = 0; i < 60 * (AC.BOSS.intro + 1); i++) w.update(DT); const u = w.units[0], G = w.boss.u; w.bossBot = () => {}; G.dash = null; u.shieldUntil = 0; u.hp = u.maxHp; w.events.length = 0; return { w, u, G, s: n => { for (let i = 0; i < n * 60; i++) w.update(DT); } }; };
  for (const k of ['brocken', 'wirbel']) { const { w, u, G } = kampf(k), hp = G.hp; stell(w, u, G.x, G.y + G.r + 60); const x = G.x, y = G.y; assert(w.trick(u, 0)); assert(G.x === x && G.y === y, k + ' verschiebt ihn'); if (k === 'brocken') assert(G.hp < hp); }
  { const { w, u, G, s } = kampf('bumm'), hp = G.hp; stell(w, u, G.x, G.y); assert(w.trick(u, 0)); stell(w, u, 80, w.MH * T - 90); s(1.2); assert(G.hp < hp, 'Knallfrosch'); }
  { const { w, u, s } = kampf('frost'); stell(w, u, w.MW * T / 2, w.MH * T - 200); assert(w.trick(u, 0)); w.damage(u, 5000, w.boss.u); assert.equal(u.hp, u.maxHp); }
  { const { w, u, G } = kampf('gummi'); stell(w, u, G.x, G.y + 220); assert(w.trick(u, 0)); w.trickUpdate(); const hp = G.hp; w.shoot(G, Math.PI / 2, 'pellet', 600, 400, 500); for (let i = 0; i < 60; i++) w.update(DT); assert(G.hp < hp && u.hp === u.maxHp, 'Schuss vom Boss prallt ab'); }
});

test('Bots setzen jeden Trick ein, aber nicht ins Leere; Stufe 1 gar nicht', () => {
  const n = {}, zeit = {}, gut = {}, neben = {}; let s = +process.env.SAAT || 77; const alt = zufall; zufall = () => (s = s * 16807 % 2147483647) / 2147483647;
  try {
    for (let r = 0; r < 55; r++) {
      const w = new AC.World(['bounty', 'gems', 'ball', 'zone', 'showdown'][r % 5], [...Array(6)].map((_, i) => ({ name: 'B' + i, brawler: K[(r * 6 + i) % K.length], team: r % 5 === 4 ? i : i % 2, isBot: true })), { lvl: 7 });
      const wirkt = { funke: 1, nova: 1, junkie: 1, mira: 1, bumm: 1, bollwerk: 1, buddel: 1, kasimir: 1 };
      while (!w.over && w.time < 75) { w.update(DT);
        for (const e of w.events) if (e.k === 'trick') { const u = w.units.find(o => o.id === e.id), da = r => w.units.some(o => (o.alive || w.events.some(q => q.k === 'die' && q.id === o.id)) && o.team !== u.team && dist(o, u) < r + 30); n[e.t] = (n[e.t] || 0) + 1;
          const g = wirkt[e.t] ? 1 : e.t === 'volt' || e.t === 'buh' ? u.hp < u.maxHp : e.t === 'gummi' || e.t === 'kiwi' && w.events.some(q => q.k === 'spark') ? e.t === 'kiwi' || w.bullets.some(b => b.team !== u.team && dist(b, u) < 330) : e.t === 'rex' ? w.events.some(q => q.k === 'heal' && q.id === e.id && q.v >= TR.rex.heal / 2) : e.t === 'frost' || e.t === 'flora' ? w.units.some(o => o.team === u.team && o.hp < o.maxHp) : da({ brocken: 165 + TR.brocken.push, glut: 340, wirbel: 270, schatten: 200, stachel: 215, hein: 175, kiwi: 310, plopp: 205 }[e.t]); if (g) gut[e.t] = (gut[e.t] || 0) + 1; else neben[e.t] = (neben[e.t] || 0) + 1; }
        w.events.length = 0; w.tileChanges.length = 0; }
      for (const u of w.units) zeit[u.type] = (zeit[u.type] || 0) + w.time;
    }
    for (const k of K) { assert(n[k] >= 5, k + ' setzt seinen Trick kaum ein: ' + (n[k] || 0)); assert((gut[k] || 0) >= n[k] * .9, k + ' oft ins Leere: ' + neben[k] + ' von ' + n[k]); }
    const w = new AC.World('bounty', K.slice(0, 6).map((b, i) => ({ name: 'B' + i, brawler: b, team: i % 2, isBot: true })), { lvl: 1 }); while (!w.over && w.time < 60) w.update(DT); assert(w.units.every(u => !u.trN), 'Stufe 1 benutzt keine Tricks');
  } finally { zufall = alt; if (process.env.LOG) console.log(K.map(k => k + ' ' + (neben[k] || 0) + '/' + n[k]).join(', ')); }
  return 'je Minute ' + K.map(k => BR[k].name + ' ' + (n[k] / zeit[k] * 60).toFixed(1)).join(', ');
});

console.log(fail ? fail + ' Fehler' : 'Tricks ok'); process.exit(fail ? 1 : 0);
