/* Arena Clash – Ansicht eines Gastes im Mehrspieler. Der Gastgeber rechnet das Spiel (World) und schickt etwa 30-mal je Sekunde einen Schnappschuss.
   Damit es sich trotz Leitung direkt anfühlt:
   - Die eigene Figur läuft sofort, eigene Schüsse und Supers erscheinen sofort (gleicher Code und gleicher Zufall wie beim Gastgeber, siehe World.withShot).
   - Mitspieler werden einen Wimpernschlag in der Vergangenheit gezeigt (Puffer, passt sich der Leitung an), dafür bewegen sie sich gleichmäßig.
   - Gegnerische Geschosse werden bis zu dem Moment vorausgerechnet, in dem die eigene Bewegung beim Gastgeber ankommt: Was hier vorbeifliegt, trifft auch dort nicht.
     Dasselbe gilt für den Boss (Bosskampf) und seine Warnflächen am Boden.
   Kein DOM, läuft auch in Node (tests/lag.cjs). Alle Zeiten hier in Millisekunden, dt in Sekunden. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC;
const T=AC.T,BR=AC.BRAWLERS,MODES=AC.MODES,BOSS=AC.BOSS,clamp=AC.clamp,dist=AC.dist,W=AC.World.prototype;
const CATCH=.14;        // so lange (s) dürfen neue Geschosse aufholen, damit sie sichtbar aus der Waffe kommen
const MAX_LEAD=220;     // weiter wird nicht vorausgerechnet
/* Diese Supers wirken nur beim Gastgeber (Flächen, Turm, Schutz) und erscheinen mit dessen Antwort */
const HOST_SUPER={frost:1,rex:1,wirbel:1,bollwerk:1,kiwi:1};
const nop=()=>{};
const OWN_ON=['invis','haste','rub','ice','stun','shield','trail','guard','ghost','big'];   // Zustände, die ein eigener Super oder Trick sofort einschaltet

/* Gemeinsame Uhr: Wann war ein Schnappschuss beim Gastgeber aktuell, und wie weit zurück zeigen wir die Mitspieler? */
class NetClock{
  constructor(){this.off=[];this.min=0;this.step=40;this.last=0;this.buf=70;this.t=null;}
  /* Schnappschuss mit Gastgeber-Zeit rt ist um now angekommen */
  got(rt,now){
    this.off.push([now,now-rt]);while(this.off.length>1&&now-this.off[0][0]>4000)this.off.shift();
    let mn=Infinity;for(const a of this.off)if(a[1]<mn)mn=a[1];this.min=mn;
    if(this.last&&rt>this.last&&rt-this.last<400)this.step+=(rt-this.last-this.step)*.08;this.last=rt;
    const late=this.off.map(a=>a[1]-mn).sort((a,b)=>a-b)[Math.floor((this.off.length-1)*.95)];
    const want=clamp(this.step+late+6,40,280);this.buf+=(want-this.buf)*(want>this.buf?.25:.03);   // schnell mehr Puffer, langsam weniger
    if(this.t===null)this.t=now-mn-this.buf;
  }
  /* Zeit des neuesten Zustands, den man gerade kennen könnte */
  head(now){return now-this.min;}
  tick(dt,now){
    if(this.t===null)return;this.t+=dt*1000;const e=now-this.min-this.buf-this.t;
    this.t+=Math.abs(e)>400?e:clamp(e*.1,-dt*200,dt*200);   // sanft nachstellen, höchstens 20 % schneller oder langsamer
  }
}

/* Kleine Nebenwelt: bewegt Geschosse mit dem Code von World, aber ohne Wirkung. Schaden, Kisten und Treffer macht nur der Gastgeber */
function makeSim(v){
  return Object.assign(Object.create(W),{map:v.map,MW:v.MW,MH:v.MH,mode:v.mode,teams:v.teams,units:v.units,turrets:[],bullets:[],lobs:[],zones:[],pickups:[],sched:[],events:[],tileChanges:[],ru:v.ru,
    time:0,bid:1,nid:1e6,ctx:null,ball:null,over:false,self:true,   // self: hier gilt nur, was die eigene Figur betrifft
    damage:nop,heal:nop,hitBox:nop,damageTurret:nop,knock:nop,chain:nop,blast:nop,bulletEnd:nop,reel:nop,scare:nop,toHen:nop,loseBall:nop,emerge:nop,turnBack(b){b.dead=true;}});   // Gummihaut: Die umgedrehte Kugel kommt vom Gastgeber
}

