// Freunde: Wer zusammen in einem Raum war, steht danach in der Liste, sieht, wer da ist, und lädt mit einem Tipp ein. Dazu die Lobby mit den Figuren, Sprechblasen, die Karte eines Mitspielers,
// Rauswerfen und die Raumübergabe, wenn der Gastgeber geht. Echte WebRTC-Verbindungen zwischen getrennten Browsern, nur der Vermittler von PeerJS ist nachgebaut.
// Aufruf: npm run freunde   (NUR=1 nur der erste Teil, NUR=2 auch die Raumübergabe, NUR=4 nur die zehn Bildschirme)
// ECHT=1: mit dem echten Vermittler statt dem nachgebauten. Braucht offenes Internet, läuft bei GitHub (.github/workflows/netz.yml)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); const start = require('./serve.cjs');
import { peers, aus, wire, direkt, ARGS } from './vermittler.mjs';
const ECHT = !!process.env.ECHT, PORT = 9600 + Math.floor(Math.random() * 50), URL0 = `http://localhost:${PORT}/index.html?season=none`;
const srv = await start(PORT), browser = await chromium.launch({ args: ARGS });
let fail = 0; const t0 = Date.now(), ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m + (c || x === undefined ? '' : ' → ' + JSON.stringify(x)) + ` (${((Date.now() - t0) / 1000).toFixed(1)} s)`); if (!c) fail++; return c; };
const errs = [];
const PROFIL = { ur: 1, mode: 'bounty', seen: { ur: 1, tut: 1, skins: 1, stats: 1 }, st: {}, own: { flora: 1, volt: 1, mira: 1, rex: 1 }, settings: { sound: 0, music: 0 } };
async function page(name, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 760, height: 430 }, ...o.ctx }); if (!ECHT) { await wire(ctx, o.fest); await direkt(ctx); }
  await ctx.addInitScript(P => { if (!localStorage.getItem('arenaclash2_profile')) localStorage.setItem('arenaclash2_profile', JSON.stringify(P)); }, { ...PROFIL, name, sel: o.b || 'funke', ...o.P });
  const p = await ctx.newPage(); p._n = name;
  p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load|WebSocket/.test(m.text())) errs.push(name + ': ' + m.text()); });
  await p.goto(URL0); await p.waitForFunction(() => window.__ac);
  return p;
}
const wait = (p, f, a, ms = 12000) => p.waitForFunction(f, a, { timeout: ms * (ECHT ? 3 : 1) }).then(() => true, () => false);
const create = async p => { await p.click('#toFriends'); await p.fill('#fName', p._n); await p.click('#createRoom'); await wait(p, () => window.__ac.L && window.__ac.L.code); return p.innerText('#lCode'); };
const join = async (p, code) => { await p.click('#toFriends'); await p.fill('#fName', p._n); await p.fill('#joinCode', code); await p.click('#joinRoom'); };
const names = p => p.evaluate(() => __ac.L ? __ac.L.players.map(x => x.name).sort().join() : ''), scr = p => p.evaluate(() => (document.querySelector('.scr.on') || {}).id || (__ac.S ? 'Runde' : ''));
const inRoom = (p, n, ms) => wait(p, n => window.__ac.L && window.__ac.L.myPid && !window.__ac.L.retry && window.__ac.L.players.length === n && document.querySelector('.scr.on') && document.querySelector('.scr.on').id === 'lobby', n, ms);
const list = p => p.evaluate(() => __ac.P.fr.map(f => f.n + ':' + f.b).sort().join()), row = (p, n, box = '#frList') => p.locator(box + ' .frd', { hasText: n }), text = (p, n, box) => row(p, n, box).locator('small').innerText();
const says = (p, t, ms) => wait(p, t => [...document.querySelectorAll('#toast')].some(e => e.textContent.includes(t)), t, ms), frage = async p => { await p.waitForSelector('#confirm.on'); const t = await p.innerText('#confirm'); return t; };
const yes = p => p.click('#cYes');

