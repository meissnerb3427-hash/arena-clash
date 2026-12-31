/* Figuren (figures.js) in Node prüfen: Jeder Brawler hat einen eigenen Körper, zeichnet sich in jeder Lage und jedem Look ohne Fehler und bleibt in seinem Zwischenbild.
   Und der Ur-Look: Er muss für immer genau so aussehen wie die runden Figuren aus Version 5.0. Dafür schreibt ein Stift mit, was gezeichnet wird. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert'), R = path.join(__dirname, '..'), ok = m => console.log('ok  ' + m);
globalThis.window = globalThis;

/* ----- Stift: tut so, als wäre er eine Zeichenfläche. log = alle Befehle, box = wie weit gezeichnet wurde, bad = kaputte Zahlen und Farben */
const FARBE = /^(#[0-9a-f]{3,8}|rgba?\([-\d.,e\s]+\)|transparent|white|black)$/i;
function stift(mit) {
  let m = [1, 0, 0, 1, 0, 0], clip = 0, pts = []; const st = [], S = { log: [], box: [1e9, 1e9, -1e9, -1e9], bad: [], n: 0 };
  const mal = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const p = (x, y) => pts.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]), eck = (x, y, w, h) => { p(x, y); p(x + w, y); p(x, y + h); p(x + w, y + h); }, rund = (x, y, a, b) => { for (let i = 0; i < 16; i++) p(x + Math.cos(i * Math.PI / 8) * a, y + Math.sin(i * Math.PI / 8) * b); };
  const da = () => { if (!clip) for (const [x, y] of pts) { S.box[0] = Math.min(S.box[0], x); S.box[1] = Math.min(S.box[1], y); S.box[2] = Math.max(S.box[2], x); S.box[3] = Math.max(S.box[3], y); } };
  const verlauf = () => ({ addColorStop(k, c) { if (!(k >= 0 && k <= 1) || !FARBE.test(c)) S.bad.push('Verlauf ' + k + ' ' + c); if (mit) S.log.push('stop ' + k + ' ' + c); } });
  const M = {
    save() { st.push([m, clip, W.globalAlpha]); }, restore() { const s = st.pop(); if (!s) { S.bad.push('restore ohne save'); return; } [m, clip, W.globalAlpha] = s; }, translate(x, y) { m = mal(m, [1, 0, 0, 1, x, y]); }, scale(x, y) { m = mal(m, [x, 0, 0, y, 0, 0]); }, rotate(a) { const c = Math.cos(a), s = Math.sin(a); m = mal(m, [c, s, -s, c, 0, 0]); },
    transform(...a) { m = mal(m, a); }, setTransform(...a) { m = a; }, getTransform() { return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; },
    beginPath() { pts = []; }, closePath() { }, moveTo: p, lineTo: p, quadraticCurveTo(a, b, x, y) { p((a + x) / 2, (b + y) / 2); p(x, y); }, bezierCurveTo(a, b, c, d, x, y) { p(x, y); }, arcTo(a, b) { p(a, b); }, arc(x, y, r) { if (r < 0) S.bad.push('arc r=' + r); rund(x, y, r, r); }, ellipse(x, y, a, b) { if (a < 0 || b < 0) S.bad.push('ellipse ' + a + ' ' + b); rund(x, y, Math.max(a, b), Math.max(a, b)); }, rect: eck, roundRect: eck,
    fill: da, stroke: da, clip() { clip = 1; }, fillRect(...a) { const q = pts; pts = []; eck(...a); da(); pts = q; }, strokeRect(...a) { M.fillRect(...a); }, clearRect() { }, drawImage() { S.n++; }, fillText() { }, strokeText() { }, setLineDash() { }, measureText: () => ({ width: 10 }), createLinearGradient: verlauf, createRadialGradient: verlauf, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
  };
  const W = { globalAlpha: 1, S }, rn = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 + 0 : typeof v === 'object' || typeof v === 'function' ? '*' : v;
  return new Proxy(W, {
    get(_, k) { if (!(k in M)) return W[k]; return (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) S.bad.push(k + '(' + a.join() + ')'); if (mit) S.log.push(k + ' ' + a.map(rn).join(' ')); return M[k](...a); }; },
    set(_, k, v) { if ((k === 'fillStyle' || k === 'strokeStyle') && (typeof v === 'string' ? !FARBE.test(v) : !v)) S.bad.push(k + ' ' + v); if (typeof v === 'number' && !Number.isFinite(v)) S.bad.push(k + ' ' + v); if (mit) S.log.push(k + '=' + rn(v)); W[k] = v; return true; }
  });
}
let flaechen = 0; globalThis.document = { createElement: () => { const g = stift(); flaechen++; return { width: 0, height: 0, getContext: () => g }; } };
for (const f of ['data', 'rewards', 'progress', 'figures', 'render']) require(path.join(R, f + '.js'));
const AC = globalThis.AC, KEYS = AC.BRAWLER_KEYS;

