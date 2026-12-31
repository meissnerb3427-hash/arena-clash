// 3D-Grafik (gl.js, shapes.js): Zeichnet sie jede Welt und jeden Modus? Steht vorn, was vorn stehen soll? Und läuft das Spiel weiter, wenn die Grafikkarte zu langsam ist, streikt oder fehlt?
// Der Testbrowser hat keine echte Grafikkarte. ?gfx=1 bis 3 schaltet die 3D-Welt trotzdem ein, nur sehr langsam. Deshalb wird Bild für Bild gerechnet.
// Aufruf: npm run grafik   (Bilder in test-output/grafik/)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), start = require('./serve.cjs');
const OUT = 'test-output/grafik/'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = 9750 + Math.floor(Math.random() * 50), srv = await start(PORT), browser = await chromium.launch(), errs = []; let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; };
/* Seite öffnen. halt: Bilder nur auf Zuruf (pg.evaluate(() => __bild())), init: eigener Code vor dem Spiel */
const page = async (q, { w = 480, h = 270, halt = true, init, store = {} } = {}) => {
  const pg = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(([halt, store]) => { let s = 7; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; window.__t = 1000;
    if (halt) { window.requestAnimationFrame = f => { window.__raf = f; return 1; }; window.__bild = (ms = 16) => { window.__t += ms; const f = window.__raf; f(window.__t); }; }
    if (!localStorage.arenaclash2_profile) { localStorage.arenaclash2_profile = JSON.stringify({ name: 'Test', trophies: 120, sel: 'funke', mode: 'gems', games: 9, own: { funke: 1, blitz: 1 }, seen: { tut: 1, skins: 1, stats: 1 }, st: {} }); for (const k in store) localStorage[k] = store[k]; } }, [halt, store]);
  if (init) await pg.addInitScript(init);
  await pg.goto(`http://127.0.0.1:${PORT}/index.html?season=none${q}`); await pg.waitForFunction(() => window.__ac); return pg; };
/* So tun, als hätte der Browser eine echte Grafikkarte: ohne ?gfx, also mit Automatik */
const echt = 'const t=setInterval(()=>{if(window.AC&&AC.GL){clearInterval(t);const m=AC.GL.make;AC.GL.make=cv=>m(cv,true);}},1);';