class ClientView{
  constructor(m,now){
    this.client=true;this.now=now||(()=>performance.now());
    this.mode=m.mode;this.teams=MODES[m.mode].teams;this.MW=m.MW;this.MH=m.MH;this.map=Uint8Array.from(m.map);this.theme=m.theme;this.mapName=m.mn||'';
    this.gasStart=m.gs;this.gasDur=m.gd;this.meId=m.you;this.rule=AC.isRule(m.ru)?m.ru:'';this.ru=AC.ruleOf(this.rule);   // Spaßregel der Runde
    const HP=r=>Math.round(BR[r.type].hp*AC.power(r.lv||1)*(BR[r.type].npc?1:this.ru.hp));
    this.units=m.roster.map(r=>({id:r.id,name:r.name,type:r.type,skin:AC.validSkin(r.type,r.skin),rk:AC.validRank(r.rk),lv:AC.validLevel(r.lv||1),pw:AC.power(r.lv||1),team:r.team,pid:r.pid,isBot:r.isBot,x:r.x,y:r.y,h:[],ex:0,ey:0,ang:0,hp:HP(r),maxHp:HP(r),
      ammo:3,sup:0,cubes:0,alive:true,dash:false,stun:false,slow:false,burning:false,inBush:false,reveal:false,shield:false,flash:0,gems:0,bounty:2,ep:0,trT:0,rub:false,ice:false,trail:false,ghost:false,hen:false,big:false,tiny:false,scared:false,dig:false,hist:null,kills:0,walk:0,vx:0,vy:0,r:BR[r.type].r||20,npc:BR[r.type].npc||0,rev:0,respawnIn:0,ctrl:{mx:0,my:0}}));
    this.byId=new Map(this.units.map(u=>[u.id,u]));this.me=this.byId.get(m.you)||this.units[0];
    this.bullets=[];this.lobs=[];this.pickups=[];this.zones=[];this.turrets=[];this.time=m.tm||0;this.timeLeft=MODES[m.mode].time;
    this.ball=m.mode==='ball'?{x:m.MW*T/2,y:m.MH*T/2,tx:m.MW*T/2,ty:m.MH*T/2,vx:0,vy:0,ox:0,oy:0,c:0,jump:false}:null;
    this.hold=m.mode==='zone'?{x:m.MW*T/2,y:m.MH*T/2,r:AC.ZONE.r,own:-1,cont:false,p:[0,0],next:false,nx:0,ny:0,left:AC.ZONE.first}:null;
    const bu=this.units.find(u=>u.npc===2);
    this.boss=bu?{u:bu,st:'intro',t:0,dur:BOSS.intro,ph:0,ang:Math.PI/2,cnt:0,sx:bu.x,sy:bu.y,tx:bu.x,ty:bu.y,ex:0,ey:0,vx:0,vy:0,hx:bu.x,hy:bu.y,rt:0}:null;
    this.score=[0,0];this.countdown=null;this.over=false;this.boxHp=null;this.dirty=false;
    this.clock=new NetClock();this.rtt=60;this.lastRt=0;this.lastAt=this.now();this.snapN=0;
    this.fly=new Map();this.flyL=new Map();        // fremde Geschosse und Würfe nach Kennung
    this.pred=new Map();this.predL=new Map();      // eigene, sofort gezeigte
    this.pend=[];this.actN=this.mvN=0;             // eigene Aktionen, die der Gastgeber noch nicht bestätigt hat; mvN: die letzte, die einen woandershin gebracht hat
    this.sp=AC.spFrom(m.sp);                       // Besonderheit der Welt (special.js)
    this.out=[];                                   // eigene Ereignisse für die Effekte (Sprungpilz, Mondtor)
    this.sim=makeSim(this);
  }
  unitById(id){return this.byId.get(id)||null;}
  ballCarrierId(){return this.ball?this.ball.c:0;}
  get lead(){return clamp(this.rtt,0,MAX_LEAD);}
  /* So lange (ms) liegt für den Gastgeber zurück, was der Gast beim Zielen sieht. Er gibt den Kugeln dafür Vorsprung */
  get delay(){return Math.round(this.rtt+this.clock.buf);}

