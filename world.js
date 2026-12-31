/* Arena Clash – Spielwelt (Simulation). Läuft offline und beim Host. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC;
const T=AC.T,BR=AC.BRAWLERS,clamp=AC.clamp,dist=AC.dist,R=Math.random;
const solidMove=v=>v===1||v===3||v===4||v===5||v===7, solidShot=v=>v===1||v===4||v===5||v===7;
const crate=v=>v===4||v===7;                         // Kiste oder Pulverfass: geht kaputt, wenn man draufschießt
const hart=v=>v===1||v===3,noPath=v=>solidMove(v)||v===8||v===9;          // Sprungpilz und Mondtor sind keine Laufwege, die Wegsuche benutzt sie als Abkürzung (links)
AC.solidMove=solidMove;AC.solidShot=solidShot;
const DIRS8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const STY={};AC.STYLES.forEach((s,i)=>STY[s]=i);
const LK={};AC.LOB_KINDS.forEach((s,i)=>LK[s]=i);
const ZK={};AC.ZONE_KINDS.forEach((s,i)=>ZK[s]=i);
const BALL=AC.BALL,BR_=BALL.r,ZONE=AC.ZONE,TRAIN=AC.TRAIN,DUEL=AC.DUEL,BOSS=AC.BOSS,SPX=AC.SPX,MORPH=AC.MORPH;
const PRED_EV={spin:1,blink:1,vanish:1,boom:1,trick:1,slam:1,swirl:1,rally:1,rewind:1,swipe:1,dig:1,boo:1,giant:1,net:1,gust:1,luck:1,shrink:1};   // zeigt ein Gast bei eigenen Aktionen schon selbst

class World{
  constructor(mode,players,opts={}){
    this.mode=mode;this.teams=AC.MODES[mode].teams;this.time=0;
    this.rule=AC.isRule(opts.rule)&&AC.ruleFits(mode)?opts.rule:'';this.ru=AC.ruleOf(this.rule);this.bare=this.ru.ice?6:0;   // Spaßregel (AC.RULES in data.js). bare = so sieht der Boden aus, wo etwas weggeräumt wurde
    this.events=[];this.tileChanges=[];
    this.units=[];this.bullets=[];this.lobs=[];this.pickups=[];this.zones=[];this.turrets=[];this.sched=[];this.tempWalls=[];
    this.nid=1;this.pid=1;this.bid=1;this.ctx=null;this.ch=1;this.lvl=Math.min(10,Math.max(1,Math.round(opts.lvl??AC.levelOfDiff(opts.diff??1))));this.bs=AC.botSkill(this.lvl);this.diff=this.lvl>=7?2:this.lvl>=4?1:0;this.over=false;this.result=null;this.mapVer=0;this.flowCache=new Map();
    this.gasStart=24;this.gasDur=95;
    this.timeLeft=AC.MODES[mode].time;
    this.score=[0,0];this.countdown=null;this.mineT=4;this.boss=null;
    const own=opts.map&&AC.mapFits(mode)?typeof opts.map==='string'?AC.mapFrom(opts.map):opts.map:null;this.own=null;   // eigene Karte (maps.js): Code oder {w,c,f}
    if(own)this.genOwn(own);else if(mode==='showdown')this.genShowdown(players.length);else if(mode==='training')this.genTraining();else if(mode==='boss')this.genBoss();else this.genArena();
    // Welt und Kartenname auslosen (Aussehen in render.js), feste Stellen für Heilpilze suchen
    const tk=this.ru.theme||(own?own.w:AC.MAP_THEMES[opts.theme]?opts.theme:AC.THEME_KEYS[Math.floor(R()*AC.THEME_KEYS.length)]),mn=AC.MAP_THEMES[tk].maps;
    this.theme=tk;this.mapName=own?AC.mapName(opts.mn):mode==='training'?'Trainingsplatz':mode==='boss'?'Grolls Reich':mn[Math.floor(R()*mn.length)];this.healSpots=this.findHealSpots();
    this.sp=this.links=this.kegs=null;if(this.ru.ice)this.iceRink();else if(own)this.ownSpecial();else if(opts.special!==false&&mode!=='training'&&mode!=='boss')this.addSpecial();   // Besonderheit der Welt (special.js)
    const si=[0,0];
    players.forEach((p,i)=>{
      const sp=this.teams?this.spawns[p.team][si[p.team]++%this.spawns[p.team].length]:this.spawns[i];
      const u=this.mkUnit(p,sp.x,sp.y);u.spawn=sp;this.units.push(u);
    });
    if(mode==='training')for(const d of TRAIN.dummies){const x=d.x*T+T/2,y=d.y*T+T/2,u=this.mkUnit({name:d.n,brawler:'puppe',team:1,isBot:true},x,y);
      u.spawn={x,y};u.dummy=d;u.kind=d.k;u.ang=Math.PI/2;this.units.push(u);}
    if(mode==='boss')this.addBoss();   // boss.js
    this.ball=mode==='ball'?{x:this.MW*T/2,y:this.MH*T/2,vx:0,vy:0,carrier:null,last:null,lockUntil:0,noPick:null,noPickUntil:0}:null;
    this.hold=mode==='zone'?{x:this.MW*T/2,y:this.MH*T/2,r:ZONE.r,own:-1,cont:false,p:[0,0],at:1,to:-1,next:false,nx:0,ny:0,left:ZONE.first}:null;
  }

  /* ---------- Karten ---------- */
  tile(x,y){return x<0||y<0||x>=this.MW||y>=this.MH?1:this.map[y*this.MW+x];}
  tileAt(px,py){return this.tile(Math.floor(px/T),Math.floor(py/T));}
  setTile(i,v){if(this.map[i]===v)return;this.map[i]=v;this.tileChanges.push([i,v]);this.mapVer++;}
  isBorder(tx,ty){return tx<=0||ty<=0||tx>=this.MW-1||ty>=this.MH-1;}

  genShowdown(n){
    /* Ohne Bots können es auch nur zwei bis fünf Spieler sein: dann ist die Karte kleiner und das Gas kommt früher, damit man sich findet */
    const N=Math.min(44,22+n*4),few=N*N/1936;this.MW=this.MH=N;if(n<6){this.gasStart=8+n*2;this.gasDur=Math.round(95*N/44);}
    for(let tries=0;tries<40;tries++){
      const m=this.map=new Uint8Array(N*N);
      const set=(x,y,v)=>{for(const[a,b]of[[x,y],[N-1-x,y],[x,N-1-y],[N-1-x,N-1-y]])m[b*N+a]=v;};
      for(let i=0;i<N;i++){m[i]=1;m[(N-1)*N+i]=1;m[i*N]=1;m[i*N+N-1]=1;}
      const h=N/2,ri=(a,b)=>a+Math.floor(R()*(b-a+1));
      for(let k=0;k<Math.round(15*few);k++){
        const x=ri(3,h-2),y=ri(3,h-2),len=ri(2,5),hor=R()<.5;
        for(let j=0;j<len;j++){const xx=hor?x+j:x,yy=hor?y:y+j;if(xx<h&&yy<h)set(xx,yy,1);}
        if(R()<.4){const xx=hor?x+len-1:x+1,yy=hor?y+1:y+len-1;if(xx<h&&yy<h)set(xx,yy,1);}
      }
      for(let k=0;k<2;k++){const cx=ri(4,h-4),cy=ri(4,h-4),w=ri(2,3),hh=ri(2,3);
        for(let dx=0;dx<w;dx++)for(let dy=0;dy<hh;dy++)if(m[(cy+dy)*N+cx+dx]===0)set(cx+dx,cy+dy,3);}
      for(let k=0;k<Math.round(12*few);k++){const cx=ri(1,h-2),cy=ri(1,h-2),w=ri(2,4),hh=ri(2,4);
        for(let dx=0;dx<w;dx++)for(let dy=0;dy<hh;dy++){const xx=cx+dx,yy=cy+dy;if(xx<h&&yy<h&&xx>0&&yy>0&&m[yy*N+xx]===0&&R()<.85)set(xx,yy,2);}}
      this.spawns=[];
      for(let i=0;i<n;i++){const a=i*2*Math.PI/n+Math.PI/n;this.spawns.push({x:N*T/2+Math.cos(a)*N*T*.37,y:N*T/2+Math.sin(a)*N*T*.37});}
      const clear=(sx,sy,r)=>{for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){const x=sx+dx,y=sy+dy;if(x>0&&y>0&&x<N-1&&y<N-1)m[y*N+x]=0;}};
      for(const s of this.spawns)clear(Math.floor(s.x/T),Math.floor(s.y/T),2);
      clear(h,h,1);
      let placed=0,t2=0;const viele=Math.round(4*few),near=this.spawns.map(s=>[Math.min(s.x,N*T-s.x),Math.min(s.y,N*T-s.y)]);   // Kisten werden viermal gespiegelt: Startplätze ins selbe Viertel klappen
      while(placed<viele&&t2<400){t2++;const x=ri(3,h-2),y=ri(3,h-2);if(m[y*N+x]!==0)continue;
        if(near.some(([a,b])=>dist((x+.5)*T,(y+.5)*T,a,b)<T*4))continue;set(x,y,4);placed++;}
      m[h*N+h]=4;m[(h-1)*N+h-1]=4;
      const ok=placed===viele&&this.connected(this.spawns.map(s=>[Math.floor(s.x/T),Math.floor(s.y/T)]));this.openUp();
      if(ok&&m.filter(v=>v===4).length===4*viele+2)break;   // sonst eine neue Karte würfeln: Startplätze getrennt, oder eine Kiste stand in einer zugemauerten Ecke
    }
    this.boxHp=new Map();for(let i=0;i<this.map.length;i++)if(this.map[i]===4)this.boxHp.set(i,3200);
  }

  genArena(){
    const MW=21,MH=33;this.MW=MW;this.MH=MH;
    const ri=(a,b)=>a+Math.floor(R()*(b-a+1));
    for(let tries=0;tries<60;tries++){
      const m=this.map=new Uint8Array(MW*MH);
      const set=(x,y,v)=>{for(const[a,b]of[[x,y],[MW-1-x,y],[x,MH-1-y],[MW-1-x,MH-1-y]])m[b*MW+a]=v;};
      for(let i=0;i<MW;i++){m[i]=1;m[(MH-1)*MW+i]=1;}for(let i=0;i<MH;i++){m[i*MW]=1;m[i*MW+MW-1]=1;}
      const hx=10,hy=16;
      const ballMode=this.mode==='ball';
      for(let k=0;k<(ballMode?7:9);k++){const x=ri(1,hx),y=ri(5,hy),len=ri(2,4),hor=R()<.55;
        for(let j=0;j<len;j++){const xx=hor?x+j:x,yy=hor?y:y+j;if(xx<=hx&&yy<=hy&&xx>0)set(xx,yy,1);}}
      if(R()<.6){const cx=ri(2,7),cy=ri(7,12);for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++)set(cx+dx,cy+dy,3);}
      for(let k=0;k<7;k++){const cx=ri(1,hx-1),cy=ri(4,hy),w=ri(2,3),hh=ri(2,3);
        for(let dx=0;dx<w;dx++)for(let dy=0;dy<hh;dy++){const xx=cx+dx,yy=cy+dy;if(xx<=hx&&yy<=hy&&m[yy*MW+xx]===0&&R()<.85)set(xx,yy,2);}}
      for(let y=1;y<=4;y++)for(let x=1;x<MW-1;x++){if(m[y*MW+x]===1||m[y*MW+x]===3){m[y*MW+x]=0;m[(MH-1-y)*MW+x]=0;}}
      for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)m[(hy+dy)*MW+hx+dx]=0;
      // Zonenkampf: drei Kreise auf der Mittellinie frei halten (in der Mitte ganz frei, außen dürfen Büsche bleiben)
      if(this.mode==='zone')for(const cx of ZONE.spots)for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const i=(hy+dy)*MW+cx+dx;if(m[i]!==2||(Math.abs(dx)<2&&Math.abs(dy)<2))m[i]=0;}
      if(ballMode)for(let x=BALL.goalX0;x<=BALL.goalX1;x++){m[x]=0;m[(MH-1)*MW+x]=0;}
      this.arenaSpawns();
      const pts=[[10,MH-3],[10,2],[hx,hy],[7,MH-3],[13,2]];if(this.mode==='zone')for(const cx of ZONE.spots)pts.push([cx,hy]);
      if(this.connected(pts))break;
    }
    this.openUp();this.boxHp=new Map();
  }

  arenaSpawns(){this.spawns=[this.MH-3,2].map(y=>[7,10,13].map(x=>({x:x*T+T/2,y:y*T+T/2})));}

  /* ---------- Trainingsplatz ---------- */
  genTraining(){
    const M=TRAIN.map,[x,y]=TRAIN.start,s={x:x*T+T/2,y:y*T+T/2};
    this.MW=M[0].length;this.MH=M.length;this.map=new Uint8Array(this.MW*this.MH);M.forEach((r,j)=>[...r].forEach((c,i)=>this.map[j*this.MW+i]='.#bw'.indexOf(c)));
    this.spawns=[[s,s,s],[]];this.boxHp=new Map();this.hits=[];this.bestDps=0;
  }
  /* Puppen: stehen (und rutschen nach einem Stoß zurück), fahren hin und her oder werfen Bälle. Nach 2 s ohne Treffer sind sie wieder heil. */
  dummyBot(u,dt){
    const d=u.dummy,t=this.time,go=(x,y,v)=>{const dx=x*T+T/2-u.x,dy=y*T+T/2-u.y,l=Math.hypot(dx,dy);if(l<4){u.vx=u.vy=0;return true;}
      const k=Math.min(1,v/(BR.puppe.speed*this.bs.speed),l/(BR.puppe.speed*dt));this.moveUnit(u,dx/l*k,dy/l*k,dt);return false;};
    if(t-u.lastHit>2&&u.hp<u.maxHp)u.hp=Math.min(u.maxHp,u.hp+u.maxHp*1.2*dt);
    if(d.k==='move'){if(go(...(u.back?[d.x,d.y]:d.to),d.v))u.back=!u.back;return;}
    go(d.x,d.y,90);if(d.k!=='shoot')return;
    const me=this.units[0];u.cool=Math.max(0,(u.cool??.8)-dt);
    if(!me.alive||dist(u.x,u.y,me.x,me.y)>BR.puppe.range||!this.visibleTo(me,u)||!this.los(u.x,u.y,me.x,me.y))return;
    u.ang=Math.atan2(me.y-u.y,me.x-u.x);
    if(!u.cool){u.cool=d.every;u.lastAtk=t;this.shoot(u,u.ang,'gum',BR.puppe.bulletSpeed,BR.puppe.range+60,d.dmg/this.bs.dmg,{r:9});this.ev('shot',{id:u.id,t:'turret',x:Math.round(u.x),y:Math.round(u.y),a:Math.round(u.ang*100)});}
  }
  /* Schaden pro Sekunde, gemittelt über die letzten 3 Sekunden */
  dps(){const h=this.hits;while(h.length&&this.time-h[0][0]>3)h.shift();let s=0;for(const x of h)s+=x[1];return Math.round(s/3);}
  /* Andere Figur an derselben Stelle ausprobieren, gleich mit vollem Super */
  swap(u,type,skin=0,lv=1){
    if(!u.alive)this.respawn(u);
    u.type=type;u.skin=skin;u.lv=AC.validLevel(lv);u.pw=AC.power(u.lv);u.cubes=0;u.air=false;u.hp=u.maxHp=Math.round(BR[type].hp*u.pw);u.ammo=u.maxAmmo=3;u.sup=1;u.dash=u.burn=null;u.stunUntil=u.slowUntil=u.shieldUntil=u.invisUntil=u.hasteUntil=u.guardUntil=u.trT=0;this.trickReset(u);u.lastAtk=u.lastHit=-9;
    this.sched=this.sched.filter(s=>s.u!==u);this.bullets=[];this.lobs=[];this.zones=[];this.turrets=[];this.hits=[];this.bestDps=0;this.pushed(u);this.ev('respawn',{id:u.id});
  }

  // Heilpilz-Stellen: spiegelgleich verteilt, damit es für alle fair bleibt (Arena: links und rechts in der Mitte, Showdown: je Viertel eine)
  findHealSpots(){
    if(this.mode==='training'){const[x,y]=TRAIN.heal;return[{x:x*T+T/2,y:y*T+T/2,next:5,item:null}];}
    if(this.mode==='boss')return BOSS.heal.map(([x,y])=>({x:x*T+T/2,y:y*T+T/2,next:AC.HEAL_ITEM.first,item:null}));
    const MW=this.MW,MH=this.MH,sd=this.mode==='showdown',sp=this.teams?this.spawns[0][1]:this.spawns[0];
    const d=this.flow(Math.floor(sp.x/T),Math.floor(sp.y/T));
    const want=sd?[Math.round(MW*.3),Math.round(MH*.3)]:this.mode==='zone'?[2,10]:[2,(MH-1)/2];let best=null,bd=1e9;
    for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){
      if(x>=MW/2||(sd&&y>=MH/2)||this.map[y*MW+x]!==0||d[y*MW+x]<0)continue;
      const dd=(x-want[0])**2+(y-want[1])**2;if(dd<bd){bd=dd;best=[x,y];}}
    if(!best)return[];
    const[x,y]=best,pts=sd?[[x,y],[MW-1-x,y],[x,MH-1-y],[MW-1-x,MH-1-y]]:[[x,y],[MW-1-x,MH-1-y]];
    return pts.map(([a,b])=>({x:a*T+T/2,y:b*T+T/2,next:AC.HEAL_ITEM.first,item:null}));
  }

  /* Alles, was man von einer Kachel aus zu Fuß erreicht (Kisten zählen als Weg, man kann sie aufschießen) */
  reach(i0){
    const MW=this.MW,MH=this.MH,seen=new Uint8Array(MW*MH),q=[i0],no=this.own?noPath:hart;seen[i0]=1;
    while(q.length){const i=q.pop(),x=i%MW,y=(i/MW)|0;
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,j=ny*MW+nx;
        if(nx<0||ny<0||nx>=MW||ny>=MH||seen[j]||no(this.map[j]))continue;seen[j]=1;q.push(j);}}
    return seen;
  }
  connected(pts){const s=this.reach(pts[0][1]*this.MW+pts[0][0]);return pts.every(([x,y])=>s[y*this.MW+x]);}
  /* Zugemauerte Bereiche öffnen: Früher lag auf jeder achten Karte etwas hinter Mauern, bis zu einem Sechstel der Fläche, und wer sich hineinteleportierte, saß fest.
     Vom Bereich aus wird der Weg mit den wenigsten Mauern nach draußen freigeräumt, winzige Löcher werden zugemauert. Alles spiegelgleich.
     Auf eigenen Karten (maps.js) versperren auch Fässer, Pilze und Tore den Weg, und geöffnet wird immer an derselben Stelle, damit der Baukasten sie vorher zeigen kann. */
  openUp(){
    const MW=this.MW,MH=this.MH,m=this.map,s0=this.spawns.flat()[0],home=Math.floor(s0.y/T)*MW+Math.floor(s0.x/T),wall=this.own?noPath:hart,rnd=this.own?()=>0:R;
    const put=(i,v,nur)=>{const x=i%MW,y=(i/MW)|0;for(const j of[i,y*MW+MW-1-x,(MH-1-y)*MW+x,(MH-1-y)*MW+MW-1-x])if(!nur||!nur[j])m[j]=v;};
    for(let k=0;k<200;k++){
      const seen=this.reach(home),i0=m.findIndex((v,i)=>!wall(v)&&!seen[i]);if(i0<0)return;
      const own=this.reach(i0),room=[];for(let i=0;i<m.length;i++)if(own[i])room.push(i);
      if(room.length<3){for(const i of room)put(i,1,seen);continue;}   // nur Ecken zumauern, in die wirklich keiner kommt: Bei drei oder fünf Spielern ist die Karte an den Startplätzen nicht spiegelgleich
      const from=new Map([[room[Math.floor(rnd()*room.length)],-1]]),q=[[...from.keys()]];let end=-1;   // q[n] = mit n Mauern erreichbar
      for(let n=0;n<q.length&&end<0;n++)for(let h=0;h<q[n].length&&end<0;h++){const i=q[n][h],x=i%MW,y=(i/MW)|0,a=Math.floor(rnd()*4);
        for(let d=0;d<4;d++){const[dx,dy]=DIRS8[(d+a)%4],nx=x+dx,ny=y+dy,j=ny*MW+nx;if(nx<1||ny<1||nx>MW-2||ny>MH-2||from.has(j))continue;
          from.set(j,i);if(seen[j]){end=j;break;}const c=n+(wall(m[j])?1:0);(q[c]=q[c]||[]).push(j);}}
      for(let i=end;i>=0;i=from.get(i))if(wall(m[i]))put(i,0);
    }
  }

  flow(gx,gy){
    gx=clamp(gx,0,this.MW-1);gy=clamp(gy,0,this.MH-1);
    const key=gy*this.MW+gx,c=this.flowCache.get(key);
    if(c&&c.ver===this.mapVer&&this.time-c.t<2)return c.d;
    const MW=this.MW,MH=this.MH,d=new Int16Array(MW*MH).fill(-1),q=new Int32Array(MW*MH),L=this.links;let h=0,tl=0;
    d[key]=0;q[tl++]=key;
    while(h<tl){const i=q[h++],x=i%MW,y=(i/MW)|0;
      if(L&&L.has(i))for(const j of L.get(i))if(d[j]<0){d[j]=d[i]+2;q[tl++]=j;}
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=MW||ny>=MH)continue;const j=ny*MW+nx;
        if(d[j]>=0||noPath(this.map[j]))continue;d[j]=d[i]+1;q[tl++]=j;}}
    if(this.flowCache.size>40)this.flowCache.clear();
    this.flowCache.set(key,{d,ver:this.mapVer,t:this.time});
    return d;
  }

  /* ---------- Einheiten ---------- */
  mkUnit(p,x,y){
    const b=BR[p.brawler],lv=AC.validLevel(p.lv||1),pw=AC.power(lv),ru=b.npc?AC.NO_RULE:this.ru,hp=Math.round(b.hp*pw*ru.hp);   // pw: so viel mal Leben und Schaden bringt sein Level (progress.js)
    return{id:this.nid++,pid:p.pid||null,type:p.brawler,skin:p.skin||0,rk:p.rk||0,lv,pw,name:p.name,team:p.team,isBot:!!p.isBot,remote:!!p.remote,
      x,y,vx:0,vy:0,r:b.r||20,npc:b.npc||0,hp,maxHp:hp,ammo:p.isBot?this.bs.ammo:3,maxAmmo:p.isBot?this.bs.ammo:3,lastAtk:-9,lastHit:-9,sup:ru.full?1:0,cubes:0,alive:true,
      ang:this.teams?(p.team===0?-Math.PI/2:Math.PI/2):Math.atan2(this.MH*T/2-y,this.MW*T/2-x),
      ctrl:{mx:0,my:0},dash:null,stunUntil:0,slowUntil:0,burn:null,burnT:0,shieldUntil:0,gasT:0,invisUntil:0,hasteUntil:0,guardUntil:0,invis:false,haste:false,guard:false,
      trT:p.isBot?(2+R()*6)*ru.trick:0,trN:0,rubUntil:0,iceUntil:0,trailUntil:0,rub:false,ice:false,trail:false,hist:null,   // Trick (trick.js)
      ghostUntil:0,henUntil:0,bigUntil:0,tinyUntil:0,ghost:false,hen:false,big:false,tiny:false,scared:false,dig:false,   // unverwundbares Gespenst, Huhn, Riese, geschrumpft, rennt erschrocken davon, gräbt sich durch
      kills:0,deaths:0,gems:0,bounty:2,zoneT:0,respawnAt:0,ep:0,walk:0,flash:0,rank:0,dmgDone:0,goals:0,supN:0,healN:0,gemN:0,rev:0,revN:0,
      stun:false,slow:false,burning:false,shield:false,reveal:false,inBush:false,
      ai:{tgt:null,goal:null,think:0,strafe:R()<.5?1:-1,stuckT:0,dir:0,react:this.bs.react0+R()*Math.min(1.5,this.bs.react0*.75),slowT:0,dodgeT:0,dodge:0,wander:null}};
  }
  unitById(id){for(const u of this.units)if(u.id===id)return u;return null;}
  mult(u){return(1+.1*u.cubes)*u.pw;}
  ev(k,o){o.k=k;if(this.ctx&&PRED_EV[k])o.o=this.ctx.id;this.events.push(o);}

  collide(u){
    for(let it=0;it<2;it++){
      const r=u.r,tx0=Math.floor((u.x-r)/T),tx1=Math.floor((u.x+r)/T),ty0=Math.floor((u.y-r)/T),ty1=Math.floor((u.y+r)/T);
      for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
        if(!solidMove(this.tile(tx,ty)))continue;
        const nx=clamp(u.x,tx*T,tx*T+T),ny=clamp(u.y,ty*T,ty*T+T),dx=u.x-nx,dy=u.y-ny,d=Math.hypot(dx,dy);
        if(d<r){if(d<.001){u.y=ty*T-r;}else{u.x=nx+dx/d*r;u.y=ny+dy/d*r;}}
      }
    }
    u.x=clamp(u.x,T+u.r,this.MW*T-T-u.r);u.y=clamp(u.y,T+u.r,this.MH*T-T-u.r);
  }
  /* Weite Bewegung (Sprint, Rückstoß) in kleinen Schritten, sonst landet man in einer Wand oder dahinter */
  shove(u,dx,dy){const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/12));for(let i=0;i<n;i++){u.x+=dx/n;u.y+=dy/n;this.collide(u);}}
  moveUnit(u,mx,my,dt){
    const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l;}
    const sp=BR[u.type].speed*(u.slow?.55:1)*(u.haste?1.3:1)*(u.hen?MORPH.hen.speed:1)*this.ru.speed*(u.isBot&&this.bs?this.bs.speed:1);
    if(this.sp&&this.sp.floor)this.slide(u,mx*sp,my*sp,dt);   // Glatteis und Wind (special.js)
    else{u.vx=mx*sp;u.vy=my*sp;u.x+=u.vx*dt;u.y+=u.vy*dt;if(this.boss)this.bossBlock(u);this.collide(u);}
    if(l>.1)u.walk+=dt*14;
  }
  freeSpot(x,y,r){
    if(x<T+r||y<T+r||x>this.MW*T-T-r||y>this.MH*T-T-r)return false;
    for(const[dx,dy]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(solidMove(this.tileAt(x+dx,y+dy)))return false;
    return true;
  }
  los(ax,ay,bx,by){
    const d=dist(ax,ay,bx,by),n=Math.ceil(d/14);
    for(let i=1;i<n;i++){if(solidShot(this.tileAt(ax+(bx-ax)*i/n,ay+(by-ay)*i/n)))return false;}
    return true;
  }
  // Freie Schussbahn auf eine Kiste: Die Kiste selbst zählt nicht als Hindernis
  losBox(ax,ay,bx,by){
    const d=dist(ax,ay,bx,by),n=Math.ceil(d/14),ti=Math.floor(by/T)*this.MW+Math.floor(bx/T);
    for(let i=1;i<n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n;if(Math.floor(y/T)*this.MW+Math.floor(x/T)===ti)return true;if(solidShot(this.tileAt(x,y)))return false;}
    return true;
  }
  // Versperrt eine Kiste die Schussbahn (und keine Mauer davor)? Dann ihre Mitte, sonst null
  boxBetween(ax,ay,bx,by){
    const n=Math.ceil(dist(ax,ay,bx,by)/14);
    for(let i=1;i<n;i++){const tx=Math.floor((ax+(bx-ax)*i/n)/T),ty=Math.floor((ay+(by-ay)*i/n)/T),v=this.tile(tx,ty);if(crate(v))return{x:(tx+.5)*T,y:(ty+.5)*T};if(solidShot(v))return null;}
    return null;
  }
  losMove(ax,ay,bx,by){
    const d=dist(ax,ay,bx,by)||1,n=Math.ceil(d/14),px=-(by-ay)/d*15,py=(bx-ax)/d*15;
    for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n;
      if(noPath(this.tileAt(x,y))||noPath(this.tileAt(x+px,y+py))||noPath(this.tileAt(x-px,y-py)))return false;}
    return true;
  }
  visibleTo(u,v){
    if(!v||u.team===v.team)return true;
    if(this.ru.dark&&!u.reveal&&!this.units.some(a=>a.alive&&a.team===v.team&&dist(a.x,a.y,u.x,u.y)<this.ru.dark))return false;   // stockfinster: nur was nah ist, und wer gerade schießt
    if((!u.inBush&&!u.invis)||u.reveal)return true;
    const rr=u.invis?90:150;   // Unsichtbare (Schatten) erst ganz aus der Nähe erkennbar
    for(const a of this.units)if(a.alive&&a.team===v.team&&dist(a.x,a.y,u.x,u.y)<rr)return true;
    return false;
  }
  inSmoke(u){for(const z of this.zones)if(z.kind==='smoke'&&z.team===u.team&&dist(u.x,u.y,z.x,z.y)<z.r)return true;return false;}
  safeHalf(){
    if(this.mode!=='showdown'||this.time<this.gasStart)return this.MW*T/2;
    const t=this.time-this.gasStart-this.gasDur,h=this.MW*T/2,G=AC.GAS;return t<0?h-(h-T*3)*(1+t/this.gasDur):T*3*(1-clamp((t-G.wait)/G.close,0,1));
  }

  /* ---------- Kampf ---------- */
  // ch = Anteil, mit dem der Treffer den Super auflädt: 1 normaler Angriff, AC.SUPER_BACK bei Treffern aus einem Super, 0 Geschützturm
  damage(u,dmg,src,ch=1){
    if(!u.alive||u.air||u.ghost||this.time<u.shieldUntil||this.over)return;   // air: fliegt oder gräbt gerade, ghost: Geisterform von Buh
    if(src){if(src.big)dmg*=MORPH.big.dmg;if(src.tiny)dmg*=MORPH.tiny.dmg;}if(u.big)dmg*=MORPH.big.take;   // Riesentrank und Schrumpfpulver von Plopp
    // Bots treffen echte Spieler schwächer (je nach Bot-Stufe 25 % bis 100 %)
    if(src&&src.isBot&&!src.npc&&!u.isBot)dmg*=this.bs.dmg;
    else if(src&&src.isBot&&this.mode==='showdown')dmg*=DUEL;   // Bots untereinander: Duelle dauern länger, die Runde bleibt spannend
    if(this.time<u.guardUntil)dmg*=.5;   // Schutzwall von Bollwerk
    if(src)dmg*=this.ru.dmg;
    if(u.npc===2){dmg=this.bossHurt(u,dmg);if(dmg<=0)return;}
    dmg=Math.round(dmg);u.hp-=dmg;u.lastHit=this.time;u.flash=.09;
    this.ev('dmg',{id:u.id,s:src?src.id:0,v:dmg,x:Math.round(u.x),y:Math.round(u.y)});
    if(src&&src!==u){src.sup=Math.min(1,src.sup+dmg/(BR[src.type].superCost*src.pw)*ch*this.ru.sup*(u.npc===2?BOSS.superCharge:1));src.dmgDone+=dmg;
      if(this.ru.leech&&src.alive&&src.hp<src.maxHp){this.ev('leech',{id:src.id,x:Math.round(u.x),y:Math.round(u.y),v:dmg});this.heal(src,dmg*this.ru.leech,null);}}   // Vampire
    if(this.hits&&src&&!src.isBot&&src!==u)this.hits.push([this.time,dmg]);
    if(u.hp<=0)this.die(u,src);
  }
  heal(u,amt,src,ch=1){
    if(!u.alive||u.hp>=u.maxHp)return;
    const a=Math.min(amt,u.maxHp-u.hp);u.hp+=a;
    this.ev('heal',{id:u.id,v:Math.round(a)});
    if(src&&src!==u)src.sup=Math.min(1,src.sup+a/(BR[src.type].superCost*src.pw)*.6*ch*this.ru.sup);
  }
  die(u,src){
    if(u.wait){u.sq=u.wait[u.wait.length-1].n|0;u.wait=null;}
    u.alive=false;u.hp=0;u.deaths++;u.dash=null;u.air=false;u.burn=null;u.invisUntil=u.hasteUntil=u.guardUntil=0;u.invis=u.haste=u.guard=false;this.trickReset(u);
    if(this.ball&&this.ball.carrier===u)this.dropBall(u,150);
    this.ev('die',{id:u.id,x:Math.round(u.x),y:Math.round(u.y),t:u.type});
    this.ev('kill',{a:src&&src!==u?src.id:0,b:u.id});
    if(src&&src!==u){src.kills++;
      // Bots freuen sich ab und zu über einen Abschuss oder loben den Mitspieler
      if(u.npc===1||src.npc);   // Kiesel sind keine Rede wert, und der Boss redet nicht
      else if(src.isBot)this.botSay(src,R()<.7?0:4,.5+R()*.5,.15);
      else if(this.teams)this.botSay(this.units.find(b=>b.isBot&&b.alive&&b.team===src.team&&dist(b.x,b.y,src.x,src.y)<700),R()<.6?4:5,.5+R()*.6,.18);}
    this.sched=this.sched.filter(s=>s.u!==u);
    if(this.mode==='showdown'){
      const n=1+u.cubes;for(let i=0;i<n;i++)this.toss('cube',u.x,u.y,i/n*6.28+R(),90+R()*60);
      u.rank=this.units.filter(x=>x.alive).length+1;
    }else{
      u.respawnAt=u.npc?0:this.time+(this.mode==='bounty'?4:this.mode==='training'?1.5:this.boss?this.bk.down:3.5);u.rev=0;
      if(this.mode==='gems'&&u.gems>0){for(let i=0;i<u.gems;i++)this.toss('gem',u.x,u.y,i/u.gems*6.28+R(),110+R()*80);u.gems=0;}
      if(this.mode==='bounty'){
        if(src&&src!==u&&src.team!==u.team){this.score[src.team]+=u.bounty;src.bounty=Math.min(7,src.bounty+1);}
        u.bounty=2;
      }
    }
  }
  respawn(u,x=u.spawn.x,y=u.spawn.y){
    u.alive=true;u.hp=u.maxHp;u.x=x;u.y=y;this.tread(u);u.ammo=u.maxAmmo||3;this.pushed(u);u.shieldUntil=u.dummy?0:this.time+2.5;
    u.burn=null;u.stunUntil=0;u.slowUntil=0;u.dash=null;u.air=u.spLock=false;u.spT=0;u.respawnAt=0;u.lastHit=-9;u.invisUntil=u.hasteUntil=u.guardUntil=0;this.trickReset(u);
    u.ang=u.team===0?-Math.PI/2:Math.PI/2;
    this.ev('respawn',{id:u.id});
  }
  /* ---------- Emotes ---------- */
  // Sprechblase zeigen (für alle sichtbar, die die Figur sehen). Rufe wie „Hilfe!“ verstehen auch die Bots im eigenen Team.
  emote(u,i){
    const e=AC.EMOTES[i],t=this.time;
    if(!e||!u||!u.alive||t<(u.emoAt||0))return false;
    u.emoAt=t+AC.EMOTE.cool;this.ev('emo',{id:u.id,i});
    if(u.isBot)return true;
    let said=false;
    for(const b of this.units){if(!b.isBot||b.dummy||b.npc||!b.alive)continue;
      const ally=this.teams&&b.team===u.team;
      if(ally&&e.call){b.ai.call={kind:e.call,u,until:t+AC.EMOTE.call};b.ai.think=0;if(!said){said=true;this.botSay(b,4,.35+R()*.4);}}
      else if(!said&&dist(b.x,b.y,u.x,u.y)<520&&this.visibleTo(u,b)&&R()<.5){said=true;
        this.botSay(b,ally?(i===5||i===4?i:i===3?1:0):(i===5?5:R()<.6?0:2),.6+R()*.8);}
    }
    return true;
  }
  botSay(b,i,delay,chance=1){if(b&&!b.dummy&&!b.npc&&R()<chance)this.later(delay,b,()=>this.emote(b,i));}
  // Folgt der Bot gerade einem Ruf aus seinem Team? Gibt {kind,u} zurück oder null
  callOf(b){const c=b.ai.call;if(!c)return null;if(this.time>c.until||!c.u.alive){b.ai.call=null;return null;}return c;}
  toss(kind,x,y,a,sp){this.pickups.push({id:this.pid++,kind,x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:0});}
  hitBox(i,dmg,src,ch=1){
    if(this.map[i]===7){this.lightKeg(i,src);return;}   // Pulverfass (special.js)
    if(!this.boxHp.has(i))return;
    dmg*=this.ru.dmg;const hp=this.boxHp.get(i)-dmg,x=(i%this.MW)*T+T/2,y=Math.floor(i/this.MW)*T+T/2;
    if(src&&src.sup!==undefined)src.sup=Math.min(1,src.sup+dmg/(BR[src.type].superCost*src.pw)*.3*ch*this.ru.sup);
    if(hp<=0){this.boxHp.delete(i);this.setTile(i,this.bare);this.toss('cube',x,y,R()*6.28,40);this.ev('box',{x,y});}
    else{this.boxHp.set(i,hp);this.ev('boxhit',{x,y});}
  }
  damageTurret(t,dmg){t.hp-=dmg*this.ru.dmg;this.ev('spark',{x:Math.round(t.x),y:Math.round(t.y)});
    if(t.hp<=0){this.turrets=this.turrets.filter(o=>o!==t);this.ev('boom',{x:Math.round(t.x),y:Math.round(t.y),r:60,c:0});}}
  hitTurretsIn(x,y,r,dmg,src){for(const t of this.turrets.slice())if(t.team!==src.team&&dist(t.x,t.y,x,y)<r+18)this.damageTurret(t,dmg);}
  enemiesOf(u){return this.units.filter(o=>o.alive&&!o.air&&!o.ghost&&o.team!==u.team);}
  /* Kann die Figur gerade nicht angreifen? Betäubt, als Huhn, in Geisterform, oder sie springt, sprintet, wird gezogen oder rennt erschrocken davon */
  busy(u){const t=this.time;return !!u.dash||t<u.stunUntil||t<u.henUntil||t<u.ghostUntil;}

  /* Aktionen von Gästen: Der Gast zeigt seinen Schuss sofort selbst (client.js) und rechnet ihn mit genau diesem Code. Damit beide Seiten dieselben
     Kugeln bekommen, hängen Zufall und Kennung (tag) an der Nummer n der Aktion. ff = Vorsprung in Sekunden, den der Gastgeber den Kugeln gibt,
     damit der Gast nicht wegen der Leitung vorhalten muss. x,y = Stelle, an der der Gast beim Schuss stand. */
  withShot(net,fn){
    if(net){let s=Math.imul(net.n+7,0x9E3779B1);s^=s>>>15;s=Math.imul(s,0x85EBCA6B);s=((s^s>>>13)>>>0)%2147483646+1;this.ctx={n:net.n,id:net.id,k:0,ff:net.ff||0,x:net.x,y:net.y,r:()=>(s=s*16807%2147483647)/2147483647};}
    try{fn();}finally{this.ctx=null;}
  }
  rnd(){return this.ctx?this.ctx.r():R();}
  /* Supers, die einen woandershin bringen, beginnen genau dort, wo der Gast auf seinem Bildschirm stand. Ein paar Pixel daneben, und er käme hier auf der anderen Seite einer Mauer heraus */
  startAt(u){const c=this.ctx;if(!c||c.x===undefined)return;u.ox=(u.ox||0)+u.x-c.x;u.oy=(u.oy||0)+u.y-c.y;u.x=c.x;u.y=c.y;this.collide(u);}
  mark(o){const c=this.ctx;if(c){o.tag=c.n*32+c.k++;o.ff=c.ff;}return o;}
  shoot(u,a,style,speed,range,dmg,o={},ox,oy){
    const c=this.ctx,sx=(ox??c?.x??u.x)+Math.cos(a)*24,sy=(oy??c?.y??u.y)+Math.sin(a)*24;
    const b=Object.assign({id:this.bid++,x:sx,y:sy,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,dist:0,max:range,dmg,owner:u,team:u.team,style,ch:this.ch,r:7,pierce:false,wall:false,hit:null},o);
    if(b.wob){b.bx=b.x;b.by=b.y;}if(b.grow)b.r0=b.r;
    if(this.ru.bounce&&this.springy(b)){b.bounce=(b.bounce||0)+this.ru.bounce;b.max*=this.ru.range;}
    this.bullets.push(this.mark(b));
  }
  /* Flummi-Regel: Prallt dieses Geschoss von Mauern ab? Nicht, was durch Mauern fliegt, zurückkommt oder am Seil hängt */
  springy(b){return !b.wall&&!b.back&&b.style!=='hook';}
  lobTo(u,x,y,kind,dmg,rad,dur){this.lob(u,Math.atan2(y-u.y,x-u.x),dist(u.x,u.y,x,y),kind,dmg,rad,dur);}
  /* Explosion (Raketen, Stachelkugeln): Schaden ringsum, auch an Kisten und Türmen */
  blast(x,y,rad,dmg,owner,team,c,ch){
    this.ev('boom',{x:Math.round(x),y:Math.round(y),r:rad,c});
    for(const u of this.units)if(u.alive&&u.team!==team&&dist(u.x,u.y,x,y)<rad+u.r)this.damage(u,dmg,owner,ch);
    this.hitTurretsIn(x,y,rad,dmg,{team});this.hitBoxesIn(x,y,rad,dmg,owner,ch);
  }
  hitBoxesIn(x,y,rad,dmg,src,ch){
    const tr=Math.ceil(rad/T)+1,cx=Math.floor(x/T),cy=Math.floor(y/T);
    for(let dx=-tr;dx<=tr;dx++)for(let dy=-tr;dy<=tr;dy++){const tx=cx+dx,ty=cy+dy;if(!crate(this.tile(tx,ty)))continue;
      if(dist(x,y,tx*T+T/2,ty*T+T/2)>rad+T*.3)continue;this.hitBox(ty*this.MW+tx,dmg,src,ch);}
  }
  /* Die Figur steht plötzlich woanders, ohne dass ihr Spieler das ausgelöst hat (Rückstoß, neu einsteigen, abgelehnter Sprung). ep zählt alle Ortswechsel, fe nur diese:
     Ein Gast muss sie erst übernommen haben, bevor seine Meldungen wieder gelten (applyRemote) */
  pushed(u){u.ep++;u.fe=(u.fe||0)+1;}
  /* Rückstoß/Ziehen (Bollwerk, Tornado) */
  knock(u,dx,dy,d,keepBall){
    if(u.npc===2||u.dash||u.ice)return;   // der Boss steht wie ein Fels, ein Eisblock ist festgefroren, und wer springt oder sprintet, ist nicht aufzuhalten
    if(!keepBall&&this.ball&&this.ball.carrier===u)this.dropBall(u,200);
    this.shove(u,dx*d,dy*d);this.pushed(u);
  }
  /* Zu sich heranziehen (Heins Angelhaken), davonrennen lassen (Buh) und in ein Huhn verwandeln (Kasimir). Der Boss lässt sich davon nicht beeindrucken.
     by am Sprint heißt: Er kommt von außen, ein Gast übernimmt so lange die Position des Gastgebers */
  loseBall(o){if(this.ball&&this.ball.carrier===o)this.dropBall(o,150);}
  reel(o,by){
    if(o.npc===2||o.dash||o.ice||!by||!by.alive)return;
    const dx=by.x-o.x,dy=by.y-o.y,d=Math.hypot(dx,dy)||1,v=880,s=Math.max(0,d-by.r-o.r-12)/v;this.loseBall(o);
    o.stunUntil=Math.max(o.stunUntil,this.time+s+.35);o.dash={vx:dx/d*v,vy:dy/d*v,t:s,soft:1,by:1};this.ev('reel',{a:by.id,b:o.id,t:Math.round(s*100)});
  }
  scare(o,x,y,sec){if(o.npc===2||o.dash||o.ice)return;this.loseBall(o);o.dash={run:1,x,y,t:sec,soft:1,by:1};o.scared=true;this.pushed(o);}
  toHen(o,sec){if(o.npc===2||o.ice||this.time<o.shieldUntil)return;this.loseBall(o);o.henUntil=this.time+sec;o.hen=true;o.bigUntil=0;o.big=false;this.sched=this.sched.filter(s=>s.u!==o);this.ev('hen',{id:o.id,x:Math.round(o.x),y:Math.round(o.y)});}
  /* Zielsuchende Geschosse (Mira): drehen sich langsam zum nächsten sichtbaren Gegner vor ihnen */
  homing(b,dt){
    const sp=Math.hypot(b.vx,b.vy)||1,ca=Math.atan2(b.vy,b.vx);let best=null,bd=380;
    for(const o of this.units){if(!o.alive||o.air||o.ghost||o.team===b.team||!this.visibleTo(o,b.owner))continue;
      const dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy);if(d<bd&&(dx*b.vx+dy*b.vy)/(d*sp+1e-6)>.15){bd=d;best=o;}}
    if(!best)return;
    const ta=Math.atan2(best.y-b.y,best.x-b.x),mx=b.home*dt;let da=Math.atan2(Math.sin(ta-ca),Math.cos(ta-ca));da=clamp(da,-mx,mx);
    b.vx=Math.cos(ca+da)*sp;b.vy=Math.sin(ca+da)*sp;
  }
  /* Abprallen von Wänden (Gummi): Richtung je nach getroffener Seite spiegeln */
  reflect(b,px,py){
    const hx=solidShot(this.tileAt(b.x,py)),hy=solidShot(this.tileAt(px,b.y));
    if(hx)b.vx=-b.vx;if(hy)b.vy=-b.vy;if(!hx&&!hy){b.vx=-b.vx;b.vy=-b.vy;}
    b.x=px;b.y=py;b.bounce--;b.wob=0;   // ab hier geradeaus: Eine Kurve würde sich beim Umdrehen spiegeln und die Karte zur Seite springen
    if(b.rehit&&b.hit){b.hit.clear();b.dmg*=.85;}
    this.ev('bounce',{x:Math.round(b.x),y:Math.round(b.y)});
  }
  /* Ende eines Geschosses: Rakete explodiert, Stachelkugel platzt in Stacheln */
  bulletEnd(b,out,hitU){
    if(b.splash)this.blast(b.x,b.y,b.splash,b.dmg,b.owner,b.team,6,b.ch);
    if(b.split){const n=b.split,a0=R()*6.28;
      for(let k=0;k<n;k++){const a=a0+k/n*Math.PI*2;
        out.push({id:this.bid++,x:b.x+Math.cos(a)*8,y:b.y+Math.sin(a)*8,vx:Math.cos(a)*900,vy:Math.sin(a)*900,dist:0,max:140,dmg:b.dmg*.27,owner:b.owner,team:b.team,style:'needle',ch:b.ch,r:5,pierce:false,wall:false,hit:null,skip:hitU||null});}
      this.ev('boom',{x:Math.round(b.x),y:Math.round(b.y),r:36,c:5});}
  }
  /* Kaktuswand (Stachel): 3 Kacheln quer zur Wurfrichtung, nur auf freiem Boden oder Busch */
  growCactus(l){
    const a=Math.atan2(l.y1-l.y0,l.x1-l.x0),px=-Math.sin(a),py=Math.cos(a),cells=new Set();
    for(const k of[-1,0,1])cells.add(Math.floor((l.y1+py*k*T)/T)*this.MW+Math.floor((l.x1+px*k*T)/T));
    for(const i of cells){const tx=i%this.MW,ty=(i/this.MW)|0,cx=tx*T+T/2,cy=ty*T+T/2;
      if(tx<0||ty<0||tx>=this.MW||ty>=this.MH||this.isBorder(tx,ty))continue;
      const v=this.map[i];if(v!==0&&v!==2&&v!==6&&v<10)continue;   // auch auf Eis und in Windbahnen
      const near=(x,y,r)=>Math.abs(x-cx)<T/2+r&&Math.abs(y-cy)<T/2+r;
      if(this.units.some(u=>u.alive&&near(u.x,u.y,u.r))||this.turrets.some(t=>near(t.x,t.y,18))||this.pickups.some(p=>near(p.x,p.y,10))||(this.ball&&near(this.ball.x,this.ball.y,BR_)))continue;
      this.tempWalls.push({i,prev:v,until:this.time+7});this.setTile(i,5);this.ev('grow',{x:cx,y:cy});
    }
  }
  /* Wer irgendwo landet oder wieder einsteigt, zertritt dort eine Kaktuswand. Sonst stünde er mitten in ihr und würde durch die Mauer dahinter geschoben.
     Der Gast räumt sie nur auf seiner Karte weg, die Meldung (und was vorher dort war) kommt vom Gastgeber */
  tread(u){
    const r=u.r;for(let y=Math.floor((u.y-r)/T);y<=Math.floor((u.y+r)/T);y++)for(let x=Math.floor((u.x-r)/T);x<=Math.floor((u.x+r)/T);x++){
      if(this.tile(x,y)!==5)continue;const i=y*this.MW+x;if(this.client){this.tiles([[i,0]]);continue;}
      const k=this.tempWalls.findIndex(w=>w.i===i);this.setTile(i,k<0?0:this.tempWalls[k].prev);if(k>=0)this.tempWalls.splice(k,1);this.ev('wilt',{x:x*T+T/2,y:y*T+T/2});
    }
  }
  later(d,u,fn){const c=this.ctx;this.sched.push({at:this.time+d,u,fn,ch:this.ch,c:c&&{...c,k:c.k++,x:undefined,y:undefined}});}
  lob(u,a,d,kind,dmg,rad,dur){
    const x1=clamp(u.x+Math.cos(a)*d,T,this.MW*T-T),y1=clamp(u.y+Math.sin(a)*d,T,this.MH*T-T);
    this.lobs.push(this.mark({id:this.bid++,x0:u.x,y0:u.y,x1,y1,t:0,dur,k:0,dmg,rad,owner:u,team:u.team,kind,ch:this.ch,m:this.mult(u)}));
  }

  attack(u,a,tx,ty,net){
    if(!u.alive||this.busy(u)||this.over)return false;
    if(this.ball&&this.ball.carrier===u)return this.kick(u,a,false);
    if(u.ammo<1)return false;
    u.ammo-=1;u.lastAtk=this.time;u.ang=a;u.shieldUntil=0;u.invisUntil=0;
    this.ev('shot',{id:u.id,t:u.type,x:Math.round(u.x),y:Math.round(u.y),a:Math.round(a*100)});
    this.withShot(net,()=>this.fireShot(u,a,tx,ty));
    return true;
  }
  fireShot(u,a,tx,ty){
    const m=this.mult(u);
    switch(u.type){
      case 'funke':for(let i=0;i<5;i++)this.shoot(u,a+(i-2)*.11+(this.rnd()-.5)*.03,'pellet',820,300,320*m,{r:6});break;
      case 'nova':this.shoot(u,a,'snipe',1250,650,1150*m,{r:7});break;
      case 'brocken':{const d=clamp(dist(u.x,u.y,tx,ty),60,420);this.lob(u,a,d,'bomb',1150*m,85,.5+d/1600);break;}
      case 'flora':for(let i=0;i<3;i++){const q=(this.rnd()-.5)*.07;this.later(i*.09,u,()=>this.shoot(u,a+q,'thorn',950,520,450*m,{r:7}));}break;
      case 'volt':this.shoot(u,a,'volt',1500,470,850*m,{r:8,chain:2});break;
      case 'glut':for(let i=0;i<7;i++)this.shoot(u,a+(this.rnd()-.5)*.6,'flame',600+this.rnd()*120,225+this.rnd()*40,140*m,{r:13,pierce:true,hit:new Set(),burn:170*m});break;
      case 'frost':this.shoot(u,a,'ice',1000,560,850*m,{r:8,slow:1.6});break;
      case 'rex':for(let i=0;i<8;i++){const q=(this.rnd()-.5)*.16;this.later(i*.07,u,()=>this.shoot(u,u.ang+q,'mini',1100,500,200*m,{r:6}));}break;
      case 'junkie':for(const k of[-1,0,1])this.shoot(u,a+k*.12,'smoke',760,460,420*m,{r:9,grow:9,wob:k?13:7,ph:k*2+this.rnd()});break;
      case 'schatten':for(const k of[-1,0,1])this.shoot(u,a+k*.16,'shuriken',1150,430,520*m,{r:8});break;
      case 'bumm':this.shoot(u,a,'rocket',900,540,950*m,{r:9,splash:82});break;
      case 'mira':for(const o of[-.07,.07])this.shoot(u,a+o,'wisp',620,520,540*m,{r:10,home:3.4});break;
      case 'gummi':for(const o of[-.06,.06])this.shoot(u,a+o,'gum',1000,620,540*m,{r:8,bounce:2});break;
      case 'wirbel':{const RR=125;this.ev('spin',{id:u.id,x:Math.round(u.x),y:Math.round(u.y),r:RR});
        for(const o of this.enemiesOf(u))if(dist(o.x,o.y,u.x,u.y)<RR+o.r)this.damage(o,1200*m,u);
        this.hitTurretsIn(u.x,u.y,RR,1200*m,u);this.hitBoxesIn(u.x,u.y,RR,800*m,u);break;}
      case 'bollwerk':this.shoot(u,a,'shieldwave',800,300,780*m,{r:24,pierce:true,hit:new Set(),knock:34});break;
      case 'stachel':this.shoot(u,a,'cball',950,500,860*m,{r:9,split:6});break;
      case 'hein':this.shoot(u,a,'puffer',760,470,1400*m,{r:9,grow:13,swell:.5});break;   // swell: so viel Anteil Schaden kommt erst mit der Strecke dazu
      case 'buddel':{const RR=128;this.ev('swipe',{id:u.id,x:Math.round(u.x),y:Math.round(u.y),a:Math.round(a*100),r:RR});
        const da=(x,y,r)=>{const dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);return d<RR+r&&(d<34||Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-a),Math.cos(Math.atan2(dy,dx)-a)))<1.08);};
        for(const o of this.enemiesOf(u))if(da(o.x,o.y,o.r)){this.damage(o,1300*m,u);const d=dist(u.x,u.y,o.x,o.y)||1;if(o.alive)this.knock(o,(o.x-u.x)/d,(o.y-u.y)/d,26);}
        for(const o of this.turrets.slice())if(o.team!==u.team&&da(o.x,o.y,18))this.damageTurret(o,1300*m);
        this.hitBoxesIn(u.x+Math.cos(a)*66,u.y+Math.sin(a)*66,64,900*m,u);break;}
      case 'kiwi':this.shoot(u,a,'boomer',820,1500,700*m,{r:13,pierce:true,hit:new Set(),back:430});break;   // back: so weit fliegt er, dann kehrt er um
      case 'buh':for(const k of[-1,1])this.shoot(u,a+k*.07,'spook',640,430,580*m,{r:12,wall:true,hit:new Set(),wob:13,ph:k*1.6});break;
      case 'kasimir':{const D=clamp(dist(u.x,u.y,tx,ty),170,480);for(const k of[-1,0,1])this.shoot(u,a,'card',900,500,520*m,{r:9,wob:k*D*.2,arc:D});break;}   // arc: nach so viel Strecke treffen sich die Bahnen
      case 'plopp':for(const k of[-1,0,1]){const v=560*(.92+this.rnd()*.16);this.shoot(u,a+k*.17+(this.rnd()-.5)*.06,'bubble',v,440,480*m,{r:14,brake:v});}break;
    }
  }
  superAtk(u,a,tx,ty,net){
    if(!u.alive||u.sup<1||this.busy(u)||this.over)return false;
    u.supN++;
    if(this.ball&&this.ball.carrier===u){u.sup=0;this.ev('super',{id:u.id,t:u.type,x:Math.round(u.x),y:Math.round(u.y)});return this.kick(u,a,true);}
    u.sup=0;u.lastAtk=this.time;u.ang=a;u.shieldUntil=0;u.invisUntil=0;
    this.ev('super',{id:u.id,t:u.type,x:Math.round(u.x),y:Math.round(u.y)});
    this.ch=AC.SUPER_BACK;try{this.withShot(net,()=>this.superShot(u,a,tx,ty));}finally{this.ch=1;}
    return true;
  }
  superShot(u,a,tx,ty){
    const m=this.mult(u),d=dist(u.x,u.y,tx,ty);
    switch(u.type){
      case 'funke':this.startAt(u);u.dash={vx:Math.cos(a)*1200,vy:Math.sin(a)*1200,t:.32,hit:new Set(),dmg:1500*m,ch:this.ch};u.ep++;break;
      case 'nova':for(const o of[-.12,0,.12])this.shoot(u,a+o,'bolt',1350,820,1300*m,{r:11,pierce:true,wall:true,hit:new Set()});break;
      case 'brocken':this.lob(u,a,clamp(d,80,520),'mega',2000*m,150,.9);break;
      case 'flora':this.lob(u,a,clamp(d,0,450),'seed',0,140,.6);break;
      case 'volt':{
        this.startAt(u);let L=clamp(dist(u.x,u.y,tx,ty),40,400),nx=u.x,ny=u.y,ok=false;
        for(;L>0;L-=12){nx=u.x+Math.cos(a)*L;ny=u.y+Math.sin(a)*L;if(this.freeSpot(nx,ny,u.r)){ok=true;break;}}
        if(!ok){nx=u.x;ny=u.y;}
        this.ev('blink',{x1:Math.round(u.x),y1:Math.round(u.y),x2:Math.round(nx),y2:Math.round(ny)});
        u.x=nx;u.y=ny;u.ep++;this.collide(u);
        for(const o of this.enemiesOf(u))if(dist(o.x,o.y,u.x,u.y)<120+o.r){this.damage(o,1000*m,u,this.ch);o.stunUntil=Math.max(o.stunUntil,this.time+.8);}
        this.hitTurretsIn(u.x,u.y,120,1000*m,u);
        this.ev('boom',{x:Math.round(u.x),y:Math.round(u.y),r:120,c:2});break;}
      case 'glut':this.lob(u,a,clamp(d,60,420),'lava',400*m,115,.6);break;
      case 'frost':{const D=clamp(d,0,520),x=clamp(u.x+Math.cos(a)*D,T,this.MW*T-T),y=clamp(u.y+Math.sin(a)*D,T,this.MH*T-T);
        this.zones.push({id:this.bid++,kind:'storm',x,y,r:150,until:this.time+3.5,dur:3.5,team:u.team,owner:u,ch:this.ch,dps:450*m,tick:0,f:1});break;}
      case 'rex':{this.turrets=this.turrets.filter(t=>t.owner!==u);
        const x=u.x+Math.cos(a)*44,y=u.y+Math.sin(a)*44,p=this.freeSpot(x,y,18)?{x,y}:{x:u.x,y:u.y};
        this.turrets.push({id:this.nid++,x:p.x,y:p.y,ang:a,team:u.team,owner:u,hp:2800*m,maxHp:2800*m,until:this.time+14,cd:.6,dmg:290*m});break;}
      case 'junkie':this.lob(u,a,clamp(d,0,440),'smokebomb',0,170,.6);break;
      case 'schatten':u.invisUntil=this.time+3.5;u.hasteUntil=this.time+3.5;u.lastAtk=-9;u.invis=u.haste=true;u.reveal=false;
        this.ev('vanish',{id:u.id,x:Math.round(u.x),y:Math.round(u.y)});break;
      case 'bumm':{const D=clamp(d,80,540),cx=clamp(u.x+Math.cos(a)*D,T,this.MW*T-T),cy=clamp(u.y+Math.sin(a)*D,T,this.MH*T-T);
        for(let i=0;i<6;i++){const rr=i===0?0:55+this.rnd()*85,aa=this.rnd()*6.28,x=cx+Math.cos(aa)*rr,y=cy+Math.sin(aa)*rr,dur=.6+this.rnd()*.15;
          this.later(i*.11,u,()=>this.lobTo(u,x,y,'rocket',650*m,72,dur));}break;}
      case 'mira':for(let i=0;i<10;i++)this.shoot(u,a+i/10*Math.PI*2,'bat',700,560,390*m,{r:9,home:4.6});break;
      case 'gummi':this.shoot(u,a,'megagum',800,1100,1200*m,{r:22,bounce:4,pierce:true,hit:new Set(),rehit:1});break;
      case 'wirbel':this.zones.push({id:this.bid++,kind:'tornado',x:u.x+Math.cos(a)*40,y:u.y+Math.sin(a)*40,r:88,vx:Math.cos(a)*230,vy:Math.sin(a)*230,
        until:this.time+2.6,dur:2.6,team:u.team,owner:u,ch:this.ch,dps:1300*m,tick:0,f:1,pull:20});break;
      case 'bollwerk':for(const o of this.units)if(o.alive&&o.team===u.team&&dist(o.x,o.y,u.x,u.y)<280){o.guardUntil=this.time+3;o.guard=true;this.heal(o,600*m,u,this.ch);}
        this.ev('guard',{id:u.id,x:Math.round(u.x),y:Math.round(u.y),r:280});break;
      case 'stachel':this.lob(u,a,clamp(d,60,480),'cactus',800*m,110,.6);break;
      case 'hein':this.shoot(u,a,'hook',1150,620,700*m,{r:11,pull:1});break;
      case 'buddel':{   // unter der Erde trifft ihn nichts. Am Ziel (der letzte freie Platz auf dem Weg dorthin) bricht er hervor: emerge
        this.startAt(u);let L=clamp(dist(u.x,u.y,tx,ty),70,430),x=u.x,y=u.y;for(;L>0;L-=10){const X=u.x+Math.cos(a)*L,Y=u.y+Math.sin(a)*L;if(this.freeSpot(X,Y,u.r)){x=X;y=Y;break;}}
        this.ev('dig',{id:u.id,x:Math.round(u.x),y:Math.round(u.y)});u.dash={fly:1,dig:1,x0:u.x,y0:u.y,x1:x,y1:y,t:0,dur:.35+dist(u.x,u.y,x,y)/700,dmg:1400*m,ch:this.ch};u.air=u.dig=true;u.ep++;break;}
      case 'kiwi':this.zones=this.zones.filter(z=>z.kind!=='orbit'||z.owner!==u);
        this.zones.push({id:this.bid++,kind:'orbit',x:u.x,y:u.y,r:125,until:this.time+4,dur:4,team:u.team,owner:u,own:u.id,ch:this.ch,dps:1000*m,tick:0,f:1});break;
      case 'buh':this.ev('boo',{id:u.id,x:Math.round(u.x),y:Math.round(u.y),r:260});
        for(const o of this.enemiesOf(u))if(dist(o.x,o.y,u.x,u.y)<260+o.r){this.damage(o,500*m,u,this.ch);if(o.alive&&this.time>=o.shieldUntil)this.scare(o,u.x,u.y,1.5);}
        this.hitTurretsIn(u.x,u.y,260,500*m,u);break;
      case 'kasimir':this.lob(u,a,clamp(d,60,480),'hat',600*m,120,.6);break;
      case 'plopp':u.bigUntil=this.time+6;u.big=true;u.tinyUntil=0;u.tiny=false;this.heal(u,800*m,null);this.ev('giant',{id:u.id,x:Math.round(u.x),y:Math.round(u.y)});break;
    }
  }
  /* Buddel bricht aus der Erde hervor */
  emerge(u,d){
    this.ev('emerge',{id:u.id,x:Math.round(u.x),y:Math.round(u.y),r:120});
    for(const o of this.enemiesOf(u)){const q=dist(o.x,o.y,u.x,u.y);if(q<120+o.r){this.damage(o,d.dmg,u,d.ch);if(o.alive)this.knock(o,(o.x-u.x)/(q||1),(o.y-u.y)/(q||1),46);}}
    this.hitTurretsIn(u.x,u.y,120,d.dmg,u);this.hitBoxesIn(u.x,u.y,120,d.dmg,u,d.ch);
  }
  land(l){
    const{x1:x,y1:y,rad}=l;
    if(l.kind==='seed'){this.zones.push({id:this.bid++,kind:'heal',x,y,r:rad,until:this.time+4.5,dur:4.5,team:l.team,owner:l.owner,ch:l.ch,dps:900*l.m,tick:0,f:1});this.ev('bloom',{x:Math.round(x),y:Math.round(y)});return;}
    if(l.kind==='smokebomb'){this.zones.push({id:this.bid++,kind:'smoke',x,y,r:rad,until:this.time+5.5,dur:5.5,team:l.team,owner:l.owner,ch:l.ch,dps:360*l.m,tick:0,f:1});this.ev('boom',{x:Math.round(x),y:Math.round(y),r:rad,c:4});return;}
    if(l.kind==='lava')this.zones.push({id:this.bid++,kind:'lava',x,y,r:rad,until:this.time+4,dur:4,team:l.team,owner:l.owner,ch:l.ch,dps:750*l.m,tick:0,f:1});
    this.ev('boom',{x:Math.round(x),y:Math.round(y),r:rad,c:l.kind==='mega'?1:l.kind==='lava'?3:l.kind==='cactus'?5:l.kind==='rocket'?6:l.kind==='rock'?7:l.kind==='ember'?9:l.kind==='hat'?11:0});
    for(const u of this.units)if(u.alive&&u.team!==l.team&&dist(u.x,u.y,x,y)<rad+u.r){this.damage(u,l.dmg,l.owner,l.ch);if(l.kind==='ember'&&u.alive&&!u.air&&!u.ghost&&!u.shield)u.burn={until:this.time+SPX.fire.burn,dps:200,src:null,ch:0};if(l.kind==='hat'&&u.alive&&!u.air&&!u.ghost)this.toHen(u,2);}
    this.hitTurretsIn(x,y,rad,l.dmg,{team:l.team});
    const tr=Math.ceil(rad/T)+1,cx=Math.floor(x/T),cy=Math.floor(y/T);
    for(let dx=-tr;dx<=tr;dx++)for(let dy=-tr;dy<=tr;dy++){
      const tx=cx+dx,ty=cy+dy;if(this.isBorder(tx,ty)||tx>=this.MW||ty>=this.MH)continue;
      if(dist(x,y,tx*T+T/2,ty*T+T/2)>rad+T*.3)continue;
      const i=ty*this.MW+tx,v=this.map[i];
      if(crate(v))this.hitBox(i,l.dmg,l.owner,l.ch);
      else if(l.kind==='mega'&&(v===1||v===2||v===5)){this.setTile(i,this.bare);this.ev('rubble',{x:tx*T+T/2,y:ty*T+T/2});}
    }
    if(l.kind==='cactus')this.growCactus(l);
  }
  chain(first,b){
    let cur=first;const hit=new Set([first]);
    for(let c=0;c<b.chain;c++){
      let n=null,nd=230;
      for(const o of this.units){if(!o.alive||o.air||o.ghost||o.team===b.team||hit.has(o))continue;const d=dist(cur.x,cur.y,o.x,o.y);if(d<nd){nd=d;n=o;}}
      if(!n)break;
      this.ev('zap',{x1:Math.round(cur.x),y1:Math.round(cur.y),x2:Math.round(n.x),y2:Math.round(n.y)});
      this.damage(n,b.dmg*.4,b.owner,b.ch*.4);hit.add(n);cur=n;
    }
  }

  /* ---------- Torjagd: Ball ---------- */
  ballCarrierId(){return this.ball&&this.ball.carrier?this.ball.carrier.id:0;}
  /* Punkt vor dem Tor, auf das ein Team schießt (Team 0 startet unten und greift oben an) */
  attackGoal(team){return{x:this.MW*T/2,y:team===0?T*1.6:this.MH*T-T*1.6};}
  ownGoal(team){return this.attackGoal(1-team);}
  ballSolid(x,y){
    const r=BR_-1,d=r*.7;
    for(const[dx,dy]of[[r,0],[-r,0],[0,r],[0,-r],[d,d],[-d,d],[d,-d],[-d,-d]]){if(solidMove(this.tileAt(x+dx,y+dy)))return true;}
    return false;
  }
  /* Ball rollen lassen: prallt von Mauern, Wasser und Kisten ab, wird langsamer. Gibt true zurück, wenn er abgeprallt ist. */
  rollBall(B,dt){
    let fr=BALL.friction,wind=null;   // auf Glatteis rollt er weiter, der Wind schiebt ihn an
    if(this.sp&&this.sp.floor){const v=this.tileAt(B.x,B.y);if(v===6)fr*=SPX.ice.ball;else if(v>=10){wind=AC.WIND_DIR[v-10];B.vx+=wind[0]*SPX.wind.ball*dt;B.vy+=wind[1]*SPX.wind.ball*dt;}}
    const sp=Math.hypot(B.vx,B.vy);if(!sp)return false;
    const n=Math.max(1,Math.ceil(sp*dt/8));let hit=false;
    for(let i=0;i<n;i++){
      const nx=B.x+B.vx*dt/n;if(this.ballSolid(nx,B.y)){B.vx*=-.6;hit=true;}else B.x=nx;
      const ny=B.y+B.vy*dt/n;if(this.ballSolid(B.x,ny)){B.vy*=-.6;hit=true;}else B.y=ny;
    }
    const f=Math.exp(-fr*dt);B.vx*=f;B.vy*=f;if(!wind&&Math.hypot(B.vx,B.vy)<12)B.vx=B.vy=0;
    return hit;
  }
  kick(u,a,power){
    const B=this.ball;if(!B||B.carrier!==u)return false;
    const sp=power?BALL.power:BALL.kick;
    let x=u.x+Math.cos(a)*18,y=u.y+Math.sin(a)*18;if(this.ballSolid(x,y)){x=u.x;y=u.y;}
    B.carrier=null;B.last=u;B.noPick=u;B.noPickUntil=this.time+.35;
    B.x=x;B.y=y;B.vx=Math.cos(a)*sp;B.vy=Math.sin(a)*sp;
    u.ang=a;u.lastAtk=this.time;u.shieldUntil=0;
    this.ev('kick',{id:u.id,x:Math.round(x),y:Math.round(y),p:power?1:0});
    return true;
  }
  dropBall(u,push){
    const B=this.ball;if(!B||B.carrier!==u)return;
    const a=R()*6.28,s=push||120;
    B.carrier=null;B.x=u.x;B.y=u.y;B.vx=Math.cos(a)*s;B.vy=Math.sin(a)*s;B.noPick=u;B.noPickUntil=this.time+.6;
    this.ev('balldrop',{x:Math.round(u.x),y:Math.round(u.y)});
  }
  ballUpdate(dt){
    const B=this.ball,t=this.time;
    if(B.carrier){const c=B.carrier;
      if(!c.alive||t<c.stunUntil||c.hen)this.dropBall(c,140);
      else{B.x=c.x+Math.cos(c.ang)*18;B.y=c.y+Math.sin(c.ang)*18;B.vx=c.vx;B.vy=c.vy;if(this.ballSolid(B.x,B.y)){B.x=c.x;B.y=c.y;}}
    }
    if(!B.carrier){
      const sp=Math.hypot(B.vx,B.vy);
      if(this.rollBall(B,dt)&&sp>260)this.ev('bounce',{x:Math.round(B.x),y:Math.round(B.y)});
      if(t>=B.lockUntil){let best=null,bd=1e9;
        for(const u of this.units){if(!u.alive||u.air||u.hen||u.ghost||u.scared||t<u.stunUntil||(B.noPick===u&&t<B.noPickUntil))continue;
          const d=dist(u.x,u.y,B.x,B.y);if(d<u.r+BR_+6&&d<bd){bd=d;best=u;}}
        if(best){B.carrier=best;B.last=best;B.vx=B.vy=0;this.ev('ballpick',{id:best.id});}
      }
    }
    // Tor: Ball steckt in der Lücke der oberen oder unteren Randmauer
    if(B.y<T-3)this.goal(0);else if(B.y>(this.MH-1)*T+3)this.goal(1);
  }
  goal(team){
    const B=this.ball;this.score[team]++;
    const sc=B.last&&B.last.team===team?B.last:null;if(sc)sc.goals++;
    this.ev('goal',{t:team,id:sc?sc.id:0,x:Math.round(B.x),y:Math.round(B.y)});
    if(this.score[team]>=BALL.goalsToWin||this.extra){this.finish({winTeam:team});return;}
    // Anstoß: alle zurück auf ihre Startplätze, Ball in die Mitte
    B.x=this.MW*T/2;B.y=this.MH*T/2;B.vx=B.vy=0;B.carrier=null;B.last=null;B.lockUntil=this.time+1.5;
    this.bullets=[];this.lobs=[];this.zones=[];this.sched=[];this.turrets=[];
    for(const u of this.units)this.respawn(u);
    // Ein Bot je Team reagiert auf das Tor
    for(const tm of[0,1]){const c=this.units.filter(u=>u.isBot&&u.team===tm);
      this.botSay(c[Math.floor(R()*c.length)],tm===team?(R()<.5?5:0):(R()<.5?3:2),.5+R()*.7,tm===team?.6:.4);}
  }
  /* Bot-Aufgabe in der Torjagd: die zwei nächsten fitten Bots holen den Ball, die anderen sichern das eigene Tor
     oder laufen mit dem eigenen Ballträger mit. null = normales Verhalten (z. B. Rückzug zum Heilen). */
  ballGoal(b){
    const ai=b.ai,B=this.ball,own=this.ownGoal(b.team),opp=this.attackGoal(b.team),call=this.callOf(b),rush=call&&call.kind==='attack';
    if(!rush&&this.keeperOf(b.team)===b)return this.keeperGoal(b);
    if(!B.carrier){
      const dB=dist(b.x,b.y,B.x,B.y);
      if(ai.retreat&&dB>220)return null;
      const mates=this.units.filter(u=>u.alive&&u.team===b.team&&(u===b||!u.ai.retreat)).sort((p,q)=>dist(p.x,p.y,B.x,B.y)-dist(q.x,q.y,B.x,B.y));
      if(rush||mates.indexOf(b)<=1||dB<220)return{x:B.x,y:B.y,stop:2,ball:true};
      if(ai.retreat)return null;
      return{x:(B.x+own.x)/2+ai.strafe*T,y:B.y*.4+own.y*.6,stop:40};
    }
    if(ai.retreat)return null;
    const c=B.carrier;
    const k=rush?.8:.5;   // „Angriff!“: weiter nach vorn laufen
    if(c.team===b.team)return{x:c.x+(opp.x-c.x)*k+ai.strafe*T*2,y:c.y+(opp.y-c.y)*k,stop:60};
    return{x:c.x+(own.x-c.x)*.3,y:c.y+(own.y-c.y)*.3,stop:20};
  }
  /* Torwart: der letzte lebende Bot eines Teams (ohne Ball). In der Verlängerung und bei Rückstand kurz vor Schluss stürmt er mit. */
  keeperOf(team){
    if(this.extra||(this.score[team]<this.score[1-team]&&this.timeLeft<20))return null;
    let k=null;for(const u of this.units)if(u.isBot&&u.alive&&u.team===team&&this.ball.carrier!==u)k=u;return k;
  }
  /* Er steht vor dem Tor zwischen Ball und Pfosten, wirft sich in Schüsse und holt freie Bälle vor dem Tor */
  keeperGoal(b){
    const B=this.ball,own=this.ownGoal(b.team),kp=this.bs.keep,off=T*(1.4+.9*kp),gy=b.team===0?this.MH*T-off:off,half=T*2.2,toGoal=b.team===0?B.vy:-B.vy,dB=dist(b.x,b.y,B.x,B.y);
    if(!B.carrier){
      const first=this.units.every(u=>!u.alive||u.team===b.team||dist(u.x,u.y,B.x,B.y)>dB*.85);
      if((dB<110&&(toGoal<150||R()<kp))||(first&&dist(own.x,own.y,B.x,B.y)<T*6.5))return{x:B.x,y:B.y,stop:2,ball:true};
      if(toGoal>150){const t=Math.abs(gy-B.y)/toGoal;   // Schuss aufs Tor: dorthin, wo der Ball ankommt
        if(t<1.3&&R()<kp)return{x:clamp(B.x+B.vx*t*.9,own.x-half,own.x+half),y:gy,stop:2,keep:true,save:true};}
    }
    return{x:own.x+clamp((B.x-own.x)*(.1+.35*kp),-half,half),y:gy,stop:8,keep:true};
  }
  /* Pass zu einem freien Mitspieler (auch zum Menschen), der näher am gegnerischen Tor steht. min = so viel näher muss er sein */
  passTo(b,min){
    const opp=this.attackGoal(b.team),d0=Math.abs(opp.y-b.y);let best=null,bs=0;
    for(const m of this.units){if(m===b||!m.alive||m.team!==b.team)continue;
      const d=dist(b.x,b.y,m.x,m.y),gain=d0-Math.abs(opp.y-m.y);if(d<150||d>540||gain<min||!this.los(b.x,b.y,m.x,m.y))continue;
      let free=1;for(const o of this.units)if(o.alive&&o.team!==b.team){   // steht ein Gegner beim Mitspieler oder in der Passbahn?
        const k=clamp(((o.x-b.x)*(m.x-b.x)+(o.y-b.y)*(m.y-b.y))/(d*d),0,1);if(dist(o.x,o.y,b.x+(m.x-b.x)*k,b.y+(m.y-b.y)*k)<(k>.8?95:55)){free=0;break;}}
      const s=free*(gain+200+(m.isBot?0:120));if(s>bs){bs=s;best=m;}}   // im Zweifel zum echten Spieler
    return best;
  }
  ballBotCarry(b){
    const ai=b.ai,bs=this.bs,opp=this.attackGoal(b.team);
    if(ai.react<=0&&this.time>(ai.passT||0)){
      ai.passT=this.time+.35;const back=dist(b.x,b.y,this.ownGoal(b.team).x,this.ownGoal(b.team).y)<T*6;   // vor dem eigenen Tor: schnell abspielen
      if(R()<(back?.75:bs.pass)){const m=this.passTo(b,back?60:110);
        if(m){const d=dist(b.x,b.y,m.x,m.y),t=d/760;this.kick(b,Math.atan2(m.y+(m.vy||0)*t-b.y,m.x+(m.vx||0)*t-b.x)+(R()-.5)*bs.ballAim*.7,false);ai.react=.5;return[0,0];}}
    }
    if(ai.aimOff===undefined||R()<.01)ai.aimOff=(R()-.5)*140;
    // Steht jemand im Tor, zielen sie auf die freie Ecke und gehen dafür näher heran
    const kp=this.units.find(o=>o.alive&&o.team!==b.team&&Math.abs(o.y-opp.y)<T*3.2&&Math.abs(o.x-opp.x)<T*3);
    const gx=opp.x+(kp?ai.aimOff*(1-bs.corner)+(kp.x>opp.x?-1:1)*T*1.9*bs.corner:ai.aimOff),shotD=kp?Math.min(bs.ballShot,340):bs.ballShot,gy=b.team===0?T*.4:this.MH*T-T*.4,d=dist(b.x,b.y,gx,gy);
    const clear=this.los(b.x,b.y,gx,gy),a=Math.atan2(gy-b.y,gx-b.x);
    if(ai.react<=0&&clear){
      if(b.sup>=1&&d<760){this.superAtk(b,a+(R()-.5)*bs.ballAim*.66,gx,gy);ai.react=.6;return[0,0];}
      if(d<shotD||(b.hp<b.maxHp*.35&&d<650)){this.kick(b,a+(R()-.5)*bs.ballAim,false);ai.react=.6;return[0,0];}
    }
    const mv=this.steer(b,opp.x,opp.y);b.ang=Math.atan2(mv[1],mv[0]);return mv;
  }

  /* ---------- Zonenkampf ---------- */
  zoneUpdate(dt){
    const h=this.hold,n=[0,0];
    for(const u of this.units)if(u.alive&&dist(u.x,u.y,h.x,h.y)<h.r+u.r*.4){n[u.team]++;u.zoneT+=dt;}
    const lead=n[0]>n[1]?0:n[1]>n[0]?1:-1;h.cont=n[0]>0&&n[1]>0;
    if(lead!==h.own){h.own=lead;if(lead>=0)this.ev('zown',{t:lead,x:h.x,y:h.y});}
    if(lead>=0){
      h.p[lead]=Math.min(100,h.p[lead]+dt*ZONE.rate*(h.cont?ZONE.contested:1)*(1+ZONE.extra*(n[lead]-n[1-lead]-1)));
      this.score=h.p.map(Math.floor);
      if(h.p[lead]>=100){this.finish({winTeam:lead});return;}
    }
    // Wandern: kurz vorher steht fest, wohin
    h.left-=dt;
    if(!h.next&&h.left<=ZONE.warn){const o=[0,1,2].filter(i=>i!==h.at);h.to=o[Math.floor(R()*o.length)];h.next=true;h.nx=ZONE.spots[h.to]*T+T/2;h.ny=h.y;this.ev('znext',{x:h.nx,y:h.ny});}
    if(h.left<=0){h.at=h.to;h.x=h.nx;h.y=h.ny;h.next=false;h.own=-1;h.cont=false;h.left=ZONE.move;this.ev('zmove',{x:h.x,y:h.y});}
  }
  /* Bot-Aufgabe im Zonenkampf: zwei halten den Kreis, der Dritte sichert davor. Kurz vor dem Wechsel läuft voraus, wer im Kreis nicht gebraucht wird. */
  zoneGoal(b){
    const h=this.hold,ai=b.ai,a=b.id*2.1,inZ=this.units.filter(u=>u!==b&&u.alive&&u.team===b.team&&dist(u.x,u.y,h.x,h.y)<h.r).length;
    const early=h.next&&this.lvl>=4&&(inZ>=1||h.left<2),x=early?h.nx:h.x,y=early?h.ny:h.y;
    if(!early&&inZ>=2)return{x:x+Math.cos(a)*70,y:y+(b.team===0?-1:1)*(h.r+60),stop:40,zone:true,front:true};
    return{x:x+Math.cos(a)*h.r*.45,y:y+Math.sin(a)*h.r*.45,stop:24,zone:true};
  }

  /* ---------- Bots ---------- */
  steer(b,gx,gy){
    if(this.losMove(b.x,b.y,gx,gy)){const dx=gx-b.x,dy=gy-b.y,d=Math.hypot(dx,dy)||1;return[dx/d,dy/d];}
    const f=this.flow(Math.floor(gx/T),Math.floor(gy/T)),MW=this.MW,tx=Math.floor(b.x/T),ty=Math.floor(b.y/T);
    let best=null,bd=f[ty*MW+tx];
    for(const[dx,dy]of DIRS8){const nx=tx+dx,ny=ty+dy;
      if(solidMove(this.tile(nx,ny)))continue;
      if(dx&&dy&&(solidMove(this.tile(tx+dx,ty))||solidMove(this.tile(tx,ty+dy))))continue;
      const v=f[ny*MW+nx];if(v>=0&&(bd<0||v<bd)){bd=v;best=[nx,ny];}}
    const cx=best?best[0]*T+T/2:gx,cy=best?best[1]*T+T/2:gy,dx=cx-b.x,dy=cy-b.y,d=Math.hypot(dx,dy)||1;
    return[dx/d,dy/d];
  }
  nearestBox(b,maxD,kind=4){
    let best=null,bd=maxD;const cx=Math.floor(b.x/T),cy=Math.floor(b.y/T),Rr=Math.ceil(maxD/T);
    const near=kind===4?this.units.filter(u=>u!==b&&u.alive&&dist(u.x,u.y,b.x,b.y)<maxD+300&&this.visibleTo(u,b)):[];   // Kisten, an denen schon jemand steht, lieber meiden
    for(let dx=-Rr;dx<=Rr;dx++)for(let dy=-Rr;dy<=Rr;dy++){const x=cx+dx,y=cy+dy;
      if(this.tile(x,y)!==kind)continue;const X=x*T+T/2,Y=y*T+T/2;let d=dist(b.x,b.y,X,Y);for(const u of near)if(dist(u.x,u.y,X,Y)<280)d+=220;if(d<bd){bd=d;best={x:X,y:Y};}}
    return best;
  }
  botGoal(b){
    const ai=b.ai,br=BR[b.type];
    // Verletzt: zurückziehen und heilen (Team: zum Startfeld, Showdown: in einen Busch). Mit Hysterese, damit sie nicht zappeln.
    const call=this.callOf(b),rush=call&&call.kind==='attack';
    if(b.hp<b.maxHp*(rush?.2:.4))ai.retreat=true;else if(b.hp>b.maxHp*(rush?.45:.85)){ai.retreat=false;ai.rp=null;}
    // Verletzt und ein Heilpilz in der Nähe: hinlaufen (nicht mit dem Ball)
    if(b.hp<b.maxHp*.6&&!(this.ball&&this.ball.carrier===b)){let hp=null,hd=650;
      for(const p of this.pickups){if(p.kind!=='heal')continue;const d=dist(b.x,b.y,p.x,p.y);if(d<hd){hd=d;hp=p;}}
      if(hp)return{x:hp.x,y:hp.y,stop:4,heal:true};}
    // Ruf eines Mitspielers: „Hilfe!“ = zu ihm laufen, „Angriff!“ = in seine Blickrichtung vorstürmen
    if(call&&!ai.retreat&&!(this.ball&&(this.ball.carrier===b||!this.ball.carrier))){const u=call.u;
      if(call.kind==='help'){if(dist(b.x,b.y,u.x,u.y)>150)return{x:u.x,y:u.y,stop:120,call:true};}
      else if(!this.ball){const c=(v,m)=>Math.min(m-T*1.5,Math.max(T*1.5,v));
        return{x:c(u.x+Math.cos(u.ang)*330-Math.sin(u.ang)*ai.strafe*70,this.MW*T),y:c(u.y+Math.sin(u.ang)*330+Math.cos(u.ang)*ai.strafe*70,this.MH*T),stop:50,call:true};}}
    if(this.mode==='ball'){const g=this.ballGoal(b);if(g)return g;}
    if(this.boss){const g=this.reviveGoal(b);if(g)return g;}
    // Zonenkampf: Steht der Gegner kurz vor dem Sieg, wird nicht mehr zurückgezogen
    if(this.hold){if(this.hold.p[1-b.team]>80&&b.hp>b.maxHp*.15)ai.retreat=false;if(!ai.retreat)return this.zoneGoal(b);}
    if(ai.retreat){
      if(this.teams){if(!ai.rp){const d=dist(b.x,b.y,b.spawn.x,b.spawn.y),k=Math.min(1,T*7/(d||1));ai.rp={x:b.x+(b.spawn.x-b.x)*k,y:b.y+(b.spawn.y-b.y)*k};}
        return{x:ai.rp.x,y:ai.rp.y,stop:50,retreat:true};}
      const bu=this.nearestBox(b,420,2);if(bu&&Math.abs(bu.x-this.MW*T/2)<this.safeHalf()-80&&Math.abs(bu.y-this.MH*T/2)<this.safeHalf()-80)return{x:bu.x,y:bu.y,stop:8,retreat:true};
    }
    let pk=null,pd=this.mode==='gems'?950:450;
    for(const p of this.pickups){if(p.t<.4||p.kind==='heal')continue;if(this.mode==='gems'&&p.kind!=='gem')continue;const d=dist(b.x,b.y,p.x,p.y);if(d<pd){pd=d;pk=p;}}
    if(this.mode==='showdown'){
      if(pk)return{x:pk.x,y:pk.y,stop:4};
      const bx=b.cubes<this.bs.boxMax&&this.nearestBox(b,750);
      if(bx)return{x:bx.x,y:bx.y,box:true,stop:br.over||this.losBox(b.x,b.y,bx.x,bx.y)?br.range*.55:30};   // verdeckt: weiter um die Ecke laufen
      const s=this.safeHalf(),c=this.MW*T/2;
      if(!ai.wander||R()<.03||Math.abs(ai.wander.x-c)>s-150||Math.abs(ai.wander.y-c)>s-150)
        ai.wander={x:c+(R()-.5)*Math.max(200,s*1.2),y:c+(R()-.5)*Math.max(200,s*1.2)};
      return{x:ai.wander.x,y:ai.wander.y,stop:60};
    }
    const cx=this.MW*T/2,cy=this.MH*T/2,home=b.spawn;
    if(this.mode==='gems'){
      if(b.gems>=3&&this.score[b.team]>=this.score[1-b.team]&&this.score[b.team]>=6)return{x:home.x,y:home.y+(b.team===0?-T*2:T*2),stop:70};
      if(pk)return{x:pk.x,y:pk.y,stop:4};
      if(!ai.wander||R()<.02)ai.wander={x:cx+(R()-.5)*T*5,y:cy+(b.team===0?1:-1)*T*(1+R()*3)};
      return{x:ai.wander.x,y:ai.wander.y,stop:40};
    }
    if(!ai.wander||R()<.02)ai.wander={x:cx+(R()-.5)*T*12,y:cy+(b.team===0?1:-1)*T*(R()*5)};
    return{x:ai.wander.x,y:ai.wander.y,stop:50};
  }
  bot(b,dt){
    const ai=b.ai,br=BR[b.type],bs=this.bs;
    ai.think-=dt;ai.react-=dt;ai.dodgeT-=dt;
    if(ai.think<=0){
      ai.think=.15+R()*.15;
      let best=null,bsc=1e9;const call=this.callOf(b),sd=this.mode==='showdown';
      for(const u of this.units){
        if(!u.alive||u.air||u.ghost||u.team===b.team||!this.visibleTo(u,b))continue;
        const d=dist(b.x,b.y,u.x,u.y);
        // Showdown: erst sammeln, dann kämpfen; Stärkeren gehen sie aus dem Weg (wer getroffen wird, wehrt sich aber)
        const maxD=this.boss?2000:!sd?900:this.time-b.lastHit<2?650:this.time<bs.farm?220:u.hp*this.mult(u)>b.hp*this.mult(b)*1.15?320:560;
        if(d>maxD)continue;
        let s=d*(u.hp<u.maxHp*.35?.7:1);if(!u.isBot)s*=bs.humanAvoid;if(u.gems>0)s*=.75;if(this.time<u.shieldUntil)s*=2.5;if(u.hen)s*=.7;
        if(this.ball&&this.ball.carrier===u)s*=.4;
        if(u.npc===2)s=Math.max(20,s-40);else if(u.npc&&d<300)s*=.6;   // Kiesel, die nah sind, zuerst
        if(call){if(call.kind==='help')s=dist(call.u.x,call.u.y,u.x,u.y)+s*.35;else s*=.8;}
        if(this.teams&&bs.focus)for(const a of this.units)if(a!==b&&a.alive&&a.team===b.team&&a.ai.tgt===u){s*=.8;break;}
        if(s<bsc){bsc=s;best=u;}
      }
      for(const t of this.turrets){if(t.team===b.team)continue;const d=dist(b.x,b.y,t.x,t.y)*1.4;if(d<700&&d<bsc){bsc=d;best=t;}}
      // Zu Hilfe eilen geht vor: Gegner außerhalb der Reichweite unterwegs links liegen lassen
      if(best&&call&&call.kind==='help'&&dist(b.x,b.y,call.u.x,call.u.y)>330&&dist(b.x,b.y,best.x,best.y)>br.range)best=null;
      ai.tgt=best;
      ai.goal=this.botGoal(b);
      // Gedächtnis (ab Stufe 3): Verschwindet ein Gegner im Busch, sucht der Bot dort kurz nach ihm
      if(best&&best.r){ai.seen={x:best.x,y:best.y,vx:best.vx||0,vy:best.vy||0,t:this.time,u:best};}
      else if(ai.seen&&bs.hunt>0&&this.mode!=='ball'&&!ai.retreat&&!(ai.goal&&(ai.goal.stop===4||ai.goal.call||(ai.goal.zone&&!ai.goal.front)))){
        const sn=ai.seen,el=Math.min(1,this.time-sn.t),hx=sn.x+sn.vx*el,hy=sn.y+sn.vy*el;
        if(!sn.u.alive||this.time-sn.t>bs.hunt||dist(b.x,b.y,hx,hy)<50)ai.seen=null;
        else ai.goal={x:hx,y:hy,stop:40,hunt:true};
      }
      if(bs.dodge>0&&ai.dodgeT<=0){
        for(const bl of this.bullets){if(bl.team===b.team)continue;
          const dx=b.x-bl.x,dy=b.y-bl.y,d=Math.hypot(dx,dy);if(d>260||d<10)continue;
          const sp=Math.hypot(bl.vx,bl.vy);if((bl.vx*dx+bl.vy*dy)/(sp*d)>.94&&R()<bs.dodge){ai.dodgeT=.28;ai.dodge=Math.atan2(bl.vy,bl.vx)+(R()<.5?1:-1)*Math.PI/2;break;}}
      }
      if(R()<.1)ai.strafe*=-1;
      if(b.type==='flora'&&b.sup>=1&&!(this.ball&&this.ball.carrier===b)){
        for(const a of this.units)if(a.alive&&a.team===b.team&&a.hp<a.maxHp*.5&&dist(a.x,a.y,b.x,b.y)<420){this.superAtk(b,Math.atan2(a.y-b.y,a.x-b.x),a.x,a.y);break;}
      }
    }
    if(this.time<b.stunUntil){b.vx=b.vy=0;return;}
    let mx=0,my=0;
    const tg=ai.tgt&&ai.tgt.alive!==false&&ai.tgt.hp>0&&(ai.tgt.alive||this.turrets.includes(ai.tgt))?ai.tgt:null;
    let grab=null,carry=null;
    if(this.ball&&this.ball.carrier===b)carry=this.ballBotCarry(b);
    else if(this.mode==='ball'&&ai.goal&&ai.goal.ball&&!this.ball.carrier){const B=this.ball;grab={x:B.x+B.vx*.25,y:B.y+B.vy*.25};}
    if(this.mode==='gems'&&ai.goal&&!ai.goal.box&&ai.goal.stop===4){const gd=dist(b.x,b.y,ai.goal.x,ai.goal.y);
      if(gd<260&&(!tg||dist(b.x,b.y,tg.x,tg.y)>gd+60))grab=ai.goal;}
    if(!carry&&ai.goal&&ai.goal.heal&&dist(b.x,b.y,ai.goal.x,ai.goal.y)<420)grab=ai.goal;   // Heilpilz holen, auch im Kampf
    if(ai.goal&&ai.goal.revive)grab=ai.goal;   // besiegtem Mitspieler helfen
    if(carry){[mx,my]=carry;}
    else if(grab){[mx,my]=grab.revive&&dist(b.x,b.y,grab.x,grab.y)<grab.stop?[0,0]:this.steer(b,grab.x,grab.y);if(mx||my)b.ang=Math.atan2(my,mx);
      if(tg&&b.ammo>=1&&ai.react<=0&&dist(b.x,b.y,tg.x,tg.y)<BR[b.type].range*.9&&(br.over||this.los(b.x,b.y,tg.x,tg.y))){
        this.attack(b,Math.atan2(tg.y-b.y,tg.x-b.x)+(R()-.5)*.3,tg.x,tg.y);ai.react=.6+R()*.5;}
    }else if(tg){
      const dx=tg.x-b.x,dy=tg.y-b.y,dc=Math.hypot(dx,dy)||1,ux=dx/dc,uy=dy/dc,d=Math.max(1,dc-((tg.r||20)-20));   // d: bis zum Rand gerechnet, der Boss ist groß
      const clear=!!br.over||this.los(b.x,b.y,tg.x,tg.y);
      const want=br.range*br.want*(ai.call&&ai.call.kind==='attack'?.75:1);
      if(!clear||d>br.range*1.05){[mx,my]=this.steer(b,tg.x,tg.y);if(clear&&d<br.range*1.05){mx*=.6;my*=.6;}}
      else{const f=d>want?1:(d<want*.6?-1:0);mx=ux*f-uy*ai.strafe*.75;my=uy*f+ux*ai.strafe*.75;}
      if(b.hen||b.ghost&&b.hp<b.maxHp*.5||(b.hp<b.maxHp*.3||(b.gems>=4&&b.hp<b.maxHp*.55))&&(tg.hp===undefined||tg.hp>b.hp*.8)&&d<br.range*1.3){mx=-ux-uy*ai.strafe*.5;my=-uy+ux*ai.strafe*.5;}
      const rng=br.range*(b.type==='brocken'?1:.95),keg=this.kegs&&ai.react<=0&&b.ammo>=1?this.kegShot(b,tg,rng):null;
      if(keg&&R()<bs.trick){this.attack(b,Math.atan2(keg.y-b.y,keg.x-b.x),keg.x,keg.y);ai.react=bs.react+R()*bs.reactR;}   // Wüste: Fass neben dem Gegner
      else if(d<rng&&b.ammo>=1&&ai.react<=0&&clear&&!(b.invis&&d>200)&&!(tg.rub&&(b.id*7919+Math.round(tg.rubUntil*10)*3571)%997/997<bs.trick)){
        const tt=b.type==='brocken'?.5+d/1600:d/br.bulletSpeed,lead=bs.lead;
        const px=tg.x+(tg.vx||0)*tt*lead,py=tg.y+(tg.vy||0)*tt*lead;
        this.attack(b,Math.atan2(py-b.y,px-b.x)+(R()-.5)*bs.spread,px,py);
        ai.react=bs.react+R()*bs.reactR;
      }
      // Eine Kiste steht im Weg: aufschießen, statt davor zu warten
      else if(!clear&&this.boxHp&&d<rng&&b.ammo>=Math.min(1.5,b.maxAmmo||3)&&ai.react<=0){const k=this.boxBetween(b.x,b.y,tg.x,tg.y);if(k){this.attack(b,Math.atan2(k.y-b.y,k.x-b.x),k.x,k.y);ai.react=.4+R()*.4;}}
      if(b.sup>=1&&R()<.4*dt*10*bs.superUse){
        const t=b.type;let ok=false;
        if(t==='funke')ok=d<330&&clear;else if(t==='nova')ok=d<800;else if(t==='brocken')ok=d<500;
        else if(t==='flora')ok=b.hp<b.maxHp*.6;else if(t==='volt')ok=d<380;else if(t==='glut')ok=d<400;
        else if(t==='frost')ok=d<500;else if(t==='rex')ok=d<520;
        else if(t==='junkie')ok=d<440||b.hp<b.maxHp*.35;else if(t==='schatten')ok=d<650&&d>160;else if(t==='bumm')ok=d<540&&d>110;
        else if(t==='mira')ok=d<400;else if(t==='gummi')ok=d<700&&clear;else if(t==='wirbel')ok=d<480&&clear;
        else if(t==='bollwerk')ok=d<420||b.hp<b.maxHp*.5;else if(t==='stachel')ok=d<480;
        else if(t==='hein')ok=d<540&&d>130&&this.los(b.x,b.y,tg.x,tg.y);else if(t==='buddel')ok=d<390&&d>90;else if(t==='kiwi')ok=d<210;
        else if(t==='buh')ok=d<220;else if(t==='kasimir')ok=d<460;else if(t==='plopp')ok=d<380||b.hp<b.maxHp*.45;
        const self=t==='flora'||t==='bollwerk'||t==='kiwi'||t==='buh'||t==='plopp'||(t==='junkie'&&b.hp<b.maxHp*.35);
        if(ok){if(self)this.superAtk(b,0,b.x,b.y);else this.superAtk(b,Math.atan2(dy,dx),tg.x,tg.y);}
      }
      b.ang=Math.atan2(dy,dx);
    }else if(ai.goal){
      const g=ai.goal,d=dist(b.x,b.y,g.x,g.y);
      if(d>(g.stop||40))[mx,my]=this.steer(b,g.x,g.y);
      if(mx||my)b.ang=Math.atan2(my,mx);
      if(g.hunt&&bs.bushShot&&d<br.range*.85&&b.ammo>=Math.min(1.5,b.maxAmmo||3)&&ai.react<=0&&(br.over||this.los(b.x,b.y,g.x,g.y))){
        b.ang=Math.atan2(g.y-b.y,g.x-b.x);this.attack(b,b.ang+(R()-.5)*.2,g.x,g.y);ai.react=.7+R()*.5;}
      if(g.box){b.ang=Math.atan2(g.y-b.y,g.x-b.x);
        if(d<Math.max(br.range*.85,T+b.r+8)&&b.ammo>=Math.min(1.5,b.maxAmmo||3)&&ai.react<=0&&(br.over||this.losBox(b.x,b.y,g.x,g.y))){this.attack(b,b.ang,g.x,g.y);ai.react=.4+R()*.4;}}
    }
    // Zonenkampf: auch im Gefecht in den Kreis hinein bzw. darin bleiben
    if(tg&&!grab&&ai.goal&&ai.goal.zone&&!ai.goal.front){const g=ai.goal,h=this.hold,dz=dist(b.x,b.y,g.x,g.y);
      if(dz>h.r*.85){const[sx,sy]=this.steer(b,g.x,g.y),k=dz>330?.85:.65;mx=mx*(1-k)+sx*k;my=my*(1-k)+sy*k;}
      else if(dz>h.r*.45){mx=mx*.6+(g.x-b.x)/dz*.6;my=my*.6+(g.y-b.y)/dz*.6;}}
    // Torwart: auch im Gefecht vor dem Tor bleiben
    if(tg&&!grab&&!carry&&ai.goal&&ai.goal.keep){const g=ai.goal,d=dist(b.x,b.y,g.x,g.y),k=g.save?1:d>90?.9:.6,[sx,sy]=d>g.stop?this.steer(b,g.x,g.y):[0,0];mx=mx*(1-k)+sx*k;my=my*(1-k)+sy*k;}
    // Ausweichen, außer wenn der Bot gerade den Ball holt oder trägt (sonst kommt er nie an) oder einen Schuss hält
    if(ai.dodgeT>0&&!carry&&!(grab&&this.mode==='ball')&&!(ai.goal&&ai.goal.save)){mx=Math.cos(ai.dodge);my=Math.sin(ai.dodge);}
    // Gefahren meiden: gegnerische Lava- und Sturmfelder sowie einschlagende Bomben
    {let ax=0,ay=0;
      const push=(x,y,r,w)=>{let dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);if(d>=r)return;if(d<4){dx=Math.cos(ai.strafe+b.id);dy=Math.sin(ai.strafe+b.id);d=1;}const k=w*(.5+(r-d)/r);ax+=dx/d*k;ay+=dy/d*k;};
      for(const z of this.zones)if(z.team!==b.team&&z.kind!=='heal'&&(z.kind!=='frog'&&z.kind!=='pit'||(z.id*7919+b.id*3571)%997/997<bs.trick*.7))push(z.x,z.y,z.r+b.r+25,1);   // Knallfrösche übersehen sie manchmal
      for(const l of this.lobs)if(l.team!==b.team&&l.kind!=='seed'&&l.t>bs.lobSee&&(l.id*7919+b.id*3571)%997/997<bs.lobDodge)push(l.x1,l.y1,l.rad+b.r+15,1.3);
      if(this.kegs)for(const[i,f]of this.kegs)if(f.team!==b.team&&(i*7919+b.id*3571)%997/997<bs.lobDodge)push((i%this.MW)*T+T/2,Math.floor(i/this.MW)*T+T/2,SPX.keg.r+b.r+12,1.5);   // brennende Lunte
      if(this.boss)this.bossDodge(b,push,(x,y,w)=>{ax+=x*w;ay+=y*w;});
      if(ax||ay){const l=Math.hypot(ax,ay);mx=mx*.35+ax/l;my=my*.35+ay/l;}}
    if(this.mode==='showdown'&&this.time>this.gasStart-6){
      const s=this.safeHalf(),c=this.MW*T/2;
      if(Math.abs(b.x-c)>s-110||Math.abs(b.y-c)>s-110){const[sx,sy]=this.steer(b,c,c);mx=sx*1.3+mx*.25;my=sy*1.3+my*.25;}
    }
    if(R()<bs.useTrick*dt){this.botTrick(b,tg,mx,my);if(b.dash||b.stunUntil>this.time)return;}
    if(ai.stuckT>0){ai.stuckT-=dt;mx=Math.cos(ai.dir);my=Math.sin(ai.dir);}
    const ox=b.x,oy=b.y;this.moveUnit(b,mx,my,dt);
    const exp=Math.min(1,Math.hypot(mx,my))*br.speed*this.ru.speed*dt;
    if(exp>1&&dist(ox,oy,b.x,b.y)<exp*.3){ai.slowT+=dt;if(ai.slowT>(this.tileAt(b.x,b.y)>=6?.9:.35)){ai.slowT=0;ai.stuckT=.35+R()*.3;ai.dir=Math.random()*6.28;ai.strafe*=-1;}}
    else ai.slowT=0;
  }

  /* ---------- Fernsteuerung (Client meldet Position) ---------- */
  /* Position eines Gastes. ox/oy: nur für die Anzeige, damit kleine Korrekturen weich aussehen (klingt in update ab) */
  remoteMove(u,m){
    if((m.q|0)<=(u.lq||0))return;u.lq=m.q|0;
    this.applyRemote(u,+m.x||0,+m.y||0,(+m.a||0)/100,m.ep|0,+m.mx||0,+m.my||0,m.fe===undefined?undefined:m.fe|0,m.n|0);
  }
  /* fe und n (seit v3.12): Kennt der Gast alles, was seiner Figur hier zugestoßen ist? Und ist sein letzter eigener Sprung (n) hier schon angekommen?
     Sonst gilt seine Position noch nicht oder nicht mehr. Ältere Fassungen schicken nur ep */
  applyRemote(u,x,y,ang,ep,mx,my,fe,n){
    if(!u)return;u.lastRemote=this.time;
    if(u.away){u.away=false;this.pushed(u);u.ctrl.mx=u.ctrl.my=0;return;}   // wieder da: der Gast übernimmt von dort, wo der Bot ihn hingeführt hat
    u.ang=ang;
    if(!u.alive||u.dash||u.stun||(fe===undefined?ep!==u.ep:fe!==(u.fe||0)||n>(u.sq||0))){u.ctrl.mx=u.ctrl.my=0;return;}
    const d=dist(u.x,u.y,x,y),max=BR[u.type].speed*this.ru.speed*.4+40;
    if(d>max){
      if(fe!==undefined&&(u.far=(u.far||0)+1)>15){u.far=0;this.pushed(u);return;}   // eine halbe Sekunde nicht hinterhergekommen (Mauer dazwischen): Der Gast muss zurück
      x=u.x+(x-u.x)/d*max;y=u.y+(y-u.y)/d*max;
    }else u.far=0;
    const ox=u.x,oy=u.y;u.x=x;u.y=y;this.collide(u);
    u.ox=(u.ox||0)+ox-u.x;u.oy=(u.oy||0)+oy-u.y;
    u.ctrl.mx=clamp(mx,-1,1);u.ctrl.my=clamp(my,-1,1);
  }
  /* Aktion eines Gastes: Schuss (f), Super (S), Trick (K), Sprungpilz oder Mondtor (J). Sie trägt eine Nummer (n), die der Schnappschuss mit unit.sq bestätigt.
     d: Vorsprung für die Kugeln, damit der Gast trotz Leitung dort trifft, wo er hinzielt (höchstens 160 ms).
     Springt oder sprintet die Figur hier noch das letzte Stück, ist der Gast schon gelandet: Dann wartet die Aktion so lange (update). Was danach kommt, stellt sich hinten an, sonst liefe die Bestätigung rückwärts und die Figur bliebe hier stehen.
     Hat sie gerade jemand erschreckt oder am Haken (dash.by), weiß der Gast es nur noch nicht: Dann geht die Aktion nicht, kostet nichts, und er folgt gleich dem Gastgeber */
  remoteAct(u,m){
    if(u.alive&&(u.wait||u.dash&&!u.dash.by)){(u.wait=u.wait||[]).push(m);return;}
    const n=m.n|0,a=+m.a||0,x=+m.x||0,y=+m.y||0,ok=Math.hypot(+m.px-u.x,+m.py-u.y)<((m.t==='S'||m.t==='K')&&m.fe!==undefined?130:70),net=n<1?undefined:{n:n&0xfffff,id:u.id,ff:clamp(+m.d||0,0,160)/1000,x:ok?+m.px:undefined,y:ok?+m.py:undefined};
    const ep=u.ep;if(m.q>(u.lq||0))u.lq=m.q|0;   // Bewegungen, die der Gast davor geschickt hat, sind damit überholt, auch wenn sie erst noch ankommen
    if(m.t==='f')this.attack(u,a,x,y,net);else if(m.t==='S')this.superAtk(u,a,x,y,net);else if(m.t==='K')this.trick(u,a,x,y,net);else this.remoteSpot(u,m.k|0);
    u.sq=n;if(m.t==='f'||m.fe===undefined)return;
    /* Hat der Sprung (oder Super) die Figur hier und beim Gast versetzt? Dann enden beide am selben Ort, und ein Rückstoß kurz davor spielt keine Rolle mehr. Nur auf einer Seite: Es gilt, was hier passiert ist */
    const hier=u.ep!==ep,dort=m.t==='J'||!!m.mv,ziel=m.t!=='K'||!AC.TRICKS[u.type].min||dist(u.air?u.dash.x1:u.x,u.air?u.dash.y1:u.y,x,y)<30;   // Volt und Mira: Hat der Gastgeber einen anderen Platz genommen?
    if(hier&&dort&&ziel&&(m.t==='J'||ok))u.fe=m.fe|0;else if(hier||dort)this.pushed(u);
  }
  /* So weit ist ein Geschoss, das eine Kurve fliegt, gerade seitlich von seiner geraden Bahn (bx,by) weg */
  curve(b){return b.arc?Math.sin(Math.PI*b.dist/b.arc)*b.wob:Math.sin(b.dist*.024+(b.ph||0))*b.wob*Math.min(1,b.dist/140);}
  /* Ein Geschoss dt Sekunden weiterfliegen lassen (kleine Schritte, damit nichts durch Wände geht). Nutzt auch der Gast (client.js), dort ohne Wirkung. */
  stepBullet(b,dt,out){
    if(b.home)this.homing(b,dt);
    if(b.brake){const k=b.brake*Math.max(.09,1-b.dist/b.max)/(Math.hypot(b.vx,b.vy)||1);b.vx*=k;b.vy*=k;}   // Blubberblasen werden immer langsamer
    if(b.ret){const o=b.owner,d=dist(b.x,b.y,o.x,o.y);if(!o.alive||d<24){b.dead=true;return;}b.vx=(o.x-b.x)/d*820;b.vy=(o.y-b.y)/d*820;}   // Bumerang auf dem Rückweg
    const sp=Math.hypot(b.vx,b.vy)||1,step=sp*dt,n=Math.ceil(step/12);
    for(let i=0;i<n&&!b.dead;i++){
      const px=b.x,py=b.y;b.dist+=step/n;
      if(b.wob){const off=this.curve(b);b.bx+=b.vx*dt/n;b.by+=b.vy*dt/n;b.x=b.bx-b.vy/sp*off;b.y=b.by+b.vx/sp*off;}
      else{b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;}
      if(b.ret&&dist(b.x,b.y,b.owner.x,b.owner.y)<24){b.dead=true;return;}   // gefangen
      if(b.grow)b.r=b.r0+b.grow*Math.min(1,b.dist/b.max);
      if(b.dist>b.max){b.dead=true;this.bulletEnd(b,out);break;}
      if(b.back&&!b.ret&&b.dist>=b.back){this.turnRound(b);return this.stepBullet(b,dt*(1-(i+1)/n),out);}   // die restliche Zeit fliegt er schon zurück. Ein Gast rechnet ihn auf einmal um die ganze Leitungszeit voraus
      const tx=Math.floor(b.x/T),ty=Math.floor(b.y/T),tv=this.tile(tx,ty),ti=ty*this.MW+tx;
      if(solidShot(tv)){
        if(b.bounce>0){if(crate(tv))this.hitBox(ti,b.dmg*.5,b.owner,b.ch);this.reflect(b,px,py);continue;}
        if(b.back&&!b.ret){if(crate(tv))this.hitBox(ti,b.dmg,b.owner,b.ch);else this.ev('spark',{x:Math.round(b.x),y:Math.round(b.y)});b.x=px;b.y=py;this.turnRound(b);return this.stepBullet(b,dt*(1-(i+1)/n),out);}
        if(b.wall&&!this.isBorder(tx,ty)){if(crate(tv)&&!b.hit.has('b'+ti)){b.hit.add('b'+ti);this.hitBox(ti,b.dmg,b.owner,b.ch);}}
        else{if(!b.splash){if(crate(tv))this.hitBox(ti,b.dmg,b.owner,b.ch);else this.ev('spark',{x:Math.round(b.x),y:Math.round(b.y)});}
          b.x=px;b.y=py;b.dead=true;this.bulletEnd(b,out);break;}
      }
      for(const u of this.units){
        if(!u.alive||u.air||u.ghost||u.team===b.team||u===b.skip)continue;
        if(b.pierce&&b.hit.has(u))continue;
        if(dist(b.x,b.y,u.x,u.y)<(u.big?u.r*1.35:u.tiny?u.r*.75:u.r)*(u.npc?1:this.ru.hit)+b.r){
          if(u.rub){this.turnBack(b,u);continue;}   // Gummihaut
          if(b.splash){b.dead=true;this.bulletEnd(b,out);break;}
          this.damage(u,b.swell?b.dmg*(1-b.swell+b.swell*Math.min(1,b.dist/b.max)):b.dmg,b.owner,b.ch);
          if(b.pull&&u.alive&&this.time>=u.shieldUntil)this.reel(u,b.owner);
          if(b.slow&&u.alive)u.slowUntil=Math.max(u.slowUntil,this.time+b.slow);
          if(b.burn&&u.alive)u.burn={until:this.time+2.5,dps:b.burn,src:b.owner,ch:b.ch};
          if(b.knock&&u.alive)this.knock(u,b.vx/sp,b.vy/sp,b.knock);
          if(b.chain)this.chain(u,b);
          this.ev('hit',{x:Math.round(b.x),y:Math.round(b.y),s:STY[b.style]});
          if(b.pierce)b.hit.add(u);else{b.dead=true;this.bulletEnd(b,out,u);break;}
        }
      }
      if(b.dead)break;
      for(const tr of this.turrets){
        if(tr.team===b.team||(b.pierce&&b.hit.has(tr)))continue;
        if(dist(b.x,b.y,tr.x,tr.y)<20+b.r){
          if(b.splash){b.dead=true;this.bulletEnd(b,out);break;}
          this.damageTurret(tr,b.dmg);if(b.pierce)b.hit.add(tr);else{b.dead=true;this.bulletEnd(b,out);break;}}
      }
    }
  }

  /* Kiwis Bumerang dreht um: Jetzt kann er alle noch einmal treffen, und Mauern halten ihn nicht mehr auf */
  turnRound(b){b.ret=true;b.wall=true;b.hit.clear();b.vx=-b.vx;b.vy=-b.vy;}

  /* ---------- Hauptschleife ---------- */
  update(dt){
    if(this.over)return;
    this.time+=dt;const t=this.time;
    for(let i=this.sched.length-1;i>=0;i--){const s=this.sched[i];if(t>=s.at){this.sched.splice(i,1);if(s.u.alive&&t>=s.u.stunUntil&&t>=s.u.henUntil&&t>=s.u.ghostUntil){this.ctx=s.c||null;this.ch=s.ch;s.fn();this.ctx=null;this.ch=1;}}}
    this.trickUpdate();
    const sh=this.safeHalf(),cx=this.MW*T/2,cy=this.MH*T/2;
    for(const u of this.units){
      if(!u.alive){if(this.teams&&u.respawnAt>0&&t>=u.respawnAt)this.respawn(u);continue;}
      u.flash=Math.max(0,u.flash-dt);if(u.ox||u.oy){const k=u.epO!==u.ep?0:Math.exp(-dt*14);u.ox*=k;u.oy*=k;u.epO=u.ep;}
      if(u.npc===2)u.stunUntil=0;   // betäuben kann ihn nur eine Mauer (boss.js)
      u.stun=t<u.stunUntil;u.slow=t<u.slowUntil;u.shield=t<u.shieldUntil;u.invis=t<u.invisUntil;u.haste=t<u.hasteUntil;u.guard=t<u.guardUntil;
      u.ghost=t<u.ghostUntil;u.hen=t<u.henUntil;u.big=t<u.bigUntil;u.tiny=t<u.tinyUntil;u.scared=!!(u.dash&&u.dash.run);
      if(u.wait&&!(u.dash&&!u.dash.by)){const q=u.wait;u.wait=null;for(const m of q)this.remoteAct(u,m);}
      if(u.air){const d=u.dash;if(AC.flyStep(d,u,dt)){u.dash=null;u.air=u.dig=false;u.vx=u.vy=0;u.ep++;this.tread(u);this.collide(u);if(d.dig)this.emerge(u,d);else this.ev('land',{id:u.id,x:Math.round(u.x),y:Math.round(u.y)});}}   // Sprungpilz, Besenritt, Tunnel
      else if(u.dash){
        const d=u.dash;d.t-=dt;
        if(d.run){const a=Math.atan2(u.y-d.y,u.x-d.x);u.ang=a;this.moveUnit(u,Math.cos(a),Math.sin(a),dt);}   // erschrocken: weg von hier
        else{this.shove(u,d.vx*dt,d.vy*dt);u.walk+=dt*(d.by?0:30);}
        if(!d.soft){for(const o of this.units)if(o!==u&&o.alive&&!o.air&&!o.ghost&&o.team!==u.team&&!d.hit.has(o)&&dist(u.x,u.y,o.x,o.y)<u.r+o.r+6){
          d.hit.add(o);if(this.ball&&this.ball.carrier===o)this.dropBall(o,260);this.damage(o,d.dmg,u,d.ch);if(o.npc===2||o.dash||o.ice)continue;const dd=dist(u.x,u.y,o.x,o.y)||1;this.shove(o,(o.x-u.x)/dd*55,(o.y-u.y)/dd*55);this.pushed(o);}
        for(const tr of this.turrets.slice())if(tr.team!==u.team&&!d.hit.has(tr)&&dist(u.x,u.y,tr.x,tr.y)<u.r+24){d.hit.add(tr);this.damageTurret(tr,d.dmg);}
        const fx=u.x+Math.cos(u.ang)*28,fy=u.y+Math.sin(u.ang)*28,tx=Math.floor(fx/T),ty=Math.floor(fy/T);
        if(crate(this.tile(tx,ty))&&!d.hit.has('b'+tx+','+ty)){d.hit.add('b'+tx+','+ty);this.hitBox(ty*this.MW+tx,d.dmg*.6,u,d.ch);}}
        if(d.t<=0){u.dash=null;u.scared=false;if(d.by)this.pushed(u);else u.ep++;}
      }else if(!u.stun){
        if(u.remote&&!u.away&&t-(u.lastRemote??t)>3.5){u.away=true;u.ai.tgt=u.ai.goal=null;u.ai.think=0;}   // Handy gesperrt oder Verbindung weg: der Bot übernimmt so lange
        if(u.npc)this.npcBot(u,dt);
        else if(u.dummy)this.dummyBot(u,dt);
        else if(u.isBot||u.away)this.bot(u,dt);
        else if(!u.remote||t-(u.lastRemote??-9)<.2)this.moveUnit(u,u.ctrl.mx,u.ctrl.my,dt);   // Gäste laufen zwischen zwei Meldungen in ihrer Richtung weiter
        else u.vx=u.vy=0;
      }else{u.vx=u.vy=0;}
      if(!u.alive)continue;
      if(this.sp&&!(u.remote&&!u.away)){const k=this.spotOf(u);if(k>=0)this.useSpot(u,k);}   // Gäste melden das selbst (remoteSpot)
      {const ma=u.maxAmmo||3;if(u.ammo<ma)u.ammo=Math.min(ma,u.ammo+dt/(BR[u.type].reload*this.ru.reload*(u.isBot?this.bs.reload:1)));}
      if(!u.npc&&t-u.lastHit>3&&t-u.lastAtk>3&&u.hp<u.maxHp&&!u.burn)u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.13*dt);
      if(u.burn){if(t>u.burn.until)u.burn=null;else{u.burnT+=dt;if(u.burnT>=.5){u.burnT=0;this.damage(u,u.burn.dps*.5,u.burn.src,u.burn.ch);}}}
      u.burning=!!u.burn;
      if(this.mode==='showdown'&&!u.air&&(Math.abs(u.x-cx)>sh||Math.abs(u.y-cy)>sh)){
        u.gasT+=dt;if(u.gasT>=.5){u.gasT=0;this.damage(u,500+Math.floor((t-this.gasStart)/20)*150,null);}
      }else u.gasT=0;
      if(!u.alive)continue;
      if(u.npc){u.inBush=false;u.reveal=true;continue;}   // sammelt nichts ein und versteckt sich nicht
      if(!u.air)for(const p of this.pickups){
        if(p.taken||p.t<.35||dist(u.x,u.y,p.x,p.y)>u.r+18)continue;
        if(p.kind==='heal'&&u.hp>=u.maxHp)continue;   // volle Lebenspunkte: Pilz bleibt für andere stehen
        p.taken=true;
        if(p.kind==='cube'){const h=BR[u.type].hp*.1*u.pw*this.ru.hp;u.cubes++;u.maxHp+=h;u.hp+=h;}
        else if(p.kind==='heal'){u.healN++;this.heal(u,u.maxHp*AC.HEAL_ITEM.amount,null);if(p.spot){p.spot.item=null;p.spot.next=t+AC.HEAL_ITEM.every;}}
        else{u.gems++;u.gemN++;}
        this.ev('pick',{id:u.id,x:Math.round(p.x),y:Math.round(p.y),c:p.kind==='gem'?1:p.kind==='heal'?2:0});
      }
      u.inBush=!u.air&&(this.tileAt(u.x,u.y)===2||this.inSmoke(u));u.reveal=t-u.lastAtk<1||t-u.lastHit<.6||(this.ball!==null&&this.ball.carrier===u);
    }
    this.pickups=this.pickups.filter(p=>!p.taken);
    // Heilpilze wachsen an ihren Stellen nach
    for(const s of this.healSpots)if(!s.item&&t>=s.next){const p={id:this.pid++,kind:'heal',x:s.x,y:s.y,vx:0,vy:0,t:0,spot:s};s.item=p;this.pickups.push(p);this.ev('sprout',{x:Math.round(s.x),y:Math.round(s.y)});}
    for(const p of this.pickups){
      p.t+=dt;if(p.vx||p.vy){const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;
        if(solidMove(this.tileAt(nx,ny))){p.vx=p.vy=0;}else{p.x=nx;p.y=ny;}
        p.vx*=Math.pow(.02,dt);p.vy*=Math.pow(.02,dt);if(Math.hypot(p.vx,p.vy)<5)p.vx=p.vy=0;}
    }
    // Geschütztürme
    for(const tr of this.turrets.slice()){
      if(t>tr.until||!tr.owner){this.turrets=this.turrets.filter(o=>o!==tr);this.ev('boom',{x:Math.round(tr.x),y:Math.round(tr.y),r:50,c:0});continue;}
      tr.cd-=dt;let best=null,bd=520;
      for(const o of this.units){if(!o.alive||o.air||o.ghost||o.team===tr.team||!this.visibleTo(o,tr.owner))continue;const d=dist(tr.x,tr.y,o.x,o.y);
        if(d<bd&&this.los(tr.x,tr.y,o.x,o.y)){bd=d;best=o;}}
      if(best){tr.ang=Math.atan2(best.y-tr.y,best.x-tr.x);
        if(tr.cd<=0){tr.cd=.5;this.shoot(tr.owner,tr.ang,'turret',1000,520,tr.dmg,{r:6,ch:0},tr.x,tr.y);this.ev('shot',{id:0,t:'turret',x:Math.round(tr.x),y:Math.round(tr.y)});}}
    }
    // Geschosse
    const spawned=[];
    for(const b of this.bullets){const d=b.ff?dt+b.ff:dt;b.ff=0;this.stepBullet(b,d,spawned);}
    if(spawned.length)for(const b of spawned)this.bullets.push(b);
    this.bullets=this.bullets.filter(b=>!b.dead);
    for(const l of this.lobs){l.t+=dt+(l.ff||0);l.ff=0;l.k=Math.min(1,l.t/l.dur);if(l.t>=l.dur){l.dead=true;this.land(l);}}
    this.lobs=this.lobs.filter(l=>!l.dead);
    for(const z of this.zones){
      z.f=Math.max(0,(z.until-t)/z.dur);if(z.kind==='frog'||z.kind==='pit'){this.frogStep(z);continue;}z.tick-=dt;
      if(z.own){z.x=z.owner.x;z.y=z.owner.y;if(!z.owner.alive)z.until=0;}   // Bumerang-Kreis: läuft mit
      if(z.vx||z.vy){const nx=z.x+z.vx*dt,ny=z.y+z.vy*dt;
        if(!solidMove(this.tileAt(nx,z.y)))z.x=nx;else z.vx=0;
        if(!solidMove(this.tileAt(z.x,ny)))z.y=ny;else z.vy=0;}
      if(z.tick<=0){z.tick=.25;
        for(const u of this.units){if(!u.alive||u.air||u.ghost&&u.team!==z.team||dist(u.x,u.y,z.x,z.y)>z.r+u.r*.5)continue;
          if(z.kind==='heal'){if(u.team===z.team)this.heal(u,z.dps*.25,z.owner,z.ch);}
          else if(u.team!==z.team){if(z.kind==='trail'){if(t<(u.trHit||0))continue;u.trHit=t+.24;}   // die Flammen der Feuerspur liegen übereinander, brennen aber nur einmal
            this.damage(u,z.dps*.25,z.owner,z.ch);
            if((z.kind==='storm'||z.kind==='tornado'||z.kind==='thorns')&&u.alive)u.slowUntil=Math.max(u.slowUntil,t+.6);
            if(z.kind==='smoke'&&u.alive)u.slowUntil=Math.max(u.slowUntil,t+.4);
            if(z.kind==='tornado'&&u.alive&&z.pull){const d=dist(u.x,u.y,z.x,z.y);if(d>10)this.knock(u,z.x-u.x,z.y-u.y,Math.min(z.pull,d-8)/d,true);}
            if(z.kind==='lava'&&u.alive)u.burn={until:t+1.5,dps:200,src:z.owner,ch:z.ch};}}
      }
    }
    this.zones=this.zones.filter(z=>t<z.until);
    // Kaktuswände verschwinden wieder
    if(this.tempWalls.length){for(const w of this.tempWalls)if(t>=w.until){if(this.map[w.i]===5){this.setTile(w.i,w.prev);this.ev('wilt',{x:(w.i%this.MW)*T+T/2,y:Math.floor(w.i/this.MW)*T+T/2});}w.done=1;}this.tempWalls=this.tempWalls.filter(w=>!w.done);}
    if(this.ball)this.ballUpdate(dt);
    if(this.over)return;
    if(this.sp)this.specialUpdate(dt);
    this.modeUpdate(dt);
  }

  modeUpdate(dt){
    if(this.mode==='training'){this.bestDps=Math.max(this.bestDps,this.dps());for(const u of this.units)if(!u.isBot&&u.alive)u.sup=Math.min(1,u.sup+dt/TRAIN.sup);return;}
    const anyHuman=this.units.some(u=>!u.isBot),humansAlive=!anyHuman||this.units.some(u=>!u.isBot&&u.alive);
    if(this.mode==='showdown'){
      const alive=this.units.filter(u=>u.alive);
      if(alive.length<=1||!humansAlive){
        for(const u of alive)u.rank=1;
        if(!humansAlive&&alive.length>1){alive.sort((a,b)=>b.hp-a.hp).forEach((u,i)=>u.rank=i+1);}
        this.finish({winner:alive.length===1?alive[0].id:0});
      }
      return;
    }
    this.timeLeft-=dt;
    if(this.boss){this.bossRules(dt);return;}
    if(this.mode==='gems'){
      this.mineT-=dt;
      if(this.mineT<=0){this.mineT=7;this.toss('gem',this.MW*T/2,this.MH*T/2,R()*6.28,120+R()*90);this.ev('gemspawn',{});}
      this.score=[0,0];for(const u of this.units)if(u.alive)this.score[u.team]+=u.gems;
      const s=this.score,lead=s[0]>s[1]?0:s[1]>s[0]?1:-1;
      if(lead>=0&&s[lead]>=10){
        if(!this.countdown||this.countdown.team!==lead)this.countdown={team:lead,left:15};
        else{this.countdown.left-=dt;if(this.countdown.left<=0){this.finish({winTeam:lead});return;}}
      }else this.countdown=null;
      if(this.timeLeft<=0){this.finish({winTeam:lead});}
      return;
    }
    if(this.mode==='ball'){
      if(this.timeLeft<=0){const s=this.score;
        if(s[0]===s[1]&&!this.extra){this.extra=true;this.timeLeft=BALL.extra;this.ev('extra',{});}   // Gleichstand: Verlängerung ohne Torwarte, das nächste Tor gewinnt
        else this.finish({winTeam:s[0]>s[1]?0:s[1]>s[0]?1:-1});}
      return;
    }
    if(this.hold){
      this.zoneUpdate(dt);
      if(!this.over&&this.timeLeft<=0){const p=this.hold.p,d=p[0]-p[1];this.finish({winTeam:Math.abs(d)<.5?-1:d>0?0:1});}
      return;
    }
    if(this.mode==='bounty'&&this.timeLeft<=0){
      const s=this.score;this.finish({winTeam:s[0]>s[1]?0:s[1]>s[0]?1:-1});
    }
  }
  finish(res){
    if(this.over)return;this.over=true;
    res.mode=this.mode;if(this.rule)res.rule=this.rule;const rest=this.mode==='showdown'&&this.units.filter(u=>u.alive).length>1;   // Runde endet, bevor nur noch einer lebt (alle echten Spieler sind raus)
    res.units=this.units.filter(u=>!u.npc).map(u=>({id:u.id,pid:u.pid,name:u.name,type:u.type,lv:u.lv,team:u.team,isBot:u.isBot,kills:u.kills,deaths:u.deaths,rank:u.rank,live:rest&&u.alive?1:0,dmg:Math.round(u.dmgDone),goals:u.goals,hold:Math.round(u.zoneT),sup:u.supN,trk:u.trN,heal:u.healN,gem:u.gemN,rev:u.revN}));
    if(this.boss){const b=this.boss.u;res.boss={lvl:this.lvl,hp:Math.ceil(b.hp/b.maxHp*100),sec:Math.max(0,Math.round(this.time-BOSS.intro))};}
    if(res.winTeam===undefined)res.winTeam=-1;res.sec=Math.round(this.time);   // Dauer der Runde für die Statistik
    this.result=res;this.ev('over',{});
    // Schluss-Emotes der Bots: Sieger jubeln, Verlierer weinen oder gratulieren
    for(const u of this.units)if(u.isBot&&!u.npc&&u.alive&&R()<.6)this.ev('emo',{id:u.id,i:!this.teams||res.winTeam===u.team?(R()<.6?0:5):res.winTeam===-1?5:(R()<.6?3:5)});
  }

  /* ---------- Netz-Schnappschuss ---------- */
  snap(){
    const r=Math.round;
    return{
      tm:+this.time.toFixed(3),
      u:this.units.filter(u=>u.npc!==1||u.alive).map(u=>[u.id,r(u.x+(u.ox||0)),r(u.y+(u.oy||0)),r(u.ang*100),Math.ceil(u.hp),r(u.maxHp),Math.floor(u.ammo*20),Math.floor(u.sup*100),u.cubes,
        (u.alive?1:0)|(u.dash?2:0)|(u.stun?4:0)|(u.slow?8:0)|(u.burning?16:0)|(u.inBush?32:0)|(u.reveal?64:0)|(u.shield?128:0)|(u.flash>0?256:0)|(u.invis?512:0)|(u.haste?1024:0)|(u.guard?2048:0)|(u.away?4096:0)|(u.air?8192:0)|(u.rub?16384:0)|(u.ice?32768:0)|(u.trail?65536:0)
          |(u.ghost?131072:0)|(u.scared?262144:0)|(u.hen?524288:0)|(u.big?1048576:0)|(u.tiny?2097152:0)|(u.dig?4194304:0),
        u.gems,u.bounty,u.ep,u.kills,Math.max(0,r((u.respawnAt-this.time)*10)),u.rank,u.remote?u.sq||0:0,u.remote?u.fe||0:0,u.remote?Math.max(0,Math.ceil((u.trT-this.time)*10)):0]),   // sq: letzte Aktion des Gastes, die hier angekommen ist, fe: siehe pushed(), zuletzt: Pause bis zum nächsten Trick
      b:this.bullets.map(b=>{const a=[b.id,r(b.x),r(b.y),STY[b.style],b.team,r(Math.atan2(b.vy,b.vx)*1000),r(b.ret?-b.dist:b.dist),r(b.max)];if(b.tag||b.back||b.pull||b.wob)a.push(b.owner.id,b.tag||0);if(b.wob)a.push(r(b.wob),r(b.arc||0),r((b.ph||0)*100));return a;}),   // Strecke unter 0: Bumerang auf dem Rückweg zu dem, der danach steht. Am Ende die Kurve (Karten, Gespenster, Rauch), ältere Fassungen überlesen sie
      l:this.lobs.map(l=>{const a=[l.id,r(l.x0),r(l.y0),r(l.x1),r(l.y1),r(l.t*100),r(l.dur*100),LK[l.kind],l.rad,l.team];if(l.tag)a.push(l.owner.id,l.tag);return a;}),
      p:this.pickups.map(p=>[p.id,r(p.x),r(p.y),p.kind==='gem'?1:p.kind==='heal'?2:0]),
      z:this.zones.map(z=>[z.id,r(z.x),r(z.y),z.r,ZK[z.kind],r(z.f*100),z.team,r(z.vx||0),r(z.vy||0),z.own||0]),
      tr:this.turrets.map(t=>[t.id,r(t.x),r(t.y),r(t.ang*100),r(t.hp),r(t.maxHp),t.team]),
      bl:this.ball?[r(this.ball.x),r(this.ball.y),this.ballCarrierId(),r(this.ball.vx),r(this.ball.vy)]:null,
      hd:this.hold?[r(this.hold.x),r(this.hold.y),this.hold.own,this.hold.cont?1:0,this.hold.next?1:0,r(this.hold.nx),r(this.hold.ny),r(this.hold.left*10),r(this.hold.p[0]*10),r(this.hold.p[1]*10)]:null,
      bo:this.boss?this.bossSnap():null,
      sc:this.score.slice(),cd:this.countdown?[this.countdown.team,r(this.countdown.left*10)]:null,tl:r(this.timeLeft*10)
    };
  }
}
AC.World=World;
})();
