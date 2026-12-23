/* Prüft Musik und Ton im echten Browser: startet nach der ersten Berührung, wechselt bei Spielbeginn und
   -ende, wird in der Pause leiser, reagiert auf den Schalter „Musik“ und schweigt im Hintergrund.
   Aufruf: node tests/audio.mjs */
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const start = require('./serve.cjs');
const PORT = 9100 + Math.floor(Math.random() * 100);
const srv = await start(PORT);
const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1024, height: 600 } });
const errs = [];
pg.on('pageerror', e => errs.push(e.message));
pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
let failed = 0;
const ok = (c, msg) => { if (!c) failed++; console.log((c ? 'OK   ' : 'FEHLT') + ' ' + msg); };
const mus = () => pg.evaluate(() => { const M = AC.Music; return { cur: M.cur, want: M.want, bpm: M.trk ? M.trk.bpm : 0, theme: M.opt.theme, int: M.int, duck: M.ducked, bar: M.bar, step: M.step }; });
const until = async (fn, ms = 1500) => { const t0 = Date.now(); let m; while (Date.now() - t0 < ms) { m = await mus(); if (fn(m)) return m; await pg.waitForTimeout(40); } return m; };
await pg.addInitScript(() => { if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify({ name: 'Ohr', trophies: 5, settings: { lvl: 1 }, own: {} })); });
await pg.goto(`http://localhost:${PORT}/index.html`);
await pg.waitForFunction(() => window.__ac);