/* ---------- Anna, Ben und Cem ---------- */
async function clique() {
  const [A, B, C] = await Promise.all([page('Anna', { b: 'mira' }), page('Ben', { b: 'rex' }), page('Cem', { b: 'flora' })]);
  ok(await A.evaluate(() => { __ac.show('friends'); const t = document.getElementById('frSay').textContent; __ac.show('home', false); return /Raum war/.test(t) && !__ac.FR.wire; }), 'Ohne Freunde: Die Seite erklärt, wie jemand in die Liste kommt, und das Spiel meldet sich nirgends an');
  const code = await create(A); await join(B, code); await inRoom(B, 2); await join(C, code);   // Ben ist zuerst da: Er übernimmt später den Raum
  ok((await Promise.all([A, B, C].map(p => inRoom(p, 3)))).every(Boolean), 'Drei Geräte in einem Raum');
  ok(await wait(A, () => window.__ac.P.fr.length === 2) && await list(A) === 'Ben:rex,Cem:flora' && await wait(B, () => window.__ac.P.fr.length === 2) && await list(B) === 'Anna:mira,Cem:flora' && await wait(C, () => window.__ac.P.fr.length === 2), 'Danach stehen alle bei allen in der Freundesliste', [await list(A), await list(B)]);
  ok(!(await B.evaluate(() => JSON.stringify(__ac.L.players).match(/tok|erbt/))), 'Geheimes bleibt beim Gastgeber'); ok(await says(A, 'Freundesliste'), 'Beim ersten Mal erklärt es eine Meldung');
  // Die Bühne
  const st = await B.evaluate(() => [...document.querySelectorAll('#plist .pl')].map(e => e.className.replace('pl', '').trim() + '|' + e.querySelector('.n').textContent.replace(/\d+$/, '') + '|' + e.querySelector('.s').textContent));
  ok(st.length === 6 && st.filter(s => /^(t1 )?me\|Ben\|Rostbert$/.test(s)).length === 1 && st.filter(s => /^(t1)?\|(Anna\|Hexlinde|Cem\|Florabell)$/.test(s)).length === 2 && st.filter(s => /empty.*Freier Platz/.test(s)).length === 3, 'Bühne: sechs Plätze, jede Figur mit Name und Brawler', st);
  const ink = p => p.evaluate(() => [...document.querySelectorAll('#plist .pl:not(.empty) .lf')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { n++; h = (h * 31 + d[i - 1] + d[i - 2] * 7 + i) % 1e9; } return { n, h }; }));
  await B.waitForTimeout(300); const i1 = await ink(B); await B.waitForTimeout(500); const i2 = await ink(B); ok(i1.length === 3 && i1.every(v => v.n > 3000) && i2.every((v, i) => v.h !== i1[i].h), 'Alle drei Figuren sind gezeichnet und bewegen sich', [i1, i2]);
  // Sprechblasen: Knopf, Taste, bei allen zu sehen, nicht als Dauerfeuer
  const bub = p => p.evaluate(() => [...document.querySelectorAll('#plist .pl')].filter(e => !e.querySelector('.lb').hidden).map(e => e.querySelector('.n').textContent.replace(/\d+$/, '')).join());
  await B.click('#lEmo'); ok(await B.evaluate(() => { const p = document.getElementById('emoPanel'), r = p.getBoundingClientRect(); return p.classList.contains('on') && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), 'Der Knopf mit der Sprechblase öffnet die Tafel'); await B.click('#emoPanel button:nth-child(2)');
  ok((await Promise.all([A, B, C].map(p => wait(p, () => [...document.querySelectorAll('#plist .pl')].some(e => !e.querySelector('.lb').hidden && /Ben/.test(e.textContent)))))).every(Boolean) && await bub(A) === 'Ben', 'Bens Sprechblase steht bei allen dreien über Ben', [await bub(A), await bub(B), await bub(C)]);
  await A.evaluate(() => { window.__e = 0; const o = AC.Audio.play; AC.Audio.play = function (n) { if (n === 'emote') window.__e++; return o.apply(this, arguments); }; }); const t8 = Date.now(); for (let i = 0; i < 12; i++) await C.keyboard.press('Digit' + (1 + i % 8)); const hoechstens = 1 + Math.floor((Date.now() - t8) / 1200); await A.waitForTimeout(900);   // Auf einem ausgelasteten Rechner dauern zwölf Tasten länger als die Pause von 1,2 s, dann darf eine zweite kommen
  const blasen = await A.evaluate(() => window.__e); ok(blasen >= 1 && blasen <= hoechstens && blasen < 4, `Zwölfmal schnell gedrückt: nur ${hoechstens > 1 ? 'alle 1,2 Sekunden ' : ''}eine Sprechblase`, [blasen, hoechstens]); await A.waitForTimeout(2300); ok(await bub(A) === '', 'Nach zwei Sekunden ist sie wieder weg');
  // Karte eines Mitspielers
  await C.locator('#plist .pl', { hasText: 'Ben' }).click(); await C.waitForSelector('#mate.on'); let t = await C.innerText('#mate'); ok(/Ben/.test(t) && /Rostbert/.test(t) && /noch keine Runde/.test(t) && !/RAUSWERFEN|ANDERE TEAM/.test(t), 'Gast tippt auf Ben: Karte ohne Knöpfe des Gastgebers', t); await C.keyboard.press('Escape'); ok(!(await C.locator('#mate.on').count()) && await scr(C) === 'lobby', 'Escape schließt nur die Karte');
  await A.locator('#plist .pl', { hasText: 'Ben' }).click(); const t1 = await A.evaluate(() => __ac.L.players.find(p => p.name === 'Ben').team); await A.click('#maTeam'); ok(await A.evaluate(() => __ac.L.players.find(p => p.name === 'Ben').team) === 1 - t1 && await wait(B, t => window.__ac.L.players.find(p => p.name === 'Ben').team === t, 1 - t1), 'Gastgeberin schickt Ben ins andere Team');
  await A.locator('#plist .pl.empty').first().click(); await A.waitForSelector('#invite.on'); ok(await A.evaluate(c => document.getElementById('ivCode').textContent === c, code), 'Tippen auf einen freien Platz öffnet „Freunde einladen“');
  // QR-Code: das Bild zeigt genau AC.qr mit dem Link zu diesem Raum
  ok(await A.evaluate(c => { const cv = document.getElementById('ivQr'), g = cv.getContext('2d'), m = ['https://meissnerb3427-hash.github.io/arena-clash/', location.origin + location.pathname, location.origin + '/'].map(u => AC.qr(u + '?raum=' + c)).find(m => m && cv.width % (m.length + 8) === 0 && m.every((r, y) => r.every((v, x) => { const k = cv.width / (m.length + 8), d = g.getImageData((x + 4.5) * k | 0, (y + 4.5) * k | 0, 1, 1).data; return d[0] < 90 === !!v; }))); return !!m && g.getImageData(3, 3, 1, 1).data[0] === 255; }, code), 'QR-Code mit dem Link zu diesem Raum, mit hellem Rand');
  await A.keyboard.press('Escape');
  // Eine Runde zusammen, Ergebnis zählt in der Liste
  await A.evaluate(() => { const L = __ac.L; L.players.forEach(p => p.team = p.name === 'Cem' ? 1 : 0); __ac.lvl = 1; }); await A.click('#lStart'); await wait(B, () => window.__ac.S && window.__ac.S.kind === 'client' && window.__ac.S.view.snapN > 5);
  await A.evaluate(() => { const w = __ac.S.view; w.score[0] = 100; w.timeLeft = .05; }); ok((await Promise.all([A, B, C].map(p => wait(p, () => document.getElementById('result').classList.contains('on'), null, 20000)))).every(Boolean), 'Eine Runde zusammen gespielt');
  const n = await A.evaluate(() => __ac.P.fr.map(f => f.n + f.r + f.w).sort().join()); ok(n === 'Ben11,Cem10', 'Anna: mit Ben im Team gewonnen, gegen Cem nur gespielt', n); ok(await C.evaluate(() => __ac.P.fr.map(f => f.r + '' + f.w).join()) === '10,10', 'Cem hat verloren: zwei Runden, kein Sieg');
  await Promise.all([A, B, C].map(p => p.click('#rNext'))); ok((await Promise.all([A, B, C].map(p => inRoom(p, 3)))).every(Boolean) && /Anna \(du\), .*1 Sieg in diesem Raum/.test(await A.locator('#plist .pl.me').getAttribute('aria-label')), 'Danach stehen alle wieder auf der Bühne, die Siege daneben', await A.locator('#plist .pl.me').getAttribute('aria-label'));
  return { A, B, C, code };
}
const stop = e => ok(false, 'Abbruch: ' + e.message.split('\n').slice(0, 3).join(' '));
if (process.env.NUR === '4') { await schirme().catch(stop); await ende(); }
console.log('--- Raum, Bühne, Sprechblasen'); const { A, B, C, code } = await clique().catch(e => { ok(false, 'Abbruch: ' + e.message.split('\n')[0]); return {}; });
if (process.env.NUR === '1' || !A) { await ende(); }

