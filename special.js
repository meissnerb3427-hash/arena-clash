/* Arena Clash – Besonderheiten der Welten: Sprungpilze (Wiese), Pulverfässer (Wüste), Glatteis (Winter), Windbahnen (Herbst), Mondtore (Nacht), Feuerregen (Vulkan).
   Ergänzt AC.World (world.js), Texte und Werte in AC.SPECIALS und AC.SPX (data.js). Kein DOM, läuft auch in Node.

   World.sp = null (ohne Besonderheit) oder {k:Art, floor:Boden verändert das Laufen, list:[{x,y,lx,ly,c}]}. list gibt es bei Sprungpilzen und Mondtoren: von x,y nach lx,ly,
   c = Paar (0 oder 1, für Farbe und Zeichen der Tore). Alles wird spiegelgleich verteilt wie die Karte selbst, damit es für beide Teams fair bleibt.
   Eis, Wind, Pilze, Tore und Fässer sind Kacheln (AC.TILE), Gäste bekommen sie also mit der Karte. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC;
const T=AC.T,X=AC.SPX,ZONE=AC.ZONE,clamp=AC.clamp,dist=AC.dist,R=Math.random;
const{ice:ICE,keg:KEG,pad:PAD,gate:GATE,wind:WIND}=AC.TILE;
const WD=AC.WIND_DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const solid=AC.solidMove,ri=(a,b)=>a+Math.floor(R()*(b-a+1)),mid=v=>v*T+T/2;
const N8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

/* Flug eines Sprungpilzes: d={x0,y0,x1,y1,t}, dur = Dauer (sonst wie beim Sprungpilz). Gibt true zurück, wenn die Figur gelandet ist. Gastgeber und Gast benutzen dieselbe Rechnung */
AC.flyStep=(d,u,dt)=>{
  d.t+=dt;const k=Math.min(1,d.t/(d.dur||X.jump.dur)),x=u.x,y=u.y;u.x=d.x0+(d.x1-d.x0)*k;u.y=d.y0+(d.y1-d.y0)*k;
  if(dt>0){u.vx=(u.x-x)/dt;u.vy=(u.y-y)/dt;}return k>=1;
};

/* Aus der Startnachricht (World.spNet) wieder World.sp machen, für die Ansicht eines Gastes */
AC.spFrom=m=>m?{k:m.k,floor:m.k==='ice'||m.k==='wind',list:m.l.map(a=>({x:a[0],y:a[1],lx:a[2],ly:a[3],c:a[4]}))}:null;

