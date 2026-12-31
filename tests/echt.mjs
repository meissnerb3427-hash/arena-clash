// Fragt die fremden Dienste, ohne die kein Raum zustande kommt: den Vermittler von PeerJS (über ihn finden sich die Geräte) und die Umweg-Server (TURN, wenn zwei Netze keine direkte Verbindung zulassen).
// Alle anderen Tests bauen beides nach. Hier zeigt sich, ob das Nachgebaute stimmt und ob die Dienste noch leben. Braucht offenes Internet und läuft deshalb bei GitHub (.github/workflows/netz.yml).
// Aufruf: node tests/echt.mjs
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
let fail = 0; const now = () => performance.now(), w = ms => new Promise(r => setTimeout(r, ms)), ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m + (x === undefined ? '' : ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)))); if (!c) fail++; return c; }, info = m => console.log('• ' + m);
const zeichen = n => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''), neu = () => 'arenaclash2-f-' + zeichen(14);

/* ---------- Vermittler ---------- */
class Leitung {
  constructor(id, tok) {
    this.id = id; this.t0 = now(); this.log = []; const ws = this.ws = new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${id}&token=${tok}&version=1.5.5`), add = o => this.log.push({ ms: Math.round(now() - this.t0), ...o });
    ws.onopen = () => add({ type: '(offen)' }); ws.onclose = e => add({ type: '(zu)', code: e.code }); ws.onerror = () => add({ type: '(Fehler)' }); ws.onmessage = e => { try { add(JSON.parse(e.data)); } catch (x) { add({ type: '?', roh: String(e.data).slice(0, 80) }); } };
  }
  async hat(type, ms = 8000, ab = 0) { const t = now(); for (;;) { const m = this.log.slice(ab).find(m => m.type === type); if (m) return m; if (now() - t > ms) return null; await w(10); } }
  sag(type, dst, payload) { this.ws.send(JSON.stringify({ type, dst, payload })); }
  zu() { this.ws.close(); }
}
const kurz = l => l.log.map(m => m.type + ' ' + m.ms + ' ms').join(', ') || 'nichts';
async function vermittler() {
  console.log('--- Vermittler (0.peerjs.com)');
  const a = new Leitung(neu(), 'ta'), b = new Leitung(neu(), 'tb'), oa = await a.hat('OPEN', 15000), ob = await b.hat('OPEN', 15000); if (!ok(oa && ob, 'Er nimmt neue Kennungen an', kurz(a))) return;
  const t = now(); a.sag('OFFER', b.id, { type: 'ac', k: 'q', s: 'm' }); const m = await b.hat('OFFER'); ok(m && m.src === a.id && m.payload && m.payload.type === 'ac' && m.payload.k === 'q', 'Eine Nachricht der Freundesliste kommt unverändert an', m ? Math.round(now() - t) + ' ms' : 'nicht angekommen');
  for (const art of ['OFFER', 'ANSWER', 'CANDIDATE', 'LEAVE']) { const c = neu(), n = a.log.length, t = now(); a.sag(art, c, { type: 'ac', k: 'q' }); const e = await a.hat('EXPIRE', art === 'OFFER' ? 15000 : 1500, n); info(`${art} an jemanden, der nicht da ist: ` + (e ? `EXPIRE nach ${Math.round(now() - t)} ms, src ${e.src === c ? 'der Abwesende' : e.src}` : 'keine Antwort')); if (art === 'OFFER') ok(!!e && e.src === c, 'Wer nicht da ist, wird als nicht erreichbar gemeldet'); }
  const x = new Leitung(a.id, 'anders'); await w(1500); ok(!!(await x.hat('ID-TAKEN', 1)), 'Eine vergebene Kennung kann niemand übernehmen', kurz(x)); x.zu(); ok(a.ws.readyState === 1, 'Die erste Leitung bleibt davon unberührt');
  const n = a.log.length, y = new Leitung(a.id, 'ta'); await w(3000); info('Dieselbe Kennung mit demselben Zufallswert, während die alte Leitung noch offen ist: neue Leitung ' + kurz(y) + '; alte: ' + (a.log.slice(n).map(m => m.type).join(', ') || 'nichts') + ', ' + (a.ws.readyState === 1 ? 'offen' : 'zu'));
  const n1 = y.log.length, n0 = a.log.length; b.sag('OFFER', a.id, { type: 'ac', k: 'a', s: 'm' }); await w(1200); ok(y.log.slice(n1).some(m => m.type === 'OFFER'), 'Danach kommen Nachrichten auf der neuen Leitung an', 'alte Leitung: ' + (a.log.slice(n0).some(m => m.type === 'OFFER') ? 'auch' : 'nein'));
  a.zu(); await w(1200); const n2 = y.log.length; b.sag('OFFER', a.id, { type: 'ac', k: 'a', s: 'm' }); await w(1200); ok(y.log.slice(n2).some(m => m.type === 'OFFER'), 'auch wenn die alte erst später zugeht', y.log.slice(n2).map(m => m.type).join() || 'nichts');
  y.zu(); const t2 = now(); let frei = 0, z; for (let i = 0; i < 40 && !frei; i++) { z = new Leitung(a.id, 'neuer' + i); const m = await Promise.race([z.hat('OPEN', 4000), z.hat('ID-TAKEN', 4000)]); if (m && m.type === 'OPEN') frei = Math.round(now() - t2); else { z.zu(); await w(150); } } ok(frei > 0 && frei < 5000, 'Geht jemand, ist seine Kennung gleich wieder frei (so übernimmt der Nächste den Raum)', frei + ' ms'); if (z) z.zu();
  // Viele auf einmal: Eine volle Freundesliste fragt 40 Leute
  const l = Array.from({ length: 40 }, neu), n3 = b.log.length, t3 = now(); for (const id of l) b.sag('OFFER', id, { type: 'ac', k: 'q', s: 'm' }); await w(9000); const e = b.log.slice(n3).filter(m => m.type === 'EXPIRE').length; ok(e >= 38 && b.ws.readyState === 1, '40 Fragen auf einmal: alle beantwortet, die Leitung bleibt offen', e + ' Antworten, letzte nach ' + Math.max(0, ...b.log.slice(n3).map(m => m.ms + b.t0 - t3 | 0)) + ' ms'); b.zu();
}

/* ---------- STUN und TURN, jeder Server einzeln ---------- */
async function umwege() {
  console.log('--- Umweg-Server (TURN) und STUN');
  const src = fs.readFileSync(new URL('../net.js', import.meta.url), 'utf8'), stun = [...src.matchAll(/'(stun:[^']+)'/g)].map(m => m[1]), turn = [...src.matchAll(/relay\('([^']+)','([^']+)',([^)]*)\)/g)].flatMap(m => [...m[3].matchAll(/'([^']+)'/g)].map(u => ({ urls: u[1], username: m[1], credential: m[2] })));
  const mehr = (process.env.MEHR || '').split(' ').filter(Boolean).map(s => { const [urls, username, credential] = s.split('|'); return { urls, username, credential, extra: 1 }; });   // zum Ausprobieren: MEHR="turn:adresse:3478|name|passwort …"
  const br = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), p = await br.newPage(); await p.goto('about:blank');
  const eins = s => p.evaluate(async ({ s, nurTurn }) => {
    const cfg = { iceServers: [s], iceTransportPolicy: nurTurn ? 'relay' : 'all' }, a = new RTCPeerConnection(cfg), b = new RTCPeerConnection(cfg), o = { n: 0, err: [] }, t0 = performance.now(), typ = nurTurn ? 'relay' : 'srflx';
    a.onicecandidate = e => { if (e.candidate && e.candidate.candidate) { if (e.candidate.type === typ) o.n++; b.addIceCandidate(e.candidate).catch(() => 0); } }; b.onicecandidate = e => { if (e.candidate && e.candidate.candidate) a.addIceCandidate(e.candidate).catch(() => 0); }; a.onicecandidateerror = e => { const t = e.errorCode + ' ' + e.errorText; if (!o.err.includes(t)) o.err.push(t); };
    const d = a.createDataChannel('x'); b.ondatachannel = e => { e.channel.onmessage = m => e.channel.send(m.data); }; const zu = new Promise(r => { d.onopen = () => { o.auf = Math.round(performance.now() - t0); d.send('hallo'); o.t = performance.now(); }; d.onmessage = () => { o.hin = Math.round(performance.now() - o.t); r(); }; setTimeout(r, 12000); });
    await a.setLocalDescription(await a.createOffer()); await b.setRemoteDescription(a.localDescription); await b.setLocalDescription(await b.createAnswer()); await a.setRemoteDescription(b.localDescription);
    if (nurTurn) await zu; else await new Promise(r => { a.onicegatheringstatechange = () => { if (a.iceGatheringState === 'complete') r(); }; setTimeout(r, 6000); }); a.close(); b.close(); return o;
  }, { s, nurTurn: /^turns?:/.test(s.urls) });
  for (const urls of stun) { const o = await eins({ urls }); info(urls + ': ' + (o.n ? 'antwortet' : 'keine Antwort ' + o.err.slice(0, 2).join(' | '))); }
  const r = await Promise.all([...turn, ...mehr].map(async s => ({ s, o: await eins(s) }))); let gut = 0;
  for (const { s, o } of r) { if (o.hin !== undefined && !s.extra) gut++; info((s.extra ? '(Vorschlag) ' : '') + s.urls + ': ' + (o.hin !== undefined ? `Verbindung nach ${o.auf} ms, einmal hin und zurück ${o.hin} ms` : o.n ? 'gibt eine Adresse heraus, aber es kommt keine Verbindung zustande' : 'geht nicht') + (o.err.length ? ' (' + o.err.slice(0, 3).join(' | ') + ')' : '')); }
  ok(gut > 0, 'Mindestens ein Umweg-Server im Spiel funktioniert', gut + ' von ' + turn.length); await br.close();
}
await vermittler().catch(e => ok(false, 'Abbruch: ' + e.message)); await umwege().catch(e => ok(false, 'Abbruch: ' + e.message));
console.log(fail ? fail + ' FEHLER' : 'Dienste ok'); process.exit(fail ? 1 : 0);
