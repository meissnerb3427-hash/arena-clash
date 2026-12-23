// Misst Lichtblitze nach der Regel WCAG 2.3.1 (Schutz bei lichtempfindlicher Epilepsie): Höchstens drei große Blitze je Sekunde.
// Ein Blitz = eine Stelle wird um mindestens 10 % heller und wieder dunkler. Groß = mehr als ein Viertel eines Felds von 341×256 Bildpunkten blitzt öfter als dreimal je Sekunde.
// Schlimmster Fall, viel wilder als jede echte Runde: Die eigene Figur steht still, und um sie herum kracht es ununterbrochen. Fester Zufall, Bild für Bild gerechnet.
// Aufruf: npm run flash   (einzelne Effekte suchen: OHNE=Funken|Zahlen|Ringe|Linien node tests/flash.mjs · andere Zufallsfolge: SAAT=42. Von Folge zu Folge schwankt der Wert um zwei Punkte)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), start = require('./serve.cjs');
const OUT = 'test-output/flash/'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9800 + Math.floor(Math.random() * 90), srv = await start(PORT), browser = await chromium.launch(), errs = [], res = {}, W = 1024, H = 768; let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; };
const page = async (flash, q) => { const pg = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage(); pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript('window.__saat=' + (+process.env.SAAT || 7)); await pg.addInitScript(F => { let s = window.__saat; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; window.requestAnimationFrame = f => { window.__raf = f; return 1; };   // Bilder kommen nur auf Zuruf
    localStorage.arenaclash2_profile = JSON.stringify({ name: 'Test', trophies: 900, sel: 'funke', mode: 'bounty', games: 9, own: { flora: 1, volt: 1, gummi: 1, glut: 1, frost: 1, rex: 1, bumm: 1, stachel: 1, hein: 1 }, seen: { tut: 1, skins: 1, stats: 1 }, st: {}, settings: { flash: F, shake: 0, sound: 0, music: 0, lvl: 5 } });
    /* Zählt je Kästchen (8×8 Bildpunkte) die Wechsel hell/dunkel der letzten Sekunde und liefert den größten Anteil eines Felds, der öfter als dreimal blitzt */
    window.__blitz = () => { const gw = 128, gh = 96, N = gw * gh, c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d', { willReadFrequently: true }), LUT = Float32Array.from({ length: 256 }, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4);
      const ext = new Float32Array(N).fill(-1), dir = new Int8Array(N), log = Array.from({ length: N }, () => []), ww = 43, wh = 32; let max = 0;
      return { get max() { return Math.round(max / ww / wh * 100); }, bild(src, f, bg) { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, gw, gh); } g.drawImage(src, 0, 0, gw, gh); const d = g.getImageData(0, 0, gw, gh).data, T = f / 60, I = new Int32Array((gw + 1) * (gh + 1));
        for (let i = 0; i < N; i++) { const L = .2126 * LUT[d[i * 4]] + .7152 * LUT[d[i * 4 + 1]] + .0722 * LUT[d[i * 4 + 2]], l = log[i]; if (ext[i] < 0) ext[i] = L; const D = L - ext[i];
          if (dir[i] * D >= 0) { if (dir[i] || Math.abs(D) >= .1) { if (!dir[i]) { dir[i] = Math.sign(D); l.push(T); } ext[i] = L; } } else if (Math.abs(D) >= .1 && Math.min(L, ext[i]) < .8) { dir[i] = Math.sign(D); ext[i] = L; l.push(T); }
          while (l.length && l[0] < T - 1) l.shift(); const x = i % gw, y = i / gw | 0, r = gw + 1; I[(y + 1) * r + x + 1] = (l.length >= 8) + I[y * r + x + 1] + I[(y + 1) * r + x] - I[y * r + x]; }
        if (f > 80) for (let y = 0; y + wh <= gh; y += 3) for (let x = 0; x + ww <= gw; x += 3) { const r = gw + 1; max = Math.max(max, I[(y + wh) * r + x + ww] - I[y * r + x + ww] - I[(y + wh) * r + x] + I[y * r + x]); } } }; }; }, flash);
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?season=${q}`); await pg.waitForFunction(() => window.__ac); return pg; };
/* 1) Dauerkrach: jede Sekunde sieben Explosionen, zehn Treffer je Figur, acht Blitzlinien, 40 Schüsse, dazu Fässer, Mondtore und Besiegte */
const kampf = async (flash, theme) => { const pg = await page(flash, 'none');
  res[theme + flash] = await pg.evaluate(async ([theme, OHNE]) => { const A = __ac, B = __blitz(), X = AC.FX.prototype, P0 = X.process; if (OHNE === 'Funken') X.add = () => { }; if (OHNE === 'Zahlen') X.text = () => { }; X.process = function (...a) { P0.apply(this, a); if (OHNE === 'Ringe') this.rings.length = 0; if (OHNE === 'Linien') this.zaps.length = 0; };
    A.startOffline({ theme }); const v = A.S.view, me = A.S.me, x0 = v.MW * 24, y0 = v.MH * 24, all = v.units.filter(u => u !== me), R = n => (Math.random() - .5) * n; v.map.fill(0); if (v.sp) v.sp.list = []; for (const u of v.units) { u.hp = u.maxHp = 1e8; u.isBot = false; } v.timeLeft = 999;
    for (let f = 0; f < 330; f++) { const E = (k, o) => v.events.push(Object.assign({ k }, o)); me.x = x0; me.y = y0; all.forEach((u, i) => { u.x = x0 + Math.cos(i * 1.257) * 170; u.y = y0 + Math.sin(i * 1.257) * 150; });
      if (f % 6 === 0) for (const u of all) { u.flash = .09; E('dmg', { id: u.id, s: me.id, v: 400 }); }
      if (f % 9 === 0) { E('boom', { x: x0 + R(420), y: y0 + R(330), r: 110, c: [1, 8, 0, 9, 6][f / 9 % 5] }); E('dmg', { id: me.id, s: all[0].id, v: 1200 }); me.flash = .09; }
      if (f % 7 === 0) { E('zap', { x1: x0, y1: y0, x2: all[f % 5].x, y2: all[f % 5].y, w: 1 }); for (const u of all) E('shot', { id: u.id, x: u.x, y: u.y, a: R(600), t: 'nova' }); }
      if (f % 40 === 20) { E('fuse', { x: x0 + R(300), y: y0 + R(240), t: 1, d: 60 }); const u = all[f % 5]; E('die', { id: u.id, s: me.id, x: u.x, y: u.y }); } if (f % 120 === 100) E('gate', { id: me.id, x1: x0, y1: y0, x2: x0, y2: y0 });
      /* Tricks: jede Sekunde einer (in echten Runden alle fünf Gegner zusammen höchstens alle zwei bis drei Sekunden), reihum Stampfer, Sog, Eisblock, Zurückspulen und Knallfrosch, dazu Feuerspur und Dornen am Boden */
      if (f % 60 === 10) { const i = f / 60 | 0, u = all[i % 5]; E('trick', { id: u.id, t: ['brocken', 'wirbel', 'frost', 'volt', 'rex'][i % 5], x: u.x, y: u.y }); [() => E('slam', { id: u.id, x: u.x, y: u.y, r: 165 }), () => E('swirl', { id: u.id, x: u.x, y: u.y, r: 270 }), () => E('thaw', { id: u.id, x: u.x, y: u.y }), () => E('rewind', { id: u.id, x1: u.x, y1: u.y, x2: x0 + R(300), y2: y0 + R(240) }), () => E('boom', { x: u.x, y: u.y, r: 110, c: 10 })][i % 5](); }
      if (f === 2) for (let i = 0; i < 12; i++) v.zones.push({ id: 900 + i, kind: i < 10 ? 'trail' : 'thorns', x: x0 - 220 + i * 40, y: y0 + 60, r: i < 10 ? 40 : 130, until: 1e9, dur: 1e9, team: 0, owner: me, ch: 0, dps: 0, tick: 0, f: 1 });
      A.step(1); B.bild(document.getElementById('game'), f); if (f % 60 === 0) await new Promise(r => setTimeout(r)); } return B.max; }, [theme, process.env.OHNE || '']); await pg.screenshot({ path: OUT + theme + (flash ? '-normal' : '-sanft') + '.png' }); };
/* 2) Feuerwerk im Menü, so dicht wie um Mitternacht */
const menue = async flash => { const pg = await page(flash, 'silvester'); res['menue' + flash] = await pg.evaluate(async () => { const B = __blitz(), F = new AC.Fireworks(), c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; const g = c.getContext('2d'); F.txt = '2027'; await document.fonts.load('30px "Lilita One"');
  for (let f = 0; f < 600; f++) { g.fillStyle = '#33237f'; g.fillRect(0, 0, c.width, c.height); F.step(1 / 60, c.width, c.height, .32); F.draw(g); B.bild(c, f); } return B.max; }); };
await Promise.all([(async () => { await kampf(1, 'volcano'); await menue(1); })(), (async () => { await kampf(0, 'volcano'); await menue(0); })(), kampf(1, 'night'), kampf(0, 'night')]);
for (const [t, n] of [['volcano', 'Vulkan'], ['night', 'Nacht']]) { ok(res[t + 1] <= 25, `Dauerkrach, ${n}, Normal: ${res[t + 1]} % des Felds blitzen öfter als dreimal je Sekunde`); ok(res[t + 0] <= 14 && res[t + 0] < res[t + 1], `Dauerkrach, ${n}, Sanft: ${res[t + 0]} %`); }
ok(res.menue1 <= 10 && res.menue0 <= res.menue1, `Feuerwerk um Mitternacht: Normal ${res.menue1} %, Sanft ${res.menue0} %`);
if (errs.length) { fails++; console.log('Fehlermeldungen:', errs.slice(0, 4)); }
await browser.close(); srv.close(); console.log(fails ? fails + ' FEHLER' : 'Blitz-Messung ok'); process.exit(fails ? 1 : 0);