async function uebergabe() {
  console.log('--- Der Gastgeber geht');
  await A.evaluate(() => { __ac.L.mode = 'zone'; __ac.L.fill = 0; }); const vorher = await A.evaluate(() => __ac.L.players.map(p => p.name + p.team + (p.w | 0)).sort().join()), z = await A.evaluate(() => __ac.L.tally);
  await A.click('#lLeave'); const t = await frage(A); ok(/Ben|Cem/.test(t) && /Gastgeber/.test(t), 'Anna geht: Die Frage sagt, wer weitermacht', t); await yes(A); ok(await scr(A) !== 'lobby' && await A.evaluate(() => !__ac.L), 'Anna ist draußen');
  ok(await inRoom(B, 2, 20000) && await inRoom(C, 2, 20000), 'Ben und Cem sind nach kurzer Zeit wieder zusammen', [await scr(B), await scr(C), await names(B), await names(C)]);
  const h = await B.evaluate(() => ({ host: __ac.L.net.isHost, code: __ac.L.code, mode: __ac.L.mode, fill: __ac.L.fill, pl: __ac.L.players.map(p => p.name + p.team + (p.w | 0)).sort().join() })), h2 = await C.evaluate(() => ({ host: __ac.L.net.isHost, code: __ac.L.code, mode: __ac.L.mode, pl: __ac.L.players.map(p => p.name + p.team + (p.w | 0)).sort().join() }));
  ok(h.host && !h2.host && h.code === code && h2.code === code && h.mode === 'zone' && h2.mode === 'zone' && h.fill === 0, 'Derselbe Code, Ben ist Gastgeber, alle Einstellungen sind geblieben', [h, h2]); ok(h.pl === vorher.split(',').filter(s => !/Anna/.test(s)).join() && h2.pl === h.pl, 'Teams und Siege auch', [vorher, h.pl, h2.pl, z]);
  // Anna sieht beide online, kommt mit einem Tipp zurück und bekommt ihren Sieg wieder
  await A.evaluate(() => __ac.show('friends', false)); ok(await wait(A, () => window.__ac.FR.count === 2, null, 15000), 'Anna sieht in der Liste: Beide sind da', await A.innerText('#frList')); ok(await wait(A, () => [...document.querySelectorAll('#frList .frd')].some(e => /Ben/.test(e.textContent) && /Zonenkampf · 2\svon\s6/.test(e.textContent) && /BEITRETEN/.test(e.textContent)), null, 14000), 'Bei Ben steht sein Raum, der Knopf heißt BEITRETEN', await A.innerText('#frList'));
  ok(/ist in einem Raum/.test(await text(A, 'Cem')) && await row(A, 'Cem').locator('.btn').innerText() === 'EINLADEN', 'Cem ist nur Gast: Sein Raum bleibt geheim', await text(A, 'Cem')); await row(A, 'Ben').locator('.btn').click();
  ok(await inRoom(A, 3) && await B.evaluate(() => __ac.L.players.find(p => p.name === 'Anna').w) === 1 && !(await A.evaluate(() => __ac.L.net.isHost)), 'Ein Tipp, und Anna ist als Gast zurück, mit ihrem Sieg', await B.evaluate(() => __ac.L.tally));
  // Mitten in der Runde
  await B.evaluate(() => { __ac.L.fill = 1; }); await B.click('#lStart'); await Promise.all([A, C].map(p => wait(p, () => window.__ac.S && window.__ac.S.kind === 'client' && window.__ac.S.view.snapN > 5))); await B.click('#pauseBtn'); await B.click('#quit'); const t2 = await frage(B); ok(/weiter/.test(t2), 'Ben gibt mitten in der Runde auf', t2); await yes(B);
  ok(await inRoom(A, 2, 20000) && await inRoom(C, 2, 20000), 'Anna und Cem stehen danach wieder zusammen in der Lobby', [await scr(A), await scr(C)]); ok(await A.evaluate(c => __ac.L.code === c, code) && (await A.evaluate(() => __ac.L.net.isHost)) !== (await C.evaluate(() => __ac.L.net.isHost)), 'Mit demselben Code und genau einem Gastgeber');
}

