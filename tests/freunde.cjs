// Freunde (friends.js) ohne Browser: die Liste, wer wem antwortet, Einladungen, Umzug mit Freunden und der QR-Code. Der Vermittler ist nachgestellt.
// Aufruf: node tests/freunde.cjs
const path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..');
globalThis.window = globalThis; for (const f of ['data', 'rewards', 'progress']) require(path.join(R, f + '.js'));
let fail = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m + (c || x === undefined ? '' : ' → ' + JSON.stringify(x))); if (!c) fail++; };

/* ---------- Der nachgestellte Vermittler: reicht Nachrichten weiter und kennt nur, wer gerade angemeldet ist ---------- */
const peers = new Map(), post = []; let tot = false;
class WS {
  constructor(u) {
    const q = new URL(u).searchParams; this.id = q.get('id'); this.tok = q.get('token'); this.readyState = 0;
    setTimeout(() => { if (tot) return this.close(); const o = peers.get(this.id); if (o && o.tok !== this.tok) { this.onmessage({ data: '{"type":"ID-TAKEN"}' }); return this.close(); } this.readyState = 1; peers.set(this.id, this); if (this.onopen) this.onopen(); if (!o) this.onmessage({ data: '{"type":"OPEN"}' }); }, 1);
  }
  send(d) { const m = JSON.parse(d); if (m.type === 'HEARTBEAT') return; post.push({ ...m, src: this.id, len: d.length }); const to = peers.get(m.dst); setTimeout(() => { if (to) to.onmessage({ data: JSON.stringify({ ...m, src: this.id }) }); else if (this.onmessage) this.onmessage({ data: JSON.stringify({ type: 'EXPIRE', src: m.dst, dst: this.id }) }); }, 1); }
  close() { if (this.readyState === 3) return; this.readyState = 3; if (peers.get(this.id) === this) peers.delete(this.id); setTimeout(() => this.onclose && this.onclose(), 1); }
}
globalThis.WebSocket = WS; require(path.join(R, 'friends.js')); const w = ms => new Promise(r => setTimeout(r, ms));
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
  A.P.fr = []; A.P.fx = []; AC.meet(A.P, { id: B.id, n: 'Ben', b: 'rex' }); AC.meet(B.P, { id: A.id, n: 'Anna', b: 'funke' }); AC.meet(C.P, { id: A.id, n: 'Anna', b: 'funke' });   // Cem kennt Anna, sie ihn nicht
  A.F.run(true, 'ta'); B.F.run(true, 'tb'); await w(15); C.F.run(true, 'tc'); await w(15);
  ok(A.F.on && A.F.state(B.id) && B.F.state(A.id) && A.F.count === 1, 'Anna und Ben sehen sich'); ok(!C.F.state(A.id) && !A.F.state(C.id), 'Cem steht nicht in Annas Liste: Er bekommt keine Antwort'); ok(B.log.includes('da Anna'), 'Ben erfährt, dass Anna gekommen ist', B.log);
  const N = mk('Neu', 'rex'); N.F.run(true, 'tn'); ok(!N.F.wire, 'Wer noch keine Freunde hat, meldet sich nirgends an');
  A.st = { s: 'r', c: 'ABCDE', m: 'gems', z: 2, h: false }; A.t += 60; A.F.ask(); await w(10); ok(B.F.state(A.id).s === 'r' && !B.F.state(A.id).c, 'Anna ist Gast in einem Raum: Den Code verrät sie nicht'); A.st.h = true; A.F.ask(true); await w(10); const s = B.F.state(A.id); ok(s.c === 'ABCDE' && s.m === 'gems' && s.z === 2, 'Als Gastgeberin schon: Ben kann gleich beitreten', s);
  ok(!post.some(p => JSON.stringify(p).match(/Anna|Ben|Cem/)), 'In keiner Nachricht steht ein Name'); ok(Math.max(...post.map(p => p.len)) < 200, 'Jede Nachricht ist winzig');
  const n0 = post.length; A.F.ask(); A.F.ask(); ok(post.length === n0, 'Zu schnell gefragt: Es geht nichts hinaus'); for (let i = 0; i < 100; i++) { A.t++; A.F.tick(false); } const n1 = post.filter((p, i) => i >= n0 && p.src.endsWith(A.id) && p.payload.k === 'q').length; ok(n1 === 2, '100 Sekunden im Menü: nur zwei Fragen an jeden Freund', n1); await w(10);

  console.log('--- Einladen');
  A.st.h = false; B.log.length = A.log.length = 0; ok(A.F.invite(B.id) && !A.F.invite(B.id), 'Einladen, aber nicht zweimal in derselben Sekunde'); await w(10); ok(B.log.join() === 'Ruf Anna ABCDE gems 2' && A.log.join() === 'Antwort Ben y', 'Ben sieht Raum, Modus und Spieler, Anna bekommt die Bestätigung', [A.log, B.log]);
  B.F.say(A.id, 'n'); await w(10); ok(A.log.pop() === 'Antwort Ben n', 'Ben lehnt ab, Anna erfährt es'); B.st = { s: 'g' }; A.t += 10; B.t += 10; A.F.invite(B.id); await w(10); ok(A.log.pop() === 'Antwort Ben g', 'Ben spielt gerade: Das steht in der Antwort');
  A.st = { s: 'm' }; A.t += 10; ok(!A.F.invite(B.id), 'Ohne Raum gibt es nichts einzuladen'); A.st = { s: 'r', c: 'ABCDE', m: 'gems', z: 2, h: true }; B.log.length = 0; C.st = { ...A.st, c: 'CCCCC' }; AC.meet(C.P, { id: B.id, n: 'Ben', b: 'rex' }); C.F.invite(B.id); await w(10); ok(!B.log.length, 'Fremde können niemanden einladen', B.log);
  B.st = null; A.F.at.clear(); A.F.ask(true); await w(10); ok(!A.F.state(B.id), 'Ben hat das Spiel weggelegt: keine Antwort auf Fragen'); A.t += 10; B.t += 10; A.F.invite(B.id); await w(10); ok(!B.log.length, 'und keine Einladung im Dunkeln'); for (let i = 0; i < 8; i++) { A.t++; A.F.tick(false); } ok(A.log.pop() === 'Antwort Ben x', 'Anna erfährt nach ein paar Sekunden: nicht erreichbar'); B.st = { s: 'm' };
  B.F.run(false, 'tb'); await w(10); A.t += 10; A.F.invite(B.id); await w(10); ok(A.log.pop() === 'Antwort Ben x' && !A.F.state(B.id), 'Ben hat ausgeschaltet: gleich „nicht erreichbar“'); B.F.run(true, 'tb'); await w(15); ok(A.F.state(B.id) && A.log.pop() === 'da Ben', 'Wieder an: wieder da');
  // Unsinn aus dem Netz
  const roh = x => peers.get('arenaclash2-f-' + A.id).onmessage({ data: typeof x === 'string' ? x : JSON.stringify({ type: 'OFFER', src: 'arenaclash2-f-' + B.id, payload: { type: 'ac', ...x } }) }); A.log.length = 0; let krach = ''; try { for (const x of ['{', 'null', '[]', '{"type":"OFFER"}', { k: 5 }, { k: 'qa' }, { k: '' }, { k: 'i', c: '<b>', m: 'x', z: 'viele' }, { k: 'i', c: 'ABCDEF' }, { k: 'q', s: { a: 1 }, c: 7, m: null, z: -3 }, { k: 'a', s: 'quatsch', c: 'ABCDE', m: 'gibtsnicht', z: 1e9 }]) roh(x); } catch (e) { krach = e.message; } const st = A.F.state(B.id); ok(!krach && !A.log.length && st.s === 'm' && st.m === 'showdown' && st.z === 6, 'Unsinnige Nachrichten richten nichts an', [krach, A.log, st]);
  // Leitung weg
  tot = true; peers.get('arenaclash2-f-' + A.id).close(); await w(10); ok(!A.F.on && A.F.count === 0, 'Vermittler weg: Niemand gilt mehr als da'); tot = false; A.F.wire.wake(0); await w(15); ok(A.F.on, 'Handy wieder in der Hand: sofort neu angemeldet');
  A.F.run(false); B.F.run(false); C.F.run(false); await w(10); ok(peers.size === 0, 'Am Ende ist niemand mehr angemeldet');

  console.log('--- QR-Code');
  /* Diese Codes hat ein fremdes Leseprogramm (jsQR) gelesen und genau den Text herausbekommen. Hier steht ihre Prüfsumme, damit es niemand unbemerkt kaputt macht */
  const sum = t => { const q = AC.qr(t); return q ? q.length + ':' + crypto.createHash('sha256').update(q.map(r => r.join('')).join('\n')).digest('hex').slice(0, 16) : null; }, U = 'https://meissnerb3427-hash.github.io/arena-clash/?raum=';
  const GELESEN = { [U + 'ABCDE']: '33:f18d8d7ba4eb0efd', [U + 'ZZ9K7']: '33:ae8674dbacc0d971', [U + 'QWERT']: '33:f30e9572ca77bb3c', 'Hallo': '25:3b7f2d25184f3ed1', 'http://localhost:8080/index.html?raum=ABCDE&local=1': '33:6b504a3ea9e9db7e', ['x'.repeat(106)]: '41:536f804ac066bd50' };
  ok(Object.entries(GELESEN).every(([t, h]) => sum(t) === h), 'Die Codes sind genau so, wie sie ein fremdes Programm gelesen hat', Object.keys(GELESEN).map(t => [t, sum(t)]));
  const q = AC.qr(U + 'ABCDE'); ok(q && q.length === 33 && q.every(r => r.length === 33 && r.every(v => v === 0 || v === 1)), 'Einladungslink: 33 × 33 Felder', q && q.length); ok(AC.qr('x'.repeat(106)) && AC.qr('x'.repeat(107)) === null, 'Zu lange Texte: kein Code statt einem falschen');
  console.log(fail ? fail + ' FEHLER' : 'Freunde (Logik) ok'); process.exit(fail ? 1 : 0);
})();
