// Mehrspieler ohne Browser: ein Gastgeber (World) und ein Gast (ClientView) an einer nachgestellten, schlechten Leitung. Läuft mit eigener Uhr, also schneller als in Echtzeit.
// Prüft, dass sich der Gast flüssig und direkt anfühlt. Aufruf: node tests/lag.cjs [alt]   („alt“: Kugeln ohne Vorsprung, zum Vergleich der Trefferquote)
// Jeden Tag kommen andere Runden dran, am selben Tag immer dieselben. Einen Fehler von einem anderen Tag wiederholen: SAAT=20810 node tests/lag.cjs
let zufall = Math.random; Math.random = () => zufall();   // vor dem Laden: Die Spieldateien merken sich Math.random
require('../data.js'); require('../rewards.js'); require('../progress.js'); require('../world.js'); require('../boss.js'); require('../special.js'); require('../trick.js'); require('../client.js');
const AC = globalThis.AC, BR = AC.BRAWLERS; let fail = 0;
const noFF = process.argv[2] === 'alt';
const SAAT = +(process.env.SAAT || AC.dayOf()), seedRandom = s => { s += SAAT * 1000; zufall = () => (s = s * 16807 % 2147483647) / 2147483647; };
const bad = (ok, msg) => { if (!ok) { console.error('  FEHLER:', msg); fail++; } };

