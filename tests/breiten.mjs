// Passt jeder Text in seinen Knopf? Alle Menüs auf 51 Bildschirmgrößen, vom kleinsten Handy bis zum großen Fenster, dazu alle gängigen iPhones und iPads.
// Gemessen wird, ob Text aus einem Knopf ragt, darin abgeschnitten ist oder ein Knopf außerhalb des Bildes liegt. Lange Spielernamen dürfen mit „…“ gekürzt sein.
// Aufruf: node tests/breiten.mjs   Einzelne Größen: G=960x540,390x844   Einzelne Bildschirme: NUR=bauen,lobby   Mit Bildern in test-output/breiten/: BILD=1
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), start = require('./serve.cjs');
const nur = (process.env.NUR || '').split(',').filter(Boolean), OUT = new URL('../test-output/breiten/', import.meta.url).pathname; if (process.env.BILD) fs.mkdirSync(OUT, { recursive: true });
const QUER = [[568, 320], [640, 360], [667, 375], [720, 360], [736, 414], [780, 360], [800, 360], [800, 480], [844, 390], [854, 480], [874, 402], [896, 414], [932, 430], [956, 440], [960, 540], [1024, 500], [1024, 560], [1024, 600], [1024, 768], [1080, 810], [1133, 744], [1180, 820], [1194, 834], [1210, 834], [1280, 720], [1366, 768], [1366, 1024], [1376, 1032], [1536, 730], [1920, 950], [2560, 1300]];
const HOCH = [[320, 568], [360, 640], [360, 800], [375, 667], [390, 844], [402, 874], [412, 915], [430, 932], [440, 956], [480, 854], [540, 960], [600, 960], [600, 1024], [744, 1133], [768, 1024], [800, 1280], [820, 1180], [834, 1194], [1024, 1366], [1032, 1376]];
const G = process.env.G ? process.env.G.split(',').map(x => x.split('x').map(Number)) : [...QUER, ...HOCH], fehler = []; let gemessen = 0;
const srv = await start(9870), br = await chromium.launch(), OWN = {}; { const t = fs.readFileSync(new URL('../data.js', import.meta.url), 'utf8'), W = {}; new Function('window', t)(W); for (const k of Object.keys(W.AC.BRAWLERS)) OWN[k] = 1; }
const PRO = { name: 'WWWWWWWWWWWW', trophies: 12860, top: 12860, games: 90, sel: 'bollwerk', mode: 'bounty', world: 'meadow', special: 1, coins: 124800, keys: 6, chests: ['holz', 'silber', 'gold', 'kristall'], own: OWN, lv: { nova: 5 }, bt: { bollwerk: 1240 }, seen: { tut: 1, ur: 1, skins: 1, stats: 1, fr: 1, tutWin: 1 }, st: {}, ur: 1, settings: { flash: 1 } };