  /* ---------- eigene Aktionen ---------- */
  /* Neue Aktion anmelden: o = {ammo, sup, kick, move}. Gibt ihre Nummer zurück */
  act(o){const n=++this.actN;if(o.move)this.mvN=n;this.pend.push(Object.assign({n,t:this.now()},o));return n;}
  canPredict(){return !HOST_SUPER[this.me.type];}
  /* Kann sie gerade nicht angreifen? (wie World.busy) */
  busy(u){return !!u.dash||u.stun||u.hen||u.ghost||u.scared;}
  /* Eigenen Schuss, Super (sup) oder Trick (sup='K') sofort zeigen. Gibt Ereignisse für die Effekte zurück */
  predict(n,a,x,y,sup){
    const s=this.sim,me=this.me,ep=me.ep,p=this.pend.find(q=>q.n===n)||{},was=OWN_ON.map(f=>me[f]),am=me.ammo;s.events.length=0;s.time=this.time;if(sup){me.x=Math.round(me.x);me.y=Math.round(me.y);}   // genau die Stelle, die der Gastgeber bekommt
    s.withShot({n,id:me.id},()=>sup==='K'?s.trickShot(me,a,x,y):sup?s.superShot(me,a,x,y):s.fireShot(me,a,x,y));
    if(me.dash&&typeof me.dash==='object'){me.ld=me.dash.fly?me.dash:{vx:me.dash.vx,vy:me.dash.vy,t:me.dash.t};me.dash=true;me.ox=me.oy=0;}
    if(me.ep!==ep){p.move=true;me.moved=true;this.mvN=n;}
    p.on=OWN_ON.filter((f,i)=>me[f]&&!was[i]);if(me.ammo>am)p.full=me.ammo;   // unsichtbar, schnell, eingefroren …: gilt hier schon, bevor es der Gastgeber meldet
    s.zones.length=s.pickups.length=0;this.keep();
    return s.events.splice(0).map(e=>{e.o=0;return e;});
  }
  /* Wo die eigene Figur steht, 30-mal je Sekunde an den Gastgeber. fe und mvN sagen ihm, worauf sich die Stelle bezieht (World.applyRemote).
     Mitten im eigenen Sprung (ld) gilt sie gar nicht: Käme sie an, wenn er dort schon gelandet ist, zöge sie ihn noch einmal zurück */
  moveMsg(q){const m=this.me;return{t:'i',q,x:Math.round(m.x),y:Math.round(m.y),a:Math.round(m.ang*100),ep:m.ep,mx:+m.ctrl.mx.toFixed(2),my:+m.ctrl.my.toFixed(2),fe:m.fe,n:this.mvN+(m.ld?1:0)};}
  /* q in den beiden nächsten: Nummer der letzten verschickten Bewegung */
  spotMsg(k,q){return{t:'J',n:this.goSpot(k),k,fe:this.me.fe,q};}
  /* Super auslösen und, wenn es geht, sofort zeigen: m für den Gastgeber, ev für die Effekte. mv: Er hat die Figur auf diesem Bildschirm schon woandershin gebracht */
  castSuper(a,x,y,carry,q){
    const me=this.me,n=this.act(carry?{sup:1,kick:1}:{sup:1}),m={t:'S',n,a,x:Math.round(x),y:Math.round(y),px:Math.round(me.x),py:Math.round(me.y),d:this.delay,fe:me.fe,q};let ev=[];
    me.sup=0;if(carry)this.predictKick(a,true);else if(this.canPredict())ev=this.predict(n,a,m.x,m.y,true);
    m.mv=this.mvN===n?1:0;return{m,ev};
  }
  /* Trick auslösen und sofort zeigen (trick.js). null = geht gerade nicht. carry: Bei einem Sprung lässt er den Ball fallen */
  castTrick(carry,q){
    const me=this.me,s=this.sim,K=AC.TRICKS[me.type];s.time=this.time;s.over=this.over;if(!s.trickReady(me))return null;
    const a=+s.trickDir(me).toFixed(3);me.x=Math.round(me.x);me.y=Math.round(me.y);const g=s.trickGoal(me,a);if(!g)return null;
    const drop=carry&&(K.go||K.drop),n=this.act({trick:1,kick:drop?1:0}),m={t:'K',n,a,x:Math.round(g.x),y:Math.round(g.y),px:me.x,py:me.y,d:this.delay,fe:me.fe,q};
    if(drop){const B=this.ball;B.c=0;B.tx=me.x;B.ty=me.y;B.vx=B.vy=0;B.jump=true;}
    const ev=this.predict(n,a,m.x,m.y,'K');me.trT=this.time+K.cd*this.ru.trick;m.mv=this.mvN===n?1:0;return{m,ev};
  }
  /* Eigener Sprung mit einem Pilz oder Schritt durch ein Mondtor: sofort zeigen. Gibt die Nummer der Aktion für den Gastgeber zurück */
  ev(k,o){o.k=k;o.own=1;this.out.push(o);}
  goSpot(k){
    const me=this.me,n=this.act({move:true});this.useSpot(me,k);me.moved=true;me.ox=me.oy=0;
    if(me.air){me.ld=me.dash;me.dash=true;}
    return n;
  }
  predictKick(a,power){
    const me=this.me,B=this.ball,sp=power?AC.BALL.power:AC.BALL.kick;let x=me.x+Math.cos(a)*18,y=me.y+Math.sin(a)*18;if(this.ballSolid(x,y)){x=me.x;y=me.y;}
    B.c=0;B.tx=x;B.ty=y;B.vx=Math.cos(a)*sp;B.vy=Math.sin(a)*sp;B.jump=true;
  }
  keep(){
    const t=this.now(),s=this.sim;
    for(const b of s.bullets)this.pred.set(b.tag,{b,t,seen:0,end:false});s.bullets.length=0;
    for(const l of s.lobs)this.predL.set(l.tag,{b:l,t,seen:0,end:false});s.lobs.length=0;
  }

