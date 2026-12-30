// Karten-Baukasten (maps.js): Code zum Teilen, Regeln beim Bauen, und ob aus jeder noch so wilden Karte eine faire, spielbare Arena wird.
// Aufruf: node tests/maps.cjs      SAAT=7 nimmt andere Zufallszahlen
{ let s = +(process.env.SAAT || Math.floor(Date.now() / 864e5)) >>> 0; console.log('Saat ' + s); Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress', 'world', 'boss', 'special', 'trick', 'maps']) require('../' + f + '.js');
const AC = globalThis.AC, assert = require('assert'), T = AC.T, TI = AC.TILE, M = AC.MAP, K = AC.BRAWLER_KEYS, DT = 1 / 60, R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const MODES = AC.MODE_KEYS.filter(AC.mapFits), WORLDS = AC.THEME_KEYS; let fail = 0;
const test = (name, f) => { try { const s = f(); console.log('ok  ' + name + (s ? ': ' + s : '')); } catch (e) { fail++; console.error('FEHLER ' + name + ': ' + (e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
/* Zufallskarte: d = Dichte. Wild durcheinander, mit allem, was in dieser Welt geht */
const wild = (w = WORLDS[ri(0, 5)], d = R()) => { const m = AC.mapNew(w); m.f = ri(0, 1); for (let y = 1; y <= M.H; y++) for (let x = 1; x <= M.W; x++) if (R() < d) AC.mapPut(m, x, y, R() < .12 ? ri(4, 7) : ri(1, 3)); return m; };
const same = (a, b) => a.w === b.w && a.f === b.f && a.c.every((v, i) => v === b.c[i]);
const team = (bot = true) => [...Array(6)].map((_, i) => ({ name: 'B' + i, brawler: K[ri(0, K.length - 1)], team: i % 2, isBot: bot }));
const tile = p => [Math.floor(p.x / T), Math.floor(p.y / T)];

test('Code: hin und zurück ohne Verlust', () => {
  let min = 999, max = 0, sum = 0; const n = 1500;
  for (let i = 0; i < n; i++) { const m = wild(undefined, i % 3 ? R() * .5 : R()), c = AC.mapCode(m), z = AC.mapFrom(c); assert(z && same(m, z), 'Karte ' + i + ' ' + c); assert(/^[0-9A-Za-z]+$/.test(c)); min = Math.min(min, c.length); max = Math.max(max, c.length); sum += c.length; }
  for (const w of WORLDS) { const m = AC.mapNew(w); assert(same(m, AC.mapFrom(AC.mapCode(m))), 'leere Karte ' + w); }
  assert(max <= 160); return n + ' Karten, ' + min + ' bis ' + max + ' Zeichen, im Schnitt ' + Math.round(sum / n);
});

test('Kaputte Codes werden erkannt', () => {
  let n = 0, durch = 0; const AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  for (let i = 0; i < 400; i++) {
    const c = AC.mapCode(wild(undefined, .4)), j = ri(0, c.length - 1), k = AB[ri(0, 61)];
    for (const s of [c.slice(0, -1), c.slice(0, ri(20, c.length - 1)), c.slice(1), c + 'A', c.slice(0, j) + (k === c[j] ? (k === 'x' ? 'y' : 'x') : k) + c.slice(j + 1), c.slice(0, j) + c.slice(j + 1)]) { n++; if (AC.mapFrom(s)) durch++; }
  }
  assert(durch / n < .006, durch + ' von ' + n + ' kaputten gingen durch');
  for (let i = 0; i < 3000; i++) { const l = ri(0, 170); let s = ''; for (let j = 0; j < l; j++) s += AB[ri(0, 61)]; AC.mapFrom(s); }   // darf nur nicht abstürzen
  for (const x of [null, undefined, 5, {}, [], '', '0', 'ä'.repeat(30), '0'.repeat(40), 'z'.repeat(160), '1'.repeat(5000)]) assert.equal(AC.mapFrom(x), null);
  return n + ' geprüft, ' + durch + ' unbemerkt';
});

test('Link und Namen', () => {
  const c = AC.mapCode(wild('snow', .3)), a = AC.mapLink('https://example.org/spiel/?karte=' + c + '&name=' + encodeURIComponent('Bärenhöhle 2')); assert(a && a.c === c && a.n === 'Bärenhöhle 2', JSON.stringify(a));
  assert.deepEqual(AC.mapLink('Schau mal: ' + c + ' toll!'), { c, n: '' }); assert.deepEqual(AC.mapLink('Spiel mit mir!\nhttps://x.y/?a=1&karte=' + c), { c, n: '' });
  for (const s of ['', null, 'hallo', 'https://x.y/?karte=abc', 'https://x.y/?raum=ABCDE', '?karte=' + c.slice(0, -2) + '&name=x']) assert.equal(AC.mapLink(s), null);
  assert.equal(AC.mapLink('?karte=' + c + '&name=%E0%A4%A').n, '');   // kaputte Prozentzeichen
  assert.equal(AC.mapName('  <b>Zu  "langer" Name für eine Karte</b> '), 'bZu langer Name'); assert.equal(AC.mapName(null), ''); assert.equal([...AC.mapName('🦊'.repeat(30))].length, M.nameLen);
  const l = AC.cleanMaps([{ c, n: 'A' }, { c, n: 'doppelt' }, { c: 'quatsch', n: 'B' }, null, 7, { c: AC.mapCode(wild('night', .2)), n: '<<' }]); assert.deepEqual(l.map(m => m.n), ['A', 'Karte']); assert.deepEqual(AC.cleanMaps('x'), []);
});

test('Bauen: gesperrte Felder, Grenzen, Spiegelachse', () => {
  const m = AC.mapNew('meadow'); assert.equal(AC.mapPut(m, 7, 2, 1), -1, 'Startplatz'); assert.equal(AC.mapPut(m, 10, 16, 1), -1, 'Mitte'); assert.equal(AC.mapPut(m, 0, 5, 1), -1); assert.equal(AC.mapPut(m, 11, 5, 1), -1); assert.equal(AC.mapPut(m, 3, 17, 1), -1);
  assert.equal(AC.mapPut(m, 3, 8, 1), 1); assert.equal(AC.mapPut(m, 3, 8, 1), 0); assert.equal(AC.mapPut(m, 3, 8, 0), 1);
  for (let i = 0; i < M.max.jump; i++) assert.equal(AC.mapPut(m, 2 + i * 2, 8, 4), 1); assert.equal(AC.mapPut(m, 9, 9, 4), -2, 'zu viele Pilze'); assert.equal(AC.mapPut(m, 2, 8, 7), 1, 'drehen geht'); assert.equal(AC.mapPut(m, 2, 8, 1), 1); assert.equal(AC.mapPut(m, 9, 9, 4), 1, 'wieder Platz');
  { const a = AC.mapNew('meadow'); AC.mapPut(a, 10, 8, 4); assert.equal(a.c[M.at(10, 8)], 6, 'Mittelspalte: nur längs'); AC.mapPut(a, 4, 16, 7); assert.equal(a.c[M.at(4, 16)], 4, 'Mittelreihe: nur quer'); }
  { const a = AC.mapNew('night'); assert.equal(AC.mapPut(a, 10, 8, 4), -1); assert.equal(AC.mapPut(a, 4, 16, 4), -1); assert.equal(AC.mapPut(a, 3, 8, 4), 1); assert.equal(AC.mapPut(a, 5, 9, 4), 1); assert.equal(a.c[M.at(3, 8)], 0, 'das Tor zieht um'); }
  { const a = AC.mapNew('autumn'); assert.equal(AC.mapPut(a, 10, 8, 4), -1); assert.equal(AC.mapPut(a, 10, 8, 6), 1); assert.equal(AC.mapPut(a, 3, 16, 6), -1); assert.equal(AC.mapPut(a, 3, 16, 5), 1); }
  { const a = AC.mapNew('volcano'); assert.equal(AC.mapPut(a, 3, 8, 4), -1); assert.equal(AC.mapPut(a, 3, 8, 3), 1); AC.mapPut(a, 4, 8, 1); assert.equal(AC.mapWorld(a, 'desert'), 0); assert.equal(AC.mapPut(a, 5, 8, 4), 1); assert.equal(AC.mapWorld(a, 'snow'), 1, 'das Fass verschwindet'); assert.equal(a.c[M.at(4, 8)], 1, 'die Mauer bleibt'); }
});

/* Alles, was auf jeder Karte gelten muss, egal wie wild sie gebaut ist */
function check(w, id) {
  const W = w.MW, H = w.MH, at = (x, y) => w.map[y * W + x], g = t => t >= TI.wind ? 'w' : t; assert.equal(W, M.MW); assert.equal(H, M.MH);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = at(x, y); assert.equal(g(at(W - 1 - x, y)), g(v), id + ' links/rechts ' + x + ',' + y); assert.equal(g(at(x, H - 1 - y)), g(v), id + ' oben/unten ' + x + ',' + y);
    if (v >= TI.wind) { const d = AC.WIND_DIR[v - TI.wind], e = AC.WIND_DIR[at(W - 1 - x, H - 1 - y) - TI.wind]; assert(d[0] === -e[0] && d[1] === -e[1], id + ' Wind gegenüber'); }
    if (w.isBorder(x, y)) assert(v === 1 || w.mode === 'ball' && x >= AC.BALL.goalX0 && x <= AC.BALL.goalX1 && (y === 0 || y === H - 1) && v === w.bare, id + ' Rand offen');
  }
  // Von einem Startplatz kommt man zu Fuß überallhin, wo man stehen kann, auch ohne Pilze und Tore
  const s = tile(w.spawns[0][1]), L = w.links; w.links = null; w.mapVer++; const d = w.flow(s[0], s[1]); w.links = L; w.mapVer++;
  w.map.forEach((v, i) => assert(AC.solidMove(v) || v === TI.pad || v === TI.gate || d[i] >= 0, id + ' unerreichbar ' + i % W + ',' + (i / W | 0)));
  for (const p of w.spawns.flat()) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const [x, y] = tile(p); assert.equal(at(x + a, y + b), w.ru.ice ? TI.ice : 0, id + ' Startplatz'); }
  for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) assert.equal(at(10 + a, 16 + b), w.ru.ice ? TI.ice : 0, id + ' Mitte');
  if (w.mode === 'ball') for (let x = AC.BALL.goalX0; x <= AC.BALL.goalX1; x++) assert.equal(at(x, 0), w.ru.ice ? TI.ice : 0, id + ' Tor');
  if (w.mode === 'zone') for (const c of AC.ZONE.spots) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) assert.equal(at(c + a, 16 + b), w.ru.ice ? TI.ice : 0, id + ' Zone');
  for (const h of w.healSpots) assert(w.map[Math.floor(h.y / T) * W + Math.floor(h.x / T)] === (w.ru.ice ? TI.ice : 0), id + ' Heilpilz');
  const list = w.sp ? w.sp.list : []; let pads = 0; w.map.forEach(v => { if (v === TI.pad || v === TI.gate) pads++; }); assert.equal(list.length, pads, id + ' jeder Pilz und jedes Tor hat ein Ziel');
  for (const p of list) {
    const [x, y] = tile(p), [a, b] = tile({ x: p.lx, y: p.ly }), l = Math.hypot(a - x, b - y);
    if (w.sp.k === 'jump') { assert(l >= AC.SPX.jump.min && l <= AC.SPX.jump.max, id + ' Sprungweite ' + l); assert([0, 2].includes(at(a, b)), id + ' Landestelle'); assert(!w.spawns.flat().some(s => AC.dist(s.x, s.y, p.lx, p.ly) < T * 3.5), id + ' Landung am Startplatz'); }
    else assert.equal(at(a, b), TI.gate, id + ' Tor führt zu Tor');
    const q = list.find(o => o.x === W * T - p.x && o.y === H * T - p.y); assert(q && q.lx === W * T - p.lx && q.ly === H * T - p.ly, id + ' Ziel gegenüber gespiegelt');
  }
  if (w.sp && w.sp.k === 'keg') assert.equal(w.kegSpots.length, w.map.filter(v => v === TI.keg).length);
}

test('Aus jeder Karte wird eine faire Arena', () => {
  let n = 0, auf = 0; const voll = { leer: () => 0, 'alles Mauer': () => 1, 'alles Wasser': () => 3, 'alles Busch': () => 2, Schachbrett: (x, y) => (x + y) % 2, Streifen: (x, y) => y % 2, Säulen: x => x % 2, Ring: (x, y) => x === 1 || y === 6 || x === 7 ? 1 : 0, Besonderes: () => 4 };
  const alle = []; for (const w of WORLDS) for (const k in voll) { const m = AC.mapNew(w); for (let y = 1; y <= M.H; y++) for (let x = 1; x <= M.W; x++) { const v = voll[k](x, y); if (v) AC.mapPut(m, x, y, v); } alle.push([w + ' ' + k, m]); }
  for (let i = 0; i < 260; i++) alle.push(['wild ' + i, wild()]);
  for (const [id, m] of alle) for (const mode of MODES) {
    const code = AC.mapCode(m), w = new AC.World(mode, [], { map: code, mn: 'Test' }); check(w, id + '/' + mode + ' ' + code); n++; assert.equal(w.theme, m.w); assert.equal(w.mapName, 'Test');
    const z = new AC.World(mode, [], { map: m }); assert(w.map.every((v, i) => v === z.map[i]), id + ' jedes Mal dieselbe Karte');   // auch die geöffneten Stellen
    const soll = AC.mapPic(m, mode); if (soll.some((v, i) => v !== w.map[i])) auf++;
  }
  return n + ' Arenen, bei ' + auf + ' hat das Spiel etwas geöffnet';
});

test('Ohne eingemauerte Stellen bleibt alles genau so, wie es gebaut wurde', () => {
  let n = 0; for (let i = 0; i < 300; i++) { const o = new AC.World('gems', [], { special: false }), m = AC.mapOf(o), w = new AC.World('gems', [], { map: m }); n++;
    for (let y = 5; y <= 16; y++) for (let x = 1; x <= 10; x++) if (!M.lock(x, y)) assert.equal(w.map[y * M.MW + x], o.map[y * M.MW + x], 'Feld ' + x + ',' + y); }
  return n + ' ausgewürfelte Karten nachgebaut';
});

test('Spaßregeln auf eigenen Karten', () => {
  let n = 0; for (const rule of AC.RULE_KEYS) for (const th of WORLDS) { const m = wild(th, .3), w = new AC.World(MODES[n % 4], team(), { map: m, rule, lvl: 5 }); check(w, rule + '/' + th); for (let i = 0; i < 240; i++) { w.update(DT); w.events.length = w.tileChanges.length = 0; } n++; }
  return n + ' Paare';
});

test('Andere Modi und kaputte Codes: ganz normale Karte', () => {
  const c = AC.mapCode(wild('snow', .3)); for (const mode of ['showdown', 'boss']) { const w = new AC.World(mode, team().map((p, i) => ({ ...p, team: mode === 'boss' ? 0 : i })), { map: c, theme: 'desert' }); assert(!w.own && w.theme === 'desert'); }
  const w = new AC.World('gems', team(), { map: 'kaputt', theme: 'desert' }); assert(!w.own && w.theme === 'desert' && AC.MAP_THEMES.desert.maps.includes(w.mapName));
});

test('Ganze Runden: fertige und wilde Karten in jedem Modus', () => {
  const l = [...AC.MAPS.map(m => [m.n, m.c]), ...WORLDS.map(w => ['wild ' + w, AC.mapCode(wild(w, .3))])]; let n = 0, kills = 0, use = 0; const lahm = [];
  for (const [id, c] of l) for (const mode of MODES) {
    const w = new AC.World(mode, team(), { map: c, lvl: 6 }); let t = 0; const weg = w.units.map(() => 0), alt = w.units.map(u => [u.x, u.y]);
    while (!w.over && t < 400) { w.update(DT); t += DT; for (const e of w.events) if (e.k === 'hop' || e.k === 'gate' || e.k === 'fuse' || e.k === 'quake') use++; w.events.length = w.tileChanges.length = 0; w.units.forEach((u, i) => { weg[i] += Math.min(40, Math.hypot(u.x - alt[i][0], u.y - alt[i][1])); alt[i] = [u.x, u.y]; }); }
    assert(w.over, id + '/' + mode + ' endet nicht'); n++; kills += w.units.reduce((s, u) => s + u.kills, 0); if (Math.min(...weg) / t < 25) lahm.push(id + '/' + mode + ' ' + Math.round(Math.min(...weg) / t));
  }
  assert(kills / n > 5, 'kaum Kämpfe: ' + (kills / n).toFixed(1)); assert(lahm.length <= n * .06, 'Bots stehen herum: ' + lahm.join(', '));
  return n + ' Runden, ' + (kills / n).toFixed(1) + ' Abschüsse je Runde, Besonderes ' + use + '× benutzt' + (lahm.length ? ', wenig bewegt: ' + lahm.join(', ') : '');
});

console.log(fail ? fail + ' Fehler' : 'Karten ok'); process.exit(fail ? 1 : 0);
