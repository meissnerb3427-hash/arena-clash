// Bosskampf messen: Wie oft gewinnt ein durchschnittlicher Mensch mit zwei Bots, und wie lange dauert es?
// Aufruf: node tools/boss.cjs [Runden je Stufe=40] [Stufen=1,3,4,5,7,10]
//   HUM=3   drei Menschen statt einem (bis 6)        SK=8   geübter Mensch (Bot-Gehirn dieser Stufe, aber voller Schaden; Standard 5)
//   B=nova  dieser Brawler für den ersten Menschen   WER=1  zusätzlich Siege je Brawler zeigen
//   LV=6    Level aller Figuren im Team (Standard 1)
//   SET="AC.BOSS_ANCHORS.hp=[60e3,80e3,140e3,200e3,240e3]"  Werte ausprobieren, ohne data.js zu ändern
const { fork } = require('child_process'), os = require('os'), root = __dirname + '/../', E = process.env;
if (process.argv[2] === 'kind') {
  const lvl = +process.argv[3], N = +process.argv[4], HUM = +(E.HUM || 1), ALL = Math.max(3, HUM);
  require(root + 'data.js'); require(root + 'rewards.js'); require(root + 'progress.js'); require(root + 'world.js'); require(root + 'boss.js'); require(root + 'special.js'); require(root + 'trick.js'); const AC = globalThis.AC, K = AC.BRAWLER_KEYS; if (E.SET) eval(E.SET);
  let s = lvl * 991 + 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
  const by = {}, dauer = []; let rest = 0, tode = 0, rev = 0;
  for (let m = 0; m < N; m++) {
    const pick = [...K]; for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[pick[i], pick[j]] = [pick[j], pick[i]]; } if (E.B) pick[0] = E.B;
    const w = new AC.World('boss', pick.slice(0, ALL).map((k, i) => ({ name: 'B' + i, brawler: k, team: 0, isBot: i >= HUM, lv: +(E.LV || 1) })), { lvl }), mensch = AC.botSkill(+(E.SK || 5)), bot = w.bot;
    for (let i = 0; i < HUM; i++) w.units[i].away = true;   // „weg“ heißt: Das Bot-Gehirn spielt die Figur, sie behält aber die vollen Werte eines Menschen
    w.bot = function (u, dt) { if (u.isBot) return bot.call(this, u, dt); const o = this.bs; this.bs = mensch; try { bot.call(this, u, dt); } finally { this.bs = o; } };
    for (let i = 0; !w.over && i < 60 * 240; i++) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; }
    const ok = w.result.winTeam === 0, o = by[pick[0]] ??= [0, 0]; o[0] += ok; o[1]++; if (ok) dauer.push(w.time); else rest += w.result.boss.hp;
    tode += w.units[0].deaths; rev += w.units.reduce((a, u) => a + u.revN, 0);
  }
  dauer.sort((a, b) => a - b); const n = dauer.length;
  process.send([lvl, `Stufe ${String(lvl).padStart(2)}  Siege ${String(Math.round(n / N * 100)).padStart(3)} %` + (n ? `  nach ${Math.round(dauer.reduce((a, b) => a + b, 0) / n)} s (${Math.round(dauer[0])} bis ${Math.round(dauer[n - 1])})` : '') + (n < N ? `  bei Niederlage hat er noch ${Math.round(rest / (N - n))} %` : '')
    + `  Tode ${(tode / N).toFixed(1)}  Rettungen ${(rev / N).toFixed(1)}` + (E.WER ? '\n    ' + Object.entries(by).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, v]) => k + ' ' + v[0] + '/' + v[1]).join(', ') : '')]); process.exit(0);
}
const N = +(process.argv[2] || 40), L = (process.argv[3] || '1,3,4,5,7,10').split(',').map(Number), q = [...L], out = [];
const next = () => { if (!q.length) return; fork(__filename, ['kind', q.shift(), N]).on('message', m => out.push(m)).on('exit', c => { if (c) { console.error('Fehler in der Simulation'); process.exit(1); } if (out.length === L.length) { console.log(`${E.HUM || 1} Mensch(en) mit Können ${E.SK || 5}, ${N} Runden je Stufe, Messfehler bis ±${Math.round(50 / Math.sqrt(N))} %`); out.sort((a, b) => a[0] - b[0]).forEach(o => console.log(o[1])); } else next(); }); };
for (let i = 0; i < Math.min(os.cpus().length, L.length); i++) next();
