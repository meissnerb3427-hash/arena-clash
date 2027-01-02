// Hilfen für touch.mjs und smoke.mjs.
// pfeile: Pfeile am Rand (Gegner, Mitspieler, Ball, Zone) liegen nie auf der eigenen Figur samt Name und Leben, nie auf einer Anzeige und nie aufeinander.
// Stellt die eigene Figur an sieben Stellen der Karte, alle anderen ringsum außer Sicht, und vergleicht das Bild mit und ohne Pfeile.
export const PFEILMODI = ['showdown', 'gems', 'bounty', 'ball', 'zone', 'boss'];
export const pfeile = (pg, mode) => pg.evaluate(m => {
  __ac.setP({ mode: m, sel: 'nova', world: 'meadow', special: 0 }); __ac.startOffline(); __ac.step(60 * 6);
  const { renderer: R, cam: c, fx, ui } = __ac, S = __ac.S, v = S.view, me = S.me, W = innerWidth, H = innerHeight, d = R.dpr, mw = v.MW * 48, mh = v.MH * 48, aus = { n: 0, soll: 0, min: 1e9, rand: 0, bad: [], frueher: 0 };
  const andere = v.units.filter(u => u !== me && u.npc !== 1); S.paused = true; v.visibleTo = () => true; Object.assign(ui, { banner: null }); const takt = AC.figTakt; AC.figTakt = () => takt(100);
  const uhr = performance.now, zufall = Math.random, halt = () => { const t = uhr.call(performance); performance.now = () => t; Math.random = () => .5; }, weiter = () => { performance.now = uhr; Math.random = zufall; };   // halt: Uhr und Zufall stehen, zwei Bilder unterscheiden sich dann nur durch die Pfeile
  const bild = () => { __ac.step(0); __ac.step(0); return R.g.getImageData(0, 0, Math.round(W * d), Math.round(H * d)); };
  const anders = (p, q, [x0, y0, x1, y1]) => { let n = 0; for (let y = Math.max(0, Math.round(y0 * d)); y < Math.min(p.height, y1 * d); y++) for (let x = Math.max(0, Math.round(x0 * d)); x < Math.min(p.width, x1 * d); x++) { const i = (y * p.width + x) * 4; if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 60) n++; } return n; };
  const weg = { x: -999, y: -999, zx: -999, zy: -999 }, alt = (k, x, y) => ({ x, y, zx: x, zy: y });   // alt: So war es bis v5.3.3, ohne auszuweichen
  [[.5, .5], [.5, 0], [.5, 1], [0, .5], [1, .5], [0, 0], [1, 1]].forEach(([fx0, fy0], i) => {
    me.alive = true; me.hp = me.maxHp; me.x = 72 + (mw - 144) * fx0; me.y = 72 + (mh - 144) * fy0;
    const ring = () => { let j = 0; for (const u of andere) { const a = i * .5 + j++ / andere.length * Math.PI * 2; u.alive = true; u._emo = undefined; u.x = me.x + Math.cos(a) * 1150; u.y = me.y + Math.sin(a) * 900; } if (v.ball) { v.ball.x = me.x - 60 + i * 20; v.ball.y = me.y - 1100; } if (v.hold) { v.hold.next = 0; v.hold.x = me.x + 40 - i * 15; v.hold.y = me.y - 1000; } };
    for (let k = 0; k < 6; k++) { ring(); S.paused = false; const x = me.x, y = me.y; me.hp = me.maxHp; __ac.step(15); me.x = x; me.y = y; S.paused = true; } ring(); me.alive = true; me.hp = me.maxHp;
    const s = c.scale, x = (me.x - c.x) * s + W / 2, y = (me.y - c.y) * s + H / 2, name = [x - 46 * s, y - (74 + AC.hoch(me)) * s, x + 46 * s, y + 14 * s];
    fx.texts = []; fx.parts = []; fx.rings = []; fx.hurtDirs = []; fx.text(me.x, me.y - 84 - AC.hoch(me), 'SUPER BEREIT!', '#ffd23f', true, 'st' + me.id);
    for (let k = 0; k < 8; k++) __ac.step(0); halt(); R.pf.clear(); R.platz = () => weg; const ohne = bild(); delete R.platz; const mit = bild(), P = [...R.pf.values()].map(p => [p.zx, p.zy]);
    const da = u => { const e = (u.r || 20) * s * .6, a = (u.x - c.x) * s + W / 2, b = (u.y - c.y) * s + H / 2; return a > -e && a < W + e && b > -e && b < H + e; };
    aus.n += P.length; aus.soll += andere.filter(u => !da(u)).length + (v.ball ? 1 : 0) + (v.hold ? 1 : 0);
    P.forEach((p, a) => { if (p[0] < 20 || p[1] < 20 || p[0] > W - 20 || p[1] > H - 20) aus.rand++; for (let b = a + 1; b < P.length; b++) aus.min = Math.min(aus.min, Math.max(Math.abs(p[0] - P[b][0]), Math.abs(p[1] - P[b][1]))); });
    if (!anders(ohne, mit, [0, 0, W, H])) aus.bad.push(i + ': kein Pfeil zu sehen');
    const q = anders(ohne, mit, name); if (q > 12) aus.bad.push(i + ': auf der eigenen Figur ' + q);
    for (const k of R.weg) { const n = anders(ohne, mit, k); if (n > 12) aus.bad.push(i + ': auf einer Anzeige ' + n + ' bei ' + k.map(Math.round)); }
    R.platz = alt; aus.frueher = Math.max(aus.frueher, anders(ohne, bild(), name)); delete R.platz; weiter(); });
  AC.figTakt = takt; delete v.visibleTo; S.paused = false; aus.ok = aus.n === aus.soll && aus.n > 7 && aus.min >= 23 && !aus.rand && !aus.bad.length && (m !== 'zone' || aus.frueher > 60); aus.min = Math.round(aus.min); return aus; }, mode);
