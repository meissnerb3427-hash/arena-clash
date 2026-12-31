// Zeichnet alle App-Symbole mit der Figur aus dem Spiel (Zunders Kopf): Webseite, Android-App, iPhone-App und Google Play. Nach Änderungen an Zunder neu erzeugen.
// Aufruf: node tools/symbole.mjs (braucht Python mit Pillow), danach python3 tools/release.py (die Android-Symbole kommen damit in die ZIP)
import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), start = require('../tests/serve.cjs'), W = new URL('../', import.meta.url);
const srv = await start(9447), br = await chromium.launch(), pg = await br.newPage();
await pg.goto('http://localhost:9447/index.html?season=none'); await pg.waitForFunction(() => window.__ac);
/* art: voll = ganzes Quadrat mit Hintergrund (iPhone und Google runden selbst ab), rund = runde Ecken, kreis, figur = nur die Figur (Android legt sie auf seinen eigenen Hintergrund). gr = wie groß der Kopf ist */
const bild = (n, art, gr) => pg.evaluate(([n, art, gr]) => {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { alpha: art !== 'voll' }), h = n / 2;
  if (art !== 'figur') {
    if (art !== 'voll') { g.beginPath(); art === 'kreis' ? g.arc(h, h, h, 0, 7) : g.roundRect(0, 0, n, n, n * .22); g.clip(); }
    const b = g.createRadialGradient(h, n * .5, 0, h, h, n * .72); b.addColorStop(0, '#9a6bff'); b.addColorStop(.5, '#5432c0'); b.addColorStop(1, '#1b1240'); g.fillStyle = b; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(255,255,255,.075)'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .13; g.beginPath(); g.moveTo(h, h); g.arc(h, h, n, a, a + Math.PI / 12); g.closePath(); g.fill(); }
    const l = g.createRadialGradient(h, h, 0, h, h, n * .46); l.addColorStop(0, 'rgba(255,196,92,.6)'); l.addColorStop(.6, 'rgba(255,140,60,.2)'); l.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = l; g.fillRect(0, 0, n, n);
  }
  const s = n * gr / 56; g.translate(h, h + 10.4 * s); g.scale(s, s); AC.drawFigur(g, 'funke', 1.35, 0, { t: 1.15, mv: 0, noBlink: 1, kopf: 1 }); return c.toDataURL('image/png').split(',')[1];
}, [n, art, gr]);
/* Für die Stores in voller Güte und ohne Durchsichtigkeit (Apple nimmt sonst nichts an). Alles andere mit 256 Farben, ein Viertel so groß:
   Verläufe werden gestreut (sonst sieht man Ringe), und der weiche Rand runder Ecken bekommt eigene Farben auf der Palette */
const KLEIN = `
from PIL import Image
import sys
p, art = sys.argv[1:]; i = Image.open(p); N = 220
if art == 'store': q = i.convert('RGB')
elif art == 'figur': q = i.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
else:
    r = i.convert('RGB'); q = r.quantize(palette=r.quantize(N, method=Image.Quantize.MEDIANCUT), dither=Image.Dither.FLOYDSTEINBERG)
    if art != 'voll':
        a = i.getchannel('A').load(); px = q.load(); w, h = q.size; rand = r.getpixel((w // 2, 2)) if art == 'kreis' else r.getpixel((w // 14, h // 14)); pal = (q.getpalette() + [0] * 768)[:N * 3] + list(rand) * (256 - N)
        for y in range(h):
            for x in range(w):
                if a[x, y] < 252: px[x, y] = N + a[x, y] * (255 - N) // 255
        q.putpalette(pal); q.info['transparency'] = bytes([255] * N + [k * 255 // (255 - N) for k in range(256 - N)])
q.save(p, optimize=True, **({'transparency': q.info['transparency']} if 'transparency' in q.info else {}))`;
const los = async (f, n, art, gr) => {
  const u = new URL(f, W), z = fileURLToPath(u); fs.mkdirSync(new URL('./', u), { recursive: true }); fs.writeFileSync(u, Buffer.from(await bild(n, art, gr), 'base64'));
  execFileSync('python3', ['-c', KLEIN, z, /1024|laden/.test(f) ? 'store' : art]); console.log(f, n + ' × ' + n, Math.round(fs.statSync(u).size / 1024) + ' KB');
};
await los('icon-192.png', 192, 'rund', 1.02); await los('icon-512.png', 512, 'rund', 1.02); await los('icon-maskable-512.png', 512, 'voll', .86);
await los('tools/ios/icon-1024.png', 1024, 'voll', 1); await los('tools/ios/start.png', 480, 'figur', 1.1); await los('tools/laden/symbol-512.png', 512, 'voll', 1);
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) { const o = 'tools/android/res/mipmap-' + d + '/ic_launcher'; await los(o + '.png', 48 * k, 'rund', 1); await los(o + '_round.png', 48 * k, 'kreis', .9); await los(o + '_foreground.png', 108 * k, 'figur', .68); }
await br.close(); srv.close();
