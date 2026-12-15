// Headless-Test der Spiellogik: simuliert Bot-Matches in allen Modi.
// Aufruf: node tests/sim.cjs
require('../data.js'); require('../world.js');
const AC = globalThis.AC;
let fail = 0;
for (const mode of AC.MODE_KEYS) {
  for (let run = 0; run < 3; run++) {
    const ps = [];
    for (let i = 0; i < 6; i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[(i + run * 3 + AC.MODE_KEYS.indexOf(mode) * 6) % AC.BRAWLER_KEYS.length], team: AC.MODES[mode].teams ? i % 2 : i, isBot: true });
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
// Jeder Brawler: Angriff und Super gegen ein Ziel in der Nähe (keine Fehler, Schaden oder Wirkung)
for (const k of AC.BRAWLER_KEYS) {
  const w = new AC.World('bounty', [{ name: 'A', brawler: k, team: 0, isBot: false }, { name: 'B', brawler: 'rex', team: 1, isBot: false }], { lvl: 5 });
  const [a, b] = w.units;
  // freie Stelle (Boden, kein Busch, freie Sicht) suchen und beide dort hinstellen
  const D = Math.min(200, AC.BRAWLERS[k].range * .8);   // Abstand zum Ziel (Nahkämpfer näher heran)
  let spot = null;
  for (let ty = 5; ty < w.MH - 5 && !spot; ty++) for (let tx = 2; tx < w.MW - 6 && !spot; tx++) {
    const x = tx * AC.T + AC.T / 2, y = ty * AC.T + AC.T / 2;
    if (w.tileAt(x, y) === 0 && w.tileAt(x + D, y) === 0 && w.freeSpot(x, y, 22) && w.freeSpot(x + D, y, 22) && w.los(x, y, x + D, y)) spot = [x, y];
  }
  const [px, py] = spot;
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
if (fail) { console.error(fail + ' Fehler'); process.exit(1); } else console.log('Alle Simulationen ok');