/* 1) Jede Welt auf der höchsten Stufe, danach jeder Modus auf den kleineren */
const welten = async () => { const pg = await page('&gfx=3', { w: 640, h: 360 }), W = ['meadow', 'desert', 'snow', 'autumn', 'night', 'volcano'], schlecht = [], farben = new Set();
  for (const th of W) { const r = await pg.evaluate(th => { const A = __ac; A.setP({ mode: 'gems' }); let m = null, S, v;
      // Eine Mauer mit freiem Boden davor und dahinter suchen und die eigene Figur dicht dahinter stellen. Die Karten sind zufällig, auf mancher gibt es keine solche Mauer: dann die nächste Karte nehmen
      for (let n = 0; n < 30 && !m; n++) { A.startOffline({ theme: th }); S = A.S; v = S.view; for (let y = 3; y < v.MH - 3 && !m; y++) for (let x = 2; x < v.MW - 2; x++) if (v.map[y * v.MW + x] === 1 && !v.map[(y - 1) * v.MW + x] && !v.map[(y + 1) * v.MW + x] && !v.map[(y - 2) * v.MW + x]) { m = { x, y }; break; } }
      A.step(40, 1 / 30); const R = A.renderer, me = S.me, T = AC.T, c = A.cam;
      for (const u of v.units) if (u !== me) { u.alive = false; } me._spawnT = -9; v.bullets.length = v.zones.length = v.lobs.length = 0; S.paused = true;
      const stell = (x, y) => { me.x = x; me.y = y; for (let i = 0; i < 40; i++) { c.x = x; c.y = y; } }; stell(m.x * T + 24, m.y * T - 12); for (let i = 0; i < 4; i++) A.step(1);
      const g = R.g, d = R.dpr, at = (x, y) => { const q = g.getImageData(Math.round(((x - c.x) * c.scale + innerWidth / 2) * d), Math.round(((y - c.y) * c.scale + innerHeight / 2) * d), 1, 1).data; return q[3]; };
      const o = R.gl, gl = o.gl, px = new Uint8Array(4), pix = (x, y) => { gl.readPixels(Math.round(((x - c.x) * c.scale / innerWidth + .5) * o.cv.width), Math.round((.5 - (y - c.y) * c.scale / innerHeight) * o.cv.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [...px].slice(0, 3); };
      const mauer = pix(m.x * T + 24, m.y * T + 6), kopf = at(me.x, me.y - 6), fuss = at(me.x, m.y * T + 6), frei = at(m.x * T + 24, (m.y + 1) * T + 34);
      return { is3d: R.is3d, ok: o.ok, err: o.err || '', bilder: o.bilder, sicht: getComputedStyle(o.cv).display, tri: Math.round(o.tri), mauer, kopf, fuss, frei }; }, th);
    farben.add(r.mauer.map(v => v >> 4).join()); if (!r.is3d || !r.ok || r.err || r.bilder < 3 || r.sicht !== 'block' || r.tri < 5000) schlecht.push(th + ': ' + JSON.stringify(r));
    if (r.kopf !== 255 || r.fuss !== 0 || r.frei !== 0) schlecht.push(th + ' Verdeckung: Kopf ' + r.kopf + ', hinter der Mauer ' + r.fuss + ', freier Boden ' + r.frei); await pg.evaluate(() => __bild()); await pg.screenshot({ path: OUT + th + '.png' }); }
  ok(!schlecht.length, 'Alle sechs Welten in 3D, Figur steht hinter der Mauer und wird von ihr verdeckt' + (schlecht.length ? '\n     ' + schlecht.join('\n     ') : '')); ok(farben.size >= 5, 'Mauern jeder Welt haben ihre eigene Farbe (' + farben.size + ' verschiedene)');
  await pg.context().close(); };
const modi = async lev => { const pg = await page('&gfx=' + lev), schlecht = [];
  for (const [mode, th, sek, opt] of [['showdown', 'meadow', 40], ['gems', 'volcano', 6], ['bounty', 'desert', 6], ['ball', 'autumn', 6], ['zone', 'snow', 6], ['boss', 'night', 8], ['bounty', 'night', 6, 'dunkel'], ['gems', 'meadow', 6, 'eis'], ['training', 'meadow', 3]]) {
    const r = await pg.evaluate(async ([mode, th, sek, rule]) => { const A = __ac; A.setP({ mode, rule: rule && AC.RULES[rule] ? rule : '' }); if (mode === 'training') A.startTraining({}); else A.startOffline({ theme: th }); for (let i = 0; i < sek && A.S; i++) A.step(30, 1 / 30); const o = A.renderer.gl; return { is3d: A.renderer.is3d, err: o.err || '', gl: o.gl.getError(), lev: o.lev, da: !!A.S }; }, [mode, th, sek, opt]);
    if (!r.is3d || r.err || r.gl || r.lev !== lev || !r.da) schlecht.push(mode + ' ' + JSON.stringify(r)); await pg.screenshot({ path: OUT + mode + (opt ? '-' + opt : '') + '-' + lev + '.png' }); }
  ok(!schlecht.length, 'Stufe ' + lev + ': alle Modi, Dunkelheit, Eisbahn und Trainingsplatz ohne Fehler' + (schlecht.length ? '\n     ' + schlecht.join('\n     ') : ''));
  // Kiste kaputt: Sie verschwindet auch aus der 3D-Welt, der Rest bleibt stehen
  const k = await pg.evaluate(() => { const A = __ac; A.setP({ mode: 'showdown', rule: '' }); A.startOffline({ theme: 'meadow' }); A.step(3); const v = A.S.view, o = A.renderer.gl, w = o.welt, zahl = n => w[n].reduce((a, m) => a + m.c, 0), vor = [zahl('box'), zahl('wall'), o.busch.length, w.deco.reduce((a, d) => a + d.m.c, 0)], i = v.map.indexOf(4); v.map[i] = 0; A.renderer.tiles(); A.step(1);
    const nach = [zahl('box'), zahl('wall'), o.busch.length, w.deco.reduce((a, d) => a + d.m.c, 0)], b = v.map.indexOf(2); v.map[b] = 0; A.renderer.tiles(); A.step(1); return { vor, nach, busch: o.busch.length, err: o.err || '', gl: o.gl.getError() }; });
  ok(k.nach[0] === k.vor[0] - 1 && k.nach[1] === k.vor[1] && k.nach[2] === k.vor[2] && k.nach[3] === k.vor[3] && k.busch === k.vor[2] - 1 && !k.err && !k.gl, 'Kaputte Kiste und verschwundener Busch: ' + JSON.stringify(k));
  // Wieder im Menü: Die 3D-Fläche ist weg
  const m = await pg.evaluate(async () => { const g = document.getElementById('gl'), a = getComputedStyle(g).display; __ac.P.trophies = 0; document.getElementById('quit').click(); await new Promise(r => setTimeout(r, 50)); __bild(); __bild(); return [a, getComputedStyle(g).display, !!__ac.S]; });
  ok(m[0] === 'block' && m[1] === 'none' && !m[2], 'Zurück im Menü ist die 3D-Fläche weg ' + JSON.stringify(m)); await pg.context().close(); };

/* 2) Automatik: langsames Gerät wird Schritt für Schritt einfacher und merkt es sich; Stromsparmodus (immer 30 Bilder) ändert nichts; schnelles Gerät bleibt, wie es ist */
const auto = async () => { const pg = await page('', { init: echt, w: 320, h: 200 }); await pg.waitForFunction(() => __ac.renderer.gl, null, { timeout: 20000, polling: 60 });
  // Nicht wirklich zeichnen, nur zählen: Es geht um die Regelung
  const r = await pg.evaluate(() => { const A = __ac, G = A.gfx, o = A.renderer.gl; o.frame = () => { }; o.baue = v => { o.map = v; o.busch = []; }; const lauf = (sek, ms) => { const f = typeof ms === 'function' ? ms : () => ms; for (let t = 0; t < sek * 1000;) { const q = f(); A.S && (A.S.paused = true); __bild(q); t += q; } }, neu = i => { G.auto = i; G.von = -1; G.fest = false; G.t = 0; AC.lowFx = false; A.setP({ mode: 'gems' }); A.startOffline({ theme: 'meadow' }); };
    const out = { los: G.auto }; neu(0); lauf(20, 16.7); out.schnell = G.i;
    neu(0); lauf(60, () => 16 + 12 * (3 - Math.min(3, G.i))); out.langsam = [G.i, A.renderer.is3d, localStorage.arenaclash2_gfx];
    neu(0); lauf(40, 33.3); out.sparen = [G.i, !!G.fest];
    neu(0); lauf(60, () => [90, 80, 70, 60, 50, 45, 17][G.i]); out.uralt = [G.i, A.renderer.is3d]; return out; });
  ok(r.los === 2, 'Kleiner Bildschirm fängt mit Stufe 2 an (' + r.los + ')'); ok(r.schnell === 0, 'Flüssiges Gerät behält die höchste Stufe'); ok(r.langsam[0] >= 2 && r.langsam[0] <= 3 && r.langsam[1] && r.langsam[2] === JSON.stringify([r.langsam[0], await pg.evaluate(() => AC.VERSION)]), 'Langsames Gerät wird einfacher, bis es flüssig ist, und merkt es sich: ' + JSON.stringify(r.langsam));
  ok(r.sparen[0] === 0 && r.sparen[1], 'Stromsparmodus mit festen 30 Bildern: 3D-Welt bleibt, wie sie war ' + JSON.stringify(r.sparen)); ok(r.uralt[0] === 6 && !r.uralt[1], 'Sehr langsames Gerät landet bei der einfachen Grafik ' + JSON.stringify(r.uralt)); await pg.context().close(); };

/* 3) Pannen: Das Spiel läuft immer weiter */
const pannen = async () => {
  { const pg = await page(''); await pg.waitForTimeout(900); const r = await pg.evaluate(() => { const A = __ac; A.startOffline({ theme: 'night' }); A.step(30); return { gl: !!A.renderer.gl, no: A.gfx.no, is3d: A.renderer.is3d, sicht: getComputedStyle(document.getElementById('gl')).display, boden: A.renderer.g.getImageData(200, 200, 1, 1).data[3] }; });
    ok(!r.gl && r.no && !r.is3d && r.sicht === 'none' && r.boden === 255, 'Ohne Grafikkarte: gezeichnete Grafik wie früher ' + JSON.stringify(r)); await pg.context().close(); }
  { const pg = await page('&gfx=1'); const r = await pg.evaluate(async () => { const A = __ac, R = A.renderer; A.startOffline({ theme: 'snow' }); for (let i = 0; i < 4; i++) A.step(2); const o = [R.is3d], x = R.gl.gl.getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 120)); A.step(2); o.push(R.is3d, R.g.getImageData(200, 200, 1, 1).data[3]); x.restoreContext(); await new Promise(r => setTimeout(r, 200)); for (let i = 0; i < 5; i++) A.step(2); o.push(R.is3d, R.gl.err || ''); return o; });
    ok(r[0] && !r[1] && r[2] === 255 && r[3] && !r[4], 'Grafikkarte kurz weg (Handy war im Hintergrund): einfache Grafik, danach wieder 3D ' + JSON.stringify(r)); await pg.context().close(); }
  for (const [name, init] of [['Shader geht nicht', 'const l=WebGL2RenderingContext.prototype.getProgramParameter;let n=0;WebGL2RenderingContext.prototype.getProgramParameter=function(p,k){return k===this.LINK_STATUS&&++n>6?false:l.call(this,p,k);};'], ['Bild bleibt schwarz', 'const z=WebGL2RenderingContext.prototype;z.drawArrays=z.drawElementsInstanced=z.drawArraysInstanced=function(){};'], ['kein WebGL', 'const c=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(a,b){return a==="webgl2"?null:c.call(this,a,b);};']]) {
    const pg = await page('&gfx=2', { init }), r = await pg.evaluate(() => { const A = __ac; A.startOffline({ theme: 'meadow' }); for (let i = 0; i < 6; i++) A.step(2); return { is3d: A.renderer.is3d, err: AC.GL.err || '', boden: A.renderer.g.getImageData(200, 200, 1, 1).data[3], sicht: getComputedStyle(document.getElementById('gl')).display }; });
    ok(!r.is3d && r.boden === 255 && r.sicht === 'none', name + ': Spiel läuft mit einfacher Grafik weiter (' + r.err.slice(0, 60) + ')'); await pg.context().close(); }
  // Abgestürzt, während die ersten Bilder entstanden: nächstes Mal einfacher, beim zweiten Mal ohne 3D. Wer normal geht, merkt nichts
  const V = JSON.parse(fs.readFileSync(new URL('../version.json', import.meta.url))).v; const los = async t => { const pg = await page('', { init: echt, store: t ? { arenaclash2_gfx_t: JSON.stringify(t) } : {} }); await pg.waitForTimeout(1500); const r = await pg.evaluate(() => [__ac.gfx.auto, !!__ac.renderer.gl, localStorage.arenaclash2_gfx_t || '']); await pg.context().close(); return r; };
  const a = await los(null), b = await los([1, V]), c = await los([2, V]), d = await los([2, '1.0.0']);
  ok(a[0] === 2 && a[1] && !a[2] && b[0] === 4 && b[1] && c[0] === 6 && !c[1] && d[0] === 2 && d[1], 'Nach einem Absturz einfacher, nach zwei ohne 3D, mit der nächsten Fassung neuer Versuch ' + JSON.stringify([a, b, c, d]));
  // Mitten im ersten Bild: Merker steht, beim normalen Verlassen ist er weg
  const pg = await page('', { init: echt }); await pg.waitForFunction(() => __ac.renderer.gl, null, { timeout: 20000, polling: 60 }); const e = await pg.evaluate(() => { const A = __ac; A.startOffline({ theme: 'meadow' }); const a = localStorage.arenaclash2_gfx_t; dispatchEvent(new Event('pagehide')); return [a, localStorage.arenaclash2_gfx_t || '']; });
  ok(e[0] === JSON.stringify([1, V]) && !e[1], 'Merker für Abstürze steht nur, solange die ersten Bilder entstehen ' + JSON.stringify(e)); await pg.context().close(); };

