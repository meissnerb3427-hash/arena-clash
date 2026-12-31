/* Belohnungen (rewards.js) in Node prüfen: Münzen, Tagesaufgaben, Skins und Jahreszeit. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), assert = require('assert');
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick']) require(path.join(R, f + '.js'));
const AC = globalThis.AC, ok = m => console.log('ok  ' + m);

/* ----- Skins: für jeden Brawler vollständig, Farben gültig, und jede ausgetauschte Farbe kommt in figures.js auch vor (sonst bliebe ein Tippfehler unbemerkt) */
const draw = fs.readFileSync(path.join(R, 'figures.js'), 'utf8'), korper = k => { const a = draw.indexOf('\nFIG.' + k + '='), b = draw.indexOf('\nFIG.', a + 5); assert(a > 0, k); return draw.slice(a, b < 0 ? undefined : b); };
const color = /^(#[0-9a-f]{6}|rgba\(\d+,\d+,\d+,[\d.]+\))$/, names = new Set();
for (const k of AC.BRAWLER_KEYS) {
  const l = AC.SKINS[k]; assert(l && l.length === 7, k + ': 7 Skins'); assert(l[AC.SKIN_UR - 1].ur && !l[AC.SKIN_UR - 1].c && !Object.keys(l[AC.SKIN_UR - 1].m).length && l.filter(s => s.ur).length === 1, k + ': Ur-Look ohne andere Farben'); assert(l[AC.SKIN_PARTY - 1].hat === 'party' && l[AC.SKIN_PARTY - 1].season === 'party', k + ': Partyhut'); assert(l[AC.SKIN_STAR - 1].stars && l[AC.SKIN_STAR - 1].rank && l[AC.SKIN_CROWN - 1].hat === 'crown' && l[AC.SKIN_CROWN - 1].rank, k + ': Rang-Looks'); assert(l[AC.SKIN_XMAS - 1].hat === 'santa' && l[AC.SKIN_XMAS - 1].season === 'xmas', k + ': Weihnachts-Skin');
  l.forEach((s, i) => {
    assert(s.name && !names.has(s.name), k + ': Name doppelt oder leer: ' + s.name); names.add(s.name); assert(s.season || s.rank || s.ur || s.price > 0, k + ': Preis');
    if (s.c) { assert(s.c.length === 3 && s.c.every(c => color.test(c)), k + '/' + s.name + ': Körperfarben'); assert(s.c[0] !== AC.BRAWLERS[k].color, k + '/' + s.name + ': sieht aus wie der Standard'); }
    for (const [a, b] of Object.entries(s.m)) { assert(color.test(b), k + '/' + s.name + ': Farbe ' + b); assert(korper(k).includes("'" + a + "'"), k + '/' + s.name + ': ' + a + ' gibt es in figures.js nicht'); }
    const L = AC.look(k, i + 1); assert(L.b.hp === AC.BRAWLERS[k].hp && L.b.speed === AC.BRAWLERS[k].speed, 'Skins ändern keine Werte');
  });
}
assert(AC.look('funke', 9).b === AC.BRAWLERS.funke && AC.validSkin('funke', 9) === 0 && AC.validSkin('funke', '2') === 2 && AC.validSkin('funke', -1) === 0 && AC.validSkin('funke', undefined) === 0);
ok('Skins: ' + names.size + ' Stück, Farben gültig, keiner ändert die Werte');

/* ----- Besitz */
const P = { coins: 0 }; assert(AC.ownsSkin(P, 'nova', 0) && !AC.ownsSkin(P, 'nova', 1) && !AC.ownsSkin(P, 'nova', 3));
P.skins = { nova: [2] }; P.skin = { nova: 2, funke: 1 }; assert(AC.wornSkin(P, 'nova') === 2 && AC.wornSkin(P, 'funke') === 0, 'nur eigene Skins lassen sich tragen');
P.gifts = ['xmas']; P.skin.funke = 3; assert(AC.wornSkin(P, 'funke') === 3); ok('Besitz: nur eigene Skins lassen sich tragen');

/* ----- Ur-Look: für alle, die bis zum 3. Januar 2027 spielen (ganzer Tag, Ortszeit), danach für niemanden mehr. Wer vorher schon da war und nur sein Handy nicht erneuert hatte, bekommt ihn auch später noch */
{ const gib = (p, ...d) => { const da = AC.giveUr(p, new Date(...d)); assert.strictEqual(da, p.ur === 1, 'giveUr meldet, ob es neu ist'); return !!p.ur; }, vor = [2026, 11, 31, 3], letzte = [2027, 0, 3, 23, 59, 59], zu = [2027, 0, 4, 0, 0, 0], spat = [2028, 5, 1];
  assert(gib({}, ...vor) && gib({ ver: '5.1', games: 9 }, ...letzte), 'bis zum 3. Januar für alle, auch ganz neue Spieler'); for (const d of [zu, spat]) { assert(!gib({}, ...d) && !gib({ games: 0 }, ...d) && !gib({ ver: '5.1', games: 50 }, ...d) && !gib({ ver: '5.2.1', games: 5 }, ...d) && !gib({ ver: '6.0', games: 5 }, ...d) && !gib({ ver: '10.2', games: 5 }, ...d), 'ab dem 4. Januar für keinen Neuen');
    assert(gib({ ver: '5.0', games: 3 }, ...d) && gib({ ver: '4.3.0', games: 3 }, ...d) && gib({ ver: '3.12', games: 1 }, ...d) && gib({ games: 40 }, ...d), 'Wer schon mit einer Fassung vor 5.1 gespielt hat, war dabei'); }
  const q = { ur: 1, ver: '5.1', skin: { rex: 7, hein: 7 } }; assert(!AC.giveUr(q, new Date(...zu)) && q.ur === 1, 'bleibt für immer'); for (const k of AC.BRAWLER_KEYS) { assert(AC.ownsSkin(q, k, AC.SKIN_UR) && !AC.ownsSkin({ skins: { [k]: [7] }, gifts: ['ur'] }, k, AC.SKIN_UR), k); assert.strictEqual(AC.look(k, AC.SKIN_UR).b.color, AC.BRAWLERS[k].color); assert.strictEqual(AC.look(k, AC.SKIN_UR).hat, AC.look(k, 0).hat); }
  assert(AC.wornSkin(q, 'rex') === 7 && AC.wornSkin({ skin: { rex: 7 } }, 'rex') === 0 && AC.wornSkin(q, 'nova') === 0, 'tragen kann ihn nur, wer ihn hat'); let r = 0; for (let i = 0; i < 4000; i++) for (const d of [Math.random]) r = Math.max(r, AC.botSkin(AC.BRAWLER_KEYS[i % 22], d)); assert(r > 0 && r < AC.SKIN_UR, 'Bots tragen nie den Ur-Look');
  const alt = ['Funke', 'Nova', 'Brocken', 'Junkie', 'Flora', 'Volt', 'Gummi', 'Glut', 'Mira', 'Frost', 'Wirbel', 'Rex', 'Schatten', 'Bumm', 'Bollwerk', 'Stachel', 'Hein', 'Buddel', 'Kiwi', 'Buh', 'Kasimir', 'Plopp']; assert.deepStrictEqual(AC.BRAWLER_KEYS.map(k => AC.skinName(k, AC.SKIN_UR)).sort(), alt.map(n => 'Ur-' + n).sort(), 'Der Ur-Look trägt den alten Namen');
  ok('Ur-Look: bis zum 3. Januar 2027 für alle, danach nur für die, die schon da waren'); }

/* ----- Münzen: Sieg bringt mehr als Niederlage, vorn mehr als hinten, schwere Bots und Freunde mehr */
const team = (w, k = 3) => [{ mode: 'gems', winTeam: w, units: [] }, { team: 0, kills: k }], sd = rank => [{ mode: 'showdown', units: [] }, { rank, kills: 0 }];
const c = ([r, m], l = 4, f = false) => AC.coinsFor(r, m, l, f);
assert(c(team(0)) > c(team(-1)) && c(team(-1)) > c(team(1)) && c(team(1)) > 0); for (let i = 1; i < 6; i++) assert(c(sd(i)) > c(sd(i + 1)));
for (let l = 1; l < 10; l++) assert(c(team(0), l + 1) > c(team(0), l)); assert(c(team(0), 4, true) > c(team(0))); assert(c(team(0, 10)) === c(team(0, 99)), 'Besiegte zählen höchstens bis 10');
assert(Number.isInteger(AC.coinsFor({ mode: 'ball', winTeam: 1, units: [] }, { team: 0 }, undefined, false)), 'fehlende Werte'); ok('Münzen: Sieg ' + c(team(0)) + ', Unentschieden ' + c(team(-1)) + ', Niederlage ' + c(team(1)) + ' (Stufe 4, 3 Besiegte)');

/* ----- Tagesaufgaben: immer drei verschiedene, jede kommt vor, Brawler-Aufgaben nur mit von Anfang an freien Figuren */
const seen = {}; for (let d = 20812; d < 20812 + 420; d++) { const l = AC.dailyTasks(d); assert.strictEqual(new Set(l.map(t => t.id)).size, 3, 'Tag ' + d + ' doppelt'); assert(l.filter(t => t.mode).length === 1, 'genau eine Modus-Aufgabe'); l.forEach(t => seen[t.id] = 1); if (d > 20000) assert(AC.dailyTasks(d - 1)[1].id !== l[1].id, 'jeden Tag ein anderer Modus'); }
for (const t of AC.TASK_POOL) { assert(seen[t.id], t.id + ' kommt nie dran'); if (t.type) assert.strictEqual(AC.BRAWLERS[t.type].unlock, 0, t.type + ' ist nicht von Anfang an frei'); if (t.mode) assert(t.text.startsWith(AC.MODES[t.mode].name + ':'), t.text); }
assert(Array.from({ length: 60 }, (_, i) => AC.dailyTasks(20811 - i)).every(l => l.every(t => t.mode !== 'boss')) && AC.dailyTasks(20812).some(t => t.id === 'm_boss') && AC.dayOf(new Date(2026, 11, 25, 9)) === 20812, 'Boss-Aufgabe erst ab dem 25.12.2026');
assert(Array.from({ length: 60 }, (_, i) => AC.dailyTasks(20812 - i)).every(l => l.every(t => t.id !== 'trick')), 'Trick-Aufgabe erst ab dem 26.12.2026'); assert(Array.from({ length: 60 }, (_, i) => AC.dailyTasks(20818 - i)).every(l => l.every(t => t.id !== 'keys' && t.id !== 'five')) && AC.dayOf(new Date(2027, 0, 1, 9)) === 20819, 'Schlüssel und fünf Gegner erst ab dem 1.1.2027'); assert.strictEqual([20809, 20810, 20811, 20812, 20813, 20814, 20815, 20816, 20817, 20818].map(d => AC.dailyTasks(d).map(t => t.id).join()).join('|'), 'kills,m_bounty,b_junkie|dmg,m_gems,win|win,m_ball,b_brocken|play,m_boss,heal|trick,m_bounty,b_funke|sup,m_gems,play|heal,m_ball,b_nova|win,m_showdown,play|play,m_zone,b_junkie|best,m_boss,win', 'Die Aufgaben der laufenden Tage bleiben, wie sie waren');
assert.strictEqual(AC.dayOf(new Date(2026, 11, 24, 0, 1)) - AC.dayOf(new Date(2026, 11, 23, 23, 59)), 1, 'neuer Tag beginnt um Mitternacht'); ok('Aufgaben: ' + AC.TASK_POOL.length + ' verschiedene, jeden Tag drei');

/* ----- Fortschritt: alle Aufgaben eines Tages lassen sich mit passenden Runden schaffen, die Belohnung kommt genau einmal */
for (let d = 20780; d < 20850; d++) {
  const Q = { coins: 0 }, T = AC.dailyTasks(d); let got = 0, n = 0;
  while (n < 60 && !(Q.day && Q.day.all)) { const t = T[n % 3]; const me = { id: 1, team: 0, type: t.type || 'funke', kills: 4 + n % 2, dmg: 15000, sup: 5, trk: 5, heal: 1, gem: 9, goals: 1, hold: 15, rank: 2 }; got += AC.playedRound(Q, { res: { mode: t.mode || 'gems', winTeam: 0, units: [me] }, me, win: true, best: true, keys: 3 }, d).coins; n++; }
  assert(n < 40, 'Tag ' + d + ': nicht zu schaffen (' + T.map(t => t.id) + ')'); assert.strictEqual(got, 3 * AC.COINS.task + AC.COINS.allTasks); const me = { type: 'funke', kills: 9, dmg: 99999, sup: 9 };
  assert.strictEqual(AC.playedRound(Q, { res: { mode: 'gems', units: [] }, me, win: true }, d).coins, 0, 'nichts doppelt'); assert(AC.tasksToday(Q, d + 1).every(t => t.have === 0), 'am nächsten Tag geht es von vorn los');
}
{ const Q = { day: { d: 5, p: 'kaputt' } }; assert(AC.tasksToday(Q, 5).every(t => t.have === 0)); const me = { type: 'funke' }; AC.playedRound(Q, { res: { mode: 'gems', units: [] }, me, win: false }, 5); assert(Q.day.p.every(Number.isFinite), 'fehlende Werte ergeben keinen Unsinn'); }
ok('Fortschritt: 70 Tage durchgespielt, Belohnung kommt genau einmal');

/* ----- Statistik und Ränge: Stufen steigen, die Looks passen zu den Rängen, bessere Runden bringen mehr Punkte, Belohnungen kommen genau einmal */
{ const R = AC.RANKS; for (let i = 1; i < R.length; i++) { assert(R[i].at > R[i - 1].at && (R[i].coins || R[i].look), R[i].name + ' ohne Belohnung'); assert(AC.rankAt(R[i].at) === i && AC.rankAt(R[i].at - 1) === i - 1); if (R[i].look) for (const k of AC.BRAWLER_KEYS) assert.strictEqual(AC.SKINS[k][R[i].look - 1].rank, i, k + ': Look passt nicht zum Rang ' + R[i].name); }
  const me = (o) => Object.assign({ type: 'funke', team: 0, kills: 0, deaths: 0, dmg: 0, sup: 0, rank: 1 }, o), T = w => ({ mode: 'gems', winTeam: w, sec: 100 }), pt = AC.rankPoints;
  assert(pt(T(0), me(), 4) > pt(T(-1), me(), 4) && pt(T(-1), me(), 4) > pt(T(1), me(), 4) && pt(T(1), me(), 1) > 0, 'Sieg > Unentschieden > Niederlage > 0'); assert(pt(T(0), me({ kills: 5 }), 4) > pt(T(0), me(), 4) && pt(T(0), me({ kills: 50 }), 4) === pt(T(0), me({ kills: 8 }), 4), 'Besiegte zählen, höchstens 8'); assert(pt(T(0), me(), 9) > pt(T(0), me(), 3) && pt(T(0), me(), 4, true) > pt(T(0), me(), 4));
  for (let r = 2; r <= 6; r++) assert(pt({ mode: 'showdown' }, me({ rank: r }), 4) < pt({ mode: 'showdown' }, me({ rank: r - 1 }), 4), 'Showdown Platz ' + r); const b = h => pt({ mode: 'boss', winTeam: 1, boss: { hp: h } }, me(), 5); assert(b(3) > b(80) && b(100) > 0, 'Boss: mehr Schaden, mehr Punkte');
  const Q = { coins: 0, games: 0, bt: {} }, rec = (w, o, res) => AC.recordRound(Q, { res: Object.assign(T(w), res), me: me(o), win: w === 0, best: false, lvl: 4 }); let n = 0, got = 0; const up = []; while (AC.rankOf(Q, 'funke') < R.length - 1 && n < 400) { n++; const r = rec(n % 3 ? 0 : 1, { kills: 4 }); assert(r.p === r.old + r.pts && r.pts > 0); if (r.to > r.from) up.push(r.to); got += r.coins; }
  assert.deepStrictEqual(up, [1, 2, 3, 4, 5, 6], 'jeder Rang genau einmal'); assert.strictEqual(got, R.reduce((a, r) => a + (r.coins || 0), 0)); assert.strictEqual(Q.coins, got); assert(n > 70 && n < 150, 'Meister nach ' + n + ' Runden'); assert(AC.ownsSkin(Q, 'funke', 4) && AC.ownsSkin(Q, 'funke', 5) && !AC.ownsSkin(Q, 'nova', 4), 'Looks gehören nur zu diesem Brawler');
  const s = Q.st; assert(s.b.funke.n === n && s.m.gems.n === n && s.b.funke.w === s.m.gems.w && s.k === 4 * n && s.sec === 100 * n && s.runMax === 2, JSON.stringify(s)); rec(0); rec(0); rec(-1); assert.strictEqual(Q.st.run, 2 + (n % 3 === 1 ? 1 : n % 3 === 2 ? 2 : 0), 'Unentschieden beendet die Serie nicht'); rec(1); assert.strictEqual(Q.st.run, 0); rec(0, { rank: 1 }, { sec: undefined }); assert(Number.isFinite(Q.st.sec), 'Gastgeber mit alter Fassung schickt keine Dauer');
  const O = { coins: 5, games: 60, wins: 30, bt: { funke: 90, nova: 20, rex: 0, gibtsnicht: 50 } }; AC.statsOf(O); const c = O.coins; assert(O.st.old && AC.rankOf(O, 'funke') >= 3 && AC.rankOf(O, 'funke') < 6 && AC.rankOf(O, 'nova') >= 1 && !O.st.b.rex && !O.st.b.gibtsnicht && c > 5 && O.st.news.coins === c - 5, JSON.stringify(O.st)); AC.statsOf(O); assert.strictEqual(O.coins, c, 'nachträgliche Münzen nur einmal'); assert(!AC.statsOf({ coins: 0, games: 0, bt: {} }).news && !AC.statsOf({ coins: 0, games: 4, bt: {} }).news, 'ohne Trophäen nichts zu erzählen');
  assert(AC.validRank(99) === 6 && AC.validRank(-3) === 0 && AC.validRank('x') === 0 && AC.validRank(undefined) === 0); ok('Ränge: Meister nach ' + n + ' Runden mit einem Brawler, insgesamt ' + got + ' Münzen und zwei Looks'); }

/* ----- Bosskampf: Sieg bringt mehr als jede Niederlage, mehr Schaden am Boss bringt bei einer Niederlage mehr. Der erste Sieg je Stufe gibt einmal Münzen */
{ const b = (win, hp) => AC.coinsFor({ mode: 'boss', winTeam: win, units: [], boss: { lvl: 5, hp, sec: 90 } }, { team: 0, kills: 2 }, 5, false); assert(b(0, 0) > b(1, 1) && b(1, 5) > b(1, 60) && b(1, 60) >= b(1, 99) && b(1, 99) > 0, [b(0, 0), b(1, 5), b(1, 60), b(1, 99)].join());
  const Q = { coins: 10 }, w = (lvl, sec) => AC.bossWin(Q, { lvl, sec }); let r = w(4, 80); assert(r.first && r.coins === AC.COINS.bossFirst && Q.coins === 10 + AC.COINS.bossFirst && Q.boss[4] === 80); r = w(4, 95); assert(!r.first && !r.fast && !r.coins && Q.boss[4] === 80); r = w(4, 61); assert(r.fast && r.old === 80 && !r.coins && Q.boss[4] === 61); assert(w(5, 99).first && Q.coins === 10 + 2 * AC.COINS.bossFirst);
  for (let l = 1; l <= 10; l++) assert(AC.bossTrophies(true, l) > 0 && AC.bossTrophies(false, l) < 0 && (l < 2 || AC.bossTrophies(true, l) >= AC.bossTrophies(true, l - 1)));
  const res = { boss: { lvl: 4 }, units: [{ id: 1, dmg: 30000, kills: 0, rev: 0 }, { id: 2, dmg: 29000, kills: 0, rev: 3 }] }; assert.strictEqual(AC.mvpOf(res).id, 2, 'Retten zählt beim besten Spieler mit'); ok('Bosskampf: Sieg ' + b(0, 0) + ' Münzen, Niederlage ' + b(1, 99) + ' bis ' + b(1, 5) + ', erster Sieg je Stufe +' + AC.COINS.bossFirst); }

/* ----- Jahreszeit */
const s = (m, d) => AC.season(new Date(2026, m - 1, d)); assert(s(12, 1) === 'xmas' && s(12, 24) === 'xmas' && s(1, 6) === 'xmas' && !s(1, 7) && !s(11, 30) && !s(7, 1));
// Gewonnen? (Raumwertung) Showdown: nur Platz 1, Teams: das eigene Team, Unentschieden zählt nicht
{ const W = AC.wonRound; assert(W({ mode: 'showdown' }, { rank: 1 }) && !W({ mode: 'showdown' }, { rank: 2 }) && W({ mode: 'ball', winTeam: 1 }, { team: 1 }) && !W({ mode: 'ball', winTeam: 1 }, { team: 0 }) && !W({ mode: 'gems', winTeam: -1 }, { team: 0 }) && W({ mode: 'boss', winTeam: 0 }, { team: 0 }) && !W({ mode: 'boss', winTeam: 1 }, { team: 0 })); ok('Raumwertung: Sieg nur für das Gewinner-Team, im Showdown nur für den Letzten'); }
AC.forceNewYear = false; AC.forceSeason = 'xmas'; const hats = Array.from({ length: 400 }, () => AC.botSkin('funke')).filter(i => i === 3).length; assert(hats > 160 && hats < 280, 'Bots mit Mütze: ' + hats); AC.forceSeason = ''; assert(!AC.season() && Array.from({ length: 400 }, () => AC.botSkin('funke')).every(i => i !== 3)); AC.forceSeason = AC.forceNewYear = null; ok('Weihnachtszeit: 1. Dezember bis 6. Januar');
/* Silvester liegt mitten in der Weihnachtszeit: 31. Dezember bis 2. Januar, mit Countdown bis Mitternacht und einem eigenen Geschenk */
{ const y = (...d) => AC.newYear(new Date(...d)), t = (...d) => AC.newYearText(2027, new Date(...d)); assert.deepStrictEqual([y(2026, 11, 30, 23, 59), y(2026, 11, 31), y(2026, 11, 31, 23, 59, 59), y(2027, 0, 1), y(2027, 0, 2, 23, 59), y(2027, 0, 3), y(2027, 6, 1), y(2026, 10, 31)], [0, 2027, 2027, 2027, 2027, 0, 0, 0]);
  assert.deepStrictEqual([t(2026, 11, 23, 12), t(2026, 11, 31, 20, 47, 57), t(2026, 11, 31, 23, 58, 55), t(2026, 11, 31, 23, 59, 0), t(2026, 11, 31, 23, 59, 58, 500), t(2026, 11, 31, 23, 59, 59), t(2027, 0, 1), t(2027, 0, 2)], ['Noch 8 Tage bis 2027', 'Noch 3:12:03 bis 2027', 'Noch 0:01:05 bis 2027', 'Noch 60 Sekunden!', 'Noch 2 Sekunden!', 'Noch 1 Sekunde!', 'Frohes neues Jahr 2027!', 'Frohes neues Jahr 2027!']);
  AC.forceNewYear = true; const n = Array.from({ length: 400 }, () => AC.botSkin('funke')).filter(i => i === AC.SKIN_PARTY).length; assert(n > 160 && n < 280, 'Bots mit Partyhut: ' + n); assert(y(2026, 11, 23) === 2027 && y(2027, 2, 1) === 2027); AC.forceNewYear = false; assert(y(2026, 11, 31) === 0 && !Array.from({ length: 200 }, () => AC.botSkin('funke')).includes(AC.SKIN_PARTY)); AC.forceNewYear = null;
  const Q = { gifts: ['xmas'] }; assert(!AC.ownsSkin(Q, 'nova', AC.SKIN_PARTY) && AC.ownsSkin(Q, 'nova', AC.SKIN_XMAS)); Q.gifts.push('party'); assert(AC.ownsSkin(Q, 'nova', AC.SKIN_PARTY)); ok('Silvester: 31. Dezember bis 2. Januar, Countdown und Partyhut'); }

/* ----- Die Welt zählt mit, was die Aufgaben brauchen */
{ const w = new AC.World('gems', AC.BRAWLER_KEYS.slice(0, 6).map((b, i) => ({ name: 'B' + i, brawler: b, team: i < 3 ? 0 : 1, isBot: true, skin: 1 })), { lvl: 6 }); let t = 0; while (!w.over && t < 400) { w.update(1 / 30); w.events.length = 0; w.tileChanges.length = 0; t += 1 / 30; }
  const u = w.result.units, sum = k => u.reduce((a, x) => a + x[k], 0); assert(sum('sup') > 0 && sum('gem') > 0 && u.every(x => Number.isInteger(x.heal)), 'Zähler'); assert(w.units.every(x => x.skin === 1)); ok('Welt zählt mit: ' + sum('sup') + ' Supers, ' + sum('gem') + ' Edelsteine, ' + sum('heal') + ' Heilpilze'); }
/* ----- Zufalls-Modus: Alle sechs kommen einmal dran, bevor sich einer wiederholt, und nie derselbe zweimal hintereinander */
{ const bag = []; let last = 'showdown', l = []; for (let i = 0; i < 6000; i++) { const k = AC.drawMode(bag, last); assert(AC.MODES[k] && k !== last, 'zweimal hintereinander: ' + k); l.push(last = k); }
  for (let i = 0; i < l.length; i += 6) assert.strictEqual(new Set(l.slice(i, i + 6)).size, 6, 'Sechserpack unvollständig ab Runde ' + i);
  const erste = {}; for (let i = 0; i < 3000; i++) { const k = AC.drawMode([], 'boss'); erste[k] = (erste[k] || 0) + 1; } assert(Object.keys(erste).length === 5 && Object.values(erste).every(n => n > 480 && n < 720), 'ungleich verteilt: ' + JSON.stringify(erste));
  for (const b of [['quatsch', 'gems', 'gems', 7, null], ['gems'], []]) { const k = AC.drawMode(b, 'gems'); assert(AC.MODES[k] && k !== 'gems' && b.every(x => AC.MODES[x]) && new Set(b).size === b.length, 'kaputter Beutel im Speicherstand'); }
  ok('Zufalls-Modus: ' + l.length + ' Runden, jeder Modus gleich oft, nie zweimal hintereinander'); }
console.log('Belohnungen ok');