/* Läuft in der Seite: alles, was im obersten Fenster oder Bildschirm nicht passt */
function messen() {
  const zu = new Set(), da = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .02; }, root = document.querySelector('.modal.on') || document.querySelector('.scr.on') || document.body, wer = e => (e.id ? '#' + e.id : 'Knopf') + ' „' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '“'; let n = 0;
  for (const b of root.querySelectorAll('button,.btn,[role=button]')) {
    if (!da(b)) continue; n++; const R = b.getBoundingClientRect(), S = getComputedStyle(b), bl = parseFloat(S.borderLeftWidth) || 0, br = parseFloat(S.borderRightWidth) || 0, gang = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let t;
    while ((t = gang.nextNode())) {
      if (!t.data.trim() || !da(t.parentElement)) continue; let e = t.parentElement, kurz = false; for (; e && e !== b.parentElement; e = e.parentElement) { const s = getComputedStyle(e); if (s.overflowX !== 'visible') { kurz = s.textOverflow === 'ellipsis'; break; } } if (kurz) continue;   // „…“ ist Absicht
      const g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect(), z = Math.max(R.left + bl - q.left, q.right - (R.right - br)); if (q.width && z > 1.5) zu.add('Text zu breit: ' + wer(b) + ' um ' + z.toFixed(1) + ' px');
    }
    let a = b.parentElement, rollt = false; for (; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/auto|scroll/.test(s.overflowY + s.overflowX)) { rollt = true; break; } }
    if (!rollt && (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1)) zu.add('Außerhalb: ' + wer(b) + ' ' + [R.left, R.top, R.right, R.bottom].map(Math.round));
  }
  return { n, zu: [...zu] };
}
async function groesse([b, h]) {
  const finger = Math.min(b, h) < 1100, c = await br.newContext({ viewport: { width: b, height: h }, hasTouch: finger, isMobile: finger }), p = await c.newPage(), wo = b + '×' + h; p.on('pageerror', e => fehler.push(wo + ' Fehler in der Seite: ' + e.message));
  await p.addInitScript(o => { if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify(o)); }, PRO); await p.goto('http://localhost:9870/index.html?season=none&gfx=0&local=1'); await p.waitForFunction(() => window.__ac && document.fonts); await p.evaluate(() => document.fonts.load('40px "Lilita One"'));
  const pruef = async name => { if (nur.length && !nur.includes(name)) return; await p.waitForTimeout(90); const r = await p.evaluate(messen); gemessen += r.n; if (!r.n) fehler.push(`${wo} ${name}: kein einziger Knopf zu sehen`); for (const x of r.zu) fehler.push(`${wo} ${name}: ${x}`); if (process.env.BILD) await p.screenshot({ path: `${OUT}${b}x${h}-${name}.png` }); };
  const zu = () => p.evaluate(() => document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on'))), zeig = async s => { await zu(); await p.evaluate(s => __ac.show(s, false), s); }, tipp = q => p.evaluate(q => document.querySelector(q).click(), q);
  for (const s of ['home', 'brawlers', 'modes', 'friends', 'stats', 'chests', 'maps']) { await zeig(s); await pruef(s); }
  await zeig('home'); await p.evaluate(() => __ac.openSettings()); await pruef('einstellungen'); await zu(); await tipp('#evBtn'); await pruef('event'); await zu();
  await zeig('maps'); await tipp('#mpOwn button'); await pruef('bauen'); await tipp('#bdSetB'); await pruef('karte'); await zeig('home'); await zeig('friends');
  await tipp('#createRoom'); await p.waitForSelector('#lobby.on', { timeout: 5000 }); await pruef('lobby'); await tipp('#lMode'); await pruef('runde'); await zu(); await tipp('#inviteBtn'); await pruef('einladen'); await zu(); await tipp('#lCup'); await tipp('#cuGoal [data-v="5"]'); await pruef('turnier'); await zu(); await pruef('lobby2');
  await p.evaluate(() => __ac.podGot({ id: 'breite', g: 5, n: 21, l: AC.cupPlaces(['bollwerk', 'nova', 'rex', 'junkie', 'mira', 'funke'].map((b, i) => ({ i, n: 'WWWWWWWWWWWW', b, s: 0, c: 5 - i }))) }, 0)); await p.waitForSelector('#podium.on', { timeout: 5000 }); await pruef('podest'); await c.close();
}
const t0 = Date.now(), rest = [...G]; await Promise.all([0, 1, 2].map(async () => { while (rest.length) { const g = rest.shift(); try { await groesse(g); } catch (e) { fehler.push(g.join('×') + ': ' + e.message.split('\n')[0]); } } }));
await br.close(); srv.close(); console.log(`${G.length} Bildschirmgrößen, ${gemessen} Knöpfe gemessen (${((Date.now() - t0) / 1000).toFixed(0)} s)`); if (fehler.length) { console.log(fehler.map(f => 'FEHLER ' + f).join('\n')); process.exit(1); } console.log('Breiten ok');
