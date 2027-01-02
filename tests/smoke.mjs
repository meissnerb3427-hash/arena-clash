// Browser-Test mit Playwright: Menü, alle 6 Modi offline (dabei jede Welt mit ihrer Besonderheit), Multiplayer (Torjagd mit Sprungpilz, Zonenkampf mit Mondtor, Bosskampf) mit je zwei Tabs (?local=1).
// Einmalig: npm install && npx playwright install chromium
// Aufruf:  npm run smoke     (Screenshots landen in test-output/)
import { chromium } from 'playwright';
import { pfeile, bosskamera, PFEILMODI } from './pfeile.mjs';
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const start = require('./serve.cjs');
const PORT = 8765, URL = `http://localhost:${PORT}/index.html`;
fs.mkdirSync('test-output', { recursive: true });
const srv = await start(PORT);
const browser = await chromium.launch();
const errors = [];
const watch = (pg, n) => { pg.on('pageerror', e => errors.push(n + ': ' + e.message)); };
try {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(pg, 'offline');
  await pg.goto(URL); await pg.waitForTimeout(600);
  await pg.screenshot({ path: 'test-output/menu.png' });
  const alle = p => p.evaluate(() => window.__ac.setP({ own: Object.fromEntries(AC.BRAWLER_KEYS.map(k => [k, 1])) })); await alle(pg);
  for (const [mode, br, th, sp] of [['showdown', 'plopp', 'desert', 'keg'], ['gems', 'kiwi', 'night', 'gate'], ['bounty', 'kasimir', 'volcano', 'fire'], ['ball', 'hein', 'snow', 'ice'], ['zone', 'buddel', 'autumn', 'wind'], ['gems', 'junkie', 'meadow', 'jump'], ['boss', 'buh', 'desert', undefined]]) {
    await pg.evaluate(([m, b, t]) => { window.__ac.setP({ mode: m, sel: b, world: t }); window.__ac.startOffline(); }, [mode, br, th]);
    const k = await pg.evaluate(() => { const v = window.__ac.S.view; if (v.fire) v.fire.t = 6; if (v.kegSpots) v.lightKeg(v.kegSpots[0].i, window.__ac.S.me); return v.sp ? v.sp.k : undefined; }); if (k !== sp) throw new Error(mode + '/' + th + ': falsche Besonderheit ' + k);
    await pg.mouse.move(900, 300);
    await pg.evaluate(() => window.__ac.step(60 * 10));
    await pg.screenshot({ path: `test-output/${mode}${th === 'meadow' ? '-wiese' : ''}.png` });
    console.log('Offline', mode, th, 'ok');
  }
  // Was über den Figuren steht (SUPER!, Name des Tricks, Schaden, Namen, Lebensbalken, Sprechblasen), liegt nie hinter der Anzeige oben: Mit und ohne sieht sie gleich aus, etwas tiefer ist es da
  for (const [b, h] of [[1280, 720], [667, 375], [390, 844]]) { await pg.setViewportSize({ width: b, height: h }); await pg.waitForTimeout(150);
    for (const mode of ['showdown', 'gems', 'bounty', 'ball', 'zone', 'boss']) {
      const r = await pg.evaluate(m => { __ac.setP({ mode: m, sel: 'nova', world: 'meadow' }); __ac.startOffline(); __ac.step(60 * 6); const takt = AC.figTakt; AC.figTakt = () => takt(100); for (let i = 0; i < 70; i++) __ac.step(0);   // erst alles zur Ruhe kommen lassen (Figuren fertig malen, Büsche, Lebensbalken vom Boss)
        const uhr = performance.now(); performance.now = () => uhr;   // die Uhr steht: Sonst bewegt sich hinter der halb durchsichtigen Anzeige die Karte selbst (Pilze, Zonen), je langsamer der Rechner, desto mehr
        const { renderer: R, cam, fx } = __ac, O = R.oben, d = R.dpr, W = innerWidth, alt = fx.texts; if (!O || !O.length) return { ohne: 1 };   // O: Kästen [halbe Breite, Unterkante], erst die Anzeige, dann die Zeile darunter
        const b = Math.max(...O.map(q => q[0])), tief = Math.max(...O.map(q => q[1]));
        const bild = () => R.g.getImageData(Math.round((W / 2 - b) * d), 0, Math.round(b * 2 * d), Math.round((tief + 70) * d)), zahl = (p, q, w, y0, y1) => { let n = 0; for (let y = Math.round(y0 * d); y < Math.round(y1 * d); y++) for (let x = Math.round((b - w) * d); x < Math.min(p.width, Math.round((b + w) * d)); x++) { const i = (y * p.width + x) * 4; if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 60) n++; } return n; };
        const hinten = (p, q) => Math.max(...O.map(([w, u]) => zahl(p, q, w, 0, u))), unten = (p, q) => zahl(p, q, b, tief, tief + 70);   // wie viele Punkte sich hinter der Anzeige ändern und wie viele darunter
        const einmal = (y, txt) => { fx.texts = []; __ac.step(0); const leer = bild(); fx.texts = [{ x: cam.x, y: cam.y + (y - innerHeight / 2) / cam.scale, dx: 0, txt, color: '#3ff', life: 1, big: false, age: .5, pop: 0 }]; __ac.step(0); return (y > tief ? unten : hinten)(leer, bild()); };
        const bei = (y, txt) => Math.min(einmal(y, txt), einmal(y, txt), einmal(y, txt));   // das kleinste von dreien: Zwischendurch ändert sich auch einmal etwas anderes, zum Beispiel der Lebensbalken vom Boss
        const v = __ac.S.view, u = v.units.find(q => q !== __ac.S.me && q.alive && !q.npc), wo = [u.x, u.y]; v.visibleTo = () => true; u.sup = 0;   // eine Figur dorthin stellen: einmal mit, einmal ohne Balken (drawBars) oder Sprechblase (drawBubble)
        const eins = (f, y, was, x = 0) => { u.x = cam.x + x / cam.scale; u.y = cam.y + (y - innerHeight / 2) / cam.scale + 50 + AC.hoch(u); if (f === 'drawBubble') { u._emo = 0; u._emoT = performance.now() / 1000 - .5; } else u._emo = undefined; fx.texts = []; const echt = R[f]; R[f] = function (g, q, ...r) { if (q !== u) echt.call(this, g, q, ...r); }; __ac.step(0); const leer = bild(); delete R[f]; __ac.step(0); return was(leer, bild()); }, teil = (f, y, was = hinten, x = 0) => Math.min(eins(f, y, was, x), eins(f, y, was, x), eins(f, y, was, x));
        const probe = () => ({ weg: [20, 34, 48, tief].flatMap(y => [bei(y, 'STERNSCHNUPPE!'), bei(y, 1234)]), da: bei(tief + 48, 'STERNSCHNUPPE!'), balken: [20, 34, 48, tief].map(y => teil('drawBars', y)), balkenDa: teil('drawBars', tief + 40, unten), blase: [20, 48, tief + 30].map(y => teil('drawBubble', y)), blaseDa: teil('drawBubble', 20, unten) }), aus = probe();
        if (O[1] && O[1][0] + 45 * cam.scale < O[0][0]) aus.neben = teil('drawBars', O[0][1] + 34, (p, q) => zahl(p, q, b, O[0][1], tief + 70), O[1][0] + 45 * cam.scale);   // neben der Zeile ist Platz: Dort bleiben Name und Balken zu sehen
        if (m === 'zone') { Object.defineProperty(R, 'oben', { get: () => [], set() {}, configurable: true }); const p = probe(); aus.frueher = [...p.weg, ...p.balken.slice(0, 3), ...p.blase.slice(0, 2)]; delete R.oben; }   // Gegenprobe: ohne das Verblassen muss die Prüfung anschlagen
        fx.texts = alt; AC.figTakt = takt; delete performance.now; delete v.visibleTo; u._emo = undefined; [u.x, u.y] = wo; return aus; }, mode);
      if (process.env.LOG) console.log(b, h, mode, JSON.stringify(r)); if (r.ohne || [...r.weg, ...r.balken, ...r.blase].some(n => n > 20) || Math.min(r.da, r.balkenDa * 2, r.blaseDa, r.neben === undefined ? 300 : r.neben * 2) < 300 || r.frueher && r.frueher.some(n => n < 40)) throw new Error(`${b}×${h} ${mode}: Etwas liegt hinter der Anzeige oben oder fehlt darunter ${JSON.stringify(r)}`); } }
  console.log('Texte, Namen, Balken und Sprechblasen bleiben aus der Anzeige oben heraus: ok');
  // Abschussliste oben rechts: Steht eine Figur oder ein Text hinter einer Zeile, wird sie durchsichtig, sonst ist beides unlesbar. Ist der Platz frei, ist sie wieder ganz da
  for (const [b, h] of [[1280, 720], [667, 375], [390, 844]]) { await pg.setViewportSize({ width: b, height: h }); await pg.waitForTimeout(150);
    const r = await pg.evaluate(() => { __ac.setP({ mode: 'bounty', sel: 'nova', world: 'meadow' }); __ac.startOffline(); __ac.step(60 * 4);
      const { renderer: R, cam, fx } = __ac, v = __ac.S.view, me = __ac.S.me, alle = v.units.filter(q => q !== me), u = alle[0]; v.visibleTo = () => true; let uhr = performance.now(); performance.now = () => uhr;
      const lauf = () => { for (let i = 0; i < 60; i++) { uhr += 16; __ac.step(0); } return Math.round(Math.min(...fx.feed.slice(0, 1).map(f => f.z)) * 100); };
      const weg = () => alle.forEach((q, i) => { q.alive = true; q.x = cam.x; q.y = cam.y + innerHeight / cam.scale / 2 + 300 + 60 * i; }), welt = (x, y) => [cam.x + (x - innerWidth / 2) / cam.scale, cam.y + (y - innerHeight / 2) / cam.scale];
      fx.texts = []; fx.feed = [{ a: 'Tornado', b: 'Blitzkopf', life: 5 }, { a: 'Kralle', b: 'Kiki', life: 5 }]; weg(); const aus = { frei: lauf() }, k = fx.feed[0].k, [x, y] = welt((k[0] + k[2]) / 2, (k[1] + k[3]) / 2);
      const farbe = () => { const d = R.dpr, p = R.g.getImageData(Math.round(k[0] * d), Math.round(k[1] * d), Math.round((k[2] - k[0]) * d), Math.round((k[3] - k[1]) * d)).data, o = []; for (let i = 0; i < p.length; i += 4) o.push(p[i] + p[i + 1] + p[i + 2]); return o; }, unterschied = (p, q) => p.reduce((n, c, i) => n + Math.abs(c - q[i]), 0);   // wie stark die Zeile das Bild dahinter überdeckt
      u.x = x; u.y = y + 62 + AC.hoch(u); aus.figur = lauf(); const liste = fx.feed, mit = farbe(); fx.feed = []; __ac.step(0); const ohne = farbe(); fx.feed = [{ ...liste[0], z: 1 }]; __ac.step(0); aus.deckt = Math.round(unterschied(mit, ohne) / unterschied(farbe(), ohne) * 100); fx.feed = liste;
      weg(); aus.wiederFrei = lauf(); fx.texts = [{ x, y: y + 8, dx: 0, txt: 'SUPER!', color: '#3ff', life: 1e9, big: false, age: .5, pop: 0 }]; aus.text = lauf(); fx.texts = []; aus.zuletzt = lauf();
      delete performance.now; delete v.visibleTo; return aus; });
    if (process.env.LOG) console.log(b, h, JSON.stringify(r)); if (r.frei < 99 || r.wiederFrei < 99 || r.zuletzt < 99 || r.figur > 35 || r.text > 35 || !(r.deckt < 45)) throw new Error(`${b}×${h}: Die Abschussliste verdeckt, was dahinter steht, oder fehlt ${JSON.stringify(r)}`); }
  console.log('Abschussliste tritt zurück, wenn etwas dahinter steht: ok'); await pg.setViewportSize({ width: 1280, height: 720 });
  for (const [b, h] of [[1000, 560], [1280, 720]]) { await pg.setViewportSize({ width: b, height: h }); await pg.waitForTimeout(150); for (const m of PFEILMODI) { const r = await pfeile(pg, m); if (!r.ok) throw new Error(`Pfeile am Rand, ${b}×${h} ${m}: ${JSON.stringify(r)}`); } const k = await bosskamera(pg); if (!k.ok) throw new Error(`Kamera im Bosskampf, ${b}×${h}: ${k.bad.join(' | ')}`); }
  // Giftgas: außerhalb des Kreises ist alles grün überzogen, auch in der einfachen Grafik (in 5.0 bis 5.3.3 war nur der Rand zu sehen)
  const gas = await pg.evaluate(() => { __ac.setP({ mode: 'showdown', sel: 'nova', world: 'snow' }); __ac.startOffline(); __ac.step(60); const S = __ac.S, v = S.view, R = __ac.renderer, d = R.dpr, mitte = v.MW * 24; S.paused = true; v.time = v.gasStart + v.gasDur * .5; const s = v.safeHalf(), me = S.me; me.x = mitte - s; me.y = mitte; S.paused = false; for (let i = 0; i < 6; i++) { __ac.step(20); me.x = mitte - v.safeHalf(); me.y = mitte; } __ac.step(0);
    const c = __ac.cam, x0 = (mitte - v.safeHalf() - c.x) * c.scale + innerWidth / 2, gr = (a, b) => { const p = R.g.getImageData(Math.round(a * d), Math.round(innerHeight * .25 * d), Math.round((b - a) * d), Math.round(innerHeight * .5 * d)).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 1] > p[i] + 25 && p[i + 1] > p[i + 2] + 10) n++; return n / (p.length / 4); }; return [gr(Math.max(0, x0 - 330), x0 - 20), gr(x0 + 90, x0 + 330)].map(q => +q.toFixed(2)); });
  if (gas[0] < .9 || gas[1] > .5) throw new Error('Giftgas ist nicht zu sehen (grün außen und innen): ' + gas); console.log('Pfeile am Rand liegen frei, Giftgas ist grün', gas); await pg.setViewportSize({ width: 1280, height: 720 });
  const multi = async mode => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 640 } });
  const A = await ctx.newPage(), B = await ctx.newPage(); watch(A, mode + ' host'); watch(B, mode + ' gast');
  for (const p of [A, B]) { await p.goto(URL + '?local=1'); await p.waitForTimeout(400); await alle(p); }
  await A.evaluate(([m, w]) => window.__ac.setP({ mode: m, world: w }), [mode, { ball: 'meadow', zone: 'night' }[mode] || '']);
  const held = { ball: ['gummi', 'funke'], zone: ['frost', 'nova'], boss: ['junkie', 'flora'] }[mode]; for (const [p, k] of [[A, held[0]], [B, held[1]]]) await p.evaluate(k => __ac.setP({ sel: k }), k);
  await A.click('#toFriends'); await A.click('#createRoom'); await A.waitForTimeout(400);
  const code = await A.innerText('#lCode');
  await B.click('#toFriends'); await B.fill('#joinCode', code); await B.click('#joinRoom'); await B.waitForTimeout(1000);
  const players = await A.evaluate(() => window.__ac.L.players.length);
  if (players !== 2) throw new Error('Gast nicht in der Lobby');
  if (mode === 'boss') { const l = await B.evaluate(() => ({ team: getComputedStyle(document.getElementById('lTeam')).display, plaetze: document.querySelectorAll('#plist .pl').length }));
    if (l.team !== 'none' || l.plaetze !== 6) throw new Error('Bosskampf-Lobby falsch: ' + JSON.stringify(l)); await B.screenshot({ path: 'test-output/lobby-boss.png' }); }
  await A.click('#lStart'); await A.waitForTimeout(1500);
  const kind = await B.evaluate(() => window.__ac.S && window.__ac.S.kind);
  if (kind !== 'client') throw new Error('Gast hat das Spiel nicht gestartet');
  await B.waitForTimeout(1500);
  if (mode === 'ball') {
    const ball = await B.evaluate(() => { const v = window.__ac.S.view; return v.mode === 'ball' && !!v.ball && Number.isFinite(v.ball.x); });
    if (!ball) throw new Error('Gast sieht keinen Ball');
  } else if (mode === 'boss') {   // Bosskampf: alle in einem Team (die Teams aus der Lobby gelten hier nicht), Gast sieht Boss und Leben, geht zu Boden, wird vom Gastgeber gerettet
    for (const p of [A, B]) { const t = await p.evaluate(() => window.__ac.S.view.units.filter(u => !u.isBot && !u.npc).map(u => u.team).join()); if (t !== '0,0') throw new Error('Im Bosskampf sind nicht alle in einem Team: ' + t); }
    await A.evaluate(() => { const w = window.__ac.S.view; w.bossBot = () => {}; w.boss.u.hp = w.boss.u.maxHp * .5; });
    await B.waitForFunction(() => { const v = window.__ac.S.view, u = v.boss && v.boss.u; return u && u.npc === 2 && Math.abs(u.hp / u.maxHp - .5) < .02; }, null, { timeout: 8000 });
    const go = () => { const w = window.__ac.S.view, a = window.__ac.S.me, g = w.units.find(u => !u.isBot && u !== a); return [w, a, g]; };
    await A.evaluate(`(${go})()`); await A.evaluate(`(() => { const [w, a, g] = (${go})(); for (const u of w.units) if (u.isBot && u.team === 0) { u.x = 1000; u.y = 150; u.ai.think = 1e9; } a.x = 150; a.y = 900; g.shieldUntil = 0; w.damage(g, 1e6, w.boss.u); })()`);
    await B.waitForFunction(() => !window.__ac.S.me.alive, null, { timeout: 8000 }); await B.waitForTimeout(250); await B.screenshot({ path: 'test-output/boss-besiegt.png' });
    await A.evaluate(`(() => { const [w, a, g] = (${go})(); g.isBot = false; clearInterval(window.__t); window.__t = setInterval(() => { if (g.alive) return clearInterval(window.__t); a.x = g.x + 20; a.y = g.y; }, 15); })()`);
    await B.waitForFunction(() => { const v = window.__ac.S.view, m = window.__ac.S.me; return m.alive || (m.rev || 0) > .2; }, null, { timeout: 8000 }); await B.waitForFunction(() => window.__ac.S.me.alive, null, { timeout: 9000 });
    if (!(await A.evaluate(() => window.__ac.S.me.revN === 1))) throw new Error('Gast kam zurück, aber nicht durch den Gastgeber gerettet');
  } else {   // Zonenkampf: Zone, Prozente und Zeit kommen beim Gast an, auch nach dem Wechsel
    await A.evaluate(() => { const h = window.__ac.S.view.hold; h.p = [41.5, 12.25]; h.left = .4; h.next = false; });
    const weiter = () => window.__ac.S.view.hold.x !== 504; await A.waitForFunction(weiter, null, { timeout: 15000 }); await B.waitForFunction(weiter, null, { timeout: 15000 }); await B.waitForTimeout(300);   // warten, bis die Zone wirklich gewandert ist (auch auf langsamen Rechnern)
    const z = p => p.evaluate(() => { const v = window.__ac.S.view, h = v.hold; return { x: h.x, p: h.p, left: h.left, time: v.timeLeft }; });
    const [a, b] = [await z(A), await z(B)];
    if (a.x !== b.x || a.x === 504 || Math.abs(a.p[0] - b.p[0]) > 1.5 || b.p[0] < 41 || Math.abs(a.left - b.left) > .6 || Math.abs(a.time - b.time) > .6) throw new Error('Zone beim Gast falsch: ' + JSON.stringify([a, b]));
  }
  // Emotes gehen in beide Richtungen
  const emoOf = (p, me) => p.evaluate(m => { const s = window.__ac.S, u = s.view.units.find(u => !u.isBot && (u.id === s.me.id) === m); return u && u._emo; }, me);
  await B.keyboard.press('Digit6'); await A.keyboard.press('Digit5'); await B.waitForTimeout(450);
  const emo = [await emoOf(B, true), await emoOf(A, false), await emoOf(A, true), await emoOf(B, false)];
  if (emo.join() !== '5,5,4,4') throw new Error('Emotes kommen nicht an: ' + emo);
  // Tricks: Der Gast sieht seinen sofort, der Gastgeber zählt ihn genau einmal, und beide sehen die Figur am selben Ort. Den Trick des Gastgebers sieht auch der Gast
  await A.evaluate(() => { const s = __ac.S, w = s.view, g = w.units.find(u => !u.isBot && u !== s.me); for (const u of [s.me, g]) { if (!u.alive) w.respawn(u); u.hp = u.maxHp; u.stunUntil = 0; u.trT = 0; } }); await B.waitForFunction(() => { const m = __ac.S.me; return m.alive && !m.stun && !m.air && !m.dash && !(m.trT > __ac.S.view.time); }, null, { timeout: 6000 });
  const vorher = await B.evaluate(() => { __ac.S.me.ammo = 0; return __ac.S.me.trN || 0; }); await B.keyboard.press('KeyQ'); const gleich = await B.evaluate(() => ({ t: __ac.S.me.trT - __ac.S.view.time, ammo: __ac.S.me.ammo })); if (!(gleich.t > 5) || (held[1] === 'funke' && gleich.ammo !== 3)) throw new Error('Gast: Trick ist nicht sofort da: ' + JSON.stringify(gleich));
  await A.waitForFunction(() => { const s = __ac.S, g = s.view.units.find(u => !u.isBot && u !== s.me); return g.trN === 1; }, null, { timeout: 4000 }); await B.waitForTimeout(600); await B.keyboard.press('KeyQ'); await B.waitForTimeout(300);
  const wo = (p, me) => p.evaluate(me => { const s = __ac.S, u = s.view.units.find(u => !u.isBot && (u.id === s.me.id) === me); return { x: u.x, y: u.y, n: u.trN, pilze: s.view.pickups.filter(p => p.kind === 'heal').length }; }, me), ga = await wo(A, false), gb = await wo(B, true); if (ga.n !== 1 || Math.hypot(ga.x - gb.x, ga.y - gb.y) > 30 || (held[1] === 'flora' && (!gb.pilze || ga.pilze !== gb.pilze))) throw new Error('Trick des Gasts: ' + JSON.stringify([ga, gb]));
  await A.keyboard.press('KeyQ'); const feld = { gummi: 'rub', frost: 'ice', junkie: 'haste' }[held[0]]; await B.waitForFunction(f => { const s = __ac.S, u = s.view.units.find(u => !u.isBot && u.id !== s.me.id); return !!u[f]; }, feld, { timeout: 4000 });
  await B.screenshot({ path: `test-output/multiplayer-gast-${mode}.png` });
  if (mode !== 'boss') {   // Der Gast benutzt einen Sprungpilz (Torjagd, Wiese) oder ein Mondtor (Zonenkampf, Nacht): Danach steht er bei beiden am selben Ziel
    const to = await A.evaluate(() => { const s = window.__ac.S, w = s.view, g = w.units.find(u => !u.isBot && u !== s.me), p = w.sp.list[0]; for (const u of w.units) { u.shieldUntil = 1e9; if (u.isBot) u.stunUntil = 1e9; } window.__n = 0; const f = w.useSpot; w.useSpot = function (u, k) { if (u === g) window.__n++; return f.call(this, u, k); }; if (!g.alive) w.respawn(g); g.dash = null; g.air = false; g.spT = 0; g.x = p.x; g.y = p.y; w.pushed(g); return [p.lx, p.ly]; });
    const da = async (p, me) => p.waitForFunction(([x, y, me]) => { const s = window.__ac.S, u = s.view.units.find(u => !u.isBot && (u.id === s.me.id) === me); return u && !u.air && Math.hypot(u.x - x, u.y - y) < 45; }, [...to, me], { timeout: 6000 });
    await da(B, true); await da(A, false); await B.screenshot({ path: `test-output/besonders-gast-${mode}.png` }); const n = await A.evaluate(() => window.__n); if (n !== 1) throw new Error('Sprung kam ' + n + '-mal beim Gastgeber an');
  }
  if (mode === 'boss') {   // Sieg: beide sehen das Ergebnis ohne Boss in der Tabelle
    await A.evaluate(() => { const w = window.__ac.S.view, B = w.boss, u = B.u; B.rage = false; B.ph = 2; u.shieldUntil = 0; u.hp = 1; w.damage(u, 50, window.__ac.S.me); });
    for (const [p, wer] of [[A, 'Gastgeber'], [B, 'Gast']]) { await p.waitForFunction(() => document.getElementById('result').classList.contains('on'), null, { timeout: 9000 }); const r = await p.evaluate(() => [document.getElementById('rTitle').textContent, document.getElementById('result').textContent]); if (r[0] !== 'BOSS BESIEGT!' || /Kiesel|Groll \(Bot\)/.test(r[1]) || !/Gerettet/.test(r[1])) throw new Error(wer + ': Ergebnis falsch: ' + r.join(' | ').slice(0, 300)); }
    await B.screenshot({ path: 'test-output/boss-ergebnis.png' });
  }
  console.log('Multiplayer', mode, '(Raum ' + code + ') mit Emotes und Tricks (' + held.join(', ') + ') ok');
  await ctx.close();
  };
  await Promise.all([multi('ball'), multi('zone'), multi('boss')]);
} finally { await browser.close(); srv.close(); }
if (errors.length) { console.error('JavaScript-Fehler:\n' + errors.join('\n')); process.exit(1); }
console.log('Alle Browser-Tests ok');
