// Headless-Test der Spiellogik: simuliert Bot-Matches in allen Modi.
// Aufruf: node tests/sim.cjs
require('../data.js'); require('../world.js');
const AC = globalThis.AC;
let fail = 0;
for (const mode of AC.MODE_KEYS) {
  for (let run = 0; run < 3; run++) {
    const ps = [];
    for (let i = 0; i < 6; i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[(i + run * 3) % 8], team: AC.MODES[mode].teams ? i % 2 : i, isBot: true });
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
if (fail) { console.error(fail + ' Fehler'); process.exit(1); } else console.log('Alle Simulationen ok');