  /* ---------- Schnappschuss übernehmen ---------- */
  apply(s){
    const now=this.now();
    if(s.rt<=this.lastRt)return false;   // von einem neueren überholt
    this.lastRt=s.rt;this.lastAt=now;this.snapN++;this.clock.got(s.rt,now);
    const base=clamp(this.clock.head(now)-s.rt,0,400);   // so alt ist dieser Schnappschuss verglichen mit dem schnellsten
    this.time=s.tm+base/1000;this.score=s.sc;this.countdown=s.cd?{team:s.cd[0],left:s.cd[1]/10}:null;this.timeLeft=s.tl/10;
    this.pend=this.pend.filter(p=>now-p.t<2500);
    if(s.bo&&this.boss)this.setBoss(s.bo,base);
    for(const a of s.u){const o=this.byId.get(a[0]);if(!o)continue;const f=a[9],was=o.alive;
      o.hp=a[4];o.maxHp=a[5];o.ammo=a[6]/20;o.sup=a[7]/100;o.cubes=a[8];o.alive=!!(f&1);o.dash=!!(f&2);o.stun=!!(f&4);o.slow=!!(f&8);o.burning=!!(f&16);
      o.inBush=!!(f&32);o.reveal=!!(f&64);o.shield=!!(f&128);if(f&256)o.flash=.09;o.invis=!!(f&512);o.haste=!!(f&1024);o.guard=!!(f&2048);o.away=!!(f&4096);o.rub=!!(f&16384);o.ice=!!(f&32768);o.trail=!!(f&65536);
      o.ghost=!!(f&131072);o.scared=!!(f&262144);o.hen=!!(f&524288);o.big=!!(f&1048576);o.tiny=!!(f&2097152);o.dig=o===this.me?!!(o.ld&&o.ld.dig):!!(f&4194304);
      o.gems=a[10];o.bounty=a[11];o.kills=a[13];o.respawnIn=a[14]/10;o.rank=a[15]||0;
      if(o===this.me)this.applyMe(o,a,was);else if(o.npc===2)this.moveBoss(o,a,s.rt,base);else this.applyUnit(o,a,s.rt,was);
    }
    if(this.boss){const here=new Set(s.u.map(a=>a[0]));for(const o of this.units)if(o.npc===1&&!here.has(o.id))o.alive=false;}   // Kiesel, die gerade nicht mitspielen, schickt der Gastgeber nicht mit
    this.setBullets(s.b,base);this.setLobs(s.l,base);this.setZones(s.z,base);this.setPickups(s.p);
    this.turrets=s.tr.map(t=>({id:t[0],x:t[1],y:t[2],ang:t[3]/100,hp:t[4],maxHp:t[5],team:t[6],r:18}));this.sim.turrets=this.turrets;
    if(s.hd&&this.hold){const h=this.hold,a=s.hd;h.x=a[0];h.y=a[1];h.own=a[2];h.cont=!!a[3];h.next=!!a[4];h.nx=a[5];h.ny=a[6];h.left=a[7]/10;h.p=[a[8]/10,a[9]/10];}
    if(s.bl&&this.ball&&!this.pend.some(p=>p.kick)){const B=this.ball;B.c=s.bl[2];B.jump=true;
      if(!B.c){const q={x:s.bl[0],y:s.bl[1],vx:s.bl[3],vy:s.bl[4]};for(let d=(base+this.lead)/1000;d>0;d-=1/60)this.rollBall(q,Math.min(d,1/60));B.tx=q.x;B.ty=q.y;B.vx=q.vx;B.vy=q.vy;}}
    return true;
  }
  /* Kachel-Änderungen kommen getrennt und immer zuverlässig */
  tiles(tc){if(tc&&tc.length){for(const[i,v]of tc)this.map[i]=v;this.dirty=true;}}
  applyMe(o,a,was){
    const sq=a[16]||0;this.pend=this.pend.filter(p=>p.n>sq);
    const full=this.pend.find(p=>p.full);o.ammo=Math.max(0,(full?full.full:o.ammo)-this.pend.filter(p=>p.ammo&&(!full||p.n>full.n)).length);
    if(this.pend.some(p=>p.sup))o.sup=0;for(const p of this.pend)if(p.on)for(const f of p.on)o[f]=true;
    if(!this.pend.some(p=>p.trick))o.trT=this.time+(a[18]||0)/10;
    const hostDash=o.dash;
    if(!o.alive||!was||o.scared||(a[9]&4&&!o.ice)){this.take(o,a);if(!o.alive)o.hist=null;return;}   // im Eisblock steht er schon richtig. Erschreckt: Der Gastgeber lässt ihn davonrennen, da gilt auch ein eigener Sprung nicht mehr
    if(o.ld){o.dash=true;return;}                                          // eigener Sprung läuft noch
    if(this.pend.some(p=>p.move)||(o.moved&&hostDash)){o.dash=false;return;}   // Gastgeber hinkt noch hinterher
    o.moved=o.air=false;if(hostDash||(a[17]===undefined?a[12]!==o.ep||dist(o.x,o.y,a[1],a[2])>170:a[17]!==o.fe))this.take(o,a);   // ohne a[17]: Gastgeber vor v3.12
  }
  /* Position des Gastgebers übernehmen. ox/oy gleichen kleine Sprünge in der Anzeige aus */
  take(o,a){
    const dx=o.x-a[1],dy=o.y-a[2];o.ld=null;o.moved=false;o.air=o.alive&&!!(a[9]&8192);o.x=a[1];o.y=a[2];o.ep=a[12];o.fe=a[17];if(o.alive&&!o.air)this.tread(o);
    if(o.alive&&Math.hypot(dx,dy)<130){o.ox=(o.ox||0)+dx;o.oy=(o.oy||0)+dy;}else o.ox=o.oy=0;
  }
  applyUnit(o,a,rt,was){
    const h=o.h,t=this.clock.t,p0=h.length&&was&&o.alive?this.sample(h,t,o):null;
    if(!was&&o.alive)h.length=0;
    h.push([rt,a[1],a[2],a[3]/100,!!(a[9]&8192)]);if(h.length>24)h.shift();   // das fünfte: fliegt gerade mit einem Sprungpilz
    o.ep=a[12];
    if(p0){const p1=this.sample(h,t,o),dx=p0[0]-p1[0],dy=p0[1]-p1[1];if(Math.hypot(dx,dy)<130){o.ex+=dx;o.ey+=dy;}else o.ex=o.ey=0;}   // nach einer Lücke geschätzt und danebengelegen: weich zurück
    else o.ex=o.ey=0;
  }
  /* Ort, Blickrichtung und „in der Luft“ zur Zeit t: zwischen zwei Schnappschüssen, bei Lücken höchstens 130 ms weiter geradeaus */
  sample(h,t,o){
    const n=h.length,l=h[n-1];
    if(t>=l[0]||n===1){const p=h[n-2],d=Math.min(Math.max(0,t-l[0]),130);if(!p||!d||dist(p[1],p[2],l[1],l[2])>150)return[l[1],l[2],l[3],l[4]];
      const k=d/Math.max(16,l[0]-p[0]),q={x:l[1]+(l[1]-p[1])*k,y:l[2]+(l[2]-p[2])*k,r:o.r};if(!l[4])this.collide(q);return[q.x,q.y,l[3],l[4]];}
    for(let i=n-1;i>0;i--){const a=h[i-1],b=h[i];if(t<a[0])continue;
      if(dist(a[1],a[2],b[1],b[2])>150)return[a[1],a[2],a[3],a[4]];             // Teleport: nicht dazwischen herumrutschen
      const k=(t-a[0])/(b[0]-a[0]),da=Math.atan2(Math.sin(b[3]-a[3]),Math.cos(b[3]-a[3]));return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+da*k,b[4]];}
    return[h[0][1],h[0][2],h[0][3],h[0][4]];
  }
  setBullets(list,base){
    const me=this.me,s=this.sim,seen=new Set();
    for(const a of list){
      const id=a[0],p=a[8]===this.meId&&this.pred.get(a[9]);
      if(p){p.seen=this.snapN;if(!p.end||a[6]<p.b.dist+50)continue;}       // eigene Kugel wird schon gezeigt (außer die Vorhersage lag daneben)
      seen.add(id);let b=this.fly.get(id);const neu=!b,st=AC.STYLES[a[3]]||'pellet';
      if(b&&b.team!==a[4]){b.team=b.owner.team=a[4];b.ot=0;b.sx=a[1];b.sy=a[2];}   // von einer Gummihaut abgeprallt: gehört jetzt den anderen
      if(neu){b=Object.assign({id,style:st,team:a[4],owner:{id:0,team:a[4]},dmg:0,hit:new Set(),r:7,ox:0,oy:0,ot:CATCH,sx:a[1],sy:a[2]},AC.STYLE_SIM[st]);b.r0=b.r;this.fly.set(id,b);}
      const an=a[5]/1000,sp=AC.STYLE_SPEED[st]||900;
      b.x=a[1];b.y=a[2];b.vx=Math.cos(an)*sp;b.vy=Math.sin(an)*sp;b.dist=Math.abs(a[6]);b.max=a[7];b.dead=false;b.hit.clear();if(b.bounce!==undefined||this.ru.bounce&&s.springy(b))b.bounce=4;
      b.wob=a[10]||0;if(b.wob){b.arc=a[11];b.ph=a[12]/100;const o=s.curve(b);b.bx=b.x+b.vy/sp*o;b.by=b.y-b.vx/sp*o;}   // fliegt eine Kurve: bx,by ist die gerade Bahn darunter
      if(st==='hook')b.owner=this.byId.get(a[8])||b.owner;   // das Seil führt zu seiner Hand
      if(b.back!==undefined){const o=this.byId.get(a[8]);b.back=o?AC.STYLE_SIM[st].back:0;b.ret=b.wall=!!o&&a[6]<0;if(o)Object.assign(b.owner,{x:o.x,y:o.y,alive:o.alive});}   // Bumerang: kehrt zu seinem Werfer zurück
      for(let d=(base+(a[4]===me.team?0:this.lead))/1000;d>0&&!b.dead;d-=1/60)s.stepBullet(b,Math.min(d,1/60),null);   // so kleine Schritte wie beim Gastgeber, sonst kämen Bumerang und Blasen woanders heraus
      if(b.hid){if(b.dead)continue;b.hid=false;b.ox=b.oy=b.ot=0;b.sx=b.x;b.sy=b.y;continue;}
      b.ox=b.sx-b.x;b.oy=b.sy-b.y;if(!neu&&b.ot<.08)b.ot=.08;if(Math.hypot(b.ox,b.oy)>260)b.ox=b.oy=0;
    }
    for(const[id,b]of this.fly)if(!seen.has(id)&&!(b.dead&&!b.hid&&b.ot>0))this.fly.delete(id);
    for(const p of this.pred.values())if(p.seen&&p.seen!==this.snapN)p.end=true;   // beim Gastgeber schon eingeschlagen
    s.events.length=0;
  }
  setLobs(list,base){
    const seen=new Set();
    for(const a of list){
      const id=a[0],p=a[10]===this.meId&&this.predL.get(a[11]);if(p){p.seen=this.snapN;continue;}
      seen.add(id);let l=this.flyL.get(id);const k0=a[5]/a[6],lead=a[9]===this.me.team?0:this.lead,neu=!l;
      if(neu){l={id,x0:a[1],y0:a[2],x1:a[3],y1:a[4],kind:AC.LOB_KINDS[a[7]],rad:a[8],team:a[9],k:k0};this.flyL.set(id,l);l.ot=CATCH;}
      l.dur=a[6]/100;l.t=a[5]/100+(base+lead)/1000;l.ok=l.k-l.t/l.dur;if(!neu&&l.ot<.08)l.ot=.08;
    }
    for(const id of this.flyL.keys())if(!seen.has(id))this.flyL.delete(id);
    for(const p of this.predL.values())if(p.seen&&p.seen!==this.snapN)p.end=true;
  }
  setZones(list,base){
    const old=new Map(this.zones.map(z=>[z.id,z]));
    this.zones=list.map(a=>{const z=old.get(a[0])||{id:a[0],x:a[1],y:a[2]};z.vx=a[7];z.vy=a[8];z.tx=a[1]+a[7]*base/1000;z.ty=a[2]+a[8]*base/1000;z.r=a[3];z.kind=AC.ZONE_KINDS[a[4]];z.f=a[5]/100;z.team=a[6];z.own=a[9]||0;return z;});
  }
  setPickups(list){
    const old=new Map(this.pickups.map(p=>[p.id,p]));
    this.pickups=list.map(a=>{const p=old.get(a[0])||{id:a[0],x:a[1],y:a[2],t:1};p.tx=a[1];p.ty=a[2];p.kind=['cube','gem','heal'][a[3]]||'cube';return p;});
  }

  /* ---------- jedes Bild ---------- */
  tick(dt){
    const now=this.now(),me=this.me,s=this.sim;
    this.time+=dt;if(this.timeLeft>0)this.timeLeft-=dt;if(this.countdown)this.countdown.left=Math.max(0,this.countdown.left-dt);if(this.hold)this.hold.left-=dt;
    this.clock.tick(dt,now);const t=this.clock.t,fade=Math.exp(-dt*12);
    for(const o of this.units){o.flash=Math.max(0,o.flash-dt);if(o===me||!o.h.length)continue;
      const p=this.sample(o.h,t,o),ox=o.x,oy=o.y;o.ex*=fade;o.ey*=fade;o.x=p[0]+o.ex;o.y=p[1]+o.ey;o.ang=p[2];o.air=o.alive&&p[3];
      if(dt>0){o.vx=(o.x-ox)/dt;o.vy=(o.y-oy)/dt;if(Math.hypot(o.vx,o.vy)>40)o.walk+=dt*14;}}
    // eigene Salven (z. B. Flora, Rex) laufen weiter
    s.time+=dt;for(let i=s.sched.length-1;i>=0;i--){const q=s.sched[i];if(s.time<q.at)continue;s.sched.splice(i,1);if(me.alive&&!me.stun){s.ctx=q.c||null;q.fn();s.ctx=null;}}
    this.keep();
    const out=[],show=(b,x,y)=>out.push({x,y,style:b.style,team:b.team,ang:Math.atan2(b.vy,b.vx),f:Math.min(1,b.dist/b.max),d:b.dist,owner:b.owner});
    for(const b of this.fly.values()){
      if(!b.dead)s.stepBullet(b,dt,null);
      if(b.ot>0){const k=Math.max(0,1-dt/b.ot);b.ox*=k;b.oy*=k;b.ot-=dt;}else b.ox=b.oy=0;
      b.sx=b.x+b.ox;b.sy=b.y+b.oy;if(b.dead&&b.ot<=0)b.hid=true;if(!b.hid)show(b,b.sx,b.sy);
    }
    for(const[tag,p]of this.pred){
      if(now-p.t>2600){this.pred.delete(tag);continue;}
      if(!p.end){if(!p.fresh)p.fresh=true;else s.stepBullet(p.b,dt,null);if(p.b.dead||(!p.seen&&now-p.t>this.rtt+this.clock.buf+400))p.end=true;else show(p.b,p.b.x,p.b.y);}
    }
    this.bullets=out;
    const lobs=[];
    for(const l of this.flyL.values()){l.t+=dt;if(l.ot>0){l.ok*=Math.max(0,1-dt/l.ot);l.ot-=dt;}else l.ok=0;l.k=clamp(l.t/l.dur+l.ok,0,1);lobs.push(l);}
    for(const[tag,p]of this.predL){const l=p.b;if(now-p.t>2600){this.predL.delete(tag);continue;}
      l.t+=dt;l.k=Math.min(1,l.t/l.dur);if(!p.seen&&now-p.t>this.rtt+this.clock.buf+400)p.end=true;if(!p.end)lobs.push(l);}
    this.lobs=lobs;s.events.length=0;
    for(const z of this.zones){const o=z.own&&this.byId.get(z.own);if(o){z.x=o.x+(o.ox||0);z.y=o.y+(o.oy||0);continue;}z.tx+=z.vx*dt;z.ty+=z.vy*dt;const k=Math.min(1,dt*18);z.x+=(z.tx-z.x)*k;z.y+=(z.ty-z.y)*k;}
    for(const p of this.pickups){const k=Math.min(1,dt*15);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;}
    if(this.ball)this.tickBall(dt);
    if(this.boss)this.tickBoss(dt);
  }
  /* ---------- Bosskampf ---------- */
  /* Zustand (bossSnap in boss.js) mit der Uhr des Gastgebers, um die Leitungszeit vorgestellt: Füllt sich die Warnfläche hier, schlägt er in dem Moment zu, in dem die eigene Bewegung dort ankommt */
  setBoss(a,base){
    const B=this.boss,rennt=B.st==='dash';B.st=BOSS.states[a[0]]||'walk';B.ph=a[1];B.dur=a[3]/100;B.t=a[2]/100+(base+this.lead)/1000;if(rennt&&B.st==='charge'&&B.t>B.dur-.12)B.t=B.dur;   // er rennt hier schon: wegen ein paar Tausendstel nicht noch einmal ausholen
    B.ang=a[4]/1000;B.cnt=a[5];B.sx=a[6];B.sy=a[7];
    for(const u of this.units)u.rev=0;for(const[id,p]of a[8]){const u=this.byId.get(id);if(u)u.rev=p/100;}
  }
  bossDash(){const B=this.boss,C=BOSS.charge;B.t=Math.max(0,B.t-B.dur);B.st='dash';B.dur=C.len/C.v;B.vx=Math.cos(B.ang)*C.v;B.vy=Math.sin(B.ang)*C.v;}
  moveBoss(o,a,rt,base){
    const B=this.boss,x=o.x,y=o.y,dt=(rt-B.rt)/1000,lead=(base+this.lead)/1000,C=BOSS.charge;let go=lead;B.vx=B.vy=0;
    if(B.st==='charge'&&B.t>=B.dur){this.bossDash();go=B.t;}                               // beim Gastgeber rennt er gleich los
    else if(B.st==='dash'){B.vx=Math.cos(B.ang)*C.v;B.vy=Math.sin(B.ang)*C.v;go=Math.max(0,Math.min(lead,B.dur-(B.t-lead)));}
    else if(B.st==='walk'&&dt>0&&dt<.3){const k=Math.min(1,190/(Math.hypot(a[1]-B.hx,a[2]-B.hy)/dt||1));B.vx=(a[1]-B.hx)/dt*k;B.vy=(a[2]-B.hy)/dt*k;}
    B.hx=B.tx=a[1];B.hy=B.ty=a[2];const neu=!B.rt;B.rt=rt;for(let t=go;t>0;t-=1/60)this.bossGo(Math.min(t,1/60));
    B.ex=x-B.tx;B.ey=y-B.ty;if(neu||Math.hypot(B.ex,B.ey)>260)B.ex=B.ey=0;B.look=a[3]/100;
    o.x=B.tx+B.ex;o.y=B.ty+B.ey;
  }
  bossGo(dt){
    const B=this.boss;if(!B.vx&&!B.vy)return;const q={x:B.tx+B.vx*dt,y:B.ty+B.vy*dt,r:B.u.r};this.collide(q);
    if(B.st==='dash'&&Math.hypot(q.x-B.tx,q.y-B.ty)<BOSS.charge.v*dt*.45)B.vx=B.vy=0;      // Mauer: Er bleibt stehen, bis der Gastgeber „betäubt“ meldet
    B.tx=q.x;B.ty=q.y;
  }
  tickBoss(dt){
    const B=this.boss,o=B.u;if(!B.rt||dt<=0)return;B.t+=dt;if(!o.alive)return;
    if(B.st==='charge'&&B.t>=B.dur)this.bossDash();else if(B.st==='dash'&&B.t>=B.dur)B.vx=B.vy=0;
    this.bossGo(dt);const k=Math.exp(-dt*12),x=o.x,y=o.y;B.ex*=k;B.ey*=k;o.x=B.tx+B.ex;o.y=B.ty+B.ey;o.vx=(o.x-x)/dt;o.vy=(o.y-y)/dt;
    if(Math.hypot(o.vx,o.vy)>25)o.walk+=dt*(B.st==='dash'?20:7);
    const a=B.st==='charge'||B.st==='dash'?B.ang:B.look;o.ang+=Math.atan2(Math.sin(a-o.ang),Math.cos(a-o.ang))*Math.min(1,dt*14);
  }
  tickBall(dt){
    const B=this.ball,c=B.c?this.byId.get(B.c):null;let x,y;
    if(c){x=c.x+Math.cos(c.ang)*18;y=c.y+Math.sin(c.ang)*18;if(this.ballSolid(x,y)){x=c.x;y=c.y;}B.vx=B.vy=0;}
    else{const q={x:B.tx,y:B.ty,vx:B.vx,vy:B.vy};this.rollBall(q,dt);x=B.tx=q.x;y=B.ty=q.y;B.vx=q.vx;B.vy=q.vy;}
    if(B.jump||c!==B.lc){B.jump=false;B.lc=c;B.ox=B.x-x;B.oy=B.y-y;if(Math.hypot(B.ox,B.oy)>240)B.ox=B.oy=0;}
    const k=Math.exp(-dt*14);B.ox*=k;B.oy*=k;B.x=x+B.ox;B.y=y+B.oy;
  }
  /* Eigene Figur bewegen. Gibt true zurück, wenn sie gerade frei laufen und zielen kann */
  stepMe(mx,my,dt){
    const me=this.me;if(me.ox||me.oy){const k=Math.exp(-dt*14);me.ox*=k;me.oy*=k;}if(me.type==='volt'&&me.alive)this.trickPath(me);
    if(!me.alive||me.stun){me.vx=me.vy=0;return false;}
    if(me.ld&&me.ld.fly){const d=me.ld;if(AC.flyStep(d,me,dt)){me.ld=null;me.dash=me.air=me.dig=false;me.vx=me.vy=0;me.ep++;this.tread(me);this.collide(me);this.ev(d.dig?'emerge':'land',{id:me.id,x:me.x,y:me.y,r:120});}return false;}
    if(me.ld){const d=me.ld;this.shove(me,d.vx*dt,d.vy*dt);me.walk+=dt*30;d.t-=dt;if(d.t<=0){me.ld=null;me.dash=false;me.ep++;}return false;}
    if(me.dash)return false;
    me.ctrl.mx=mx;me.ctrl.my=my;this.moveUnit(me,mx,my,dt);me.inBush=this.tileAt(me.x,me.y)===2||this.inSmoke(me);return true;
  }
}
for(const k of['tile','tileAt','visibleTo','inSmoke','safeHalf','collide','tread','shove','moveUnit','ballSolid','rollBall','bossBlock','slide','spotOf','spotOpen','useSpot','trickPath','trickBack','trickGoal','trickDir','freeSpot'])ClientView.prototype[k]=W[k];
AC.ClientView=ClientView;AC.NetClock=NetClock;
})();
