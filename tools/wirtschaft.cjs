// Rechnet nach, wie schnell man vorankommt: Truhen, Münzen, Energie, Level und neue Brawler für einen durchschnittlichen Spieler.
// Aufruf: node tools/wirtschaft.cjs [Spieler=200]   Optionen: TAG=10 (Runden am Tag), FAV=.6 (Anteil der Runden mit dem Lieblings-Brawler), SK=0 (besser + oder schlechter -, in Bot-Stufen), EVENT=.7 (an so vielen Tagen spielt er das Event des Tages, höchstens zwei Versuche), SET="AC.LEVEL.up=.06"
const root = __dirname + '/../'; for (const f of ['data', 'rewards', 'progress']) require(root + f + '.js');
const AC = globalThis.AC; if (process.env.SET) eval(process.env.SET);
const N = +process.argv[2] || 200, TAG = +process.env.TAG || 10, FAV = +(process.env.FAV || .6), SK = +(process.env.SK || 0), EVENT = +(process.env.EVENT ?? .7), AT = [5, 10, 25, 50, 100, 200, 400, 800], K = AC.BRAWLER_KEYS, R = Math.random;
// Siegquote eines durchschnittlichen Menschen je Bot-Stufe (tools/mensch.cjs), je Level Vorsprung ein paar Prozent mehr
const WIN = [0, .98, .95, .9, .83, .75, .65, .55, .43, .36, .3], siegt = (l, dl) => { const x = Math.min(10, Math.max(1, l - SK)), i = Math.floor(x), p = WIN[i] + ((WIN[i + 1] ?? WIN[i]) - WIN[i]) * (x - i); return R() < Math.min(.97, Math.max(.05, p + .035 * dl)); };
const sum = AT.map(() => ({ tro: 0, bot: 0, n: 0, fav: 0, all: 0, coins: 0, box: 0, neu: {} }));
for (let s = 0; s < N; s++) {
  const P = { trophies: 0, games: 0, wins: 0, coins: AC.COINS.start, sel: 'funke', bt: {}, skins: {}, settings: {} }; AC.statsOf(P); AC.moveProfile(P);
  const auf = () => { while (P.chests.length) AC.openChest(P, 0); AC.claimBrawlers(P); for (let i = 0; i < 40; i++) { const k = [P.sel, ...AC.owned(P).sort((a, b) => AC.levelOf(P, a) - AC.levelOf(P, b))].find(k => AC.levelInfo(P, k).can); if (!k) break; AC.levelUp(P, k); } };
  AC.addChest(P, 'silber');   // für die Einführung
  let lust = false;
  for (let r = 1; r <= AT[AT.length - 1]; r++) {
    const day = 20900 + Math.floor(r / TAG), e = AC.eventOf(day), nr = r % TAG; if (nr === 0 || r === 1) lust = R() < EVENT; const imEv = lust && nr < 2 && !AC.eventDone(P, day), own = AC.owned(P), type = R() < FAV ? P.sel : own[Math.floor(R() * own.length)], mode = imEv ? e.mode : AC.MODE_KEYS[Math.floor(R() * 6)], lvl = mode === 'boss' ? Math.min(10, AC.bossTop(P) + 1) : AC.autoLevel(P, type), lv = AC.levelOf(P, type), win = siegt(lvl, lv - AC.botLevel(lvl, lv));
    const me = { type, team: 0, kills: Math.round(R() * 7), deaths: 2, dmg: 15000 + R() * 12000, sup: 5, trk: 5, heal: 1, gem: 10, goals: win ? 1 : 0, hold: 16, rank: win ? 1 : 2 + Math.floor(R() * 4) }, res = { mode, rule: imEv ? e.rule : '', winTeam: mode === 'showdown' ? -1 : win ? 0 : 1, sec: 110, boss: mode === 'boss' ? { lvl, hp: win ? 0 : 40, sec: 100 } : undefined, units: [me, {}, {}, {}, {}, {}] };
    const d = mode === 'showdown' ? AC.SD_TROPHIES[me.rank - 1] : mode === 'boss' ? AC.bossTrophies(win, lvl) : win ? 8 : -4; P.games++; if (win) P.wins++; P.trophies = Math.max(0, P.trophies + d); P.bt[type] = Math.max(0, (P.bt[type] || 0) + d);
    P.coins += AC.coinsFor(res, me, lvl); const best = R() < .3, q = AC.playedRound(P, { res, me, win, best, keys: AC.keysFor(res, me) }, day); P.coins += q.coins; const rank = AC.recordRound(P, { res, me, win, best, lvl }), boss = res.boss && win ? AC.bossWin(P, res.boss) : null;
    AC.roundGifts(P, { res, me, all: q.all, rank, boss, ev: AC.eventWin(P, res, me, day) });
    auf(); const i = AT.indexOf(r); if (i < 0) continue; const o = sum[i], l = K.filter(k => AC.owns(P, k)); o.tro += P.trophies; o.bot += AC.autoLevel(P); o.n += l.length; o.fav += AC.levelOf(P, P.sel); o.all += l.reduce((a, k) => a + AC.levelOf(P, k), 0) / l.length; o.coins += P.coins; o.box += P.box; for (const k of l) o.neu[k] = (o.neu[k] || 0) + 1;
  }
}
console.log('Runden  Trophäen  Bots  Brawler  Liebling  Schnitt  Münzen übrig  Truhen'); AT.forEach((r, i) => { const o = sum[i], f = (v, n = 0, w = 6) => (v / N).toFixed(n).padStart(w); console.log(String(r).padStart(6), f(o.tro, 0, 8), f(o.bot, 1), f(o.n, 1, 8), f(o.fav, 1, 9), f(o.all, 1, 8), f(o.coins, 0, 12), f(o.box, 0, 8)); });
console.log('\nSo viele Spieler haben ihn (in %) nach', AT.join(' / '), 'Runden'); for (const k of K) if (!AC.starter(k)) console.log(' ', AC.BRAWLERS[k].name.padEnd(9), String(AC.BRAWLERS[k].unlock ?? AC.BRAWLERS[k].way + ' ' + (AC.BRAWLERS[k].rar || '')).padEnd(14), AT.map((r, i) => String(Math.round((sum[i].neu[k] || 0) / N * 100)).padStart(4)).join(''));