const STATE = { junkie: 'haste', gummi: 'rub', glut: 'trail', frost: 'ice', bollwerk: 'haste', buh: 'ghost' };   // so ist man, solange der Trick wirkt
function play({ mode = 'bounty', brawler = 'nova', lag = 0, jit = 0, loss = 0, secs = 40, seed = 5, lvl = 5, theme, spots = false, cactus = false, rule = '' }) {
  seedRandom(seed);
  const ps = [{ name: 'Host', brawler: 'frost', team: 0, pid: 'host', lv: 3 }, { name: 'Gast', brawler, team: 0, pid: 'g', remote: true, lv: 1 + seed % 10 }];
  for (let i = 0; i < 4; i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[(i * 3 + seed) % AC.BRAWLER_KEYS.length], team: i < 1 ? 0 : 1, isBot: true, lv: 1 + (seed + i * 3) % 10 });
  const w = new AC.World(mode, ps, { lvl, theme, rule }), gu = w.units[1]; gu.lastRemote = 4; w.units[0].isBot = true;
  let T = 0; const q = [];   // Nachrichten unterwegs: [Ankunft, an, Nachricht]
  const due = { h: 0, g: 0 };
  const safe = (to, m) => { const at = Math.max(due[to], T + lag + Math.random() * jit + (Math.random() * 100 < loss ? 120 + lag * 2 : 0)); due[to] = at; q.push([at, to, JSON.parse(JSON.stringify(m))]); };
  const fast = (to, m) => { if (Math.random() * 100 >= loss) q.push([T + lag + Math.random() * jit, to, JSON.parse(JSON.stringify(m))]); };
  const v = new AC.ClientView({ mode, MW: w.MW, MH: w.MH, map: Array.from(w.map), sp: w.spNet(), theme: w.theme, mn: '', ru: w.rule, gs: w.gasStart, gd: w.gasDur, you: gu.id, tm: 0,
    roster: w.units.map(u => ({ id: u.id, name: u.name, type: u.type, lv: u.lv, team: u.team, pid: u.pid, isBot: u.isBot, x: Math.round(u.x), y: Math.round(u.y) })) }, () => T);
  for (const u of w.units) bad(v.byId.get(u.id).maxHp === u.maxHp && v.byId.get(u.id).pw === u.pw, 'Level: Gast und Gastgeber sind sich beim Leben uneinig');
  const me = v.me, st = { shots: 0, supers: 0, late: 0, ammoUp: 0, supBack: 0, takes: 0, dmg: 0, jerkG: [0, 0], jerkH: [0, 0], bul: [0, 0, 0], ownJump: 0, step: [], forced: 0, spots: 0, refused: 0, airOff: 0, ice: 0, grown: 0, beside: 0, weit: 0, tricks: 0, trickNo: 0, trickLate: 0, flack: 0 };
  // Tatsächliche Übernahmen der Gastgeber-Position zählen (außer nach Tod, Betäubung, Rückstoß)
  // schub: So weit hat ihn seit der letzten Übernahme wirklich etwas geschoben (Erdstoß und Strudel bis 130 Punkte). Nur was darüber hinausgeht, ist ein falscher Sprung
  // zogT: Bis hierhin hat ihn ein Angelhaken gezogen oder ein Gespenst erschreckt. So lange folgt er zu Recht dem Gastgeber
  let zogT = -1e9, schub = 0; { const sh = w.shove; w.shove = function (u, ...r) { const x = u.x, y = u.y; sh.call(this, u, ...r); if (u === gu && !u.dash) schub += Math.hypot(u.x - x, u.y - y); }; }
  const take = v.take.bind(v); v.take = (o, a) => { const d = Math.hypot(o.x - a[1], o.y - a[2]); if (o.alive && wasAlive && !o.stun && d > 6 && T > 1500 && T - zogT > 2 * (lag + jit) + 120) { st.takes++; if (d > 100 + schub) st.weit++; st.step.push(Math.round(d)); if (process.env.LOG) console.log('   zurück', brawler, 't', (T / 1000).toFixed(1), 'd', d.toFixed(0), 'geschoben', schub.toFixed(0), 'ep', o.ep, '->', a[12], 'flags', a[9], 'offen', JSON.stringify(v.pend), 'moved', o.moved); } schub = 0; take(o, a); };
  let wasAlive = true;
  const trueEp = { n: 0 }; const knock = w.knock.bind(w); w.knock = (u, ...r) => { if (u === gu) trueEp.n++; knock(u, ...r); };
  { const tr = w.trick; w.trick = function (u, ...r) { const ok = tr.call(this, u, ...r); if (u === gu && !ok) { st.trickNo++; if (process.env.LOG) console.log('   Trick abgelehnt', brawler, 'lebt', gu.alive, 'betäubt', w.time < gu.stunUntil, 'noch', (gu.trT - w.time).toFixed(2)); } return ok; }; }
  { const at = w.attack, sp = w.remoteSpot; w.attack = function (u, ...r) { const ok = at.call(this, u, ...r); if (u === gu && !ok) { rejected++; if (process.env.LOG) console.log('   Schuss abgelehnt', brawler, 'lebt', gu.alive, 'betäubt', w.time < gu.stunUntil, 'Munition', gu.ammo.toFixed(2)); } return ok; };
    w.remoteSpot = function (u, k) { const ok = sp.call(this, u, k); if (!ok) { st.refused++; if (process.env.LOG) console.log('   Sprung abgelehnt, lebt', gu.alive, 'betäubt', w.time < gu.stunUntil); }
      if (ok && cactus) { const p = w.sp.list[k], i = Math.floor(p.ly / AC.T) * w.MW + Math.floor(p.lx / AC.T); if (w.map[i] !== 5) { w.tempWalls.push({ i, prev: w.map[i], until: w.time + 7 }); w.setTile(i, 5); st.grown++; } }   // während des Flugs wächst dort eine Kaktuswand
      return ok; }; }
  let trickT = 3, an = null, anT = 0, no0 = 0;
  let rejected = 0, snapT = 0, sendT = 0, pingT = 0, seq = 0, mvT = 0, dir = [0, 0], fireT = 0; const lastH = {}, lastG = {}, lastB = new Map(); let prevAmmo = 3, pings = [];
  const jerk = (last, id, x, y, dt, acc, skip) => { const l = last[id]; if (l && !skip) { const vx = (x - l.x) / dt, vy = (y - l.y) / dt; if (l.vx !== undefined && Math.hypot(vx, vy) < 700) { acc[0] += (vx - l.vx) ** 2 + (vy - l.vy) ** 2; acc[1]++; } last[id] = { x, y, vx, vy }; } else last[id] = { x, y }; };
  const dt = 1 / 60; let nextH = 0, nextG = 7;
  while (T < secs * 1000 && !w.over) {
    T = Math.min(nextH, nextG); q.sort((a, b) => a[0] - b[0]);
    while (q.length && q[0][0] <= T) { const [, to, m] = q.shift();
      if (to === 'h') {
        if (m.t === 'i') w.remoteMove(gu, m);
        else if (m.t === 'p') fast('g', { t: 'P', c: m.c });
        else { if (noFF) m.d = 0; w.remoteAct(gu, m); }
      } else if (m.t === 's') { wasAlive = me.alive; v.apply(m); if (v.pend.some(p => p.sup) && me.sup > 0) st.supBack++; }
      else if (m.t === 'v') v.tiles(m.tc); else if (m.t === 'P') { pings.push(T - m.c); if (pings.length > 9) pings.shift(); v.rtt = pings.slice().sort((a, b) => a - b)[pings.length >> 1]; } }
    if (T === nextH) { nextH += 1000 / 60; w.update(dt); if (gu.dash && gu.dash.by) zogT = T; const ev = w.events.splice(0), tc = w.tileChanges.splice(0); for (const e of ev) if (e.k === 'dmg' && e.s === gu.id) st.dmg += e.v;
      snapT -= dt; if (snapT <= .004) { snapT += 1 / 30; const s = w.snap(); s.t = 's'; s.rt = Math.round(T); fast('g', s); } if (tc.length) safe('g', { t: 'v', tc });
      for (const u of w.units) if (u !== gu) jerk(lastH, u.id, u.x, u.y, dt, st.jerkH, !u.alive || u.dash); }
    if (T === nextG) { nextG += 1000 / 60; v.tick(dt);
      // Gast: läuft in wechselnde Richtungen und schießt auf das, was er sieht (mit Vorhalt für die Flugzeit)
      mvT -= dt; if (mvT <= 0) { mvT = .4 + Math.random() * .8; const a = Math.random() * 6.28; dir = Math.random() < .15 ? [0, 0] : [Math.cos(a), Math.sin(a)]; }
      // Welten-Test: läuft immer wieder zum nächsten Sprungpilz oder Mondtor (Weg über die Wegsuche des Gastgebers)
      if (spots && v.sp.list.length && me.alive && T % 5000 < 4000) { let b = null, bd = 1e9; const C = AC.T, tx = Math.floor(me.x / C), ty = Math.floor(me.y / C);
        for (const p of v.sp.list) { const f = w.flow(Math.floor(p.x / C), Math.floor(p.y / C))[ty * w.MW + tx], d = f < 0 ? 1e8 : f; if (d < bd && Math.hypot(p.x - me.x, p.y - me.y) > (me.spLock ? 70 : 0)) { bd = d; b = p; } }
        if (b) { const f = w.flow(Math.floor(b.x / C), Math.floor(b.y / C)); let q = [b.x, b.y]; if (bd > 1) { let m = 1e9; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = f[(ty + dy) * w.MW + tx + dx]; if (n >= 0 && n < m) { m = n; q = [(tx + dx + .5) * C, (ty + dy + .5) * C]; } } } const l = Math.hypot(q[0] - me.x, q[1] - me.y) || 1; dir = [(q[0] - me.x) / l, (q[1] - me.y) / l]; mvT = .3; } }
      const flew = me.air, free = v.stepMe(dir[0], dir[1], dt), spot = v.spotOf(me); if (!free && !me.dash) me.ctrl.mx = me.ctrl.my = 0;
      if (flew && !me.air && me.alive && v.sp.k === 'jump' && Math.min(...v.sp.list.map(p => Math.hypot(p.lx - me.x, p.ly - me.y))) > 9) st.beside++;
      if (spot >= 0) { safe('h', v.spotMsg(spot, seq)); st.spots++; } v.out.length = 0;
      if (me.alive && v.tileAt(me.x, me.y) === AC.TILE.ice) st.ice++;
      let tgt = null, bd = BR[brawler].range * .95; for (const u of v.units) if (u.alive && u.team !== me.team && v.visibleTo(u, me)) { const d = Math.hypot(u.x - me.x, u.y - me.y); if (d < bd) { bd = d; tgt = u; } }
      fireT -= dt; const busy = !free || !tgt || fireT > 0 || v.busy(me);
      if (!busy && me.sup >= 1) { safe('h', v.castSuper(+Math.atan2(tgt.y - me.y, tgt.x - me.x).toFixed(3), tgt.x, tgt.y, false, seq).m); st.supers++; fireT = .5; }
      else if (!busy && me.ammo >= 1) { const sp = { nova: 1250, funke: 820, frost: 1000, bumm: 900, flora: 950, gummi: 1000 }[brawler] || 900, tof = bd / sp, tx = tgt.x + tgt.vx * tof, ty = tgt.y + tgt.vy * tof;
        const a = +Math.atan2(ty - me.y, tx - me.x).toFixed(3), n = v.act({ ammo: 1 }); me.ang = a; safe('h', { t: 'f', n, a, x: Math.round(tx), y: Math.round(ty), px: Math.round(me.x), py: Math.round(me.y), d: v.delay });
        me.ammo -= 1; const n0 = v.pred.size + v.predL.size + v.sim.sched.length; v.predict(n, a, Math.round(tx), Math.round(ty), false); if (brawler !== 'wirbel' && brawler !== 'buddel' && v.pred.size + v.predL.size + v.sim.sched.length <= n0) st.late++; st.shots++; fireT = .45; prevAmmo = me.ammo; }
      // Trick: alle paar Sekunden, sobald er bereit ist. Der Zustand (Gummihaut, Eis, schnell …) muss sofort da sein und darf nicht flackern
      trickT -= dt; if (free && trickT <= 0) { const r = v.castTrick(false, seq); if (r) { safe('h', r.m); st.tricks++; trickT = 1; if (!r.ev.some(e => e.k === 'trick' && e.id === me.id)) st.trickLate++; an = STATE[brawler]; if (an && !me[an]) st.trickLate++; anT = 1; if (brawler === 'funke') prevAmmo = 3; } }
      if (an && (anT -= dt) > 0) { if (!me[an] && me.alive && !(st.trickNo > no0)) st.flack++; } else { an = null; no0 = st.trickNo; }
      if (me.alive && lastG._al && me.ammo > prevAmmo + .5) { if (rejected) rejected--; else st.ammoUp++; }   // vom Gastgeber abgelehnte Schüsse (gerade betäubt) kommen zu Recht zurück
      prevAmmo = me.ammo; lastG._al = me.alive;
      sendT -= dt; if (sendT <= .004) { sendT += 1 / 30; fast('h', v.moveMsg(++seq)); }
      pingT -= dt; if (pingT <= 0) { pingT = .6; fast('h', { t: 'p', c: T }); }
      for (const u of v.units) if (u !== me) jerk(lastG, u.id, u.x, u.y, dt, st.jerkG, !u.alive || u.dash);
      const now = new Map(); for (const [id, b] of v.fly) if (!b.hid && b.sx !== undefined) now.set(id, [b.sx, b.sy, Math.hypot(b.vx, b.vy) * dt, b.vx, b.vy, b.ot, b.dead, b.style]);
      for (const [id, b] of now) { const l = lastB.get(id); if (!l) continue; const along = ((b[0] - l[0]) * b[3] + (b[1] - l[1]) * b[4]) / Math.hypot(b[3], b[4]); st.bul[1]++; if (along < -1.5 && !b[6]) { st.bul[2]++; if (process.env.LOG) console.log('   rückwärts', b[7], along.toFixed(1), 'Aufholzeit', b[5].toFixed(2), 'vorher fest', l[6]); } if (l[5] <= 0 && b[5] <= .08) st.bul[0] += Math.abs(along - b[2]) > 6 ? 1 : 0; } lastB.clear(); for (const [k, b] of now) lastB.set(k, b);
    }
  }
  const rms = a => Math.sqrt(a[0] / (a[1] || 1));
  return { ...st, jg: rms(st.jerkG), jh: rms(st.jerkH), buf: v.clock.buf, rtt: v.rtt, acc: st.shots ? st.dmg / st.shots : 0, knocks: trueEp.n };
}

