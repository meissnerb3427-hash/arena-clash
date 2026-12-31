// Freunde (friends.js) ohne Browser: die Liste, wer bei wem abnimmt, Einladungen, Leitungen und Aussetzer, Umzug mit Freunden und der QR-Code. PeerJS ist nachgestellt.
// Aufruf: node tests/freunde.cjs
const path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..');
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress']) require(path.join(R, f + '.js'));
let fail = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m + (c || x === undefined ? '' : ' → ' + JSON.stringify(x))); if (!c) fail++; };

/* ---------- PeerJS nachgestellt: wer angemeldet ist, Anrufe und Leitungen ---------- */
const reg = new Map(), post = [], rufe = []; let tot = false;   // post: alles, was über Leitungen ging · rufe: wer wen angerufen hat · tot: Der Vermittler ist nicht zu erreichen
class Quelle { constructor() { this.f = {}; } on(e, f) { (this.f[e] = this.f[e] || []).push(f); } emit(e, ...a) { for (const f of (this.f[e] || []).slice()) f(...a); } }
class Leitung extends Quelle {
  constructor(von, an) { super(); this.von = von; this.peer = an; this.open = false; }
  send(m) { if (!this.open) throw Error('noch zu'); const t = JSON.stringify(m); post.push({ src: this.von, dst: this.peer, m, len: t.length }); setTimeout(() => { if (this.g.open) this.g.emit('data', JSON.parse(t)); }, 1); }
  close() { if (this.zu) return; this.zu = true; const war = this.open; this.open = false; if (war) { this.emit('close'); setTimeout(() => this.g.close(), 1); } }
}
globalThis.Peer = class extends Quelle {
  constructor(id, o) { super(); this.id = id; this.o = o; this.l = []; this.disconnected = this.destroyed = this.open = false; this.an(); }
  an() { setTimeout(() => {
    if (this.disconnected) return; if (tot) { this.emit('error', { type: 'network', message: 'Lost connection to server.' }); return this.disconnect(); }
    const o = reg.get(this.id); if (o && o !== this) { if (o.o.token !== this.o.token) { this.emit('error', { type: 'unavailable-id', message: `ID "${this.id}" is taken` }); return this.destroy(); } o.disconnect(); }
    reg.set(this.id, this); this.open = true; this.emit('open', this.id); }, 1); }
  connect(an) {
    if (this.disconnected) return; const a = new Leitung(this.id, an); this.l.push(a); rufe.push([this.id.slice(14), an.slice(14)]);
    setTimeout(() => { const p = reg.get(an); if (!p) { this.emit('error', { type: 'peer-unavailable', message: 'Could not connect to peer ' + an }); return; }
      const b = new Leitung(an, this.id); a.g = b; b.g = a; p.l.push(b); p.emit('connection', b); setTimeout(() => { if (a.zu || b.zu) return; a.open = b.open = true; a.emit('open'); b.emit('open'); }, 1); }, 2); return a;
  }
  disconnect() { if (this.disconnected) return; this.disconnected = true; this.open = false; if (reg.get(this.id) === this) reg.delete(this.id); this.emit('disconnected', this.id); }
  reconnect() { if (!this.disconnected || this.destroyed) throw Error('geht nicht'); this.disconnected = false; this.an(); }
  destroy() { if (this.destroyed) return; this.disconnect(); this.destroyed = true; for (const l of this.l) l.close(); this.emit('close'); }
};
globalThis.RTCPeerConnection = class {}; require(path.join(R, 'friends.js')); const gap = AC.FRIENDS.gap; AC.FRIENDS.gap = .001; const kurz = ms => new Promise(r => setTimeout(r, ms)), w = async ms => { await kurz(ms); for (let i = 0; i < 12; i++) await kurz(1); };   // nach der Zeit noch zwölf Schritte: Stockt der Rechner, sind Frage und Antwort (je ein kurzer Zeitgeber) sonst noch unterwegs
const mk = (n, b) => {
  const P = { name: n, sel: b, fr: [], fx: [] }, o = { P, log: [], st: { s: 'm' }, t: 0 }; AC.friendId(P);
  o.F = new AC.Friends({ P: () => P, me: () => o.st, ring: (f, a) => { o.log.push('Ruf ' + f.n + ' ' + a.c + ' ' + a.m + ' ' + a.z); return o.st.s === 'g' ? 'g' : 'y'; }, back: (f, k) => o.log.push('Antwort ' + (f.n || '?') + ' ' + k), news: f => { if (f) o.log.push('da ' + f.n); } });
  o.F.now = () => o.t; o.id = P.fid; return o;   // eigene Uhr: So lassen sich Minuten in Millisekunden prüfen
};

