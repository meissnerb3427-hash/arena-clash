/* Arena Clash – Freunde: Wer mit einem in einem Raum war, steht danach in der Liste (P.fr). Man sieht, wer gerade da ist, und lädt mit einem Tipp ein.
   Kein eigener Server: Solange das Spiel offen ist, ist das Gerät unter seiner Freundes-Kennung (P.fid) zu finden, so wie ein Raum unter seinem Code (net.js). Sind zwei Freunde da, steht zwischen ihren Geräten eine direkte Leitung,
   genau wie in einem Raum. Alles Weitere läuft nur darüber: wer was macht, Einladungen, Antworten. Der Vermittler von PeerJS hilft bloß, dass sich die beiden finden, und erfährt davon nichts.
   Abgenommen wird nur bei Freunden aus der eigenen Liste. Wer jemanden entfernt, ist für ihn immer „nicht da“.
   Ganz unten: der QR-Code für Einladungen. Kein DOM, läuft auch in Node. */
(function(){
'use strict';
const AC=window.AC;
const CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',ID=/^[A-HJ-NP-Z2-9]{14}$/,ROOM=/^[A-HJ-NP-Z2-9]{5}$/,PRE='arenaclash2-f-';
/* max Freunde, gone gemerkte Entfernte, calls Anrufe gleichzeitig · Sekunden: fresh so lange gilt eine Antwort, near/far Abstand der Fragen (Liste offen / sonst), wait so lange wartet man auf eine Antwort, inv so lange gilt eine Einladung, calm Mindestabstand zweier Einladungen,
   ring so lange klingelt ein Anruf, gap Abstand zwischen zwei Anrufen, lost so lange darf eine Leitung wackeln, soon/again frühestens dann der nächste Versuch bei jemandem, der nicht da war (man sieht nach / von selbst) */
AC.FRIENDS={max:40,gone:60,calls:5,fresh:100,near:12,far:45,wait:6,inv:180,calm:4,ring:9,gap:.12,lost:4,soon:60,again:600};
const F=AC.FRIENDS,nn=(v,max=1e9)=>Number.isFinite(+v)?Math.min(max,Math.max(0,Math.floor(+v))):0,minute=ms=>Math.floor(ms/6e4);
const clean=s=>{const n=String(s||'').replace(/[<>&"']/g,'').trim().slice(0,12);return!n||AC.grob(n)?'Spieler':n;};

/* ================= Die Liste ================= */
AC.isFriendId=s=>typeof s==='string'&&ID.test(s);
/* Eigene Kennung: 14 zufällige Zeichen, nicht zu erraten. Es bekommt sie nur, wer mit einem im selben Raum ist */
AC.friendId=P=>{if(!AC.isFriendId(P.fid))P.fid=[...crypto.getRandomValues(new Uint8Array(14))].map(v=>CHARS[v&31]).join('');return P.fid;};
/* Ein Freund: id Kennung, n Name, b Brawler, s Skin (so sah er zuletzt aus), t zuletzt zusammen im Raum (Minuten seit 1970), r Runden zusammen, w davon gewonnen */
const card=f=>{const b=AC.BRAWLER_KEYS.includes(f.b)?f.b:'funke';return{id:f.id,n:clean(f.n),b,s:AC.validSkin(b,f.s),t:nn(f.t),r:nn(f.r),w:nn(f.w)};};
AC.cleanFriends=(l,own)=>{const seen=new Set([own]),r=[];for(const f of Array.isArray(l)?l:[])if(f&&typeof f==='object'&&AC.isFriendId(f.id)&&!seen.has(f.id)){seen.add(f.id);r.push(card(f));}return r.sort((a,b)=>b.t-a.t).slice(0,F.max);};
AC.cleanGone=l=>[...new Set((Array.isArray(l)?l:[]).filter(AC.isFriendId))].slice(0,F.gone);
/* Zusammen in einem Raum: merken oder auffrischen. Liefert 'neu', 'alt' (etwas hat sich geändert) oder '' */
AC.meet=(P,f,now=Date.now())=>{
  if(!f||!AC.isFriendId(f.id)||f.id===P.fid||(P.fx||[]).includes(f.id))return'';
  const l=P.fr||[],o=l.find(x=>x.id===f.id),c=card({...f,t:minute(now),r:o?o.r:0,w:o?o.w:0});
  if(o&&o.n===c.n&&o.b===c.b&&o.s===c.s&&c.t-o.t<5)return'';
  P.fr=AC.cleanFriends([c,...l.filter(x=>x!==o)],P.fid);return o?'alt':'neu';
};
/* Eine Runde mit diesen Freunden ist vorbei (win = als Team gewonnen) */
AC.together=(P,list)=>{for(const{id,win}of list){const f=(P.fr||[]).find(x=>x.id===id);if(f){f.r++;if(win)f.w++;}}};
AC.unfriend=(P,id)=>{P.fr=(P.fr||[]).filter(f=>f.id!==id);P.fx=AC.cleanGone([id,...(P.fx||[])]);};
AC.refriend=(P,id)=>{P.fx=(P.fx||[]).filter(i=>i!==id);};
/* Umzug: beide Listen zusammenlegen. Die Kennung kommt von dem Stand, den mehr Freunde kennen. same = derselbe Spielstand, dann nichts doppelt zählen */
AC.mergeFriends=(A,B,same)=>{
  const a=A.fr||[],b=B.fr||[],fid=AC.isFriendId(A.fid)&&(a.length>b.length||!AC.isFriendId(B.fid))?A.fid:B.fid,l=a.map(f=>({...f}));
  for(const f of b){const o=l.find(x=>x.id===f.id);if(!o){l.push(f);continue;}const n=f.t>o.t?f:o,sum=(x,y)=>same?Math.max(x,y):x+y;Object.assign(o,{n:n.n,b:n.b,s:n.s,t:n.t,r:sum(o.r,f.r),w:sum(o.w,f.w)});}
  const fx=AC.cleanGone([...(A.fx||[]),...(B.fx||[])]);return{fid,fr:AC.cleanFriends(l.filter(f=>!fx.includes(f.id)),fid),fx};
};

/* ================= Die Leitungen ================= */
/* Wer nach einem Freund sieht, ruft ihn an. Nimmt er ab, bleibt die Leitung stehen, bis einer geht. Es reicht, wenn einer den anderen erreicht: Wer neu dazukommt, ruft alle seine Freunde einmal an, danach ist Ruhe.
   Rufen sich zwei im selben Augenblick an, gibt es eben zwei Leitungen. Das ist einfacher und sicherer, als sich auf eine zu einigen: Gesprochen wird über die neueste.
   o: tok Zufallswert des Geräts · knows(id) steht in der Liste · now() Uhr · up() angemeldet, down() Vermittler weg · got(id, nachricht) · gone(id) keine Leitung mehr zu ihm, oder es kam keine zustande */
class Wire{
  static can(){return typeof window.Peer==='function'&&typeof RTCPeerConnection!=='undefined';}
  constructor(id,o){this.id=id;this.o=o;this.on=false;this.n=0;this.lines=[];this.queue=new Map();this.tried=new Map();this.open();}   // lines: die neueste zuerst · queue: wer noch angerufen wird, mit den Nachrichten für ihn · tried: letzter vergeblicher Anruf
  /* Beim Vermittler anmelden, nach einem Aussetzer noch einmal. Bestehende Leitungen stört es nicht, wenn er weg ist */
  open(){
    clearTimeout(this.to);this.to=0;if(this.over)return;let p=this.peer;
    if(p&&!p.destroyed){if(p.disconnected)try{p.reconnect();}catch(e){this.later();}return;}
    // Der Zufallswert (tok) gehört zum Gerät: Mit ihm nimmt der Vermittler dieselbe Kennung nach einem Aussetzer sofort wieder an. Ist das Spiel in zwei Tabs offen, gilt der erste
    p=this.peer=new window.Peer(PRE+this.id,{debug:0,config:AC.ICE,token:this.o.tok,pingInterval:20000});
    p.on('open',()=>{this.on=true;this.since=Date.now();this.o.up();});
    p.on('disconnected',()=>{const was=this.on;this.on=false;this.queue.clear();if(was){if(Date.now()-this.since>6e4)this.n=0;this.o.down();}this.later();});
    p.on('close',()=>this.later());
    p.on('connection',c=>{const id=this.who(c.peer);if(id&&this.o.knows(id))this.add(id,c);else c.close();});   // sofort geschlossen: Ein Fremder bekommt keine Antwort, auch nicht vom Browser
    p.on('error',e=>{const id=e.type==='peer-unavailable'&&this.who(String(e.message).split(' ').pop()),l=id&&this.lines.find(l=>l.id===id&&!l.open);if(l)this.cut(l);});   // nicht da. Alles andere meldet schon „disconnected“
  }
  who(p){p=String(p||'');return p.startsWith(PRE)&&AC.isFriendId(p.slice(PRE.length))?p.slice(PRE.length):'';}
  later(){if(!this.over&&!this.to)this.to=setTimeout(()=>this.open(),Math.min(120,3*2**this.n++)*1000);}   // immer längere Pausen, höchstens zwei Minuten
  /* Die Leitung zu diesem Freund: am liebsten eine, die steht, sonst eine, bei der es noch klingelt */
  line(id){return this.lines.find(l=>l.id===id&&l.open)||this.lines.find(l=>l.id===id);}
  get talking(){return[...new Set(this.lines.filter(l=>l.open).map(l=>l.id))];}
  /* Ein Anruf, ein eigener oder der eines Freundes. m = was gesagt wird, sobald jemand abnimmt */
  add(id,c,m=[]){
    const l={id,c,m,open:false},weg=()=>this.cut(l);this.lines.unshift(l);l.to=setTimeout(weg,F.ring*1000);
    c.on('open',()=>{l.open=true;clearTimeout(l.to);this.tried.delete(id);for(const x of l.m.splice(0))this.put(l,x);this.next();});
    c.on('data',d=>{if(d&&typeof d==='object'&&this.lines.includes(l))this.o.got(id,d);});c.on('close',weg);c.on('error',weg);
    // Funkloch oder abgestürzt: Nach etwa fünf Sekunden meldet der Browser „unterbrochen“. Kommt gleich wieder etwas an, ist alles gut, sonst ist der Freund weg. Von selbst zu ginge die Leitung erst nach einer knappen Minute
    const pc=c.peerConnection;if(pc)pc.addEventListener('iceconnectionstatechange',()=>{clearTimeout(l.wk);if(pc.iceConnectionState==='disconnected')l.wk=setTimeout(weg,F.lost*1000);});
    const all=this.lines.filter(x=>x.id===id);if(all.length>3)this.cut(all[3]);
  }
  cut(l){
    const i=this.lines.indexOf(l);if(i<0)return;this.lines.splice(i,1);clearTimeout(l.to);clearTimeout(l.wk);try{l.c.close();}catch(e){}
    const rest=this.lines.filter(x=>x.id===l.id);if(!rest.some(x=>x.open)&&(l.open||!rest.length)){if(!l.open)this.tried.set(l.id,this.o.now());this.o.gone(l.id);}this.next();   // weg ist, zu wem keine Leitung mehr steht, auch wenn es noch bei ihm klingelt
  }
  put(l,m){try{l.c.send(m);}catch(e){}}
  /* Nur sagen, wenn schon eine Leitung steht */
  tell(id,m){const l=this.line(id);if(!l||!l.open)return false;this.put(l,m);return true;}
  /* Sagen und dafür notfalls erst anrufen. Von jeder Art Nachricht (k) wartet nur die neueste */
  call(id,m){
    if(this.tell(id,m))return;const l=this.line(id);if(!l&&!this.on)return;
    const q=l?l.m:this.queue.get(id)||[],i=q.findIndex(x=>x.k===m.k);if(i<0)q.push(m);else q[i]=m;if(!l){this.queue.set(id,q);this.next();}
  }
  /* Nur wenige Anrufe gleichzeitig und immer nur einen auf einmal beginnen: Jeder kostet ein Handy ein paar Millisekunden */
  next(){
    if(this.nt||!this.on||this.over||!this.queue.size||this.lines.filter(l=>!l.open).length>=F.calls)return;
    const[id,m]=this.queue.entries().next().value;this.queue.delete(id);this.nt=setTimeout(()=>{this.nt=0;this.next();},F.gap*1000);
    if(this.line(id)){for(const x of m)this.call(id,x);return;}const c=this.peer.connect(PRE+id,{serialization:'json',reliable:true});if(c)this.add(id,c,m);
  }
  /* Die Seite ist wieder sichtbar oder das Gerät wieder online. Nach längerem Schlaf sind Leitungen oft tot, ohne dass der Browser es merkt: Dann fängt alles neu an */
  wake(slept){
    this.n=0;const p=this.peer;if(slept>20000){for(const l of this.lines.slice())this.cut(l);this.tried.clear();if(p&&p.open)p.disconnect();}
    if(!this.on)this.open();
  }
  /* Jede Leitung einzeln auflegen: destroy() von PeerJS vergisst jede zweite zum selben Freund */
  close(){this.over=true;this.on=false;this.queue.clear();clearTimeout(this.to);clearTimeout(this.nt);for(const l of this.lines.slice())this.cut(l);try{this.peer.destroy();}catch(e){}}
}

/* ================= Wer ist da? ================= */
/* o: P() Spielstand · me() was man gerade macht {s: 'm' Menü, 'r' im Raum, 'g' in einer Runde; im Raum dazu c Code, m Modus, z Spieler darin, h Gastgeber}, null = nicht da (das Spiel ist im Hintergrund)
      ring(freund, einladung) zeigt eine Einladung, liefert 'y' (steht da), 'g' (mitten in der Runde, kommt danach) oder 'n' · back(freund, k) Antwort auf eine eigene · news(freund) etwas hat sich geändert (freund: ist eben gekommen)
   Nachrichten (k): q bist du da? · a ja, und das mache ich · b tschüss · i Einladung · y, g, n Antwort darauf. Den Code des Raums verrät nur der Gastgeber, ein Gast bloß mit einer Einladung. Namen stehen nie darin: Den kennt der andere schon aus seiner Liste */
AC.Friends=class{
  constructor(o){this.o=o;this.at=new Map();this.sent=new Map();this.wire=null;this.last=-1e9;this.told='';this.now=()=>performance.now()/1000;}
  friend(id){return(this.o.P().fr||[]).find(f=>f.id===id);}
  /* Zu finden sein, sobald es Freunde gibt. on = der Spieler will gesehen werden. Läuft bei jeder Änderung der Liste und zur Sicherheit jede Sekunde mit */
  run(on,tok){
    const P=this.o.P(),want=on&&(P.fr||[]).length>0&&Wire.can();if(this.wire&&(!want||this.wire.id!==P.fid)){this.wire.close();this.wire=null;this.at.clear();this.sent.clear();this.o.news();}
    if(want&&!this.wire)this.wire=new Wire(AC.friendId(P),{tok,knows:id=>!!this.friend(id),now:()=>this.now(),up:()=>this.ask(true),down:()=>this.o.news(),got:(id,m)=>this.got(id,m),gone:id=>this.gone(id)});
    const w=this.wire;if(w){for(const l of w.lines.slice())if(!this.friend(l.id))w.cut(l);for(const id of w.tried.keys())if(!this.friend(id))w.tried.delete(id);}   // aus der Liste genommen: auflegen
  }
  /* Keine Leitung (mehr) zu diesem Freund */
  gone(id){const s=this.sent.get(id),da=this.at.delete(id);if(s&&!s.k){s.k='x';this.o.back(this.friend(id)||{id},'x');}if(da||s)this.o.news();}
  get on(){const w=this.wire;return!!w&&(w.on||w.lines.some(l=>l.open));}
  mine(inv){const m=this.o.me();return m&&{s:m.s,...m.c&&(m.h||inv)?{c:m.c,m:m.m,z:m.z}:{}};}
  /* Nach allen Freunden sehen: Wer eine Leitung hat, wird darüber gefragt, die übrigen werden angerufen. Wer eben nicht da war, nicht gleich wieder, denn wer kommt, meldet sich von selbst. Mitten in einer Runde ruft niemand an */
  ask(now){
    const t=this.now(),w=this.wire;if(!w||!now&&t-this.last<F.near)return;this.last=t;const me=this.mine();if(!me)return;
    for(const f of this.o.P().fr||[]){const m={k:'q',...me};if(!w.tell(f.id,m)&&me.s!=='g'&&t-(w.tried.get(f.id)??-1e9)>=(now?F.soon:F.again))w.call(f.id,m);}
  }
  /* Läuft jede Sekunde mit. near = Freundesliste ist zu sehen */
  tick(near){
    const t=this.now(),w=this.wire,me=this.mine(),s=JSON.stringify(me);if(w&&me&&s!==this.told){this.told=s;for(const id of w.talking)w.tell(id,{k:'a',...me});}   // in einen Raum gegangen, Runde begonnen: Das sehen Freunde gleich
    if(t-this.last>=(near?F.near:F.far))this.ask();
    let neu=false;for(const[id,a]of this.at)if(t-a.t>F.fresh){this.at.delete(id);neu=true;}
    for(const[id,s]of this.sent){if(!s.k&&t-s.t>F.wait){s.k='x';this.o.back(this.friend(id)||{id},'x');neu=true;}if(t-s.t>F.inv){this.sent.delete(id);neu=true;}}
    if(neu)this.o.news();
  }
  /* Was macht dieser Freund gerade? null = nicht da */
  state(id){const a=this.at.get(id);return a&&this.now()-a.t<=F.fresh?a:null;}
  get count(){let n=0;for(const f of this.o.P().fr||[])if(this.state(f.id))n++;return n;}
  invite(id){const t=this.now(),s=this.sent.get(id),me=this.mine(true);if(!this.on||!me||!me.c||s&&t-s.t<F.calm)return false;this.sent.set(id,{t,k:''});this.wire.call(id,{k:'i',...me});this.o.news();return true;}
  say(id,k){const me=this.mine();if(this.wire&&me)this.wire.tell(id,{k,...me});}
  bye(){this.told='';if(this.wire)for(const id of this.wire.talking)this.wire.tell(id,{k:'b'});}
  got(id,m){
    const f=this.friend(id);if(!f)return;const k=m.k;
    if(k==='b'){if(this.at.delete(id))this.o.news();return;}if(!'qaiygn'.includes(k)||typeof k!=='string'||k.length!==1)return;
    const a={t:this.now(),s:['m','r','g'].includes(m.s)?m.s:'m'},neu=!this.state(id);if(typeof m.c==='string'&&ROOM.test(m.c)){a.c=m.c;a.m=AC.MODE_KEYS.includes(m.m)?m.m:'showdown';a.z=Math.max(1,nn(m.z,6));}
    this.at.set(id,a);
    if(k==='q')this.say(id,'a');
    else if(k==='i'){if(a.c&&this.mine()&&!(a.t-f._i<F.calm)){Object.defineProperty(f,'_i',{value:a.t,writable:true,configurable:true});this.say(id,this.o.ring(f,a));}}   // _i: nicht aufzählbar, landet also nicht im Spielstand
    else if(k!=='a'){const s=this.sent.get(id);if(s&&s.k!==k){s.k=k;this.o.back(f,k);}}
    this.o.news(neu&&k!=='i'?f:null);
  }
};

/* ================= QR-Code für Einladungen =================
   Kamera draufhalten, und der Freund ist im Raum. Eigene kleine Umsetzung der Norm (ISO 18004), nur so viel wie nötig: Text als Bytes, Fehlerkorrektur M, Größe 2 bis 6 (höchstens 106 Zeichen) */
const SIZE={2:[28,16,1],3:[44,26,1],4:[32,18,2],5:[43,24,2],6:[27,16,4]};   // je Größe: Datenwörter je Block, Prüfwörter je Block, Zahl der Blöcke
/* Rechnen im Zahlenkörper mit 256 Elementen */
const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x>255)x^=0x11d;}
const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
/* Prüfwörter nach Reed-Solomon: Damit liest die Kamera den Code auch, wenn ein Stück davon spiegelt oder verdeckt ist */
function check(data,n){
  let gen=[1];for(let i=0;i<n;i++){const g=[...gen,0];gen.forEach((v,j)=>{g[j+1]^=mul(v,EXP[i]);});gen=g;}
  const r=[...data,...Array(n).fill(0)];data.forEach((_,i)=>{const f=r[i];if(f)gen.forEach((v,j)=>{r[i+j]^=mul(v,f);});});
  return r.slice(data.length);
}
const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>((y>>1)+Math.floor(x/3))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
/* Liefert die Zeilen des Codes, 1 = dunkel, 0 = hell (ohne den hellen Rand), oder null, wenn der Text zu lang ist */
AC.qr=function(text){
  const bytes=[...new TextEncoder().encode(text)],v=[2,3,4,5,6].find(k=>bytes.length<=SIZE[k][0]*SIZE[k][2]-2);if(!v)return null;
  const[per,ec,blocks]=SIZE[v],N=17+4*v;
  // Kennung „Bytes“ (4 Bit), Länge (8 Bit), Text, Ende, dann auffüllen
  const bits=[0,1,0,0],put=(w,n)=>{for(let i=n-1;i>=0;i--)bits.push(w>>i&1);};put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,4);while(bits.length%8)bits.push(0);
  const words=[];for(let i=0;i<bits.length;i+=8)words.push(parseInt(bits.slice(i,i+8).join(''),2));for(let i=0;words.length<per*blocks;i++)words.push(i%2?17:236);
  // Blöcke ineinander verschränken: Ein Kratzer trifft dann von jedem nur ein bisschen
  const D=Array.from({length:blocks},(_,b)=>words.slice(b*per,b*per+per)),E=D.map(d=>check(d,ec)),all=[];
  for(let i=0;i<per;i++)D.forEach(d=>all.push(d[i]));for(let i=0;i<ec;i++)E.forEach(e=>all.push(e[i]));
  // Feste Muster: drei Ecken, Hilfsmuster, Taktlinien
  const m=Array.from({length:N},()=>Array(N).fill(0)),fix=Array.from({length:N},()=>Array(N).fill(false)),set=(x,y,c)=>{if(x>=0&&y>=0&&x<N&&y<N){m[y][x]=c?1:0;fix[y][x]=true;}};
  for(let i=8;i<N-8;i++){set(i,6,i%2===0);set(6,i,i%2===0);}
  for(const[a,b]of[[3,3],[N-4,3],[3,N-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const r=Math.max(Math.abs(x),Math.abs(y));set(a+x,b+y,r!==2&&r!==4);}
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(N-7+x,N-7+y,Math.max(Math.abs(x),Math.abs(y))!==1);
  /* Angabe zu Maske und Fehlerkorrektur (15 Bit, zweimal vorhanden) */
  const info=k=>{let r=k<<10;for(let i=14;i>=10;i--)if(r>>i&1)r^=0x537<<i-10;const f=(k<<10|r)^0x5412;
    for(let i=0;i<15;i++){const c=f>>i&1;
      if(i<6)set(8,i,c);else if(i<8)set(8,i+1,c);else set(8,N-15+i,c);
      if(i<8)set(N-1-i,8,c);else if(i<9)set(7,8,c);else set(14-i,8,c);}
    set(8,N-8,1);};
  info(0);
  // Daten im Zickzack von rechts unten, immer zwei Spalten
  const path=[];for(let x=N-1,up=true;x>0;x-=2,up=!up){if(x===6)x=5;for(let i=0;i<N;i++){const y=up?N-1-i:i;for(const c of[x,x-1])if(!fix[y][c])path.push([c,y]);}}
  path.forEach(([x,y],i)=>{m[y][x]=i>>3<all.length?all[i>>3]>>7-i%8&1:0;});
  // Die Maske nehmen, bei der am wenigsten Flächen und falsche Ecken entstehen
  const flip=k=>path.forEach(([x,y])=>{if(MASK[k](x,y))m[y][x]^=1;});
  const bad=()=>{let p=0,dark=0;const line=l=>{const s=l.join('');for(const r of s.match(/0{5,}|1{5,}/g)||[])p+=r.length-2;for(let i=0;i+11<=N;i++){const t=s.substr(i,11);if(t==='10111010000'||t==='00001011101')p+=40;}};
    for(let i=0;i<N;i++){line(m[i]);line(m.map(r=>r[i]));}
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){dark+=m[y][x];if(x&&y&&m[y][x]===m[y-1][x]&&m[y][x]===m[y][x-1]&&m[y][x]===m[y-1][x-1])p+=3;}
    return p+Math.floor(Math.abs(dark*20-N*N*10)/(N*N))*10;};
  let best=0,low=1/0;for(let k=0;k<8;k++){flip(k);info(k);const b=bad();if(b<low){low=b;best=k;}flip(k);}
  flip(best);info(best);return m;
};
})();