/* Bosskampf: Gast läuft herum, der Gastgeber simuliert. Stimmt die Stelle des Bosses beim Gast mit der überein, die er beim Gastgeber hat, wenn die eigene Bewegung dort ankommt?
   Nur dann ist Ausweichen fair: Wer auf seinem Bildschirm aus der Warnfläche heraus ist, darf nicht getroffen werden. */
function playBoss({ lag = 0, jit = 0, loss = 0, secs = 70, seed = 5, lvl = 6 }) {
  seedRandom(seed);
  const ps = ['funke', 'frost', 'rex', 'mira'].map((b, i) => ({ name: 'P' + i, brawler: b, team: 0, pid: i < 2 ? 'p' + i : null, remote: i === 1, isBot: i > 1 })), w = new AC.World('boss', ps, { lvl }), gu = w.units[1], B = w.boss; gu.lastRemote = 1e9; w.units[0].isBot = true;
  let T = 0; const q = [], fast = (to, m) => { if (Math.random() * 100 >= loss) q.push([T + lag + Math.random() * jit, to, JSON.parse(JSON.stringify(m))]); }, safeAt = { g: 0 }, safe = (to, m) => { const at = Math.max(safeAt[to], T + lag + Math.random() * jit + (Math.random() * 100 < loss ? 120 + lag * 2 : 0)); safeAt[to] = at; q.push([at, to, JSON.parse(JSON.stringify(m))]); };
  const v = new AC.ClientView({ mode: 'boss', MW: w.MW, MH: w.MH, map: Array.from(w.map), theme: w.theme, mn: '', gs: 0, gd: 1, you: gu.id, tm: 0, roster: w.units.map(u => ({ id: u.id, name: u.name, type: u.type, team: u.team, pid: u.pid, isBot: u.isBot, x: Math.round(u.x), y: Math.round(u.y) })) }, () => T);
  const me = v.me, G = v.boss, st = { off: [], jump: 0, frames: 0, flack: 0, hits: 0, unfair: 0, states: new Set(), host: new Set(), cmp: [] }, hist = [], pings = []; let seq = 0, snapT = 0, sendT = 0, pingT = 0, mvT = 0, dir = [0, 0], last = null, nextH = 0, nextG = 7;
  const D = w.damage; w.damage = function (u, d, src, ch) { const hp = u.hp, r = D.call(this, u, d, src, ch); if (u === gu && src === B.u && u.hp < hp && H[B.st]?.length) H[B.st].at(-1).hit = true; return r; };
  // Jeder Stampfer und Ansturm mit seinem Beginn: Hat er den Gast beim Gastgeber getroffen (H), und wie nah war der Boss dabei auf dem Bildschirm des Gastes (S)? Stampfer: Abstand beim Einschlag, Ansturm: kleinster Abstand
  const H = { stomp: [], dash: [] }, S = { stomp: [], dash: [] }; let hs = '', gs = '', done = true;
  while (T < secs * 1000 && !w.over) {
    T = Math.min(nextH, nextG); q.sort((a, b) => a[0] - b[0]); B.u.hp = Math.max(B.u.hp, B.u.maxHp * (T < secs * 350 ? .8 : T < secs * 650 ? .5 : .2)); if (gu.hp < gu.maxHp * .5) gu.hp = gu.maxHp;
    while (q.length && q[0][0] <= T) { const [, to, m] = q.shift(); if (m.t === 'i') w.remoteMove(gu, m); else if (m.t === 'p') fast('g', { t: 'P', c: m.c }); else if (m.t === 's') v.apply(m); else if (m.t === 'v') v.tiles(m.tc); else { pings.push(T - m.c); if (pings.length > 9) pings.shift(); v.rtt = pings.slice().sort((a, b) => a - b)[pings.length >> 1]; } }
    if (T === nextH) { nextH += 1000 / 60; w.update(1 / 60); if (B.st !== hs) { if (H[hs]) H[hs].at(-1).bis = T; hs = B.st; if (H[hs]) H[hs].push({ t: T, bis: 0, hit: false }); } if (B.t > .3) st.host.add(hs); w.events.length = 0; const tc = w.tileChanges.splice(0); hist.push([T, B.u.x, B.u.y]); snapT -= 1 / 60; if (snapT <= .004) { snapT += 1 / 30; const s = w.snap(); s.t = 's'; s.rt = Math.round(T); fast('g', s); } if (tc.length) safe('g', { t: 'v', tc }); }
    if (T === nextG) { nextG += 1000 / 60; v.tick(1 / 60); mvT -= 1 / 60; if (mvT <= 0) { mvT = .3 + Math.random() * .6; const a = Math.atan2(G.u.y - me.y, G.u.x - me.x) + (Math.random() - .5) * 3.6; dir = [Math.cos(a), Math.sin(a)]; } if (!v.stepMe(dir[0], dir[1], 1 / 60) && !me.dash) me.ctrl.mx = me.ctrl.my = 0;
      sendT -= 1 / 60; if (sendT <= .004) { sendT += 1 / 30; fast('h', v.moveMsg(++seq)); } pingT -= 1 / 60; if (pingT <= 0) { pingT = .6; fast('h', { t: 'p', c: T }); }
      const x = G.u.x, y = G.u.y, d = Math.hypot(x - me.x, y - me.y); if (G.st !== gs) { if (gs === 'dash' && G.st === 'charge' && T - S.dash.at(-1).t < 120) st.flack++; if (gs === 'stomp' && !done) S.stomp.at(-1).d = d; if (S[gs]) S[gs].at(-1).bis = T; gs = G.st; done = false; if (S[gs]) S[gs].push({ t: T, bis: 0, d: 1e9 }); } if (gs === 'stomp' && !done && G.t >= G.dur) { done = true; S.stomp.at(-1).d = d; } if (gs === 'dash') S.dash.at(-1).d = Math.min(S.dash.at(-1).d, d); st.states.add(gs); if (last && T > 3000) { st.frames++; if (Math.hypot(x - last[0], y - last[1]) > AC.BOSS.charge.v / 60 * 1.6 + 5) { st.jump++; if (process.env.LOG) console.log('   Sprung', G.st, 't', (T / 1000).toFixed(1), Math.hypot(x - last[0], y - last[1]).toFixed(0)); } } last = [x, y]; if (T > 3000) st.cmp.push([T + lag + jit / 2 + 12, x, y]); }
  }
  bad(!st.flack, 'Boss: Der Ansturm beginnt beim Gast ' + st.flack + '× und bricht gleich wieder ab');   // Er rechnet ihn voraus, der nächste Schnappschuss darf ihn nicht zurückstellen
  let i = 0; for (const [t, x, y] of st.cmp) { while (i < hist.length - 1 && hist[i][0] < t) i++; if (hist[i][0] >= t && Math.hypot(hist[i][1] - hist[i - 1][1], hist[i][2] - hist[i - 1][2]) > .4) st.off.push(Math.hypot(hist[i][1] - x, hist[i][2] - y)); }   // nur, solange er sich bewegt
  for (const [k, r] of [['stomp', AC.BOSS.stomp.r + 20], ['dash', B.u.r + 22]]) {
    let fehlt = 0; for (const h of H[k]) {   // Was zusammengehört, beginnt kurz nacheinander: Der Gast erfährt Neues später, Bekanntes rechnet er voraus und ist damit früher dran. Ein Angriff, den ein Wutanfall gleich wieder abbricht oder der beim Ende noch läuft, darf fehlen
      const s = S[k].find(s => !s.h && Math.abs(s.t - h.t) < lag + jit + 250); if (!s) { if ((h.bis || T) - h.t > 350 && h.t < T - 1000) fehlt++; continue; }
      s.h = h; if (h.hit && s.d < 1e9) { st.hits++; if (s.d > r + 12) { st.unfair++; if (process.env.LOG) console.log('   unfair', k, 't', (h.t / 1000).toFixed(1), 'Abstand', s.d.toFixed(0), 'statt', r); } } }
    const zuviel = S[k].filter(s => !s.h && (s.bis || T) - s.t > 2 * (lag + jit) + 150).length;   // Kommt beim Gastgeber ein Wutanfall dazwischen, sieht der Gast den vorausberechneten Ansturm noch kurz
    bad(!fehlt && !zuviel, 'Boss, ' + k + ': Der Gast sieht ' + fehlt + ' von ' + H[k].length + ' nicht und ' + zuviel + ', die es nicht gab'); }
  st.off.sort((a, b) => a - b); return { ...st, mid: st.off[st.off.length >> 1], p95: st.off[Math.floor(st.off.length * .95)] };
}

