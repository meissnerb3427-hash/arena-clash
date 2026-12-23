// Echte WebRTC-Verbindungen zwischen Testseiten, ohne Internet: Nur der Vermittlungsserver von PeerJS ist hier nachgebaut (für net.mjs und umzug.mjs)
/* Verteilt Kennungen und reicht Nachrichten weiter */
export const peers = new Map(), asleep = new Set(); let nr = 0;   // asleep: Geräte, die gerade nicht ins Netz kommen
export async function wire(ctx) {
  await ctx.route(/0\.peerjs\.com.*\/id/, r => r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'test-' + ++nr }));
  await ctx.routeWebSocket(/0\.peerjs\.com/, ws => {
    const id = new URL(ws.url()).searchParams.get('id');
    if (asleep.has(id)) { ws.close(); return; }
    if (peers.has(id)) { ws.send(JSON.stringify({ type: 'ID-TAKEN', payload: { msg: 'taken' } })); return; }
    peers.set(id, ws); ws.send('{"type":"OPEN"}');
    ws.onMessage(d => { const m = JSON.parse(d); if (m.type === 'HEARTBEAT') return; const to = peers.get(m.dst); if (to) to.send(JSON.stringify({ ...m, src: id })); else if (m.type === 'OFFER') ws.send(JSON.stringify({ type: 'EXPIRE', src: m.dst, dst: id })); });
    ws.onClose(() => { if (peers.get(id) === ws) peers.delete(id); });
  });
}
/* Nur direkte Verbindungen auf diesem Rechner. Braucht den Schalter ARGS beim Start des Browsers */
export const ARGS = ['--disable-features=WebRtcHideLocalIpsWithMdns'];
export const direkt = ctx => ctx.addInitScript(() => { const R = window.RTCPeerConnection; window.RTCPeerConnection = class extends R { constructor(c) { super({ ...c, iceServers: [] }); } }; });
