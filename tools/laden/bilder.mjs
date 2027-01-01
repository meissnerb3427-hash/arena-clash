// Macht die Bilder für Google Play und den App Store aus dem echten Spiel (Store-Fassung, 3D-Grafik), jedes in den Punktgrößen, die die Läden verlangen.
// Aufruf: node tools/laden/bilder.mjs [iphone ipad play falt grafik] [nur=kampf,boss]   Ergebnis in test-output/laden/bilder/, danach packt tools/laden/packen.py alles in eine ZIP
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), start = require('../../tests/serve.cjs');
const arg = process.argv.slice(2), nur = (arg.find(a => a.startsWith('nur=')) || '').slice(4).split(',').filter(Boolean), OUT = new URL('../../test-output/laden/bilder/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
/* b × h Punkte auf der Seite, d Bildpunkte je Punkt. Das fertige Bild ist b·d × h·d groß: iPhone 6,9 Zoll 2868×1320, iPad 13 Zoll 2752×2064, Play 1920×1080 */
const FORM = { iphone: { b: 956, h: 440, d: 3, laden: 'ios' }, ipad: { b: 1376, h: 1032, d: 2, laden: 'ios' }, play: { b: 960, h: 540, d: 2, laden: 'play' },
  /* Falt-Handys: Google verlangt ab April 2027 für neue Spiele und Updates mindestens drei Bilder, je eins im Verhältnis 1:1, 4:3 und 10:16. Jedes Format zeigt hier nur eine Szene */
  'falt-1x1': { b: 840, h: 840, d: 2, laden: 'play', nur: 'kampf' }, 'falt-4x3': { b: 1024, h: 768, d: 2, laden: 'play', nur: 'boss' }, 'falt-10x16': { b: 800, h: 1280, d: 2, laden: 'play', nur: 'freunde' } }, FALT = Object.keys(FORM).filter(k => k.startsWith('falt')), ART = arg.flatMap(a => a === 'falt' ? FALT : FORM[a] || a === 'grafik' ? [a] : []), los = ART.length ? ART : ['iphone', 'ipad', 'play', ...FALT, 'grafik'];
const PROFIL = { name: 'Du', trophies: 860, top: 860, games: 90, sel: 'nova', mode: 'gems', world: 'meadow', special: 1, coins: 2480, keys: 6, chests: ['holz', 'silber', 'gold'], seen: { tut: 1, ur: 1, skins: 1, stats: 1, fr: 1, trick: 9, t_nova: 9, t_mira: 9, t_kasimir: 9 }, st: {}, bt: { nova: 240, mira: 310, flora: 120, kasimir: 90, funke: 60, frost: 40 }, ur: 1, settings: { flash: 1 } };

/* Die Szenen: Überschrift und was zu sehen ist. Läuft in der Seite, A = Test-Zugriff */
const SZENEN = {
  kampf: ['22 Brawler. Eine Arena.', { welt: 'meadow', modus: 'gems', ich: 'nova', wo: [.5, .57], team: [['flora', -3.2, .6], ['kiwi', 3.1, 1.2]], gegner: [['frost', -2.4, -2.9], ['plopp', .9, -3.1], ['buddel', 3.9, -2.2]], sup: ['flora'] }],
  boss: ['Gemeinsam gegen König Groll', { welt: 'volcano', modus: 'boss', ich: 'mira', wo: [.5, .56], team: [['bollwerk', -3.6, -.9], ['flora', 3.4, .3]], boss: [0, -3.1], sup: ['mira'] }],
  freunde: ['Raum auf, Link schicken, losspielen', { lobby: 1 }],
  welten: ['Sechs Welten, jede spielt sich anders', { tipp: 1, welt: 'night', modus: 'zone', ich: 'kasimir', wo: [.5, .53], team: [['frost', -3.4, .9], ['gummi', 2.7, 1.1]], gegner: [['kiwi', -2.6, -2.6], ['nova', 1.2, -2.9], ['plopp', 4.1, -1.8]], sup: ['frost'] }],
  brawler: ['Jeder mit Angriff, Super und Trick', { brawler: 'mira' }],
  truhen: ['Spielen, Truhen öffnen, leveln', { truhe: 1 }],
  karten: ['Bau deine eigenen Karten', { bauen: 1 }],
};
const srv = await start(9449), br = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), err = [], ALLE = Object.keys(SZENEN).filter(k => !nur.length || nur.includes(k));
async function seite(f) {
  const c = await br.newContext({ viewport: { width: f.b, height: f.h }, deviceScaleFactor: f.d, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => err.push(e.message));
  await p.addInitScript(o => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { if (window.__halt) { window.__next = f; return 0; } return raf(f); }; let q = 77; Math.random = () => { q = q * 16807 % 2147483647; return q / 2147483647; }; if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify({ ...o, own: Object.fromEntries('funke nova brocken junkie flora volt gummi glut mira frost wirbel rex schatten bumm bollwerk stachel hein buddel kiwi buh kasimir plopp'.split(' ').map(k => [k, 1])), lv: { nova: 5, mira: 6, flora: 4, kasimir: 3 } })); }, PROFIL);
  await p.goto(`http://localhost:9449/index.html?season=none&laden=${f.laden}&gfx=3&local=1`); await p.waitForFunction(() => window.__ac && document.fonts); await p.evaluate(() => document.fonts.load('40px "Lilita One"')); return p;
}
const weiter = p => p.evaluate(() => { for (let i = 0; i < 2; i++) { const f = window.__next; if (f) f(performance.now()); } });
async function szene(p, o, f = {}) {
  await p.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const r = document.querySelector('#rotate button'); if (r) r.click(); });
  if (o.modus) {
    await p.evaluate(async o => {
      const A = __ac, T = AC.T; __halt = true; await new Promise(r => setTimeout(r, 60)); A.lvl = 4; A.setP({ mode: o.modus, sel: o.ich, world: o.welt }); A.startOffline({ theme: o.welt });
      const S = A.S, W = S.view, me = S.me, malt = A.renderer.draw, us = W.units.filter(u => !u.npc), mein = us.filter(u => u.team === me.team && u !== me), ihr = us.filter(u => u.team !== me.team), boss = W.units.find(u => u.npc === 2);
      const zeig = AC.FX.prototype.process; AC.FX.prototype.process = () => {}; A.renderer.draw = () => {}; A.step(200, 1 / 30);   // Runde anlaufen lassen, ohne jedes Bild zu zeichnen und ohne Zahlen über den Köpfen
      const mx = W.MW * T * o.wo[0], my = W.MH * T * o.wo[1], frei = (x, y) => { let b, d = 1e9; for (let i = 0; i < W.map.length; i++) if (!W.map[i]) { const u = (i % W.MW + .5) * T, v = ((i / W.MW | 0) + .5) * T, e = Math.hypot(u - x, v - y) + (platz.some(p => Math.hypot(p[0] - u, p[1] - v) < T * 1.2) ? 1e6 : 0); if (e < d) { d = e; b = [u, v]; } } platz.push(b); return b; }, platz = [];
      const paare = [[me, frei(mx, my)]]; (o.team || []).forEach(([k, x, y], i) => { const u = mein[i]; W.swap(u, k, 0, 4); paare.push([u, frei(mx + x * T, my + y * T)]); }); (o.gegner || []).forEach(([k, x, y], i) => { const u = ihr[i]; W.swap(u, k, 0, 4); paare.push([u, frei(mx + x * T, my + y * T * o.eng)]); }); if (boss) paare.push([boss, [mx + o.boss[0] * T, my + o.boss[1] * T]]);
      const halt = () => { for (const [u, [x, y]] of paare) { if (!u.alive) W.respawn && W.respawn(u); u.x = x; u.y = y; u.vx = u.vy = 0; u.hp = Math.max(u.hp, u.maxHp * .62); u.ammo = 3; u.shieldUntil = 0; } }, feind = u => paare.map(p => p[0]).filter(v => v.team !== u.team).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
      for (let i = 0; i < 40; i++) { halt(); A.step(1, 1 / 30); } halt(); W.bullets.length = W.lobs.length = W.events.length = 0; for (const u of W.units) u._hitT = u._flash = u.flash = 0; AC.FX.prototype.process = function (ev, ...r) { return zeig.call(this, ev.filter(e => !/^(dmg|heal)$/.test(e.k)), ...r); };   // Kamera kommt nach
      for (const [u] of paare) { if (u === boss) continue; const f = feind(u), a = Math.atan2(f.y - u.y, f.x - u.x); u.ang = a; u.lastAtk = -9; if ((o.sup || []).includes(u.type)) { u.sup = 1; W.superAtk(u, a, f.x, f.y); } else W.attack(u, a, f.x, f.y); }
      for (let i = 0; i < 5; i++) { A.step(1, 1 / 30); for (const [u, [x, y]] of paare) if (!u.dash && !u.air) { u.x = x; u.y = y; } }
      if (boss) { W.bossSet('stomp', 1); W.boss.t = .72; boss.ang = 1.35; boss._lg = null; }   // Der Boss holt zum Stampfen aus und sieht dabei zu uns
      for (const u of W.units) u.flash = 0; A.S.paused = true; A.ui.hint = ''; A.ui.banner = null; document.getElementById('pause').classList.remove('on'); A.renderer.draw = function (v, m, fx, ...r) { if (!o.tipp) { fx.tip = null; fx.tips = []; } return malt.call(this, v, m, fx, ...r); };
    }, { ...o, eng: f.h < 500 ? .76 : 1 }); await weiter(p);
  } else if (o.lobby) {
    await p.evaluate(() => __ac.show('friends')); await p.evaluate(() => document.getElementById('createRoom').click()); await p.waitForSelector('#lobby.on');
    await p.evaluate(() => { const L = __ac.L; [['Mia', 'flora', 0], ['Ben', 'rex', 1], ['Lena', 'kasimir', 0], ['Tim', 'frost', 1], ['Jo', 'kiwi', 1]].forEach(([n, b, t], i) => L.players.push({ pid: 'x' + n, tok: n, name: n, brawler: b, skin: 0, rk: 2 + i % 4, lv: 3 + i, team: t, w: i, n: 6 })); L.mode = 'ball'; __ac.show('lobby', false); lMode.click(); suOk.click(); }); await p.waitForTimeout(700);
  } else if (o.brawler) { await p.evaluate(k => { __ac.setP({ sel: k }); __ac.show('home', false); __ac.show('brawlers', false); }, o.brawler); await p.waitForTimeout(500); }
  else if (o.truhe) { await p.evaluate(() => { for (const k of ['hein', 'buddel', 'kiwi', 'kasimir', 'plopp', 'buh']) delete __ac.P.own[k]; __ac.show('home', false); __ac.show('chests', false); }); await p.waitForTimeout(400); }
  else if (o.bauen) {
    await p.evaluate(() => { const m = AC.MAPS[0]; __ac.setP({ maps: [{ c: m.c, n: 'Meine Burg' }] }); __ac.show('maps', false); }); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('#mpOwn .mapc:nth-child(2)').click()); await p.evaluate(() => document.getElementById('mwEdit').click()); await p.waitForTimeout(900);
  }
}
/* Überschrift oben, darunter das Spiel im Rahmen */
async function rahmen(p, f, titel, roh, datei) {
  const q = await p.context().newPage(); await q.goto('http://localhost:9449/datenschutz.html'); await q.evaluate(() => document.fonts.load('40px "Lilita One"'));
  await q.evaluate(([t, u, b, h]) => { const k = Math.min(b / 956, h / 440) * (h / b > .6 ? 1.05 : 1), kopf = Math.round((h / b > .6 ? 92 : 66) * k); document.body.style.cssText = 'margin:0;overflow:hidden;background:#1b1240'; document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:radial-gradient(ellipse at 50% 0%,#8a5cf0 0%,#4b2fb0 38%,#1b1240 100%)"><div style="position:absolute;inset:0;opacity:.07;background:repeating-linear-gradient(45deg,#fff 0 3px,transparent 3px 34px)"></div>
    <div style="position:absolute;left:0;right:0;top:0;height:${kopf}px;display:flex;align-items:center;justify-content:center;font:${Math.round(38 * k)}px 'Lilita One';color:#ffd23f;text-shadow:0 ${3 * k}px 0 #7a3c08,0 ${6 * k}px 0 rgba(0,0,0,.3);white-space:nowrap">${t}</div>
    <img src="${u}" style="position:absolute;left:50%;top:${kopf}px;height:${h - kopf + 14 * k}px;transform:translateX(-50%);border-radius:${18 * k}px ${18 * k}px 0 0;box-shadow:0 0 0 ${4 * k}px #ffd23f,0 ${10 * k}px ${40 * k}px rgba(0,0,0,.6)"></div>`; return document.querySelector('img').decode(); }, [titel, 'data:image/png;base64,' + roh.toString('base64'), f.b, f.h]);
  await q.screenshot({ path: datei, type: 'jpeg', quality: 93 }); await q.close();   // JPEG hat keine Durchsichtigkeit, die lehnen beide Läden ab
}
const t0 = Date.now(); for (const a of los.filter(a => FORM[a])) await (async a => {
  const f = FORM[a]; for (const k of ALLE) { if (f.nur && f.nur !== k) continue; const n = Object.keys(SZENEN).indexOf(k) + 1, p = await seite(f); try { await szene(p, SZENEN[k][1], f); const roh = await p.screenshot(); if (process.env.ROH) fs.writeFileSync(OUT + `${a}-${n}-${k}-roh.png`, roh); await rahmen(p, f, SZENEN[k][0], roh, OUT + `${a}-${n}-${k}.jpg`); console.log(`${a}-${n}-${k}.jpg`, f.b * f.d + '×' + f.h * f.d, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } catch (e) { err.push(a + ' ' + k + ': ' + e.message.split('\n')[0]); } await p.context().close(); }
})(a);
/* Kopfbild für Google Play, 1024×500: Titel in der Mitte, denn die Ränder schneidet Play manchmal ab */
if (los.includes('grafik') && !nur.length) {
  const f = { b: 1024, h: 500, d: 1, laden: 'play' }, p = await seite(f); p.removeAllListeners('pageerror'); /* gleich verschwindet das Spiel aus der Seite */ await szene(p, SZENEN.kampf[1]); await p.evaluate(() => { document.getElementById('game').style.visibility = 'hidden'; }); const welt = await p.screenshot();
  await p.evaluate(async u => {
    __halt = false; document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:#1b1240"><img src="${u}" style="position:absolute;inset:-14px;width:1052px;height:528px;filter:blur(3px) saturate(1.1)"><div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 34%,rgba(58,30,140,.5) 0%,rgba(30,14,84,.86) 78%)"></div><canvas width="1024" height="500" style="position:absolute;inset:0"></canvas>
      <div style="position:absolute;left:0;right:0;top:44px;text-align:center;font:118px/1 'Lilita One';color:#ffd23f;text-shadow:0 6px 0 #b3600f,0 12px 0 rgba(0,0,0,.35);transform:rotate(-2deg);white-space:nowrap">ARENA CLASH</div></div>`; await document.querySelector('img').decode();
    const g = document.querySelector('canvas').getContext('2d'), put = (type, x, y, s, a) => { g.save(); g.fillStyle = 'rgba(8,4,28,.45)'; g.beginPath(); g.ellipse(x, y + 17 * s, 22 * s, 7 * s, 0, 0, 7); g.fill(); g.translate(x, y); g.scale(s, s); AC.drawBrawler(g, type, a, 0, { t: 1, mv: 0, noBlink: 1, cheer: 1 }); g.restore(); };
    [['kiwi', 128, 384, 3.1, 1.2], ['gummi', 896, 388, 3.1, 1.95], ['frost', 254, 372, 3.4, 1.3], ['flora', 772, 374, 3.4, 1.85], ['mira', 384, 398, 3.9, 1.4], ['kasimir', 642, 398, 3.9, 1.75], ['bollwerk', 513, 408, 4.1, 1.57]].forEach(o => put(...o));
  }, 'data:image/png;base64,' + welt.toString('base64')); await p.waitForTimeout(120); await p.screenshot({ path: OUT + 'play-kopfbild.jpg', type: 'jpeg', quality: 95 }); console.log('play-kopfbild.jpg 1024×500', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await p.context().close();
}
await br.close(); srv.close(); console.log(err.length ? 'FEHLER\n' + [...new Set(err)].join('\n') : 'ok'); process.exit(err.length ? 1 : 0);
