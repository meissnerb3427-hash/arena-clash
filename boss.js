/* Arena Clash – Bosskampf: Karte, König Groll (Zustände und Angriffe), seine Kiesel und das Wiederbeleben. Ergänzt AC.World (world.js), Werte in AC.BOSS (data.js).
   Kein DOM, läuft auch in Node. Der Gastgeber rechnet, Gäste bekommen den Zustand über snap().bo.

   Zustände: intro → walk → (stomp | charge → dash | rain | ring | call) → rest → walk …, dazwischen rage (neue Phase) und stun (gegen eine Mauer gerannt).
   Jeder Angriff hat eine Vorwarnzeit (dur), in der die Gefahr am Boden zu sehen ist. Erst danach macht er Schaden. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC;
const T=AC.T,BR=AC.BRAWLERS,BOSS=AC.BOSS,clamp=AC.clamp,dist=AC.dist,R=Math.random,TAU=Math.PI*2;
const solid=AC.solidMove;
const ST={};BOSS.states.forEach((s,i)=>ST[s]=i);
const turn=(a,b,m)=>a+clamp(Math.atan2(Math.sin(b-a),Math.cos(b-a)),-m,m);   // Winkel a höchstens um m Richtung b drehen

Object.assign(AC.World.prototype,{
  /* ---------- Aufbau ---------- */
  genBoss(){
    const M=BOSS.maps[Math.floor(R()*BOSS.maps.length)],pt=([x,y])=>({x:x*T+T/2,y:y*T+T/2});
    this.MW=M[0].length;this.MH=M.length;this.map=new Uint8Array(this.MW*this.MH);M.forEach((r,j)=>[...r].forEach((c,i)=>this.map[j*this.MW+i]='.#bw'.indexOf(c)));
    this.spawns=[BOSS.spawns.map(pt),[]];this.boxHp=new Map();
  },
  addBoss(){
    const K=this.bk=AC.bossSkill(this.lvl),n=this.units.reduce((s,u)=>s+(u.isBot?BOSS.botW:1),0),x=BOSS.start[0]*T+T/2,y=BOSS.start[1]*T+T/2;
    // Ab dem vierten Spieler wird er schneller und stärker, und Retten dauert länger: Viele Freunde heben sich sonst ständig gegenseitig auf
    const M=BOSS.more,q=Math.max(0,this.units.length-3);K.dmg*=1+M.dmg*q;K.pause*=1-M.pause*q;K.rocks+=M.rocks*q;K.kids+=M.kids*q;K.revive=BOSS.revive+M.revive*q;K.down=BOSS.down+M.down*q;
    const mk=type=>{const u=this.mkUnit({name:BR[type].name,brawler:type,team:1,isBot:true},x,y);u.spawn={x,y};this.units.push(u);return u;};
    const u=mk('groll');u.hp=u.maxHp=Math.round(K.hp*(BOSS.solo+(1-BOSS.solo)*n/BOSS.team)/100)*100;u.shieldUntil=1e9;
    // Kiesel stehen von Anfang an in der Liste (Gäste kennen nur die Figuren vom Start) und warten, bis er sie ruft
    for(let i=0;i<BOSS.kids;i++){const k=mk('kiesel');k.alive=false;k.hp=0;}
    this.boss={u,st:'intro',t:0,dur:BOSS.intro,ph:0,ang:Math.PI/2,n:0,last:'',tgt:null,tgtT:0,lost:0,lx:x,ly:y+200,sx:x,sy:y,cnt:0,wave:0,callT:0,slowT:0,rage:false};
  },

  /* ---------- Boss: Gemeinsames ---------- */
  bossSet(st,dur,o){const B=this.boss;Object.assign(B,{st,t:0,dur},o);if(B.log)B.log.push([+this.time.toFixed(2),st]);},
  /* Der Boss ist ein Hindernis: Man läuft um ihn herum, nicht durch ihn hindurch (gilt auch in der Ansicht eines Gastes) */
  bossBlock(u){
    const b=this.boss.u;if(!b||!b.alive||BR[u.type].npc)return;
    const m=b.r+u.r*.55,dx=u.x-b.x,dy=u.y-b.y,d=Math.hypot(dx,dy);if(d<m&&d>.01){u.x=b.x+dx/d*m;u.y=b.y+dy/d*m;}
  },
  /* Schaden am Boss: betäubt nimmt er mehr. Ein Treffer überspringt keine Phase, bis er wütend geworden ist, zählt nichts mehr */
  bossHurt(u,dmg){
    const B=this.boss;if(B.rage)return 0;if(B.st==='stun')dmg*=BOSS.stunBonus;dmg=Math.round(dmg);
    const th=BOSS.phases[B.ph];if(th!==undefined&&u.hp-dmg<=u.maxHp*th){B.rage=true;return Math.max(1,Math.round(u.hp-u.maxHp*th));}
    return dmg;
  },
  /* Mauern und Kakteen in diesem Umkreis zerbröseln (nicht die Randmauer) */
  crush(x,y,r){
    const n=Math.ceil(r/T)+1,cx=Math.floor(x/T),cy=Math.floor(y/T);let hit=0;
    for(let dx=-n;dx<=n;dx++)for(let dy=-n;dy<=n;dy++){const tx=cx+dx,ty=cy+dy;if(tx<0||ty<0||tx>=this.MW||ty>=this.MH||this.isBorder(tx,ty))continue;
      const i=ty*this.MW+tx,v=this.map[i];if(v!==1&&v!==5)continue;
      const px=clamp(x,tx*T,tx*T+T),py=clamp(y,ty*T,ty*T+T);if(dist(x,y,px,py)>r)continue;
      this.setTile(i,0);hit++;this.ev('rubble',{x:tx*T+T/2,y:ty*T+T/2});}
    return hit;
  },
  heroes(){return this.units.filter(u=>u.team===0&&u.alive);},
  kidsAlive(){let n=0;for(const u of this.units)if(u.npc===1&&u.alive)n++;return n;},

  /* ---------- Boss: Wege. Er ist breit: Eine Kachel ist für ihn nur frei, wenn auch alle acht Nachbarn frei sind ---------- */
  bigFree(){
    if(this._big&&this._big.ver===this.mapVer)return this._big.f;
    const W=this.MW,H=this.MH,f=new Uint8Array(W*H);
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){let ok=1;for(let dx=-1;dx<=1&&ok;dx++)for(let dy=-1;dy<=1;dy++)if(solid(this.map[(y+dy)*W+x+dx])){ok=0;break;}f[y*W+x]=ok;}
    this._big={ver:this.mapVer,f};return f;
  },
  /* Entfernung zum Ziel für jede für ihn freie Kachel. Steht das Ziel in einer Ecke, zählen die freien Kacheln ringsum */
  bigFlow(gx,gy){
    const W=this.MW,H=this.MH,key='b'+(gy*W+gx),c=this.flowCache.get(key);if(c&&c.ver===this.mapVer)return c.d;
    const f=this.bigFree(),d=new Int16Array(W*H).fill(-1);let q=[];
    for(let r=0;r<=4&&!q.length;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){const x=gx+dx,y=gy+dy;if(x<0||y<0||x>=W||y>=H||!f[y*W+x]||d[y*W+x]>=0)continue;d[y*W+x]=0;q.push(y*W+x);}
    while(q.length){const nq=[];for(const i of q)for(const j of[i-1,i+1,i-W,i+W])if(f[j]&&d[j]<0){d[j]=d[i]+1;nq.push(j);}q=nq;}
    if(this.flowCache.size>40)this.flowCache.clear();this.flowCache.set(key,{d,ver:this.mapVer,t:this.time});return d;
  },
  /* Passt er auf gerader Strecke von a nach b durch? */
  bigLine(ax,ay,bx,by,r){
    const d=dist(ax,ay,bx,by),n=Math.ceil(d/22),nx=d?-(by-ay)/d*r:0,ny=d?(bx-ax)/d*r:0;
    for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n;for(const k of[-1,-.5,0,.5,1])if(solid(this.tileAt(x+nx*k,y+ny*k)))return false;}
    return true;
  },
  bossSteer(u,gx,gy){
    const way=(x,y)=>{const dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy)||1;return[dx/d,dy/d];};
    const d=dist(u.x,u.y,gx,gy),k=Math.max(0,d-BOSS.keep)/(d||1);   // er muss nur in die Nähe
    if(this.bigLine(u.x,u.y,u.x+(gx-u.x)*k,u.y+(gy-u.y)*k,u.r))return way(gx,gy);
    const W=this.MW,f=this.bigFlow(clamp(Math.floor(gx/T),0,W-1),clamp(Math.floor(gy/T),0,this.MH-1)),tx=Math.floor(u.x/T),ty=Math.floor(u.y/T);
    let best=null,bd=1e9;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const v=f[(ty+dy)*W+tx+dx];if(v>=0&&v+(dx&&dy?.4:0)<bd){bd=v+(dx&&dy?.4:0);best=[tx+dx,ty+dy];}}
    return best?way(best[0]*T+T/2,best[1]*T+T/2):way(gx,gy);
  },
  bossMove(u,gx,gy,dt){
    const B=this.boss,sp=this.bk.speed*(1+.12*B.ph)*(u.slow?.8:1),[dx,dy]=this.bossSteer(u,gx,gy),x=u.x,y=u.y;
    u.vx=dx*sp;u.vy=dy*sp;u.x+=u.vx*dt;u.y+=u.vy*dt;this.collide(u);u.walk+=dt*7;u.ang=turn(u.ang,Math.atan2(dy,dx),dt*5);
    // Festgefahren (z. B. an einer Kaktuswand): Er stampft sich den Weg frei
    B.slowT=dist(x,y,u.x,u.y)<sp*dt*.3?B.slowT+dt:Math.max(0,B.slowT-dt*2);
    if(B.slowT>.9){B.slowT=0;B.free=true;this.bossStart(u,'stomp',null);}
  },

  /* ---------- Boss: Verhalten ---------- */
  npcBot(u,dt){if(u.npc===2)this.bossBot(u,dt);else this.kidBot(u,dt);},
  /* Ziel: meist der Nächste, manchmal ein anderer, damit niemand die ganze Zeit Ruhe hat. Wer im Busch verschwindet, wird kurz am letzten Ort gesucht, dann „riecht“ er ihn */
  bossTarget(u,dt){
    const B=this.boss,o=B.tgt,ok=o&&o.alive&&this.visibleTo(o,u);B.tgtT-=dt;B.lost=ok?0:B.lost+dt;
    if(!ok||B.tgtT<=0){
      const l=this.heroes().filter(p=>B.lost>1.6||this.visibleTo(p,u)).sort((a,b)=>dist(a.x,a.y,u.x,u.y)-dist(b.x,b.y,u.x,u.y));
      B.tgt=l.length?(l.length===1||R()<.65?l[0]:l[1+Math.floor(R()*(l.length-1))]):null;if(B.tgt)B.tgtT=3+R()*2.5;
    }
    if(B.tgt){B.lx=B.tgt.x;B.ly=B.tgt.y;}
    return B.tgt;
  },
  /* Nächsten Angriff aussuchen: passend zur Entfernung, möglichst nicht zweimal derselbe hintereinander */
  bossPick(u,o){
    const B=this.boss,d=dist(u.x,u.y,o.x,o.y),near=this.heroes().filter(p=>dist(p.x,p.y,u.x,u.y)<BOSS.stomp.r+p.r).length,l=[['rain',d>300?3:1.6]];
    if(near)l.push(['stomp',3+near*1.5]);
    const cx=(o.x-u.x)/(d||1),cy=(o.y-u.y)/(d||1);
    if(d>170&&d<BOSS.charge.len*1.1&&this.bigLine(u.x,u.y,u.x+cx*150,u.y+cy*150,u.r))l.push(['charge',3.2]);   // nicht, wenn er gleich vor der ersten Mauer steht
    if(B.ph>0){l.push(['ring',2.4]);if(this.time>B.callT&&this.kidsAlive()<2)l.push(['call',3.5]);}
    let s=0;for(const a of l){if(a[0]===B.last)a[1]*=.25;s+=a[1];}
    let r=R()*s;for(const a of l)if((r-=a[1])<=0)return a[0];return 'rain';
  },
  bossStart(u,kind,o){
    const B=this.boss,K=this.bk,w=K.wind*(1-.08*B.ph),a=o?Math.atan2(o.y-u.y,o.x-u.x):u.ang;
    B.n++;B.last=kind;B.w=w;
    if(kind==='stomp')this.bossSet('stomp',BOSS.stomp.wind*w);
    else if(kind==='charge'){u.ang=a;this.bossSet('charge',Math.max(BOSS.charge.min,BOSS.charge.wind*w),{ang:a,sx:u.x,sy:u.y,combo:0});}
    else if(kind==='rain'){const n=Math.round(K.rocks)+B.ph*2;this.bossSet('rain',.6+n*BOSS.rain.gap,{left:n,next:.4,seen:0});}
    else if(kind==='ring')this.bossSet('ring',BOSS.ring.wind*w,{ang:R()*TAU,cnt:Math.round(K.shards),wave:0});
    else if(kind==='call')this.bossSet('call',.9);
    this.ev('bwarn',{id:u.id,a:ST[kind],x:Math.round(u.x),y:Math.round(u.y)});
  },
  bossBot(u,dt){
    const B=this.boss,K=this.bk;
    B.t+=dt;u.vx=u.vy=0;u.stun=false;u.slowUntil=Math.min(u.slowUntil,this.time+1);
    if(B.rage&&B.st!=='dash'&&B.st!=='rage'){   // Neue Phase: kurz unverwundbar, wer dicht dran steht, wird weggeschubst. Zeit zum Durchatmen
      this.bossSet('rage',BOSS.rage);u.shieldUntil=this.time+BOSS.rage+.1;u.burn=null;this.ev('brage',{id:u.id,x:Math.round(u.x),y:Math.round(u.y)});
      for(const o of this.heroes()){const d=dist(o.x,o.y,u.x,u.y);if(d<230)this.knock(o,(o.x-u.x)/(d||1),(o.y-u.y)/(d||1),70);}
    }
    const done=B.t>=B.dur;
    switch(B.st){
      case 'intro':if(B.t>1.1&&!B.woke){B.woke=true;this.ev('broar',{id:u.id,x:Math.round(u.x),y:Math.round(u.y)});}if(done){u.shieldUntil=0;this.bossSet('walk',.7);}break;
      case 'walk':{
        const o=this.bossTarget(u,dt),x=o?o.x:B.lx,y=o?o.y:B.ly,d=dist(u.x,u.y,x,y);
        if(d>BOSS.keep)this.bossMove(u,x,y,dt);else u.ang=turn(u.ang,Math.atan2(y-u.y,x-u.x),dt*4);
        if(B.st==='walk'&&done&&o)this.bossStart(u,this.bossPick(u,o),o);
        break;}
      case 'stomp':
        if(done){const x=Math.round(u.x),y=Math.round(u.y),r=BOSS.stomp.r;this.ev('bslam',{x,y,r});
          for(const o of this.heroes()){const d=dist(o.x,o.y,u.x,u.y);if(d<r+o.r){this.damage(o,BOSS.stomp.dmg*K.dmg,u);if(o.alive)this.knock(o,(o.x-u.x)/(d||1),(o.y-u.y)/(d||1),BOSS.stomp.push);}}
          this.hitTurretsIn(u.x,u.y,r,BOSS.stomp.dmg*K.dmg,u);if(B.free){B.free=false;this.crush(u.x,u.y,u.r+30);}
          this.bossSet('rest',BOSS.stomp.rest);}
        break;
      case 'charge':{const o=B.tgt;   // zielt am Anfang noch nach, dann steht die Richtung fest
        if(B.t<B.dur*.5&&o&&o.alive&&this.visibleTo(o,u))B.ang=turn(B.ang,Math.atan2(o.y-u.y,o.x-u.x),dt*3);u.ang=B.ang;
        if(done){this.ev('bdash',{x:Math.round(u.x),y:Math.round(u.y)});this.bossSet('dash',BOSS.charge.len/BOSS.charge.v,{hit:new Set()});}
        break;}
      case 'dash':this.bossDash(u,dt,done);break;
      case 'rain':
        B.next-=dt;if(B.next<=0&&B.left>0){B.next=BOSS.rain.gap;B.left--;this.bossRock(u);}
        if(done)this.bossSet('rest',.4);
        break;
      case 'ring':
        if(done){const n=B.cnt,C=BOSS.ring;u.lastAtk=this.time;
          for(let i=0;i<n;i++){const a=B.ang+i/n*TAU;this.shoot(u,a,'shard',C.v,C.len,C.dmg*K.dmg,{r:9},u.x+Math.cos(a)*(u.r-24),u.y+Math.sin(a)*(u.r-24));}
          this.ev('bring',{x:Math.round(u.x),y:Math.round(u.y)});
          if(B.wave<B.ph)this.bossSet('ring',.6*B.w,{ang:B.ang+Math.PI/n,wave:B.wave+1});else this.bossSet('rest',.5);}
        break;
      case 'call':if(done){this.callKids(u);this.bossSet('walk',K.pause*.7);}break;
      case 'rage':if(done){B.rage=false;B.ph++;u.shieldUntil=0;this.callKids(u);this.bossSet('walk',.6);}break;
      case 'stun':u.stun=true;if(done)this.bossSet('walk',.5);break;
      case 'rest':if(done)this.bossSet('walk',K.pause*(1-.14*B.ph)*(.8+R()*.4));break;
    }
  },
  /* Ansturm: geradeaus, bis die Strecke zu Ende ist oder eine Mauer kommt */
  bossDash(u,dt,done){
    const B=this.boss,C=BOSS.charge,dx=Math.cos(B.ang),dy=Math.sin(B.ang),x=u.x,y=u.y;
    u.vx=dx*C.v;u.vy=dy*C.v;u.x+=u.vx*dt;u.y+=u.vy*dt;this.collide(u);u.walk+=dt*20;u.ang=B.ang;
    for(const o of this.heroes())if(!B.hit.has(o)&&dist(o.x,o.y,u.x,u.y)<u.r+o.r+2){B.hit.add(o);this.damage(o,C.dmg*this.bk.dmg,u);
      if(o.alive){const s=(o.x-u.x)*-dy+(o.y-u.y)*dx<0?-1:1;this.knock(o,-dy*s,dx*s,C.push);}}   // zur Seite weg, nicht vor ihm her
    this.hitTurretsIn(u.x,u.y,u.r,1e5,u);
    if((u.x-x)*dx+(u.y-y)*dy<C.v*dt*.45){   // Mauer! Sie zerbricht, und er ist betäubt
      const n=this.crush(u.x+dx*(u.r+12),u.y+dy*(u.r+12),44);
      this.ev('bcrash',{id:u.id,x:Math.round(u.x+dx*u.r),y:Math.round(u.y+dy*u.r),n});this.bossSet('stun',BOSS.stun);
    }else if(done){
      const o=B.ph>1&&!B.combo&&R()<.6?this.bossTarget(u,9):null;   // letzte Phase: manchmal gleich noch einmal
      if(o){const a=Math.atan2(o.y-u.y,o.x-u.x);u.ang=a;this.bossSet('charge',Math.max(C.min,C.wind*.8*B.w),{ang:a,sx:u.x,sy:u.y,combo:1});this.ev('bwarn',{id:u.id,a:ST.charge,x:Math.round(u.x),y:Math.round(u.y)});}
      else this.bossSet('rest',.5);
    }
  },
  /* Steinhagel: Die ersten Steine gelten den Spielern, die übrigen fallen daneben */
  bossRock(u){
    const B=this.boss,C=BOSS.rain,l=this.heroes().filter(o=>this.visibleTo(o,u)),i=B.seen++,o=l.length?l[i%l.length]:null,s=i<l.length?20:280;
    const x=clamp((o?o.x:u.x)+(R()-.5)*s*(o?1:3),T*1.5,(this.MW-1.5)*T),y=clamp((o?o.y:u.y)+(R()-.5)*s*(o?1:3),T*1.5,(this.MH-1.5)*T);
    this.lobTo(u,x,y,'rock',C.dmg*this.bk.dmg,C.rad,C.fall*(.6+.4*B.w));u.lastAtk=this.time;
  },
  callKids(u){
    const n=Math.min(Math.round(this.bk.kids)+(this.boss.ph>1?1:0),BOSS.kids-this.kidsAlive());let k=0;this.boss.callT=this.time+BOSS.callEvery;
    for(const o of this.units){if(k>=n)break;if(o.npc!==1||o.alive)continue;
      let x=u.x,y=u.y;for(let q=0;q<14;q++){const a=R()*TAU,d=u.r+40+R()*50,nx=u.x+Math.cos(a)*d,ny=u.y+Math.sin(a)*d;if(this.freeSpot(nx,ny,o.r)){x=nx;y=ny;break;}}
      Object.assign(o,{alive:true,x,y,cool:.8+R()*.5,slowUntil:0,stunUntil:0,burn:null,hasteUntil:0,shieldUntil:this.time+.4});o.hp=o.maxHp=Math.round(this.bk.kidHp);o.ep++;o.ai.tgt=null;o.ai.wind=0;k++;
      this.ev('bkid',{id:o.id,x:Math.round(x),y:Math.round(y)});}
  },
  /* Kiesel: laufen zum nächsten Spieler, ducken sich kurz (Vorwarnung, leuchtet) und springen ihn an */
  kidBot(u,dt){
    if(u.hen){u.vx=u.vy=0;u.ai.wind=u.ai.hop=0;return;}   // ein verzaubertes Huhn springt niemanden an
    const a=u.ai,C=BOSS.kid,t=this.time;a.think-=dt;u.cool=Math.max(0,(u.cool||0)-dt);
    if(a.think<=0){a.think=.2+R()*.15;let best=null,bd=1e9;for(const o of this.heroes()){if(!this.visibleTo(o,u))continue;const d=dist(o.x,o.y,u.x,u.y);if(d<bd){bd=d;best=o;}}a.tgt=best;}
    if(a.wind>0){a.wind-=dt;u.vx=u.vy=0;if(a.wind<=0){a.hop=.2;a.done=false;}return;}
    if(a.hop>0){a.hop-=dt;const x=u.x,y=u.y;u.x+=Math.cos(u.ang)*430*dt;u.y+=Math.sin(u.ang)*430*dt;this.collide(u);u.vx=(u.x-x)/dt;u.vy=(u.y-y)/dt;u.walk+=dt*20;
      if(!a.done)for(const o of this.heroes())if(dist(o.x,o.y,u.x,u.y)<u.r+o.r+3){a.done=true;this.damage(o,C.dmg*this.bk.dmg,u);this.ev('hit',{x:Math.round(o.x),y:Math.round(o.y),s:0});break;}
      return;}
    const o=a.tgt&&a.tgt.alive?a.tgt:null;if(!o){u.vx=u.vy=0;return;}
    const d=dist(u.x,u.y,o.x,o.y);
    if(d<92&&!u.cool&&this.losMove(u.x,u.y,o.x,o.y)){a.wind=C.wind*this.bk.wind;u.cool=C.cool+a.wind;u.ang=Math.atan2(o.y-u.y,o.x-u.x);u.hasteUntil=t+a.wind+.2;return;}
    let[mx,my]=d>66?this.steer(u,o.x,o.y):[0,0];
    for(const k of this.units)if(k!==u&&k.npc&&k.alive){const q=dist(k.x,k.y,u.x,u.y),m=k.r+u.r+8;if(q<m&&q>.1){mx+=(u.x-k.x)/q*.9;my+=(u.y-k.y)/q*.9;}}   // nicht aufeinander und nicht im Boss stehen
    this.moveUnit(u,mx,my,dt);if(mx||my)u.ang=Math.atan2(o.y-u.y,o.x-u.x);
  },

  /* ---------- Mitspieler ---------- */
  /* Wiederbeleben: Ein Mitspieler steht im Kreis bei der besiegten Figur. Zu zweit geht es schneller */
  bossRules(dt){
    const B=this.boss,up=this.heroes();
    if(!B.u.alive){this.finish({winTeam:0});return;}
    if(!up.length||this.timeLeft<=0){this.finish({winTeam:1});return;}
    for(const d of this.units){if(d.team!==0||d.alive)continue;
      const h=up.filter(u=>dist(u.x,u.y,d.x,d.y)<BOSS.revR);
      d.rev=clamp((d.rev||0)+(h.length?Math.min(2,h.length):-.5)*dt/this.bk.revive,0,1);
      if(d.rev>=1)this.revive(d,h);}
  },
  revive(d,by){
    this.respawn(d,d.x,d.y);d.hp=Math.round(d.maxHp*BOSS.revHp);d.shieldUntil=this.time+1.5;d.rev=0;
    for(const u of by)u.revN++;this.ev('revive',{id:d.id,s:by[0].id,x:Math.round(d.x),y:Math.round(d.y)});
    this.botSay(d,4,.6,.7);
  },
  /* Bots: einem besiegten Mitspieler helfen, wenn man am nächsten dran ist und noch rechtzeitig kommt */
  reviveGoal(b){
    let best=null,bd=1e9;for(const d of this.units)if(d.team===b.team&&!d.alive){const q=dist(b.x,b.y,d.x,d.y);if(q<bd&&!this.units.some(o=>o!==b&&o.isBot&&o.alive&&o.team===b.team&&!o.ai.retreat&&dist(o.x,o.y,d.x,d.y)<q-20)){bd=q;best=d;}}
    if(!best||b.hp<b.maxHp*.3||best.respawnAt-this.time<bd/170+1)return null;
    const u=this.boss.u;if(this.boss.st!=='stun'&&dist(u.x,u.y,best.x,best.y)<130&&b.hp<b.maxHp*.6)return null;   // liegt direkt beim Boss: zu gefährlich
    return{x:best.x,y:best.y,stop:24,revive:true};
  },
  /* Bots weichen den angezeigten Gefahren aus. Je nach Stufe bemerken sie sie später oder gar nicht. push(x,y,r,w) schiebt aus einem Kreis, side(x,y,w) in eine Richtung */
  bossDodge(b,push,side){
    const B=this.boss,u=B.u,bs=this.bs;if(!u.alive)return;
    if(B.st!=='dash'&&(B.t<.1+bs.lobSee*.5||(B.n*7919+b.id*3571)%997/997>.35+bs.lobDodge*.65))return;
    if(B.st==='stomp')push(u.x,u.y,BOSS.stomp.r+b.r+22,2);
    else if(B.st==='charge'||B.st==='dash'){const dx=Math.cos(B.ang),dy=Math.sin(B.ang),x=b.x-u.x,y=b.y-u.y,al=x*dx+y*dy,la=x*-dy+y*dx,w=BOSS.charge.w/2+b.r+16;
      if(al>-30&&al<BOSS.charge.len+60&&Math.abs(la)<w){let s=la<0?-1:1;const px=b.x-dy*s*70,py=b.y+dx*s*70;if(Math.abs(la)<w*.5&&!this.freeSpot(px,py,b.r))s=-s;side(-dy*s,dx*s,2);}}
  },
  /* Zustand für Gäste */
  bossSnap(){
    const B=this.boss,r=Math.round;
    return[ST[B.st],B.ph,r(B.t*100),r(B.dur*100),r(B.ang*1000),B.cnt,r(B.sx),r(B.sy),this.units.filter(u=>u.team===0&&!u.alive).map(u=>[u.id,r((u.rev||0)*100)])];
  }
});
})();
