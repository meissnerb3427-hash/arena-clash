// Headless-Test der Spiellogik: simuliert Bot-Matches in allen Modi.
// Aufruf: node tests/sim.cjs
require('../data.js'); require('../rewards.js'); require('../progress.js'); require('../world.js'); require('../boss.js'); require('../special.js'); require('../trick.js');
const AC = globalThis.AC;
let fail = 0;
for (const mode of AC.MODE_KEYS) {
  for (let run = 0; run < 3; run++) {
    const ps = [];
    const M = AC.MODES[mode]; for (let i = 0; i < (M.coop ? 3 : 6); i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[(i + run * 3 + AC.MODE_KEYS.indexOf(mode) * 6) % AC.BRAWLER_KEYS.length], team: M.coop ? 0 : M.teams ? i % 2 : i, isBot: true });
    const w = new AC.World(mode, ps, { lvl: [1, 5, 10][run] });   // Bot-Stufen 1, 5 und 10
    let steps = 0;
    try {
      while (!w.over && steps < 60 * 300) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; if (steps % 3 === 0) w.snap(); steps++; }
    } catch (e) { console.error(mode, run, 'FEHLER', e); fail++; continue; }
    if (!w.over) { console.error(mode, run, 'Match endet nicht'); fail++; }
    const r = w.result || {};
    console.log(mode.padEnd(9), 'Stufe', String(w.lvl).padStart(2), 'Zeit', w.time.toFixed(1) + 's', 'Sieger-Team', r.winTeam, 'Punkte', w.score.join(':'));
  }
}
// Bots müssen echte Spieler angreifen (auf jeder Stufe), nur unterschiedlich stark
for (const lvl of [1, 5, 10]) {
  const ps = [{ name: 'Mensch', brawler: 'funke', team: 0, isBot: false }];
  for (let i = 1; i < 6; i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[i % AC.BRAWLER_KEYS.length], team: i % 2, isBot: true });
  const w = new AC.World('bounty', ps, { lvl }), me = w.units[0];
  // Der Mensch steht still mitten auf der Karte (dort, wo gekämpft wird)
  let cx = w.MW * AC.T / 2, cy = w.MH * AC.T / 2; for (let r = 0; r < 400 && !w.freeSpot(cx, cy, 22); r += 8) cx += 8;
  let hurt = 0;
  for (let i = 0; i < 60 * 60 && !w.over; i++) { if (me.alive) { me.x = cx; me.y = cy; } w.update(1 / 60); for (const e of w.events) if (e.k === 'dmg' && e.id === me.id) hurt += e.v; w.events.length = 0; w.tileChanges.length = 0; }
  console.log('Mensch    Stufe', String(lvl).padStart(2), 'erlittener Schaden in 60 s:', hurt);
  if (hurt <= 0) { console.error('Bots greifen den Menschen nicht an (Stufe ' + lvl + ')'); fail++; }
}
// Geschoss-Tabelle für Gäste (AC.STYLE_SIM, AC.STYLE_SPEED) muss zu dem passen, was die Brawler wirklich verschießen
for (const k of AC.BRAWLER_KEYS) {
  const w = new AC.World('bounty', [{ name: 'A', brawler: k, team: 0 }, { name: 'B', brawler: 'rex', team: 1 }], { lvl: 5 }), u = w.units[0], seen = new Map();
  w.shoot = function (...a) { AC.World.prototype.shoot.apply(this, a); const b = this.bullets[this.bullets.length - 1]; seen.set(b.style, b); };
  w.fireShot(u, 0, u.x + 200, u.y); w.superShot(u, 0, u.x + 200, u.y); for (const s of w.sched.splice(0)) s.fn();
  for (const [st, b] of seen) {
    const t = Object.assign({ r: 7 }, AC.STYLE_SIM[st]), sp = AC.STYLE_SPEED[st], v = Math.hypot(b.vx, b.vy), bad = [];
    if (!sp || Math.abs(v / sp - 1) > .15) bad.push(`Tempo ${v.toFixed(0)} statt ${sp}`); if (Math.abs(t.r - b.r) > 3) bad.push(`Größe ${b.r} statt ${t.r}`);
    for (const f of ['pierce', 'wall', 'bounce', 'home']) if ((b[f] || 0) != (t[f] || 0)) bad.push(`${f} ${b[f]} statt ${t[f]}`);
    if (!AC.STYLES.includes(st)) bad.push('fehlt in AC.STYLES'); if (bad.length) { console.error('Geschoss', st, 'von', k + ':', bad.join(', '), '(data.js anpassen)'); fail++; }
  }
}
// Jeder Brawler: Angriff und Super gegen ein Ziel in der Nähe (keine Fehler, Schaden oder Wirkung)
for (const k of AC.BRAWLER_KEYS) {
  // freie Stelle (Boden, kein Busch, freie Sicht) suchen und beide dort hinstellen. Ist die Zufallskarte zu voll, kommt die nächste dran
  const D = Math.min(200, AC.BRAWLERS[k].range * .8);   // Abstand zum Ziel (Nahkämpfer näher heran)
  let spot = null, w; for (let r = 0; r < 30 && !spot; r++) {
    w = new AC.World('bounty', [{ name: 'A', brawler: k, team: 0, isBot: false }, { name: 'B', brawler: 'rex', team: 1, isBot: false }], { lvl: 5 });
    for (let ty = 5; ty < w.MH - 5 && !spot; ty++) for (let tx = 2; tx < w.MW - 6 && !spot; tx++) {
      const x = tx * AC.T + AC.T / 2, y = ty * AC.T + AC.T / 2;
      if (w.tileAt(x, y) === 0 && w.tileAt(x + D, y) === 0 && w.freeSpot(x, y, 22) && w.freeSpot(x + D, y, 22) && w.los(x, y, x + D, y)) spot = [x, y];
    }
  }
  const [px, py] = spot, [a, b] = w.units;
  a.x = px; a.y = py; b.x = px + D; b.y = py; a.shieldUntil = b.shieldUntil = 0;
  let dmg = 0, err = null;
  try {
    w.attack(a, 0, b.x, b.y);
    for (let i = 0; i < 90; i++) { w.update(1 / 60); a.x = px; a.y = py; for (const e of w.events) if (e.k === 'dmg' && e.id === b.id) dmg += e.v; w.events.length = 0; w.tileChanges.length = 0; }
    const atk = dmg; dmg = 0; a.sup = 1; b.hp = b.maxHp; a.ammo = 3;
    w.superAtk(a, 0, b.x, b.y);
    for (let i = 0; i < 60 * 4; i++) { w.update(1 / 60); if (w.over) break; for (const e of w.events) if (e.k === 'dmg' && e.id === b.id) dmg += e.v; w.events.length = 0; w.tileChanges.length = 0; w.snap(); }
    console.log('Brawler', k.padEnd(9), 'Angriff', String(atk).padStart(5), 'Super', String(dmg).padStart(5));
    if (atk <= 0) { console.error(k + ': Angriff trifft nicht'); fail++; }
  } catch (e) { err = e; console.error(k, 'FEHLER', e); fail++; }
}
// Die Schadenszahlen in den Brawler-Texten müssen zu dem passen, was wirklich passiert
for (const k of AC.BRAWLER_KEYS) for (const [f, txt] of [['fireShot', AC.BRAWLERS[k].atk], ['superShot', AC.BRAWLERS[k].sup]]) {
  const w = new AC.World('bounty', ['a', 'b', 'c'].map((n, i) => ({ name: n, brawler: i ? 'rex' : k, team: i ? 1 : 0, isBot: false })), { lvl: 5 }), [u, b, c] = w.units, seen = new Set(), add = v => seen.add(Math.round(v));
  const D = w.damage, H = w.heal; w.damage = function (o, d, ...r) { add(d); return D.call(this, o, d, ...r); }; w.heal = function (o, d, ...r) { add(d); return H.call(this, o, d, ...r); };
  for (const o of w.units) o.shieldUntil = 0; b.x = u.x + 60; c.x = u.x + 100; b.y = c.y = u.y; for (let i = 0; i < w.map.length; i++) if (!w.isBorder(i % w.MW, i / w.MW | 0)) w.map[i] = 0;
  w[f](u, 0, b.x, b.y); for (const s of w.sched.splice(0)) s.fn();
  for (const o of w.bullets) { add(o.dmg); if (o.chain) add(o.dmg * .4); if (o.swell) add(o.dmg * (1 - o.swell)); } for (const l of w.lobs) { add(l.dmg); l.t = l.dur; } w.lobs.slice().forEach(l => w.land(l)); for (const z of w.zones) add(z.dps); if (u.dash) add(u.dash.dmg);
  for (const m of txt.matchAll(/\b(\d{3,4})\b/g)) if (!seen.has(+m[1])) { console.error(`Text von ${k} nennt ${m[1]}, wirklich sind es ${[...seen].join('/')}: ${txt}`); fail++; }
}
// Emotes: Ereignis, Mindestabstand, ungültige Nummern, und „Hilfe!“ holt die Bots im eigenen Team herbei
{
  const mk = () => { const ps = [{ name: 'Mensch', brawler: 'funke', team: 0, isBot: false }];
    for (let i = 1; i < 6; i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[i], team: i < 3 ? 0 : 1, isBot: true }); return new AC.World('gems', ps, { lvl: 5 }); };
  const w = mk(), me = w.units[0], n = () => w.events.filter(e => e.k === 'emo' && e.id === me.id).length;
  const first = w.emote(me, 0), again = w.emote(me, 1), bad = w.emote(me, 99) || w.emote(me, -1);
  if (!first || again || bad || n() !== 1) { console.error('Emote: Ereignis oder Mindestabstand falsch', first, again, bad, n()); fail++; }
  const run = help => { let sum = 0; for (let r = 0; r < 8; r++) { const w = mk(), me = w.units[0];
      for (const u of w.units) if (u.team === 1) { u.alive = false; u.respawnAt = 1e9; }     // ohne Gegner, damit nur das Laufen zählt
      for (let i = 0; i < 60 * 6; i++) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; }          // erst zur Mitte laufen lassen
      if (help) w.emote(me, 7);
      for (let i = 0; i < 60 * 5; i++) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; }
      const m = w.units.filter(u => u.isBot && u.team === 0); sum += m.reduce((a, u) => a + AC.dist(u.x, u.y, me.x, me.y), 0) / m.length; } return sum / 8; };
  const far = run(false), near = run(true);
  console.log('Emote     Abstand der Mitspieler-Bots nach 5 s: ohne Ruf', Math.round(far), '· mit „Hilfe!“', Math.round(near));
  if (near > far * .6) { console.error('„Hilfe!“ holt die Bots nicht herbei'); fail++; }
}
// Zonenkampf: Karte an allen drei Stellen frei und erreichbar, Prozente steigen richtig, Zone wandert, Netz-Daten sind vollständig
{
  const T = AC.T, Z = AC.ZONE, bad = m => { console.error('Zonenkampf: ' + m); fail++; };
  const two = () => new AC.World('zone', [{ name: 'A', brawler: 'funke', team: 0, isBot: false }, { name: 'B', brawler: 'rex', team: 1, isBot: false }], { lvl: 5 });
  const put = (u, x, y) => { u.x = x; u.y = y; u.vx = u.vy = 0; };
  const run = (w, sec, pos) => { for (let i = 0; i < 60 * sec; i++) { pos(); w.update(1 / 60); w.tileChanges.length = 0; } };
  for (let r = 0; r < 60; r++) { const w = two(), hy = (w.MH - 1) / 2, d = w.flow(10, w.MH - 3);
    for (const cx of Z.spots) { if (d[hy * w.MW + cx] < 0) bad('Stelle ' + cx + ' ist nicht erreichbar');
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) { const k = w.map[(hy + dy) * w.MW + cx + dx]; if (k !== 0 && k !== 2) bad('Hindernis in der Zone (Kachel ' + k + ')'); }
      for (const h of w.healSpots || []) if (AC.dist(h.x, h.y, cx * T + T / 2, hy * T + T / 2) < Z.r) bad('Heilpilz wächst in der Zone'); } }
  const w = two(), [a, b] = w.units, h = w.hold, far = () => put(b, b.spawn.x, b.spawn.y);
  run(w, 5, () => { put(a, h.x, h.y); far(); });
  const alone = h.p[0]; if (Math.abs(alone - 5 * Z.rate) > .3 || h.p[1] !== 0 || h.own !== 0) bad('allein gehalten: ' + h.p);
  run(w, 3, () => { put(a, h.x - 40, h.y); put(b, h.x + 40, h.y); a.hp = a.maxHp; b.hp = b.maxHp; });
  if (h.p[0] !== alone || h.own !== -1 || !h.cont) bad('gleich viele: niemand darf Prozente bekommen');
  const ev = () => w.events.filter(e => e.k === 'znext' || e.k === 'zmove').map(e => e.k).join();
  w.events.length = 0; const x0 = h.x; run(w, Z.first - 8 + .5, () => { put(a, a.spawn.x, a.spawn.y); far(); });
  if (h.x === x0 || ev() !== 'znext,zmove') bad('Zone wandert nicht: ' + ev());
  const s = w.snap().hd; if (!s || s.length !== 10 || s.some(v => !Number.isFinite(v))) bad('Netz-Daten unvollständig: ' + s);
  w.hold.p[1] = 99.9; run(w, 1, () => { put(b, h.x, h.y); put(a, a.spawn.x, a.spawn.y); });
  if (!w.over || w.result.winTeam !== 1) bad('Bei 100 % muss das Team gewinnen');
  console.log('Zone      allein 5 s =', alone.toFixed(1) + ' %, umkämpft, Wechsel, Sieg bei 100 % und Netz-Daten geprüft');
}
// Super: Ein Treffer aus einem Super lädt den nächsten nur zum Teil auf, der Geschützturm gar nicht (zählt aber als Schaden)
{
  const bad = m => { console.error('Super: ' + m); fail++; }, B = AC.BRAWLERS;
  const w = new AC.World('bounty', [{ name: 'A', brawler: 'nova', team: 0, isBot: false }, { name: 'B', brawler: 'rex', team: 1, isBot: false }], { lvl: 5 }), [a, b] = w.units; b.shieldUntil = 0;
  for (const [ch, soll] of [[undefined, 1], [AC.SUPER_BACK, AC.SUPER_BACK], [0, 0]]) { a.sup = 0; b.hp = b.maxHp; const d0 = a.dmgDone; w.damage(b, 1000, a, ch); if (Math.abs(a.sup - 1000 / B.nova.superCost * soll) > 1e-6 || a.dmgDone - d0 !== 1000) bad('Ladung ' + a.sup + ' bei Anteil ' + ch); }
  for (const k of AC.BRAWLER_KEYS) { const w = new AC.World('bounty', [{ name: 'A', brawler: k, team: 0, isBot: false }, { name: 'B', brawler: 'rex', team: 1, isBot: false }], { lvl: 5 }), [u, o] = w.units; let falsch = 0; const D = w.damage;
    for (let i = 0; i < w.map.length; i++) if (!w.isBorder(i % w.MW, i / w.MW | 0)) w.map[i] = 0;
    w.damage = function (t, d, src, ch) { if (src === u && !(ch === AC.SUPER_BACK || ch === 0)) falsch++; return D.call(this, t, d, src, ch); };
    u.x = w.MW * 24; u.y = w.MH * 24; o.shieldUntil = 0; u.sup = 1; w.superAtk(u, 0, u.x + 90, u.y);
    for (let i = 0; i < 60 * 5; i++) { o.x = u.x + 80; o.y = u.y; o.hp = o.maxHp; w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; }
    if (falsch) bad(k + ': ' + falsch + ' Treffer aus dem Super laden voll auf'); }
}
// Trainingsplatz: jeder Brawler macht dort Schaden, Puppen kommen wieder, die Runde endet nie
for (const k of AC.BRAWLER_KEYS) {
  const w = new AC.World('training', [{ name: 'Ich', brawler: k, team: 0, pid: 'me' }], { lvl: 5 }), me = w.units[0], d = w.units[1]; me.x = d.x + 80; me.y = d.y + 20;
  for (let i = 0; i < 60 * 14; i++) { const a = Math.atan2(d.y - me.y, d.x - me.x); me.ang = a; if (i < 60 * 6) { if (me.ammo >= 1) w.attack(me, a, d.x, d.y); if (me.sup >= 1) w.superAtk(me, a, d.x, d.y); } else w.turrets = []; w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; }
  if (w.over || w.bestDps < 300 || !d.alive || me.deaths) { console.error('Trainingsplatz mit ' + k + ': Bestwert ' + w.bestDps + ', Puppe lebt ' + d.alive + ', Tode ' + me.deaths + ', vorbei ' + w.over); fail++; }
}
// Showdown: Bots schießen Kisten auf und sammeln Kraftwürfel (jeder Brawler, nicht nur Werfer)
{
  const auf = {}; let n = 0;
  for (let r = 0; r < 8; r++) { const w = new AC.World('showdown', AC.BRAWLER_KEYS.slice(r % 2 * 8, r % 2 * 8 + 6).map((k, i) => ({ name: 'B' + i, brawler: k, team: i, isBot: true })), { lvl: 6 }), k0 = w.boxHp.size;
    for (let i = 0; i < 60 * 40 && !w.over; i++) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; } n += k0 - w.boxHp.size; for (const u of w.units) auf[u.type] = (auf[u.type] || 0) + u.cubes; }
  console.log('Showdown  geöffnete Kisten in 40 s:', (n / 8).toFixed(1)); if (n / 8 < 5) { console.error('Bots öffnen kaum Kisten'); fail++; }
}
// Runden nur mit echten Spielern (hier durch Bots ersetzt): 1 gegen 1 und 2 gegen 1 enden in jedem Modus. Showdown mit wenigen Spielern hat eine kleinere Karte, auf der sich alle erreichen
{
  const bad = m => { console.error('Wenige Spieler: ' + m); fail++; }, T = AC.T, mk = (mode, teams) => new AC.World(mode, teams.map((team, i) => ({ name: 'B' + i, brawler: AC.BRAWLER_KEYS[(i * 5 + teams.length) % 16], team, isBot: true })), { lvl: 6 }), zeit = {};
  const play = (w, what) => { try { for (let i = 0; i < 60 * 300 && !w.over; i++) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; if (i % 30 === 0) w.snap(); } } catch (e) { bad(what + ': ' + e.stack); return; } if (!w.over) bad(what + ' endet nicht'); return w.time; };
  for (const m of AC.MODE_KEYS) if (AC.MODES[m].teams && !AC.MODES[m].coop) for (const t of [[0, 1], [0, 0, 1]]) play(mk(m, t), m + ' ' + t.join(''));
  for (let n = 2; n <= 6; n++) { let s = 0; for (let r = 0; r < 12; r++) { const w = mk('showdown', Array.from({ length: n }, (_, i) => i)); if (w.MW !== Math.min(44, 22 + n * 4) || w.boxHp.size < 8) bad(n + ' Spieler: Karte ' + w.MW + ', Kisten ' + w.boxHp.size);
      for (const u of w.units) if (!w.freeSpot(u.x, u.y, 22)) bad(n + ' Spieler: ' + u.name + ' startet in einer Wand'); if (!w.connected(w.spawns.map(p => [Math.floor(p.x / T), Math.floor(p.y / T)]))) bad(n + ' Spieler: Startplätze nicht verbunden'); s += play(w, 'Showdown zu ' + n) || 0; } zeit[n] = Math.round(s / 12); }
  // Viele Karten nur bauen: Niemand startet in einer Wand, und es fehlt nie eine Kiste (beides kam früher auf jeder 150. bis 700. Karte vor)
  for (let n = 2; n <= 6; n++) for (let r = 0; r < 400; r++) { const w = new AC.World('showdown', Array.from({ length: n }, (_, i) => ({ name: 'B' + i, brawler: 'nova', team: i })), { lvl: 5 }), k = [0, 0, 10, 10, 14, 18, 18][n]; if (w.units.some(u => !w.freeSpot(u.x, u.y, 22))) { bad(n + ' Spieler: Start in einer Wand'); break; } if (w.boxHp.size !== k) { bad(n + ' Spieler: ' + w.boxHp.size + ' statt ' + k + ' Kisten'); break; } }
  // Showdown endet auch, wenn sich die Letzten nur verstecken: Das Gas schließt sich ganz. Genau einer gewinnt
  { const w = new AC.World('showdown', [0, 1].map(i => ({ name: 'M' + i, brawler: ['rex', 'flora'][i], team: i, pid: 'p' + i })), {}), c = w.MW * T / 2, ende = w.gasStart + w.gasDur + AC.GAS.wait + AC.GAS.close; w.map.fill(0, w.MW + 1, w.map.length - w.MW - 1); w.mapVer++; const h0 = w.safeHalf();
    for (let i = 0; i < 60 * 200 && !w.over; i++) { w.units.forEach((u, i) => { if (u.alive) { u.x = c - 20 + i * 40; u.y = c; } }); w.update(1 / 60); w.events.length = 0; } const r = w.units.map(u => u.rank || 1).sort().join('');
    if (!w.over || w.time > ende + 20 || w.time < ende - AC.GAS.close || r !== '12' || h0 !== c) bad('zwei, die sich verstecken: vorbei ' + w.over + ' nach ' + w.time.toFixed(0) + ' s (Gas zu nach ' + ende + ' s), Plätze ' + r); }
  // Eine Kiste zwischen zwei Bots (enger Gang, kein Weg herum): Sie schießen sie auf, statt ewig davor zu warten
  for (const pair of [['funke', 'nova'], ['flora', 'bollwerk'], ['rex', 'mira']]) { const w = mk('showdown', [0, 1]), c = w.MW / 2, [u, v] = w.units; w.map.fill(1); for (let x = c - 5; x <= c + 5; x++) w.map[c * w.MW + x] = 0; w.boxHp.clear(); w.map[c * w.MW + c] = 4; w.boxHp.set(c * w.MW + c, 3200); w.mapVer++; w.flowCache.clear(); w.healSpots = []; w.time = w.gasStart + 10;
    w.units.forEach((q, i) => { q.type = pair[i]; q.hp = q.maxHp = AC.BRAWLERS[q.type].hp; q.shieldUntil = 0; q.x = (c + .5 + (i ? 1.8 : -1.8)) * T; q.y = (c + .5) * T; }); const k = w.boxBetween(u.x, u.y, v.x, v.y); if (!k || w.tileAt(k.x, k.y) !== 4 || w.boxBetween(u.x, u.y, u.x, u.y + 200)) bad('Kiste in der Schusslinie nicht erkannt');
    for (let i = 0; i < 60 * 20 && w.boxHp.size; i++) { w.update(1 / 60); w.events.length = 0; } if (w.boxHp.size) bad(pair.join(' und ') + ' warten nur vor der Kiste'); }
  if (zeit[2] > 75) bad('ein Duell dauert zu lange'); console.log('Showdown  mittlere Dauer mit 2, 3, 4, 5, 6 Spielern:', Object.values(zeit).join(', ') + ' s · 1 gegen 1 und 2 gegen 1 in allen Team-Modi geprüft');
}
// Torjagd: Torwart steht vor dem Tor und hält Schüsse, bei Gleichstand gibt es eine Verlängerung, in der das nächste Tor zählt
{
  const bad = m => { console.error('Torjagd: ' + m); fail++; }, T = AC.T, mk = lvl => new AC.World('ball', AC.BRAWLER_KEYS.slice(0, 6).map((k, i) => ({ name: 'B' + i, brawler: k, team: i % 2, isBot: true })), { lvl });
  // Ein Mensch schießt aus 330 Punkten Entfernung, mal in die Mitte, mal in die Ecken. 160 Schüsse je Stufe: Wirklich hält er 75 % (Stufe 1) und 89 % (Stufe 10), mit 40 Schüssen lag der Test jedes zwanzigste Mal daneben
  const gehalten = lvl => { let n = 0; for (let r = 0; r < 160; r++) { const w = mk(lvl), k = w.keeperOf(0), s = w.units[1], B = w.ball, g = w.ownGoal(0); s.isBot = false; k.type = 'funke';
      for (const u of w.units) if (u !== k && u !== s) { u.alive = false; u.respawnAt = 1e9; } for (let i = 0; i < w.map.length; i++) if (!w.isBorder(i % w.MW, i / w.MW | 0)) w.map[i] = 0; w.mapVer++; w.flowCache.clear();
      for (let i = 0; i < 90; i++) { s.x = g.x + (r % 3 - 1) * 90; s.y = g.y - 330; s.hp = s.maxHp; B.carrier = s; w.update(1 / 60); }
      w.kick(s, Math.atan2(w.MH * T - s.y, g.x + (r % 5 - 2) * 45 - s.x), false); for (let i = 0; i < 90 && !w.score[1] && B.carrier !== k; i++) w.update(1 / 60); if (!w.score[1]) n++; } return n / 160; };
  const lo = gehalten(1), hi = gehalten(10); console.log('Torwart   hält auf Stufe 1', Math.round(lo * 100) + ' %, auf Stufe 10', Math.round(hi * 100) + ' % der Schüsse'); if (hi < .5 || hi <= lo) bad('Torwart hält zu wenig');
  const w = mk(5); w.score = [1, 1]; w.timeLeft = .01; w.update(1 / 60); if (w.over || !w.extra || w.keeperOf(0) || !w.events.some(e => e.k === 'extra')) bad('keine Verlängerung bei Gleichstand'); w.goal(1); if (!w.over || w.result.winTeam !== 1) bad('Tor in der Verlängerung beendet die Runde nicht');
  const v = mk(5); v.score = [1, 0]; v.timeLeft = .01; v.update(1 / 60); if (!v.over || v.result.winTeam !== 0) bad('Führung nach Ablauf muss gewinnen');
}
// Bosskampf: Karten passen, Angriffe sind lange genug angekündigt, der Boss bleibt nicht hängen und wechselt nicht hektisch, Retten, Sieg, Niederlage, Netz-Daten
{
  const T = AC.T, C = AC.BOSS, bad = m => { console.error('Bosskampf: ' + m); fail++; }, team = (n, k = 0, bot = true) => Array.from({ length: n }, (_, i) => ({ name: 'B' + i, brawler: AC.BRAWLER_KEYS[(k + i * 5) % 16], team: 0, isBot: bot }));
  const mk = (n = 3, lvl = 5, k = 0, bot = true) => new AC.World('boss', team(n, k, bot), { lvl }), tick = (w, s, f) => { for (let i = 0; i < 60 * s && !w.over; i++) { f && f(i); w.update(1 / 60); w.tileChanges.length = 0; } };
  // Karten: Startplätze frei, Boss passt überall durch, wo man selbst hinkommt, Heilpilze erreichbar
  const alt = C.maps; for (const [i, m] of alt.entries()) { C.maps = [m]; const w = mk(6), u = w.boss.u, d = w.flow(12, 5), b = w.bigFlow ? w.bigFlow(12, 16) : null;
    if (m.some((r, y) => r.length !== m[0].length || r !== [...r].reverse().join(''))) bad('Karte ' + i + ' ist nicht spiegelgleich');
    if (!w.freeSpot(u.x, u.y, u.r)) bad('Karte ' + i + ': Boss steht in einer Mauer'); for (const p of w.spawns[0]) if (!w.freeSpot(p.x, p.y, 20)) bad('Karte ' + i + ': Startplatz belegt');
    for (const [x, y] of [...C.heal, ...C.spawns]) if (d[y * w.MW + x] < 0) bad('Karte ' + i + ': Stelle ' + x + ',' + y + ' nicht erreichbar'); if (b && b[5 * w.MW + 12] < 0) bad('Karte ' + i + ': Boss kommt nicht zu den Spielern'); } C.maps = alt;
  // Vorwarnung: Auch der langsamste Brawler kommt auf Stufe 10 in der letzten Phase mit 0,18 s Reaktion noch heraus (aus Nahkampf-Abstand)
  const slow = Math.min(...AC.BRAWLER_KEYS.map(k => AC.BRAWLERS[k].speed)), W10 = AC.bossSkill(10).wind * (1 - .08 * 2);
  for (const [n, weg, zeit] of [['Stampfer', C.stomp.r + 20 - 100, C.stomp.wind], ['Ansturm', C.charge.w / 2 + 20, Math.max(C.charge.wind, C.charge.min / W10)], ['Steinhagel', C.rain.rad + 20, C.rain.fall * 1]]) if (weg / slow + .18 > zeit * (n === 'Steinhagel' ? .6 + .4 * W10 : W10)) bad(n + ' lässt keine Zeit zum Ausweichen: ' + (weg / slow + .18).toFixed(2) + ' s nötig');
  // Ganze Kämpfe: Zustände, Hängenbleiben, Kiesel, Ergebnis
  const siege = {}; for (const lvl of [1, 5, 10]) { siege[lvl] = 0; for (let r = 0; r < 6; r++) { const w = mk(3, lvl, r * 2), B = w.boss, log = B.log = []; let px = B.u.x, py = B.u.y, still = 0, max = 0, kids = 0, out = 0;
      tick(w, 200, i => { const d = AC.dist(px, py, B.u.x, B.u.y); if (d > 12 || B.st !== 'walk') { px = B.u.x; py = B.u.y; still = 0; } else if (AC.dist(B.u.x, B.u.y, B.lx, B.ly) > C.keep + 60) still += 1 / 60; max = Math.max(max, still); kids = Math.max(kids, w.kidsAlive()); if (!w.freeSpot(B.u.x, B.u.y, 40)) out++; w.events.length = 0; if (i % 20 === 0) { const s = w.snap(); if (!s.bo || s.bo.length !== 9 || s.bo.slice(0, 8).some(v => !Number.isFinite(v))) bad('Netz-Daten: ' + JSON.stringify(s.bo)); } });
      if (!w.over) bad('Kampf endet nicht'); if (max > 3) bad('Boss hängt ' + max.toFixed(1) + ' s fest (Stufe ' + lvl + ')'); if (kids > C.kids) bad('zu viele Kiesel: ' + kids); if (out > 10) bad('Boss steckt in einer Mauer');
      if (log.length / w.time > 1.6) bad('Boss wechselt zu hektisch: ' + (log.length / w.time).toFixed(1) + ' Zustände je Sekunde');
      const R = w.result; if (R.units.length !== 3 || R.units.some(u => !AC.BRAWLER_KEYS.includes(u.type)) || !R.boss || R.boss.lvl !== lvl || (R.winTeam === 0) !== (R.boss.hp === 0)) bad('Ergebnis: ' + JSON.stringify(R.boss)); siege[lvl] += R.winTeam === 0; } }
  if (siege[1] < 5) bad('auf Stufe 1 zu schwer: ' + siege[1] + ' von 6 Siegen');
  // Retten: zwei Sekunden im Kreis, halbes Leben; allein kommt man nach Ablauf der Zeit am Start zurück. Schubsen und Betäuben wirken nicht auf den Boss
  { const w = mk(3, 5, 0, false), [a, b, c] = w.units, u = w.boss.u, K = w.bk; w.bossBot = () => {}; tick(w, .1); const pin = () => { a.x = 200; a.y = 700; b.x = 230; b.y = 700; c.x = 1000; c.y = 700; };
    pin(); a.shieldUntil = 0; w.damage(a, 1e6, u); const t0 = w.time; if (a.alive) bad('Schaden wirkt nicht'); tick(w, 2.2, pin); if (!a.alive || Math.abs(a.hp / a.maxHp - C.revHp) > .05 || b.revN !== 1 || a.x > 260) bad('Retten klappt nicht: lebt ' + a.alive + ', Leben ' + a.hp);
    c.shieldUntil = 0; w.damage(c, 1e6, u); const t1 = w.time; for (let i = 0; i < 60 * 30 && !c.alive; i++) w.update(1 / 60); if (Math.abs(w.time - t1 - K.down) > .1) bad('allein zurück nach ' + (w.time - t1).toFixed(1) + ' s statt ' + K.down);
    const x = u.x, y = u.y; w.knock(u, 1, 0, 90); u.stunUntil = w.time + 2; w.update(1 / 60); if (AC.dist(x, y, u.x, u.y) > 1 || u.stunUntil > w.time) bad('Boss lässt sich schubsen oder betäuben'); }
  // Sieg, Niederlage und Zeit abgelaufen; ein größeres Team bekommt einen stärkeren Boss
  { const w = mk(); w.boss.u.shieldUntil = 0; tick(w, .1); w.boss.u.shieldUntil = 0; w.boss.u.hp = 1; w.damage(w.boss.u, 50, w.units[0]); tick(w, .1); if (!w.over || w.result.winTeam !== 0) bad('besiegter Boss beendet den Kampf nicht');
    const v = mk(); for (const o of v.units) if (o.team === 0) { o.shieldUntil = 0; v.damage(o, 1e6, v.boss.u); } tick(v, .1); if (!v.over || v.result.winTeam !== 1) bad('alle besiegt muss eine Niederlage sein'); const z = mk(); z.timeLeft = .01; tick(z, .2); if (!z.over || z.result.winTeam !== 1) bad('nach Ablauf der Zeit muss der Boss gewinnen');
    const hp = [1, 2, 3, 6].map(n => { const w = new AC.World('boss', team(Math.max(3, n)).map((p, i) => ({ ...p, isBot: i >= n })), { lvl: 5 }); return w.boss.u.maxHp; }); if (hp.some((h, i) => i && h <= hp[i - 1])) bad('Leben je Teamgröße: ' + hp); }
  console.log('Bosskampf Bots gewinnen auf Stufe 1, 5, 10:', Object.values(siege).map(n => n + '/6').join(', '), '· Karten, Vorwarnung, Retten, Sieg, Niederlage und Netz-Daten geprüft');
}
if (fail) { console.error(fail + ' Fehler'); process.exit(1); } else console.log('Alle Simulationen ok');
