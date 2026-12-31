/* Arena Clash – Karten-Baukasten: woraus eine eigene Karte besteht, ihr Code zum Teilen, die fertigen Karten und wie World daraus eine Arena macht.
   Kein DOM, läuft auch in Node. Die Bildschirme dazu (Kartenliste, Bauen, Teilen) stehen in main.js, Abschnitt „Karten“.

   Eine Karte ist {w:Welt, c:160 Felder, f:Feuerregen an/aus (nur Vulkan)}. Gebaut wird nur das linke obere Viertel: Spalte x 1 bis 10, Reihe y 1 bis 16, Mittelspalte und
   Mittelreihe gehören dazu. Den Rest spiegelt das Spiel, deshalb ist jede Karte für beide Teams und beide Seiten gleich fair.
   Felder: 0 Boden, 1 Mauer, 2 Busch, 3 Wasser, ab 4 das Besondere der Welt (AC.SPECIALS): Pulverfass, Eis und Mondtor sind 4, Sprungpilz und Wind haben eine Richtung
   (4 rechts, 5 links, 6 runter, 7 hoch, wie AC.WIND_DIR). Startplätze und Kartenmitte bleiben frei (lock). Was ein Modus sonst noch braucht (Tore, drei Zonen),
   räumt genOwn frei, und eingemauerte Stellen öffnet World.openUp. So lässt sich jede Karte in allen vier Team-Modi spielen. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC;
const T=AC.T,W=10,H=16,MW=21,MH=33,N=W*H,TI=AC.TILE,ZONE=AC.ZONE,BALL=AC.BALL,J=AC.SPX.jump,dist=AC.dist;
const at=(x,y)=>(y-1)*W+x-1,inQ=(x,y)=>x>=1&&x<=W&&y>=1&&y<=H,mid=v=>v*T+T/2;
const lock=(x,y)=>(x>=5&&y<=4)||(x>=8&&y>=14);
const kind=w=>AC.SPECIALS[w]?AC.SPECIALS[w].k:'',turns=k=>k==='jump'||k==='wind';
const each=f=>{for(let y=1;y<=H;y++)for(let x=1;x<=W;x++)if(!lock(x,y))f(x,y,at(x,y));};
/* max = so viele passen in ein Viertel (auf der ganzen Karte viermal so viele), keep = so viele eigene Karten hebt das Spiel auf */
AC.MAP={W,H,N,MW,MH,at,inQ,lock,kind,turns,max:{jump:3,keg:6,gate:1},keep:20,nameLen:16};
AC.mapFits=mode=>{const m=AC.MODES[mode];return !!m&&!!m.teams&&!m.coop&&mode!=='training';};   // eigene Karten gibt es in den vier Team-Modi
AC.mapNew=w=>({w:AC.MAP_THEMES[w]?w:'meadow',c:new Uint8Array(N),f:1});
AC.mapCopy=m=>({w:m.w,c:Uint8Array.from(m.c),f:m.f});
AC.mapEmpty=m=>!m.c.some(v=>v);
AC.mapName=s=>AC.grob(s)?'':[...String(s||'').replace(/[<>&"'\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').replace(/\s+/g,' ').trim()].slice(0,AC.MAP.nameLen).join('').trim();

/* Ein Feld setzen. Liefert 1 geändert, 0 war schon so, -1 geht hier nicht, -2 davon passen nicht mehr auf die Karte */
AC.mapPut=(m,x,y,v)=>{
  if(!inQ(x,y)||lock(x,y))return-1;
  const i=at(x,y),k=kind(m.w);
  if(v>3){
    if(k==='fire'||!k)return-1;if(!turns(k))v=4;
    if(k==='gate'&&(x===W||y===H))return-1;                                            // auf der Spiegelachse führte ein Tor zu sich selbst
    if(turns(k)&&(x===W&&v<6||y===H&&v>5)){if(k==='wind')return-1;v=x===W?6:4;}         // und seitwärts wäre dort nicht mehr spiegelgleich
    if(m.c[i]===v)return 0;
    if(k==='gate')m.c.forEach((o,j)=>{if(o>3)m.c[j]=0;});                               // das Tor zieht um
    else if(m.c[i]<4&&AC.MAP.max[k]&&m.c.filter(o=>o>3).length>=AC.MAP.max[k])return-2;
  }
  if(m.c[i]===v)return 0;m.c[i]=v;return 1;
};
/* Andere Welt: Das Besondere der alten verschwindet (im Vulkan wächst kein Sprungpilz). Liefert, wie viele Felder das waren */
AC.mapWorld=(m,w)=>{if(m.w===w||!AC.MAP_THEMES[w])return 0;let n=0;m.w=w;m.f=1;m.c.forEach((v,i)=>{if(v>3){m.c[i]=0;n++;}});return n;};

/* ---------- Code zum Teilen ----------
   Nur Buchstaben und Ziffern, damit kein Programm am Ende eines Links etwas abschneidet. Aufbau: 2 Bit Fassung, 3 Bit Welt (Reihenfolge in AC.MAP_THEMES, Neues nur hinten
   anhängen), 1 Bit Feuerregen, dann jedes freie Feld (0 Boden, 10 Mauer, 110 Busch, 1110 Wasser, 1111 das Besondere, bei Pilz und Wind plus 2 Bit Richtung), zum Schluss
   10 Bit Prüfsumme. Eine Karte braucht so 24 bis etwa 60 Zeichen. */
const AB='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const pack=b=>{const d=[1];for(const x of b){let c=x;for(let i=0;i<d.length;i++){const v=d[i]*2+c;d[i]=v%62;c=v>61?1:0;}if(c)d.push(c);}return d.reverse().map(i=>AB[i]).join('');};
const unpack=s=>{let d=[...s].map(c=>AB.indexOf(c));const b=[];while(d.length>1||d[0]>1){let r=0;d=d.map(v=>{v+=r*62;r=v%2;return v>>1;});b.push(r);while(d.length>1&&!d[0])d.shift();}return d[0]===1?b.reverse():[];};
const push=(b,v,n)=>{while(n--)b.push(v>>n&1);},sum=b=>{let h=17;for(const x of b)h=(h*33+x+1)%1021;return h;};
AC.mapCode=m=>{
  const b=[],k=kind(m.w);push(b,0,2);push(b,AC.THEME_KEYS.indexOf(m.w),3);b.push(m.f?1:0);
  each((x,y,i)=>{const v=m.c[i];if(v<4){for(let j=0;j<v;j++)b.push(1);b.push(0);}else{b.push(1,1,1,1);if(turns(k))push(b,v-4,2);}});
  push(b,sum(b),10);return pack(b);
};
/* Zurück zur Karte, null = kein gültiger Code (abgeschnitten, vertippt, von einer neueren Fassung) */
AC.mapFrom=s=>{
  if(typeof s!=='string'||!/^[0-9A-Za-z]{20,160}$/.test(s))return null;
  const b=unpack(s),end=b.length-10;let p=0;const take=n=>{let v=0;while(n--)v=v*2+(b[p++]|0);return v;};
  if(end<6)return null;p=end;if(take(10)!==sum(b.slice(0,end)))return null;p=0;
  if(take(2))return null;const w=AC.THEME_KEYS[take(3)];if(!w)return null;
  const m=AC.mapNew(w),k=kind(w);let bad=false;m.f=take(1);
  each((x,y)=>{if(bad||p>=end){bad=true;return;}let v=0;while(v<4&&p<end&&take(1))v++;if(v===4&&turns(k))v+=take(2);if(v&&AC.mapPut(m,x,y,v)<1)bad=true;});
  return bad||p!==end?null:m;
};
/* Aus einem eingefügten Text (Link, Nachricht mit Link oder nur der Code) die Karte lesen: {c,n} oder null */
AC.mapLink=s=>{
  s=String(s||'').slice(0,4000);const q=/[?&]karte=([0-9A-Za-z]+)/.exec(s),c=q?q[1]:(s.match(/[0-9A-Za-z]{20,}/g)||[]).find(x=>AC.mapFrom(x));if(!c||!AC.mapFrom(c))return null;
  const n=/[?&]name=([^&\s#]*)/.exec(s);let name='';try{name=decodeURIComponent((n?n[1]:'').replace(/\+/g,' '));}catch(e){}
  return{c,n:AC.mapName(name)};
};
/* Kartenliste aus einem Spielstand prüfen: nur gültige Codes, jeder einmal */
AC.cleanMaps=(l,max=AC.MAP.keep*2)=>{const seen={},r=[];for(const o of Array.isArray(l)?l.slice(0,200):[]){if(!o||typeof o!=='object'||seen[o.c]||!AC.mapFrom(o.c))continue;seen[o.c]=1;r.push({c:o.c,n:AC.mapName(o.n)||'Karte'});if(r.length>=max)break;}return r;};
/* Alle 21 × 33 Kacheln so, wie gebaut wurde (Besonderes als 4 bis 7), ohne dass das Spiel etwas geöffnet hat. mode: mit den Toren und Zonen dieses Modus */
AC.mapPic=(m,mode)=>{
  const M=new Uint8Array(MW*MH);for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const a=Math.min(x,MW-1-x),b=Math.min(y,MH-1-y);M[y*MW+x]=a<1||b<1?1:lock(a,b)?0:m.c[at(a,b)];}
  if(mode==='zone')zones(M);if(mode==='ball')goals(M);return M;
};
/* Aus einer Arena der Spielwelt (ausgewürfelt) eine eigene Karte machen, nur Mauern, Büsche und Wasser */
AC.mapOf=(w,theme)=>{const m=AC.mapNew(theme||w.theme);each((x,y,i)=>{const v=w.map[y*MW+x];if(v<4)m.c[i]=v;});return m;};
/* Karte aus Text: . Boden, # Mauer, b Busch, w Wasser, o das Besondere, < > ^ v mit Richtung */
AC.mapRead=(w,rows,f=1)=>{const m=AC.mapNew(w);m.f=f;rows.forEach((r,j)=>[...r].forEach((c,i)=>{const v='.#bwo<v^'.indexOf(c);AC.mapPut(m,i+1,j+1,c==='>'?4:v<0?0:v);}));return m;};

/* ---------- In der Spielwelt ---------- */
const noPath=v=>AC.solidMove(v)||v===TI.pad||v===TI.gate,flip=(d,fx,fy)=>d<2?d^fx:d^fy;   // flip: Richtung auf der gespiegelten Seite
/* Zonenkampf: drei Kreise auf der Mittellinie frei (am Rand dürfen Büsche bleiben). Torjagd: Lücken für die Tore */
const zones=M=>{for(const cx of ZONE.spots)for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const i=(H+dy)*MW+cx+dx;if(M[i]!==2||(Math.abs(dx)<2&&Math.abs(dy)<2))M[i]=0;}};
const goals=M=>{for(let x=BALL.goalX0;x<=BALL.goalX1;x++)M[x]=M[(MH-1)*MW+x]=0;};
Object.assign(AC.World.prototype,{
  genOwn(m){
    const k=this.ru.ice?'':kind(m.w),M=this.map=new Uint8Array(MW*MH);this.MW=MW;this.MH=MH;this.own=m;   // Eisbahn: Dort ist alles Eis, das Besondere der Welt fehlt
    for(let i=0;i<MW;i++)M[i]=M[(MH-1)*MW+i]=1;for(let i=0;i<MH;i++)M[i*MW]=M[i*MW+MW-1]=1;
    each((x,y,i)=>{const v=m.c[i];if(!v)return;
      for(const[fx,fy]of[[0,0],[1,0],[0,1],[1,1]])M[(fy?MH-1-y:y)*MW+(fx?MW-1-x:x)]=v<4?v:!k?0:k==='wind'?TI.wind+flip(v-4,fx,fy):k==='jump'?TI.pad:TI[k];});
    if(this.mode==='zone')zones(M);if(this.mode==='ball')goals(M);
    this.arenaSpawns();this.boxHp=new Map();
    /* Öffnen, was zugemauert ist, und für jeden Sprungpilz ein Ziel suchen. Findet einer keins, verschwindet er, und dann wird noch einmal nachgesehen */
    for(let bad=true;bad;){bad=false;this.openUp();this.padTo=new Map();if(k!=='jump')break;
      each((x,y,i)=>{if(M[y*MW+x]!==TI.pad)return;const z=this.landAt(x,y,m.c[i]-4);if(z)this.padTo.set(i,z);else{bad=true;for(const[p,q]of this.spiegel(x,y))M[q*MW+p]=0;}});}
  },
  /* Das Besondere steht genau da, wo es gebaut wurde. Fehlt es, gibt es auf dieser Karte keins */
  ownSpecial(){
    const m=this.own,k=kind(m.w),M=this.map,L=[];this.sp={k,floor:k==='ice'||k==='wind',list:L};
    if(k==='fire'){if(m.f)this.make_fire();else this.sp=null;return;}
    if(k==='ice'||k==='wind'){if(!M.some(v=>v===TI.ice||v>=TI.wind))this.sp=null;return;}
    if(k==='keg'){this.kegs=new Map();this.kegSpots=[];M.forEach((v,i)=>{if(v===TI.keg)this.kegSpots.push({i,x:mid(i%MW),y:mid((i/MW)|0),next:0});});if(!this.kegSpots.length)this.sp=this.kegs=null;return;}
    each((x,y,i)=>{const v=M[y*MW+x],a=MW-1-x,b=MH-1-y;
      if(v===TI.gate)for(const[p,q,l,n,c]of[[x,y,a,b,0],[a,b,x,y,0],[a,y,x,b,1],[x,b,a,y,1]])L.push({x:mid(p),y:mid(q),lx:mid(l),ly:mid(n),c});
      if(v===TI.pad){const z=this.padTo.get(i);for(const[p,q]of this.spiegel(x,y))L.push({x:mid(p),y:mid(q),lx:mid(p+(p===x?z[0]:-z[0])),ly:mid(q+(q===y?z[1]:-z[1])),c:0});}});
    if(L.length)this.setLinks();else this.sp=null;
  },
  /* Wohin springt ein Pilz in x,y? In seine Richtung, am liebsten über eine Mauer und geradeaus. Geht das nirgends, in eine andere. Liefert [dx,dy] oder null */
  landAt(x,y,dir){
    const sp=this.spawns.flat(),N4=[[1,0],[-1,0],[0,1],[0,-1]];
    const good=(a,b)=>{const v=this.tile(a,b);return a>0&&b>0&&a<MW-1&&b<MH-1&&(v===0||v===2)&&N4.filter(([e,f])=>!noPath(this.tile(a+e,b+f))).length>1&&!sp.some(s=>dist(mid(a),mid(b),s.x,s.y)<T*3.6)
      &&![-1,0,1].some(e=>[-1,0,1].some(f=>this.tile(a+e,b+f)===TI.pad));};
    const over=(dx,dy)=>{const n=Math.ceil(Math.hypot(dx,dy)*2);for(let i=1;i<n;i++)if(AC.solidMove(this.tile(Math.round(x+dx*i/n),Math.round(y+dy*i/n))))return 1;return 0;};
    let best=null,bs=-1e9;
    for(const q of[dir,...[2,0,1,3].filter(d=>d!==dir)]){
      const[ux,uy]=N4[q];if(ux&&x===W||uy&&y===H)continue;                           // auf der Mittellinie nur an ihr entlang
      for(let l=4;l<=7;l++)for(const s of[0,-1,1,-2,2]){
        if(s&&(x===W||y===H))continue;const dx=ux*l+uy*s,dy=uy*l+ux*s,r=Math.hypot(dx,dy);if(r<J.min||r>J.max||!good(x+dx,y+dy))continue;
        const w=8*over(dx,dy)-1.5*Math.abs(s)-.6*Math.abs(l-5.5);if(w>bs){bs=w;best=[dx,dy];}}
      if(best)break;
    }
    return best;
  }
});

/* ---------- Fertige Karten ---------- */
AC.MAPS=[
  ['Pilzburg','meadow',[
    '..........',
    '.bb.......',
    '.bb.......',
    '..........',
    '.....#....',
    '.##..#..bb',
    '.#...#..bb',
    '.#.>......',
    '.#...##...',
    '.##.......',
    'bb.....w..',
    'bb..b..ww.',
    '....bb.w..',
    '..#.b.....',
    '..#.......',
    '..##......']],
  ['Pulvermühle','desert',[
    '..........',
    '..........',
    '#.........',
    '#b........',
    '.bb....#..',
    '.bb.o..#..',
    '....#..#..',
    '##..#.....',
    '.......#.o',
    '..bb...##.',
    '..bb......',
    '#.....o...',
    '#..#....##',
    '...##.....',
    '.b..#.....',
    'bb........']],
  ['Eissee','snow',[
    '..........',
    '.#........',
    '.#........',
    '..........',
    'bb...##...',
    'bb...#....',
    '...#......',
    '...#.oooo.',
    '....ooooo#',
    '.#.oooooo#',
    '.#.oooooo.',
    '...ooooooo',
    'b...oooooo',
    'bb.#......',
    'bb.##.....',
    'b.........']],
  ['Laubsturm','autumn',[
    '..........',
    'bb........',
    'bb........',
    '..........',
    '..#..#...v',
    'v.#..#...v',
    'v.#......v',
    'v....bb..v',
    'v.#..bb#.v',
    'v.#....#..',
    'v......#..',
    '..##......',
    '.........b',
    'bb.>>>>...',
    'b..#......',
    '...#......']],
  ['Mondhof','night',[
    '..........',
    '..........',
    '.o........',
    '..........',
    '###..#.#..',
    '.....#.#..',
    '.bb..#....',
    '.bb.......',
    '...ww..#bb',
    '#..ww..#bb',
    '#.........',
    '....##....',
    '.b...#....',
    '.b......#.',
    '....w.....',
    '....w.....']],
  ['Lavakessel','volcano',[
    '..........',
    '.w........',
    '.w........',
    '..........',
    '...bb..#..',
    '.#.bb..#..',
    '.#........',
    '.##..ww...',
    '.....w...b',
    'b..#...#bb',
    'bb.#...#..',
    'b......#..',
    '..ww......',
    '...w......',
    '#.........',
    '#..b......']]
].map(([n,w,rows,f])=>({n,c:AC.mapCode(AC.mapRead(w,rows,f))}));
})();
