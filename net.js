/* Arena Clash – Netzwerk. PeerJS (WebRTC, direkt zwischen Geräten) oder BroadcastChannel (Test auf einem Gerät). */
(function(){
'use strict';
const AC=window.AC;
const PREFIX='arenaclash2-';
const CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
AC.newCode=()=>Array.from({length:5},()=>CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)]).join('');
/* STUN sagt jedem Gerät, unter welcher Adresse es im Internet zu erreichen ist. Lässt eines der beiden Netze keine direkte Verbindung zu (manche Mobilfunk- und Schulnetze), läuft alles über einen Umweg (TURN).
   Beides sind freie Dienste ohne Garantie, deshalb zwei verschiedene Anbieter: openrelay und der, den PeerJS von Haus aus mitbringt */
const relay=(name,pass,...urls)=>({urls,username:name,credential:pass});
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:global.stun.twilio.com:3478']},
  relay('openrelayproject','openrelayproject','turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443?transport=tcp'),
  relay('peerjs','peerjsp','turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478')]};

/* Zwei Wege: send() kommt sicher und in Reihenfolge an (Schüsse, Ereignisse, Lobby). fast() ist für Schnappschüsse und Bewegungen: Geht davon etwas
   verloren, wird es nicht nachgeliefert, weil gleich das nächste kommt. So hält ein verlorenes Paket im Funkloch nicht alles andere auf. */
class Base{
  constructor(){this.isHost=false;this.code=null;this.onMsg=()=>{};this.onJoin=()=>{};this.onLeave=()=>{};this.onError=()=>{};this.closed=false;}
  wake(){}
}

class PeerNet extends Base{
  static available(){return typeof window.Peer==='function'&&typeof RTCPeerConnection!=='undefined';}
  constructor(){super();this.peer=null;this.conns=new Map();this.hostConn=null;}
  host(code){
    this.isHost=true;this.code=code;
    return new Promise((res,rej)=>{
      const p=this.peer=new window.Peer(PREFIX+code,{debug:0,config:ICE});
      const to=setTimeout(()=>rej(new Error('Keine Verbindung zum Vermittlungsserver.')),15000);
      p.on('open',()=>{clearTimeout(to);this._tries=0;res(code);});
      p.on('error',e=>{clearTimeout(to);if(e.type==='unavailable-id')rej(new Error('taken'));else if(!this.closed){rej(e);if(e.type!=='network'||this._tries===2)this.onError(e);}});   // kurze Aussetzer nicht melden
      p.on('disconnected',()=>this._again());
      p.on('connection',c=>{
        c.on('open',()=>{this.conns.set(c.peer,c);this._quick(c,c.peer);this.onJoin(c.peer);});
        c.on('data',d=>this.onMsg(c.peer,d));
        c.on('close',()=>{if(this.conns.delete(c.peer))this.onLeave(c.peer);});
        c.on('error',()=>{if(this.conns.delete(c.peer))this.onLeave(c.peer);});
      });
    });
  }
  /* Gastgeber: Leitung zum Vermittlungsserver weg (Handy geschlafen, Funkloch). Neu anmelden, mit immer längeren Pausen; laufende Spiele stört das nicht */
  _again(){
    if(this.closed||this._rt)return;const n=this._tries=(this._tries||0)+1;
    this._rt=setTimeout(()=>{this._rt=0;const p=this.peer;try{if(!this.closed&&p.disconnected&&!p.destroyed)p.reconnect();}catch(e){}},n<2?0:Math.min(15000,500*2**n));
  }
  /* Die Seite ist wieder sichtbar oder das Gerät wieder online. Nach längerem Schlaf ist die alte Leitung oft tot, ohne dass der Browser es merkt */
  wake(slept){
    const p=this.peer;if(!this.isHost||!p||p.destroyed)return;
    if(p.disconnected){clearTimeout(this._rt);this._rt=0;this._tries=0;this._again();}else if(slept>20000&&p.open)p.disconnect();
  }
  join(code,wait=20000){
    this.isHost=false;this.code=code;
    return new Promise((res,rej)=>{
      const p=this.peer=new window.Peer(undefined,{debug:0,config:ICE});
      const to=setTimeout(()=>rej(new Error('Zeitüberschreitung. Prüfe den Code und eure Internetverbindung.')),wait);
      p.on('open',()=>{
        const c=this.hostConn=p.connect(PREFIX+code,{serialization:'json',reliable:true});
        c.on('open',()=>{clearTimeout(to);this._quick(c,'host');res();});
        c.on('data',d=>this.onMsg('host',d));
        c.on('close',()=>{if(!this.closed)this.onLeave('host');});
        c.on('error',()=>{if(!this.closed)this.onLeave('host');});
      });
      p.on('error',e=>{clearTimeout(to);
        const m=e.type==='peer-unavailable'?'Raum nicht gefunden. Stimmt der Code?':e.type==='network'||e.type==='server-error'?'Keine Verbindung zum Vermittlungsserver.':'Verbindungsfehler ('+e.type+')';
        if(!this.closed){rej(new Error(m));this.onError(new Error(m));}});
    });
  }
  /* Zweiter Datenkanal in derselben Verbindung. Er wird erst benutzt, wenn darüber etwas angekommen ist; sonst läuft alles über den sicheren Weg */
  _quick(c,pid){
    c._ok=false;
    try{
      const d=c._q=c.peerConnection.createDataChannel('schnell',{negotiated:true,id:90,ordered:false,maxRetransmits:0});
      d.onmessage=e=>{c._ok=true;let m;try{m=JSON.parse(e.data);}catch(x){return;}if(m&&m.t!=='q0')this.onMsg(pid,m);};
      let n=0;const hi=()=>{if(this.closed||n++>20||d.readyState==='closed')return;if(d.readyState==='open')try{d.send('{"t":"q0"}');}catch(e){}if(!c._ok||n<4)setTimeout(hi,250);};hi();
    }catch(e){c._q=null;}
  }
  send(to,msg){const c=to==='host'?this.hostConn:this.conns.get(to);if(c&&c.open)try{c.send(msg);}catch(e){}}
  fast(to,msg){this._fast(to==='host'?this.hostConn:this.conns.get(to),msg);}
  _fast(c,msg,txt){
    if(!c||!c.open)return;const q=c._q;
    if(c._ok&&q&&q.readyState==='open'){if(q.bufferedAmount<48000)try{q.send(txt||JSON.stringify(msg));}catch(e){}return;}   // Leitung voll: lieber auslassen als stauen
    if(c.dataChannel&&c.dataChannel.bufferedAmount>96000)return;try{c.send(msg);}catch(e){}
  }
  broadcastFast(msg){const txt=JSON.stringify(msg);for(const c of this.conns.values())this._fast(c,msg,txt);}
  broadcast(msg){for(const c of this.conns.values())if(c.open)try{c.send(msg);}catch(e){}}
  kick(id){const c=this.conns.get(id);if(c){this.conns.delete(id);try{c.close();}catch(e){}}}
  close(){this.closed=true;try{for(const c of this.conns.values())c.close();if(this.hostConn)this.hostConn.close();if(this.peer)this.peer.destroy();}catch(e){}}
}

