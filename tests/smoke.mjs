// Browser-Test mit Playwright: Menü, alle 6 Modi offline, Multiplayer (Torjagd, Zonenkampf und Bosskampf) mit je zwei Tabs (?local=1).
// Einmalig: npm install && npx playwright install chromium
// Aufruf:  npm run smoke     (Screenshots landen in test-output/)
import { chromium } from 'playwright';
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
  await pg.evaluate(() => window.__ac.setP({ settings: Object.assign(window.__ac.P.settings, { all: 1 }) }));
  for (const [mode, br] of [['showdown', 'glut'], ['gems', 'flora'], ['bounty', 'rex'], ['ball', 'volt'], ['zone', 'bollwerk'], ['boss', 'wirbel']]) {
    await pg.evaluate(([m, b]) => { window.__ac.setP({ mode: m, sel: b }); window.__ac.startOffline(); }, [mode, br]);
    await pg.mouse.move(900, 300);
    await pg.evaluate(() => window.__ac.step(60 * 10));
    await pg.screenshot({ path: `test-output/${mode}.png` });
    console.log('Offline', mode, 'ok');
  }
  const multi = async mode => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 640 } });
  const A = await ctx.newPage(), B = await ctx.newPage(); watch(A, mode + ' host'); watch(B, mode + ' gast');
  for (const p of [A, B]) { await p.goto(URL + '?local=1'); await p.waitForTimeout(400); }
  await A.evaluate(m => window.__ac.setP({ mode: m }), mode);
  await A.click('#toFriends'); await A.click('#createRoom'); await A.waitForTimeout(400);
  const code = await A.innerText('#lCode');
  await B.click('#toFriends'); await B.fill('#joinCode', code); await B.click('#joinRoom'); await B.waitForTimeout(1000);
  const players = await A.evaluate(() => window.__ac.L.players.length);
  if (players !== 2) throw new Error('Gast nicht in der Lobby');
  if (mode === 'boss') { const l = await B.evaluate(() => ({ team: getComputedStyle(document.getElementById('lTeam')).display, plaetze: document.querySelectorAll('#plist .pl').length, t: window.__ac.L.players.map(p => p.team).join() }));
    if (l.team !== 'none' || l.plaetze !== 6 || l.t !== '0,0') throw new Error('Bosskampf-Lobby falsch: ' + JSON.stringify(l)); await B.screenshot({ path: 'test-output/lobby-boss.png' }); }
  await A.click('#lStart'); await A.waitForTimeout(1500);
  const kind = await B.evaluate(() => window.__ac.S && window.__ac.S.kind);
  if (kind !== 'client') throw new Error('Gast hat das Spiel nicht gestartet');
  await B.waitForTimeout(1500);
  if (mode === 'ball') {
    const ball = await B.evaluate(() => { const v = window.__ac.S.view; return v.mode === 'ball' && !!v.ball && Number.isFinite(v.ball.x); });
    if (!ball) throw new Error('Gast sieht keinen Ball');
  } else if (mode === 'boss') {   // Bosskampf: Gast sieht Boss und Leben, geht zu Boden, wird vom Gastgeber gerettet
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
  await B.screenshot({ path: `test-output/multiplayer-gast-${mode}.png` });
  if (mode === 'boss') {   // Sieg: beide sehen das Ergebnis ohne Boss in der Tabelle
    await A.evaluate(() => { const w = window.__ac.S.view, B = w.boss, u = B.u; B.rage = false; B.ph = 2; u.shieldUntil = 0; u.hp = 1; w.damage(u, 50, window.__ac.S.me); });
    for (const [p, wer] of [[A, 'Gastgeber'], [B, 'Gast']]) { await p.waitForFunction(() => document.getElementById('result').classList.contains('on'), null, { timeout: 9000 }); const r = await p.evaluate(() => [document.getElementById('rTitle').textContent, document.getElementById('result').textContent]); if (r[0] !== 'BOSS BESIEGT!' || /Kiesel|Groll \(Bot\)/.test(r[1]) || !/Gerettet/.test(r[1])) throw new Error(wer + ': Ergebnis falsch: ' + r.join(' | ').slice(0, 300)); }
    await B.screenshot({ path: 'test-output/boss-ergebnis.png' });
  }
  console.log('Multiplayer', mode, '(Raum ' + code + ') mit Emotes ok');
  await ctx.close();
  };
  await Promise.all([multi('ball'), multi('zone'), multi('boss')]);
} finally { await browser.close(); srv.close(); }
if (errors.length) { console.error('JavaScript-Fehler:\n' + errors.join('\n')); process.exit(1); }
console.log('Alle Browser-Tests ok');
