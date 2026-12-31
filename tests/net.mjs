// Mehrspieler mit echter WebRTC-Verbindung (PeerNet), wie im Internet. Nur der Vermittlungsserver von PeerJS ist hier nachgebaut, damit der Test ohne Internet läuft.
// Prüft: Raum, schneller Kanal, Spielstart, Laufen und Schießen des Gastes, Verbindungsabbruch, Neuladen, spät einsteigen, Gastgeber im Hintergrund, alte Version.
// Aufruf: npm run net
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); const start = require('./serve.cjs');
import { peers, asleep, wire, direkt, ARGS } from './vermittler.mjs';
const PORT = 9500 + Math.floor(Math.random() * 50), URL0 = `http://localhost:${PORT}/index.html`;
const srv = await start(PORT), browser = await chromium.launch({ args: ARGS });
let fail = 0; const t0 = Date.now(), ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m + ` (${((Date.now() - t0) / 1000).toFixed(1)} s)`); if (!c) fail++; };
const errs = [];
async function page(name) {
  const ctx = await browser.newContext({ viewport: { width: 760, height: 430 } }); await wire(ctx);
  await direkt(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(name + ': ' + m.text()); });
  await p.goto(URL0); await p.waitForFunction(() => window.__ac); await p.evaluate(n => { __ac.setP({ name: n, mode: 'bounty' }); __ac.P.settings.sound = 0; __ac.P.settings.music = 0; }, name); p._n = name; return p;
}
const wait = (p, f, a, ms = 12000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const join = async (p, code) => { await p.click('#toFriends'); await p.fill('#fName', p._n); await p.fill('#joinCode', code); await p.click('#joinRoom'); };
const unit = (p, name) => p.evaluate(n => { const u = __ac.S && __ac.S.view.units.find(u => u.name.startsWith(n)); return u ? { id: u.id, name: u.name, bot: u.isBot, x: u.x, y: u.y, type: u.type, remote: u.remote, away: u.away } : null; }, name);

async function runde() {
const [A, B, C] = await Promise.all([page('Anna'), page('Ben'), page('Cem')]);
await A.click('#toFriends'); await A.fill('#fName', 'Anna'); await A.click('#createRoom'); await wait(A, () => window.__ac.L && window.__ac.L.code); const code = await A.innerText('#lCode');
await join(B, code); ok(await wait(B, () => window.__ac.L && window.__ac.L.players.length === 2), 'Gast kommt über WebRTC in den Raum');
ok(await wait(B, () => window.__ac.L.net.hostConn._ok) && await wait(A, () => [...window.__ac.L.net.conns.values()].every(c => c._ok)), 'Schneller Kanal steht auf beiden Seiten');
await A.click('#lStart'); ok(await wait(B, () => window.__ac.S && window.__ac.S.kind === 'client' && window.__ac.S.view.snapN > 20), 'Spiel startet beim Gast, Schnappschüsse kommen an');
ok(!(await B.evaluate(() => JSON.stringify(__ac.L.players).includes('tok'))), 'Geheime Kennungen werden nicht verteilt');
// Laufen und schießen
const u0 = await unit(A, 'Ben'), x0 = await B.evaluate(() => __ac.S.me.x); await B.keyboard.down('KeyW'); await B.waitForTimeout(250); await B.keyboard.up('KeyW');
await B.keyboard.down('KeyD'); await wait(B, x => __ac.S.me.x > x + 80, x0, 6000); await B.keyboard.up('KeyD'); await B.waitForTimeout(200);   // nach Strecke, nicht nach Zeit: Auf einem zähen Rechner läuft das Spiel langsamer (höchstens 50 ms je Bild)
const u1 = await unit(A, 'Ben'), g1 = await B.evaluate(() => ({ x: __ac.S.me.x, y: __ac.S.me.y }));
ok(Math.hypot(u1.x - u0.x, u1.y - u0.y) > 40 && Math.hypot(u1.x - g1.x, u1.y - g1.y) < 12, `Gast läuft (${Math.hypot(u1.x - u0.x, u1.y - u0.y).toFixed(0)} px), der Gastgeber sieht ihn am selben Ort (${Math.hypot(u1.x - g1.x, u1.y - g1.y).toFixed(1)} px Unterschied)`);
await B.mouse.move(600, 200); await B.mouse.down(); await B.mouse.up(); const now = await B.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(__ac.S.view.pred.size + __ac.S.view.sim.sched.length)))));
ok(now > 0, 'Eigener Schuss ist sofort zu sehen'); ok(await wait(B, () => window.__ac.S.view.pend.length === 0), 'Gastgeber bestätigt den Schuss');
// Spät einsteigen
await join(C, code); ok(await wait(C, () => window.__ac.S && window.__ac.S.kind === 'client'), 'Freund steigt mitten in der Runde ein');
await A.waitForTimeout(400); const c = await unit(A, 'Cem'); ok(c && !c.bot && c.remote, 'Er übernimmt dafür einen Bot (' + (c && c.type) + ')'); ok(await wait(B, () => window.__ac.S.view.units.some(u => u.name === 'Cem')), 'Der andere Gast sieht seinen Namen');
// Verbindungsabbruch
const before = await unit(A, 'Ben'); await B.evaluate(() => { window.__alt = __ac.S.view; __ac.L.net.hostConn.close(); }); ok(await wait(A, () => window.__ac.S.view.units.some(u => u.name === 'Ben (Bot)'), null, 9000), 'Verbindung bricht ab: Der Bot übernimmt');
ok(await wait(B, () => window.__ac.S && !window.__ac.L.retry && window.__ac.S.view !== window.__alt && window.__ac.S.view.snapN > 5, null, 15000), 'Gast verbindet sich von selbst neu');   // neue Ansicht: Erst dann hat ihm der Gastgeber einen Platz gegeben
let r = await unit(A, 'Ben'); ok(r && !r.bot && r.id === before.id, 'Er bekommt dieselbe Figur zurück' + (r && !r.bot && r.id === before.id ? '' : ' ' + JSON.stringify([before, r])));
// Seite neu geladen (Handy)
await B.reload(); ok(await wait(B, () => window.__ac && window.__ac.S && window.__ac.S.kind === 'client', null, 15000), 'Nach dem Neuladen der Seite ist er wieder in der Runde'); await A.waitForTimeout(400);
r = await unit(A, 'Ben'); ok(r && !r.bot && r.id === before.id && (await A.evaluate(() => __ac.L.players.length)) === 3, 'Wieder dieselbe Figur, niemand doppelt im Raum');
// Falsche Version
const D = await page('Dora'); await D.evaluate(() => { AC.NET = 1; }); await join(D, code); ok(await wait(D, () => /verschiedene Spielversionen/.test(document.getElementById('fStatus').textContent)), 'Alte Spielversion wird mit Erklärung abgewiesen');
// Gastgeber im Hintergrund: Bildschleife steht, der Worker tickt weiter. Gemessen wird bis zu viermal, das beste Ergebnis zählt: Laufen nebenher andere Testreihen, stockt der ganze Rechner manchmal kurz
await A.evaluate(() => { window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
let viel = 0; for (let i = 0; i < 4 && viel <= 25; i++) { const n = await B.evaluate(() => __ac.S.view.snapN); await B.waitForTimeout(1500); viel = Math.max(viel, await B.evaluate(() => __ac.S.view.snapN) - n); } ok(viel > 25, `Gastgeber wechselt den Tab: Das Spiel läuft für die anderen weiter (${viel} Schnappschüsse in 1,5 s)`);
await C.evaluate(() => __ac.L.net.hostConn && document.getElementById('pauseBtn').click()); await C.click('#quit'); ok(await wait(A, () => window.__ac.L.players.length === 2), 'Raum verlassen wird sofort bemerkt');
}
/* Zweiter Raum: Der Gastgeber verschickt die Einladung, sein Handy schläft dabei; später lädt es seine Seite neu */
async function einladung() {
  const [E, F] = await Promise.all([page('Eva'), page('Finn')]); await E.click('#toFriends'); await E.click('#createRoom'); await wait(E, () => window.__ac.L && window.__ac.L.code); const code = await E.innerText('#lCode'), id = 'arenaclash2-' + code;
  asleep.add(id); const alt = peers.get(id); peers.delete(id); alt.close();
  await F.goto(URL0 + '?raum=' + code); ok(await wait(F, () => /klopfe weiter an/.test(document.getElementById('fStatus').textContent)), 'Einladungslink, aber der Gastgeber ist kurz weg: Der Gast wartet mit Erklärung');
  await F.waitForTimeout(1500); asleep.delete(id); await E.evaluate(() => window.dispatchEvent(new Event('online')));
  ok(await wait(E, () => window.__ac.L.players.length === 2, null, 15000) && await wait(F, () => window.__ac.L && window.__ac.L.players.length === 2), 'Gastgeber ist zurück: Der Gast kommt von selbst in den Raum');
  const n0 = peers.get(id); await E.evaluate(() => __ac.L.net.wake(30000)); await E.waitForTimeout(600);
  ok(peers.get(id) && peers.get(id) !== n0 && await E.evaluate(() => __ac.L.players.length === 2 && __ac.L.net.conns.size === 1), 'Nach langem Schlaf meldet sich der Gastgeber neu an, ohne dass jemand rausfliegt');
  await E.reload(); ok(await wait(E, c => window.__ac && window.__ac.L && window.__ac.L.code === c, code, 15000), 'Gastgeber lädt die Seite neu: Der Raum behält seinen Code');
  ok(await wait(E, () => window.__ac.L.players.length === 2, null, 20000), 'Der Gast ist von selbst wieder da');
  await E.click('#lStart'); await wait(F, () => window.__ac.S && window.__ac.S.view.snapN > 5); await E.reload();
  ok(await wait(F, () => !window.__ac.S && document.querySelector('.scr.on').id === 'lobby', null, 20000) && await wait(E, () => window.__ac.L && window.__ac.L.players.length === 2), 'Dasselbe mitten in der Runde: Alle landen wieder in der Lobby');
}
await Promise.all([runde(), einladung()]);
ok(errs.length === 0, 'Keine Fehlermeldungen' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 4).join(' | ') : ''));
console.log(fail ? fail + ' Fehler' : 'WebRTC-Test ok'); await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
