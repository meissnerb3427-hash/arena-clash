// „Gehirn“ für die Spieltests (playtest.mjs, playtest-touch.mjs): liest nur, was ein Mensch auf dem Bildschirm sieht, und entscheidet, wohin gelaufen und geschossen wird.
// Läuft in der Seite: await page.evaluate(brain) legt window.__ptBrain() an.
export const brain = () => {
  window.__ptBrain = function () {
    const S = window.__ac.S; if (!S) return { menu: true };
    const v = S.view, me = S.me, cam = window.__ac.cam, A = window.AC, T = A.T, BR = A.BRAWLERS, iw = innerWidth, ih = innerHeight;
    const o = { t: +v.time.toFixed(2), over: !!v.over, alive: me.alive, hp: Math.round(me.hp), maxHp: Math.round(me.maxHp), ammo: +me.ammo.toFixed(2), sup: +me.sup.toFixed(2),
      x: Math.round(me.x), y: Math.round(me.y), kills: me.kills || 0, deaths: me.deaths || 0, gems: me.gems || 0, cubes: me.cubes || 0, score: v.score ? v.score.slice() : null, paused: !!S.paused };
    if (v.boss) o.boss = { st: v.boss.st, k: v.boss.t / (v.boss.dur || 1), hp: Math.round(v.boss.u.hp / v.boss.u.maxHp * 100), ph: v.boss.ph };
    if (!me.alive || v.over) return o;
    const b = BR[me.type], lob = me.type === 'brocken', range = b.range, dist = (a, c, d, e) => Math.hypot(d - a, e - c);
    const scr = (x, y) => ({ sx: (x - cam.x) * cam.scale + iw / 2, sy: (y - cam.y) * cam.scale + ih / 2 });
    const seen = u => { const p = scr(u.x, u.y); return p.sx > -20 && p.sx < iw + 20 && p.sy > -20 && p.sy < ih + 20; };   // nur, was auf dem Bildschirm ist
    const ens = v.units.filter(u => u.alive && u.id !== me.id && (!v.teams || u.team !== me.team) && v.visibleTo(u, me) && (seen(u) || v.boss));
    let tg = null, td = 1e9; for (const u of ens) { const d = dist(me.x, me.y, u.x, u.y) - ((u.r || 20) - 20); if (d < td) { td = d; tg = u; } }
    const carrier = v.ball ? (v.ballCarrierId ? v.ballCarrierId() : (v.ball.carrier && v.ball.carrier.id)) : null, iCarry = carrier === me.id;
    // Ziel wählen
    let goal = null, why = '';
    const cx = v.MW * T / 2, cy = v.MH * T / 2;
    if (me.hp < me.maxHp * .35) { const h = v.pickups.filter(p => p.kind === 'heal').sort((a, c) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, c.x, c.y))[0];
      if (h && dist(me.x, me.y, h.x, h.y) < 700) { goal = h; why = 'Heilpilz'; } else if (v.teams && me.spawn) { goal = me.spawn; why = 'zurück'; } }
    if (!goal && v.mode === 'showdown') {
      const s = v.safeHalf ? v.safeHalf() : 1e9; if (Math.abs(me.x - cx) > s - 60 || Math.abs(me.y - cy) > s - 60) { goal = { x: cx, y: cy }; why = 'Gift'; }
      if (!goal) { const c = v.pickups.filter(p => p.kind === 'cube').sort((a, c2) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, c2.x, c2.y))[0]; if (c && dist(me.x, me.y, c.x, c.y) < 600) { goal = c; why = 'Würfel'; } }
      if (!goal && (!tg || td > range * 1.4)) { let bx = null, bd = 1e9; for (let i = 0; i < v.map.length; i++) if (v.map[i] === 4) { const x = (i % v.MW) * T + T / 2, y = Math.floor(i / v.MW) * T + T / 2, d = dist(me.x, me.y, x, y); if (d < bd) { bd = d; bx = { x, y, box: true }; } }
        if (bx && Math.abs(bx.x - cx) < s - 40 && Math.abs(bx.y - cy) < s - 40) { goal = bx; why = 'Kiste'; } }
      if (!goal) { goal = { x: cx - T / 2, y: cy + T / 2 }; why = 'Mitte'; }   // genau in der Mitte stehen Kisten
    }
    if (!goal && v.mode === 'gems') { const gm = v.pickups.filter(p => p.kind === 'gem').sort((a, c) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, c.x, c.y))[0];
      if (me.gems >= 6 && me.spawn) { goal = me.spawn; why = 'Steine sichern'; } else if (gm) { goal = gm; why = 'Edelstein'; } else { goal = { x: cx, y: cy }; why = 'Mine'; } }
    if (!goal && v.hold) { const h = v.hold, z = h.next && h.left < 2.5 ? { x: h.nx, y: h.ny } : { x: h.x, y: h.y }, s = v.time * .8 + me.id; goal = { x: z.x + Math.cos(s) * 50, y: z.y + Math.sin(s) * 50 }; why = dist(me.x, me.y, h.x, h.y) < h.r ? 'Zone halten' : 'zur Zone'; }
    if (!goal && v.mode === 'ball') { const B = v.ball, gy = me.team === 0 ? T * .4 : v.MH * T - T * .4;
      if (iCarry) { goal = { x: cx, y: gy }; why = 'aufs Tor'; } else if (carrier == null || v.units.find(u => u.id === carrier && u.team !== me.team)) { goal = { x: B.x, y: B.y }; why = 'Ball'; }
      else { goal = { x: cx, y: (B.y + gy) / 2 }; why = 'mitlaufen'; } }
    // Bosskampf: Warnflächen verlassen (mit menschlicher Reaktionszeit), besiegte Mitspieler retten
    let ax = 0, ay = 0;
    if (v.boss && v.boss.u.alive) { const B = v.boss, u = B.u, C = A.BOSS, push = (x, y, r) => { const dx = me.x - x, dy = me.y - y, d = Math.hypot(dx, dy) || 1; if (d < r) { ax += dx / d; ay += dy / d; } };
      if (B.st === 'stomp' && B.t > .3) push(u.x, u.y, C.stomp.r + 45);
      if (B.st === 'charge' && B.t > .3 || B.st === 'dash') { const c = Math.cos(B.ang), s = Math.sin(B.ang), x = me.x - u.x, y = me.y - u.y, la = -x * s + y * c; if (x * c + y * s > -40 && Math.abs(la) < C.charge.w / 2 + 40) { const q = la < 0 ? -1 : 1; ax += -s * q * 2; ay += c * q * 2; } }
      for (const l of v.lobs) if (l.team !== me.team && l.k * l.dur > .3) push(l.x1, l.y1, l.rad + 35);
      const down = v.units.filter(d => d.team === me.team && !d.alive).sort((p, q) => dist(me.x, me.y, p.x, p.y) - dist(me.x, me.y, q.x, q.y))[0];
      if (down && !goal && me.hp > me.maxHp * .3) { goal = { x: down.x, y: down.y }; why = 'retten'; } }
    // Besonderheiten der Welten: aus den roten Kreisen von Feuerregen und brennenden Fässern herauslaufen (nach kurzer Reaktionszeit)
    else if (v.sp && !me.air) { const push = (x, y, r) => { const dx = me.x - x, dy = me.y - y, d = Math.hypot(dx, dy) || 1; if (d < r) { ax += dx / d; ay += dy / d; } };
      for (const l of v.lobs) if (l.kind === 'ember' && l.k * l.dur > .3) push(l.x1, l.y1, l.rad + 28);
      if (v.kegs instanceof Map) for (const [i, f] of v.kegs) if (f.team !== me.team && f.t - v.time < A.SPX.keg.fuse - .2) push(i % v.MW * T + T / 2, Math.floor(i / v.MW) * T + T / 2, A.SPX.keg.r + 28); }
    if (!goal) { goal = tg ? tg : { x: cx, y: cy }; why = tg ? 'Gegner' : 'Mitte'; }
    // Laufrichtung über das Wegfeld (wie man um Wände herumläuft)
    let mx = goal.x - me.x, my = goal.y - me.y;
    if (v.flow) { const gx = Math.floor(goal.x / T), gy = Math.floor(goal.y / T), d = v.flow(gx, gy), ix = Math.floor(me.x / T), iy = Math.floor(me.y / T), cur = d[iy * v.MW + ix];
      if (cur > 1) { let bx = null, bd = cur; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = ix + dx, ny = iy + dy; if (nx < 0 || ny < 0 || nx >= v.MW || ny >= v.MH) continue;
          if (dx && dy && (d[iy * v.MW + nx] < 0 || d[ny * v.MW + ix] < 0)) continue; const dd = d[ny * v.MW + nx]; if (dd >= 0 && dd < bd) { bd = dd; bx = [nx, ny]; } }
        if (bx) { mx = bx[0] * T + T / 2 - me.x; my = bx[1] * T + T / 2 - me.y; } } }
    let fight = false;
    if (tg && !iCarry && why !== 'Heilpilz' && why !== 'Gift' && why !== 'retten') { // Kampf: Abstand halten und seitlich ausweichen
      const want = range * (b.want || .6), dx = tg.x - me.x, dy = tg.y - me.y, d = Math.max(1, Math.hypot(dx, dy) - ((tg.r || 20) - 20)), side = Math.sin(v.time * 1.3) > 0 ? 1 : -1;
      if (d < range * 1.15) { fight = true; const f = d > want * 1.1 ? 1 : d < want * .7 ? -1 : 0; mx = dx / d * f - dy / d * side * .8; my = dy / d * f + dx / d * side * .8; } }
    if (dist(me.x, me.y, goal.x, goal.y) < (goal.box ? range * .5 : 30) && !fight && (!goal.box || lob || (v.losBox || v.los).call(v, me.x, me.y, goal.x, goal.y))) { mx = 0; my = 0; }
    if (ax || ay) { mx = ax; my = ay; why = 'ausweichen'; fight = false; }
    const l = Math.hypot(mx, my) || 1; o.mv = [+(mx / l).toFixed(2), +(my / l).toFixed(2)]; if (!mx && !my) o.mv = [0, 0];
    o.why = fight ? 'Kampf' : why;
    // Zielen und schießen
    let aimAt = null, fire = false, sup = false;
    if (iCarry) { const gy = me.team === 0 ? T * .4 : v.MH * T - T * .4; aimAt = { x: cx, y: gy }; fire = dist(me.x, me.y, cx, gy) < 460; }
    else if (tg && !(goal.box && !fight)) { const d = td, tt = lob ? .55 + d / 1400 : d / (b.bulletSpeed || 1000); aimAt = { x: tg.x + (tg.vx || 0) * tt * .8, y: tg.y + (tg.vy || 0) * tt * .8 };
      const clear = lob || v.los(me.x, me.y, tg.x, tg.y); fire = d < range * .95 && clear && me.ammo >= 1;
      const sr = A.AIM[me.type] && A.AIM[me.type].s ? (A.AIM[me.type].s.r || range) : range; sup = me.sup >= 1 && d < Math.max(160, sr * .9) && (clear || lob);
      const kg = v.sp && v.sp.k === 'keg' && v.kegShot && me.ammo >= 1 && v.kegShot(me, tg, range * .95); if (kg) { aimAt = kg; fire = true; } }   // Gegner neben einem Fass: aufs Fass schießen
    else if (goal.box) { aimAt = goal; fire = dist(me.x, me.y, goal.x, goal.y) < range * .9 && me.ammo >= 1 && (lob || (v.losBox || v.los).call(v, me.x, me.y, goal.x, goal.y)); }
    if (aimAt) { const s = scr(aimAt.x, aimAt.y); o.aim = [Math.round(Math.max(2, Math.min(iw - 2, s.sx))), Math.round(Math.max(2, Math.min(ih - 2, s.sy)))]; }
    // Trick: so, wie ihn ein Mensch nach ein paar Runden einsetzt
    const K = A.TRICKS && A.TRICKS[me.type], hp = me.hp / me.maxHp;
    if (K && !((me.trT || 0) > v.time) && !me.air && !me.dash && !me.stun) o.doTrick = !!{ hein: td < 160, buddel: td < range * 1.2 || iCarry, kiwi: td < 215 || hp < .4, buh: hp < .4 && td < 420, kasimir: hp < .75 || td < range, plopp: td < 185, funke: me.ammo < .7 && td < range * 1.2, nova: !iCarry && td < 230, brocken: td < 150, junkie: iCarry || hp < .45 || (td > range && td < range * 1.8), flora: hp < .65, volt: hp < .5 && td < 500, gummi: td < range,
      glut: td < 240, mira: !iCarry && td < 210, frost: hp < .42 && td < 500, wirbel: td > 100 && td < 245, rex: hp < .65, schatten: td < 200, bumm: td < 360, bollwerk: td > range && td < range * 2.4, stachel: td < 190 }[me.type];
    o.fire = fire; o.doSup = sup; { const p = scr(me.x, me.y); o.ps = [Math.round(p.sx), Math.round(p.sy)]; } if (aimAt) { o.aimW = [aimAt.x - me.x, aimAt.y - me.y]; } o.close = tg ? td < range * .45 : false; o.tg = tg ? { id: tg.id, d: Math.round(td), type: tg.type } : null;
    return o;
  };
};