// bosskamera: Steht König Groll weit über oder unter der eigenen Figur, sind beide ganz zu sehen: seine Krone unter der Leiste oben, die eigene Figur über dem Tipp unten. 528: so weit sind sie am Anfang auseinander. Dann dürfen auf kleinen Handys die Spitzen der Krone verdeckt sein, das Gesicht nie.
export const bosskamera = pg => pg.evaluate(() => {
  const aus = { bad: [] }, { renderer: R, cam: c, ui } = __ac; __ac.setP({ mode: 'boss', sel: 'nova', world: 'meadow', special: 0 }); __ac.lvl = 4; __ac.startOffline(); __ac.step(60 * 4); const S = __ac.S, v = S.view, B = v.boss, b = B.u, me = S.me, fx = __ac.fx;   // jede Runde hat ihr eigenes fx
  for (const [n, dy] of [['ganz oben', 528], ['oben', 330], ['unten', -330]]) for (const tipp of ['', 'Lock ihn gegen eine Mauer: Dann ist er betäubt!']) {
    const T = tipp ? { text: tipp, life: 3, max: 4 } : null; Object.defineProperty(fx, 'tip', { configurable: true, get: () => T, set() {} });
    for (let k = 0; k < 220; k++) { b.x = v.MW * 24; b.y = v.MH * 24 - dy / 2; me.x = b.x - 60; me.y = b.y + dy; me.hp = me.maxHp; me.alive = true; Object.assign(B, { st: 'rest', t: .3, dur: 9 }); ui.hint = false; if (T) T.life = 3; __ac.step(1); }
    const H = innerHeight, y = q => (q - c.y) * c.scale + H / 2, leiste = R.oben[0][1], krone = y(b.y - 84), gesicht = y(b.y - 30), sohle = y(b.y + 40), ich = y(me.y + 14), ihm = y(me.y - 60), ende = H - (tipp ? ui.tipH + 6 : 6), wo = `Boss ${n}${tipp ? ' mit Tipp' : ''}: `;
    aus[n + (tipp ? '+' : '')] = [krone - leiste, H - sohle, ende - ich].map(Math.round);
    if (gesicht < leiste) aus.bad.push(wo + 'Gesicht hinter der Leiste ' + Math.round(gesicht - leiste)); if (krone < leiste - (dy > 500 ? tipp ? 30 : 10 : 4)) aus.bad.push(wo + 'Krone hinter der Leiste ' + Math.round(krone - leiste)); if (sohle > H) aus.bad.push(wo + 'Füße vom Boss unter dem Rand'); if (ich > ende) aus.bad.push(wo + 'eigene Figur zu tief ' + Math.round(ich - ende)); if (ihm < 0) aus.bad.push(wo + 'eigene Figur zu hoch');
  }
  // Steht er an einer Seitenwand, liegt er nicht unter dem Super- oder Trick-Knopf und ragt nicht aus dem Bild. Die eigene Figur bleibt dabei sichtbar
  Object.defineProperty(fx, 'tip', { configurable: true, get: () => null, set() {} }); const W = innerWidth, H = innerHeight;
  for (const [n, bx, by, mx, my] of [['rechts', 1, .5, -330, 40], ['rechts unten', 1, 1, -260, -60], ['rechts oben', 1, 0, -240, 240], ['links', 0, .5, 300, 60], ['links unten', 0, 1, 260, -90], ['unterer Rand', .5, 1, 60, -300]]) {
    for (let k = 0; k < 260; k++) { b.x = 96 + bx * (v.MW * 48 - 192); b.y = 96 + by * (v.MH * 48 - 192); me.x = b.x + mx; me.y = b.y + my; me.hp = me.maxHp; me.alive = true; Object.assign(B, { st: 'rest', t: .3, dur: 9 }); ui.hint = false; __ac.step(1); }
    const X = q => (q - c.x) * c.scale + W / 2, Y = q => (q - c.y) * c.scale + H / 2, wo = `Boss ${n}: `; let weg = 0, alle = 0;
    for (let a = -48; a <= 48; a += 8) for (let d = -76; d <= 36; d += 8) { alle++; const x = X(b.x + a), y = Y(b.y + d); if (x < 0 || x > W || y < 0 || y > H || [ui.superBtn, ui.trickBtn].some(q => Math.hypot(x - q.x, y - q.y) < q.r)) weg++; }
    aus[n] = Math.round(100 * weg / alle); if (weg / alle > .04) aus.bad.push(wo + Math.round(100 * weg / alle) + ' % verdeckt oder abgeschnitten'); const ex = X(me.x), ey = Y(me.y); if (ex < 24 || ex > W - 24 || ey < 60 || ey > H - 10) aus.bad.push(wo + 'eigene Figur am Rand ' + Math.round(ex) + '/' + Math.round(ey));
  }
  delete fx.tip; fx.tip = null; aus.ok = !aus.bad.length; return aus; });
