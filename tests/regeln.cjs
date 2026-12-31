// Spaßregeln und Tages-Event (AC.RULES und AC.EVENTS in data.js): Tut jede Regel genau das, was ihr Text sagt? Dazu ganze Runden in jedem Modus, die Liste der Events und die Truhe dafür.
// Aufruf: node tests/regeln.cjs   (Gast und Gastgeber prüft tests/lag.cjs, die Fenster tests/event.mjs)
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick', 'maps', 'client', 'friends']) require('../' + f + '.js');
const AC = globalThis.AC, assert = require('assert'), T = AC.T, RU = AC.RULES, RK = AC.RULE_KEYS, K = AC.BRAWLER_KEYS, BR = AC.BRAWLERS, DT = 1 / 60;
const MODES = AC.MODE_KEYS.filter(AC.ruleFits), ALLE = ['', ...RK];
let fail = 0; const ok = (t, s) => console.log('ok  ' + t + (s ? ': ' + s : ''));
const test = (name, f) => { try { ok(name, f()); } catch (e) { fail++; console.error('FEHLER ' + name + ': ' + (e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg}: ${typeof a === 'number' ? +a.toFixed(2) : a} statt ${typeof b === 'number' ? +b.toFixed(2) : b}`);

/* Leerer Platz nach dem LOS: u probiert etwas aus, g steht 100 Punkte rechts davon. Niemand bewegt sich von selbst */
function platz(rule, { ich = 'nova', gegner = 'rex', mode = 'bounty', leer = true, bot = false } = {}) {
  const w = new AC.World(mode, [{ name: 'U', brawler: ich, team: 0 }, { name: 'G', brawler: gegner, team: 1, isBot: bot }], { lvl: 5, theme: 'snow', special: false, rule }), [u, g] = w.units;
  if (leer) for (let i = 0; i < w.map.length; i++) if (!w.isBorder(i % w.MW, Math.floor(i / w.MW)) && w.map[i] !== 0) w.setTile(i, 0);
  const voll = u.sup; for (let i = 0; i < 260; i++) w.update(DT);
  const X = w.MW * T / 2, Y = w.MH * T / 2; w.healSpots = []; w.pickups = []; w.tileChanges.length = 0;
  const stell = (o, x, y) => { o.x = x; o.y = y; o.vx = o.vy = 0; w.pushed(o); }; stell(u, X, Y); stell(g, X + 100, Y);
  for (const o of w.units) { o.shieldUntil = 0; o.ang = 0; o.hp = o.maxHp; o.ctrl.mx = o.ctrl.my = 0; } w.events.length = 0;
  return { w, u, g, X, Y, voll, stell, lauf: (s, f) => { const ev = []; for (let i = 0; i < Math.round(s / DT); i++) { if (f) f(i); w.update(DT); ev.push(...w.events.splice(0)); w.tileChanges.length = 0; } return ev; } };
}
const beide = (rule, f, o) => [f(platz('', o)), f(platz(rule, o))];   // dasselbe ohne und mit der Regel

test('Texte: kurz genug, eigene Namen und Farben, keine unbekannten Werte', () => {
  const namen = new Set(), farben = new Set(), texte = ['name', 'short', 'txt', 'tip', 'color', 'theme'];
  for (const k of RK) {
    const r = RU[k]; namen.add(r.name); farben.add(r.color); assert(/^#[0-9a-f]{6}$/.test(r.color), k + ' Farbe');
    assert(r.name.length <= 13 && r.short.length <= 32 && r.tip.length <= 52 && r.txt.length <= 105, `${k}: zu lang (${r.name.length}, ${r.short.length}, ${r.tip.length}, ${r.txt.length})`);
    assert(!/[.!]$/.test(r.short) && /[.!]$/.test(r.txt) && /[.!]$/.test(r.tip), k + ' Satzzeichen'); if (r.theme) assert(AC.MAP_THEMES[r.theme], k + ' Welt');
    for (const f in r) assert(texte.includes(f) || f in AC.NO_RULE, k + ': Den Wert „' + f + '“ kennt niemand'); assert(Object.keys(r).some(f => f in AC.NO_RULE), k + ' ändert nichts');
  }
  assert(namen.size === RK.length && farben.size === RK.length, 'Name oder Farbe doppelt'); assert.deepEqual(AC.ruleOf(''), AC.NO_RULE); assert.deepEqual(AC.ruleOf('quatsch'), AC.NO_RULE);
  // Was in Worten in den Texten steht, muss zu den Werten passen
  const w = [['riesen', /fast doppelt so viel aus/, r => r.hp >= 1.7 && r.hp < 2], ['turbo', /doppelt so schnell nach/, r => r.reload === .5], ['super', /von Anfang an voll und lädt dreimal so schnell/, r => r.full && r.sup === 3],
    ['flummi', /viel weiter/, r => r.range >= 1.5 && r.bounce > 0], ['vampir', /Fast die Hälfte/, r => r.leech >= .35 && r.leech < .5], ['wucht', /doppelten Schaden/, r => r.dmg === 2], ['winzig', /halten sie weniger aus/, r => r.hp < 1 && r.speed > 1 && r.hit < 1]];
  for (const [k, t, f] of w) assert(t.test(RU[k].txt) && f(RU[k]), k + ': Text und Werte passen nicht zusammen');
  return RK.map(k => RU[k].name).join(', ');
});

test('Nicht im Bosskampf, nicht auf dem Trainingsplatz, und Unbekanntes gilt nicht', () => {
  const pl = [{ name: 'U', brawler: 'nova', team: 0 }]; for (const [m, r] of [['boss', 'wucht'], ['training', 'riesen'], ['bounty', 'quatsch'], ['bounty', '*'], ['bounty', undefined]]) {
    const w = new AC.World(m, m === 'bounty' ? [...pl, { name: 'G', brawler: 'rex', team: 1, isBot: true }] : pl, { lvl: 3, rule: r }); assert(w.rule === '' && w.ru.dmg === 1 && w.units[0].maxHp === BR.nova.hp, m + '/' + r); }
});

test('Leben: gleicher Faktor für alle, auch mit Level und Kraftwürfel', () => {
  for (const k of RK) { const w = new AC.World('showdown', [{ name: 'U', brawler: 'flora', lv: 7 }, { name: 'G', brawler: 'rex', isBot: true, lv: 3 }], { lvl: 5, rule: k });
    for (const u of w.units) { assert.equal(u.maxHp, Math.round(BR[u.type].hp * AC.power(u.lv) * AC.ruleOf(k).hp), k + '/' + u.type); assert.equal(u.hp, u.maxHp); } }
  const [a, b] = beide('riesen', p => { const h = p.u.maxHp; p.w.toss('cube', p.u.x, p.u.y, 0, 0); p.lauf(1.5); return (p.u.maxHp - h) / h; }, { mode: 'showdown' }); near(a, .1, .002, 'Würfel ohne Regel'); near(b, .1, .002, 'Würfel bei Riesen');
});

test('Tempo und Nachladen', () => {
  const weg = p => { const x = p.u.x; p.stell(p.g, p.X, p.Y + 300); p.lauf(1, () => { p.u.ctrl.mx = 1; }); return p.u.x - x; }, laden = p => { p.u.ammo = 0; let t = 0; p.lauf(4, () => { if (p.u.ammo < 1) t += DT; }); return t; };
  const out = []; for (const k of RK) { const [a, b] = beide(k, weg), r = AC.ruleOf(k); if (k !== 'eis') near(b / a, r.speed, .02, k + ' Tempo'); const [c, d] = beide(k, laden); near(d / c, r.reload, .03, k + ' Nachladen'); if (r.speed !== 1) out.push(RU[k].name + ' ' + Math.round(b / a * 100) + ' %'); }
  return out.join(', ');
});

test('Größe: leichter oder schwerer zu treffen, aber überall passt man durch', () => {
  // Kugel fliegt seitlich vorbei: Bis zu welchem Abstand trifft sie noch?
  const reicht = p => { let max = 0; for (let d = 0; d < 60; d += 1) { p.w.bullets.length = 0; p.stell(p.g, p.X + 100, p.Y + d); p.g.hp = p.g.maxHp; p.w.shoot(p.u, 0, 'nova', 700, 260, 10); p.lauf(.35); if (p.g.hp < p.g.maxHp) max = d; } return max; };
  const [a, b] = beide('riesen', reicht), [, c] = beide('winzig', reicht); assert(b > a + 5 && c < a - 3, `normal ${a}, Riesen ${b}, Winzlinge ${c}`);
  for (const k of RK) { const p = platz(k); assert.equal(p.u.r, 20, k + ' Breite an Mauern'); } return `Trefferabstand normal ${a}, Riesen ${b}, Winzlinge ${c}`;
});

test('Schaden: Volle Wucht verdoppelt überall, sonst bleibt er gleich', () => {
  const hieb = p => { p.w.damage(p.g, 500, p.u); return p.g.maxHp - p.g.hp; }, turm = p => { const t = { hp: 1000, x: p.X, y: p.Y }; p.w.damageTurret(t, 100); return 1000 - t.hp; };
  for (const k of RK) { const [a, b] = beide(k, hieb), [c, d] = beide(k, turm), f = AC.ruleOf(k).dmg; near(b / a, f, .001, k + ' Treffer'); near(d / c, f, .001, k + ' Geschützturm'); }
  const kiste = rule => { const w = new AC.World('showdown', [...Array(6)].map((_, i) => ({ name: 'B' + i, brawler: K[i], team: i })), { lvl: 5, rule }), i = w.map.indexOf(4), h = w.boxHp.get(i); w.hitBox(i, 100, w.units[0]); return h - w.boxHp.get(i); }; near(kiste('wucht') / kiste(''), 2, .001, 'Kiste');
});

test('Super-Party und Trick-Fieber: voll am Anfang, dreimal so schnell, Pause ein Viertel', () => {
  const auf = p => { p.u.sup = 0; p.w.damage(p.g, 300, p.u); return p.u.sup; };
  for (const k of RK) { const r = AC.ruleOf(k), p = platz(k); assert.equal(p.voll, r.full ? 1 : 0, k + ' Super am Anfang'); const [a, b] = beide(k, auf); near(b / a, r.sup * r.dmg, .01, k + ' Super lädt'); }
  for (const t of ['funke', 'nova', 'rex', 'kiwi']) { const [a, b] = beide('trick', p => { p.u.trT = 0; p.w.trick(p.u, 0); return p.u.trT - p.w.time; }, { ich: t }); near(a, AC.TRICKS[t].cd, .01, t); near(b / a, .25, .001, t + ' Pause'); }
});

test('Flummi: Kugeln prallen ab und fliegen weiter, Würfe, Haken und Gespenster nicht', () => {
  const flug = p => { p.stell(p.g, p.X, p.Y + 330); p.stell(p.u, p.w.MW * T - T * 2.5, p.Y); p.w.shoot(p.u, 0, 'nova', 700, 400, 10); let weg = 0, wende = 0, vx = 1; const b = p.w.bullets[0]; p.lauf(1.6, () => { if (b.dead || !p.w.bullets.includes(b)) return; weg += Math.hypot(b.vx, b.vy) * DT; if (Math.sign(b.vx) !== Math.sign(vx)) { wende++; vx = b.vx; } }); return { weg, wende }; };
  const [a, b] = beide('flummi', flug); assert(!a.wende && b.wende >= 1, `Wände: ${a.wende} und ${b.wende}`); assert(b.weg > 500 && b.weg <= 400 * 1.6 + 30, 'Weg ' + Math.round(b.weg));
  const p = platz('flummi'); assert(!p.w.springy({ wall: true }) && !p.w.springy({ back: true }) && !p.w.springy({ style: 'hook' }) && p.w.springy({ style: 'nova' })); return `Weg ohne Regel ${Math.round(a.weg)}, mit ${Math.round(b.weg)} Punkte`;
});

test('Flummi: Die Zielhilfe zeigt Abpraller genau bei den Brawlern, deren Schüsse abprallen, und die richtige Länge', () => {
  const AIM = Function('return ' + /const AIM=(\{[\s\S]*?\n\});/.exec(require('fs').readFileSync(__dirname + '/../render.js', 'utf8'))[1])(), mit = [], fest = [];
  for (const k of K) {
    const s = AIM[k].a; if (!/^(line|cone|cards|bounce)$/.test(s.k)) continue;   // Würfe und Rundumschläge haben keinen Weg
    const p = platz('flummi', { ich: k }), l = new Set(); p.stell(p.g, p.X, p.Y - 700); p.u.ammo = 3; p.w.attack(p.u, 0, 200); for (let i = 0; i < 40; i++) { for (const b of p.w.bullets) if (b.owner === p.u) l.add(b); p.w.update(DT); }
    const f = [...l].filter(b => p.w.springy(b)); assert.equal(!!s.fest, !f.length, `${k}: ${f.length} von ${l.size} Kugeln prallen ab, die Zielhilfe sagt ${s.fest ? 'nein' : 'ja'}`); (s.fest ? fest : mit).push(BR[k].name);
    if (f.length) near(s.r * RU.flummi.range, Math.max(...f.map(b => b.max)), 60, k + ' Länge');
  }
  assert(mit.length >= 15 && fest.length === 3, mit.length + ' und ' + fest.length); return `${mit.length} mit Abprallern, ohne: ${fest.join(', ')}`;
});

test('Vampire: 40 % von der angezeigten Zahl, nie über das volle Leben, nicht für Unbeteiligte', () => {
  const [a, b] = beide('vampir', p => { p.u.hp = 1000; p.w.damage(p.g, 500, p.u); return p.u.hp - 1000; }); assert.equal(a, 0); near(b, 200, 1, 'Heilung');
  const p = platz('vampir'); p.u.hp = p.u.maxHp - 50; p.w.damage(p.g, 500, p.u); assert.equal(p.u.hp, p.u.maxHp, 'voll ist voll');
  p.u.hp = 0; p.u.alive = false; p.w.damage(p.g, 500, p.u); assert.equal(p.u.hp, 0, 'Wer besiegt ist, heilt nicht mehr'); const q = platz('vampir'); q.u.hp = 1000; q.w.damage(q.u, 200, null); assert.equal(q.u.hp, 800, 'Gift heilt niemanden'); assert(p.w.events.some(e => JSON.stringify(e).includes('leech')), 'Ereignis fürs Bild');
});

test('Im Dunkeln: man sieht nur, was nah ist, und wer gerade schießt', () => {
  const p = platz('dunkel'), sieht = d => { p.stell(p.g, p.X + d, p.Y); p.lauf(.05); return p.w.visibleTo(p.g, p.u); }, D = RU.dunkel.dark; p.lauf(2);
  assert(sieht(D - 30) && !sieht(D + 60), 'Sichtweite'); p.w.attack(p.g, 0, p.X, p.Y); p.lauf(.1); assert(p.w.visibleTo(p.g, p.u), 'Wer schießt, verrät sich'); p.lauf(4); assert(!p.w.visibleTo(p.g, p.u), 'danach wieder dunkel');
  const n = platz(''); n.stell(n.g, n.X + D + 60, n.Y); n.lauf(1); assert(n.w.visibleTo(n.g, n.u), 'ohne Regel sieht man ihn'); return D + ' Punkte weit';
});

test('Eisbahn: überall Eis, auch wo eine Kiste stand, und man rutscht', () => {
  for (const mode of MODES) for (let r = 0; r < 4; r++) {
    const w = new AC.World(mode, [...Array(6)].map((_, i) => ({ name: 'B' + i, brawler: K[i], team: mode === 'showdown' ? i : i % 2, isBot: true })), { lvl: 5, rule: 'eis', theme: 'desert' }); assert.equal(w.theme, 'snow'); assert(!w.map.includes(0), mode + ': noch normaler Boden');
    const k = w.map.indexOf(4); if (k >= 0) { w.hitBox(k, 9999, w.units[0]); assert.equal(w.map[k], AC.TILE.ice, 'unter der Kiste'); }
  }
  const rutscht = p => { if (p.w.rule === 'eis') for (let i = 0; i < p.w.map.length; i++) if (p.w.map[i] === 0) p.w.setTile(i, AC.TILE.ice); p.stell(p.g, p.X, p.Y + 330); p.lauf(.8, () => { p.u.ctrl.mx = 1; }); p.u.ctrl.mx = 0; const x = p.u.x; p.lauf(1); return p.u.x - x; };
  const [a, b] = beide('eis', rutscht); assert(Math.abs(a) < 6 && b > 30, `ausgerollt ${Math.round(a)} und ${Math.round(b)}`); return `rutscht noch ${Math.round(b)} Punkte weiter`;
});

test('Gast: dieselbe Regel, dasselbe Leben, dieselbe Pause', () => {
  for (const k of ALLE) {
    const w = new AC.World('bounty', [{ name: 'H', brawler: 'frost', team: 0, lv: 4 }, { name: 'G', brawler: 'nova', team: 1, pid: 'g', remote: true, lv: 6 }], { lvl: 5, rule: k }), g = w.units[1];
    const v = new AC.ClientView({ mode: 'bounty', MW: w.MW, MH: w.MH, map: Array.from(w.map), sp: w.spNet(), theme: w.theme, mn: '', ru: w.rule, gs: w.gasStart, gd: w.gasDur, you: g.id, tm: 1, roster: w.units.map(u => ({ id: u.id, name: u.name, type: u.type, lv: u.lv, team: u.team, pid: u.pid, x: Math.round(u.x), y: Math.round(u.y) })) }, () => 0);
    assert.equal(v.rule, k); assert.deepEqual(v.ru, w.ru, k); for (const u of w.units) assert.equal(v.byId.get(u.id).maxHp, u.maxHp, k);
  }
  const v = AC.ruleOf('quatsch'); assert.deepEqual(v, AC.NO_RULE);
});

test('Ganze Runden: jede Regel in jedem Modus, alles endet, nichts Unmögliches', () => {
  let n = 0, lang = 0; const t0 = Date.now();
  for (const mode of MODES) for (const rule of RK) {
    const f = n++, w = new AC.World(mode, [...Array(6)].map((_, i) => ({ name: 'B' + i, brawler: K[(f * 5 + i * 3) % K.length], team: mode === 'showdown' ? i : i % 2, isBot: true, lv: 1 + (f + i) % 10 })), { lvl: 2 + f % 9, rule }), id = mode + '/' + rule; let s = 0;
    while (!w.over && s < 60 * 400) { w.update(DT); s++; w.events.length = 0; w.tileChanges.length = 0; if (s % 30 === 0) for (const u of w.units) assert(isFinite(u.x + u.y + u.hp + u.sup + u.ammo) && u.x > 0 && u.y > 0 && u.x < w.MW * T && u.y < w.MH * T && u.hp <= u.maxHp + 1 && u.sup <= 1, id + ': ' + JSON.stringify([u.type, u.x, u.y, u.hp, u.maxHp, u.sup])); }
    assert(w.over, id + ' endet nicht'); assert.equal(w.result.rule, rule, id + ' steht nicht im Ergebnis'); assert(w.units.some(u => u.kills || u.dmgDone > 0), id + ': niemand kämpft'); lang = Math.max(lang, w.time);
  }
  const w = new AC.World('bounty', [...Array(4)].map((_, i) => ({ name: 'B' + i, brawler: K[i], team: i % 2, isBot: true })), { lvl: 5 }); while (!w.over) { w.update(DT); w.events.length = 0; } assert(!('rule' in w.result), 'ohne Regel steht nichts im Ergebnis');
  return `${n} Runden, die längste ${Math.round(lang)} s (gerechnet in ${((Date.now() - t0) / 1000).toFixed(0)} s)`;
});

test('Liste der Events: abwechslungsreich, alles kommt vor, jeder Tag eindeutig', () => {
  const E = AC.EVENTS, N = E.length, namen = new Set(), ab = (i, j) => Math.min((i - j + N) % N, (j - i + N) % N);
  E.forEach(([m, r, name], i) => { assert(MODES.includes(m) && RU[r], name); assert(name.length <= 22, name + ' ist zu lang'); namen.add(name); for (let j = 0; j < i; j++) { if (E[j][1] === r) assert(ab(i, j) >= 8, `${RU[r].name} kommt schon nach ${ab(i, j)} Tagen wieder`); if (E[j][0] === m) assert(ab(i, j) >= 3, `${name}: ${m} kommt schon nach ${ab(i, j)} Tagen wieder`); } });
  assert.equal(namen.size, N, 'Name doppelt'); for (const m of MODES) assert(E.some(e => e[0] === m), m + ' fehlt'); for (const r of RK) assert(E.some(e => e[1] === r), r + ' fehlt');
  for (let d = 20800; d < 20800 + 80; d++) { const e = AC.eventOf(d); assert(e.day === d && AC.MAP_THEMES[e.theme], 'Welt am Tag ' + d); assert.deepEqual([e.mode, e.rule, e.name], E[d % N]); if (RU[e.rule].theme) assert.equal(e.theme, RU[e.rule].theme); assert(AC.isEvent(e.mode, e.rule, d) && !AC.isEvent('boss', e.rule, d) && !AC.isEvent(e.mode, '', d) && !AC.isEvent(e.mode, undefined, d)); }
  return N + ' Events, heute „' + AC.eventOf(AC.dayOf()).name + '“';
});

test('Truhe fürs Event: einmal am Tag, auch über Mitternacht, nur wenn alles passt', () => {
  const d = 20817, e = AC.eventOf(d), res = (o = {}) => Object.assign({ mode: e.mode, rule: e.rule, winTeam: 0, units: [...Array(6)].map((_, i) => ({ id: i, team: i % 2, rank: i + 1 })) }, o), ich = { id: 0, team: 0, rank: 1 };
  assert.notEqual(e.mode, 'showdown'); let P = {};
  assert(!AC.eventWin(P, res({ winTeam: 1 }), ich, d) && !AC.eventWin(P, res({ rule: undefined }), ich, d) && !AC.eventWin(P, res({ mode: 'boss' }), ich, d) && !AC.eventWin(P, res(), ich, d + 1) && !P.ev, 'verloren, ohne Regel, falscher Modus, falscher Tag');
  assert(AC.eventWin(P, res(), ich, d) && P.ev.d === d && P.ev.n === 1 && AC.eventDone(P, d) && !AC.eventDone(P, d + 1)); assert(!AC.eventWin(P, res(), ich, d), 'zweites Mal am selben Tag');
  const f = AC.eventOf(d + 1); assert(AC.eventWin(P, res({ mode: f.mode, rule: f.rule }), ich, d + 1) && P.ev.n === 2, 'am nächsten Tag wieder');
  // Showdown: Erster oder Zweiter. Zu dritt oder zu zweit nur der Erste
  const s = [...Array(20)].map((_, i) => AC.eventOf(d + i)).find(x => x.mode === 'showdown'), sd = (rank, n) => AC.eventWin({}, { mode: 'showdown', rule: s.rule, winTeam: -1, units: Array(n).fill({}) }, { id: 0, rank }, s.day);
  assert(sd(1, 6) && sd(2, 6) && !sd(3, 6) && sd(2, 4) && !sd(2, 3) && !sd(2, 2) && sd(1, 2)); assert(/Zweiter/.test(AC.eventGoal('showdown')) && /Gewinne/.test(AC.eventGoal('gems')));
  // Die Truhe selbst: mindestens Silber, und nur mit ev
  const kinds = new Set(); for (let i = 0; i < 400; i++) { const Q = { own: {}, trophies: 0, keys: 0, chests: [] }, m = { res: res(), me: { id: 0, team: 0, rank: 1, kills: 1 }, friends: 0, easy: 1 }, a = AC.roundGifts(Q, Object.assign({ ev: true }, m)), l = a.chests.filter(c => c.why === 'event'); assert.equal(l.length, 1); kinds.add(l[0].kind); assert(Q.chests.length >= 1); assert(!AC.roundGifts({ own: {}, trophies: 0, keys: 0, chests: [] }, m).chests.some(c => c.why === 'event')); }
  assert(!kinds.has('holz') && kinds.has('silber'), [...kinds].join()); return 'Truhen: ' + [...kinds].map(k => AC.CHESTS[k].name).join(', ');
});

test('Spielstand: Regel und Event ziehen mit um, Unsinn fliegt raus', () => {
  const c = o => AC.cleanProfile(Object.assign({ id: AC.newId(), name: 'Kim', own: {}, st: AC.newStats(), trophies: 10, coins: 5 }, o));
  for (const r of ['', '*', ...RK]) assert.equal(c({ rule: r }).rule, r); for (const r of ['quatsch', 5, null, {}, '__proto__', 'toString']) assert.equal(c({ rule: r }).rule, '', String(r));
  assert.deepEqual(c({ ev: { d: 20817, n: 3 } }).ev, { d: 20817, n: 3 }); for (const e of [null, 7, 'x', { d: -4 }, { d: 'a', n: 2 }]) assert(!c({ ev: e }).ev || c({ ev: e }).ev.d > 0, JSON.stringify(e));
  const m = AC.mergeProfile(c({ ev: { d: 20817, n: 3 }, rule: 'eis' }), c({ ev: { d: 20816, n: 2 }, rule: 'turbo' })), M = m.P || m; assert.deepEqual(M.ev, { d: 20817, n: 5 }, 'zusammengelegt');
  const neu = AC.afterMove(c({ ev: { d: 20817, n: 3 }, rule: 'eis' })); assert(neu.ev.d === 20817 && !neu.ev.n, 'Das alte Gerät bekommt am selben Tag keine zweite Truhe'); assert.equal(neu.rule, 'eis');
});

console.log(fail ? `\n${fail} Fehler` : '\nRegeln ok'); process.exit(fail ? 1 : 0);