/* ----- Namen und Körper: 22 verschiedene */
assert.strictEqual(new Set(KEYS.map(k => AC.BRAWLERS[k].name)).size, 22, 'jeder Name kommt nur einmal vor'); for (const k of KEYS) { const f = AC.FIG[k]; assert(f && f.bau && f.kopf && f.m.h > 0, k + ' hat keinen eigenen Körper'); assert(AC.koerper(k, 0) && AC.koerper(k, 6) && !AC.koerper(k, AC.SKIN_UR), k); }
assert.strictEqual(new Set(KEYS.map(k => String(AC.FIG[k].bau))).size, 22, 'zwei Brawler haben denselben Körper'); for (const k of ['puppe', 'groll', 'kiesel']) assert(!AC.koerper(k, 0), k + ' zeichnet sich wie bisher'); ok('22 Namen, 22 eigene Körper');

/* ----- Jede Lage, jede Richtung, jeder Look: keine kaputten Zahlen, und alles passt in das Zwischenbild (sonst wäre eine Angel oder ein Hut abgeschnitten) */
const LAGEN = [{ mv: 0 }, { mv: 1, walk: 1.2 }, { mv: 1, walk: 4 }, { atk: 1 }, { atk: .6 }, { atk: .2 }, { hurt: 1 }, { dead: 1 }, { sad: 1 }, { cheer: 1 }, { cheer: .5, mv: 1, walk: 2 }, { noWeapon: 1 }, { flash: 1 }, { emo: 'laugh', noWeapon: 1 }, { emo: 'cry', noWeapon: 1 }, { emo: 'love' }, { emo: 'angry' }];
let bilder = 0; const weit = [1e9, 1e9, -1e9, -1e9], wer = ['', '', '', '']; const [BX, BY, BW, BH] = AC.FIGBOX, L0 = 3 - BX, T0 = 3 - BY, R0 = BW - BX - 3, B0 = BH - BY - 3;   // 3 Punkte Rand für den Umriss
for (const low of [false, true]) { AC.lowFx = low; for (const k of KEYS) for (let skin = 0; skin < 7; skin++) for (const [i, o] of LAGEN.entries()) for (let d = 0; d < 6; d++) {
  const g = stift(); AC.drawBrawler(g, k, d * 1.047 + i * .3, o.walk || 0, Object.assign({ mv: 0 }, o, { skin, t: 1.7 + i * .37 + d * 1.3, ga: d })); bilder++; const wo = k + ', Look ' + skin + ', ' + JSON.stringify(o) + ', Richtung ' + d;
  assert(!g.S.bad.length, wo + ': ' + g.S.bad.slice(0, 3).join(' | ')); g.S.box.forEach((v, j) => { if (j < 2 ? v < weit[j] : v > weit[j]) { weit[j] = v; wer[j] = wo; } }); } } AC.lowFx = false;
assert(weit[0] > L0 && weit[1] > T0 && weit[2] < R0 && weit[3] < B0, 'ragt aus dem Zwischenbild: ' + weit.map((v, j) => Math.round(v) + ' (' + wer[j] + ')').join(' · ')); ok(bilder + ' Lagen gezeichnet, alles heil. Reicht von ' + weit.slice(0, 2).map(Math.round) + ' bis ' + weit.slice(2).map(Math.round) + ', Platz ist von ' + [L0, T0] + ' bis ' + [R0, B0]);
for (const k of KEYS) for (let skin = 0; skin < 7; skin++) { const g = stift(); AC.drawBrawler(g, k, 1, 0, { t: 2, skin, kopf: 1, noWeapon: 1, emo: 'laugh' }); assert(!g.S.bad.length, k + ' Kopf: ' + g.S.bad[0]); assert(g.S.box[3] - g.S.box[1] > 12 && g.S.box[3] - g.S.box[1] < 75, k + ': Kopf ' + g.S.box); } ok('Köpfe für die Sprechblasen');