const nets = [['perfekt', {}], ['WLAN', { lag: 15, jit: 20, loss: .3 }], ['Handynetz', { lag: 45, jit: 50, loss: 2 }], ['schlecht', { lag: 90, jit: 90, loss: 5 }]];
const heroes = ['nova', 'funke', 'flora', 'gummi', 'volt', 'brocken'];
for (const [name, net] of nets) {
  const sum = { shots: 0, supers: 0, late: 0, ammoUp: 0, supBack: 0, takes: 0, jg: 0, jh: 0, buf: 0, rtt: 0, acc: 0, b0: 0, b1: 0, b2: 0, knocks: 0 }; const steps = [];
  for (const [i, brawler] of heroes.entries()) { const r = play({ ...net, brawler, seed: 11 + i * 7 }); for (const k of ['shots', 'supers', 'late', 'ammoUp', 'supBack', 'takes', 'knocks']) sum[k] += r[k]; for (const k of ['jg', 'jh', 'buf', 'rtt', 'acc']) sum[k] += r[k] / heroes.length; sum.b0 += r.bul[0]; sum.b1 += r.bul[1]; sum.b2 += r.bul[2]; steps.push(...r.step); }
  console.log(`${name.padEnd(10)} Ping ${sum.rtt.toFixed(0).padStart(3)} ms, Puffer ${sum.buf.toFixed(0)} ms · Mitspieler zittern ${sum.jg.toFixed(0)} (Gastgeber ${sum.jh.toFixed(0)}) · Kugeln: ${(sum.b0 / sum.b1 * 100).toFixed(1)} % Sprünge, ${(sum.b2 / sum.b1 * 100).toFixed(1)} % rückwärts · ${sum.shots} Schüsse, ${sum.supers} Supers, Schaden je Schuss ${sum.acc.toFixed(0)} · zurückgesetzt ${sum.takes}× (${steps.sort((a, b) => b - a).slice(0, 6).join(', ')} px; Rückstöße ${sum.knocks})`);
  bad(sum.shots > 60, 'zu wenig Schüsse, Test sagt nichts aus'); bad(sum.supers > 3, 'keine Supers');
  bad(sum.late === 0, `${sum.late} eigene Schüsse erschienen nicht sofort`); bad(sum.ammoUp === 0, `Munition sprang ${sum.ammoUp}× zurück`); bad(sum.supBack === 0, `Super sprang ${sum.supBack}× zurück`);
  bad(sum.jg < sum.jh * 1.35 + 20, 'Mitspieler zittern'); bad(sum.b0 / sum.b1 < .04, 'Kugeln springen'); bad(sum.b2 / sum.b1 < .01, 'Kugeln fliegen rückwärts');
}
/* Tricks in ganzen Runden: Jeder Brawler ist einmal der Gast und setzt seinen Trick ein, sobald er kann */
for (const [name, net] of nets) {
  const s = { tricks: 0, trickNo: 0, trickLate: 0, flack: 0, takes: 0, knocks: 0, ammoUp: 0, weit: 0 }, wer = [];
  for (const [i, brawler] of AC.BRAWLER_KEYS.entries()) { const r = play({ ...net, brawler, seed: 131 + i * 11, secs: 26 }); for (const k in s) s[k] += r[k]; if (r.takes > r.knocks + 1 || r.trickNo || r.trickLate || r.flack || !r.tricks) wer.push(`${brawler} (${r.tricks} Tricks, abgelehnt ${r.trickNo}, spät ${r.trickLate}, flackert ${r.flack}, zurück ${r.takes} bei ${r.knocks} Stößen: ${r.step.join(' ')})`); }
  console.log(`${name.padEnd(10)} Tricks: ${s.tricks}, abgelehnt ${s.trickNo}, nicht sofort da ${s.trickLate}, flackert ${s.flack} · zurückgesetzt ${s.takes}× bei ${s.knocks} Stößen` + (process.env.LOG && wer.length ? '\n   ' + wer.join('\n   ') : ''));
  bad(s.tricks > 24, 'Gast benutzt kaum Tricks, Test sagt nichts aus'); bad(!s.trickLate, s.trickLate + ' Tricks erschienen nicht sofort'); bad(s.flack <= s.tricks * .1, 'Zustand flackert: ' + wer.join(', ')); bad(s.trickNo <= 1 + s.tricks * .08, 'Tricks werden abgelehnt: ' + wer.join(', ')); bad(s.takes <= s.knocks + 6, 'Gast wird zurückgesetzt: ' + wer.join(', '));
}
/* Spaßregeln (AC.RULES): Der Gast ist genauso schnell, seine Kugeln prallen genauso ab, und er wird nicht zurückgesetzt */
{ const viel = {};
  for (const [name, net] of nets) {
    const o = [], b = [0, 0, 0], f = [0, 0, 0]; let mehr = 0;
    for (const [i, rule] of AC.RULE_KEYS.entries()) { const s = { takes: 0, knocks: 0, late: 0, ammoUp: 0, supBack: 0, trickNo: 0, trickLate: 0, weit: 0, shots: 0, supers: 0, tricks: 0 }, z = viel[rule] ||= { shots: 0, supers: 0, tricks: 0 };
      for (let k = 0; k < 2; k++) { const r = play({ ...net, rule, brawler: heroes[(i + k * 3) % 6], seed: 211 + i * 17 + k * 5, secs: 24 }), q = rule === 'flummi' ? f : b; for (const x in s) s[x] += r[x]; r.bul.forEach((n, x) => q[x] += n); }
      const id = AC.RULES[rule].name + ', ' + name + ': '; o.push(AC.RULES[rule].name + ' ' + s.takes + '/' + s.knocks); mehr += Math.max(0, s.takes - s.knocks); for (const x in z) z[x] += s[x];
      bad(!s.late, id + s.late + ' Schüsse erschienen nicht sofort'); bad(!s.ammoUp, id + 'Munition sprang zurück'); bad(!s.supBack, id + 'Super sprang zurück'); bad(!s.trickLate, id + 'Trick kam nicht sofort'); bad(s.trickNo <= 1 + s.tricks * .1, id + s.trickNo + ' von ' + s.tricks + ' Tricks abgelehnt');
      bad(s.takes <= s.knocks + 4, id + 'Gast ' + s.takes + '× zurückgesetzt bei ' + s.knocks + ' Stößen'); bad(!s.weit, id + 'Gast weit zurückgesetzt'); }
    const p = (q, i) => (q[i] / q[1] * 100).toFixed(1) + ' %'; console.log(name.padEnd(10) + ' Spaßregeln (zurückgesetzt/Stöße): ' + o.join(' · ') + ` · Kugeln ${p(b, 0)} Sprünge, ${p(b, 2)} rückwärts, bei Flummi ${p(f, 0)} und ${p(f, 2)}`);
    bad(mehr <= 6, name + ': Gast mit Spaßregel zu oft zurückgesetzt'); bad(b[2] / b[1] < .01, 'Kugeln fliegen rückwärts'); bad(b[0] / b[1] < .04, 'Kugeln springen'); bad(f[2] / f[1] < .06 && f[0] / f[1] < .06, 'Abprallende Kugeln springen'); }
  for (const k in viel) bad(viel[k].shots >= (k === 'dunkel' ? 4 : 20), k + ': kaum Schüsse (' + viel[k].shots + '), Test sagt nichts aus'); bad(viel.super.supers >= 10, 'Super-Party: kaum Supers (' + viel.super.supers + ')'); bad(viel.trick.tricks >= 40, 'Trick-Fieber: kaum Tricks (' + viel.trick.tricks + ')');
  console.log('           Spaßregeln: ' + Object.keys(viel).map(k => AC.RULES[k].name + ' ' + viel[k].shots + '/' + viel[k].supers + '/' + viel[k].tricks).join(' · ') + ' (Schüsse/Supers/Tricks)'); }