async function einladen() {
  console.log('--- Einladen');
  const H = await A.evaluate(() => __ac.L.net.isHost) ? A : C, G = H === A ? C : A;   // H ist jetzt Gastgeber
  await B.evaluate(() => __ac.show('home', false)); ok(await wait(B, () => !document.getElementById('frTag').hidden && document.getElementById('frTag').textContent === '2 online', null, 15000), 'Startbildschirm: „2 online“ am Knopf MIT FREUNDEN', await B.innerText('#toFriends'));
  await H.click('#inviteBtn'); await wait(H, () => window.__ac.FR.count === 2, null, 15000); ok(/hier im Raum/.test(await text(H, G._n, '#ivList')) && !(await row(H, G._n, '#ivList').locator('.btn').isVisible()), 'Wer schon im Raum ist, hat keinen Knopf'); await row(H, 'Ben', '#ivList').locator('.btn').click();
  ok(await wait(B, () => document.getElementById('invited').classList.contains('on')), 'Ein Tipp auf EINLADEN: Bei Ben geht das Fenster auf'); const t = await B.innerText('#invited'); ok(t.includes(H._n + ' lädt dich ein!') && /Zonenkampf · 2 sind schon im Raum/.test(t), 'Darin steht, wer einlädt und was gespielt wird', t); ok(await wait(H, () => /hat deine Einladung bekommen/.test(document.getElementById('ivList').textContent)), 'Der Gastgeber sieht: Sie ist angekommen');
  await B.click('#idNo'); ok(await wait(H, () => /kann gerade nicht/.test(document.getElementById('ivList').textContent)), 'SPÄTER: Der Gastgeber sieht „kann gerade nicht“', await text(H, 'Ben', '#ivList')); ok(await row(H, 'Ben', '#ivList').locator('.btn').isEnabled(), 'Er darf noch einmal fragen');
  // Mitten in einer Runde: kein Fenster, danach schon
  await B.evaluate(() => { __ac.startOffline({ mode: 'bounty' }); }); await H.waitForTimeout(4200); await row(H, 'Ben', '#ivList').locator('.btn').click(); ok(await says(B, 'Nach der Runde kannst du beitreten') && !(await B.locator('#invited.on').count()), 'Ben spielt gerade: nur eine kurze Meldung, nichts verdeckt das Spiel'); ok(await wait(H, () => /spielt noch eine Runde/.test(document.getElementById('ivList').textContent)), 'Der Gastgeber sieht: Ben spielt noch');
  await B.evaluate(() => document.getElementById('pauseBtn').click()); await B.click('#quit'); if (await B.locator('#confirm.on').count()) await yes(B); ok(await wait(B, () => document.getElementById('invited').classList.contains('on')), 'Nach der Runde geht die Einladung von selbst auf', await scr(B)); await B.keyboard.press('Enter'); ok(await inRoom(B, 3), 'Enter tritt bei: Ben ist im Raum');
  await H.keyboard.press('Escape');
  // Gast lädt ein, Einladung auf dem Trainingsplatz
  const D = await page('Dora'); const c0 = await H.innerText('#lCode'); await join(D, c0); await inRoom(D, 4); await D.click('#lLeave'); await wait(D, () => !window.__ac.L); await D.evaluate(() => __ac.startTraining()); ok(await wait(B, () => window.__ac.FR.state(window.__ac.P.fr.find(f => f.n === 'Dora').id), null, 60000).then(async r => r || (await B.evaluate(() => __ac.FR.ask(true)), await wait(B, () => window.__ac.FR.state(window.__ac.P.fr.find(f => f.n === 'Dora').id)))), 'Dora war kurz da und steht jetzt auch in der Liste');
  await B.click('#inviteBtn'); await wait(B, () => [...document.querySelectorAll('#ivList .frd')].some(e => /Dora/.test(e.textContent) && !e.querySelector('.btn').hidden)); await row(B, 'Dora', '#ivList').locator('.btn').click(); ok(await wait(D, () => document.getElementById('invited').classList.contains('on') && window.__ac.S.paused), 'Auch ein Gast kann einladen. Auf dem Trainingsplatz geht das Fenster gleich auf, das Spiel hält an');
  const z1 = await D.evaluate(() => { const c = document.getElementById('idCv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; }); ok(z1 > 3000, 'mit Bens Figur', z1); await D.click('#idGo'); ok(await inRoom(D, 4) && await D.evaluate(() => !__ac.S), 'BEITRETEN führt vom Trainingsplatz in den Raum'); await B.keyboard.press('Escape');

  console.log('--- Rauswerfen, aus der Liste nehmen, ausschalten');
  await H.locator('#plist .pl', { hasText: 'Dora' }).click(); await H.click('#maOut'); const f = await frage(H); ok(/Dora/.test(f), 'Rauswerfen fragt nach', f); await yes(H); ok(await says(D, 'aus dem Raum genommen') && await wait(D, () => !window.__ac.L), 'Dora sieht, was passiert ist', [await scr(D), await D.innerText('#toast')]); ok(await inRoom(H, 3), 'Sie ist nicht mehr im Raum');
  await D.evaluate(() => { document.getElementById('toast').textContent = ''; }); await join(D, c0); ok(await says(D, 'aus dem Raum genommen', 9000) && await wait(D, () => !window.__ac.L) && await H.evaluate(() => __ac.L.players.length) === 3, 'Mit dem Code kommt sie auch nicht wieder hinein');
  // Anna nimmt Ben aus ihrer Liste: Er sieht sie dann nicht mehr. Mit demselben Knopf kommt er zurück
  const idA = await A.evaluate(() => __ac.P.fid), idB = await B.evaluate(() => __ac.P.fid); await A.locator('#plist .pl', { hasText: 'Ben' }).click(); await A.click('#maFr'); ok(await A.evaluate(id => !__ac.P.fr.some(f => f.id === id) && __ac.P.fx.includes(id), idB) && /nicht in deiner Freundesliste/.test(await A.innerText('#maTxt')), 'Aus der Liste nehmen');
  ok(await wait(B, id => !window.__ac.FR.state(id), idA, 4000), 'Für Ben ist Anna sofort nicht mehr da'); await B.evaluate(id => { __ac.FR.wire.tried.delete(id); __ac.FR.ask(true); }, idA); await B.waitForTimeout(1200); ok(await B.evaluate(id => !__ac.FR.state(id) && !__ac.FR.wire.lines.some(l => l.id === id && l.open), idA) && await A.evaluate(id => !__ac.FR.wire.lines.some(l => l.id === id), idB), 'Er ruft an, sie nimmt nicht ab');
  await A.click('#maFr'); ok(await A.evaluate(id => { const f = __ac.P.fr.find(f => f.id === id); return f && f.r >= 1 && !__ac.P.fx.includes(id); }, idB), 'Rückgängig: Ben ist wieder da, die gemeinsamen Runden auch', await A.evaluate(() => __ac.P.fr)); await A.click('#maOk');
  ok(await wait(B, id => !!window.__ac.FR.state(id), idA), 'und Ben sieht sie wieder');
  // Ausschalten in den Einstellungen
  await A.evaluate(() => __ac.openSettings()); await A.locator('#settings .seg[data-key="fr"] button[data-v="0"]').click(); ok(await wait(B, id => !window.__ac.FR.state(id), idA, 5000) && await A.evaluate(() => !__ac.FR.wire), 'Einstellung „Freunde sehen, ob ich da bin“ aus: Anna meldet sich ab');
  await A.locator('#settings .seg[data-key="fr"] button[data-v="1"]').click(); ok(await wait(B, id => !!window.__ac.FR.state(id), idA), 'An: Sie ist wieder zu sehen'); await A.keyboard.press('Escape');
  // Handy in der Tasche: nicht da, danach wieder
  await D.evaluate(() => __ac.show('home', false)); const idD = await D.evaluate(() => __ac.P.fid); ok(await wait(B, id => !!window.__ac.FR.state(id), idD), 'Dora ist da'); await D.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); ok(await wait(B, id => !window.__ac.FR.state(id), idD, 5000), 'Dora steckt das Handy weg: gleich nicht mehr da');
  await B.evaluate(() => __ac.FR.ask(true)); await B.waitForTimeout(500); ok(await B.evaluate(id => !__ac.FR.state(id), idD), 'Auch auf Nachfrage nicht'); await D.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }); ok(await wait(B, id => !!window.__ac.FR.state(id), idD, 5000), 'Handy wieder in der Hand: wieder da');
  const urlD = D.url(), t7 = Date.now(); await D.goto(new URL('datenschutz.html', urlD).href); ok(await wait(B, id => !window.__ac.FR.state(id), idD, 5000), `Spiel verlassen: nicht mehr da (${Date.now() - t7} ms)`);   // wirklich woandershin: Ein nachgestelltes Ereignis reicht nicht, die Seite meldet sich sonst jede Sekunde wieder
  await D.goto(urlD); const da = await wait(B, id => !!window.__ac.FR.state(id), idD, 5000), t9 = Date.now(); await D.context().close(); ok(da && await wait(B, id => !window.__ac.FR.state(id), idD, 20000), 'Hart beendet, ohne sich zu verabschieden: Nach ein paar Sekunden gilt Dora als weg', da); console.log('    nach ' + ((Date.now() - t9) / 1000).toFixed(1) + ' s');
  if (ECHT) return;   // Der echte Vermittler lässt sich nicht abschalten
  // Vermittler nicht zu erreichen: Wer schon verbunden ist, bleibt es. Wer jetzt erst kommt, findet niemanden, die Seite sagt es, und das Spiel meldet sich später von selbst wieder an
  aus.alles = true; for (const [id, ws] of [...peers]) if (/-f-/.test(id) && !ws._fest) { peers.delete(id); ws.close(); }
  await wait(B, () => !window.__ac.FR.wire.on); await B.waitForTimeout(600); ok(await B.evaluate(() => __ac.FR.on && __ac.FR.count === 2 && !__ac.FR.wire.on && __ac.L.players.length === 3), 'Vermittler weg: Freunde bleiben zu sehen, der Raum bleibt bestehen');
  const F = await page('Finn', { P: { fid: 'FFFFFFFFFFFFFF', fr: [{ id: idA, n: 'Anna', b: 'mira', s: 0, t: 1, r: 0, w: 0 }], seen: { ...PROFIL.seen, fr: 1 } } }); await F.evaluate(() => __ac.show('friends')); ok(await wait(F, () => /lässt sich im Moment nicht abfragen/.test(document.getElementById('frSay').textContent), null, 14000), 'Wer jetzt erst kommt, sieht: Das geht im Moment nicht', await F.innerText('#frSay'));
  aus.alles = false; ok(await wait(B, () => window.__ac.FR.wire.on, null, 15000) && await wait(F, () => window.__ac.FR.on && /niemand da/.test(document.getElementById('frSay').textContent), null, 30000), 'Vermittler wieder da: Alle melden sich von selbst neu an', await F.innerText('#frSay'));
}
await Promise.all([process.env.NUR === '2' ? uebergabe().catch(stop) : uebergabe().then(einladen).catch(stop), process.env.NUR === '2' || ECHT ? 0 : schirme().catch(stop)]);
await ende();