// Töne: Jeder Name, den das Spiel abspielt, gibt es wirklich, und jeder Ton ist hörbar, aber nicht zu laut (offline gerechnet, vor dem Begrenzer)
{
  const names = await pg.evaluate(() => AC.Audio.names), used = new Set(), src = ['render.js', 'main.js'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
  for (const c of src.matchAll(/udio\.play\(([^;]*?)[,)]/g)) for (const n of c[1].matchAll(/'([a-z_]+)'/g)) used.add(n[1]);
  const je = await pg.evaluate(() => AC.BRAWLER_KEYS); for (const v of ['shot_', 'tk_']) if (used.delete(v)) for (const k of je) used.add(v + k);   // für jeden Brawler ein eigener: Schuss und Trick
  const weg = [...used].filter(n => !names.includes(n) && !['charge', 'call'].includes(n)); ok(used.size > 30 && !weg.length, `Alle ${used.size} benutzten Töne gibt es` + (weg.length ? ', es fehlen: ' + weg : ''));
  const laut = await pg.evaluate(async names => { const A = AC.Audio, sr = 22050, keep = [A.ctx, A.master, A.noiseBuf, A.on], nb = new AudioBuffer({ length: sr, sampleRate: sr }), d = nb.getChannelData(0), out = []; for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
    for (const n of names) { const oc = new OfflineAudioContext(1, sr * 1.6, sr); Object.defineProperty(oc, 'state', { value: 'running' }); A.ctx = oc; A.master = oc.createGain(); A.master.gain.value = .9; A.master.connect(oc.destination); A.noiseBuf = nb; A.on = true; A.last = {}; A.play(n, 1);
      const L = (await oc.startRendering()).getChannelData(0); let peak = 0, best = 0; for (let i = 0; i < L.length; i += 2205) { let s = 0; for (let j = i; j < Math.min(L.length, i + 2205); j++) { s += L[j] * L[j]; peak = Math.max(peak, Math.abs(L[j])); } best = Math.max(best, Math.sqrt(s / 2205)); } out.push([n, +peak.toFixed(2), +(20 * Math.log10(best || 1e-9)).toFixed(1)]); }
    [A.ctx, A.master, A.noiseBuf, A.on] = keep; A.last = {}; return out; }, names);
  if (process.env.LOG) for (const l of laut.sort((a, b) => b[2] - a[2])) console.log('     ', l[0].padEnd(16), 'Spitze', l[1], 'Lautstärke', l[2], 'dB');
  const falsch = laut.filter(l => l[2] < -38 || l[2] > -5 || l[1] > 1.35); ok(laut.length > 50 && !falsch.length, `${laut.length} Töne gemessen: ${Math.min(...laut.map(l => l[2]))} bis ${Math.max(...laut.map(l => l[2]))} dB` + (falsch.length ? ', auffällig: ' + JSON.stringify(falsch) : ''));
}

let m = await mus();
ok(m.cur === null && m.want === 'menu', 'Vor der ersten Berührung ist es still, die Menü-Musik steht bereit');
await pg.mouse.click(20, 300);
m = await until(m => m.cur === 'menu');
ok(m.cur === 'menu', 'Nach dem ersten Klick läuft die Menü-Musik');
await pg.waitForTimeout(500);
const m1 = await mus(); await pg.click('#toBrawlers');
await pg.waitForTimeout(400);
m = await mus();
ok(m.cur === 'menu' && (m.bar > m1.bar || m.step !== m1.step), 'Beim Menüwechsel läuft sie ohne Neustart weiter');

await pg.evaluate(() => { __ac.setP({ mode: 'gems' }); __ac.startOffline({ theme: 'volcano' }); });
m = await until(m => m.cur === 'battle');
ok(m.cur === 'battle' && m.theme === 'volcano' && m.bpm === 146, `Im Spiel läuft die Kampfmusik in der Farbe der Welt (Vulkan, ${m.bpm} BPM)`);
await pg.keyboard.press('Escape'); m = await until(m => m.duck);
ok(m.duck, 'In der Pause wird die Musik leiser und dumpfer');
await pg.keyboard.press('Escape'); m = await until(m => !m.duck);
ok(!m.duck, 'Nach der Pause ist sie wieder normal');
await pg.evaluate(() => { __ac.S.view.timeLeft = 25; }); m = await until(m => m.int === 1);
ok(m.int === 1, 'In den letzten 30 Sekunden wird sie schneller');

await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
m = await until(m => m.cur === null);
const paused = await pg.evaluate(() => __ac.S.paused && document.getElementById('pause').classList.contains('on'));
ok(m.cur === null && paused, 'App im Hintergrund: Musik aus und das Offline-Spiel hält an');
const ton = s => pg.waitForFunction(s => AC.Audio.ctx.state === s, s, { timeout: 4000 }).then(() => true, () => false); ok(await ton('suspended'), 'Danach schläft die ganze Tonausgabe (spart Akku)');
await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
m = await until(m => m.cur === 'battle');
ok(m.cur === 'battle' && await ton('running'), 'Wieder im Vordergrund: die Musik läuft weiter');
await pg.evaluate(async () => { const zeig = h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, warte = ms => new Promise(r => setTimeout(r, ms)); for (const ms of [20, 199, 201, 205, 230]) { zeig(true); await warte(ms); zeig(false); await warte(60); } });
m = await until(m => m.cur === 'battle'); ok(m.cur === 'battle' && await ton('running'), 'Schnell hin und her gewechselt: Der Ton bleibt nicht weg');
await pg.click('#resume');

await pg.evaluate(() => { const w = __ac.S.view; w.score = [3, 1]; w.finish({ winTeam: 0 }); });
await pg.waitForFunction(() => document.getElementById('result').classList.contains('on'), null, { timeout: 5000 });
m = await mus();
ok(m.cur === null, 'Beim Ergebnis verstummt die Kampfmusik für die Fanfare');
m = await until(m => m.cur === 'menu', 4500);
ok(m.cur === 'menu', 'Danach kommt die Menü-Musik zurück');
await pg.click('#rNext');
await pg.click('#setBtn');
await pg.click('#settings .seg[data-key="music"] button[data-v="0"]'); m = await until(m => m.cur === null);
const saved = await pg.evaluate(() => JSON.parse(localStorage.getItem('arenaclash2_profile')).settings.music);
ok(m.cur === null && saved === 0, 'Schalter „Musik: Aus“ stoppt sie und wird gespeichert');
await pg.click('#settings .seg[data-key="music"] button[data-v="1"]'); m = await until(m => m.cur === 'menu');
ok(m.cur === 'menu', 'Schalter „Musik: An“ startet sie wieder');

ok(!errs.length, 'Keine Fehler im Browser' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close(); srv.close();
console.log(failed ? failed + ' Prüfungen fehlgeschlagen' : 'Alle Ton-Prüfungen ok');
process.exit(failed ? 1 : 0);