(async () => {
  console.log('--- Die Liste');
  const ids = new Set(Array.from({ length: 2000 }, () => { const P = {}; return AC.friendId(P); })); ok(ids.size === 2000 && [...ids].every(AC.isFriendId), 'Kennungen: 14 Zeichen, nie doppelt, ohne leicht verwechselbare Zeichen');
  const A = mk('Anna', 'funke'), B = mk('Ben', 'rex'), C = mk('Cem', 'nova'), t0 = 1.8e12;
  ok(AC.meet(A.P, { id: B.id, n: 'Ben<b>', b: 'rex', s: 1 }, t0) === 'neu' && JSON.stringify(A.P.fr) === JSON.stringify([{ id: B.id, n: 'Benb', b: 'rex', s: 1, t: 3e7, r: 0, w: 0 }]), 'Neuer Freund, der Name kommt sauber an', A.P.fr);
  ok(AC.meet(A.P, { id: B.id, n: 'Benb', b: 'rex', s: 1 }, t0 + 6e4) === '' && AC.meet(A.P, { id: B.id, n: 'Ben', b: 'volt', s: 99 }, t0 + 12e4) === 'alt' && A.P.fr[0].n === 'Ben' && A.P.fr[0].b === 'volt' && A.P.fr[0].s === 0 && A.P.fr.length === 1, 'Wiedersehen frischt Name und Figur auf, ohne doppelten Eintrag');
  ok(AC.meet(A.P, { id: A.id, n: 'ich' }) === '' && AC.meet(A.P, { id: 'x' }) === '' && AC.meet(A.P, null) === '' && AC.meet(A.P, { id: undefined, n: 'Alte Fassung' }) === '', 'Man selbst, Unsinn und ältere Fassungen ohne Kennung landen nicht darin');
  AC.together(A.P, [{ id: B.id, win: true }, { id: C.id, win: true }]); AC.together(A.P, [{ id: B.id, win: false }]); ok(A.P.fr[0].r === 2 && A.P.fr[0].w === 1, 'Zwei Runden zusammen, eine gewonnen');
  AC.unfriend(A.P, B.id); ok(!A.P.fr.length && AC.meet(A.P, { id: B.id, n: 'Ben', b: 'rex' }) === '' && !A.P.fr.length, 'Wer entfernt wurde, kommt nicht von selbst zurück'); AC.refriend(A.P, B.id); ok(AC.meet(A.P, { id: B.id, n: 'Ben', b: 'rex', s: 1 }) === 'neu', 'Mit Absicht schon');
  const viele = { fid: A.id, fr: [] }; for (let i = 0; i < 60; i++) { const P = {}; AC.meet(viele, { id: AC.friendId(P), n: 'N' + i, b: 'rex' }, t0 + i * 6e4); } ok(viele.fr.length === AC.FRIENDS.max && viele.fr[0].n === 'N59' && !viele.fr.some(f => f.n === 'N5'), 'Höchstens ' + AC.FRIENDS.max + ' Freunde, die ältesten fallen heraus');
  ok(JSON.stringify(AC.cleanFriends([null, 7, { id: 'zu kurz' }, { id: B.id, n: '', b: 'gibtsnicht', s: 'x', t: -5, r: 1e99, w: NaN }, { id: B.id, n: 'doppelt' }, { id: A.id }], A.id)) === JSON.stringify([{ id: B.id, n: 'Spieler', b: 'funke', s: 0, t: 0, r: 1e9, w: 0 }]), 'Kaputte Einträge aus dem Speicher werden repariert oder fallen weg');
  // Umzug auf ein anderes Gerät
  const f = (id, n, t, r, w) => ({ id, n, b: 'rex', s: 0, t, r, w }), X = { fid: A.id, fr: [f(B.id, 'Ben', 10, 5, 2), f(C.id, 'Cem', 9, 1, 1)], fx: [] }, Y = { fid: 'ABCDEFGHJKLMNP', fr: [f(B.id, 'Benno', 20, 3, 3)], fx: [C.id] };
  let m = AC.mergeFriends(X, Y, false); ok(m.fid === A.id && m.fr.length === 1 && m.fr[0].n === 'Benno' && m.fr[0].r === 8 && m.fr[0].w === 5 && m.fx.join() === C.id, 'Umzug: Listen zusammengelegt, Runden zusammengezählt, Entfernte bleiben entfernt', m); m = AC.mergeFriends(X, { ...Y, fx: [] }, true); ok(m.fr.length === 2 && m.fr[0].r === 5 && m.fr[0].w === 3, 'Derselbe Spielstand noch einmal: nichts doppelt gezählt', m);

  console.log('--- Wer ist da?');
  const n = (a, b) => rufe.filter(r => r[0] === a.id && (!b || r[1] === b.id)).length, lt = (o, id) => o.F.wire ? o.F.wire.lines.filter(l => l.open && (!id || l.id === id)).length : 0, kennt = (x, ...l) => l.forEach(y => AC.meet(x.P, { id: y.id, n: y.P.name, b: y.P.sel }));
  A.P.fr = []; A.P.fx = []; kennt(A, B); kennt(B, A); kennt(C, A);   // Cem kennt Anna, sie ihn nicht
  A.F.run(true, 'ta'); await w(20); ok(A.F.on && !A.F.count && n(A) === 1, 'Anna ist allein: ein Anruf bei Ben, niemand nimmt ab'); B.F.run(true, 'tb'); await w(20);
  ok(A.F.state(B.id) && B.F.state(A.id) && A.F.count === 1 && n(A) === 1 && n(B) === 1, 'Ben kommt dazu und meldet sich: Beide sehen sich, ohne dass Anna noch einmal anruft'); ok(A.log.join() === 'da Ben' && B.log.join() === 'da Anna', 'Beide erfahren es genau einmal', [A.log, B.log]);
  C.F.run(true, 'tc'); await w(20); ok(!C.F.state(A.id) && !A.F.state(C.id) && !lt(C) && lt(A) === 1, 'Cem steht nicht in Annas Liste: Sie nimmt nicht ab, eine Leitung kommt nie zustande');
  const N = mk('Neu', 'rex'); N.F.run(true, 'tn'); ok(!N.F.wire, 'Wer noch keine Freunde hat, meldet sich nirgends an');
  A.st = { s: 'r', c: 'ABCDE', m: 'gems', z: 2, h: false }; A.F.tick(false); await w(5); ok(B.F.state(A.id).s === 'r' && !B.F.state(A.id).c, 'Anna geht als Gast in einen Raum: Ben sieht es gleich, aber nicht den Code'); A.st = { ...A.st, h: true }; A.F.tick(false); await w(5); const s = B.F.state(A.id); ok(s.c === 'ABCDE' && s.m === 'gems' && s.z === 2, 'Als Gastgeberin schon: Ben kann gleich beitreten', s);
  ok(!post.some(p => JSON.stringify(p).match(/Anna|Ben|Cem/)), 'In keiner Nachricht steht ein Name'); ok(Math.max(...post.map(p => p.len)) < 80, 'Jede Nachricht ist winzig');
  const n0 = post.length, r0 = rufe.length; A.F.ask(true); A.F.ask(); A.F.ask(); ok(post.length === n0 + 1, 'Zu schnell gefragt: Es geht nur eine Frage hinaus'); for (let i = 0; i < 100; i++) { A.t++; A.F.tick(false); } const n1 = post.filter((p, i) => i > n0 && p.src.endsWith(A.id) && p.m.k === 'q').length; ok(n1 === 2 && rufe.length === r0, '100 Sekunden im Menü: nur zwei Fragen über die Leitung, kein neuer Anruf', [n1, rufe.length - r0]); await w(10);

  console.log('--- Einladen');
  A.st = { ...A.st, h: false }; B.log.length = A.log.length = 0; ok(A.F.invite(B.id) && !A.F.invite(B.id), 'Einladen, aber nicht zweimal in derselben Sekunde'); await w(10); ok(B.log.join() === 'Ruf Anna ABCDE gems 2' && A.log.join() === 'Antwort Ben y', 'Ben sieht Raum, Modus und Spieler, Anna bekommt die Bestätigung', [A.log, B.log]);
  B.F.say(A.id, 'n'); await w(10); ok(A.log.pop() === 'Antwort Ben n', 'Ben lehnt ab, Anna erfährt es'); B.st = { s: 'g' }; A.t += 10; B.t += 10; A.F.invite(B.id); await w(10); ok(A.log.pop() === 'Antwort Ben g', 'Ben spielt gerade: Das steht in der Antwort');
  A.st = { s: 'm' }; A.t += 10; ok(!A.F.invite(B.id), 'Ohne Raum gibt es nichts einzuladen'); A.st = { s: 'r', c: 'ABCDE', m: 'gems', z: 2, h: true }; B.log.length = 0; C.st = { ...A.st, c: 'CCCCC' }; kennt(C, B); C.F.run(true, 'tc'); C.F.invite(B.id); await w(20); ok(!B.log.length && !B.F.state(C.id), 'Fremde können niemanden einladen', B.log);
  B.st = null; B.F.bye(); await w(5); ok(!A.F.state(B.id), 'Ben legt das Handy weg: gleich nicht mehr da'); A.F.ask(true); await w(10); ok(!A.F.state(B.id), 'Er antwortet auch auf Fragen nicht'); A.t += 10; B.t += 10; A.F.invite(B.id); await w(10); ok(!B.log.length, 'und bekommt keine Einladung im Dunkeln'); for (let i = 0; i < 8; i++) { A.t++; A.F.tick(false); } ok(A.log.pop() === 'Antwort Ben x', 'Anna erfährt nach ein paar Sekunden: nicht erreichbar'); B.st = { s: 'm' }; B.F.wire.wake(5000); B.F.ask(true); await w(10); ok(A.F.state(B.id) && lt(A) === 1, 'Ben hat es wieder in der Hand: sofort da, über dieselbe Leitung');
  A.log.length = 0; B.F.run(false); await w(10); ok(!A.F.state(B.id), 'Ben schaltet die Anzeige aus: gleich nicht mehr da'); A.t += 60; A.F.invite(B.id); await w(20); ok(A.log.pop() === 'Antwort Ben x', 'Eine Einladung klingelt ins Leere: „nicht erreichbar“', A.log); B.F.run(true, 'tb'); await w(20); ok(A.F.state(B.id) && A.log.pop() === 'da Ben', 'Wieder an: wieder da');

  console.log('--- Leitungen');
  // Aus der Liste genommen
  const id = B.id; kennt(A, C); AC.unfriend(A.P, id); A.F.run(true, 'ta'); await w(10); ok(!B.F.state(A.id) && !lt(A, id), 'Anna nimmt Ben aus der Liste: Sie legt auf, für ihn ist sie weg'); B.t += 700; const b0 = n(B, A); B.F.ask(true); await w(20); ok(n(B, A) === b0 + 1 && !B.F.state(A.id) && !lt(A, id), 'Ruft er an, nimmt sie nicht ab'); AC.refriend(A.P, id); kennt(A, B); A.F.run(true, 'ta'); A.F.ask(true); await w(20); ok(B.F.state(A.id) && A.F.state(id), 'Zurück in der Liste: sofort wieder verbunden'); ok(B.F.wire.lines.some(l => l.id === A.id && !l.open), '(Bens alter Anruf klingelt noch)'); A.F.run(false); await w(10); ok(!B.F.state(A.id), 'Anna schaltet aus: Sie ist sofort weg, auch wenn noch ein alter Anruf klingelt'); A.F.run(true, 'ta'); await w(20); ok(B.F.state(A.id), 'Und wieder an');
  // Genau gleichzeitig
  const D = mk('Dora', 'volt'), E = mk('Emil', 'glut'); kennt(D, E); kennt(E, D); D.F.run(true, 'td'); E.F.run(true, 'te'); await w(30); ok(D.F.state(E.id) && E.F.state(D.id) && D.log.join() === 'da Emil' && E.log.join() === 'da Dora', 'Zwei kommen im selben Augenblick: Sie sehen sich, und es steht nur einmal da', [D.log, E.log]);
  D.st = { s: 'r', c: 'DDDDD', m: 'ball', z: 1, h: true }; E.log.length = 0; D.F.invite(E.id); await w(10); ok(E.log.join() === 'Ruf Dora DDDDD ball 1', 'Auch mit zwei Leitungen klingelt eine Einladung nur einmal', E.log);
  for (let i = 0; i < 6; i++) { E.F.run(false); await w(5); E.F.run(true, 'te'); await w(15); } ok(D.F.wire.lines.length <= 3 && D.F.state(E.id), 'Geht und kommt einer sechsmal, bleiben keine alten Leitungen liegen', D.F.wire.lines.length);
  // Der Vermittler ist weg: Was steht, bleibt stehen
  tot = true; for (const p of [...reg.values()]) p.disconnect(); await w(10); ok(D.F.on && D.F.state(E.id) && !D.F.wire.on, 'Vermittler weg: Freunde bleiben zu sehen, denn die Leitung geht direkt'); D.t += 10; E.t += 10; E.log.length = 0; D.F.invite(E.id); await w(10); ok(E.log.length === 1, 'und einladen geht weiter'); E.F.run(false); await w(10); ok(!D.F.on && !D.F.count, 'Geht dann auch noch der Freund, ist wirklich niemand mehr zu fragen'); D.t += 10; ok(!D.F.invite(E.id), 'Einladen geht dann nicht');
  tot = false; D.F.wire.wake(0); await w(15); ok(D.F.on, 'Vermittler wieder da, Handy in der Hand: sofort neu angemeldet'); E.F.run(true, 'te'); await w(20); ok(D.F.state(E.id), 'und Emil ist zu sehen'); D.F.wire.wake(60000); ok(!lt(D), 'Nach langem Schlaf gilt keine alte Leitung mehr'); await w(30); ok(D.F.state(E.id) && E.F.state(D.id), 'Kurz danach ist alles neu verbunden');
  // Dasselbe Spiel in zwei Tabs
  const D2 = { ...D, log: [] }; D2.F = new AC.Friends({ ...D.F.o, news: () => 0 }); D2.F.now = () => D.t; D2.F.run(true, 'anderer Tab'); await w(20); ok(!D2.F.on && D.F.on && D.F.state(E.id), 'Zweiter Tab mit demselben Spielstand: Der erste behält seine Anmeldung'); D2.F.run(false);
  // Umzug: andere Kennung
  const alt = D.P.fid; D.P.fid = AC.friendId({}); D.F.run(true, 'td'); await w(20); ok(!reg.has('arenaclash2-f-' + alt) && reg.has('arenaclash2-f-' + D.P.fid), 'Anderer Spielstand geladen: Die alte Kennung wird abgemeldet, die neue gilt'); D.F.run(false); E.F.run(false);
  // Volle Liste
  const V = mk('Viele', 'rex'); for (let i = 0; i < 40; i++) AC.meet(V.P, { id: AC.friendId({}), n: 'N' + i, b: 'rex' }, 1.8e12 + i * 6e4); const v0 = rufe.length; let hoch = 0; AC.FRIENDS.gap = gap; V.F.run(true, 'tv'); const uhr = setInterval(() => { hoch = Math.max(hoch, V.F.wire.lines.filter(l => !l.open).length); }, 1); await w(400); const mitte = rufe.length - v0; clearInterval(uhr); ok(mitte >= 3 && mitte <= 5 && hoch <= 5, '40 Freunde: immer schön einer nach dem anderen', [mitte, hoch]); V.F.run(false); AC.FRIENDS.gap = .001;
  const G = mk('Gerade', 'rex'); kennt(G, A); G.st = { s: 'g' }; const g0 = rufe.length; G.F.run(true, 'tg'); G.t += 100; G.F.tick(false); await w(10); ok(rufe.length === g0, 'Mitten in einer Runde ruft das Spiel niemanden an'); G.st = { s: 'm' }; G.t += 100; G.F.tick(false); await w(10); ok(rufe.length === g0 + 1, 'danach schon'); G.t += 100; G.F.tick(false); G.t += 100; G.F.tick(false); await w(10); ok(rufe.length === g0 + 1, 'Wer nicht abnimmt, wird nicht ständig angerufen'); G.t += 600; G.F.tick(false); await w(10); ok(rufe.length === g0 + 2, 'Erst nach zehn Minuten noch einmal'); G.F.run(false);
  // Unsinn aus dem Netz
  for (const o of [A, B, C]) o.F.wire.wake(0); await w(15);   // nach dem Ausfall eben wieder anmelden
  const roh = x => A.F.wire.line(B.id).c.emit('data', x); A.log.length = 0; let krach = ''; try { for (const x of [null, 7, 'q', [], {}, { k: 5 }, { k: 'qa' }, { k: '' }, { k: 'i', c: '<b>', m: 'x', z: 'viele' }, { k: 'i', c: 'ABCDEF' }, { k: 'q', s: { a: 1 }, c: 7, m: null, z: -3 }, { k: 'a', s: 'quatsch', c: 'ABCDE', m: 'gibtsnicht', z: 1e9 }]) roh(x); for (const p of ['', 'fremd', 'arenaclash2-f-', 'arenaclash2-f-<b>', 'arenaclash2-ABCDE']) { const c = new Leitung('x', p); reg.get('arenaclash2-f-' + A.id).emit('connection', c); if (!c.zu) krach = 'nimmt ab: ' + p; } } catch (e) { krach = e.message; } const st = A.F.state(B.id); ok(!krach && !A.log.length && st.s === 'm' && st.m === 'showdown' && st.z === 6, 'Unsinnige Nachrichten und Anrufer richten nichts an', [krach, A.log, st]);
  A.F.run(false); B.F.run(false); C.F.run(false); await w(20); ok(reg.size === 0, 'Am Ende ist niemand mehr angemeldet');

  console.log('--- QR-Code');
  /* Diese Codes hat ein fremdes Leseprogramm (jsQR) gelesen und genau den Text herausbekommen. Hier steht ihre Prüfsumme, damit es niemand unbemerkt kaputt macht */
  const sum = t => { const q = AC.qr(t); return q ? q.length + ':' + crypto.createHash('sha256').update(q.map(r => r.join('')).join('\n')).digest('hex').slice(0, 16) : null; }, U = 'https://meissnerb3427-hash.github.io/arena-clash/?raum=';
  const GELESEN = { [U + 'ABCDE']: '33:f18d8d7ba4eb0efd', [U + 'ZZ9K7']: '33:ae8674dbacc0d971', [U + 'QWERT']: '33:f30e9572ca77bb3c', 'Hallo': '25:3b7f2d25184f3ed1', 'http://localhost:8080/index.html?raum=ABCDE&local=1': '33:6b504a3ea9e9db7e', ['x'.repeat(106)]: '41:536f804ac066bd50' };
  ok(Object.entries(GELESEN).every(([t, h]) => sum(t) === h), 'Die Codes sind genau so, wie sie ein fremdes Programm gelesen hat', Object.keys(GELESEN).map(t => [t, sum(t)]));
  const q = AC.qr(U + 'ABCDE'); ok(q && q.length === 33 && q.every(r => r.length === 33 && r.every(v => v === 0 || v === 1)), 'Einladungslink: 33 × 33 Felder', q && q.length); ok(AC.qr('x'.repeat(106)) && AC.qr('x'.repeat(107)) === null, 'Zu lange Texte: kein Code statt einem falschen');
  console.log(fail ? fail + ' FEHLER' : 'Freunde (Logik) ok'); process.exit(fail ? 1 : 0);
})();
