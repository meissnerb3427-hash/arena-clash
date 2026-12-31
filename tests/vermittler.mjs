// Echte WebRTC-Verbindungen zwischen Testseiten, ohne Internet: Nur der Vermittlungsserver von PeerJS ist hier nachgebaut (für net.mjs, umzug.mjs und freunde.mjs)
/* Verteilt Kennungen und reicht Verbindungsanfragen weiter. Wie der echte: Meldet sich eine Kennung noch einmal mit demselben Zufallswert (token), übernimmt die neue Leitung und die alte geht zu. Mit einem anderen ist sie vergeben. Anfragen, die nicht von PeerJS stammen, verschwinden einfach */
export const peers = new Map(), asleep = new Set(), aus = { alles: false }; let nr = 0;   // asleep: Geräte, die gerade nicht ins Netz kommen · aus.alles: Der Vermittler ist gar nicht zu erreichen, außer für Browser mit fest
export async function wire(ctx, fest) {
  await ctx.route(/0\.peerjs\.com.*\/id/, r => r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'test-' + ++nr }));
  await ctx.routeWebSocket(/0\.peerjs\.com/, ws => {
    const q = new URL(ws.url()).searchParams, id = q.get('id'), alt = peers.get(id); ws._tok = q.get('token'); ws._fest = fest;
    if (aus.alles && !fest || asleep.has(id)) { ws.close(); return; }
    if (alt && alt._tok !== ws._tok) { ws.send(JSON.stringify({ type: 'ID-TAKEN', payload: { msg: 'taken' } })); return; }
    peers.set(id, ws); if (alt) alt.close(); ws.send('{"type":"OPEN"}');
    ws.onMessage(d => { const m = JSON.parse(d); if (m.type === 'HEARTBEAT' || !/^(OFFER|ANSWER|CANDIDATE|LEAVE)$/.test(m.type) || m.type !== 'LEAVE' && !(m.payload && m.payload.connectionId)) return; const to = peers.get(m.dst); if (to) to.send(JSON.stringify({ ...m, src: id })); else if (m.type === 'OFFER') setTimeout(() => { if (peers.get(id) === ws) ws.send(JSON.stringify({ type: 'EXPIRE', src: m.dst, dst: id })); }, 250); });
    ws.onClose(() => { if (peers.get(id) === ws) peers.delete(id); });
  });
}
/* Nur direkte Verbindungen auf diesem Rechner. Braucht den Schalter ARGS beim Start des Browsers */
export const ARGS = ['--disable-features=WebRtcHideLocalIpsWithMdns'];
export const direkt = ctx => ctx.addInitScript(() => { const R = window.RTCPeerConnection; window.RTCPeerConnection = class extends R { constructor(c) { super({ ...c, iceServers: [] }); } }; });
