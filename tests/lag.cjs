// Mehrspieler ohne Browser: ein Gastgeber (World) und ein Gast (ClientView) an einer nachgestellten, schlechten Leitung. Läuft mit eigener Uhr, also schneller als in Echtzeit.
// Prüft, dass sich der Gast flüssig und direkt anfühlt. Aufruf: node tests/lag.cjs [alt]   („alt“: Kugeln ohne Vorsprung, zum Vergleich der Trefferquote)
require('../data.js'); require('../rewards.js'); require('../world.js'); require('../client.js');
const AC = globalThis.AC, BR = AC.BRAWLERS; let fail = 0;
const noFF = process.argv[2] === 'alt';
const seedRandom = s => { Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; };
const bad = (ok, msg) => { if (!ok) { console.error('  FEHLER:', msg); fail++; } };

function play({ mode = 'bounty', brawler = 'nova', lag = 0, jit = 0, loss = 0, secs = 40, seed = 5, lvl = 5 }) {
  seedRandom(seed);
  const ps = [{ name: 'Host', brawler: 'frost', team: 0, pid: 'host' }, { name: 'Gast', brawler, team: 0, pid: 'g', remote: true }];
  for (let i = 0; i < 4; i++) ps.push({ name: 'Bot' + i, brawler: AC.BRAWLER_KEYS[(i * 3 + seed) % 16], team: i < 1 ? 0 : 1, isBot: true });
  const w = new AC.World(mode, ps, { lvl }), gu = w.units[1]; gu.lastRemote = 4; w.units[0].isBot = true;
  let T = 0; const q = [];   // Nachrichten unterwegs: [Ankunft, an, Nachricht]
  const due = { h: 0, g: 0 };
  const safe = (to, m) => { const at = Math.max(due[to], T + lag + Math.random() * jit + (Math.random() * 100 < loss ? 120 + lag * 2 : 0)); due[to] = at; q.push([at, to, JSON.parse(JSON.stringify(m))]); };
  const fast = (to, m) => { if (Math.random() * 100 >= loss) q.push([T + lag + Math.random() * jit, to, JSON.parse(JSON.stringify(m))]); };
  const v = new AC.ClientView({ mode, MW: w.MW, MH: w.MH, map: Array.from(w.map), theme: w.theme, mn: '', gs: w.gasStart, gd: w.gasDur, you: gu.id, tm: 0,
    roster: w.units.map(u => ({ id: u.id, name: u.name, type: u.type, team: u.team, pid: u.pid, isBot: u.isBot, x: Math.round(u.x), y: Math.round(u.y) })) }, () => T);
  const me = v.me, st = { shots: 0, supers: 0, late: 0, ammoUp: 0, supBack: 0, takes: 0, dmg: 0, jerkG: [0, 0], jerkH: [0, 0], bul: [0, 0, 0], ownJump: 0, step: [], forced: 0 };
  // Tatsächliche Übernahmen der Gastgeber-Position zählen (außer nach Tod, Betäubung, Rückstoß)
  const take = v.take.bind(v); v.take = (o, a) => { const d = Math.hypot(o.x - a[1], o.y - a[2]); if (o.alive && wasAlive && !o.stun && d > 6 && T > 1500) { st.takes++; st.step.push(Math.round(d)); if (process.env.LOG) console.log('   zurück', brawler, 't', (T / 1000).toFixed(1), 'd', d.toFixed(0), 'ep', o.ep, '->', a[12], 'flags', a[9], 'offen', JSON.stringify(v.pend), 'moved', o.moved); } take(o, a); };
  let wasAlive = true;
  const trueEp = { n: 0 }; const knock = w.knock.bind(w); w.knock = (u, ...r) => { if (u === gu) trueEp.n++; knock(u, ...r); };
  let rejected = 0, snapT = 0, sendT = 0, pingT = 0, seq = 0, mvT = 0, dir = [0, 0], fireT = 0, sq = 0; const lastH = {}, lastG = {}, lastB = new Map(); let prevAmmo = 3, pings = [];
  const jerk = (last, id, x, y, dt, acc, skip) => { const l = last[id]; if (l && !skip) { const vx = (x - l.x) / dt, vy = (y - l.y) / dt; if (l.vx !== undefined && Math.hypot(vx, vy) < 700) { acc[0] += (vx - l.vx) ** 2 + (vy - l.vy) ** 2; acc[1]++; } last[id] = { x, y, vx, vy }; } else last[id] = { x, y }; };
  const dt = 1 / 60; let nextH = 0, nextG = 7;
  while (T < secs * 1000 && !w.over) {
    T = Math.min(nextH, nextG); q.sort((a, b) => a[0] - b[0]);
    while (q.length && q[0][0] <= T) { const [, to, m] = q.shift();
      if (to === 'h') {
        if (m.t === 'i') { if (m.q > sq) { sq = m.q; w.applyRemote(gu, m.x, m.y, m.a / 100, m.ep, m.mx, m.my); } }
        else if (m.t === 'p') fast('g', { t: 'P', c: m.c });
        else { const net = { n: m.n, id: gu.id, ff: noFF ? 0 : Math.min(160, m.d) / 1000, x: m.px, y: m.py }; if (m.t === 'f') { if (!w.attack(gu, m.a, m.x, m.y, net)) { rejected++; if (process.env.LOG) console.log('   abgelehnt', brawler, 'lebt', gu.alive, 'betäubt', w.time < gu.stunUntil, 'Sprung', !!gu.dash, 'Munition', gu.ammo.toFixed(2)); } } else w.superAtk(gu, m.a, m.x, m.y, net); gu.sq = m.n; }
      } else if (m.t === 's') { wasAlive = me.alive; v.apply(m); if (v.pend.some(p => p.sup) && me.sup > 0) st.supBack++; }
      else if (m.t === 'v') v.tiles(m.tc); else if (m.t === 'P') { pings.push(T - m.c); if (pings.length > 9) pings.shift(); v.rtt = pings.slice().sort((a, b) => a - b)[pings.length >> 1]; } }
    if (T === nextH) { nextH += 1000 / 60; w.update(dt); const ev = w.events.splice(0), tc = w.tileChanges.splice(0); for (const e of ev) if (e.k === 'dmg' && e.s === gu.id) st.dmg += e.v;
      snapT -= dt; if (snapT <= .004) { snapT += 1 / 30; const s = w.snap(); s.t = 's'; s.rt = Math.round(T); fast('g', s); } if (tc.length) safe('g', { t: 'v', tc });
      for (const u of w.units) if (u !== gu) jerk(lastH, u.id, u.x, u.y, dt, st.jerkH, !u.alive || u.dash); }
    if (T === nextG) { nextG += 1000 / 60; v.tick(dt);
      // Gast: läuft in wechselnde Richtungen und schießt auf das, was er sieht (mit Vorhalt für die Flugzeit)
      mvT -= dt; if (mvT <= 0) { mvT = .4 + Math.random() * .8; const a = Math.random() * 6.28; dir = Math.random() < .15 ? [0, 0] : [Math.cos(a), Math.sin(a)]; }
      const free = v.stepMe(dir[0], dir[1], dt);
      let tgt = null, bd = BR[brawler].range * .95; for (const u of v.units) if (u.alive && u.team !== me.team && v.visibleTo(u, me)) { const d = Math.hypot(u.x - me.x, u.y - me.y); if (d < bd) { bd = d; tgt = u; } }
      fireT -= dt; const busy = !free || !tgt || fireT > 0;
      if (!busy && me.sup >= 1) { const a = +Math.atan2(tgt.y - me.y, tgt.x - me.x).toFixed(3), n = v.act({ sup: 1 }); safe('h', { t: 'S', n, a, x: tgt.x, y: tgt.y, px: Math.round(me.x), py: Math.round(me.y), d: v.delay }); me.sup = 0; if (v.canPredict()) v.predict(n, a, tgt.x, tgt.y, true); st.supers++; fireT = .5; }
      else if (!busy && me.ammo >= 1) { const sp = { nova: 1250, funke: 820, frost: 1000, bumm: 900, flora: 950, gummi: 1000 }[brawler] || 900, tof = bd / sp, tx = tgt.x + tgt.vx * tof, ty = tgt.y + tgt.vy * tof;
        const a = +Math.atan2(ty - me.y, tx - me.x).toFixed(3), n = v.act({ ammo: 1 }); me.ang = a; safe('h', { t: 'f', n, a, x: Math.round(tx), y: Math.round(ty), px: Math.round(me.x), py: Math.round(me.y), d: v.delay });
        me.ammo -= 1; const n0 = v.pred.size + v.predL.size + v.sim.sched.length; v.predict(n, a, Math.round(tx), Math.round(ty), false); if (brawler !== 'wirbel' && v.pred.size + v.predL.size + v.sim.sched.length <= n0) st.late++; st.shots++; fireT = .45; prevAmmo = me.ammo; }
      if (me.alive && lastG._al && me.ammo > prevAmmo + .5) { if (rejected) rejected--; else st.ammoUp++; }   // vom Gastgeber abgelehnte Schüsse (gerade betäubt) kommen zu Recht zurück
      prevAmmo = me.ammo; lastG._al = me.alive;
      sendT -= dt; if (sendT <= .004) { sendT += 1 / 30; fast('h', { t: 'i', q: ++seq, x: Math.round(me.x), y: Math.round(me.y), a: Math.round(me.ang * 100), ep: me.ep, mx: +dir[0].toFixed(2), my: +dir[1].toFixed(2) }); }
      pingT -= dt; if (pingT <= 0) { pingT = .6; fast('h', { t: 'p', c: T }); }
      for (const u of v.units) if (u !== me) jerk(lastG, u.id, u.x, u.y, dt, st.jerkG, !u.alive || u.dash);
      const now = new Map(); for (const [id, b] of v.fly) if (!b.hid && b.sx !== undefined) now.set(id, [b.sx, b.sy, Math.hypot(b.vx, b.vy) * dt, b.vx, b.vy, b.ot, b.dead, b.style]);
      for (const [id, b] of now) { const l = lastB.get(id); if (!l) continue; const along = ((b[0] - l[0]) * b[3] + (b[1] - l[1]) * b[4]) / Math.hypot(b[3], b[4]); st.bul[1]++; if (along < -1.5 && !b[6]) { st.bul[2]++; if (process.env.LOG) console.log('   rückwärts', b[7], along.toFixed(1), 'Aufholzeit', b[5].toFixed(2), 'vorher fest', l[6]); } if (l[5] <= 0 && b[5] <= .08) st.bul[0] += Math.abs(along - b[2]) > 6 ? 1 : 0; } lastB.clear(); for (const [k, b] of now) lastB.set(k, b);
    }
  }
  const rms = a => Math.sqrt(a[0] / (a[1] || 1));
  return { ...st, jg: rms(st.jerkG), jh: rms(st.jerkH), buf: v.clock.buf, rtt: v.rtt, acc: st.shots ? st.dmg / st.shots : 0, knocks: trueEp.n };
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
console.log(fail ? fail + ' Fehler' : 'Mehrspieler-Leitung ok'); process.exit(fail ? 1 : 0);