/* 4) Einstellung Grafik mitten in der Runde, Menü danach */
const einstellung = async () => { const pg = await page('', { init: echt }); await pg.waitForFunction(() => __ac.renderer.gl, null, { timeout: 20000, polling: 60 });
  const auf = await pg.evaluate(() => { const A = __ac, R = A.renderer, o = []; A.startOffline({ theme: 'desert' }); A.step(2); A.openSettings(); for (const v of [2, 1, 0]) { document.querySelector('#gfxRow button[data-v="' + v + '"]').click(); A.step(1); o.push([R.is3d, R.gl.lev, A.P.settings.gfx, document.getElementById('gfxRow').hidden]); } return o; });
  ok(JSON.stringify(auf) === '[[false,2,2,false],[true,3,1,false],[true,2,0,false]]', 'Einstellung Grafik wirkt sofort: Einfach, Hoch, Auto ' + JSON.stringify(auf)); await pg.context().close(); };
await Promise.all([welten(), modi(1).then(() => auto()), modi(2), (async () => { await pannen(); await einstellung(); })()]);
if (errs.length) { fails++; console.log('Fehlermeldungen:', [...new Set(errs)].slice(0, 6)); }
await browser.close(); srv.close(); console.log(fails ? fails + ' FEHLER' : 'Grafik ok'); process.exit(fails ? 1 : 0);