/* ----- Zwischenbild: Jede Figur wird höchstens so oft neu gemalt wie nötig */
{ const lg = {}, g = stift(), mal = (o, k = 'funke') => { const n = lg.t; AC.drawBrawler(g, k, 1, 0, Object.assign({ t: 1, mv: 0, lg, iv: 5 }, o)); return lg.t !== n; };
  assert(mal({}), 'erstes Bild'); lg.t = performance.now() / 1000; assert(!mal({}) && !mal({ t: 2 }), 'zu früh neu gemalt'); assert(mal({ atk: 1 }), 'ein Schuss muss sofort zu sehen sein'); lg.t = performance.now() / 1000; assert(mal({ skin: 2 }), 'anderer Look'); lg.t = performance.now() / 1000; assert(mal({}, 'rex'), 'andere Figur'); lg.t = performance.now() / 1000;
  assert(!mal({ alt: 1, atk: 1, t: 9 }, 'rex'), 'Spiegelbild malt nicht neu'); lg.t = performance.now() / 1000 - 6; AC.figTakt(1e6); assert(mal({}, 'rex'), 'nach Ablauf neu');
  // Je Bild sind höchstens zwei turnusmäßig dran, die eigene Figur immer. Wer zu lange wartet, kommt trotzdem dran
  const L = [0, 1, 2, 3, 4].map(() => ({})), alle = (alter, o) => { const n = performance.now() / 1000; L.forEach(l => { if (l.t) l.t = n - alter; }); return L.filter(l => { const v = l.t; AC.drawBrawler(g, 'rex', 1, 0, Object.assign({ t: 1, mv: 0, lg: l, iv: 5 }, o)); return l.t !== v; }).length; };
  assert.strictEqual(alle(0), 5, 'neue Figuren sofort'); AC.figTakt(1e6); assert.strictEqual(alle(.2, { iv: .1 }), 2, 'zwei je Bild'); assert.strictEqual(alle(.2, { iv: .1 }), 0, 'mehr nicht'); assert.strictEqual(alle(.2, { iv: .1, ich: 1 }), 5, 'die eigene geht vor'); assert.strictEqual(alle(.5, { iv: .1 }), 5, 'überfällige alle');
  // Langsames Gerät: Ist die Zeit aufgebraucht, warten erst die anderen, dann auch die eigene. Schießen und Treffer sieht man trotzdem sofort
  AC.figTakt(-1); assert.strictEqual(alle(.2, { iv: .1 }), 0, 'keine Zeit: andere warten'); AC.figTakt(-1); assert(alle(.2, { iv: .1, ich: 1 }) > 0, 'die eigene darf noch'); AC.figTakt(-12); assert.strictEqual(alle(.2, { iv: .1, ich: 1 }), 0, 'gar keine Zeit'); assert.strictEqual(alle(.01, { iv: .1, atk: 1 }), 5, 'Schuss sofort'); AC.figTakt(1e6);
  // Drehen: die eigene Figur schon bei kleinen, die anderen erst bei großen Winkeln
  { const l = {}, dreh = (a, o) => { l.t = performance.now() / 1000 - .05; const v = l.t; AC.drawBrawler(g, 'rex', a, 0, Object.assign({ t: 1, mv: 0, lg: l, iv: 5 }, o)); return l.t !== v; }; dreh(1); assert(!dreh(1.1), 'kleine Drehung'); assert(dreh(1.1, { ich: 1 }), 'eigene kleine Drehung'); assert(dreh(1.5), 'große Drehung'); } const n0 = g.S.n; g.globalAlpha = .5; AC.drawBrawler(g, 'rex', 1, 0, { t: 1, mv: 0 }); assert.strictEqual(g.S.n, n0 + 1, 'Halb durchsichtig: erst ganz malen, dann auf einmal'); ok('Zwischenbild: ' + flaechen + ' Flächen, neu gemalt nur, wenn es nötig ist'); }

/* ----- Ur-Look eingefroren: Was der Stift mitschreibt, muss für immer gleich bleiben. Die Prüfsummen stammen aus Version 5.0.0, also NICHT anpassen, sondern den Zeichencode in Ruhe lassen */
const UR = { funke: 'deaf7006cefeb0b7', nova: '7baeaf9b3fc50f52', brocken: 'ec05d349c0a5bb6f', junkie: 'ad687a040481e5cb', flora: 'be7a01f14274b5ae', volt: 'ae7269dc580add52', gummi: '19564d044dfca1db', glut: 'ff8472df5338d596', mira: 'e5454913a9eebcff', frost: '73dcb143019a36ab', wirbel: '4e8d05272581ee46', rex: '9dee1f5840fb7aa3', schatten: '4546820578651024', bumm: '54529f4c877db6f3', bollwerk: '335d18094b7a2b0a', stachel: '69bb8137aba628e4', hein: '794c3c33e3c546ee', buddel: 'e74f1b7ce6e9d309', kiwi: '700288287adc9e67', buh: '0c5ee0e6d025ab77', kasimir: '115b5d972f0114a2', plopp: '1e1bbb397ccf68db' }, neu = {};
for (const k of KEYS) { const g = stift(true); for (const o of LAGEN) for (let d = 0; d < 6; d++) AC.drawBrawler(g, k, d * 1.047, o.walk || 0, Object.assign({ mv: 0, t: 1.7 + d }, o, { skin: AC.SKIN_UR || 0, cheer: undefined })); assert(!g.S.bad.length && g.S.log.length > 4000, k + ' ' + g.S.log.length); neu[k] = crypto.createHash('sha256').update(g.S.log.join('\n')).digest('hex').slice(0, 16); }
for (const k of KEYS) assert.strictEqual(neu[k], UR[k], 'Ur-' + AC.SKINS[k][AC.SKIN_UR - 1].name + ' sieht nicht mehr aus wie in Version 5.0'); ok('Ur-Look: alle 22 Figuren wie in Version 5.0, ' + LAGEN.length * 6 + ' Lagen je Figur');
console.log('Figuren ok');