const vorgekommen = new Set();
for (const [name, net] of nets) {
  const s = { hits: 0, unfair: 0, jump: 0, frames: 0, mid: 0, p95: 0 }, N = 5, all = new Set(), host = new Set(); for (let i = 0; i < N; i++) { const r = playBoss({ ...net, seed: 21 + i * 13 }); for (const k of ['hits', 'unfair', 'jump', 'frames']) s[k] += r[k]; s.mid += r.mid / N; s.p95 += r.p95 / N; r.states.forEach(x => all.add(x)); r.host.forEach(x => { host.add(x); vorgekommen.add(x); }); }
  console.log(`${name.padEnd(10)} Boss: beim Gast ${s.mid.toFixed(0)} Punkte neben der echten Stelle (95 %: ${s.p95.toFixed(0)}) · ${s.jump} Sprünge in ${s.frames} Bildern · ${s.hits} Treffer, davon unfair ${s.unfair}`);
  bad(s.hits > 15, 'Boss trifft den Gast kaum, Test sagt nichts aus'); bad(s.unfair <= s.hits * .06, 'Boss trifft, obwohl der Gast ausgewichen war'); bad(s.jump / s.frames < .003, 'Boss springt beim Gast'); bad(s.mid < 14, 'Boss steht beim Gast an der falschen Stelle'); for (const x of host) bad(all.has(x), 'Gast sieht den Zustand ' + x + ' nie');
}
for (const x of AC.BOSS.states) bad(vorgekommen.has(x), 'Zustand ' + x + ' kam in keiner Runde vor, Test sagt nichts aus');
/* Welten mit Besonderheit: Der Gast rutscht über Eis, läuft durch Wind, springt mit Pilzen und geht durch Mondtore. Er darf dabei nicht zurückgesetzt werden */
for (const [name, net] of nets) {
  const o = [];
  for (const theme of AC.THEME_KEYS) { const s = { takes: 0, spots: 0, refused: 0, knocks: 0, ice: 0, weit: 0 }, steps = [];
    for (let i = 0; i < 3 || (theme === 'snow' && s.ice <= 30 && i < 9); i++) { const r = play({ ...net, theme, spots: true, brawler: heroes[(i * 2 + AC.THEME_KEYS.indexOf(theme)) % 6], seed: 41 + i * 9, secs: 30 }); for (const k in s) s[k] += r[k]; steps.push(...r.step); }
    o.push(AC.SPECIALS[theme].name + (s.spots ? ' ' + s.spots + '×' : '') + (s.refused ? ' (' + s.refused + ' abgelehnt)' : '') + ' zurück ' + s.takes);
    if (AC.SPECIALS[theme].k === 'jump' || AC.SPECIALS[theme].k === 'gate') bad(s.spots >= 4, theme + ': der Gast springt kaum, Test sagt nichts aus');
    if (theme === 'snow') bad(s.ice > 30, 'Gast ist kaum auf dem Eis, Test sagt nichts aus'); bad(s.refused <= 1 + s.spots * .15, theme + ': Sprünge werden abgelehnt');
    bad(s.weit <= s.refused, theme + ' ' + name + ': Gast ' + s.weit + '× weit zurückgesetzt (' + steps.join(', ') + ')'); bad(s.takes <= s.knocks + 3 + s.refused, theme + ' ' + name + ': Gast ' + s.takes + '× zurückgesetzt (' + steps.join(', ') + ')'); }
  const k = { grown: 0, beside: 0, takes: 0, knocks: 0, refused: 0 }; for (let i = 0; i < 2; i++) { const r = play({ ...net, theme: 'meadow', spots: true, cactus: true, brawler: heroes[i * 3], seed: 77 + i * 9, secs: 30 }); for (const q in k) k[q] += r[q]; }
  bad(k.grown >= 4, 'Kaktus wächst kaum auf der Landestelle, Test sagt nichts aus'); bad(!k.beside, name + ': Gast landet ' + k.beside + '× neben der Stelle, weil dort eine Kaktuswand steht'); bad(k.takes <= k.knocks + 2 + k.refused, name + ': Gast nach der Landung auf einem Kaktus ' + k.takes + '× zurückgesetzt');
  console.log(name.padEnd(10) + ' Welten: ' + o.join(' · ') + ' · Landung auf Kaktus ' + k.grown + '×, daneben ' + k.beside + ', zurück ' + k.takes);
}
/* Schritt für Schritt von Hand: Gast und Gastgeber sind sich kurz uneinig, wo die Figur steht. Danach müssen beide wieder am selben Ort sein, ohne dass jemand über die Karte gezogen wird */
function paar(type, theme, seed) {
  seedRandom(seed); const w = new AC.World('bounty', [{ name: 'Host', brawler: 'frost', team: 1, pid: 'host' }, { name: 'Gast', brawler: type, team: 0, pid: 'g', remote: true }], { lvl: 5, theme }), u = w.units[1]; let T = 0, q = 0;
  const v = new AC.ClientView({ mode: 'bounty', MW: w.MW, MH: w.MH, map: Array.from(w.map), sp: w.spNet(), theme: w.theme, mn: '', gs: 0, gd: 1, you: u.id, tm: 0, roster: w.units.map(u => ({ id: u.id, name: u.name, type: u.type, team: u.team, pid: u.pid, isBot: false, x: Math.round(u.x), y: Math.round(u.y) })) }, () => T);
  const o = { w, u, v, me: v.me, takes: [], weit: 0, zu: [0, 0], ab: () => Math.hypot(u.x - v.me.x, u.y - v.me.y), stell: (x, y, dx = 0, dy = 0) => { u.x = x + dx; u.y = y + dy; v.me.x = x; v.me.y = y; } }, take = v.take.bind(v); v.take = (m, a) => { const d = Math.hypot(m.x - a[1], m.y - a[2]); if (d > 12) o.takes.push(Math.round(d)); take(m, a); };
  const meldung = [], schnapp = []; let bild = 0; o.spot = k => v.spotMsg(k, q); o.super = (a, x, y) => v.castSuper(a, x, y, false, q).m; o.trick = () => v.castTrick(false, q);
  /* n Bilder laufen lassen. Meldungen und Schnappschüsse sind je zwei Sendungen lang unterwegs */
  o.lauf = n => { for (let i = 0; i < n; i++) { T += 1000 / 60; w.update(1 / 60); w.events.length = 0; const tc = w.tileChanges.splice(0); if (tc.length) v.tiles(tc); v.tick(1 / 60); if (!v.stepMe(...o.zu, 1 / 60) && !v.me.dash) v.me.ctrl.mx = v.me.ctrl.my = 0; v.out.length = 0; if (++bild % 2 === 0) { meldung.push(v.moveMsg(++q)); const s = w.snap(); s.rt = Math.round(T); schnapp.push(JSON.parse(JSON.stringify(s))); if (meldung.length > 2) w.remoteMove(u, JSON.parse(JSON.stringify(meldung.shift()))); if (schnapp.length > 2) v.apply(schnapp.shift()); } } };
  return o;
}
/* Kann an dieser Stelle eine Figur stehen? freeSpot allein sieht über Ecken hinweg, von dort würde sie gleich weggeschoben */
function steht(w, x, y, r) { const p = { x, y, r: 20 }; if (!w.freeSpot(x, y, r)) return false; w.collide(p); return Math.hypot(p.x - x, p.y - y) < .01; }
{ let schief = 0, n = 0;
  for (let i = 0; i < 12; i++) for (const ab of [false, true]) {   // Rückstoß genau beim Betreten des Mondtors; ab: Der Gastgeber lehnt den Sprung ab, weil die Figur dort gerade betäubt ist
    const o = paar('nova', 'night', 300 + i), { w, u, v, me } = o, k = i % w.sp.list.length, p = w.sp.list[k]; o.stell(p.x, p.y); u.spLock = me.spLock = false; o.lauf(12); o.stell(p.x, p.y); o.takes.length = 0;
    w.knock(u, i % 2 ? 1 : -1, 0, 34); const J = o.spot(k), x0 = u.x, y0 = u.y; let zug = 0; o.zu = [0, i % 3 - 1]; for (let j = 0; j < 8; j++) { o.lauf(1); zug = Math.max(zug, Math.hypot(u.x - x0, u.y - y0)); } if (ab) u.stunUntil = w.time + .05;   // Die Bewegungen des Gastes sind schneller da als sein Sprung
    w.remoteAct(u, J); o.lauf(60); n++; const gut = zug < 8 && o.ab() < 14 && (ab ? o.takes.length >= 1 && o.takes.length <= 3 && Math.hypot(u.x - p.x, u.y - p.y) < 330 : !o.takes.length); if (!gut) { schief++; if (process.env.LOG) console.log('   Tor', i, ab, 'gezogen', zug.toFixed(0), 'Abstand', o.ab().toFixed(0), 'zurück', o.takes.join()); } }
  bad(!schief, 'Rückstoß am Mondtor: ' + schief + ' von ' + n + '× laufen Gast und Gastgeber auseinander'); console.log('Uneinig    Rückstoß am Mondtor: ' + (n - schief) + ' von ' + n + ' gut'); }
{ let schief = [], n = 0;
  for (const type of AC.BRAWLER_KEYS) for (let i = 0; i < (type === 'volt' || type === 'funke' ? 24 : 4); i++) {   // Der Super beginnt beim Gastgeber einige Pixel weiter hinten und endet trotzdem an derselben Stelle
    const o = paar(type, 'desert', 500 + i), { w, u, v, me } = o; let x, y, dx, dy, c = 0; do { x = 80 + Math.random() * (w.MW * AC.T - 160); y = 80 + Math.random() * (w.MH * AC.T - 160); const a = Math.random() * 6.28; dx = Math.cos(a) * 55; dy = Math.sin(a) * 55; } while (c++ < 500 && !(steht(w, x, y, 22) && steht(w, x + dx, y + dy, 22)));
    o.lauf(12); u.sup = me.sup = 1; o.stell(x, y, dx, dy); o.takes.length = 0; const a = +(Math.random() * 6.28).toFixed(3), S = o.super(a, x + Math.cos(a) * 400, y + Math.sin(a) * 400);
    w.remoteAct(u, S); const flog = !!u.dash, ort = []; for (let j = 0; j < 80; j++) { o.lauf(1); if (flog && !u.dash) ort.push([u.x, u.y]); } const zuck = Math.max(0, ...ort.map(p => Math.hypot(p[0] - me.x, p[1] - me.y)));   // Ist er gelandet, darf ihn keine Meldung von unterwegs mehr zurückziehen: Er bleibt, wo beide am Ende stehen
    n++; if (o.ab() > 14 || o.takes.length || zuck > 16) { schief.push(type); if (process.env.LOG) console.log('   Super', type, i, 'Abstand', o.ab().toFixed(0), 'zurück', o.takes.join(), 'zuckt', zuck.toFixed(0)); } }
  bad(!schief.length, 'Super endet beim Gast woanders als beim Gastgeber: ' + schief.join(', ')); console.log('           Supers enden an derselben Stelle, ohne zu zucken: ' + (n - schief.length) + ' von ' + n); }
{ let schief = [], n = 0;
  for (const type of ['volt', 'funke']) for (let i = 0; i < 12; i++) for (const nur of ['Gast', 'Gastgeber']) {   // Der Super versetzt die Figur nur auf einer Seite (dort war er nicht geladen, oder hier lag noch der Ball am Fuß): Es gilt, was beim Gastgeber passiert ist
    const o = paar(type, 'desert', 800 + i), { w, u, v, me } = o; let x, y, c = 0; do { x = 80 + Math.random() * (w.MW * AC.T - 160); y = 80 + Math.random() * (w.MH * AC.T - 160); } while (c++ < 500 && !steht(w, x, y, 22));
    o.lauf(12); o.stell(x, y); o.lauf(12); u.sup = me.sup = 1; o.takes.length = 0; const a = Math.random() * 6.28; let S; if (nur === 'Gast') { S = o.super(a, x, y); u.sup = 0; } else { v.canPredict = () => false; S = o.super(a, x, y); }
    w.remoteAct(u, S); o.lauf(60); n++; const weg = Math.hypot(u.x - x, u.y - y); if (o.ab() > 14 || (nur === 'Gast' && weg > 60)) { schief.push(type + ' nur ' + nur); if (process.env.LOG) console.log('   Super', type, i, 'nur', nur, 'Abstand', o.ab().toFixed(0), 'weg', weg.toFixed(0), 'zurück', o.takes.join()); } }
  bad(!schief.length, 'Super nur auf einer Seite: ' + schief.join(', ')); console.log('           Supers nur auf einer Seite: ' + (n - schief.length) + ' von ' + n + ' wieder am selben Ort'); }
{ const o = paar('nova', 'desert', 700), { w, u, me } = o, C = w.collide, X = 4.5 * AC.T, Y = 10.5 * AC.T; for (const y of [9, 10, 11]) for (const x of [3, 4, 5]) w.setTile(y * w.MW + x, 0); o.lauf(12); o.stell(X, Y);   // Der Gastgeber kommt nicht hinterher (hier: Die Figur steckt bei ihm fest). Dann geht der Gast genau einmal zurück, statt für immer woanders zu stehen
  w.collide = function (q) { if (q === u) { q.x = X; q.y = Y; } else C.call(this, q); }; me.x = X + 500; o.takes.length = 0; o.lauf(120);
  bad(o.ab() < 14 && o.takes.length === 1, 'Gastgeber kommt nicht hinterher: Abstand ' + o.ab().toFixed(0) + ', zurück ' + o.takes.join()); console.log('           Gastgeber kommt nicht hinterher: ' + o.takes.length + '× zurück, danach am selben Ort'); }
{ let schief = [], n = 0, nein = 0; const frei = (o, r) => { const { w } = o; let x, y, c = 0; do { x = 80 + Math.random() * (w.MW * AC.T - 160); y = 80 + Math.random() * (w.MH * AC.T - 160); } while (c++ < 800 && !(steht(w, x, y, r) && steht(w, x - 60, y, r) && steht(w, x + 60, y, r))); return [x, y]; };
  for (const type of AC.BRAWLER_KEYS) for (let i = 0; i < 8; i++) for (const wie of ['gleich', 'versetzt', 'abgelehnt']) {   // Trick: beim Gast sofort zu sehen, danach sind beide am selben Ort und die Pause ist gleich lang. versetzt: Der Gastgeber sieht die Figur noch 50 Punkte weiter hinten. abgelehnt: Dort ist sie gerade betäubt
    const o = paar(type, 'desert', 900 + i), { w, u, v, me } = o, [x, y] = frei(o, 22); o.lauf(12); o.stell(x, y); o.zu = [.8, 0]; o.lauf(130); o.zu = [0, 0]; o.lauf(14); u.hp = 900;
    if (wie === 'versetzt') { const z = w.shove; const sx = u.x, sy = u.y; z.call(w, u, -50, 0); if (Math.hypot(u.x - sx, u.y - sy) < 1) continue; } o.takes.length = 0; const vx = me.x, vy = me.y, r = o.trick(); if (!r) { nein++; if (type !== 'mira' && type !== 'volt') schief.push(type + ' geht nicht'); continue; }
    const st = STATE[type], sofort = r.ev.some(e => e.k === 'trick') && (!st || me[st]) && (type !== 'volt' || Math.hypot(me.x - vx, me.y - vy) > 30) && (type !== 'nova' || me.ld) && (type !== 'mira' || me.air) && (type !== 'funke' || me.ammo === 3);
    if (wie === 'abgelehnt') u.stunUntil = w.time + .05; w.remoteAct(u, r.m); o.lauf(70); n++;
    const pause = Math.abs(me.trT - v.time - Math.max(0, u.trT - w.time)), ab = o.ab(), gut = sofort && ab < 14 && pause < .25 && (wie === 'abgelehnt' ? u.trN === 0 : u.trN === 1 && !o.takes.length);
    if (!gut) { schief.push(type + ' ' + wie); if (process.env.LOG) console.log('   Trick', type, i, wie, 'sofort', sofort, 'Abstand', ab.toFixed(0), 'Pause', pause.toFixed(2), 'zurück', o.takes.join(), 'gezählt', u.trN); } }
  bad(!schief.length, 'Trick beim Gast: ' + [...new Set(schief)].join(', ')); bad(nein < 40, 'Trick geht zu oft nicht: ' + nein); console.log('           Tricks: ' + (n - schief.length) + ' von ' + n + ' sofort zu sehen und danach am selben Ort'); }
{ let schief = [], n = 0;
  for (const type of AC.BRAWLER_KEYS) for (let i = 0; i < 2; i++) for (const wie of ['erschreckt', 'gezogen']) for (const was of ['Trick', 'Super', 'Schuss']) {   // Beim Gastgeber hat die Figur gerade jemand erschreckt (Buhnifaz) oder am Haken (Hinnerk), der Gast weiß es noch nicht und tut etwas. Das geht dann nicht, kostet nichts und wird auch nicht nachgeholt. Er folgt sofort dem Gastgeber (am Haken ist er so schnell, dass er dabei gut 100 Punkte zurückliegt)
    const o = paar(type, 'desert', 1100 + i), { w, u, v, me } = o, h = w.units[0]; let x, y, c = 0; do { x = 200 + Math.random() * (w.MW * AC.T - 400); y = 200 + Math.random() * (w.MH * AC.T - 400); } while (c++ < 800 && !(steht(w, x, y, 22) && steht(w, x - 60, y, 22) && steht(w, x + 60, y, 22)));
    o.lauf(12); o.stell(x, y); o.zu = [.8, 0]; o.lauf(130); o.zu = [0, 0]; o.lauf(14); u.sup = me.sup = 1; u.ammo = me.ammo = 3; u.stunUntil = u.shieldUntil = 0; o.takes.length = 0; let schuss = 0; const at = w.attack; w.attack = function (q, ...r) { const k = at.call(this, q, ...r); if (q === u && k) schuss++; return k; };
    if (wie === 'erschreckt') w.scare(u, u.x + (i ? 70 : -70), u.y + 20, 1.5); else { h.x = Math.min(w.MW * AC.T - 80, u.x + 330); h.y = u.y; w.reel(u, h); } if (!u.dash) { schief.push('Prüfung ' + wie); continue; }
    const a = Math.random() * 6.28, r = was === 'Trick' ? o.trick() : null, m = was === 'Trick' ? r && r.m : was === 'Super' ? o.super(a, me.x + Math.cos(a) * 200, me.y + Math.sin(a) * 200) : { t: 'f', n: v.act({ ammo: 1 }), a, x: me.x, y: me.y, px: me.x, py: me.y, d: 0 }; if (!m) continue;   // Volt und Mira finden manchmal keinen Platz
    o.zu = [0, i ? 1 : -1]; o.lauf(4); w.remoteAct(u, m); o.lauf(10); let weit = 0; const t0 = w.time; while (u.dash && w.time < t0 + 3) { o.lauf(1); weit = Math.max(weit, o.ab()); } o.zu = [0, 0]; o.lauf(40); n++;
    const gut = weit < (wie === 'gezogen' ? 140 : 60) && o.ab() < 14 && !schuss && u.trN === 0 && u.sup === 1 && u.sq === m.n && !v.pend.length && me.trT <= v.time + .11;
    if (!gut) { schief.push(type + ' ' + wie + ' ' + was); if (process.env.LOG) console.log('  ', type, i, wie, was, 'auseinander', weit.toFixed(0), 'danach', o.ab().toFixed(0), 'nachgeholt', schuss, u.trN, u.sup, 'zurück', o.takes.join()); } }
  bad(!schief.length, 'Erschreckt oder gezogen, bevor eine Aktion ankommt: ' + schief.length + ' von ' + n + ', zum Beispiel ' + [...new Set(schief)].slice(0, 6).join(', ')); console.log('           Erschreckt oder gezogen: ' + (n - schief.length) + ' von ' + n + ' folgen sofort, nichts wird nachgeholt'); }
{ let schief = [], n = 0, nein = 0;
  for (const [type, sprung] of [['funke', 'Super'], ['buddel', 'Super'], ['nova', 'Trick'], ['mira', 'Trick'], ['volt', 'Pilz']]) for (let i = 0; i < 6; i++) for (const dann of ['Trick', 'Super', 'Schuss']) for (const vor of [0, 1, 4]) {   // Der Gast ist nach seinem Sprung schon gelandet und schießt, beim Gastgeber fliegt die Figur noch: Der Schuss wartet. Die nächste Aktion kommt genau nach der Landung an (oder vor Bilder nach dem Schuss) und darf ihn nicht überholen. Sonst liefe die Bestätigung rückwärts, und die Figur bliebe beim Gastgeber stehen
    if (dann === sprung) continue; const o = paar(type, sprung === 'Pilz' ? 'meadow' : 'desert', 1700 + i), { w, u, v, me } = o, p = sprung === 'Pilz' && w.sp.list[i % w.sp.list.length]; let x, y, a, c = 0; do { x = 200 + Math.random() * (w.MW * AC.T - 400); y = 200 + Math.random() * (w.MH * AC.T - 400); a = +(Math.random() * 6.28).toFixed(3); } while (c++ < 3000 && ![0, 60, 120, 180, 240, 300].every(k => steht(w, x + Math.cos(a) * k, y + Math.sin(a) * k, 22))); if (p) { x = p.x; y = p.y; }
    u.spLock = me.spLock = true; o.lauf(12); o.stell(x, y); o.lauf(130); o.stell(x, y); u.spLock = me.spLock = false; u.sup = me.sup = 1; u.ammo = me.ammo = 3; u.stunUntil = u.shieldUntil = 0; o.takes.length = 0; me.ang = a;
    const schuss = () => ({ t: 'f', n: v.act({ ammo: 1 }), a, x: me.x, y: me.y, px: me.x, py: me.y, d: 0 }), los = was => { if (was === 'Pilz') return o.spot(i % w.sp.list.length); if (was === 'Schuss') return schuss(); if (was === 'Super') return o.super(a, x + Math.cos(a) * 300, y + Math.sin(a) * 300); const r = o.trick(); return r && r.m; };
    const S = los(sprung); if (!S || !(me.ld || me.air)) { schief.push('Prüfung ' + type); n++; continue; } o.lauf(8); w.remoteAct(u, S); while (me.ld && u.dash) o.lauf(1); if (!u.dash) { schief.push('Prüfung Landung ' + type); n++; continue; }
    const f = schuss(), k = los(dann); if (!k) { nein++; continue; } let sq = 0, zurueck = false, da = false; w.remoteAct(u, f); for (let j = 0; j < 140; j++) { if (!da && (!u.dash || vor && j >= vor)) { w.remoteAct(u, k); da = true; } o.lauf(1); if (u.sq < sq) zurueck = true; sq = u.sq; } n++;
    if (zurueck || u.sq !== k.n || v.pend.length || o.ab() > 14) { schief.push(type + ' ' + dann); if (process.env.LOG) console.log('   Reihenfolge', type, i, dann, vor, 'rückwärts', zurueck, 'bestätigt', u.sq, 'von', k.n, 'offen', v.pend.length, 'Abstand', o.ab().toFixed(0), 'zurück', o.takes.join()); } }
  bad(!schief.length, 'Zwei Aktionen gleich nach der Landung: ' + schief.length + ' von ' + n + ' in falscher Reihenfolge, zum Beispiel ' + [...new Set(schief)].slice(0, 6).join(', ')); console.log('           Zwei Aktionen gleich nach der Landung: ' + (n - schief.length) + ' von ' + n + ' in der richtigen Reihenfolge' + (nein ? ' (' + nein + '× ging es nicht)' : '')); }
{ let schief = [], n = 0, nein = 0;
  for (let i = 0; i < 8; i++) for (const wie of ['Super', 'Tor']) for (const spaet of [2, 9, 24]) for (const wann of [-24, -9, -3, 0, 3, 9, 24]) {   // Volt springt (Super oder Mondtor) und spult ziemlich genau 2 s danach zurück. Beim Gastgeber kam der Sprung einige Bilder später an, dort stand er vor 2 s also vielleicht noch davor. Er landet trotzdem da, wo der Gast es gesehen hat
    const o = paar('volt', wie === 'Tor' ? 'night' : 'desert', 1300 + i), { w, u, v, me } = o; let x, y, c = 0, m; if (wie === 'Tor') { const p = w.sp.list[i % w.sp.list.length]; x = p.x; y = p.y; } else do { x = 200 + Math.random() * (w.MW * AC.T - 400); y = 200 + Math.random() * (w.MH * AC.T - 400); } while (c++ < 800 && !steht(w, x, y, 22));
    u.spLock = me.spLock = true; o.lauf(12); o.stell(x, y); o.lauf(150); o.stell(x, y); u.spLock = me.spLock = false; u.sup = me.sup = 1; const a = +(Math.random() * 6.28).toFixed(3); m = wie === 'Tor' ? o.spot(i % w.sp.list.length) : o.super(a, x + Math.cos(a) * 400, y + Math.sin(a) * 400);
    const lx = me.x, ly = me.y; for (const zu of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (steht(w, lx + zu[0] * 60, ly + zu[1] * 60, 22)) { o.zu = zu; break; }
    o.lauf(spaet); w.remoteAct(u, m); o.lauf(60); o.zu = [0, 0]; o.lauf(60 - spaet + wann); o.takes.length = 0; const r = o.trick(); if (!r) { nein++; continue; } const dx = me.x, dy = me.y; o.lauf(2); w.remoteAct(u, r.m); o.lauf(60); n++;
    const da = Math.hypot(u.x - dx, u.y - dy); if (!(da < 14 && o.ab() < 14 && !o.takes.length && u.trN === 1)) { schief.push(wie + ' ' + wann); if (process.env.LOG) console.log('   Zurückspulen', wie, i, 'Sprung', spaet, 'später,', wann, 'Bilder neben 2 s: daneben', da.toFixed(0), 'Abstand', o.ab().toFixed(0), 'zurück', o.takes.join(), 'gezählt', u.trN); } }
  bad(!schief.length, 'Zurückspulen kurz nach einem Sprung: ' + schief.length + ' von ' + n + ' landen beim Gastgeber woanders, zum Beispiel ' + [...new Set(schief)].slice(0, 5).join(', ')); bad(nein < n / 3, 'Zurückspulen geht zu oft nicht: ' + nein); console.log('           Zurückspulen nach einem Sprung: ' + (n - schief.length) + ' von ' + n + ' am selben Ort' + (nein ? ' (' + nein + '× ging es nicht)' : '')); }
{ const erg = {}, schief = [];   // Fremde Geschosse zeigt der Gast um die Leitungszeit voraus. Genau dort muss jedes beim Gastgeber so viel später auch wirklich sein, auch in Kurven (Karten), auf dem Rückweg (Bumerang) und wenn es langsamer wird (Blasen)
  for (const type of AC.BRAWLER_KEYS) for (const was of ['Angriff', 'Super']) for (let i = 0; i < 6; i++) {
    const o = paar('nova', 'desert', 2100 + i), { w, u, v } = o, h = w.units[0]; w.swap(h, type); h.sup = 1; h.ammo = 3; v.rtt = 160; let x, y, a, c = 0; do { x = 200 + Math.random() * (w.MW * AC.T - 400); y = 200 + Math.random() * (w.MH * AC.T - 400); a = Math.random() * 6.28; } while (c++ < 3000 && !([0, 50, 100, 150, 200, 250].every(k => steht(w, x + Math.cos(a) * k, y + Math.sin(a) * k, 24)) && Math.hypot(x - u.x, y - u.y) > 1000));
    const spur = new Map(), soll = [], L = new Map(), sb = v.sim.stepBullet, sn = w.snap.bind(w), ap = v.apply.bind(v), up = w.update.bind(w); let tief = 0, an = false;
    v.sim.stepBullet = function (b, dt, out) { if (an && !tief) L.set(b.id, (L.get(b.id) || 0) + dt); tief++; const r = sb.call(this, b, dt, out); tief--; return r; };   // L: um wie viele Sekunden der Gast es vorausrechnet
    w.snap = () => Object.assign(sn(), { wt: w.time }); v.apply = s => { L.clear(); an = true; ap(s); an = false; for (const [id, b] of v.fly) if (L.has(id)) soll.push([id, s.wt + L.get(id), b.x, b.y, b.style, b.dead]); };
    w.update = dt => { up(dt); h.ctrl.mx = h.ctrl.my = 0; for (const b of w.bullets) { if (!spur.has(b.id)) spur.set(b.id, []); spur.get(b.id).push([w.time, b.x, b.y]); } };
    h.x = x; h.y = y; o.lauf(40); const zx = x + Math.cos(a) * 300, zy = y + Math.sin(a) * 300; if (was === 'Angriff') w.attack(h, a, zx, zy); else w.superAtk(h, a, zx, zy); o.lauf(150);
    for (const [id, t, bx, by, st, ende] of soll) { const q = spur.get(id), e = erg[type + ' ' + st] = erg[type + ' ' + st] || []; if (!q) continue;
      if (ende) { const E = q[q.length - 1]; e.push(Math.max(0, Math.hypot(bx - E[1], by - E[2]) - AC.STYLE_SPEED[st] / 60)); continue; }   // hier schon am Ende: Dort muss es auch beim Gastgeber zu Ende sein, auf einen Schritt genau
      const k = q.findIndex(z => z[0] >= t - 1e-6); if (k < 1) continue; const A = q[k - 1], B = q[k], m = (t - A[0]) / (B[0] - A[0]); e.push(Math.hypot(bx - A[1] - (B[1] - A[1]) * m, by - A[2] - (B[2] - A[2]) * m)); } }
  for (const k in erg) { const e = erg[k].sort((a, b) => a - b), mitte = e[e.length >> 1], viel = e[Math.floor(e.length * .9)]; if (process.env.LOG) console.log('   voraus', k.padEnd(20), e.length, 'Mitte', mitte.toFixed(1), '90 %', viel.toFixed(1), 'größte', e[e.length - 1].toFixed(0)); if (!(e.length >= 3 && mitte < (k === 'glut flame' ? 9 : 3) && viel < (k === 'glut flame' ? 18 : 12))) schief.push(k + ' ' + mitte.toFixed(0) + '/' + viel.toFixed(0)); }   // Brandolfs Flammen sind absichtlich verschieden schnell
  bad(!schief.length, 'Vorausberechnete Geschosse sind woanders als beim Gastgeber (Mitte/90 %): ' + schief.join(', ')); console.log('           Vorausberechnet: ' + (Object.keys(erg).length - schief.length) + ' von ' + Object.keys(erg).length + ' Geschoss-Arten sind dort, wo sie beim Gastgeber ankommen'); }
console.log(fail ? fail + ' Fehler' : 'Mehrspieler-Leitung ok'); process.exit(fail ? 1 : 0);