/* ---------- Zehn Bildschirme: Freunde-Seite, Lobby mit offener Tafel, die drei neuen Fenster, Einstellung ---------- */
async function schirme() {
  const G = [[320, 568], [360, 640], [390, 844], [568, 320], [640, 360], [740, 304], [844, 390], [768, 1024], [1024, 600], [1280, 720]], arm = async () => { for (let g; (g = G.shift());) await schirm(...g); }; await Promise.all([arm(), arm()]);
}
async function schirm(w, h) {
  const id = i => 'ABCDEFGHJKLM' + 'NPQRS'[i] + '2', t = Math.floor(Date.now() / 6e4), fr = [['Ben', 'rex', 3, 12, 7], ['Wunderkerze1', 'junkie', 1560, 31, 14], ['Bartholomäus', 'bollwerk', 7200, 2, 0], ['Mimi', 'flora', 28800, 1, 1], ['Cem', 'kasimir', 129600, 0, 0]].map(([n, b, m, r, w], i) => ({ id: id(i), n, b, s: 0, t: t - m, r, w }));
  const p = await page('Annalena', { fest: true, ctx: { viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 }, P: { fr, seen: { ...PROFIL.seen, fr: 1 } } }), bad = [];
  await p.evaluate(() => { const b = document.querySelector('#rotate button'); if (b) b.click(); });
  const da = () => p.evaluate(ids => { const F = __ac.FR; F.at.set(ids[0], { t: F.now(), s: 'm' }); F.at.set(ids[1], { t: F.now(), s: 'r', c: 'ABCDE', m: 'ball', z: 2 }); F.at.set(ids[2], { t: F.now(), s: 'g' }); }, [0, 1, 2].map(id));
  // Knöpfe und Texte: ganz zu sehen (in einer Liste darf man blättern), nichts abgeschnitten, jeder Knopf groß genug für einen Finger
  const pruef = async (wo, sel, fest) => { bad.push(...await p.evaluate(([wo, sel, fest]) => {
    const o = [], box = document.querySelector(sel), B = box.getBoundingClientRect(), drin = (e, r, R) => r.left >= R.left - 1 && r.right <= R.right + 1 && r.top >= R.top - 1 && r.bottom <= R.bottom + 1, S = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (!drin(box, B, S) && box.classList.contains('box')) o.push('Fenster ragt hinaus');
    for (const e of box.querySelectorAll('button,input,h2,h3,b,small,.n,.s,.sub,.status')) { const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('#gfwCv')) continue; const n = e.id || e.className || e.textContent.slice(0, 20), c = getComputedStyle(e), l = e.closest('.frl');
      if (r.left < -1 || r.right > innerWidth + 1) o.push(n + ' seitlich draußen'); if (!l && !e.closest('.pl') && fest && !drin(e, r, S)) o.push(n + ' nicht zu sehen'); if (e.matches('button') && r.height < 36) o.push(n + ' zu flach: ' + Math.round(r.height));
      // Die Schrift selbst messen: Ragt sie aus ihrem Knopf oder dem Fenster?
      if (c.textOverflow !== 'ellipsis' && !e.closest('.pl')) for (const k of e.childNodes) if (k.nodeType === 3 && k.data.trim()) { const g = document.createRange(); g.selectNodeContents(k); const t = g.getBoundingClientRect(), R = (e.closest('button') || box).getBoundingClientRect(); if (t.width && (t.left < R.left - 1 || t.right > R.right + 1)) o.push(n + ' abgeschnitten: ' + k.data.slice(0, 24)); } }
    for (const l of box.querySelectorAll('.frl')) { const r = l.getBoundingClientRect(); if (r.width && l.children.length > 2 && r.height < 84) o.push('Liste zu klein: ' + Math.round(r.height)); }
    return o.map(x => wo + ': ' + x); }, [wo, sel, fest])); };
  // Diese fünf Freunde gibt es nicht. Das Spiel ruft sie trotzdem an und streicht jeden, der nicht abnimmt. Erst wenn alle Anrufe zurück sind, bleibt stehen, was der Test einträgt (ohne Vermittler ruft es niemanden an)
  await wait(p, () => { const w = __ac.FR.wire; return w && (w.on ? w.tried.size >= 5 && !w.queue.size && !w.lines.length : w.n > 0); }, null, 12000);
  await da(); await p.evaluate(() => __ac.show('home', false)); await p.waitForTimeout(80); if (!/3 online/.test(await p.innerText('#toFriends'))) bad.push('Start: „3 online“ fehlt: ' + await p.innerText('#toFriends')); bad.push(...await p.evaluate(() => { const b = document.getElementById('toFriends').getBoundingClientRect(), r = document.getElementById('frTag').getBoundingClientRect(); return r.left < b.left || r.right > b.right + 9 || r.top < b.top - 16 || r.bottom > b.bottom || r.right > innerWidth ? ['Start: „online“ sitzt falsch'] : []; }));
  await p.evaluate(() => __ac.show('friends')); await p.waitForTimeout(120); await pruef('Freunde', '#friends', false);
  bad.push(...await p.evaluate(() => { const o = []; for (const id of ['fName', 'createRoom', 'joinCode', 'joinRoom']) if (document.getElementById(id).getBoundingClientRect().bottom > innerHeight) o.push('Freunde: ' + id + ' nicht zu sehen'); const z = [...document.querySelectorAll('#frList .frd')].filter(e => e.getBoundingClientRect().bottom <= innerHeight + 1).length; if (z < 2) o.push('Freunde: nur ' + z + ' ohne Blättern zu sehen'); return o; }));
  if (await p.locator('#frList .frd').count() !== 5) bad.push('Freunde: nicht alle in der Liste'); await p.evaluate(() => __ac.openSettings()); await p.waitForTimeout(80); await p.evaluate(() => document.querySelector('[data-key="fr"]').scrollIntoView({ block: 'center' })); bad.push(...await p.evaluate(() => { const b = document.querySelector('[data-key="fr"]'), z = b.closest('.set') || b.parentElement, r = z.getBoundingClientRect(), f = document.querySelector('#settings .mfoot').getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || z.scrollWidth > z.clientWidth + 1 || r.bottom > f.top + 1 ? ['Einstellung für Freunde nicht ganz zu sehen'] : []; })); await p.evaluate(() => document.getElementById('settings').classList.remove('on'));
  await p.evaluate(() => { const b = document.getElementById('createRoom'); b.scrollIntoView(); b.click(); }); if (!(await inRoom(p, 1))) throw Error(`${w}×${h}: kein Raum`);
  await p.evaluate(() => { const L = __ac.L; for (const [n, b, t] of [['Maximilian', 'nova', 1], ['Wunderkerze1', 'junkie', 1], ['Bartholomäus', 'bollwerk', 0], ['Mimi', 'flora', 1]]) L.players.push({ pid: 'x' + n, tok: n, name: n, brawler: b, skin: 0, rk: 6, lv: 10, team: t, w: 12, n: 20, at: '' }); document.getElementById('lMode').click(); document.getElementById('suOk').click(); });
  await p.waitForTimeout(100); await pruef('Lobby', '#lobby', true); await p.click('#lEmo'); await p.waitForTimeout(60);
  bad.push(...await p.evaluate(() => { const r = document.getElementById('emoPanel').getBoundingClientRect(), k = document.getElementById('lEmo').getBoundingClientRect(), l = document.querySelector('.lbtns').getBoundingClientRect(); return r.width > 320 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > l.top + 1 || r.left > k.left || r.right < k.right ? ['Tafel sitzt falsch: ' + [r.left, r.top, r.right, r.bottom].map(Math.round)] : []; })); await p.keyboard.press('Escape');
  await da(); await p.click('#inviteBtn'); await p.waitForTimeout(150); await pruef('Einladen', '#invite .box', true); const qr = await p.evaluate(() => { const r = document.getElementById('ivQr').getBoundingClientRect(); return Math.min(r.width, r.height); }); if (qr < 110) bad.push('QR-Code zu klein: ' + qr); if (await p.locator('#ivList .frd').count() !== 5) bad.push('Einladen: Liste unvollständig'); await p.click('#ivOk');
  await p.click('#plist .pl:has-text("Barthol")'); await p.waitForTimeout(100); await pruef('Karte', '#mate .box', true); await p.click('#maOk');
  await p.evaluate(() => { __ac.show('home', false); }); await p.evaluate(() => __ac.FR.o.ring(__ac.P.fr[1], { c: 'ABCDE', m: 'zone', z: 5, s: 'r' })); await p.waitForTimeout(100); if (!(await p.locator('#invited.on').count())) { await p.reload(); await wait(p, () => window.__ac); await p.evaluate(() => { const b = document.querySelector('#rotate button'); if (b) b.click(); __ac.FR.o.ring(__ac.P.fr[1], { c: 'ABCDE', m: 'zone', z: 5, s: 'r' }); }); await p.waitForSelector('#invited.on'); } await pruef('Einladung', '#invited .box', true);
  ok(!bad.length, `${w}×${h}: Freunde-Seite, Lobby, Tafel, Fenster und Einstellung passen`, [...new Set(bad)].slice(0, 6)); await p.context().close();
}

async function ende() {
  ok(errs.length === 0, 'Keine Fehlermeldungen' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 4).join(' | ') : ''));
  console.log(fail ? fail + ' Fehler' : 'Freunde ok'); await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
}