/* Test-Transport: mehrere Tabs im selben Browser. Schlechte Leitung nachstellen: &lag=60 (ms je Richtung), &jit=40 (Schwankung in ms),
   &loss=2 (Prozent verlorene Pakete; auf dem sicheren Weg kommen sie verspätet nach und halten die folgenden auf, wie im echten Netz) */
const LAG=Object.fromEntries(['lag','jit','loss'].map(k=>[k,+(new URLSearchParams(location.search).get(k)||0)]));
class LocalNet extends Base{
  static available(){return typeof BroadcastChannel!=='undefined';}
  constructor(){super();this.id='L'+Math.random().toString(36).slice(2,8);this.peers=new Set();this.due={};}
  _post(m){if(!LAG.lag&&!LAG.jit&&!LAG.loss){this.ch.postMessage(m);return;}
    const now=performance.now(),at=Math.max(this.due[m.to]||0,now+LAG.lag+Math.random()*LAG.jit+(Math.random()*100<LAG.loss?120+LAG.lag*2:0));   // Reihenfolge bleibt erhalten
    this.due[m.to]=at;setTimeout(()=>{if(!this.closed)this.ch.postMessage(m);},at-now);}
  _open(code){this.ch=new BroadcastChannel('ac2-'+code);this.ch.onmessage=e=>this._rx(e.data);}
  _rx(m){
    if(m.to!==this.id&&m.to!=='*')return;
    if(this.isHost){
      if(m.k==='hello'){this.peers.add(m.from);this.ch.postMessage({k:'ok',from:this.id,to:m.from});this.onJoin(m.from);}
      else if(m.k==='bye'){if(this.peers.delete(m.from))this.onLeave(m.from);}
      else if(m.k==='d'&&this.peers.has(m.from))this.onMsg(m.from,m.d);
    }else{
      if(m.k==='ok'&&this._res){this.hostId=m.from;const r=this._res;this._res=null;r();}
      else if(m.k==='bye'&&m.from===this.hostId)this.onLeave('host');
      else if(m.k==='d'&&m.from===this.hostId)this.onMsg('host',m.d);
    }
  }
  host(code){this.isHost=true;this.code=code;this._open(code);return Promise.resolve(code);}
  join(code){this.code=code;this._open(code);return new Promise((res,rej)=>{this._res=res;this.ch.postMessage({k:'hello',from:this.id,to:'*'});
    setTimeout(()=>{if(this._res){this._res=null;rej(new Error('Raum nicht gefunden (lokaler Test).'));}},2500);});}
  send(to,d){this.ch&&this._post({k:'d',from:this.id,to:to==='host'?this.hostId:to,d});}
  fast(to,d){if(!this.ch)return;const m={k:'d',from:this.id,to:to==='host'?this.hostId:to,d};if(!LAG.lag&&!LAG.jit&&!LAG.loss){this.ch.postMessage(m);return;}
    if(Math.random()*100>=LAG.loss)setTimeout(()=>{if(!this.closed)this.ch.postMessage(m);},LAG.lag+Math.random()*LAG.jit);}   // ohne Reihenfolge, Verlorenes bleibt verloren
  broadcastFast(d){for(const p of this.peers)this.fast(p,d);}
  broadcast(d){for(const p of this.peers)this.send(p,d);}
  kick(id){this.peers.delete(id);}
  close(){this.closed=true;if(this.ch){this.ch.postMessage({k:'bye',from:this.id,to:'*'});this.ch.close();}}
}
AC.makeNet=function(){
  const local=/[?&]local=1/.test(location.search);
  if(local&&LocalNet.available())return new LocalNet();
  if(PeerNet.available())return new PeerNet();
  return null;
};
AC.PeerNet=PeerNet;AC.LocalNet=LocalNet;
})();
