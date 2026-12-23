// Balance messen: viele Bot-Runden auf allen Kernen, dann Siegquote, Schaden, Abschüsse und Supers je Brawler.
// Aufruf: node tools/balance.cjs [Runden=800] [Bot-Stufe=7] [Modi=bounty,gems,ball,zone]   (showdown: Platz statt Siegquote)
// Werte ausprobieren, ohne data.js zu ändern: SET="AC.BRAWLERS.volt.hp=3000" node tools/balance.cjs
// Nur bestimmte Brawler messen, dafür mit einem Viertel der Runden genauso genau (in jeder Runde spielt einer davon mit): WER=volt,rex node tools/balance.cjs 400
// "Kette" = Anteil der Supers, die weniger als 3 s nach dem vorigen kamen (hoch = der Super lädt sich selbst auf)
const { fork } = require('child_process'), os = require('os'), root = __dirname + '/../';
if (process.argv[2] === 'kind') {
  const [, , , n, lvl, modes, seed] = process.argv, W = (process.env.WER || '').split(','); let s = +seed; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
  require(root + 'data.js'); require(root + 'rewards.js'); require(root + 'progress.js'); require(root + 'world.js'); require(root + 'boss.js'); require(root + 'special.js'); require(root + 'trick.js'); const AC = globalThis.AC; if (process.env.SET) eval(process.env.SET); const K = AC.BRAWLER_KEYS, M = modes.split(','), out = {};
  for (let m = 0; m < +n; m++) {
    const mode = M[m % M.length], sd = mode === 'showdown', pick = [...K]; for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[pick[i], pick[j]] = [pick[j], pick[i]]; }
    if (W[0]) { const k = pick.indexOf(W[Math.floor(m / M.length) % W.length]), j = Math.floor(Math.random() * 6); if (k > 5)[pick[k], pick[j]] = [pick[j], pick[k]]; }
    const w = new AC.World(mode, pick.slice(0, 6).map((k, i) => ({ name: 'B' + i, brawler: k, team: sd ? i : i % 2, isBot: true })), { lvl: +lvl }), last = {}, sup = {}, ch = {};
    for (let i = 0; !w.over && i < 60 * 300; i++) { w.update(1 / 60); for (const e of w.events) if (e.k === 'super') { sup[e.id] = (sup[e.id] || 0) + 1; if (w.time - (last[e.id] ?? -99) < 3) ch[e.id] = (ch[e.id] || 0) + 1; last[e.id] = w.time; } w.events.length = 0; w.tileChanges.length = 0; }
    const win = w.result ? w.result.winTeam : -1;
    for (const u of w.units) { const o = ((out[mode] ??= {})[u.type] ??= { n: 0, w: 0, d: 0, k: 0, t: 0, s: 0, c: 0, m: 0 }); o.n++; o.w += sd ? 7 - (u.rank || 1) : win === -1 ? .5 : +(win === u.team); o.d += u.dmgDone; o.k += u.kills; o.t += u.deaths; o.s += sup[u.id] || 0; o.c += ch[u.id] || 0; o.m += w.time / 60; }
  }
  process.send(out); process.exit(0);
}
const N = +(process.argv[2] || 800), lvl = process.argv[3] || 7, modes = process.argv[4] || 'bounty,gems,ball,zone', C = Math.max(1, os.cpus().length), all = {}; let left = C;
for (let i = 0; i < C; i++) fork(__filename, ['kind', Math.ceil(N / C), lvl, modes, 1000 + i * 7919]).on('message', o => { for (const m in o) for (const k in o[m]) { const a = ((all[m] ??= {})[k] ??= {}); for (const q in o[m][k]) a[q] = (a[q] || 0) + o[m][k][q]; } }).on('exit', () => { if (!--left) zeigen(); });
function zeigen() {
  const M = Object.keys(all), sum = {}; for (const m of M) for (const k in all[m]) { const a = (sum[k] ??= {}); for (const q in all[m][k]) a[q] = (a[q] || 0) + all[m][k][q]; }
  const sd = modes === 'showdown', q = o => o ? sd ? (7 - o.w / o.n).toFixed(2) : Math.round(o.w / o.n * 100) + '%' : '-', r = (o, x) => (o[x] / o.m);
  console.log('Stufe ' + lvl + ', ' + N + ' Runden, Messfehler etwa ±' + ((sd ? 1.7 : 50) / Math.sqrt(process.env.WER ? N / process.env.WER.split(',').length : N * 6 / 22)).toFixed(1) + (sd ? ' Plätze' : ' %'));
  console.log('Brawler    ' + (sd ? 'Platz' : 'Sieg ') + M.map(m => m.padStart(9)).join('') + '  Schaden/min  Besiegt/min  Tode/min  Super/min  Kette');
  for (const k of Object.keys(sum).filter(k => !process.env.WER || process.env.WER.split(',').includes(k)).sort((a, b) => sum[b].w / sum[b].n - sum[a].w / sum[a].n)) { const o = sum[k]; console.log(k.padEnd(10), q(o).padStart(5), M.map(m => q(all[m][k]).padStart(8)).join(' '), String(Math.round(r(o, 'd'))).padStart(11), r(o, 'k').toFixed(1).padStart(11), r(o, 't').toFixed(1).padStart(10), r(o, 's').toFixed(1).padStart(10), (Math.round(o.c / (o.s || 1) * 100) + '%').padStart(7)); }
}
