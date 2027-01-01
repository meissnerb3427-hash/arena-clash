// Zeichnet das Vorschaubild für geteilte Links (vorschau.jpg, 1200×630) mit den Figuren und der Schrift des Spiels.
// WhatsApp, Telegram & Co. zeigen es, wenn jemand einen Einladungslink verschickt (Open-Graph-Angaben in index.html).
// Aufruf: node tools/vorschau.mjs
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), start = require('../tests/serve.cjs');
const srv = await start(9448), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1200, height: 630 } });
await pg.goto('http://localhost:9448/index.html?season=none'); await pg.waitForFunction(() => window.__ac && document.fonts); await pg.evaluate(() => document.fonts.load('80px "Lilita One"'));
await pg.evaluate(() => {
  document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:radial-gradient(ellipse at 70% 42%,#7a4fe0 0%,#4b2fb0 26%,#2a1a6e 58%,#120a33 100%)">
    <div style="position:absolute;inset:0;opacity:.07;background:repeating-linear-gradient(45deg,#fff 0 3px,transparent 3px 34px)"></div><canvas width="1200" height="630" style="position:absolute;inset:0"></canvas>
    <div style="position:absolute;left:52px;top:58px;font:128px/.96 'Lilita One';color:#ffd23f;text-shadow:0 7px 0 #b3600f,0 14px 0 rgba(0,0,0,.35);transform:rotate(-3deg);transform-origin:0 50%">ARENA<br>CLASH</div>
    <div style="position:absolute;left:58px;top:352px;font:39px/1.22 'Lilita One';color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.4)">Spiel mit Freunden<br>im Browser oder als App</div></div>`;
  const g = document.querySelector('canvas').getContext('2d'), put = (type, x, y, s, ang, o = {}) => { g.save(); g.fillStyle = 'rgba(8,4,28,.42)'; g.beginPath(); g.ellipse(x, y + (type === 'groll' ? 52 : 17) * s, (type === 'groll' ? 62 : 22) * s, (type === 'groll' ? 15 : 7) * s, 0, 0, 7); g.fill(); g.translate(x, y); g.scale(s, s); AC.drawBrawler(g, type, ang, 0, { t: 1, mv: 0, noBlink: 1, ...o }); g.restore(); };
  // Boss hinten, davor eine Reihe Brawler
  const L = g.createRadialGradient(850, 250, 40, 850, 250, 380); L.addColorStop(0, 'rgba(210,170,255,.55)'); L.addColorStop(1, 'rgba(210,170,255,0)'); g.fillStyle = L; g.fillRect(400, 0, 800, 630);
  put('groll', 838, 262, 2.25, 1.6, { boss: { st: 'rage', t: .9, dur: 1.5, ph: 1 } });
  [['mira', 668, 484, 3.05, .85], ['kasimir', 1012, 484, 3, 2.35], ['rex', 552, 530, 3.2, .7], ['kiwi', 1118, 530, 3.2, 2.5], ['funke', 842, 528, 3.6, 1.25]].forEach(([t, x, y, s, a]) => put(t, x, y, s, a));
});
await pg.waitForTimeout(150); const bild = await pg.screenshot({ type: 'jpeg', quality: 84 }); fs.writeFileSync(new URL('../vorschau.jpg', import.meta.url), bild);
console.log('vorschau.jpg:', Math.round(bild.length / 1024), 'KB'); await br.close(); srv.close();
