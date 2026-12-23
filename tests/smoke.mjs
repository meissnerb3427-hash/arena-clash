// Browser-Test mit Playwright: Menü, alle 5 Modi offline, Multiplayer (Torjagd und Zonenkampf) mit je zwei Tabs (?local=1).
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
  for (const [mode, br] of [['showdown', 'glut'], ['gems', 'flora'], ['bounty', 'rex'], ['ball', 'volt'], ['zone', 'bollwerk']]) {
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
  await A.click('#lStart'); await A.waitForTimeout(1500);
  const kind = await B.evaluate(() => window.__ac.S && window.__ac.S.kind);
  if (kind !== 'client') throw new Error('Gast hat das Spiel nicht gestartet');
  await B.waitForTimeout(1500);
  if (mode === 'ball') {
    const ball = await B.evaluate(() => { const v = window.__ac.S.view; return v.mode === 'ball' && !!v.ball && Number.isFinite(v.ball.x); });
    if (!ball) throw new Error('Gast sieht keinen Ball');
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
  console.log('Multiplayer', mode, '(Raum ' + code + ') mit Emotes ok');
  await ctx.close();
  };
  await Promise.all([multi('ball'), multi('zone')]);
} finally { await browser.close(); srv.close(); }
if (errors.length) { console.error('JavaScript-Fehler:\n' + errors.join('\n')); process.exit(1); }
console.log('Alle Browser-Tests ok');
