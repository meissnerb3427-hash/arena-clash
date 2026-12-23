// Wie oft gewinnt ein durchschnittlicher Mensch gegen Bots? Danach richtet sich, wie stark die Bots je nach Trophäen werden (AC.autoLevel in progress.js).
// Aufruf: node tools/mensch.cjs [Runden je Stufe=120] [Bot-Stufen=1,3,5,7,8,10] [Modi=gems,bounty,ball,zone,showdown]
//   SK=8        geübter Mensch (Bot-Gehirn dieser Stufe, aber volle Werte; Standard 5, 3 = Anfänger)
//   ICH=6 BOT=4 Level der eigenen Figur und der Bots (Standard beide 1)
//   SET="AC.BOT_ANCHORS.dmg=[.2,.3,.5,.7,.9]"  Werte ausprobieren, ohne data.js zu ändern
// Im Showdown zählt nur Platz 1 als Sieg (Zufall wären 17 %), dahinter steht der mittlere Platz.
const { fork } = require('child_process'), os = require('os'), root = __dirname + '/../', E = process.env;
if (process.argv[2] === 'kind') {
  const [, , , lvl, n, modes, seed] = process.argv; let s = +seed; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick']) require(root + f + '.js'); const AC = globalThis.AC; if (E.SET) eval(E.SET);
  const K = AC.BRAWLER_KEYS, M = modes.split(','), out = {}, mensch = AC.botSkill(+(E.SK || 5));
  for (let m = 0; m < +n; m++) {
    const mode = M[m % M.length], sd = mode === 'showdown', pick = [...K]; for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[pick[i], pick[j]] = [pick[j], pick[i]]; }
    const w = new AC.World(mode, pick.slice(0, 6).map((k, i) => ({ name: 'B' + i, brawler: k, team: sd ? i : i % 2, isBot: i > 0, lv: i ? +(E.BOT || 1) : +(E.ICH || 1) })), { lvl: +lvl }), bot = w.bot, me = w.units[0];
    me.away = true;   // „weg“ heißt: Das Bot-Gehirn spielt die Figur, sie behält aber die vollen Werte eines Menschen
    w.bot = function (u, dt) { if (u.isBot) return bot.call(this, u, dt); const o = this.bs; this.bs = mensch; try { bot.call(this, u, dt); } finally { this.bs = o; } };
    for (let i = 0; !w.over && i < 60 * 300; i++) { w.update(1 / 60); w.events.length = 0; w.tileChanges.length = 0; }
    const r = w.result, o = out[mode] ??= { n: 0, w: 0, p: 0, d: 0, k: 0 }; o.n++; o.w += sd ? (me.rank || 1) === 1 : r ? r.winTeam === 0 ? 1 : r.winTeam === -1 ? .5 : 0 : .5; o.p += me.rank || 1; o.d += me.deaths; o.k += me.kills;
  }
  process.send(out); process.exit(0);
}
const N = +(process.argv[2] || 120), L = (process.argv[3] || '1,3,5,7,8,10').split(',').map(Number), modes = process.argv[4] || 'gems,bounty,ball,zone,showdown', C = Math.max(1, os.cpus().length), jobs = [], res = {};
for (const l of L) for (let c = 0; c < C; c++) jobs.push([l, Math.ceil(N / C), modes, 1000 + l * 101 + c * 7919]);
let offen = jobs.length; const next = () => { const j = jobs.shift(); if (!j) return; fork(__filename, ['kind', ...j]).on('message', o => { for (const m in o) { const a = (res[j[0]] ??= {})[m] ??= {}; for (const q in o[m]) a[q] = (a[q] || 0) + o[m][q]; } }).on('exit', c => { if (c) { console.error('Fehler in der Simulation'); process.exit(1); } if (!--offen) zeigen(); else next(); }); };
function zeigen() {
  const M = modes.split(','), z = (t, n) => String(t).padStart(n); console.log(`Mensch mit Können ${E.SK || 5}${E.ICH || E.BOT ? `, Level ${E.ICH || 1} gegen Bots mit Level ${E.BOT || 1}` : ''}, ${N} Runden je Stufe, Messfehler etwa ±${Math.round(50 / Math.sqrt(N))} %`);
  console.log('Stufe  Teams' + M.map(m => z(m, 10)).join('') + '   Platz  Besiegt  Tode');
  for (const l of L) { const t = M.filter(m => m !== 'showdown'), a = { n: 0, w: 0, d: 0, k: 0 }; for (const m of M) for (const q in a) if (m !== 'showdown' || q === 'd' || q === 'k') a[q] += res[l][m][q]; const s = res[l].showdown, all = M.reduce((x, m) => x + res[l][m].n, 0);
    console.log(z(l, 5) + z(t.length ? Math.round(a.w / a.n * 100) + ' %' : '-', 7) + M.map(m => z(Math.round(res[l][m].w / res[l][m].n * 100) + ' %', 10)).join('') + z(s ? (s.p / s.n).toFixed(1) : '-', 8) + z((a.k / all).toFixed(1), 9) + z((a.d / all).toFixed(1), 6)); }
}
for (let i = 0; i < C; i++) next();