Object.assign(AC.World.prototype,{
  spNet(){return this.sp?{k:this.sp.k,l:this.sp.list.map(p=>[p.x,p.y,p.lx,p.ly,p.c])}:0;},
  /* ---------- Aufbau ---------- */
  addSpecial(){
    const k=AC.SPECIALS[this.theme].k;this.sp={k,floor:k==='ice'||k==='wind',list:[]};
    this.few=this.mode==='showdown'?this.MW*this.MH/1936:1;   // kleine Showdown-Karten bekommen weniger davon
    this['make_'+k]();this.setLinks();
  },
  /* Darf hier etwas hin? Startplätze, Heilpilze, die Mitte (Mine, Anstoß, Kisten), Zonen und Tore bleiben frei */
  spFree(x,y,far=2.6){
    if(this.tile(x,y)!==0||this.isBorder(x,y))return false;
    const px=mid(x),py=mid(y),near=(a,b,d)=>dist(px,py,a,b)<d*T,cx=this.MW*T/2,cy=this.MH*T/2,m=this.mode;
    if(this.spawns.flat().some(s=>near(s.x,s.y,far))||this.healSpots.some(s=>near(s.x,s.y,1.6)))return false;
    if(near(cx,cy,m==='gems'?3:m==='ball'||m==='showdown'?2.6:0))return false;
    if(m==='zone'&&ZONE.spots.some(s=>near(mid(s),cy,ZONE.r/T+.6)))return false;
    return !(m==='ball'&&Math.abs(px-cx)<T*4&&(y<5||y>this.MH-6));
  },
  /* Die (bis zu) vier Spiegelstellen einer Kachel */
  spiegel(x,y){const a=this.MW-1-x,b=this.MH-1-y,l=[[x,y]];if(a!==x)l.push([a,y]);if(b!==y)l.push([x,b]);if(a!==x&&b!==y)l.push([a,b]);return l;},
  spFree4(x,y,far){return this.spiegel(x,y).every(([a,b])=>this.spFree(a,b,far));},
  /* Rundherum begehbar? Dann kann hier etwas stehen, ohne einen Weg zu versperren */
  spOpen(x,y){return this.spiegel(x,y).every(([a,b])=>N8.every(([dx,dy])=>{const v=this.tile(a+dx,b+dy);return !solid(v)&&v!==PAD&&v!==GATE;}));},
  /* Linkes oberes Viertel ohne Mittellinien: kleinste Zeile (in den Arenen gehören die ersten vier den Startplätzen), größte Spalte und Zeile */
  spArea(){return{y0:this.mode==='showdown'?2:5,x1:Math.floor(this.MW/2)-1,y1:Math.floor(this.MH/2)-1};},

  /* Spaßregel Eisbahn: Der ganze Boden ist Eis (nur in den Büschen findet man Halt) */
  iceRink(){this.sp={k:'ice',floor:true,list:[]};for(let i=0;i<this.map.length;i++)if(this.map[i]===0)this.map[i]=ICE;},
  /* Winter: rundliche Eisflächen */
  make_ice(){
    const A=this.spArea(),n=this.mode==='showdown'?Math.max(3,Math.round(6*this.few)):3;
    for(let k=0,tr=0;k<n&&tr<300;tr++){
      const cx=ri(2,A.x1),cy=ri(A.y0,A.y1+1),rx=1.5+R()*1.4,ry=1.4+R()*1.2,c=[];
      for(let y=A.y0;y<=A.y1+1;y++)for(let x=1;x<=A.x1+1;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1&&this.spFree4(x,y))c.push([x,y]);
      if(c.length<6)continue;
      for(const[x,y]of c)for(const[a,b]of this.spiegel(x,y))this.map[b*this.MW+a]=ICE;k++;
    }
  },
  /* Herbst: gerade Bahnen, 4 bis 8 Kacheln lang, 1 bis 2 breit. Senkrechte blasen immer zur Mitte hin (nach vorn), waagerechte zufällig nach innen oder außen */
  make_wind(){
    const A=this.spArea(),MW=this.MW,ok=(x,y)=>x>0&&x<=A.x1&&y>=A.y0&&y<=A.y1&&this.spFree4(x,y),used=[];
    const runs=hor=>{const l=[];
      for(let a=1;a<=(hor?A.y1:A.x1);a++){let s=-1;
        for(let b=1;b<=(hor?A.x1:A.y1)+1;b++){const f=hor?ok(b,a):ok(a,b);if(f&&s<0)s=b;if(!f&&s>=0){if(b-s>=4)l.push([a,s,b-s]);s=-1;}}}
      return l;};
    const put=hor=>{
      const l=runs(hor).map(q=>[q,Math.min(q[2],8)+R()*5]).sort((a,b)=>b[1]-a[1]);
      for(const[[a,s,len]]of l){
        const n=Math.min(len,ri(5,8)),s0=s+ri(0,len-n),at=(i,w)=>hor?[s0+i,a+w]:[a+w,s0+i],cells=[];
        for(let i=0;i<n;i++)cells.push(at(i,0));
        if(cells.some(([x,y])=>used.some(([p,q])=>Math.abs(p-x)<=1&&Math.abs(q-y)<=1)))continue;
        const w=[];for(let i=0;i<n;i++)w.push(at(i,1));
        if(w.every(([x,y])=>ok(x,y)&&!used.some(([p,q])=>Math.abs(p-x)<=1&&Math.abs(q-y)<=1)))cells.push(...w);
        const d=hor?(R()<.5?0:1):2;
        for(const[x,y]of cells){used.push([x,y]);for(const[p,q]of this.spiegel(x,y))this.map[q*MW+p]=WIND+(hor?(p===x?d:1-d):(q===y?2:3));}
        return true;}
      return false;};
    const n=this.mode==='showdown'?Math.max(2,Math.round(4*this.few)):2;
    for(let k=0;k<n;k++)put(k%2===1);
  },
  /* Wüste: Fässer stehen frei, damit sie keinen Weg versperren, und nicht zu dicht beieinander */
  make_keg(){
    const A=this.spArea(),sd=this.mode==='showdown',n=sd?Math.max(2,Math.round(5*this.few)):3,at=[];this.kegs=new Map();this.kegSpots=[];
    for(let tr=0;tr<600&&at.length<n*4;tr++){
      const x=ri(2,A.x1),y=ri(sd?A.y0:tr<400?8:6,A.y1);if(!this.spFree4(x,y,3.6)||!this.spOpen(x,y))continue;
      const s=this.spiegel(x,y);if(s.some(([a,b],i)=>at.some(([p,q])=>dist(a,b,p,q)<3.2)||s.some(([p,q],j)=>j>i&&dist(a,b,p,q)<3.2)))continue;
      for(const[a,b]of s){at.push([a,b]);const i=b*this.MW+a;this.map[i]=KEG;this.kegSpots.push({i,x:mid(a),y:mid(b),next:0});}
    }
  },
  /* Wiese: Sprungpilz und feste Landestelle. Gesucht wird, wo der Sprung am meisten Umweg spart */
  make_jump(){
    const A=this.spArea(),MW=this.MW,MH=this.MH,J=X.jump,sd=this.mode==='showdown',n=sd?Math.max(1,Math.round(3*this.few)):2,L=this.sp.list,m=Math.floor(J.max);
    const far=(x,y,d)=>L.every(p=>dist(x,y,(p.x-T/2)/T,(p.y-T/2)/T)>=d&&dist(x,y,(p.lx-T/2)/T,(p.ly-T/2)/T)>=d);
    for(let k=0;k<n;k++){
      const c=[];for(let y=A.y0-(sd?0:1);y<=A.y1;y++)for(let x=2;x<=A.x1;x++)if(this.spFree4(x,y,3)&&this.spOpen(x,y)&&far(x,y,3))c.push([x,y]);
      let best=null,bs=0;
      for(let tr=0;tr<(sd?26:40)&&c.length;tr++){
        const[x,y]=c.splice(ri(0,c.length-1),1)[0],d=this.flow(x,y);
        for(let dy=-m;dy<=m;dy++)for(let dx=-m;dx<=m;dx++){
          const l=Math.hypot(dx,dy);if(l<J.min||l>J.max)continue;const a=x+dx,b=y+dy;
          if(a<1||b<1||a>=MW-1||b>=MH-1||d[b*MW+a]<0||!this.spFree4(a,b,sd?2:4.2)||!far(a,b,2.2))continue;   // in den Arenen nicht direkt vor einem Startfeld landen
          if(!this.spiegel(a,b).every(([p,q])=>[[1,0],[-1,0],[0,1],[0,-1]].every(([e,f])=>!solid(this.tile(p+e,q+f)))))continue;
          if(this.spiegel(x,y).some(([p,q])=>dist(p,q,a,b)<2.2))continue;   // nicht auf einem anderen Pilz landen
          const s=Math.min(16,d[b*MW+a]-Math.abs(dx)-Math.abs(dy))+R()*5;if(s>bs){bs=s;best=[x,y,dx,dy];}
        }
      }
      if(!best||(k&&bs<6))break;   // der zweite nur, wenn er sich lohnt
      const[x,y,dx,dy]=best;for(const[a,b]of this.spiegel(x,y)){this.map[b*MW+a]=PAD;this.mapVer++;L.push({x:mid(a),y:mid(b),lx:mid(a+(a===x?dx:-dx)),ly:mid(b+(b===y?dy:-dy)),c:0});}
    }
  },
  /* Nacht: zwei Torpaare, jeweils quer über die Karte (links unten ↔ rechts oben, rechts unten ↔ links oben) */
  make_gate(){
    const A=this.spArea(),sd=this.mode==='showdown',w=sd?[this.MW*(.2+R()*.12),this.MH*(.2+R()*.12)]:[2+R()*4,(this.mode==='ball'?12:9)+R()*4];let best=null,bd=1e9;
    for(let y=A.y0;y<=A.y1;y++)for(let x=2;x<=A.x1;x++){if(!this.spFree4(x,y,3)||!this.spOpen(x,y))continue;const d=dist(x,y,w[0],w[1]);if(d<bd){bd=d;best=[x,y];}}
    if(!best)return;
    const[x,y]=best,a=this.MW-1-x,b=this.MH-1-y;
    for(const[p,q,l,m,c]of[[x,y,a,b,0],[a,b,x,y,0],[a,y,x,b,1],[x,b,a,y,1]]){this.map[q*this.MW+p]=GATE;this.sp.list.push({x:mid(p),y:mid(q),lx:mid(l),ly:mid(m),c});}
  },
  /* Vulkan: Feuerregen kommt in Abständen, siehe specialUpdate */
  make_fire(){this.fire={t:X.fire.first,on:false};},

  /* Abkürzungen für die Wegsuche der Bots: Feld, das man damit erreicht → Pilz oder Tor, auf das man dafür tritt */
  setLinks(){
    const L=this.sp.list,m=this.links=new Map(),add=(x,y,j)=>{const i=y*this.MW+x,a=m.get(i);if(a)a.push(j);else m.set(i,[j]);};
    if(!L.length){this.links=null;return;}
    L.forEach((p,k)=>{if(!this.spotOpen(k))return;
      const j=Math.floor(p.y/T)*this.MW+Math.floor(p.x/T),x=Math.floor(p.lx/T),y=Math.floor(p.ly/T);
      if(this.sp.k==='jump')add(x,y,j);else for(const[dx,dy]of N8.slice(0,4))add(x+dx,y+dy,j);});
    this.mapVer++;
  },

  /* ---------- Laufen ---------- */
  /* Besonderer Boden. Eis: Tempo und Richtung ändern sich nur langsam. Wind: schiebt an, auch im Stehen. tx,ty = gewünschtes Tempo */
  slide(u,tx,ty,dt){
    const v=this.tileAt(u.x,u.y),x=u.x,y=u.y;
    if(v===ICE){const k=1-Math.exp(-dt*X.ice.grip),b=X.ice.boost;u.vx+=(tx*b-u.vx)*k;u.vy+=(ty*b-u.vy)*k;}
    else if(v>=WIND){const w=WD[v-WIND],p=X.wind.v*(u.slow?.55:1);u.vx=tx+w[0]*p;u.vy=ty+w[1]*p;}
    else{u.vx=tx;u.vy=ty;}
    u.x+=u.vx*dt;u.y+=u.vy*dt;this.collide(u);
    if(v===ICE&&dt>0){u.vx=(u.x-x)/dt;u.vy=(u.y-y)/dt;}   // an einer Wand ist der Schwung weg
  },

  /* ---------- Sprungpilze und Mondtore ---------- */
  /* Im Showdown gehen sie zu, sobald man damit im Gas landen würde */
  spotOpen(k){if(this.mode!=='showdown')return true;const p=this.sp.list[k],h=this.safeHalf()-40,c=this.MW*T/2;return Math.abs(p.lx-c)<h&&Math.abs(p.ly-c)<h;},
  /* Steht die Figur auf einem, den sie gerade benutzen kann? Nummer in sp.list, sonst -1. Aus einem Tor muss sie erst herausgehen, bevor es wieder wirkt */
  spotOf(u){
    const s=this.sp;if(!s||!s.list.length||!u.alive||u.dash||u.stun)return-1;
    const r=X[s.k].reach,L=s.list;let k=-1;for(let i=0;i<L.length;i++)if(dist(u.x,u.y,L[i].x,L[i].y)<r){k=i;break;}
    if(k<0){if(u.spLock&&!L.some(p=>dist(u.x,u.y,p.x,p.y)<r+14))u.spLock=false;return-1;}
    return u.spLock||this.time<(u.spT||0)||!this.spotOpen(k)?-1:k;
  },
  useSpot(u,k){
    const s=this.sp,p=s.list[k],t=this.time;u.ep++;u.spT=t+X[s.k].cool;
    if(s.k==='jump'){u.dash={fly:1,x0:u.x,y0:u.y,x1:p.lx,y1:p.ly,t:0};u.air=true;this.ev('hop',{id:u.id,n:k,x:Math.round(p.x),y:Math.round(p.y)});return;}
    this.ev('gate',{id:u.id,n:k,x1:Math.round(p.x),y1:Math.round(p.y),x2:Math.round(p.lx),y2:Math.round(p.ly)});
    u.x=p.lx;u.y=p.ly;u.spLock=true;u.shieldUntil=Math.max(u.shieldUntil||0,t+X.gate.shield);
  },
  /* Ein Gast ist auf einen Pilz oder in ein Tor gelaufen (er zeigt es sich schon selbst, client.js) */
  remoteSpot(u,k){
    const p=this.sp&&this.sp.list[k];if(!p||!u.alive||u.dash||this.over||this.time<u.stunUntil||this.time<(u.spT||0)-.5||!this.spotOpen(k)||dist(u.x,u.y,p.x,p.y)>150)return false;
    const x=u.x,y=u.y;u.x=p.x;u.y=p.y;u.ox=(u.ox||0)+x-u.x;u.oy=(u.oy||0)+y-u.y;this.useSpot(u,k);return true;
  },

  /* ---------- Pulverfässer ---------- */
  /* Jeder Treffer zündet die Lunte an. Die Explosion gehört dem, der getroffen hat: Sie verletzt nur seine Gegner */
  lightKeg(i,src){
    const fuse=this.kegBang?X.keg.chain:X.keg.fuse;
    if(this.kegs.has(i))return;this.kegs.set(i,{t:this.time+fuse,src:src||null,team:src?src.team:-1});
    this.ev('fuse',{x:mid(i%this.MW),y:mid(Math.floor(i/this.MW)),d:Math.round(fuse*100),t:src?src.team:-1});
  },
  /* Bots: Steht der Gegner neben einem Fass, das man treffen kann? */
  kegShot(b,tg,rng){
    for(const k of this.kegSpots){if(this.map[k.i]!==KEG||this.kegs.has(k.i))continue;
      if(dist(k.x,k.y,tg.x,tg.y)<X.keg.r+(tg.r||20)-22&&dist(b.x,b.y,k.x,k.y)<rng&&(AC.BRAWLERS[b.type].over||this.losBox(b.x,b.y,k.x,k.y)))return k;}
    return null;
  },

  /* ---------- jedes Bild ---------- */
  specialUpdate(dt){
    const s=this.sp,t=this.time;
    if(s.k==='keg'){
      for(const[i,f]of this.kegs)if(t>=f.t){this.kegs.delete(i);const k=this.kegSpots.find(q=>q.i===i);if(!k||this.map[i]!==KEG)continue;
        this.setTile(i,0);k.next=t+X.keg.back;this.kegBang=true;this.blast(k.x,k.y,X.keg.r,X.keg.dmg,f.src,f.team,8,AC.SUPER_BACK);this.kegBang=false;}   // steckt Fässer daneben gleich mit an
      for(const k of this.kegSpots)if(k.next&&t>=k.next){k.next=t+1;   // steht gerade jemand da, später noch einmal versuchen
        if(this.map[k.i]===0&&!this.units.some(u=>u.alive&&dist(u.x,u.y,k.x,k.y)<T*1.3)&&!this.turrets.some(o=>dist(o.x,o.y,k.x,k.y)<T)&&!this.pickups.some(p=>dist(p.x,p.y,k.x,k.y)<T*.8)&&!(this.ball&&dist(this.ball.x,this.ball.y,k.x,k.y)<T)){
          k.next=0;this.setTile(k.i,KEG);this.ev('kegup',{x:k.x,y:k.y});}}
    }else if(s.k==='fire'){
      const F=this.fire,f=X.fire;F.t-=dt;if(!F.on&&F.t<=f.warn){F.on=true;this.ev('quake',{});}
      if(F.t<=0){F.on=false;F.t=f.every+R()*f.more;this.fireRain();}
    }else if(s.list.length&&this.mode==='showdown'&&t>=(this.openT||0)){this.openT=t+.5;   // Gas: geschlossene Pilze und Tore aus der Wegsuche nehmen
      let o='';for(let k=0;k<s.list.length;k++)o+=this.spotOpen(k)?1:0;if(o!==this.openS){this.openS=o;this.setLinks();}}
  },
  /* Glühende Brocken fallen vom Himmel, der rote Kreis am Boden zeigt vorher, wohin. In den Arenen immer paarweise spiegelgleich,
     und jedes Team bekommt gleich viele direkt auf eine Figur */
  fireRain(){
    const f=X.fire,W=this.MW*T,H=this.MH*T,sd=this.mode==='showdown',h=sd?this.safeHalf()-30:0,at=[];
    const ok=(x,y,d)=>x>T&&y>T&&x<W-T&&y<H-T&&!solid(this.tileAt(x,y))&&(!sd||(Math.abs(x-W/2)<h&&Math.abs(y-H/2)<h))&&!this.spawns.flat().some(s=>!sd&&dist(x,y,s.x,s.y)<T*2.4)&&at.every(p=>dist(x,y,p[0],p[1])>=d);
    const pick=a=>a[Math.floor(R()*a.length)],live=this.units.filter(u=>u.alive);
    if(sd)for(const u of live.sort(()=>R()-.5).slice(0,Math.ceil(live.length/2))){if(ok(u.x,u.y,f.r*1.7))at.push([u.x,u.y]);}
    else{const a=pick(live.filter(u=>u.team===0)),b=pick(live.filter(u=>u.team===1));if(a&&b&&ok(a.x,a.y,0)&&ok(b.x,b.y,0))at.push([a.x,a.y],[b.x,b.y]);}
    for(let tr=0,n=sd?Math.round(f.sd*Math.min(1,(h*2/(44*T))**2+.2)):f.n;tr<200&&at.length<n;tr++){
      const x=R()*W,y=R()*H;if(!ok(x,y,f.r*1.7))continue;
      if(sd){at.push([x,y]);continue;}
      if(dist(x,y,W-x,H-y)<f.r*1.7||!ok(W-x,H-y,f.r*1.7))continue;at.push([x,y],[W-x,H-y]);}
    at.forEach(([x,y],i)=>this.lobs.push({id:this.bid++,x0:x,y0:y,x1:x,y1:y,t:0,dur:f.fall+Math.floor(i/2)*f.gap,k:0,dmg:f.dmg,rad:f.r,owner:null,team:-1,kind:'ember',ch:0,m:1}));
  }
});
})();
