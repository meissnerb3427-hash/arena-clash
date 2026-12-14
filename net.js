/* Arena Clash – Netzwerk. PeerJS (WebRTC, direkt zwischen Geräten) oder BroadcastChannel (Test auf einem Gerät). */
(function(){
'use strict';
const AC=window.AC;
const PREFIX='arenaclash2-';
const CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
AC.newCode=()=>Array.from({length:5},()=>CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)]).join('');
const ICE={iceServers:[
  {urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'},
  {urls:'turn:openrelay.metered.ca:80',username:'openrelayproject',credential:'openrelayproject'},
  {urls:'turn:openrelay.metered.ca:443',username:'openrelayproject',credential:'openrelayproject'},
  {urls:'turn:openrelay.metered.ca:443?transport=tcp',username:'openrelayproject',credential:'openrelayproject'}
]};

class Base{
  constructor(){this.isHost=false;this.code=null;this.onMsg=()=>{};this.onJoin=()=>{};this.onLeave=()=>{};this.onError=()=>{};this.closed=false;}
}

class PeerNet extends Base{
  static available(){return typeof window.Peer==='function'&&typeof RTCPeerConnection!=='undefined';}
  constructor(){super();this.peer=null;this.conns=new Map();this.hostConn=null;}
  host(code){
    this.isHost=true;this.code=code;
    return new Promise((res,rej)=>{
      const p=this.peer=new window.Peer(PREFIX+code,{debug:0,config:ICE});
      const to=setTimeout(()=>rej(new Error('Keine Verbindung zum Vermittlungsserver.')),15000);
      p.on('open',()=>{clearTimeout(to);res(code);});
      p.on('error',e=>{clearTimeout(to);if(e.type==='unavailable-id')rej(new Error('taken'));else if(!this.closed){rej(e);this.onError(e);}});
      p.on('disconnected',()=>{if(!this.closed)try{p.reconnect();}catch(e){}});
      p.on('connection',c=>{
        c.on('open',()=>{this.conns.set(c.peer,c);this.onJoin(c.peer);});
        c.on('data',d=>this.onMsg(c.peer,d));
        c.on('close',()=>{if(this.conns.delete(c.peer))this.onLeave(c.peer);});
        c.on('error',()=>{if(this.conns.delete(c.peer))this.onLeave(c.peer);});
      });
    });
  }
  join(code){
    this.isHost=false;this.code=code;
    return new Promise((res,rej)=>{
      const p=this.peer=new window.Peer(undefined,{debug:0,config:ICE});
      const to=setTimeout(()=>rej(new Error('Zeitüberschreitung. Prüfe den Code und eure Internetverbindung.')),20000);
      p.on('open',()=>{
        const c=this.hostConn=p.connect(PREFIX+code,{serialization:'json',reliable:true});
        c.on('open',()=>{clearTimeout(to);res();});
        c.on('data',d=>this.onMsg('host',d));
        c.on('close',()=>{if(!this.closed)this.onLeave('host');});
        c.on('error',()=>{if(!this.closed)this.onLeave('host');});
      });
      p.on('error',e=>{clearTimeout(to);
        const m=e.type==='peer-unavailable'?'Raum nicht gefunden. Stimmt der Code?':e.type==='network'||e.type==='server-error'?'Keine Verbindung zum Vermittlungsserver.':'Verbindungsfehler ('+e.type+')';
        if(!this.closed){rej(new Error(m));this.onError(new Error(m));}});
    });
  }
  send(to,msg){const c=to==='host'?this.hostConn:this.conns.get(to);if(c&&c.open)try{c.send(msg);}catch(e){}}
  broadcast(msg){for(const c of this.conns.values())if(c.open)try{c.send(msg);}catch(e){}}
  kick(id){const c=this.conns.get(id);if(c){this.conns.delete(id);try{c.close();}catch(e){}}}
  close(){this.closed=true;try{for(const c of this.conns.values())c.close();if(this.hostConn)this.hostConn.close();if(this.peer)this.peer.destroy();}catch(e){}}
}

/* Test-Transport: mehrere Tabs im selben Browser */
class LocalNet extends Base{
  static available(){return typeof BroadcastChannel!=='undefined';}
  constructor(){super();this.id='L'+Math.random().toString(36).slice(2,8);this.peers=new Set();}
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
  send(to,d){this.ch&&this.ch.postMessage({k:'d',from:this.id,to:to==='host'?this.hostId:to,d});}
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
