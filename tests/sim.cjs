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
if (fail) { console.error(fail + ' Fehler'); process.exit(1); } else console.log('Alle Simulationen ok');
