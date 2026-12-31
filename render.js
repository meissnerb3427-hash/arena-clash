/* Arena Clash – Grafik, Effekte und HUD */
(function(){
'use strict';
const AC=window.AC,T=AC.T,BR=AC.BRAWLERS,BOSS=AC.BOSS,MORPH=AC.MORPH,clamp=AC.clamp,dist=AC.dist;
const TAU=Math.PI*2;
const COL={me:'#5bea52',ally:'#3fa9ff',enemy:'#ff4d4d',enemyEdge:'#7a0000',enemyText:'#ffadad',enemyZone:'rgba(255,77,77,.22)'};
/* Farbpaletten: Standard und farbenblind-freundlich (Blau gegen Orange, eigene Figur gelb, nach Okabe-Ito) */
AC.PALETTES=[
  {me:'#5bea52',ally:'#3fa9ff',enemy:'#ff4d4d',enemyEdge:'#7a0000',enemyText:'#ffadad',enemyZone:'rgba(255,77,77,.22)'},
  {me:'#f0e442',ally:'#56b4e9',enemy:'#e69f00',enemyEdge:'#7a4a00',enemyText:'#ffd08a',enemyZone:'rgba(230,159,0,.24)'}];
AC.setPalette=i=>Object.assign(COL,AC.PALETTES[i]||AC.PALETTES[0]);
AC.COL=COL;

const now=()=>performance.now()/1000;
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function ell(g,x,y,rx,ry){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);}

/* ================= Brawler zeichnen ================= */
/* Gesichtsausdruck der Figur, die gerade gezeichnet wird (setzt drawBrawler):
   blink = Augen zu, hurt = getroffen (> <), atk = greift an (Mund auf), dead = besiegt (X X), sad = verloren,
   emo = Emote-Gesicht (laugh, love, angry, cry). sp = Sondergesicht (Augen anders als sonst), calm = ganz normal */
const FACE={blink:false,hurt:0,atk:0,dead:false,sad:false,emo:'',sp:false,calm:true,t:0};
function heart(g,x,y,s,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y+s*.95);g.bezierCurveTo(x-s*1.6,y-s*.1,x-s*.85,y-s*1.2,x,y-s*.35);g.bezierCurveTo(x+s*.85,y-s*1.2,x+s*1.6,y-s*.1,x,y+s*.95);g.fill();}
function eyes(g,lx,ly,o={}){
  const gap=o.gap||6.5,r=o.r||5.2,ink=o.ink||'#1a1a1a';
  g.lineCap='round';g.lineJoin='round';
  for(const s of[-1,1]){
    const cx=s*gap+lx,cy=-2+ly;
    if(FACE.dead){g.strokeStyle=ink;g.lineWidth=2.6;g.beginPath();g.moveTo(cx-3.5,cy-3.5);g.lineTo(cx+3.5,cy+3.5);g.moveTo(cx+3.5,cy-3.5);g.lineTo(cx-3.5,cy+3.5);g.stroke();continue;}
    if(FACE.hurt>.3){g.strokeStyle=ink;g.lineWidth=2.6;g.beginPath();g.moveTo(cx+s*3.5,cy-4);g.lineTo(cx-s*3,cy);g.lineTo(cx+s*3.5,cy+4);g.stroke();continue;}
    if(FACE.emo==='laugh'){g.strokeStyle=ink;g.lineWidth=2.8;g.beginPath();g.moveTo(cx-r*.9,cy+2.5);g.quadraticCurveTo(cx,cy-r*1.5,cx+r*.9,cy+2.5);g.stroke();continue;}
    if(FACE.emo==='love'){heart(g,cx,cy,r*1.15*(1+.13*Math.sin(FACE.t*9)),'#ff2f63');g.fillStyle='rgba(255,255,255,.8)';circ(g,cx-r*.4,cy-r*.35,1.1);g.fill();continue;}
    if(FACE.emo==='cry'){const l=11+Math.sin(FACE.t*9+s)*1.5;g.fillStyle='#4fb9ff';rr(g,cx-2.6,cy,5.2,l,2.6);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.fillRect(cx-1.2,cy+2,1.4,l-5);
      g.strokeStyle=ink;g.lineWidth=2.8;g.beginPath();g.moveTo(cx-s*r*.8,cy-3);g.quadraticCurveTo(cx+s*r*.1,cy-1.8,cx+s*r*.95,cy+2);g.stroke();continue;}
    if(FACE.blink){g.strokeStyle=ink;g.lineWidth=2.2;g.beginPath();g.moveTo(cx-r,cy);g.quadraticCurveTo(cx,cy+3,cx+r,cy);g.stroke();continue;}
    const ry=r*1.12*(FACE.emo==='angry'?.72:FACE.atk>0?.8:FACE.sad?.85:1),py=FACE.sad?1.5:0;
    g.fillStyle=o.white||'#fff';ell(g,cx,cy,r,ry);g.fill();
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.stroke();
    g.fillStyle=o.pupil||'#1a1a1a';circ(g,s*gap+lx*1.5,-1.5+ly*1.4+py,r*.5);g.fill();
    g.fillStyle='#fff';circ(g,s*gap+lx*1.5+1,-2.6+ly*1.4+py,1.1);g.fill();
  }
  const E=FACE.emo;
  if((o.brow||E==='angry')&&!FACE.dead&&E!=='love'){const an=E==='angry'?1.6:E==='laugh'?-.6:E==='cry'?-1.4:(o.angry||FACE.atk>0)&&!FACE.sad?1:FACE.sad?-1:0;g.strokeStyle=o.brow||ink;g.lineWidth=E==='angry'?3.2:2.6;g.beginPath();
    g.moveTo(-gap-5+lx,-10+ly-an*2);g.lineTo(-gap+4+lx,-9+ly+an*2);
    g.moveTo(gap+5+lx,-10+ly-an*2);g.lineTo(gap-4+lx,-9+ly+an*2);g.stroke();}
}
/* Mund je nach Ausdruck. Grundform kind: smile (Lächeln), flat (Strich), teeth (Zähne), grin (breites Grinsen) */
function mouth(g,x,y,col,kind,w=4){
  g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2;g.lineCap='round';
  const E=FACE.emo;
  if(E==='laugh'){const W=w*1.4;g.beginPath();g.moveTo(x-W,y-1.5);g.quadraticCurveTo(x,y+W*2.2,x+W,y-1.5);g.closePath();g.fill();
    g.fillStyle='#fff';g.fillRect(x-W*.72,y-1.5,W*1.44,2);g.fillStyle='#ff7a8a';ell(g,x,y+W*.68,W*.45,W*.24);g.fill();return;}
  if(E==='cry'){const k=1+.12*Math.sin(FACE.t*11);g.beginPath();g.moveTo(x-w*1.1,y+w*1.5*k);g.quadraticCurveTo(x,y-w*1.1*k,x+w*1.1,y+w*1.5*k);g.quadraticCurveTo(x,y+w*1.1,x-w*1.1,y+w*1.5*k);g.closePath();g.fill();return;}
  if(E==='angry'){rr(g,x-w*1.2,y-.5,w*2.4,w*1.25,1.6);g.fill();g.fillStyle='#fff';rr(g,x-w*1.2+1.1,y+.6,w*2.4-2.2,w*1.25-2.2,.8);g.fill();
    g.lineWidth=1;g.beginPath();for(const k of[-.5,0,.5]){g.moveTo(x+k*w*1.2,y);g.lineTo(x+k*w*1.2,y+w*1.1);}g.stroke();return;}
  if(E==='love'){g.beginPath();g.arc(x,y-w*.2,w,.08*Math.PI,.92*Math.PI);g.stroke();return;}
  if(FACE.dead||FACE.sad){g.beginPath();g.arc(x,y+w*1.1,w*.9,1.2*Math.PI,1.8*Math.PI);g.stroke();return;}
  if(FACE.hurt>.3){ell(g,x,y+w*.55,w*.55,w*.7);g.fill();return;}
  if(FACE.atk>0){g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x,y+w*2.1,x+w,y);g.closePath();g.fill();
    g.fillStyle='#ff7a8a';ell(g,x,y+w*.75,w*.42,w*.22);g.fill();return;}
  switch(kind){
    case 'smile':g.beginPath();g.arc(x,y,w,.15*Math.PI,.85*Math.PI);g.stroke();break;
    case 'flat':g.beginPath();g.moveTo(x-w,y+.5);g.lineTo(x+w,y-.5);g.stroke();break;
    case 'teeth':rr(g,x-w*1.25,y,w*2.5,3,1.5);g.fill();g.fillStyle='#fff';g.fillRect(x-w*.75,y,2,2);g.fillRect(x+w*.25,y,2,2);break;
    case 'grin':g.beginPath();g.moveTo(x-w*1.3,y);g.quadraticCurveTo(x,y+w*1.4,x+w*1.3,y-w*.3);g.closePath();g.fill();
      g.fillStyle='#fff';g.fillRect(x-w*.9,y+.2,w*1.9,w*.38);break;
  }
}
AC.FACE=FACE;AC.mund=mouth;   // auch für die Körper in figures.js
/* Level eines Brawlers: runde Plakette mit der Zahl, beim höchsten Level golden */
function levelBadge(g,x,y,r,lv){
  const top=lv>=AC.LEVEL.max;g.save();g.translate(x,y);g.scale(r/10,r/10);circ(g,0,0,10);g.fillStyle='#120a33';g.fill();const q=g.createLinearGradient(0,-8,0,8);q.addColorStop(0,top?'#ffe88a':'#8f7bff');q.addColorStop(1,top?'#ffa51f':'#4a2fd0');circ(g,0,0,8.2);g.fillStyle=q;g.fill();
  g.textAlign='center';g.textBaseline='alphabetic';g.font='12.5px "Lilita One",system-ui';g.lineWidth=3;g.lineJoin='round';g.strokeStyle=top?'#6a3500':'#1c0f5a';g.strokeText(lv,0,4.4);g.fillStyle='#fff';g.fillText(lv,0,4.4);g.restore();
}
AC.drawLevel=levelBadge;
/* Hände an der Waffe (im gedrehten Waffen-Koordinatensystem) */
const HANDS={funke:[[9,6],[25,6]],nova:[[10,4],[28,4]],brocken:[[19,-9],[19,9]],flora:[[12,4]],volt:[[11,6]],glut:[[10,6],[24,5]],frost:[[11,3],[24,1]],rex:[[8,10],[8,-10]],
  junkie:[[13,5]],schatten:[[14,4]],bumm:[[9,7],[22,7]],mira:[[12,3]],gummi:[[9,3]],stachel:[[13,4]],hein:[[9,4],[22,2]],buddel:[[11,3],[25,1]],buh:[[10,2]],kasimir:[[15,4]],plopp:[[13,4]]};
function hands(g,type,b){const hs=HANDS[type];if(!hs)return;const robo=type==='rex';
  if(type==='buddel'){g.strokeStyle=C('#fff3d6');g.lineWidth=1.9;g.lineCap='round';g.beginPath();for(const[x,y]of hs)for(const k of[-2.6,0,2.6]){g.moveTo(x+2,y+k);g.lineTo(x+7,y+k*1.3);}g.stroke();}   // Grabkrallen
  for(const[x,y]of hs){g.fillStyle=robo?'#6b7488':b.color;circ(g,x,y,4.3);g.fill();g.strokeStyle=robo?'#3a404d':b.dark;g.lineWidth=1.8;g.stroke();}}
function bodyCircle(g,b,flash,r=19){
  const gr=g.createRadialGradient(-6,-9,2,0,0,r+3);
  gr.addColorStop(0,flash?'#fff':b.light);gr.addColorStop(.45,flash?'#fff':b.color);gr.addColorStop(1,flash?'#ffd':b.dark);
  g.fillStyle=gr;circ(g,0,0,r);g.fill();g.strokeStyle=b.dark;g.lineWidth=3;g.stroke();
}
/* Skin der Figur, die gerade gezeichnet wird (AC.look in rewards.js). Alle festen Farben laufen über C(), damit ein Skin sie austauschen kann */
let SK=AC.look('funke',0);
const C=c=>SK.m&&SK.m[c]||c;
/* Kopfbedeckungen aus Skins (hat). Weihnachtsmütze: Mitte der Krempe bei x,y, Größe s, Zipfel hängt nach hinten (dir = -1 oder 1) und wippt */
const HAT_AT={funke:[-12.5,1],nova:[-20,.86],brocken:[-11.5,1.04],junkie:[-12.5,1.04],flora:[-13,.95],volt:[-19,.86],gummi:[-13.5,.92],glut:[-14.5,.74],mira:[-12,1.04],frost:[-12.5,1],
  wirbel:[-12.5,1],rex:[-18.5,.98],schatten:[-15,.66],bumm:[-13,.86],bollwerk:[-19,.84],stachel:[-13,1],hein:[-12,1.02],buddel:[-12.5,1],kiwi:[-14,.86],buh:[-14.5,.86],kasimir:[-13,.98],plopp:[-14,.94]};
function santaHat(g,x,y,s,dir,t,step){
  const w=Math.sin(t*2.3)*1.7+step*2.2;g.save();g.translate(x,y);g.scale(s*dir,s);
  const gr=g.createLinearGradient(0,-24,0,0);gr.addColorStop(0,'#ff5a55');gr.addColorStop(1,'#c4141f');
  g.beginPath();g.moveTo(-15.5,0);g.quadraticCurveTo(-13,-20,2,-23.5);g.quadraticCurveTo(17,-26,23+w*.4,-10+w);g.quadraticCurveTo(15,-15,15.5,0);g.closePath();g.fillStyle=gr;g.fill();g.strokeStyle='#7a0a14';g.lineWidth=2;g.stroke();
  g.strokeStyle='rgba(110,0,15,.45)';g.lineWidth=1.6;g.beginPath();g.moveTo(8,-19);g.quadraticCurveTo(12,-13,11,-5);g.stroke();
  g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(-6,-13,3,5.5,.5,0,TAU);g.fill();
  g.strokeStyle='#aebdd2';g.fillStyle='#fff';g.lineWidth=1.5;circ(g,23+w*.4,-7+w,4.8);g.fill();g.stroke();
  rr(g,-19,-4,38,8.5,4.2);g.fill();g.stroke();g.fillStyle='rgba(150,175,205,.35)';for(const dx of[-12,-3,7]){circ(g,dx,1.6,1.7);g.fill();}
  g.restore();
}
/* Krone der Meister (höchster Rang): Mitte des Reifs bei x,y */
function crownHat(g,x,y,s,t,step){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(step*.05);g.lineJoin='round';
  const gr=g.createLinearGradient(0,-24,0,5);gr.addColorStop(0,'#fff3a8');gr.addColorStop(.5,'#ffc93a');gr.addColorStop(1,'#d98a10');
  poly(g,[[-17,4],[-20,-16],[-10.5,-7],[0,-23],[10.5,-7],[20,-16],[17,4]]);g.fillStyle=gr;g.fill();g.strokeStyle='#7a4500';g.lineWidth=2.2;g.stroke();
  g.fillStyle='#e23b46';g.fillRect(-16,-2.4,32,5);g.strokeStyle='#7a4500';g.lineWidth=1.2;g.strokeRect(-16,-2.4,32,5);
  for(const[a,b,c]of[[-20,-17,'#7fe8ff'],[0,-24.5,'#ff6a8a'],[20,-17,'#7fe8ff']]){g.fillStyle=c;circ(g,a,b,3);g.fill();g.strokeStyle='#7a4500';g.lineWidth=1.3;g.stroke();}
  g.fillStyle='#fff';for(const a of[-9,0,9]){circ(g,a,.1,1.7);g.fill();}
  const q=(t*.45)%1;if(q<.22){g.fillStyle='#fff';spark(g,-8+q*70,-9,4.6*Math.sin(q/.22*Math.PI));g.fill();}   // ab und zu blitzt sie auf
  g.restore();
}
/* Partyhut (Silvester): spitz, bunte Streifen, oben ein Puschel, sitzt ein wenig schief */
function partyHat(g,x,y,s,dir,t,step){
  g.save();g.translate(x,y);g.scale(s*dir,s);g.rotate(-.12+step*.05);g.lineJoin='round';g.lineCap='round';
  const cone=()=>{g.beginPath();g.moveTo(-14,1);g.lineTo(0,-23);g.lineTo(14,1);g.quadraticCurveTo(0,7,-14,1);g.closePath();};
  g.save();cone();g.fillStyle='#16b4c8';g.fill();g.clip();g.lineWidth=4.6;
  for(let i=0;i<4;i++){g.strokeStyle=i%2?'#ff4f8b':'#ffd23f';g.beginPath();g.moveTo(-18,5-i*7.4);g.lineTo(18,-3-i*7.4);g.stroke();}
  g.fillStyle='rgba(255,255,255,.3)';poly(g,[[-10,4],[-1.5,-21],[-4,4]]);g.fill();g.restore();
  cone();g.strokeStyle='#0a4a63';g.lineWidth=2;g.stroke();
  for(let i=0;i<9;i++){const a=i/9*TAU+.3,q=5+Math.sin(t*3+i*2)*.7+Math.abs(step);g.strokeStyle=['#ffd23f','#ff4f8b','#fff'][i%3];g.lineWidth=2.1;g.beginPath();g.moveTo(0,-23);g.lineTo(Math.cos(a)*q,-23.5+Math.sin(a)*q);g.stroke();}
  g.restore();
}
const spark=(g,x,y,r)=>{g.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU,q=i%2?r*.32:r;i?g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):g.moveTo(x+q,y);}g.closePath();};
/* Sternen-Look (Rang Gold): Auf dem Körper leuchtet ein Nachthimmel, der langsam vorbeizieht */
const NIGHT=Array.from({length:15},(_,i)=>[(i*7.7)%38-19,(i*11.3)%36-18,.7+(i*37%10)/11,i*1.9]);
function starBody(g,type,t){
  g.save();if(type==='rex')rr(g,-17.6,-17.6,35.2,33.2,9);else circ(g,0,0,17.6);g.clip();
  for(const[x,y,r,c]of[[-7+Math.sin(t*.4)*4,8,17,'rgba(255,90,210,.5)'],[9,-7+Math.cos(t*.35)*4,16,'rgba(70,200,255,.42)']]){const n=g.createRadialGradient(x,y,1,x,y,r);n.addColorStop(0,c);n.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=n;g.fillRect(-20,-20,40,40);}
  g.fillStyle='#fff';for(const[x,y,r,p]of NIGHT){const q=((x+19+t*1.6)%38)-19;g.globalAlpha=.35+.65*Math.abs(Math.sin(t*1.3+p));circ(g,q,y,r);g.fill();}
  for(const[x,y,p]of[[-10,-10,0],[11,5,2.1],[-3,12,4.2]]){const k=Math.max(0,Math.sin(t*1.7+p));g.globalAlpha=k;spark(g,x,y,5.2*k+.5);g.fill();}
  g.restore();
}
/* Rang-Abzeichen, r = halbe Höhe. Form und Zeichen unterscheiden sich, nicht nur die Farbe: Winkel, zwei Winkel, Stern, Stern mit Flügeln, Edelstein, Krone */
const RANK=[['#8d86b3','#3c3560','#c9c3e6'],['#d98a4a','#6b3510','#ffd0a0'],['#b9c5d8','#465169','#ffffff'],['#ffc22e','#8a5200','#fff1a8'],['#45cfc0','#0d5a56','#d5fff8'],['#5aa2ff','#173f92','#dcebff'],['#ff5a5e','#7a0f1e','#ffc9b8']];
/* Fertig gezeichnete Abzeichen für Namensschilder (nur einmal zeichnen) */
const rankPic=[];
function rankImg(r){if(!rankPic[r]){const c=rankPic[r]=document.createElement('canvas');c.width=c.height=72;AC.drawRank(c.getContext('2d'),36,36,28,r);}return rankPic[r];}
/* Alle gemerkten Bilder vergessen, sie sind leer (main.js, frisch) */
AC.vergiss=()=>{AC.GEN++;rankPic.length=0;for(const k in worldPics)delete worldPics[k];};
AC.drawRank=function(g,x,y,r,rank){
  const[c,d,l]=RANK[clamp(rank|0,0,6)],s=r/20;g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
  if(rank>=4){g.fillStyle=l;g.strokeStyle=d;g.lineWidth=3;for(const q of[-1,1])for(const[y0,w]of rank>4?[[-7,25],[1,23],[9,20]]:[[-4,24],[5,21]]){poly(g,[[q*11,y0-1.5],[q*w,y0-4.5],[q*11,y0+6]]);g.stroke();g.fill();}}
  const hex=k=>[[0,-18*k],[15.5*k,-9*k],[15.5*k,9*k],[0,18*k],[-15.5*k,9*k],[-15.5*k,-9*k]],gr=g.createLinearGradient(0,-18,0,18);gr.addColorStop(0,l);gr.addColorStop(.45,c);gr.addColorStop(1,d);
  poly(g,hex(1));g.fillStyle=gr;g.fill();g.strokeStyle='#120a33';g.lineWidth=5;g.stroke();g.strokeStyle=d;g.lineWidth=2.4;g.stroke();
  poly(g,hex(.72));g.fillStyle=c;g.fill();g.strokeStyle=d;g.lineWidth=1.6;g.stroke();
  g.fillStyle='#fff';g.strokeStyle=d;g.lineWidth=2;
  if(rank===1||rank===2)for(const o of rank===1?[1]:[-3.5,4.5]){poly(g,[[-8,o-4],[0,o+2.5],[8,o-4],[8,o+1],[0,o+7.5],[-8,o+1]]);g.fill();g.stroke();}
  else if(rank===3||rank===4){star(g,0,.5,9.5);g.fill();g.stroke();}
  else if(rank===5){poly(g,[[-6,-7],[6,-7],[10,-1],[0,10],[-10,-1]]);g.fill();g.stroke();g.lineWidth=1.4;g.beginPath();g.moveTo(-10,-1);g.lineTo(10,-1);g.moveTo(-3,-1);g.lineTo(0,9);g.lineTo(3,-1);g.lineTo(0,-7);g.lineTo(-3,-1);g.stroke();}
  else if(rank===6){poly(g,[[-10,7],[-11.5,-6],[-5,-1],[0,-10],[5,-1],[11.5,-6],[10,7]]);g.fillStyle='#ffd84a';g.fill();g.strokeStyle='#7a4500';g.stroke();}
  else{circ(g,0,0,3.4);g.fillStyle=l;g.fill();}
  g.restore();
};
/* ================= Truhen =================
   Vier Sorten (AC.CHESTS in progress.js). Der Boden liegt bei y = 0, die Truhe ist etwa 100 breit und 84 hoch.
   o: open = 0 (zu) bis 1 (offen), t = Zeit für das Glitzern, sq = Stauchen beim Aufkommen, flat = ohne Schatten */
const CHEST={   // Fläche, Rand, Licht, Beschläge, dunkle Beschläge, Innenseite
  holz:    ['#b9783c','#6b3a14','#e0ab72','#a4adbf','#565e6e','#4a260c'],
  silber:  ['#c0cde3','#5c6b86','#f6faff','#5f86d8','#2c4688','#33415f'],
  gold:    ['#ffc636','#a0620a','#fff2ae','#e2504a','#8a1c1a','#6b3a04'],
  kristall:['#63d6f7','#1b6fae','#dcfcff','#b48bff','#5a35a8','#123f77']};
/* Goldener Pokal, Mitte des Kelchs bei 0/0, etwa 60 hoch */
AC.drawCup=function(g,s=1,t=0){
  const INK='#120a33',gold=(y,h)=>{const q=g.createLinearGradient(-22,y,22,y+h*.35);q.addColorStop(0,'#fff2ae');q.addColorStop(.35,'#ffc636');q.addColorStop(1,'#b2700f');return q;};g.save();g.scale(s,s);g.lineJoin=g.lineCap='round';
  for(const[b,c]of[[10,INK],[4.5,'#ffb92e']]){g.strokeStyle=c;g.lineWidth=b;for(const k of[-1,1]){g.beginPath();g.moveTo(k*17,-16);g.bezierCurveTo(k*36,-20,k*34,6,k*13,7);g.stroke();}}   // Henkel
  const teil=f=>{g.beginPath();f();g.strokeStyle=INK;g.lineWidth=6;g.stroke();g.fill();};
  g.fillStyle=gold(10,20);teil(()=>{g.moveTo(-5,12);g.lineTo(5,12);g.lineTo(6,24);g.lineTo(-6,24);g.closePath();});g.fillStyle='#7a4a1c';teil(()=>g.roundRect(-15,24,30,9,3));
  g.fillStyle=gold(-24,40);teil(()=>{g.moveTo(-20,-23);g.lineTo(20,-23);g.bezierCurveTo(20,2,12,14,0,14);g.bezierCurveTo(-12,14,-20,2,-20,-23);g.closePath();});
  g.fillStyle='#8a5208';g.beginPath();g.ellipse(0,-23,20,4.6,0,0,TAU);g.fill();g.strokeStyle='#ffe58a';g.lineWidth=2.4;g.stroke();
  g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(-11,-9,2.8,8,.16,0,TAU);g.fill();g.fillStyle='#fff6c8';AC.star4(g,4,-6,8);g.fill();
  const f=Math.sin(t*3);if(f>0&&!AC.soft){g.fillStyle='#fff';g.globalAlpha=f;AC.star4(g,15,-21,9*f);g.fill();}g.restore();
};
AC.drawChest=function(g,kind,o={}){
  const[c,d,l,m,md,inn]=CHEST[kind]||CHEST.holz,op=clamp(o.open||0,0,1),t=o.t||0,sq=o.sq||0,INK='#120a33';g.save();g.lineJoin='round';g.lineCap='round';
  if(!o.flat){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,1,54,8,0,0,TAU);g.fill();}
  g.scale(1+sq*.16,1-sq*.2);
  const up=44*op,face=(x,y,w,h,r)=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,l);q.addColorStop(.28,c);q.addColorStop(1,d);g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=q;g.fill();},
    edge=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.strokeStyle=INK;g.lineWidth=4.5;g.stroke();},
    band=(x,y,w,h)=>{g.fillStyle=md;g.fillRect(x-1.2,y,w+2.4,h);g.fillStyle=m;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x+1.4,y,2.2,h);};
  if(op>0){   // Innenseite des aufgeklappten Deckels mit seinem Rand, davor das Licht und die Münzen aus der Truhe
    const y=-46-up,r=Math.min(22,up*.5+3);g.beginPath();g.roundRect(-50,y,100,up+12,[r,r,0,0]);g.fillStyle=d;g.fill();g.strokeStyle=INK;g.lineWidth=4.5;g.stroke();
    g.beginPath();g.roundRect(-42,y+7,84,up+6,[r*.75,r*.75,0,0]);g.fillStyle=inn;g.fill();g.save();g.clip();
    g.fillStyle='rgba(0,0,0,.22)';g.fillRect(-29,y,12,up+12);g.fillRect(17,y,12,up+12);
    const q=g.createLinearGradient(0,-40,0,-40-up);q.addColorStop(0,'#fffbe0');q.addColorStop(.4,l+'b0');q.addColorStop(1,l+'00');g.globalAlpha=Math.min(1,op*1.3);g.fillStyle=q;g.fillRect(-44,-46-up,88,up+8);g.globalAlpha=1;g.restore();
    if(op>.35){const k=(op-.35)/.65;for(const[x,y,s]of[[-27,-44,9],[27,-45,9],[-10,-49,10],[11,-50,9.5],[-19,-40,9],[1,-42,10],[20,-39,9]]){g.beginPath();g.arc(x,y+(1-k)*16,s,0,TAU);g.fillStyle='#ffc93a';g.fill();g.strokeStyle='#8a4a08';g.lineWidth=2;g.stroke();g.beginPath();g.arc(x,y+(1-k)*16,s*.58,0,TAU);g.fillStyle='#ffe58a';g.fill();}}}
  // Deckel: Er klappt nach hinten weg, offen sieht man nur noch seine Innenseite
  const h=38*(1-op),y=-43-up-h,r=[Math.min(20,h*.55),Math.min(20,h*.55),4,4];
  if(h>3){
  g.save();g.beginPath();g.roundRect(-50,y,100,h+3,r);g.clip();face(-50,y,100,h+3,r);
  if(kind==='holz'){g.strokeStyle='rgba(60,28,6,.4)';g.lineWidth=1.8;for(const k of[.36,.7]){g.beginPath();g.moveTo(-50,y+h*k);g.lineTo(50,y+h*k);g.stroke();}}
  band(-35,y,12,h+3);band(23,y,12,h+3);g.fillStyle=md;g.fillRect(-50,y+h-4,100,8);g.fillStyle=m;g.fillRect(-50,y+h-3,100,5);g.restore();edge(-50,y,100,h+3,r);}
  // Körper
  g.save();g.beginPath();g.roundRect(-47,-43,94,43,[3,3,9,9]);g.clip();face(-47,-43,94,43,[3,3,9,9]);
  if(kind==='holz'){g.strokeStyle='rgba(60,28,6,.4)';g.lineWidth=1.8;for(const k of[-29,-15]){g.beginPath();g.moveTo(-47,k);g.lineTo(47,k);g.stroke();}}
  if(kind==='kristall'){g.fillStyle='rgba(255,255,255,.28)';for(const x of[-18,8]){g.beginPath();g.moveTo(x,-43);g.lineTo(x+13,-43);g.lineTo(x+1,0);g.lineTo(x-12,0);g.closePath();g.fill();}}
  band(-35,-43,12,43);band(23,-43,12,43);g.fillStyle=md;g.fillRect(-47,-9,94,9);g.fillStyle=m;g.fillRect(-47,-7.5,94,8);
  if(op>0){g.fillStyle='rgba(255,246,190,'+.55*op+')';g.fillRect(-47,-43,94,5);}g.restore();edge(-47,-43,94,43,[3,3,9,9]);
  g.fillStyle=l;g.strokeStyle=md;g.lineWidth=1;for(const x of[-29,29])for(const q of[-33,-19]){circ(g,x,q,2);g.fill();g.stroke();}   // Nieten
  // Schloss: klappt mit dem Deckel nach oben
  const ly=-44-up*.98;g.beginPath();g.roundRect(-10,ly-9,20,op>.3?13:22,5);g.fillStyle=kind==='gold'?'#fff0b8':'#ffd23f';g.fill();g.strokeStyle=INK;g.lineWidth=3.4;g.stroke();
  if(op<=.3){g.fillStyle='#4a2a00';circ(g,0,ly,3.1);g.fill();g.beginPath();g.moveTo(-1.7,ly);g.lineTo(1.7,ly);g.lineTo(2.7,ly+8);g.lineTo(-2.7,ly+8);g.closePath();g.fill();}
  if(kind!=='holz'&&!o.still)for(const[x,q,p]of[[-41,-70,0],[37,-60,1.3],[-8,-26,2.4],[43,-20,3.4]]){const a=Math.sin(t*2.2+p*1.7);if(a>.55){g.globalAlpha=(a-.55)/.45;g.fillStyle='#fff';AC.star4(g,x,q-(q<-43?up:0),5.2*(a-.2));g.fill();}}
  g.restore();
};
/* Vierzackiger Glanz */
AC.star4=(g,x,y,r)=>{g.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU-Math.PI/2,q=k%2?r*.32:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();};
/* Truhe als Bild für Knöpfe und Karten: füllt eine quadratische Zeichenfläche */
AC.chestPic=function(cv,kind,o={}){const g=cv.getContext('2d'),w=cv.width,s=w/118;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,cv.height);g.setTransform(s,0,0,s,w/2,cv.height-12*s);AC.drawChest(g,kind,Object.assign({t:1.05},o));};
function weaponOf(g,type,t){
  switch(type){
    case 'funke':
      g.fillStyle=C('#6b3b1c');rr(g,4,-5,12,10,3);g.fill();
      g.fillStyle=C('#2c2c33');rr(g,13,-7,24,6,2);g.fill();rr(g,13,1,24,6,2);g.fill();
      g.fillStyle=C('#55555f');g.fillRect(16,-7,3,14);break;
    case 'nova':
      g.fillStyle=C('#1d1830');rr(g,2,-4,48,8,3);g.fill();
      g.fillStyle=C('#9a7bff');g.fillRect(40,-2,10,4);
      g.fillStyle=C('#2e2650');rr(g,16,-10,14,6,2);g.fill();g.fillStyle=C('#7fe8ff');circ(g,29,-7,2);g.fill();break;
    case 'brocken':
      g.fillStyle=C('#1e1e22');circ(g,25,0,10);g.fill();g.fillStyle='rgba(255,255,255,.25)';circ(g,21.5,-3.5,3.5);g.fill();
      g.strokeStyle=C('#c98b3a');g.lineWidth=3;g.beginPath();g.moveTo(29,-7);g.quadraticCurveTo(33,-12,31,-15);g.stroke();
      g.fillStyle=blink(t,25)?C('#ffe04a'):C('#ff7a2f');circ(g,31,-16,3.2);g.fill();break;
    case 'flora':
      g.strokeStyle=C('#2f8a3a');g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(6,4);g.quadraticCurveTo(22,-6,38,0);g.stroke();
      g.fillStyle=C('#4cc45a');ell(g,22,-5,5,2.5);g.fill();
      g.fillStyle=C('#ff5fb8');for(let i=0;i<5;i++){const a=i/5*TAU+t*2;circ(g,40+Math.cos(a)*4,Math.sin(a)*4,3.3);g.fill();}
      g.fillStyle=C('#ffe066');circ(g,40,0,2.8);g.fill();break;
    case 'volt':
      g.fillStyle=C('#33384a');rr(g,6,-6,26,12,4);g.fill();
      g.strokeStyle=C('#ffd93a');g.lineWidth=2.5;for(let i=0;i<3;i++){g.beginPath();g.ellipse(14+i*7,0,2.5,8,0,0,TAU);g.stroke();}
      g.fillStyle=C('#fff6b0');circ(g,36,0,4+Math.sin(t*30)*1.2);g.fill();break;
    case 'glut':
      g.fillStyle=C('#4a4a52');rr(g,6,-6,22,12,4);g.fill();g.fillStyle=C('#2b2b30');rr(g,26,-4,12,8,2);g.fill();
      g.fillStyle=blink(t,20)?C('#ffb02e'):C('#ff5a2f');circ(g,40,0,3);g.fill();break;
    case 'frost':
      g.strokeStyle=C('#e8f6ff');g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(4,4);g.lineTo(34,-2);g.stroke();
      g.fillStyle=C('#bdeaff');g.beginPath();g.moveTo(34,-10);g.lineTo(42,-2);g.lineTo(34,6);g.lineTo(30,-2);g.closePath();g.fill();
      g.strokeStyle=C('#5cb8e6');g.lineWidth=1.5;g.stroke();break;
    case 'rex':
      g.fillStyle=C('#3a404d');rr(g,4,-9,22,18,4);g.fill();
      g.fillStyle=C('#22262e');const sp=t*30;for(let i=-1;i<=1;i++){rr(g,24,i*5-2+Math.sin(sp+i)*0.6,18,4,2);g.fill();}
      g.fillStyle=C('#ffb02e');g.fillRect(8,-3,8,6);break;
    case 'junkie':   // Nebelwerfer: kleiner Kanister mit Trichter
      g.fillStyle=C('#6b4fa0');rr(g,12,-5,12,10,3.5);g.fill();g.strokeStyle=C('#3a2560');g.lineWidth=1.5;g.stroke();
      g.strokeStyle=C('#fff');g.lineWidth=1.1;circ(g,18,0,2.8);g.stroke();g.beginPath();g.moveTo(18,-2.8);g.lineTo(18,2.8);g.moveTo(18,0);g.lineTo(16.1,2);g.moveTo(18,0);g.lineTo(19.9,2);g.stroke();
      g.fillStyle=C('#ffd23a');g.beginPath();g.moveTo(23,-3);g.lineTo(34,-7);g.lineTo(34,7);g.lineTo(23,3);g.closePath();g.fill();g.strokeStyle=C('#a87a10');g.lineWidth=1.5;g.stroke();
      g.fillStyle='rgba(235,235,240,.75)';circ(g,37.5+Math.sin(t*5)*1.5,Math.sin(t*3)*1.5,3+Math.sin(t*7));g.fill();break;
    case 'schatten':{  // Wurfstern, dreht sich
      g.save();g.translate(23,0);g.rotate(t*14);g.fillStyle=C('#d5dbe8');g.beginPath();
      for(let k=0;k<4;k++){const a=k*Math.PI/2;g.lineTo(Math.cos(a)*10,Math.sin(a)*10);g.lineTo(Math.cos(a+Math.PI/4)*3.2,Math.sin(a+Math.PI/4)*3.2);}
      g.closePath();g.fill();g.strokeStyle=C('#4a5060');g.lineWidth=1.3;g.stroke();g.fillStyle=C('#4a5060');circ(g,0,0,1.8);g.fill();g.restore();break;}
    case 'bumm':     // Raketenwerfer
      g.fillStyle=C('#4f5d33');rr(g,-8,-6,44,12,5);g.fill();g.strokeStyle=C('#2c351b');g.lineWidth=1.5;g.stroke();
      g.fillStyle=C('#6b7d45');g.fillRect(-4,-6,40,3);g.fillStyle=C('#ffd23a');g.fillRect(8,-6,4,12);g.fillStyle=C('#2c351b');g.fillRect(12,-6,2,12);
      g.fillStyle=C('#2c351b');rr(g,34,-7.5,6,15,2);g.fill();
      g.fillStyle=C('#e8402f');g.beginPath();g.moveTo(40,-4.5);g.lineTo(47,0);g.lineTo(40,4.5);g.closePath();g.fill();break;
    case 'mira':{    // Zauberstab mit leuchtender Kugel
      g.strokeStyle=C('#5a3a1a');g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(5,3);g.lineTo(28,-1);g.stroke();
      const p=.75+.25*Math.sin(t*5);g.fillStyle=C('#7ffcff');g.shadowColor=C('#7ffcff');g.shadowBlur=10*p;circ(g,31,-1.5,4*p+1.2);g.fill();g.shadowBlur=0;
      g.fillStyle=C('#fff');circ(g,30,-2.6,1.5);g.fill();break;}
    case 'gummi':    // Steinschleuder mit Kaugummi
      g.strokeStyle=C('#8a5a2b');g.lineWidth=3.5;g.lineCap='round';g.beginPath();g.moveTo(5,2);g.lineTo(18,0);g.lineTo(27,-8);g.moveTo(18,0);g.lineTo(27,8);g.stroke();
      g.strokeStyle=C('#ff4fae');g.lineWidth=2;g.beginPath();g.moveTo(27,-8);g.quadraticCurveTo(19,0,27,8);g.stroke();
      g.fillStyle=C('#ff8cc8');circ(g,22,0,3.4);g.fill();g.fillStyle='rgba(255,255,255,.6)';circ(g,21,-1,1.2);g.fill();break;
    case 'wirbel':   // Boxhandschuhe
      for(const s of[-1,1]){g.fillStyle=C('#3a8cff');circ(g,15,s*11,6.8);g.fill();g.strokeStyle=C('#1a4f99');g.lineWidth=2;g.stroke();
        g.fillStyle=C('#fff');rr(g,7.5,s*11-3.2,4.5,6.4,1.8);g.fill();g.fillStyle='rgba(255,255,255,.45)';circ(g,17,s*11-2.5,2);g.fill();}break;
    case 'bollwerk':{ // großer Rundschild, von der Seite gesehen
      g.save();g.translate(19,0);g.scale(.55,1);g.fillStyle=C('#5b6fa8');circ(g,0,0,17);g.fill();g.strokeStyle=C('#ffd23a');g.lineWidth=4;g.stroke();
      g.fillStyle=C('#8a9cd6');circ(g,-3,-4,7);g.fill();g.fillStyle=C('#ffd23a');star(g,0,0,7);g.fill();g.restore();break;}
    case 'stachel':  // Stachelkugel in der Hand
      g.fillStyle=C('#3d9a3a');circ(g,20,0,7);g.fill();g.strokeStyle=C('#1f5e1d');g.lineWidth=1.5;g.stroke();
      g.strokeStyle=C('#fffbe0');g.lineWidth=1.1;g.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU;g.moveTo(20+Math.cos(a)*6,Math.sin(a)*6);g.lineTo(20+Math.cos(a)*9.5,Math.sin(a)*9.5);}g.stroke();break;
    case 'hein':{    // Angel mit Rolle und Schwimmer
      const w=Math.sin(t*3)*2.2;g.lineCap='round';g.strokeStyle=C('#4a2a12');g.lineWidth=4.8;g.beginPath();g.moveTo(2,4);g.quadraticCurveTo(26,1,44,-7);g.stroke();g.strokeStyle=C('#b57a3c');g.lineWidth=2.6;g.stroke();
      g.fillStyle=C('#cfd8e6');circ(g,15,7,4.2);g.fill();g.strokeStyle=C('#4a5266');g.lineWidth=1.6;g.stroke();g.beginPath();g.moveTo(15,7);g.lineTo(20,9.5);g.stroke();
      g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1.2;g.beginPath();g.moveTo(44,-7);g.quadraticCurveTo(50+w,-2,47+w,5);g.stroke();
      g.fillStyle=C('#fff');circ(g,47+w,8,3.6);g.fill();g.fillStyle=C('#e8402f');g.beginPath();g.arc(47+w,8,3.6,Math.PI,0);g.fill();g.strokeStyle=C('#4a1a10');g.lineWidth=1.1;circ(g,47+w,8,3.6);g.stroke();break;}
    case 'buddel':   // Schaufel
      g.lineCap='round';g.strokeStyle=C('#4a2a12');g.lineWidth=5.4;g.beginPath();g.moveTo(3,3);g.lineTo(31,0);g.stroke();g.strokeStyle=C('#b57a3c');g.lineWidth=3;g.stroke();
      g.fillStyle=C('#cfd8e6');g.beginPath();g.moveTo(29,-7.5);g.quadraticCurveTo(43,-9.5,49,0);g.quadraticCurveTo(43,9.5,29,7.5);g.quadraticCurveTo(32,0,29,-7.5);g.closePath();g.fill();g.strokeStyle=C('#4a5266');g.lineWidth=2;g.stroke();
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.6;g.beginPath();g.moveTo(34,-4.4);g.quadraticCurveTo(40,-5,43.5,-2);g.stroke();break;
    case 'kiwi':g.save();g.translate(24,2);g.rotate(Math.sin(t*2.4)*.1);boomerang(g,C('#1c3f86'),C);g.restore();break;
    case 'buh':{     // Laterne mit blauer Geisterflamme
      const f=Math.sin(t*11)*.9;g.lineCap='round';g.strokeStyle=C('#4a3a63');g.lineWidth=2.6;g.beginPath();g.moveTo(8,1);g.lineTo(18,-1);g.stroke();
      g.fillStyle='rgba(120,225,255,.3)';circ(g,27,0,13+f);g.fill();g.fillStyle=C('#eafcff');rr(g,20.5,-6.5,13,13,3);g.fill();
      g.fillStyle=C('#35c8ff');g.beginPath();g.moveTo(23,0);g.quadraticCurveTo(25,-4.6,32-f,0);g.quadraticCurveTo(25,4.6,23,0);g.fill();
      g.strokeStyle=C('#4a3a63');g.lineWidth=2;rr(g,20.5,-6.5,13,13,3);g.stroke();g.fillStyle=C('#4a3a63');rr(g,17.5,-7.5,4.5,15,1.8);g.fill();rr(g,32,-7.5,4.5,15,1.8);g.fill();break;}
    case 'kasimir':  // Kartenfächer
      for(const k of[-1,0,1]){g.save();g.translate(11,2);g.rotate(k*.5+Math.sin(t*2.2+k)*.04);g.fillStyle=C('#fff');rr(g,5,-6,18,12,2.4);g.fill();g.strokeStyle=C('#3a1220');g.lineWidth=1.6;g.stroke();
        if(k)heart(g,15,0,3.1,C('#ff3b5c'));else{g.fillStyle=C('#3a1220');star(g,15,0,4);g.fill();}g.restore();}break;
    case 'plopp':{   // Glaskolben, in dem es blubbert
      g.fillStyle='rgba(235,250,255,.6)';flask(g);g.fill();g.save();flask(g);g.clip();g.fillStyle=C('#4fe07a');const w=Math.sin(t*4)*1.4;g.beginPath();g.moveTo(5,-12);g.lineTo(25+w,-12);g.quadraticCurveTo(22-w,0,25+w,12);g.lineTo(5,12);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.75)';for(let k=0;k<3;k++){const p=(t*.9+k/3)%1;circ(g,15+p*13,Math.sin(k*2.4+t*2)*3.4*(1-p),1.1+p);g.fill();}g.restore();
      flask(g);g.strokeStyle=C('#4a5a80');g.lineWidth=2;g.stroke();g.fillStyle=C('#4fe07a');for(let k=0;k<2;k++){const p=(t*.8+k/2)%1;g.globalAlpha=1-p;circ(g,39+p*8,Math.sin(t*3+k*3)*3,1.5+p*2);g.fill();}g.globalAlpha=1;break;}
  }
}
/* Bumerang (Kiwi) und Glaskolben (Plopp), auch für Geschosse, Flächen und Symbole */
function boomerang(g,ink,C=c=>c){
  const p=()=>{g.beginPath();g.moveTo(-8,-10);g.quadraticCurveTo(7,-8,8,0);g.quadraticCurveTo(7,8,-8,10);};g.lineCap=g.lineJoin='round';
  p();g.strokeStyle=ink;g.lineWidth=10;g.stroke();g.strokeStyle=C('#ffb02e');g.lineWidth=6;g.stroke();
  g.strokeStyle=C('#fff');g.lineWidth=6;for(const s of[-1,1]){g.beginPath();g.moveTo(-8,s*10);g.lineTo(-6.4,s*9.8);g.stroke();}g.strokeStyle=C('#3f86ff');g.lineWidth=2.4;g.beginPath();g.moveTo(5.4,-4);g.quadraticCurveTo(7,0,5.4,4);g.stroke();
}
/* Zylinder (Kasimirs Super), Seil von Heins Angel und Wurfnetz, Mitte bzw. Anfang bei 0,0 oder x1,y1 */
function topHat(g){
  g.lineJoin='round';poly(g,[[-9.5,6],[-11,-13],[11,-13],[9.5,6]]);g.fillStyle='#2a2038';g.fill();g.strokeStyle='#0d0814';g.lineWidth=2.4;g.stroke();poly(g,[[-9.6,0],[9.6,0],[9.4,5.6],[-9.4,5.6]]);g.fillStyle='#ff3b5c';g.fill();
  ell(g,0,7,16.5,4.4);g.fillStyle='#2a2038';g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-7.5,-11.5,3.4,11);
}
function rope(g,x1,y1,x2,y2){g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle='rgba(40,24,10,.6)';g.lineWidth=5;g.stroke();g.strokeStyle='#fff0cf';g.lineWidth=2.2;g.stroke();}
function mesh(g,r,c,w){g.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU;g.moveTo(0,0);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}for(const k of[.36,.68,1])for(let i=0;i<=8;i++){const a=i/8*TAU,x=Math.cos(a)*r*k,y=Math.sin(a)*r*k,m=a-TAU/16;i?g.quadraticCurveTo(Math.cos(m)*r*k*.86,Math.sin(m)*r*k*.86,x,y):g.moveTo(x,y);}g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.lineWidth=w;g.stroke();}
function flask(g){g.beginPath();g.moveTo(35,-3.4);g.lineTo(27,-3.4);g.quadraticCurveTo(25,-3.4,23,-7);g.arc(16,0,9.6,-.8,.8,true);g.quadraticCurveTo(25,3.4,27,3.4);g.lineTo(35,3.4);g.closePath();}
/* Als Huhn (Super von Kasimir): Der Schal in der Farbe des Brawlers zeigt, wer es ist */
function drawHen(g,b,ang,walk,o){
  const t=o.t||0,mv=o.mv??1,st=Math.sin((walk||0)*1.3)*mv,s=Math.cos(ang)>=0?1:-1,peck=mv<.2?Math.max(0,Math.sin(t*3))**5*6:0,ink='#4a3325',W=o.flash?'#fff':'#fffaf0';
  g.save();g.scale(s,1);g.lineJoin=g.lineCap='round';
  g.strokeStyle='#ef8a1f';g.lineWidth=2.8;g.beginPath();for(const k of[-1,1]){const x=k*4+st*k*4.5;g.moveTo(k*4,9);g.lineTo(x,17);g.moveTo(x-3,18);g.lineTo(x+5,18);}g.stroke();
  g.translate(0,-Math.abs(st)*3.5);g.rotate(st*.07);g.strokeStyle=ink;g.lineWidth=2.6;g.fillStyle=W;
  g.beginPath();g.moveTo(-7,-7);g.quadraticCurveTo(-14,-9,-17,-19);g.quadraticCurveTo(-21,-17,-20.5,-13);g.quadraticCurveTo(-26,-14,-25,-8);g.quadraticCurveTo(-29,-5,-24,-1);g.quadraticCurveTo(-22,12,-4,13);g.quadraticCurveTo(14,13,15,0);g.lineTo(17,-12+peck);g.arc(10.5,-13+peck,7,0,Math.PI,true);g.quadraticCurveTo(3,-8,-7,-7);g.closePath();g.fill();g.stroke();
  g.save();g.translate(-5,1);g.rotate(st*.35+Math.sin(t*26)*.16*mv);g.beginPath();g.moveTo(7,-4);g.quadraticCurveTo(5,7,-5,7);g.quadraticCurveTo(-13,5,-13,-1);g.quadraticCurveTo(-3,1,7,-4);g.closePath();g.fillStyle=o.flash?'#fff':'#f3e3c8';g.fill();g.stroke();g.restore();
  const y=-13+peck;g.fillStyle='#ef3b3b';g.strokeStyle='#8a1414';g.lineWidth=1.8;for(const[a,c,q]of[[5,-6,3],[9.5,-8.6,3.6],[14,-7,3]]){circ(g,a,y+c,q);g.fill();g.stroke();}
  ell(g,17,y+7,2,3.2);g.fill();g.stroke();g.fillStyle='#ffb02e';g.strokeStyle='#9a5a08';g.beginPath();g.moveTo(17,y-3);g.lineTo(26,y+1);g.lineTo(17,y+4.4);g.closePath();g.fill();g.stroke();
  if((o.hurt||0)>.3){g.strokeStyle=ink;g.lineWidth=2.2;g.beginPath();g.moveTo(9.5,y-4);g.lineTo(13.5,y-1.5);g.lineTo(9.5,y+1);g.stroke();}else{g.fillStyle='#fff';circ(g,12.4,y-1.4,3.3);g.fill();g.fillStyle='#1a1a1a';circ(g,13.2,y-1.2,1.9);g.fill();}
  g.strokeStyle=b.dark;g.lineWidth=7;g.beginPath();g.moveTo(3.6,-3);g.quadraticCurveTo(10,1.5,16,-3);g.stroke();g.strokeStyle=b.color;g.lineWidth=4;g.stroke();g.strokeStyle=b.dark;g.lineWidth=5.5;g.beginPath();g.moveTo(5,-1);g.lineTo(3,6);g.stroke();g.strokeStyle=b.color;g.lineWidth=3;g.stroke();
  g.restore();
}
/* Übungspuppe (Trainingsplatz): genähter Strohsack mit Zielscheibe. Kippt bei Treffern hin und her.
   kind: stand = auf einer Holzplatte, move = auf Rädern, shoot = mit Wurfrohr */
function drawDummy(g,b,ang,walk,o){
  const t=o.t||0,h=o.hurt||0,ink='#4a2c10';g.save();g.lineCap='round';g.lineJoin='round';
  if(o.kind==='move'){g.fillStyle='#a06a34';rr(g,-17,8,34,8,3);g.fill();g.strokeStyle=ink;g.lineWidth=2.2;g.stroke();
    for(const x of[-10,10]){g.save();g.translate(x,17);g.rotate((walk||0)*.6);g.fillStyle='#6a4420';circ(g,0,0,5.5);g.fill();g.strokeStyle=ink;g.lineWidth=2;g.stroke();g.strokeStyle='#d9a860';g.lineWidth=1.6;g.beginPath();g.moveTo(-3.6,0);g.lineTo(3.6,0);g.moveTo(0,-3.6);g.lineTo(0,3.6);g.stroke();g.restore();}}
  else{g.fillStyle='#a06a34';ell(g,0,16,14,5.5);g.fill();g.strokeStyle=ink;g.lineWidth=2.2;g.stroke();}
  g.translate(0,15);g.rotate(Math.sin(t*24)*h*.34+Math.sin(t*1.7)*.025);g.translate(0,-15);
  const tube=()=>{const k=o.atk||0;g.save();g.rotate(ang);g.translate(-k*5,0);g.fillStyle='#ff6fbe';rr(g,9,-6,19,12,4);g.fill();g.strokeStyle='#7a1550';g.lineWidth=2.4;g.stroke();g.fillStyle='#ffc1e2';rr(g,25,-7.5,5,15,2);g.fill();g.stroke();g.restore();},up=Math.sin(ang)<-.3;
  if(o.kind==='shoot'&&up)tube();
  // Arme: Querholz mit Strohbüscheln
  g.strokeStyle=ink;g.lineWidth=7.5;g.beginPath();g.moveTo(-20,-1);g.lineTo(20,-1);g.stroke();g.strokeStyle='#b98046';g.lineWidth=4;g.stroke();
  g.strokeStyle='#ffd766';g.lineWidth=2.4;g.beginPath();for(const s of[-1,1])for(const k of[-4,-1,2,5]){g.moveTo(s*19,-1);g.lineTo(s*26,k-1.5);}
  for(const k of[-7,-3.5,0,3.5,7]){g.moveTo(k*.5,-19);g.lineTo(k*1.15,-26-Math.sin(t*2.4+k)*.8+Math.abs(k)*.35);}g.stroke();
  // Sack
  const gr=g.createRadialGradient(-6,-9,2,0,0,23);gr.addColorStop(0,o.flash?'#fff':b.light);gr.addColorStop(.6,o.flash?'#fff':b.color);gr.addColorStop(1,o.flash?'#ffd':'#b9803f');
  g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(13,-20,17,-9,16,2);g.bezierCurveTo(16,12,10,17,0,17);g.bezierCurveTo(-10,17,-16,12,-16,2);g.bezierCurveTo(-17,-9,-13,-20,0,-20);g.closePath();g.fillStyle=gr;g.fill();g.strokeStyle=ink;g.lineWidth=2.6;g.stroke();
  // Zielscheibe auf dem Bauch
  for(const[r,c]of[[8.6,'#fff'],[6.3,'#e8402f'],[3.9,'#fff'],[1.7,'#e8402f']]){g.fillStyle=c;circ(g,0,6.5,r);g.fill();}g.strokeStyle=ink;g.lineWidth=1.6;circ(g,0,6.5,8.6);g.stroke();
  // Gesicht: Knopfaugen (bei Treffern zugekniffen) und genähter Mund
  g.strokeStyle=ink;g.lineWidth=2.2;
  for(const s of[-1,1]){const x=s*6;if(h>.25){g.beginPath();g.moveTo(x-s*3,-12.5);g.lineTo(x+s*2,-9.5);g.lineTo(x-s*3,-6.5);g.stroke();}
    else{g.fillStyle='#2a1a0c';circ(g,x,-9.5,2.9);g.fill();g.fillStyle='#fff';circ(g,x-1,-10.4,.9);g.fill();}}
  g.lineWidth=1.5;g.beginPath();g.moveTo(-4,-4.4);g.quadraticCurveTo(0,h>.25?-6.4:-2.8,4,-4.4);for(const x of[-2,0,2]){g.moveTo(x,-5);g.lineTo(x,-2.6);}g.stroke();
  if(o.kind==='shoot'&&!up)tube();
  g.restore();
}
/* König Groll (Bosskampf): ein wandelnder Felsen mit Kristallkrone, Mitte = Mitte der Figur, etwa 60 groß. o.boss = v.boss (st, t, dur, ph), ohne steht er ruhig da (Menü).
   Seine Haltung kündigt den Angriff an, dazu kommen die Warnflächen am Boden (Renderer.drawBossWarn). o.slam = 1 bis 0 kurz nach dem Aufstampfen */
const ROCK=[[-53,8],[-49,-20],[-33,-43],[-9,-52],[17,-50],[39,-38],[51,-14],[54,12],[43,34],[20,44],[-15,45],[-41,35]],PEB=[[-14,2],[-12,-8],[-4,-14],[7,-13],[14,-4],[13,7],[6,12],[-8,12]];
const FIST=[[-20,3],[-16,-13],[-2,-20],[14,-16],[21,-1],[16,14],[1,20],[-14,16]],GLOW=['#6fe3ff','#ffb02e','#ff4a2f'];
const poly=(g,p)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();};
function crystal(g,x,y,h,w,a){g.save();g.translate(x,y);g.rotate(a);poly(g,[[-w,6],[-w*.85,-h*.62],[0,-h],[w*.85,-h*.62],[w,6]]);g.fillStyle='#b56cff';g.fill();g.strokeStyle='#3a1560';g.lineWidth=3;g.stroke();
  poly(g,[[-w*.55,4],[-w*.5,-h*.58],[0,-h*.86],[-w*.05,4]]);g.fillStyle='#e6c9ff';g.fill();g.restore();}
function drawGroll(g,ang,walk,o){
  const B=o.boss||{st:'walk',t:0,dur:1,ph:0},t=o.t||0,st=o.dead?'dead':B.st,p=clamp(B.t/(B.dur||1),0,1),e=p*p*(3-2*p),ph=clamp(B.ph|0,0,2),glow=GLOW[ph],ink='#232838';
  const step=Math.sin(walk||0)*(o.mv??0),cx=Math.cos(ang),cy=Math.sin(ang),lx=cx*9,ly=Math.max(-.7,cy)*7,shake=a=>Math.sin(t*61)*a,sleep=st==='intro'&&B.t<1.1,roar=st==='rage'||(st==='intro'&&!sleep);
  let z=Math.abs(step)*5,sx=1,sy=1,jx=0,jy=0,tilt=step*.04,fl=[-63,13-step*9],fr=[63,13+step*9],crown=0;
  switch(st){
    case 'intro':if(sleep){fl=[-56,33];fr=[56,33];sy=.95+Math.sin(t*2.4)*.025;}else{fl=[-60,-42+shake(3)];fr=[60,-42-shake(3)];jx=shake(1.6);}break;
    case 'stomp':{const up=clamp(p/.5,0,1),j=clamp((p-.62)/.38,0,1),dn=clamp((p-.86)/.14,0,1);sy=1-.13*Math.sin(clamp(p/.62,0,1)*Math.PI);z=Math.sin(j*Math.PI)*34;fl=[-63+17*up,13-72*up+96*dn];fr=[63-17*up,13-72*up+96*dn];break;}
    case 'charge':jx=-cx*11*e+shake(1.8*p);jy=-cy*9*e;fl=[-60-cx*16*e,9-cy*16*e];fr=[60-cx*16*e,9-cy*16*e];break;
    case 'dash':fl=[-44+cx*36,8+cy*32];fr=[44+cx*36,8+cy*32];tilt=cx*.09;break;
    case 'rain':fl=[-46,-60+shake(3.5)];fr=[46,-60-shake(3.5)];break;
    case 'ring':fl=[-33,-34-4*e];fr=[33,-34-4*e];crown=e;break;
    case 'call':fl=[-63,15];fr=[60,42-36*Math.abs(Math.sin(p*Math.PI*3))];break;
    case 'rage':fl=[-61,-46+shake(4)];fr=[61,-46-shake(4)];jx=shake(3);crown=.6;break;
    case 'stun':fl=[-60,38];fr=[59,40];tilt=Math.sin(t*3)*.07;break;
    case 'dead':fl=[-58,40];fr=[57,41];break;
    case 'rest':sy=1+Math.sin(t*7)*.022;break;
    default:sy=1+(1-(o.mv??0))*Math.sin(t*2.6)*.018;
  }
  if(o.slam>0){sy*=1-.17*o.slam;sx*=1+.1*o.slam;fl=[-55,41];fr=[55,41];}
  g.save();g.lineJoin='round';g.lineCap='round';g.translate(jx,jy-z);
  // Füße
  for(const s of[-1,1]){rr(g,s*25-18,35+s*step*6,36,20,8);g.fillStyle='#4b536e';g.fill();g.strokeStyle=ink;g.lineWidth=4;g.stroke();g.fillStyle='rgba(255,255,255,.14)';rr(g,s*25-13,38+s*step*6,20,6,3);g.fill();}
  g.translate(0,48);g.rotate(tilt);g.scale(sx,sy);g.translate(0,-48);
  // Krone aus Kristallen (leuchtet vor dem Kristallring)
  if(crown>0){g.shadowColor='#e2b0ff';g.shadowBlur=26*crown;}
  for(const s of[-1,1]){crystal(g,s*36,-34,23,7,s*.55);crystal(g,s*20,-44,34,8,s*.24);}crystal(g,0,-46,45,10,0);g.shadowBlur=0;
  // Körper mit Kanten, Moos und glühenden Rissen (mehr und heißer, je wütender er ist)
  const gr=g.createRadialGradient(-18,-24,6,0,0,66);gr.addColorStop(0,'#c3ccdf');gr.addColorStop(.5,'#8a95b2');gr.addColorStop(1,'#59627f');
  poly(g,ROCK);g.fillStyle=gr;g.fill();g.strokeStyle=ink;g.lineWidth=5;g.stroke();
  g.fillStyle='rgba(255,255,255,.2)';poly(g,[[-46,-19],[-32,-40],[-9,-49],[-15,-33],[-35,-15]]);g.fill();
  g.fillStyle='rgba(20,24,44,.2)';poly(g,[[49,-12],[51,11],[41,32],[29,17],[36,-9]]);g.fill();poly(g,[[19,42],[-14,43],[-39,33],[-19,30],[13,33]]);g.fill();
  const crack=[[[-43,16],[-33,11],[-35,3],[-28,-2]],[[40,27],[31,19],[35,9]],[[-8,42],[-5,35],[-12,30]],[[44,-14],[37,-18],[38,-27]],[[-39,30],[-30,27],[-27,20]],[[16,41],[20,34],[14,30]]].slice(0,2+ph*2);
  g.strokeStyle='#1d2233';g.lineWidth=6;for(const c of crack){g.beginPath();c.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
  g.globalAlpha=.65+.35*Math.sin(t*(3+ph*2.5));g.strokeStyle=glow;g.lineWidth=2.8;for(const c of crack){g.beginPath();c.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}g.globalAlpha=1;
  for(const[x,y,r]of[[-37,-33,8],[-28,-40,9],[-18,-45,7],[36,-36,8],[44,-26,7]]){g.fillStyle='#3f8f45';circ(g,x,y,r);g.fill();}for(const[x,y,r]of[[-31,-41,4],[-39,-35,3.4],[37,-38,3.6]]){g.fillStyle='#74c76a';circ(g,x,y,r);g.fill();}
  if(o.flash){g.globalAlpha=.34;g.fillStyle='#fff';poly(g,ROCK);g.fill();g.globalAlpha=1;}
  // Gesicht
  for(const s of[-1,1]){const x=s*17+lx,y=-13+ly;g.fillStyle='#151928';ell(g,x,y,13,12);g.fill();
    if(st==='dead'){g.strokeStyle='#e9edf6';g.lineWidth=4;g.beginPath();g.moveTo(x-6,y-6);g.lineTo(x+6,y+6);g.moveTo(x+6,y-6);g.lineTo(x-6,y+6);g.stroke();}
    else if(st==='stun'){g.strokeStyle='#ffe14d';g.lineWidth=2.6;g.beginPath();for(let i=0;i<=22;i++){const q=i/22*TAU*1.9+t*7*s,r=i/22*9.5;i?g.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r):g.moveTo(x,y);}g.stroke();}
    else if(sleep){g.strokeStyle='#5a6482';g.lineWidth=4;g.beginPath();g.moveTo(x-8,y+1);g.quadraticCurveTo(x,y+6,x+8,y+1);g.stroke();}
    else{g.fillStyle=glow;g.shadowColor=glow;g.shadowBlur=12;ell(g,x+lx*.35,y+ly*.4,8.5,roar?9.5:7.5);g.fill();g.shadowBlur=0;g.fillStyle='#fffbe8';circ(g,x+lx*.5,y+ly*.5,3.4);g.fill();}
    g.save();g.translate(x,y-12+(sleep?3:0));g.rotate(-s*(sleep||st==='dead'?-.08:st==='stun'?-.22:roar?.42:.3));rr(g,-17,-5.5,34,11,4);g.fillStyle='#a3aeca';g.fill();g.strokeStyle=ink;g.lineWidth=3.4;g.stroke();g.restore();}
  g.save();g.translate(lx,19+ly);g.fillStyle='#151928';g.strokeStyle=ink;g.lineWidth=3;
  if(roar||st==='dash'){rr(g,-21,-9,42,27,9);g.fill();g.fillStyle='#ff6a5a';ell(g,0,13,10,4.5);g.fill();g.fillStyle='#eef1f7';for(const x of[-17,-8,1,10])g.fillRect(x,-8,7,7);for(const x of[-13,6])g.fillRect(x,11,7,6);}
  else if(st==='stun'||st==='dead'){g.strokeStyle='#151928';g.lineWidth=5;g.beginPath();for(let i=0;i<=6;i++)g.lineTo(-18+i*6,(i%2?-3:3));g.stroke();}
  else if(sleep){ell(g,0,1,6,4+Math.sin(t*2.4)*1.5);g.fill();}
  else{rr(g,-20,-6,40,14,5);g.fill();g.fillStyle='#eef1f7';for(const x of[-17,-8.3,.4,9.1])g.fillRect(x,-4.5,7.6,(st==='stomp'||st==='charge')?11:6);}
  g.restore();
  // Fäuste: zwei schwebende Felsbrocken
  for(const[f,s]of[[fl,-1],[fr,1]]){g.save();g.translate(f[0],f[1]);g.scale(s,1);const q=g.createRadialGradient(-6,-8,3,0,0,24);q.addColorStop(0,'#c3ccdf');q.addColorStop(1,'#626c8b');poly(g,FIST);g.fillStyle=q;g.fill();g.strokeStyle=ink;g.lineWidth=4;g.stroke();
    g.strokeStyle='rgba(35,40,56,.55)';g.lineWidth=2.6;g.beginPath();for(const x of[-7,1,9]){g.moveTo(x,4);g.lineTo(x+1,14);}g.stroke();g.restore();}
  g.restore();
}
/* Kiesel, Grolls Helfer: duckt sich und zittert, bevor er springt (o.haste ohne Bewegung) */
function drawKiesel(g,ang,walk,o){
  const t=o.t||0,mv=o.mv??0,step=Math.sin(walk||0)*mv,wind=o.haste&&!o.go,ink='#2b3044',lx=Math.cos(ang)*2.6,ly=Math.max(-.6,Math.sin(ang))*2;
  g.save();g.lineJoin='round';if(wind){g.translate(Math.sin(t*75)*1.4,3);g.scale(1.16,.8);}
  g.fillStyle='#4b536e';ell(g,-6,13+step*2.4,5,3.4);g.fill();ell(g,6,13-step*2.4,5,3.4);g.fill();
  g.translate(0,-Math.abs(step)*2.5);g.rotate(step*.1);crystal(g,1,-11,12,3.6,.12);
  const gr=g.createRadialGradient(-4,-6,2,0,0,17);gr.addColorStop(0,o.flash?'#fff':'#d3daea');gr.addColorStop(1,o.flash?'#fff':'#727c9a');poly(g,PEB);g.fillStyle=gr;g.fill();g.strokeStyle=wind?'#ff4d3d':ink;g.lineWidth=wind?3.4:2.6;g.stroke();
  for(const s of[-1,1]){const x=s*5.2+lx,y=-2+ly;g.fillStyle='#fff';ell(g,x,y,4.3,wind?3:4.6);g.fill();g.fillStyle='#1a1a1a';circ(g,x+lx*.5,y+ly*.5,2.1);g.fill();
    g.strokeStyle=ink;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(x+s*4,y-6.5);g.lineTo(x-s*3.4,y-4.2);g.stroke();}
  g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.moveTo(lx-3,6.6+ly);g.lineTo(lx,5.4+ly);g.lineTo(lx+3,6.6+ly);g.stroke();
  g.restore();
}
function drawBrawler(g,type,ang,walk,o={}){
  if(type==='puppe'){drawDummy(g,AC.BRAWLERS.puppe,ang,walk,o);return;}
  if(type==='groll'){drawGroll(g,ang,walk,o);return;}
  if(type==='kiesel'){drawKiesel(g,ang,walk,o);return;}
  SK=AC.look(type,o.skin|0);const b=SK.b,own=!SK.hat;   // own: eigene Kopfbedeckung (sonst sitzt dort die Mütze des Skins)
  if(o.hen){drawHen(g,b,ang,walk,o);return;}
  const t=o.t||0,flash=o.flash,mv=o.mv??1;
  FACE.hurt=o.hurt||0;FACE.atk=o.atk||0;FACE.dead=!!o.dead;FACE.sad=!!o.sad;FACE.t=t;FACE.emo=!FACE.dead&&FACE.hurt<=.3&&o.emo||'';
  FACE.sp=FACE.dead||FACE.hurt>.3||!!FACE.emo;FACE.calm=!FACE.sp&&!FACE.atk&&!FACE.sad;
  FACE.blink=!FACE.dead&&!o.noBlink&&(t*.37+.5)%1<.045;
  if(!o.ur&&(o.skin|0)!==AC.SKIN_UR&&AC.drawFigur&&AC.drawFigur(g,type,ang,walk,o))return;   // Körper aus figures.js. Ab hier: die runden Figuren von früher (Ur-Look)
  const step=Math.sin(walk||0)*mv,bob=Math.abs(step)*2.4;
  const back=Math.sin(ang)<-.3,lx=Math.cos(ang)*3.5,ly=Math.max(-1,Math.sin(ang))*2.5;
  g.save();
  // Füße
  g.fillStyle=b.dark;
  if(type==='rex'){rr(g,-16,10+step*2,11,8,3);g.fill();rr(g,5,10-step*2,11,8,3);g.fill();}
  else if(type==='gummi'){g.fillStyle=b.color;g.strokeStyle=b.dark;g.lineWidth=2;ell(g,-8,15+step*2.6,5.5,4.6);g.fill();g.stroke();ell(g,8,15-step*2.6,5.5,4.6);g.fill();g.stroke();}
  else if(type==='kiwi'){g.strokeStyle=C('#8a4a10');g.lineCap='round';for(const w of[4.6,2.6]){g.lineWidth=w;if(w<3)g.strokeStyle=C('#ffa53a');g.beginPath();for(const s of[-1,1]){const y=17-s*step*2.6;g.moveTo(s*6,10);g.lineTo(s*7,y);for(const k of[-4,0,4]){g.moveTo(s*7,y-1);g.lineTo(s*7+k,y+2.4);}}g.stroke();}}   // Vogelfüße
  else if(type!=='buh'){ell(g,-8,15+step*2.6,6,4.2);g.fill();ell(g,8,15-step*2.6,6,4.2);g.fill();}
  // Nur Grafik: im Stand atmen, beim Laufen hin und her watscheln (Drehpunkt an den Füßen)
  {const br=(1-mv)*Math.sin(t*2.8)*.035;g.translate(0,15);if(mv>0)g.rotate(Math.sin(walk||0)*.07*mv);g.scale(1-br*.6,1+br);g.translate(0,-15);}
  g.translate(0,-bob);if(type==='buh')g.translate(0,-3+Math.sin(t*2.6)*1.8);   // schwebt
  // Wirbel dreht beim Angriff die Fäuste einmal im Kreis
  const wa=ang+(type==='wirbel'&&FACE.atk>0?(1-FACE.atk)*TAU*1.5:0);
  const weapon=()=>{if(o.noWeapon)return;g.save();g.rotate(wa);weaponOf(g,type,t);hands(g,type,b);g.restore();};
  // Dinge hinter dem Körper
  if(type==='flora'){g.fillStyle=C('#ffc3e6');for(let i=0;i<7;i++){const a=Math.PI+i/6*Math.PI;g.save();g.translate(Math.cos(a)*15,-6+Math.sin(a)*15);g.rotate(a+Math.PI/2);ell(g,0,0,7,10);g.fill();g.strokeStyle=C('#d0559a');g.lineWidth=1.5;g.stroke();g.restore();}}
  if(type==='glut'){g.fillStyle=C('#8a2a1a');rr(g,-12,-4,24,22,6);g.fill();}
  if(type==='junkie'){   // Rasta-Locken (lila) mit Perlen, wippen beim Laufen
    for(let i=0;i<6;i++){const s=i<3?-1:1,k=i%3,x0=s*(8+k*4),y0=-11+k*2,sw=Math.sin(t*3+i*1.7)*2+step*1.5,ex=s*(17+k*3)+sw*1.4,ey=y0+19+k*2;
      g.lineCap='round';g.strokeStyle=C('#3a1756');g.lineWidth=6;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(s*(21+k*3)+sw,y0+7,ex,ey);g.stroke();
      g.strokeStyle=C('#8a3fc2');g.lineWidth=3;g.stroke();g.fillStyle=[C('#ffd23a'),C('#e8402f'),C('#2e9e44')][k];circ(g,ex,ey,2.4);g.fill();}}
  if(type==='schatten'){ // Katzenschwanz und flatternde Stirnband-Enden
    const w=Math.sin(t*3)*4;g.lineCap='round';g.strokeStyle=b.dark;g.lineWidth=7.5;g.beginPath();g.moveTo(-6,12);g.quadraticCurveTo(-27,12+w,-24,-7+w);g.stroke();
    g.strokeStyle=b.color;g.lineWidth=4.5;g.stroke();
    g.strokeStyle=C('#d62a2a');g.lineWidth=3;g.beginPath();g.moveTo(13,-10);g.quadraticCurveTo(23,-13+w*.5,29,-6+w);g.moveTo(13,-10);g.quadraticCurveTo(22,-6,27,0-w*.5);g.stroke();}
  if(type==='mira'){     // lange, silberne Haare
    g.fillStyle=C('#ddd0ff');g.strokeStyle=C('#8f6fd0');g.lineWidth=1.5;
    for(const s of[-1,1]){g.beginPath();g.moveTo(s*11,-12);g.quadraticCurveTo(s*25,0+Math.sin(t*2+s)*2,s*17,17);g.quadraticCurveTo(s*13,4,s*6,-7);g.closePath();g.fill();g.stroke();}}
  if(type==='stachel'){  // Kaktusarme
    g.lineCap='round';for(const s of[-1,1]){const w=Math.sin(t*2+s)*1.5;g.strokeStyle=b.dark;g.lineWidth=10;g.beginPath();g.moveTo(s*13,5);g.lineTo(s*24,3);g.lineTo(s*24,-11+w);g.stroke();
      g.strokeStyle=b.color;g.lineWidth=6.5;g.stroke();}}
  if(type==='kasimir'){  // Umhang, innen rot
    const w=Math.sin(t*2.4)*1.6+step*1.5;g.fillStyle=C('#2a1836');g.strokeStyle=C('#0f0816');g.lineWidth=2;g.beginPath();g.moveTo(-13,-9);g.quadraticCurveTo(-26+w,6,-23+w,19);g.quadraticCurveTo(-12,15,0,19);g.quadraticCurveTo(12,15,23+w,19);g.quadraticCurveTo(26+w,6,13,-9);g.closePath();g.fill();g.stroke();
    g.fillStyle=C('#e0304f');for(const s of[-1,1]){g.beginPath();g.moveTo(s*14,-6);g.quadraticCurveTo(s*22+w,6,s*20+w,15.5);g.lineTo(s*14,14);g.closePath();g.fill();}}
  if(type==='plopp'){    // wilde weiße Haare an den Seiten
    g.fillStyle=C('#f6f8ff');g.strokeStyle=C('#8a93c0');g.lineWidth=1.8;g.lineJoin='round';
    for(const s of[-1,1]){const w=Math.sin(t*2.6+s)*1.3+step;g.beginPath();g.moveTo(s*7,-15);g.lineTo(s*13,-29+w);g.lineTo(s*17,-20);g.lineTo(s*27,-24+w);g.lineTo(s*22.5,-13);g.lineTo(s*31,-8+w);g.lineTo(s*22,-3);g.lineTo(s*26,5+w);g.lineTo(s*12,4);g.closePath();g.fill();g.stroke();}}
  if(back)weapon();
  // Körper
  if(type==='rex'){
    const gr=g.createLinearGradient(0,-20,0,20);gr.addColorStop(0,flash?C('#fff'):b.light);gr.addColorStop(.5,flash?C('#fff'):b.color);gr.addColorStop(1,b.dark);
    g.fillStyle=gr;rr(g,-19,-19,38,36,10);g.fill();g.strokeStyle=b.dark;g.lineWidth=3;g.stroke();
    g.fillStyle=C('#6b7488');for(const[x,y]of[[-13,-13],[13,-13],[-13,11],[13,11]]){circ(g,x,y,1.8);g.fill();}
  }else if(type==='gummi'){   // wabbelnder Kaugummi-Glibber
    g.beginPath();for(let i=0;i<=28;i++){const a=i/28*TAU,r=19+Math.sin(a*3+t*5)*1.1+Math.sin(a*2-t*3)*.8;i?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();
    const gr=g.createRadialGradient(-6,-9,2,0,0,22);gr.addColorStop(0,flash?C('#fff'):b.light);gr.addColorStop(.5,flash?C('#fff'):b.color);gr.addColorStop(1,flash?C('#ffd'):b.dark);
    g.fillStyle=gr;g.fill();g.strokeStyle=b.dark;g.lineWidth=3;g.stroke();
    g.fillStyle='rgba(255,255,255,.35)';circ(g,9,9,2.4);g.fill();circ(g,-11,7,1.6);g.fill();circ(g,4,14,1.2);g.fill();
  }else if(type==='buh'){     // Bettlaken mit welligem Saum
    g.beginPath();g.moveTo(-19,13);g.bezierCurveTo(-22,-8,-15,-20.5,0,-20.5);g.bezierCurveTo(15,-20.5,22,-8,19,13);
    for(let i=0;i<5;i++){const x=19-i*7.6;g.quadraticCurveTo(x-3.8,(i%2?10:21)+Math.sin(t*4.4+i*1.4)*2+step*(i-2)*.8,x-7.6,14+(i===4?-1:0));}g.closePath();
    const gr=g.createRadialGradient(-6,-9,2,0,0,25);gr.addColorStop(0,flash?C('#fff'):b.light);gr.addColorStop(.55,flash?C('#fff'):b.color);gr.addColorStop(1,flash?C('#ffd'):b.dark);g.fillStyle=gr;g.fill();g.strokeStyle=b.dark;g.lineWidth=2.8;g.lineJoin='round';g.stroke();
  }else bodyCircle(g,b,flash);
  if(type==='kiwi'){     // zottelige Federn
    g.strokeStyle=C('#6b4420');g.lineWidth=1.7;g.lineCap='round';g.beginPath();for(let i=0;i<22;i++){const a=i/22*TAU+.1,q=20+(i%3)*1.4;g.moveTo(Math.cos(a)*16.5,Math.sin(a)*16.5);g.lineTo(Math.cos(a+.13)*q,Math.sin(a+.13)*q);}
    for(const[x,y]of[[-10,8],[-3,12],[5,11],[11,6],[-13,1],[12,-2]]){g.moveTo(x,y);g.lineTo(x+1,y+4);}g.stroke();}
  if(type==='kasimir'&&back&&!flash){   // von hinten sieht man den Umhang
    g.save();circ(g,0,0,17.6);g.clip();g.fillStyle=C('#2a1836');g.fillRect(-20,-20,40,40);g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=2;g.beginPath();for(const x of[-8,0,8]){g.moveTo(x,-6);g.quadraticCurveTo(x*1.3,6,x*1.6,19);}g.stroke();g.restore();}
  if(type==='plopp'&&!flash){  // Laborkittel mit Kragen
    g.save();circ(g,0,0,17.6);g.clip();g.fillStyle=C('#ffffff');g.strokeStyle=C('#8a93c0');g.lineWidth=1.6;g.beginPath();g.moveTo(-22,8);if(back)g.quadraticCurveTo(0,4,22,8);else{g.lineTo(-7,9.5);g.lineTo(0,17);g.lineTo(7,9.5);}g.lineTo(22,8);g.lineTo(22,24);g.lineTo(-22,24);g.closePath();g.fill();g.stroke();g.restore();}
  if(type==='junkie'&&!flash){  // Batik-Shirt (nur unten): bunte Flecken, die langsam kreisen
    g.save();circ(g,0,0,17.5);g.clip();g.beginPath();g.rect(-20,11,40,12);g.clip();
    g.fillStyle=C('#8a5cff');g.fillRect(-20,11,40,12);const cols=[C('#ff5fc8'),C('#ffe14d'),C('#3fd6c0'),C('#ff8a2f')];
    for(let i=0;i<7;i++){const a=i*.9+t*.6;g.fillStyle=cols[i%4];circ(g,Math.cos(a)*13,15+Math.sin(a*1.7)*3,3.5+(i%2)*1.5);g.fill();}g.restore();
    g.strokeStyle=b.dark;g.lineWidth=1.6;g.beginPath();g.moveTo(-15,11.3);g.quadraticCurveTo(0,13.5,15,11.3);g.stroke();}
  if(type==='bumm'&&!flash){g.fillStyle=b.light;ell(g,0,9,11,7.5);g.fill();}
  if(type==='wirbel'){g.strokeStyle=C('rgba(58,140,255,.7)');g.lineWidth=2.4;g.beginPath();
    for(let i=0;i<=36;i++){const a=i/36*TAU*1.6+t*4,r=2+i*.36;const x=Math.cos(a)*r,y=3+Math.sin(a)*r*.75;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
  if(type==='mira'){g.fillStyle='rgba(255,236,140,.95)';for(const[x,y,r]of[[-9,10,2.4],[8,12,1.9],[12,3,1.6]]){star(g,x,y,r);g.fill();}}
  if(type==='stachel'){g.strokeStyle=C('rgba(20,80,20,.45)');g.lineWidth=1.6;g.beginPath();for(const x of[-9,0,9]){g.moveTo(x,-17);g.quadraticCurveTo(x*1.25,0,x,17);}g.stroke();
    g.strokeStyle=C('#fffbe0');g.lineWidth=1.2;g.beginPath();for(let i=0;i<14;i++){const a=i/14*TAU+.2;g.moveTo(Math.cos(a)*18,Math.sin(a)*18);g.lineTo(Math.cos(a)*22.5,Math.sin(a)*22.5);}g.stroke();}
  if(SK.stars&&!flash)starBody(g,type,t);
  g.fillStyle='rgba(255,255,255,.3)';ell(g,-7,-10,6,4);g.fill();
  // Kopfschmuck und Gesicht
  switch(type){
    case 'funke':
      if(!back){eyes(g,lx,ly,{brow:C('#5a1a05'),angry:true});mouth(g,lx,7+ly,C('#5a1a05'),'smile');}
      if(own){g.fillStyle=C('#d6261e');rr(g,-18,-13,36,5,2);g.fill();
      {const gr=g.createLinearGradient(0,-34,0,-12);gr.addColorStop(0,C('#fff27a'));gr.addColorStop(1,C('#ff9b2f'));g.fillStyle=gr;}
      g.beginPath();g.moveTo(-16,-13);g.lineTo(-12,-28);g.lineTo(-6,-17);g.lineTo(-1,-33+Math.sin(t*9)*2);g.lineTo(5,-17);g.lineTo(11,-29);g.lineTo(16,-13);g.closePath();g.fill();
      g.strokeStyle=C('#a8460f');g.lineWidth=2;g.stroke();}break;
    case 'nova':
      g.fillStyle=C('#40258f');g.beginPath();g.arc(0,-3,20,Math.PI*.95,Math.PI*2.05);g.quadraticCurveTo(10,-30,0,-30);g.quadraticCurveTo(-10,-30,-19,-6);g.fill();
      g.strokeStyle=C('#2a1660');g.lineWidth=2;g.stroke();
      if(own){g.strokeStyle=C('#cdbdff');g.lineWidth=2;g.beginPath();g.moveTo(6,-22);g.lineTo(10,-34);g.stroke();
      g.fillStyle=C('#7fe8ff');circ(g,10,-35,3+Math.sin(t*6));g.fill();}
      if(!back){g.fillStyle=C('#120c26');rr(g,-15+lx,-7+ly,30,10,5);g.fill();
        if(FACE.sp)eyes(g,lx*1.4,ly,{gap:7,ink:C('#7fe8ff')});
        else{g.fillStyle=C('#7fe8ff');g.shadowColor=C('#7fe8ff');g.shadowBlur=8;rr(g,-11+lx*1.4,-4+ly,8,4*(FACE.atk>0?.6:1),2);g.fill();rr(g,3+lx*1.4,-4+ly,8,4*(FACE.atk>0?.6:1),2);g.fill();g.shadowBlur=0;}}
      break;
    case 'brocken':
      if(!back){eyes(g,lx,ly+2,{brow:C('#1e4a0a'),angry:true});mouth(g,lx,8+ly,C('#1e4a0a'),'teeth');}
      if(own){g.fillStyle=C('#e08a1e');g.beginPath();g.arc(0,-6,20.5,Math.PI*1.03,-Math.PI*.03);g.closePath();g.fill();g.strokeStyle=C('#8a4f0a');g.lineWidth=2;g.stroke();
      g.fillStyle=C('#8a4f0a');g.fillRect(-21,-8,42,4);
      g.fillStyle=C('#fff6b0');circ(g,0,-20,4.5);g.fill();g.strokeStyle=C('#8a4f0a');g.lineWidth=1.5;g.stroke();}break;
    case 'flora':
      if(own){g.fillStyle=C('#ffe066');circ(g,0,-19,5);g.fill();
      g.fillStyle=C('#4cc45a');g.save();g.translate(9,-17);g.rotate(-.6);ell(g,0,0,6,3);g.fill();g.restore();}
      if(!back){eyes(g,lx,ly,{r:5.8});g.fillStyle='rgba(255,90,150,.45)';ell(g,-11+lx,5+ly,3.5,2);g.fill();ell(g,11+lx,5+ly,3.5,2);g.fill();
        mouth(g,lx,6+ly,C('#a0306e'),'smile',3);}
      break;
    case 'volt':
      if(own){g.fillStyle=C('#fffbe0');g.beginPath();g.moveTo(-14,-12);g.lineTo(-9,-30);g.lineTo(-4,-20);g.lineTo(2,-36);g.lineTo(5,-21);g.lineTo(12,-31);g.lineTo(14,-12);g.closePath();g.fill();
      g.strokeStyle=C('#c99a00');g.lineWidth=2;g.stroke();}
      if(!back){eyes(g,lx,ly+1,{pupil:C('#004a7a')});mouth(g,lx,6.5+ly,C('#7a5a00'),'flat');}
      g.fillStyle=C('#33384a');rr(g,-16,-14,32,7,3);g.fill();g.fillStyle=C('#7fe8ff');circ(g,-7,-10.5,3);g.fill();circ(g,7,-10.5,3);g.fill();break;
    case 'glut':
      g.fillStyle=C('#3a0c08');for(const s of[-1,1]){g.beginPath();g.moveTo(s*10,-14);g.quadraticCurveTo(s*22,-22,s*17,-32);g.quadraticCurveTo(s*14,-22,s*4,-17);g.closePath();g.fill();}
      if(own){const f=Math.sin(t*14)*2;g.fillStyle=C('#ffb02e');g.beginPath();g.moveTo(-7,-15);g.quadraticCurveTo(-8,-26-f,0,-33+f);g.quadraticCurveTo(8,-26+f,7,-15);g.closePath();g.fill();
       g.fillStyle=C('#fff27a');g.beginPath();g.moveTo(-3,-15);g.quadraticCurveTo(-3,-22,0,-26-f);g.quadraticCurveTo(3,-22,3,-15);g.closePath();g.fill();}
      if(!back&&(FACE.sp||FACE.blink)){eyes(g,lx,ly+1,{gap:7,ink:FACE.emo==='angry'?C('#3a0c08'):C('#ffe04a'),white:C('#ffe04a')});}
      else if(!back){for(const s of[-1,1]){g.fillStyle=C('#ffe04a');g.shadowColor=C('#ff9b2f');g.shadowBlur=6;ell(g,s*7+lx,-1+ly,4.5,3.2);g.fill();g.shadowBlur=0;g.fillStyle=C('#3a0c08');circ(g,s*7+lx*1.5,-1+ly,1.6);g.fill();}
        g.strokeStyle=C('#3a0c08');g.lineWidth=2.5;g.beginPath();g.moveTo(-12+lx,-7+ly);g.lineTo(-3+lx,-4+ly);g.moveTo(12+lx,-7+ly);g.lineTo(3+lx,-4+ly);g.stroke();}
      if(!back&&(FACE.atk>0||FACE.sp))mouth(g,lx,6+ly,C('#3a0c08'),'flat',3.5);
      break;
    case 'frost':
      g.fillStyle=C('#e8f8ff');g.strokeStyle=C('#5cb8e6');g.lineWidth=1.5;
      if(own)for(const[x,h,w]of[[-9,14,5],[0,20,6],[9,14,5]]){g.beginPath();g.moveTo(x-w,-14);g.lineTo(x,-14-h);g.lineTo(x+w,-14);g.closePath();g.fill();g.stroke();}
      if(!back){eyes(g,lx,ly,{pupil:C('#1d4f75')});}
      g.fillStyle=C('#2d6e96');rr(g,-17,7,34,7,3);g.fill();g.fillRect(8,10,6,10);break;
    case 'rex':
      if(own){g.strokeStyle=C('#454e60');g.lineWidth=2.5;g.beginPath();g.moveTo(9,-19);g.lineTo(13,-31);g.stroke();
      g.fillStyle=Math.sin(t*4)>0?C('#ff4d4d'):C('#ffb02e');circ(g,13,-32,3);g.fill();}
      if(!back){g.fillStyle=C('#1a1d24');rr(g,-14+lx,-9+ly,28,10,4);g.fill();
        if(FACE.sp)eyes(g,lx*1.6,ly-1,{gap:FACE.emo?6.4:5,ink:C('#ff3b3b')});
        else{g.fillStyle=C('#ff3b3b');g.shadowColor=C('#ff3b3b');g.shadowBlur=10;rr(g,-6+lx*2.2,-6+ly,12,4,2);g.fill();g.shadowBlur=0;}
        g.fillStyle=C('#6b7488');rr(g,-8,6,16,5,2);g.fill();}
      break;
    case 'junkie':{
      const side=Math.cos(ang)>=0?-1:1;   // Joint auf der Seite, die nicht von der Waffe verdeckt wird
      // Rasta-Mütze (rot, gelb, grün), weit und nach hinten hängend
      if(own){g.beginPath();g.moveTo(-18,-10);g.quadraticCurveTo(-21,-31,-2,-33);g.quadraticCurveTo(21,-35,25,-21);g.quadraticCurveTo(24,-12,18,-10);g.closePath();
      g.save();g.clip();g.fillStyle=C('#2e9e44');g.fillRect(-30,-17,60,10);g.fillStyle=C('#ffd23a');g.fillRect(-30,-25,60,8);g.fillStyle=C('#e8402f');g.fillRect(-30,-42,60,17);g.restore();
      g.strokeStyle=C('#3a1a0a');g.lineWidth=2;g.stroke();
      g.fillStyle=C('#2e9e44');rr(g,-18,-13,36,5,2.5);g.fill();g.strokeStyle=C('#14501f');g.lineWidth=1.5;g.stroke();}
      if(!back){
        if(FACE.sp||FACE.blink)eyes(g,lx,ly+1,{});
        else{ // verrückte Augen: links groß und weit offen, rechts klein und halb zu, Pupillen rollen unabhängig voneinander
          const E=[{x:-7+lx,y:-1+ly,r:6.4},{x:7+lx,y:0+ly,r:4.6}];
          for(const e of E){g.fillStyle=C('#fffbe8');circ(g,e.x,e.y,e.r);g.fill();g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.2;g.stroke();
            g.strokeStyle='rgba(225,35,35,.8)';g.lineWidth=.8;g.beginPath();
            for(let k=0;k<3;k++){const a=k*2.1+.5;g.moveTo(e.x+Math.cos(a)*e.r*.95,e.y+Math.sin(a)*e.r*.95);g.lineTo(e.x+Math.cos(a+.35)*e.r*.45,e.y+Math.sin(a+.35)*e.r*.45);}g.stroke();}
          const p1x=Math.sin(t*1.9)*2.3,p1y=Math.cos(t*1.3)*1.9,p2x=Math.cos(t*2.7)*1.3,p2y=Math.sin(t*2.2)*.9;
          g.fillStyle=C('#1a1a1a');circ(g,E[0].x+p1x+lx*.3,E[0].y+p1y,FACE.atk?3:2.2);g.fill();circ(g,E[1].x+p2x+lx*.3,E[1].y+p2y+.8,1.9);g.fill();
          g.fillStyle=C('#fff');circ(g,E[0].x+p1x+lx*.3+.8,E[0].y+p1y-.8,.8);g.fill();
          const R1=E[1];g.fillStyle=b.color;g.beginPath();g.ellipse(R1.x,R1.y-.6,R1.r+.9,R1.r*.85,0,Math.PI,TAU);g.fill();
          g.strokeStyle=b.dark;g.lineWidth=1.5;g.beginPath();g.moveTo(R1.x-R1.r-.8,R1.y-.6);g.lineTo(R1.x+R1.r+.8,R1.y-.6);g.stroke();}
        // schiefes Grinsen mit Zahnlücke
        g.save();g.translate(lx-side*1.5,8+ly);g.rotate(-.14*side);mouth(g,0,0,C('#0f3d2b'),'grin',4.2);
        if(FACE.calm){g.fillStyle=C('#0f3d2b');g.fillRect(-1.6,0,1.7,1.9);}g.restore();
        // Joint im Mundwinkel mit Glut (in der Fassung für die Läden ein Lolli)
        const jx=lx+side*4.5,jy=8.5+ly,ex=jx+side*13,ey=jy+3.2,dx=ex-jx,dy=ey-jy,L0=Math.hypot(dx,dy),nx=-dy/L0,ny=dx/L0;
        if(AC.LADEN){g.lineCap='round';g.strokeStyle='#9c8f73';g.lineWidth=3;g.beginPath();g.moveTo(jx,jy);g.lineTo(ex,ey);g.stroke();g.strokeStyle='#f4eedf';g.lineWidth=1.6;g.stroke();
          g.fillStyle='#ff5fc8';circ(g,ex,ey,5);g.fill();g.strokeStyle='#8a1f66';g.lineWidth=1.5;g.stroke();g.strokeStyle='#fff';g.lineWidth=1.2;g.beginPath();for(let i=0;i<=16;i++){const a=i*.55,r=i*.21;g.lineTo(ex+Math.cos(a)*r,ey+Math.sin(a)*r);}g.stroke();break;}
        g.fillStyle=C('#f4eedf');g.beginPath();g.moveTo(jx+nx*1.3,jy+ny*1.3);g.lineTo(ex+nx*2.2,ey+ny*2.2);g.lineTo(ex-nx*2.2,ey-ny*2.2);g.lineTo(jx-nx*1.3,jy-ny*1.3);g.closePath();g.fill();
        g.strokeStyle=C('#9c8f73');g.lineWidth=.9;g.stroke();
        g.strokeStyle=C('#c9a46a');g.lineWidth=2.6;g.lineCap='butt';g.beginPath();g.moveTo(jx,jy);g.lineTo(jx+dx*.22,jy+dy*.22);g.stroke();g.lineCap='round';
        const fl=.6+.4*Math.sin(t*9)+(FACE.atk?.4:0);g.fillStyle=C('#ff8a2f');g.shadowColor=C('#ff5a1f');g.shadowBlur=7*fl;circ(g,ex,ey,2.4);g.fill();g.shadowBlur=0;
        g.fillStyle=C('#fff27a');circ(g,ex+side*.6,ey,1.1*fl);g.fill();
      }
      // Rauch steigt aus dem Joint auf (auch von hinten zu sehen)
      if(!AC.LADEN){const sx=lx+side*17.5,sy=back?2:11.7+ly;
        for(let k=0;k<4;k++){const ph=(t*.65+k/4)%1;g.fillStyle=`rgba(225,228,235,${(1-ph)*.55})`;circ(g,sx+side*ph*5+Math.sin(t*2+k*1.7)*3*ph,sy-ph*30,1.6+ph*4.8);g.fill();}}
      break;}
    case 'schatten':{
      for(const s of[-1,1]){g.fillStyle=b.color;g.beginPath();g.moveTo(s*5,-16);g.lineTo(s*15,-31);g.lineTo(s*18,-11);g.closePath();g.fill();g.strokeStyle=b.dark;g.lineWidth=2;g.stroke();
        g.fillStyle=C('#ff9ec4');g.beginPath();g.moveTo(s*8.5,-16);g.lineTo(s*14.5,-26);g.lineTo(s*16,-13.5);g.closePath();g.fill();}
      g.fillStyle=C('#d62a2a');rr(g,-18,-13,36,6,3);g.fill();g.strokeStyle=C('#7a0e0e');g.lineWidth=1.5;g.stroke();
      if(!back){
        if(FACE.sp||FACE.blink)eyes(g,lx,ly+1,{ink:C('#ffe04a')});
        else for(const s of[-1,1]){const cx=s*6.5+lx,cy=-.5+ly;g.fillStyle=C('#ffe04a');g.beginPath();g.ellipse(cx,cy,5.2,FACE.atk?3:4.3,s*.28,0,TAU);g.fill();
          g.strokeStyle=C('#5a4a00');g.lineWidth=1;g.stroke();g.fillStyle=C('#111');g.beginPath();g.ellipse(cx+lx*.35,cy,1.3,3.5,0,0,TAU);g.fill();
          g.fillStyle=C('#fff');circ(g,cx+lx*.35+1.3,cy-1.6,.8);g.fill();}
        g.fillStyle=C('#1d1a27');g.beginPath();g.moveTo(-16,5);g.quadraticCurveTo(0,1.5,16,5);g.lineTo(13,13);g.quadraticCurveTo(0,17,-13,13);g.closePath();g.fill();
        g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1;g.beginPath();for(const s of[-1,1])for(const k of[0,1]){g.moveTo(s*13,7.5+k*3);g.lineTo(s*24,5.5+k*5);}g.stroke();}
      break;}
    case 'bumm':{
      for(const s of[-1,1]){g.fillStyle=b.color;circ(g,s*13,-15,5.6);g.fill();g.strokeStyle=b.dark;g.lineWidth=2;g.stroke();g.fillStyle=C('#ffb3b3');circ(g,s*13,-15,2.8);g.fill();}
      if(own){g.fillStyle=C('#6b4423');g.beginPath();g.arc(0,-5,18.5,Math.PI*1.08,-Math.PI*.08);g.closePath();g.fill();g.strokeStyle=C('#3a2410');g.lineWidth=2;g.stroke();
      g.fillStyle=C('#3a2410');g.fillRect(-18,-15.5,36,3.5);
      for(const s of[-1,1]){g.fillStyle=C('#c9a24a');circ(g,s*7,-14,5.4);g.fill();g.fillStyle=C('#8fe3ff');circ(g,s*7,-14,3.7);g.fill();g.fillStyle='rgba(255,255,255,.75)';circ(g,s*7-1.2,-15.3,1.2);g.fill();}}
      if(!back){g.fillStyle=b.light;ell(g,-12+lx*.5,5+ly,5.5,4.5);g.fill();ell(g,12+lx*.5,5+ly,5.5,4.5);g.fill();
        eyes(g,lx,ly+1,{r:4.6});g.fillStyle=C('#ff7a8a');ell(g,lx,4.5+ly,2.4,1.7);g.fill();
        mouth(g,lx,6.5+ly,C('#3a2410'),'smile',2.6);
        if(FACE.calm){g.fillStyle=C('#fff');g.strokeStyle=C('#3a2410');g.lineWidth=.8;rr(g,lx-2.6,9.2+ly,5.2,3.6,1);g.fill();g.stroke();g.beginPath();g.moveTo(lx,9.2+ly);g.lineTo(lx,12.8+ly);g.stroke();}}
      break;}
    case 'mira':{
      if(own){const sw=Math.sin(t*1.8)*3;g.fillStyle=C('#1a1f5c');g.strokeStyle=C('#0c0f33');g.lineWidth=2;
      g.beginPath();g.moveTo(-14,-12);g.quadraticCurveTo(-8,-30,2,-38);g.quadraticCurveTo(10+sw,-46,20+sw,-40);g.quadraticCurveTo(10,-36,8,-30);g.quadraticCurveTo(12,-20,14,-12);g.closePath();g.fill();g.stroke();
      ell(g,0,-11.5,25,6);g.fill();g.stroke();
      g.fillStyle=C('#8a3cff');g.beginPath();g.moveTo(-14,-14.5);g.lineTo(14,-14.5);g.lineTo(12.5,-20);g.lineTo(-12.5,-20);g.closePath();g.fill();
      g.strokeStyle=C('#ffd23a');g.lineWidth=1.8;g.strokeRect(-3.5,-20,7,5.5);
      g.fillStyle=C('#ffe66b');star(g,20+sw,-40,3.4);g.fill();}
      if(!back){eyes(g,lx,ly+1,{pupil:C('#5a2ca0')});
        if(!FACE.sp&&!FACE.blink){g.strokeStyle=C('#1a1240');g.lineWidth=1.4;g.beginPath();
          for(const s of[-1,1]){const cx=s*6.5+lx,cy=-1+ly-5.6;g.moveTo(cx+s*3,cy+.6);g.lineTo(cx+s*5.6,cy-1.6);g.moveTo(cx+s*4.6,cy+2);g.lineTo(cx+s*7.2,cy+.8);}g.stroke();}
        mouth(g,lx,7+ly,C('#7a1f6e'),'smile',3);}
      // kleiner Geist, der um sie kreist
      g.save();g.translate(Math.cos(t*2)*27,-4+Math.sin(t*2)*9+Math.sin(t*6)*1.5);g.globalAlpha*=.85;g.fillStyle=C('#eaf6ff');
      g.beginPath();g.arc(0,-2,5,Math.PI,0);g.lineTo(5,4);g.quadraticCurveTo(3.3,6.5,1.7,4);g.quadraticCurveTo(0,6.5,-1.7,4);g.quadraticCurveTo(-3.3,6.5,-5,4);g.closePath();g.fill();
      g.fillStyle=C('#223');circ(g,-1.8,-2,1);g.fill();circ(g,1.8,-2,1);g.fill();g.restore();
      break;}
    case 'gummi':{
      if(own){const w=Math.sin(t*4)*2;g.fillStyle=b.color;g.strokeStyle=b.dark;g.lineWidth=2.5;g.beginPath();g.moveTo(-8,-15);g.quadraticCurveTo(-4,-26,3+w,-29);g.quadraticCurveTo(1,-22,8,-15);g.closePath();g.fill();g.stroke();
       g.fillStyle='rgba(255,255,255,.5)';ell(g,-1.5,-20,1.6,3);g.fill();}
      if(!back){eyes(g,lx,ly,{r:6});g.fillStyle='rgba(255,255,255,.45)';ell(g,-11+lx,5+ly,3,1.8);g.fill();ell(g,11+lx,5+ly,3,1.8);g.fill();
        mouth(g,lx,7+ly,C('#7a0e45'),'smile',3.5);
        // Kaugummiblase: wird größer und platzt
        const ph=(t*.32)%1;if(FACE.calm&&ph<.55){const r=1+ph/.55*8;
          g.fillStyle=C('rgba(255,140,200,.82)');circ(g,lx+4,10+ly+r*.4,r);g.fill();g.strokeStyle=b.dark;g.lineWidth=1.2;g.stroke();g.fillStyle='rgba(255,255,255,.65)';circ(g,lx+4-r*.35,10+ly,r*.25);g.fill();}}
      break;}
    case 'wirbel':{
      if(own){g.fillStyle=C('#3a8cff');g.beginPath();g.arc(0,-8,16.5,Math.PI*1.1,-Math.PI*.1);g.closePath();g.fill();g.strokeStyle=C('#1a4f99');g.lineWidth=2;g.stroke();
      g.fillStyle=C('#ffd23a');g.fillRect(-1.5,-27,3,6);
      const pw=Math.cos(t*22)*14;g.fillStyle=C('#ff4d4d');ell(g,pw/2,-27.5,Math.abs(pw)/2+1.5,2.7);g.fill();g.fillStyle=C('#3fd6c0');ell(g,-pw/2,-27.5,Math.abs(pw)/2+1.5,2.7);g.fill();
      g.fillStyle=C('#ffd23a');circ(g,0,-27.5,2.5);g.fill();}
      if(!back){eyes(g,lx,ly+1,{brow:C('#2a3550'),angry:true});mouth(g,lx,7.5+ly,C('#2a3550'),'grin',3.4);}
      break;}
    case 'bollwerk':{
      const sw=Math.sin(t*3)*2;if(own){g.fillStyle=C('#d62a2a');g.beginPath();g.moveTo(-4,-17);g.quadraticCurveTo(-2+sw,-37,11+sw,-34);g.quadraticCurveTo(4,-28,5,-17);g.closePath();g.fill();g.strokeStyle=C('#7a0e0e');g.lineWidth=1.5;g.stroke();}
      const gr=g.createLinearGradient(0,-22,0,8);gr.addColorStop(0,C('#eef2f8'));gr.addColorStop(1,C('#8a94a8'));g.fillStyle=gr;
      g.beginPath();g.arc(0,-5,16.5,Math.PI,0);g.lineTo(16.5,6);g.quadraticCurveTo(0,11,-16.5,6);g.closePath();g.fill();g.strokeStyle=C('#4a5266');g.lineWidth=2;g.stroke();
      if(!back){g.fillStyle=C('#1a1d24');rr(g,-12+lx,-6+ly,24,8,3);g.fill();g.fillRect(-2+lx,-6+ly,4,12);
        eyes(g,lx,ly-.5,{r:3.3,gap:6,white:C('#fff6c8'),ink:C('#fff6c8'),pupil:C('#1a1a1a')});}
      g.fillStyle=C('#4a5266');for(const x of[-12,12]){circ(g,x,3,1.6);g.fill();}
      break;}
    case 'stachel':{
      if(own){g.fillStyle=C('#a8763c');g.strokeStyle=C('#5a3a14');g.lineWidth=2;
      g.beginPath();g.moveTo(-12,-14);g.quadraticCurveTo(-13,-30,-4,-29);g.quadraticCurveTo(0,-26,4,-29);g.quadraticCurveTo(13,-30,12,-14);g.closePath();g.fill();g.stroke();
      ell(g,0,-14,25,5.5);g.fill();g.stroke();g.fillStyle=C('#5a3a14');g.fillRect(-12,-20,24,3.5);
      g.fillStyle=C('#ff6fae');for(let k=0;k<5;k++){const a=k/5*TAU+t*.5;circ(g,9+Math.cos(a)*2.8,-18.5+Math.sin(a)*2.8,2.2);g.fill();}g.fillStyle=C('#ffe066');circ(g,9,-18.5,1.6);g.fill();}
      if(!back){eyes(g,lx,ly,{brow:C('#1f5e1d'),angry:true});
        if(!FACE.dead){g.fillStyle=C('#2a1a0a');g.beginPath();g.moveTo(lx,5+ly);g.quadraticCurveTo(lx-6,3+ly,lx-10.5,7.5+ly);g.quadraticCurveTo(lx-5,6+ly,lx,7+ly);g.quadraticCurveTo(lx+5,6+ly,lx+10.5,7.5+ly);g.quadraticCurveTo(lx+6,3+ly,lx,5+ly);g.fill();}
        mouth(g,lx,9.5+ly,C('#1f3d10'),'flat',3);}
      break;}
    case 'hein':{      // Fischer: Südwester, rote Nase, weißer Vollbart
      if(!back){
        g.fillStyle=C('#f6cba6');ell(g,lx*.8,-1+ly*.7,14.6,11);g.fill();
        g.fillStyle=C('#fbfdff');g.strokeStyle=C('#9fb0c4');g.lineWidth=1.7;g.lineJoin='round';g.beginPath();g.moveTo(-15.5+lx*.6,-3+ly*.6);
        for(const[a,c,d,e]of[[-22,5,-16,8],[-19,15,-10,14],[-8,21.5,0,17],[8,21.5,10,14],[19,15,16,8],[22,5,15.5,-3]])g.quadraticCurveTo(a+lx*.6,c+ly*.6,d+lx*.6,e+ly*.6);
        g.quadraticCurveTo(11+lx,5+ly,lx,4.6+ly);g.quadraticCurveTo(-11+lx,5+ly,-15.5+lx*.6,-3+ly*.6);g.closePath();g.fill();g.stroke();
        mouth(g,lx,9.4+ly,C('#7a3a2a'),'smile',3);
        g.fillStyle=C('#fbfdff');g.strokeStyle=C('#9fb0c4');g.lineWidth=1.6;for(const s of[-1,1]){g.beginPath();g.moveTo(lx,4.4+ly);g.quadraticCurveTo(lx+s*6,2.6+ly,lx+s*9.5,7.6+ly);g.quadraticCurveTo(lx+s*4,9+ly,lx,6.6+ly);g.closePath();g.fill();g.stroke();}
        eyes(g,lx,ly-1.4,{r:4.2,gap:6.2,brow:C('#c9d4e2')});g.fillStyle=C('#f08a6a');ell(g,lx*1.35,2.8+ly,3.9,3.3);g.fill();g.fillStyle='rgba(255,255,255,.6)';circ(g,lx*1.35-1.2,1.7+ly,1);g.fill();}
      if(own){g.fillStyle=C('#ffcf33');g.strokeStyle=C('#8a5f00');g.lineWidth=2;if(back){g.beginPath();g.moveTo(-20,-12);g.quadraticCurveTo(-20,3,0,4);g.quadraticCurveTo(20,3,20,-12);g.closePath();g.fill();g.stroke();}   // hinten hängt er tief in den Nacken
        g.beginPath();g.moveTo(-15.5,-11);g.bezierCurveTo(-17,-32,17,-32,15.5,-11);g.closePath();g.fill();g.stroke();g.strokeStyle=C('#d99a00');g.lineWidth=1.5;g.beginPath();for(const s of[-1,1]){g.moveTo(s*1.5,-26.4);g.quadraticCurveTo(s*8,-21,s*7.6,-13);}g.stroke();
        g.fillStyle=C('#ffcf33');g.strokeStyle=C('#8a5f00');g.lineWidth=2;ell(g,0,-11,24.5,5.6);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.55)';ell(g,-8,-12.4,8,1.7);g.fill();ell(g,-7.5,-21,2.6,4.4);g.fill();}
      break;}
    case 'buddel':{    // Maulwurf: dicke Brille, rosa Nase, Helm mit Lampe
      if(!back){
        g.fillStyle=b.light;ell(g,lx*1.1,7+ly,9.6,7);g.fill();mouth(g,lx*1.1,10.6+ly,C('#3a1f28'),'smile',3);
        eyes(g,lx,ly+.4,{r:3.9,gap:7});
        if(!FACE.sp){g.strokeStyle=C('#1f1a24');g.lineWidth=2.3;for(const s of[-1,1]){g.fillStyle='rgba(190,235,255,.1)';circ(g,s*7+lx,-1.6+ly,6.5);g.fill();g.stroke();}g.beginPath();g.moveTo(-1.2+lx,-2.4+ly);g.lineTo(1.2+lx,-2.4+ly);g.stroke();
          g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.4;g.beginPath();for(const s of[-1,1]){g.moveTo(s*7+lx-4,-3+ly);g.lineTo(s*7+lx-1.6,-5.6+ly);}g.stroke();}
        g.fillStyle=C('#ff8fae');g.strokeStyle=C('#9a2f55');g.lineWidth=1.6;ell(g,lx*1.8,4.6+ly*1.2,5.4,4);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.7)';ell(g,lx*1.8-1.6,3.2+ly*1.2,1.7,1);g.fill();
        g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.beginPath();for(const s of[-1,1])for(const k of[0,1]){g.moveTo(lx+s*9,7+k*2.4+ly);g.lineTo(lx+s*17,5.4+k*4.4+ly);}g.stroke();}
      if(own){g.fillStyle=C('#e5432f');g.strokeStyle=C('#7a1408');g.lineWidth=2;g.beginPath();g.arc(0,-8,17.6,Math.PI*1.04,-Math.PI*.04);g.closePath();g.fill();g.stroke();g.fillStyle=C('#fff');g.beginPath();g.moveTo(-3.4,-25);g.lineTo(3.4,-25);g.lineTo(4.6,-9.5);g.lineTo(-4.6,-9.5);g.closePath();g.fill();
        g.fillStyle=C('#e5432f');rr(g,-21,-12,42,5.4,2.7);g.fill();g.stroke();
        if(!back){g.fillStyle=C('#5a6070');circ(g,0,-17,6.3);g.fill();g.fillStyle=C('#fff6b0');g.shadowColor=C('#ffe066');g.shadowBlur=9;circ(g,0,-17,4.4);g.fill();g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.9)';circ(g,-1.4,-18.4,1.3);g.fill();}}
      break;}
    case 'kiwi':{      // Vogel: langer Schnabel, halbe Kiwi als Hut
      if(!back){
        eyes(g,lx,ly-1.4,{r:4.7,gap:6.6});
        const S=Math.sin(ang),c0=Math.cos(ang),bx=lx*1.3,by=3.4+ly,open=FACE.hurt>.3||FACE.atk>0||FACE.emo==='laugh'?.24:FACE.dead||FACE.sad?.05:.03,dir=Math.atan2(Math.max(S,0)*.7+.42,c0),len=25-7*Math.max(0,S);
        g.fillStyle=C('#f6e2ae');g.strokeStyle=C('#8a6428');g.lineWidth=1.7;g.lineJoin='round';
        for(const k of[1,-1]){g.save();g.translate(bx,by);g.rotate(dir+k*open*(c0<0?-1:1));g.beginPath();g.moveTo(-3,-4.2);g.quadraticCurveTo(len*.6,-4,len,k>0?1:0);g.quadraticCurveTo(len*.5,4,-3,4.2);g.closePath();g.fill();g.stroke();g.restore();}
        g.fillStyle='rgba(255,140,120,.5)';for(const s of[-1,1]){ell(g,s*12+lx,4.4+ly,3,2);g.fill();}}
      if(own){const w=Math.sin(t*2.6)*.05+step*.05;g.save();g.translate(0,-15);g.rotate(w-.08);g.fillStyle=C('#8a6230');g.strokeStyle=C('#3f2a10');g.lineWidth=2;g.beginPath();g.ellipse(0,-1,16.5,10,0,0,TAU);g.fill();g.stroke();
        g.fillStyle=C('#8fd63f');ell(g,0,-2.6,14,7.8);g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.1;g.beginPath();for(let i=0;i<14;i++){const a=i/14*TAU;g.moveTo(Math.cos(a)*5.4,-2.6+Math.sin(a)*3);g.lineTo(Math.cos(a)*12.4,-2.6+Math.sin(a)*6.8);}g.stroke();
        g.fillStyle=C('#f3f9d0');ell(g,0,-2.6,5,2.8);g.fill();g.fillStyle=C('#1f2a10');for(let i=0;i<11;i++){const a=i/11*TAU+.2;g.beginPath();g.ellipse(Math.cos(a)*8,-2.6+Math.sin(a)*4.5,1.5,.9,a,0,TAU);g.fill();}g.restore();}
      break;}
    case 'buh':{       // Gespenst mit Schlafmütze
      if(!back){
        if(FACE.sp||FACE.blink)eyes(g,lx,ly-1,{r:5,gap:7,ink:C('#2b1f55')});
        else for(const s of[-1,1]){const x=s*7+lx,y=-2.4+ly;g.fillStyle=C('#2b1f55');ell(g,x,y,4.4,FACE.atk>0?7:6);g.fill();g.fillStyle='#fff';circ(g,x-1.3+lx*.2,y-2.4,1.7);g.fill();circ(g,x+1.5+lx*.2,y+2,.9);g.fill();}
        g.fillStyle='rgba(255,110,190,.5)';for(const s of[-1,1]){ell(g,s*13+lx,4.2+ly,3.4,2.1);g.fill();}
        if(FACE.calm||(FACE.atk>0&&!FACE.sp)){const k=FACE.atk>0?1.7:1;g.fillStyle=C('#2b1f55');ell(g,lx,7.4+ly,2.6*k,3.2*k);g.fill();g.fillStyle=C('#ff7ab0');ell(g,lx,8.6+ly*1+k*.6,1.5*k,1.3*k);g.fill();}else mouth(g,lx,6.6+ly,C('#2b1f55'),'smile',3);}
      if(own){const w=Math.sin(t*2.1)*2+step*2,d=Math.cos(ang)>=0?-1:1;g.save();g.scale(d,1);g.fillStyle=C('#6a45d8');g.strokeStyle=C('#2b1f55');g.lineWidth=2;g.lineJoin='round';
        g.beginPath();g.moveTo(-14.5,-13);g.quadraticCurveTo(-11,-32,4,-34);g.quadraticCurveTo(20,-35,25+w*.4,-17+w);g.quadraticCurveTo(17,-24,14.5,-13);g.closePath();g.fill();g.stroke();
        g.save();g.clip();g.strokeStyle=C('#a78bff');g.lineWidth=3.4;g.beginPath();g.moveTo(-14,-20);g.quadraticCurveTo(2,-24,15,-20);g.moveTo(-8,-28);g.quadraticCurveTo(6,-32,20,-24);g.stroke();g.restore();
        g.fillStyle=C('#efe8ff');rr(g,-17.5,-17,35,7,3.5);g.fill();g.stroke();g.fillStyle=C('#ffdf4d');g.strokeStyle=C('#8a5f00');g.lineWidth=1.5;star(g,25+w*.4,-14+w,5.6);g.fill();g.stroke();g.restore();}
      break;}
    case 'kasimir':{   // Zauberer: Zylinder, Monokel, gezwirbelter Bart
      if(!back){
        g.fillStyle=C('#ffe1cf');ell(g,lx*.8,-.5+ly*.7,14.6,12);g.fill();eyes(g,lx,ly-.6,{r:4.6,gap:6.5,brow:C('#2a0d18')});
        if(!FACE.dead){g.strokeStyle=C('#e0a020');g.lineWidth=1.9;circ(g,6.5+lx,-2.6+ly,6.5);g.stroke();g.lineWidth=1.2;g.beginPath();g.moveTo(12.4+lx,0+ly);g.quadraticCurveTo(17,7,13,13);g.stroke();}
        mouth(g,lx,8.6+ly,C('#7a1f34'),'smile',2.8);
        g.strokeStyle=C('#2a0d18');g.lineWidth=2.9;g.lineCap='round';g.beginPath();for(const s of[-1,1]){g.moveTo(lx,5+ly);g.quadraticCurveTo(lx+s*5,8.6+ly,lx+s*9.6,5.4+ly);g.quadraticCurveTo(lx+s*12.4,3+ly,lx+s*10.4,1.2+ly);}g.stroke();
        g.fillStyle=C('#ffd23a');g.strokeStyle=C('#7a4a00');g.lineWidth=1.4;for(const s of[-1,1]){g.beginPath();g.moveTo(0,15.5);g.lineTo(s*8,11.6);g.lineTo(s*8,19.4);g.closePath();g.fill();g.stroke();}circ(g,0,15.5,2.3);g.fill();g.stroke();}
      if(own){g.save();g.translate(0,-11.5);g.rotate(-.09+step*.04);g.fillStyle=C('#2a2038');g.strokeStyle=C('#0d0814');g.lineWidth=2;g.lineJoin='round';g.beginPath();g.moveTo(-12,-1);g.lineTo(-14.5,-25);g.quadraticCurveTo(0,-30,14.5,-25);g.lineTo(12,-1);g.closePath();g.fill();g.stroke();
        g.fillStyle=C('#ff3b5c');g.beginPath();g.moveTo(-12.8,-9.5);g.lineTo(12.8,-9.5);g.lineTo(12.1,-2);g.lineTo(-12.1,-2);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(-10.5,-24);g.lineTo(-6,-25.2);g.lineTo(-5.4,-3);g.lineTo(-9.4,-3);g.closePath();g.fill();
        g.save();g.translate(8,-13);g.rotate(.3);g.fillStyle=C('#fff');g.strokeStyle=C('#3a1220');g.lineWidth=1.3;rr(g,-4,-7,8,11,1.6);g.fill();g.stroke();heart(g,0,-1.6,2.1,C('#ff3b5c'));g.restore();
        g.fillStyle=C('#2a2038');g.strokeStyle=C('#0d0814');g.lineWidth=2;ell(g,0,0,21,5.2);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.25)';ell(g,-6,-1.4,8,1.4);g.fill();g.restore();}
      break;}
    case 'plopp':{     // Professor: Schutzbrille auf der Stirn, breites Grinsen
      if(!back){eyes(g,lx,ly+.6,{r:5.4,gap:6.8,pupil:C('#3a0f55'),brow:C('#8a93c0')});mouth(g,lx,8.4+ly,C('#3a0f55'),'grin',3.7);}
      if(own){g.fillStyle=C('#3a3350');rr(g,-18,-18,36,6.4,3);g.fill();if(!back)for(const s of[-1,1]){const x=s*7+lx*.5;g.fillStyle=C('#ffb02e');g.strokeStyle=C('#7a4500');g.lineWidth=1.6;circ(g,x,-15.4,6.8);g.fill();g.stroke();g.fillStyle=C('#7dffa0');circ(g,x,-15.4,4.6);g.fill();g.fillStyle='rgba(255,255,255,.85)';ell(g,x-1.5,-17,1.8,1.2);g.fill();}
        g.strokeStyle=C('#f6f8ff');g.lineWidth=2.6;g.lineCap='round';g.beginPath();for(const k of[-1,0,1]){g.moveTo(k*2.4,-19);g.quadraticCurveTo(k*4,-25,k*7+Math.sin(t*3+k)*1.6,-30+Math.abs(k)*2.4);}g.stroke();}
      break;}
  }
  if(!own){const h=HAT_AT[type];if(SK.hat==='crown')crownHat(g,0,h[0],h[1],t,step);else(SK.hat==='party'?partyHat:santaHat)(g,0,h[0],h[1],Math.cos(ang)>=0?-1:1,t,step);}
  if(!back){emoExtras(g,FACE.emo,t);weapon();}
  g.restore();
}
AC.drawBrawler=drawBrawler;
/* Hat diese Figur einen Körper aus figures.js? Der ist höher als die runden Figuren von früher (Ur-Look) und als Puppe und Boss. Alles, was über dem Kopf steht, rückt dann um hoch(u) hinauf */
const koerper=(type,skin)=>!!(AC.FIG&&AC.FIG[type])&&(skin|0)!==AC.SKIN_UR,hoch=u=>koerper(u.type,u.skin)?9:0;AC.hoch=hoch;
AC.koerper=koerper;AC.emoExtras=emoExtras;
/* Kleine Zeichen rund ums Gesicht: Lachtränen, Herzchen, Zornesader und Dampf */
function emoExtras(g,emo,t){
  if(emo==='laugh')for(const s of[-1,1]){const p=(t*1.6+(s>0?.5:0))%1;g.fillStyle='#4fb9ff';g.beginPath();const x=s*(15+p*6),y=-3+p*p*10;g.moveTo(x-s*2.5,y-4);g.quadraticCurveTo(x+s*4,y-1,x,y+3);g.quadraticCurveTo(x-s*3.5,y+1.5,x-s*2.5,y-4);g.fill();}
  else if(emo==='love')for(let k=0;k<3;k++){const p=(t*.7+k/3)%1,s=k%2?1:-1;g.save();g.globalAlpha*=1-p;heart(g,s*(19+k*2)+Math.sin(t*4+k)*2,-2-p*24,2.6+p*2.6,'#ff4f7d');g.restore();}
  else if(emo==='angry'){g.save();g.translate(15,-19);const k=1+.15*Math.sin(t*14);g.scale(k,k);g.strokeStyle='#e8202f';g.lineWidth=2.6;g.lineCap='round';g.beginPath();
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,c=Math.cos(a),s=Math.sin(a);g.moveTo(c*6-s*2,s*6+c*2);g.quadraticCurveTo(c*2.2-s*2.2,s*2.2+c*2.2,-s*6+c*2,c*6+s*2);}g.stroke();g.restore();
    for(const s of[-1,1]){const p=(t*1.8+(s>0?.4:0))%1;g.fillStyle=`rgba(196,206,222,${.95*(1-p)})`;circ(g,s*(20+p*11),-6-p*7,2.5+p*3.5);g.fill();}}
}
/* Daumen hoch in den Farben des Brawlers */
function thumb(g,c,d){
  g.lineJoin='round';g.lineCap='round';g.strokeStyle=d;g.lineWidth=2.6;g.fillStyle='#fff';rr(g,-19,-3,9,20,2.5);g.fill();g.stroke();
  g.fillStyle=c;g.beginPath();g.moveTo(-9,-1);g.quadraticCurveTo(-3,-7,-3,-17);g.quadraticCurveTo(3.5,-21,5,-12.5);g.quadraticCurveTo(5.2,-7,3.6,-3);g.lineTo(13,-3);g.quadraticCurveTo(18,-2.4,16.6,2);
  g.quadraticCurveTo(18.6,5.4,15.4,7.4);g.quadraticCurveTo(16.4,11.4,12.8,12.6);g.quadraticCurveTo(12.4,16.8,8,16.6);g.lineTo(-2,16.6);g.quadraticCurveTo(-5.5,16,-9,14.4);g.closePath();g.fill();g.stroke();
  g.lineWidth=1.8;g.beginPath();for(const[x,y]of[[8,2.4],[8,7.4],[7,12.4]]){g.moveTo(x,y);g.lineTo(x+6,y);}g.stroke();
}
/* Inhalt eines Emotes, Mittelpunkt 0/0, etwa 52×46 groß (Sprechblase und Auswahl benutzen dasselbe Bild). maxW: Text höchstens so breit */
AC.drawEmote=function(g,i,type,t,maxW,skin){
  const e=AC.EMOTES[i],b=BR[type]||BR.funke;if(!e)return;
  g.save();
  if(e.face){g.translate(e.face==='angry'?Math.sin(t*38)*.7:0,e.face==='laugh'?-Math.abs(Math.sin(t*9))*2.5:0);
    if(koerper(type,skin)){const m=AC.kopfMass(type,skin),k=Math.min(54/m.w,50/m.h,1.5);g.scale(k,k);g.translate(-m.x,-m.y);}else{g.translate(0,7);g.scale(.88,.88);}
    drawBrawler(g,type,Math.PI/2,0,{t,skin,mv:0,noBlink:1,noWeapon:1,emo:e.face,kopf:1});}
  else if(e.icon==='thumb'){g.rotate(-.1+Math.sin(t*7)*.13);g.translate(0,1);thumb(g,b.light,b.dark);}
  else{const s=1+.05*Math.sin(t*10);g.scale(s,s);g.font=(e.txt.length>4?21:26)+'px "Lilita One",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle=e.color;
    if(maxW){const k=Math.min(1,maxW/g.measureText(e.txt).width);g.scale(k,k);}g.fillText(e.txt,0,1);}
  g.restore();
};

/* ================= Sprites ================= */
// Welten: Bodenfarben, Deko, Wände, Büsche, Wasser (im Vulkan: Lava), Rand außerhalb der Karte
const THEMES={
  meadow:{g1:'#86c95e',g2:'#7dbf55',dots:['#6daf48','#9bd872','#ffe9f2','#ffe066'],edge:'#2b4a1f',out1:'#2f6a27',out2:'#45893a',
    wallTop:'#a9b3c6',wallTop2:'#c3cbda',wallSide:'#5d6578',wallLine:'#8892a6',bush:'#1f6e2c',bush2:'#2f8f3a',bush3:'#4cb357',
    water:'#2f9bd6',foam:'#bfe8ff',wave:'rgba(255,255,255,.35)',mini:'#7dbf55',deco:'flowers'},
  desert:{g1:'#ecc888',g2:'#e4bd7a',dots:['#d9ac66','#f3d79c','#cf9f5c'],edge:'#5a3a22',out1:'#7d5432',out2:'#9c6c40',
    wallTop:'#d39a5c',wallTop2:'#e2ad70',wallSide:'#8a5530',wallLine:'#a8703f',bush:'#2f8f3a',bush2:'#47b350',bush3:'#6bd06b',
    water:'#2fa3c9',foam:'#d6f3ff',wave:'rgba(255,255,255,.35)',mini:'#d8c49a',deco:'cracks'},
  snow:{g1:'#dfe9f3',g2:'#d4e0ec',dots:['#c3d5e8','#f4f9ff','#b4cce4'],edge:'#2b4560',out1:'#2f5a4f',out2:'#eaf4fb',
    wallTop:'#a9d6f0',wallTop2:'#d6efff',wallSide:'#4f84b0',wallLine:'#83b6da',bush:'#1f5e4e',bush2:'#2e7a64',bush3:'#eef8ff',
    water:'#4fa9dc',foam:'#ffffff',wave:'rgba(255,255,255,.5)',mini:'#dde7f1',deco:'snow'},
  autumn:{g1:'#a9b35a',g2:'#9fa851',dots:['#8f9a45','#c3c86e','#e07a2f','#c9452a'],edge:'#3d2614',out1:'#8a3a1a',out2:'#c8642a',
    wallTop:'#a8957a',wallTop2:'#c2b092',wallSide:'#5e4d3a',wallLine:'#857259',bush:'#9c3d1f',bush2:'#cf5a2a',bush3:'#f4a43a',
    water:'#3b8fb8',foam:'#cdeaf7',wave:'rgba(255,255,255,.35)',mini:'#a5ae57',deco:'leaves'},
  night:{g1:'#46528a',g2:'#3f4a80',dots:['#56619a','#353f70','#4b5690','#3a4478','#7ff0ff','#ff9ee8'],edge:'#0f1226',out1:'#1b2250',out2:'#2b3470',
    wallTop:'#6c72b0',wallTop2:'#8d93d6',wallSide:'#2b2f5c',wallLine:'#a6acff',bush:'#145a58',bush2:'#1d7a74',bush3:'#3fe0c8',
    water:'#2453a8',foam:'#7fc4ff',wave:'rgba(160,220,255,.45)',mini:'#44508a',deco:'glow'},
  volcano:{g1:'#6e5853',g2:'#664f4a',dots:['#5a4541','#7d655f','#3d2f2c','#73605a','#4a3a37','#ff8a3a'],edge:'#1e1212',out1:'#332020',out2:'#4f2c24',
    wallTop:'#585055',wallTop2:'#71676c',wallSide:'#272123',wallLine:'#857a7e',bush:'#3e4a1f',bush2:'#566428',bush3:'#8fa03a',
    water:'#ff6a1f',foam:'#ffd25a',wave:'rgba(255,240,150,.6)',mini:'#6a5450',deco:'lava',lava:true}
};
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function wallSprite(th){
  const c=mkCanvas(T,T+14),g=c.getContext('2d');
  g.fillStyle=th.wallSide;g.fillRect(0,14,T,T);
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,T+4,T,10);
  g.fillStyle=th.wallTop;g.fillRect(0,0,T,T);
  g.fillStyle=th.wallTop2;g.fillRect(2,2,T-4,6);
  g.strokeStyle=th.wallLine;g.lineWidth=2;
  g.beginPath();g.moveTo(0,T/2);g.lineTo(T,T/2);g.moveTo(T/2,0);g.lineTo(T/2,T/2);g.moveTo(T/4,T/2);g.lineTo(T/4,T);g.moveTo(T*.75,T/2);g.lineTo(T*.75,T);g.stroke();
  if(th.deco==='snow'){g.fillStyle='#fff';rr(g,0,-1,T,9,4);g.fill();g.fillStyle='#e8f6ff';for(const x of[8,22,36]){g.beginPath();g.moveTo(x,T+10);g.lineTo(x+5,T+10);g.lineTo(x+2.5,T+17);g.closePath();g.fill();}}
  if(th.deco==='lava'){g.strokeStyle='#ff7a2a';g.lineWidth=2;g.beginPath();g.moveTo(6,T*.7);g.lineTo(14,T*.6);g.lineTo(20,T*.78);g.moveTo(T-8,T*.2);g.lineTo(T-16,T*.32);g.stroke();}
  if(th.deco==='glow'){g.strokeStyle='rgba(127,240,255,.55)';g.lineWidth=2;g.strokeRect(5,5,T-10,T-10);}
  if(th.deco==='leaves'){g.fillStyle='#6f8a3a';for(const[x,y,r]of[[8,6,5],[14,4,4],[T-10,T-6,4]]){circ(g,x,y,r);g.fill();}}
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;g.strokeRect(1,1,T-2,T+12);
  return c;
}
// Rand außerhalb der Karte: Baumkronen, Felsen oder Sterne als Kachelmuster
function outsideSprite(th){
  const S=192,c=mkCanvas(S,S),g=c.getContext('2d');let s=11;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
  g.fillStyle=th.edge;g.fillRect(0,0,S,S);
  const rock=th.deco==='cracks'||th.deco==='lava';
  for(let i=0;i<9;i++){const x=rnd()*S,y=rnd()*S,r=16+rnd()*14;
    for(const ox of[-S,0,S])for(const oy of[-S,0,S]){const X=x+ox,Y=y+oy;if(X<-40||Y<-40||X>S+40||Y>S+40)continue;
      g.fillStyle='rgba(0,0,0,.25)';ell(g,X+4,Y+8,r,r*.8);g.fill();
      if(rock){g.fillStyle=th.out1;rr(g,X-r,Y-r*.7,r*2,r*1.5,r*.5);g.fill();g.fillStyle=th.out2;rr(g,X-r*.7,Y-r*.6,r*1.2,r*.6,r*.3);g.fill();}
      else{g.fillStyle=th.out1;for(const[a,b,k]of[[0,0,1],[-.55,.2,.7],[.55,.2,.7],[0,-.45,.7]]){circ(g,X+a*r,Y+b*r,r*k);g.fill();}
        g.fillStyle=th.out2;circ(g,X-r*.25,Y-r*.35,r*.35);g.fill();}}}
  if(th.deco==='glow'||th.deco==='lava'){for(let i=0;i<22;i++){g.fillStyle=th.deco==='lava'?'rgba(255,120,40,.6)':'rgba(255,255,255,.7)';circ(g,rnd()*S,rnd()*S,.8+rnd()*1.4);g.fill();}}
  return c;
}
function boxSprite(){
  const c=mkCanvas(T,T+12),g=c.getContext('2d');
  if(AC.season()==='xmas'){   // zur Weihnachtszeit sind die Kisten Geschenke
    g.fillStyle='#7a0f1c';g.fillRect(3,12,T-6,T-6);g.fillStyle='#e23b46';g.fillRect(3,3,T-6,T-6);g.fillStyle='#ff6a70';g.fillRect(5,5,T-10,5);
    g.fillStyle='#b37a00';g.fillRect(T/2-5,T-3,10,9);g.fillStyle='#ffd23f';g.fillRect(T/2-5,3,10,T-6);g.fillRect(3,T/2-5,T-6,10);g.fillStyle='#fff0a8';g.fillRect(T/2-5,3,3,T-6);g.fillRect(3,T/2-5,T-6,3);
    g.strokeStyle='#5a0a14';g.lineWidth=3;g.strokeRect(4.5,4.5,T-9,T-9);cubeSign(g);return c;}
  g.fillStyle='#7a4518';g.fillRect(3,12,T-6,T-6);
  g.fillStyle='#c07a3a';g.fillRect(3,3,T-6,T-6);
  g.fillStyle='#d99050';g.fillRect(6,6,T-12,5);
  g.strokeStyle='#5a3010';g.lineWidth=3;g.strokeRect(4.5,4.5,T-9,T-9);
  g.beginPath();g.moveTo(7,7);g.lineTo(T-7,T-7);g.moveTo(T-7,7);g.lineTo(7,T-7);g.stroke();
  g.fillStyle='#9aa0aa';for(const[x,y]of[[4,4],[T-10,4],[4,T-10],[T-10,T-10]])g.fillRect(x,y,6,6);
  cubeSign(g);return c;
}
// Kraftwürfel-Zeichen: zeigt, dass in der Kiste ein Würfel steckt
function cubeSign(g){g.save();g.translate(T/2,T/2);g.rotate(Math.PI/4);g.fillStyle='#0d4a1a';g.fillRect(-9,-9,18,18);g.fillStyle='#3ad15a';g.fillRect(-7,-7,14,14);g.fillStyle='#a6ffb8';g.fillRect(-7,-7,14,4);g.restore();}
/* Vorschaubild einer Welt für die Auswahl: ein kleines Stück Karte. Ohne gültigen Namen („Zufall“): von jeder Welt ein Streifen und ein Fragezeichen */
const worldPics={};
AC.worldPic=function(key){
  const th=THEMES[key];if(!th)key='';if(worldPics[key])return worldPics[key];
  const W=T*5,H=T*3,c=worldPics[key]=mkCanvas(W,H),g=c.getContext('2d');
  if(!th){const l=Object.keys(THEMES),w=W/l.length;
    l.forEach((k,i)=>{g.save();g.beginPath();g.moveTo(i*w-14,H);g.lineTo(i*w+14,0);g.lineTo(W+20,0);g.lineTo(W+20,H);g.closePath();g.clip();g.drawImage(AC.worldPic(k),0,0);g.restore();if(i){g.strokeStyle='rgba(18,10,51,.8)';g.lineWidth=4;g.beginPath();g.moveTo(i*w-14,H);g.lineTo(i*w+14,0);g.stroke();}});
    g.fillStyle='rgba(18,10,51,.72)';circ(g,W/2,H/2,48);g.fill();g.fillStyle='#ffd23f';g.font='78px "Lilita One",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('?',W/2,H/2+4);return c;}
  let s=23;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;},m=[[0,1,1,0,2],[0,0,0,0,2],[3,3,0,0,0]];
  m.forEach((r,y)=>r.forEach((_,x)=>{g.fillStyle=(x+y)%2?th.g1:th.g2;g.fillRect(x*T,y*T,T,T);}));
  for(let i=0;i<40;i++){g.fillStyle=th.dots[Math.floor(rnd()*th.dots.length)];circ(g,rnd()*W,rnd()*H,1.5+rnd()*2.5);g.fill();}
  Renderer.prototype.decorate(g,th,W,H,42,rnd);
  g.fillStyle=th.water;g.fillRect(0,2*T,2*T,T);if(th.lava){g.fillStyle='rgba(255,200,70,.5)';circ(g,T*.6,T*2.55,12);g.fill();circ(g,T*1.5,T*2.4,9);g.fill();}
  g.strokeStyle=th.wave;g.lineWidth=2.5;g.beginPath();for(const[x,y]of[[8,14],[T+6,26],[14,36]]){g.moveTo(x,2*T+y);g.quadraticCurveTo(x+17,2*T+y-6,x+34,2*T+y);}g.stroke();g.fillStyle=th.foam;g.fillRect(0,2*T,2*T,4);g.fillRect(2*T-4,2*T,4,T);
  const wall=wallSprite(th);for(const x of[1,2]){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x*T+6,14+8,T,T);g.drawImage(wall,x*T,0);}
  previewSpecial(g,key);
  for(const y of[0,1])g.drawImage(bushSprite(th,17+y*31),4*T-BUSH_X,y*T-BUSH_Y+6);
  return c;
};
function cactusSprite(){
  const c=mkCanvas(T,T+12),g=c.getContext('2d');
  g.fillStyle='#1f5e1d';rr(g,4,10,T-8,T,12);g.fill();
  g.fillStyle='#4fb84a';rr(g,4,2,T-8,T-4,12);g.fill();g.strokeStyle='#1f5e1d';g.lineWidth=2;g.stroke();
  g.strokeStyle='#2f8a3a';g.lineWidth=2;g.beginPath();for(const x of[T*.33,T*.5,T*.67]){g.moveTo(x,8);g.lineTo(x,T-8);}g.stroke();
  g.strokeStyle='#fffbe0';g.lineWidth=1.3;g.beginPath();for(let i=0;i<10;i++){const x=9+((i*13)%(T-18)),y=11+((i*7)%(T-20));g.moveTo(x,y);g.lineTo(x-3,y-3);g.moveTo(x,y);g.lineTo(x+3,y-3);}g.stroke();
  g.fillStyle='#ff6fae';for(let k=0;k<5;k++){const a=k/5*TAU;circ(g,T/2+Math.cos(a)*3.6,5+Math.sin(a)*3.6,2.8);g.fill();}g.fillStyle='#ffe066';circ(g,T/2,5,2);g.fill();
  return c;
}
const BUSH_X=10,BUSH_Y=18;   // Rand der Zeichenfläche: Blätter ragen über die Kachel hinaus und dürfen nicht abgeschnitten werden
function bushSprite(th,seed){
  const c=mkCanvas(T+2*BUSH_X,T+BUSH_Y+4),g=c.getContext('2d');let s=seed;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
  g.translate(BUSH_X,BUSH_Y);
  g.fillStyle=th.bush;rr(g,-2,-4,T+4,T+6,14);g.fill();
  g.fillStyle=th.bush2;for(let i=0;i<7;i++){circ(g,6+rnd()*(T-12),-2+rnd()*(T-8),9+rnd()*5);g.fill();}
  g.fillStyle=th.bush3;for(let i=0;i<5;i++){circ(g,6+rnd()*(T-12),-4+rnd()*(T-14),3+rnd()*3);g.fill();}
  return c;
}

/* ================= Besonderheiten der Welten (Logik in special.js, Werte in AC.SPX) ================= */
const SPX=AC.SPX,TI=AC.TILE,PADC='#17b6d8',GATEC=[['#ff7ad9','#ffd6f4'],['#ffc22e','#fff1bd']];   // Tore: Paar 0 rosa mit Mond, Paar 1 gold mit Stern
/* Ecken einer Kachel nur dort abrunden, wo keine gleiche daneben liegt */
function corners(same,x,y,r){const n=same(x,y-1),d=same(x,y+1),l=same(x-1,y),e=same(x+1,y);return[n||l?0:r,n||e?0:r,d||e?0:r,d||l?0:r];}
/* Glatteis: heller Schneerand, türkise Fläche mit schrägen Glanzstreifen. Ohne Wellen, damit man es nicht mit Wasser verwechselt */
function paintIce(g,at,MW,MH){
  const l=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(at(x,y)===TI.ice)l.push([x,y]);if(!l.length)return;
  const same=(x,y)=>at(x,y)===TI.ice,W=MW*T,H=MH*T;
  g.fillStyle='rgba(70,120,165,.28)';for(const[x,y]of l){rr(g,x*T-4,y*T,T+8,T+9,corners(same,x,y,20));g.fill();}
  g.fillStyle='#ffffff';for(const[x,y]of l){rr(g,x*T-5,y*T-5,T+10,T+10,corners(same,x,y,21));g.fill();}
  const area=new Path2D();for(const[x,y]of l)area.roundRect(x*T,y*T,T,T,corners(same,x,y,17));
  g.save();g.clip(area);g.fillStyle='#93dcec';g.fillRect(0,0,W,H);
  g.lineCap='butt';for(let x=-H,i=0;x<W;x+=[58,34,86,46][i%4],i++){g.strokeStyle=i%3===1?'rgba(255,255,255,.55)':'rgba(255,255,255,.28)';g.lineWidth=[13,5,20,8][i%4];g.beginPath();g.moveTo(x,H);g.lineTo(x+H,0);g.stroke();}
  g.strokeStyle='rgba(40,120,160,.35)';g.lineWidth=1.6;for(const[x,y]of l){const q=(x*73+y*151)%11;if(q>3)continue;const a=x*T+10+q*5,b=y*T+14+q*4;g.beginPath();g.moveTo(a,b);g.lineTo(a+9,b+7);g.lineTo(a+7,b+16);g.moveTo(a+9,b+7);g.lineTo(a+19,b+9);g.stroke();}
  g.restore();
}
/* Windbahn: helles Band mit Pfeilen in Windrichtung (die Streifen darüber bewegen sich, drawSpecial) */
function paintWind(g,at,MW,MH){
  const dir=(x,y)=>{const t=at(x,y);return t>=TI.wind?t-TI.wind:-1;};g.save();g.lineCap='round';g.lineJoin='round';
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const d=dir(x,y);if(d<0)continue;const c=corners((a,b)=>dir(a,b)===d,x,y,17),w=AC.WIND_DIR[d];
    g.fillStyle='rgba(236,250,255,.34)';rr(g,x*T,y*T,T,T,c);g.fill();
    g.save();g.translate(x*T+T/2,y*T+T/2);g.rotate(Math.atan2(w[1],w[0]));g.strokeStyle='rgba(60,70,30,.28)';g.lineWidth=8;g.beginPath();g.moveTo(-6,-10);g.lineTo(5,1);g.lineTo(-6,12);g.stroke();
    g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=5;g.beginPath();g.moveTo(-6,-11);g.lineTo(5,0);g.lineTo(-6,11);g.stroke();g.restore();}
  g.restore();
}
/* Pulverfass: rot mit Eisenringen und Flammen-Schild, damit man es nicht für eine Kiste hält */
function kegSprite(){
  const c=mkCanvas(T,T+16),g=c.getContext('2d'),X=T/2;
  const gr=g.createLinearGradient(5,0,T-5,0);gr.addColorStop(0,'#8f1712');gr.addColorStop(.3,'#ef4a38');gr.addColorStop(.62,'#cf2c22');gr.addColorStop(1,'#7c120e');
  g.beginPath();g.moveTo(7,17);g.quadraticCurveTo(1,35,7,54);g.quadraticCurveTo(X,65,T-7,54);g.quadraticCurveTo(T-1,35,T-7,17);g.closePath();g.fillStyle=gr;g.fill();
  g.save();g.clip();g.lineWidth=5;g.strokeStyle='#343846';for(const y of[27,48]){g.beginPath();g.moveTo(0,y-2);g.quadraticCurveTo(X,y+9,T,y-2);g.stroke();}
  g.lineWidth=1.6;g.strokeStyle='rgba(255,255,255,.35)';for(const y of[25.5,46.5]){g.beginPath();g.moveTo(0,y-2);g.quadraticCurveTo(X,y+9,T,y-2);g.stroke();}g.restore();
  g.strokeStyle='#3d0806';g.lineWidth=2.5;g.stroke();
  g.fillStyle='#d8a15c';ell(g,X,17,17,8);g.fill();g.stroke();g.strokeStyle='rgba(90,45,15,.6)';g.lineWidth=1.2;g.beginPath();g.moveTo(X-7,10.5);g.lineTo(X-7,23.5);g.moveTo(X+7,10.5);g.lineTo(X+7,23.5);g.stroke();
  g.strokeStyle='#2c2118';g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.moveTo(X,17);g.quadraticCurveTo(X+2,8,X+9,6);g.stroke();
  g.fillStyle='#ffd23f';g.strokeStyle='#3d0806';g.lineWidth=2;g.save();g.translate(X,41);g.rotate(Math.PI/4);rr(g,-9,-9,18,18,3);g.fill();g.stroke();g.restore();
  g.fillStyle='#d3301f';flame(g,X,48,13,6);g.fill();return c;
}
function flame(g,x,y,h,w){g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-w*1.5,y-h*.25,x-w*.5,y-h*.55,x-w*.2,y-h);g.bezierCurveTo(x+w*.5,y-h*.75,x+w*1.6,y-h*.3,x,y);g.closePath();}
/* Sprungpilz: blauer Hut mit Pfeil in Flugrichtung. pop 0..1 = gerade benutzt (federt) */
function drawPad(g,x,y,a,time,pop,off){
  const e=pop>0?1-.42*Math.sin(Math.min(1,pop*2.4)*Math.PI)*Math.exp(-pop*1.5)+.2*Math.sin(clamp(pop*2.4-1,0,1)*Math.PI):1+.02*Math.sin(time*2.6+x);
  g.save();g.translate(x,y);g.globalAlpha=off?.45:1;g.fillStyle='rgba(0,0,0,.28)';ell(g,0,10,27,11);g.fill();
  g.fillStyle='#f3e7cf';g.strokeStyle='#7d6a48';g.lineWidth=2;ell(g,0,6,17,9);g.fill();g.stroke();g.translate(0,8);g.scale(2-e,e);g.translate(0,-8);
  g.fillStyle='#0a5f7c';ell(g,0,2,27,19);g.fill();g.fillStyle=off?'#7d8c94':PADC;ell(g,0,-2,26,18.5);g.fill();g.fillStyle='rgba(255,255,255,.28)';ell(g,-5,-9,15,7);g.fill();
  g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<7;i++){const q=i/7*TAU+.35;ell(g,Math.cos(q)*21,-2+Math.sin(q)*14,2.6,2);g.fill();}
  g.strokeStyle='#073b4e';g.lineWidth=2.5;ell(g,0,-2,26,18.5);g.stroke();
  g.translate(0,-3);g.scale(1,.78);g.rotate(a);g.beginPath();g.moveTo(15,0);g.lineTo(2,-11);g.lineTo(2,-4.5);g.lineTo(-12,-4.5);g.lineTo(-12,4.5);g.lineTo(2,4.5);g.lineTo(2,11);g.closePath();g.strokeStyle='#073b4e';g.lineWidth=5;g.lineJoin='round';g.stroke();g.fillStyle='#fff';g.fill();
  g.restore();
}
/* Mondtor: Steinring mit leuchtendem Strudel. c = Paar, open = benutzbar, wait 0..1 = eigene Pause (Ring füllt sich) */
function drawGate(g,x,y,c,time,open,wait){
  const[col,hi]=open?GATEC[c]:['#8d93a8','#c4c8d6'],R=30;g.save();g.translate(x,y);g.fillStyle='rgba(0,0,0,.35)';ell(g,0,9,R+5,R*.8);g.fill();g.scale(1,.86);
  g.fillStyle='#2a2f55';circ(g,0,4,R+2);g.fill();g.fillStyle='#878ec4';circ(g,0,0,R+2);g.fill();g.strokeStyle='#474d80';g.lineWidth=2.5;for(let i=0;i<9;i++){const q=i/9*TAU+.2;g.beginPath();g.moveTo(Math.cos(q)*(R-7),Math.sin(q)*(R-7));g.lineTo(Math.cos(q)*(R+2),Math.sin(q)*(R+2));g.stroke();}
  g.fillStyle='#0f1130';circ(g,0,0,R-6);g.fill();
  if(open){g.save();circ(g,0,0,R-6);g.clip();const gr=g.createRadialGradient(0,0,2,0,0,R-5);gr.addColorStop(0,hi);gr.addColorStop(.35,col);gr.addColorStop(1,'rgba(15,17,48,.2)');g.globalAlpha=wait>0?.3:.85;g.fillStyle=gr;g.fillRect(-R,-R,2*R,2*R);
    g.lineCap='round';g.globalAlpha=wait>0?.35:1;for(let i=0;i<3;i++){const q=-time*3.2+i*TAU/3;g.strokeStyle=i?hi:'#fff';g.lineWidth=2.6;g.beginPath();for(let k=0;k<=8;k++){const r=4+k*2.6,b=q+k*.34;g.lineTo(Math.cos(b)*r,Math.sin(b)*r);}g.stroke();}g.restore();}
  g.globalAlpha=1;g.strokeStyle=col;g.lineWidth=3.5;circ(g,0,0,R-6);g.stroke();
  if(open&&wait>0){g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(0,0,R-6,-Math.PI/2,-Math.PI/2+TAU*(1-wait));g.stroke();}
  g.fillStyle=open?'#fff':'#c4c8d6';g.strokeStyle='#1a1440';g.lineWidth=3;g.lineJoin='round';
  if(c===0){g.beginPath();g.arc(0,0,10.5,Math.PI*.22,Math.PI*1.42);g.bezierCurveTo(-4,-6,-3,5,6.6,8.2);g.closePath();}else star(g,0,0,11.5);
  g.stroke();g.fill();g.restore();
}
/* Alles Besondere einer Welt auf den Boden eines kleinen Vorschaubilds malen (Weltauswahl) */
function previewSpecial(g,key){
  const k=AC.SPECIALS[key].k,X=T*3.05,Y=T*1.75;
  if(k==='ice')paintIce(g,(x,y)=>y===2&&x>1&&x<5||y===1&&(x===2||x===3)?TI.ice:0,5,3);
  else if(k==='wind')paintWind(g,(x,y)=>y===2&&x>1?TI.wind+1:0,5,3);
  else if(k==='jump'){g.strokeStyle='#fff';g.lineWidth=4;g.setLineDash([2,9]);g.lineCap='round';g.beginPath();g.moveTo(X+8,Y+4);g.quadraticCurveTo(X-54,-52,16,T*1.35);g.stroke();g.setLineDash([]);g.lineCap='butt';drawPad(g,X+8,Y+12,Math.PI,0,0);}
  else if(k==='gate'){drawGate(g,X+18,Y+16,0,1,true,0);drawGate(g,30,T*.95,1,1,true,0);}
  else if(k==='keg'){for(const[x,y]of[[2.4,1.75],[3.5,1.95]]){g.fillStyle='rgba(0,0,0,.2)';ell(g,x*T+T/2+3,y*T+40,21,9);g.fill();g.drawImage(kegSprite(),x*T,y*T-16);}}
  else{for(const[x,y,r]of[[3.3,2.1,30],[.75,1.1,22]]){g.fillStyle='rgba(255,60,50,.3)';circ(g,x*T,y*T,r);g.fill();g.strokeStyle='#ff4d4d';g.lineWidth=4;g.stroke();ember(g,x*T+r*.7,y*T-r*1.5,r*.42,.5);}}
}
/* Bild für den Schalter „Extras“: Sprungpilz, Pulverfass und Mondtor nebeneinander, ausgeschaltet grau */
AC.drawExtras=(c,on)=>{const g=c.getContext('2d'),W=c.width,H=c.height;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=on?'#3f55b8':'#3a3650';g.fillRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.1)';for(let i=0;i<9;i++){const a=i/9*TAU;g.beginPath();g.moveTo(W/2,H/2);g.arc(W/2,H/2,W,a,a+TAU/18);g.fill();}
  if(!on)g.globalAlpha=.45;g.save();g.translate(50,84);g.scale(1.5,1.5);drawPad(g,0,0,-.7,0,0,!on);g.restore();if(!on)g.globalAlpha=.45;g.drawImage(kegSprite(),92,30,58,76);g.save();g.translate(190,72);g.scale(1.3,1.3);drawGate(g,0,0,0,1,on,0);g.restore();g.globalAlpha=1;
  if(!on){g.strokeStyle='#1a1230';g.lineWidth=17;g.lineCap='round';g.beginPath();g.moveTo(26,H-18);g.lineTo(W-26,18);g.stroke();g.strokeStyle='#ff5d5d';g.lineWidth=10;g.stroke();g.lineCap='butt';}};
/* Werkzeug im Karten-Baukasten: das Feld so, wie es in dieser Welt aussieht. tool: 0 Radierer, 1 Mauer, 2 Busch, 3 Wasser, 4 das Besondere (dir = Richtung, off = Feuerregen aus) */
AC.toolPic=function(c,key,tool,dir=0,off=0){
  const th=THEMES[key],k=AC.SPECIALS[key].k,g=c.getContext('2d'),w=AC.WIND_DIR[dir];c.width=c.height=128;g.scale(2,2);g.translate(8,13);
  g.fillStyle='rgba(18,10,51,.45)';rr(g,-2,-2,T+4,T+4,9);g.fill();g.save();rr(g,0,0,T,T,8);g.clip();g.fillStyle=th.g1;g.fillRect(0,0,T,T);
  if(tool===3){g.fillStyle=th.water;g.fillRect(0,0,T,T);if(th.lava){g.fillStyle='rgba(255,200,70,.6)';for(const[x,y,r]of[[14,15,7],[34,33,9]]){circ(g,x,y,r);g.fill();}}
    g.strokeStyle=th.wave;g.lineWidth=2.5;g.beginPath();for(const y of[13,26,39]){g.moveTo(6,y);g.quadraticCurveTo(T/2,y-7,T-6,y);}g.stroke();}
  g.restore();
  if(tool===3){g.strokeStyle=th.foam;g.lineWidth=3.5;rr(g,1.7,1.7,T-3.4,T-3.4,7);g.stroke();}
  else if(tool===1)g.drawImage(wallSprite(th),0,-13);
  else if(tool===2)g.drawImage(bushSprite(th,17),-BUSH_X,-BUSH_Y+3);
  else if(tool===0){g.translate(T/2,T/2);g.rotate(-.55);rr(g,-21,-12,42,24,5);inked(g,'#f4f1ff');g.save();rr(g,-21,-12,42,24,5);g.clip();g.fillStyle='#ff86b4';g.fillRect(-21,-12,17,24);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(-21,-12,42,6);g.restore();}
  else if(k==='ice')paintIce(g,()=>TI.ice,1,1);
  else if(k==='wind')paintWind(g,()=>TI.wind+dir,1,1);
  else if(k==='keg')g.drawImage(kegSprite(),0,-13);
  else if(k==='jump')drawPad(g,T/2,T/2,Math.atan2(w[1],w[0]),0,0);
  else if(k==='gate'){g.translate(T/2,T/2);g.scale(.86,.86);drawGate(g,0,0,0,1,true,0);}
  else{g.globalAlpha=off?.4:1;ember(g,T/2-3,T-15,11,.5);g.globalAlpha=1;if(off){g.beginPath();g.moveTo(6,T-6);g.lineTo(T-6,6);wire(g,'#ff5d5d',4);}}
};
/* Glühender Brocken mit Feuerschweif (Feuerregen) */
function ember(g,x,y,r,t){
  g.lineCap='round';for(const[c,w,l]of[['rgba(255,90,30,.55)',1.9,4.6],['rgba(255,170,60,.8)',1.25,3.3],['rgba(255,240,170,.95)',.6,2.1]]){const j=Math.sin(t*37+w*9)*r*.18;g.strokeStyle=c;g.lineWidth=r*w;g.beginPath();g.moveTo(x,y);g.lineTo(x+r*l*.32+j,y-r*l);g.stroke();}
  g.fillStyle='#4a2a24';g.strokeStyle='#ffb347';g.lineWidth=Math.max(2,r*.2);circ(g,x,y,r);g.fill();g.stroke();g.fillStyle='#ff6a2a';for(const[a,b,q]of[[-.35,-.2,.3],[.3,.25,.26],[.15,-.5,.18]]){circ(g,x+a*r,y+b*r,q*r);g.fill();}
}

/* ================= Tricks ================= */
/* Türkis steht überall für den Trick (Knopf, Texte, Brawler-Seite), Gelb für den Super */
const TRICKC=AC.TRICKC='#3fe6d0',INK='#120a33';
/* Zeichnet einen Pfad mit dunklem Rand (w = Breite des Rands) */
const inked=(g,c,w=3.4)=>{g.lineJoin=g.lineCap='round';g.strokeStyle=INK;g.lineWidth=w;g.stroke();g.fillStyle=c;g.fill();};
const wire=(g,c,w)=>{g.lineJoin=g.lineCap='round';g.strokeStyle=INK;g.lineWidth=w+3.4;g.stroke();g.strokeStyle=c;g.lineWidth=w;g.stroke();};
/* Besen von Mira, Stiel nach links */
function broom(g){
  g.beginPath();g.moveTo(-19,0);g.lineTo(6,0);wire(g,'#d99a55',3.6);
  poly(g,[[5,-3.5],[17,-9.5],[20.5,-3],[19,3],[17,9.5],[5,3.5]]);inked(g,'#ffd23f');g.strokeStyle='rgba(150,90,10,.7)';g.lineWidth=1.5;g.beginPath();for(const y of[-4,0,4]){g.moveTo(9,y*.6);g.lineTo(17,y*1.2);}g.stroke();
  rr(g,3,-5,4.6,10,1.6);inked(g,'#ff5ea8',2.6);
}
/* Knallfrosch von Bumm: grün mit Zündschnur. hot = scharf, die Lunte funkelt */
function frog(g,t,hot){
  g.beginPath();g.moveTo(1,-9);g.quadraticCurveTo(0,-16,6,-18);wire(g,'#e8d6b0',2.2);
  if(hot){g.fillStyle='#ffd23f';spark(g,6.5,-18.5,5+2*Math.sin(t*13));g.fill();g.fillStyle='#fff';circ(g,6.5,-18.5,1.7);g.fill();}
  for(const q of[-1,1]){ell(g,q*12,9,6.5,4);inked(g,'#3fae3c',2.8);}
  ell(g,0,3,14.5,10.5);inked(g,'#5fd65a');ell(g,0,7,9,5);g.fillStyle='#d6f7b0';g.fill();
  for(const q of[-1,1]){circ(g,q*7.5,-6.5,5.4);inked(g,'#5fd65a',2.8);circ(g,q*7.5,-6.8,3.4);g.fillStyle='#fff';g.fill();circ(g,q*7.1,-6.4,1.7);g.fillStyle=INK;g.fill();}
  g.strokeStyle=INK;g.lineWidth=1.8;g.beginPath();g.arc(0,.5,6,.2*Math.PI,.8*Math.PI);g.stroke();
}
/* Ein Bildchen je Trick, gezeichnet in ein Feld von -20 bis 20 */
const TRICK_ICON={
  funke(g){for(const x of[-11.5,0,11.5]){const y=x?-10:-14;rr(g,x-4.6,y,9.2,24,3);inked(g,'#ffc22e');g.save();rr(g,x-4.6,y,9.2,24,3);g.clip();g.fillStyle='#ff6a3a';g.fillRect(x-5,y-1,10,10);g.restore();}},
  nova(g){g.beginPath();for(const[x,y,l]of[[-9,3,9],[-4,10,12],[3,14,8]]){g.moveTo(x,y);g.lineTo(x-l*.8,y+l*.62);}wire(g,'#fff',3);star(g,5.5,-4.5,13.5);inked(g,'#fff0a0');},
  brocken(g){poly(g,[[-6,-18],[6,-18],[6,-6],[13,-6],[0,7],[-13,-6],[-6,-6]]);inked(g,'#ffcf9a');g.beginPath();g.moveTo(-18,8);g.lineTo(-9,12);g.lineTo(-13,17);g.moveTo(18,8);g.lineTo(9,12);g.lineTo(13,17);g.moveTo(0,12);g.lineTo(0,18);wire(g,'#fff',3);},
  junkie(g,t){g.save();g.rotate(-t*1.5);g.beginPath();for(let k=0;k<=38;k++){const a=k*.36,r=1.5+k*.4;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}wire(g,'#b8ff6a',3.4);g.restore();},
  flora(g){rr(g,-5.5,-2,11,18,4.5);inked(g,'#fff3dc');g.beginPath();g.ellipse(0,0,17,15,0,Math.PI,TAU);g.closePath();inked(g,'#ff3f6e');g.fillStyle='#fff';for(const[x,y,r]of[[-9,-5,2.9],[1.5,-10,2.8],[9.5,-4.5,2.6]]){circ(g,x,y,r);g.fill();}},
  volt(g){g.beginPath();g.arc(0,0,14,-2.2,2.5);wire(g,'#fff',3.4);poly(g,[[-17,-14],[-3.5,-15.5],[-9,-4]]);inked(g,'#fff',3);poly(g,[[3,-9],[-6,2],[-.5,2],[-3,10],[6.5,-2],[1,-2]]);inked(g,'#fff27a',2.6);},
  gummi(g){circ(g,-3,2,13.5);inked(g,'#ff8fd0');g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-8,-3.5,4.6,2.7,-.6,0,TAU);g.fill();g.beginPath();g.moveTo(18,-17);g.lineTo(8,-7);g.lineTo(18,3);wire(g,'#fff',3);poly(g,[[19.5,9],[10.5,6.5],[19,-1]]);inked(g,'#fff',2.4);},
  glut(g){for(const[x,y,h,w]of[[-12,16,17,6],[12,16,15,5.5],[0,17,33,9.5]]){flame(g,x,y,h,w);inked(g,'#ff7a2a',3);flame(g,x,y-1,h*.55,w*.6);g.fillStyle='#ffe25a';g.fill();}},
  mira(g){g.save();g.rotate(-.7);broom(g);g.restore();},
  frost(g){poly(g,[[-14,-9],[0,-2],[0,17],[-14,9]]);inked(g,'#7ccaff');poly(g,[[14,-9],[0,-2],[0,17],[14,9]]);inked(g,'#b4e4ff');poly(g,[[0,-17],[14,-9],[0,-2],[-14,-9]]);inked(g,'#f2fcff');},
  wirbel(g,t){g.save();g.rotate(-t*1.2);for(let i=0;i<3;i++){g.rotate(TAU/3);g.beginPath();for(let k=0;k<=9;k++){const a=k*.17,r=18-k*1.35;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}wire(g,'#d6ecff',3.2);poly(g,[[3.5,5.4],[-3.4,8.2],[2.4,12.6]]);inked(g,'#fff',2.2);}g.restore();},
  rex(g){g.save();g.rotate(.7);rr(g,-3.6,-5,7.2,23,3.4);inked(g,'#cfd8e6');g.beginPath();g.arc(0,-9.5,9,-Math.PI/2+.62,Math.PI*1.5-.62);g.lineTo(-3.4,-9);g.lineTo(3.4,-9);g.closePath();inked(g,'#e9eef6');circ(g,0,13.5,1.7);g.fillStyle=INK;g.fill();g.restore();},
  schatten(g,t){for(let i=0;i<8;i++){const a=i/8*TAU+t*.6;circ(g,Math.cos(a)*15.5,Math.sin(a)*15.5,2.4);inked(g,'#fff',2.4);}g.save();g.rotate(t*2);g.beginPath();for(let k=0;k<8;k++){const q=k/8*TAU,r=k%2?3.6:10.5;g.lineTo(Math.cos(q)*r,Math.sin(q)*r);}g.closePath();inked(g,'#dfe5f2');circ(g,0,0,1.9);g.fillStyle=INK;g.fill();g.restore();},
  bumm(g,t){g.save();g.translate(0,3);frog(g,t,1);g.restore();},
  bollwerk(g){for(const x of[-14,-1]){poly(g,[[x,-13],[x+7,-13],[x+16,0],[x+7,13],[x,13],[x+8.5,0]]);inked(g,'#ffd23a');}},
  stachel(g){for(const[a,h]of[[-1.15,19],[1.15,19],[-.55,26],[.55,26],[0,31]]){g.save();g.translate(0,14);g.rotate(a);poly(g,[[-4.4,0],[0,-h],[4.4,0]]);inked(g,a?'#ecdf9f':'#fff6cf',3);g.restore();}ell(g,0,14.5,10,4);inked(g,'#7a9a3c',3);},
  hein(g){mesh(g,14.5,INK,5.4);mesh(g,14.5,'#e8fbff',2.2);for(let i=0;i<8;i++){const a=i/8*TAU;circ(g,Math.cos(a)*15.5,Math.sin(a)*15.5,2.9);inked(g,i%2?'#ffcf33':'#ff7a4a',2.4);}},
  buddel(g){ell(g,0,9.5,18,8.6);inked(g,'#b07a45');ell(g,0,8.6,12.6,5.2);g.fillStyle='#1c0f0a';g.fill();poly(g,[[-4,-18],[4,-18],[4,-7.5],[10,-7.5],[0,4.5],[-10,-7.5],[-4,-7.5]]);inked(g,'#fff0c8');},
  kiwi(g,t){for(const[a,c]of[[-.7,'#ffd596'],[.7,'#fff3d6']]){g.save();g.rotate(a+Math.sin(t*1.8+a)*.1);g.beginPath();g.moveTo(0,16);g.quadraticCurveTo(-10,1,0,-18);g.quadraticCurveTo(10,1,0,16);g.closePath();inked(g,c);g.strokeStyle='#8a5a2b';g.lineWidth=2;g.beginPath();g.moveTo(0,19);g.lineTo(0,-9);for(const y of[8,1,-6]){g.moveTo(0,y);g.lineTo(-4.4,y-5);g.moveTo(0,y);g.lineTo(4.4,y-5);}g.stroke();g.restore();}},
  buh(g){g.beginPath();g.moveTo(-13.5,15);g.lineTo(-13.5,-3);g.arc(0,-3.5,13.5,Math.PI,TAU);g.lineTo(13.5,15);for(const x of[9,4.5,0,-4.5,-9,-13.5])g.quadraticCurveTo(x+2.25,x%2===0?19:9,x,14);g.closePath();g.globalAlpha=.8;inked(g,'#efe8ff');g.globalAlpha=1;g.fillStyle=INK;for(const s of[-1,1]){ell(g,s*5,-4,2.9,4.3);g.fill();}ell(g,0,5.5,2.4,2.9);g.fill();},
  kasimir(g){g.save();g.rotate(.24);g.translate(4,0);rr(g,-9.5,-14.5,19,29,3.6);inked(g,'#ff6a86');g.restore();g.save();g.rotate(-.16);g.translate(-3,0);rr(g,-10,-15,20,30,3.8);inked(g,'#fff');star(g,0,0,8.6);inked(g,'#ffc93a',2.4);g.restore();},
  plopp(g,t){const q=Math.sin(t*2.6)*1.2;for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2+Math.PI/4);poly(g,[[-6.4,-20.5+q],[6.4,-20.5+q],[0,-10.5+q]]);inked(g,'#ff9af2');g.restore();}circ(g,0,0,7.2);inked(g,'#b452e6');g.fillStyle='#fff';for(const s of[-1,1]){circ(g,s*2.7,-1,2);g.fill();}g.fillStyle=INK;for(const s of[-1,1]){circ(g,s*2.7,-.8,1);g.fill();}}
};
AC.drawTrick=function(g,type,x,y,r,t=0){const f=TRICK_ICON[type];if(!f)return;g.save();g.translate(x,y);g.scale(r/20,r/20);f(g,AC.soft?0:t);g.restore();};
const trickName=k=>AC.TRICKS[k].name.replace('!','').toUpperCase()+'!';

/* Zeichen der Spaßregeln (AC.RULES): auf dem Event-Knopf, in der Auswahl und beim Start der Runde. Gezeichnet in einem Kreis von etwa 20 Punkten. '' = keine Regel, '*' = Überraschung */
const RULE_ICON={
  riesen(g){g.beginPath();g.moveTo(-6.5,-3.5);g.bezierCurveTo(-9.5,4,-3,6,-4.5,12);g.bezierCurveTo(-4.5,19.5,8.5,19.5,8.5,11.5);g.bezierCurveTo(8.5,5,12,2,10.5,-3.5);g.bezierCurveTo(9,-9,-5.5,-9.5,-6.5,-3.5);g.closePath();inked(g,'#fff');   // riesiger Fußabdruck
    for(const[x,y,r]of[[-8.5,-12.5,4.2],[-1.6,-15.6,3.4],[4.6,-15.4,3],[9.8,-12.9,2.6],[13.6,-9,2.2]]){circ(g,x,y,r);inked(g,'#fff',2.6);}},
  winzig(g){g.beginPath();g.moveTo(6,6);g.lineTo(15,15);wire(g,'#ffcf6a',5.5);circ(g,-2.5,-2.5,12.5);inked(g,'#dff6ff');g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(-8,-8,2.4,4.4,.8,0,TAU);g.fill();   // unter der Lupe: eine winzige Figur
    circ(g,-1.6,1.4,4.6);inked(g,'#ff8a3d',2.2);g.fillStyle=INK;circ(g,-3.2,.6,1);g.fill();circ(g,0,.6,1);g.fill();},
  turbo(g,t){const s=Math.sin(t*7)*1.2;for(const x of[-15,-1]){poly(g,[[x+s,-13],[x+8.5+s,-13],[x+16.5+s,0],[x+8.5+s,13],[x+s,13],[x+7.5+s,0]]);inked(g,'#fff');}},
  super(g,t){for(let i=0;i<8;i++){const a=i/8*TAU+t*.6;g.beginPath();g.moveTo(Math.cos(a)*15.5,Math.sin(a)*15.5);g.lineTo(Math.cos(a)*18.5,Math.sin(a)*18.5);wire(g,'#fff',2.6);}star(g,0,.8,14.5);inked(g,'#ffe14d');},
  trick(g,t){g.save();g.rotate(t*1.4);g.beginPath();g.arc(0,0,14.5,-1.1,3.9);wire(g,'#fff',3.6);g.restore();const a=-1.1+t*1.4;g.save();g.translate(Math.cos(a)*14.5,Math.sin(a)*14.5);g.rotate(a);poly(g,[[-6.5,1.5],[6.5,1.5],[0,-8]]);inked(g,'#fff',3);g.restore();poly(g,[[3.5,-10],[-6.5,2],[-.8,2],[-3.5,10],[6.5,-2.2],[.9,-2.2]]);inked(g,'#ffe14d',2.8);},
  flummi(g,t){g.beginPath();g.moveTo(-18,14);g.lineTo(17,14);wire(g,'#ffcf6a',3.6);const p=t*.9%1,y=-8+20*Math.abs(Math.cos(p*Math.PI)),k=t?Math.max(0,y-7)*.035:0;g.beginPath();g.moveTo(-17,-6);g.lineTo(-9,11);g.quadraticCurveTo(-3,-14,3.5,-13);g.setLineDash([1,6]);wire(g,'#fff',2.6);g.setLineDash([]);   // der Ball springt
    g.save();g.translate(6.5,t?y-1:-5);g.scale(1+k,1-k);circ(g,0,0,8.4);inked(g,'#ff4fa8');g.fillStyle='rgba(255,255,255,.75)';circ(g,-2.6,-3,2.3);g.fill();g.restore();},
  vampir(g){g.beginPath();g.moveTo(-17,-8);g.quadraticCurveTo(-8,-14,0,-9);g.quadraticCurveTo(8,-14,17,-8);g.quadraticCurveTo(13,8,0,8);g.quadraticCurveTo(-13,8,-17,-8);g.closePath();inked(g,'#7d0f2d');   // Mund mit Eckzähnen
    g.save();g.clip();g.fillStyle='#fff';g.fillRect(-17,-16,34,9.5);g.restore();for(const s of[-1,1]){poly(g,[[s*4,-7.5],[s*11.5,-7.5],[s*8,7]]);inked(g,'#fff',2.4);}
    g.beginPath();g.moveTo(8,7.5);g.quadraticCurveTo(13,14.5,8,17);g.quadraticCurveTo(3,14.5,8,7.5);g.closePath();inked(g,'#ff2f55',2.6);},
  wucht(g){g.beginPath();for(let i=0;i<20;i++){const a=i/20*TAU-Math.PI/2,r=i%2?12.6:[20,17,19,16.5,18.5][i/2%5];g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();inked(g,'#ffe14d');g.font='17px "Lilita One",system-ui';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4.5;g.strokeStyle=INK;g.strokeText('x2',0,1);g.fillStyle='#fff';g.fillText('x2',0,1);},
  dunkel(g,t){circ(g,0,0,18);g.fillStyle='#120a33';g.fill();const b=t%4.2>4.05?.12:1;for(const s of[-1,1]){g.save();g.translate(s*7.2,-1);g.scale(1,b);g.beginPath();g.ellipse(0,0,5.4,7,s*.16,0,TAU);g.fillStyle='#ffe14d';g.fill();g.fillStyle='#120a33';g.beginPath();g.ellipse(0,0,1.7,5,0,0,TAU);g.fill();g.restore();}},   // zwei Augen im Dunkeln
  eis(g){for(const[c,w]of[[INK,6.6],['#fff',3.2]]){g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU,x=Math.cos(a),y=Math.sin(a);g.moveTo(0,0);g.lineTo(x*16.5,y*16.5);for(const s of[-1,1]){const b=a+s*.62;g.moveTo(x*8.5,y*8.5);g.lineTo(x*8.5+Math.cos(b)*6.2,y*8.5+Math.sin(b)*6.2);}}g.stroke();}},
  '*'(g,t){g.save();g.rotate(-.2+Math.sin(t*3)*.1);rr(g,-12,-12,24,24,6);inked(g,'#fff');g.fillStyle=INK;for(const[a,b]of[[0,0],[-1,-1],[1,1],[-1,1],[1,-1]]){circ(g,a*6.2,b*6.2,2.5);g.fill();}g.restore();},
  ''(g){g.beginPath();g.moveTo(-9.5,9.5);g.lineTo(9.5,-9.5);wire(g,'#fff',4.4);g.beginPath();g.arc(0,0,13.5,0,TAU);wire(g,'#fff',4.4);}
};
AC.ruleColor=k=>k==='*'?AC.MIX.color:AC.RULES[k]?AC.RULES[k].color:'#6a5fa8';
/* Rundes Schild mit dem Zeichen einer Regel. t = Zeit für die Bewegung (0 = Standbild) */
AC.drawRule=function(g,k,x,y,r,t=0){
  const f=RULE_ICON[k];if(!f)return;g.save();g.translate(x,y);g.scale(r/27,r/27);circ(g,0,0,25);g.fillStyle=AC.ruleColor(k);g.fill();g.save();g.clip();g.fillStyle='rgba(255,255,255,.22)';ell(g,0,-15,26,16);g.fill();g.restore();circ(g,0,0,25);g.strokeStyle=INK;g.lineWidth=4;g.stroke();
  f(g,AC.soft?0:t);g.restore();
};

/* ================= Effekte ================= */
/* Sanfte Effekte (Einstellung „Lichtblitze“): AC.soft = true lässt nichts mehr aufblitzen oder schnell flackern. Alles, was man zum Spielen
   wissen muss, bleibt sichtbar, nur ruhig: Statt zu blinken, leuchtet es durchgehend. Neue Blitze und Blinklichter immer über blink() bzw. AC.soft */
AC.soft=false;
const blink=(t,w)=>AC.soft||Math.sin(t*w)>0;
const NOFLASH=AC.NOFLASH=new Set(['brocken','wirbel','buddel','kiwi','hein','buh','plopp']);   // Würfe und Schläge haben kein Mündungsfeuer
class FX{
  constructor(){this.parts=[];this.texts=[];this.zaps=[];this.rings=[];this.feed=[];this.flashes=[];this.ghosts=[];this.spins=[];this.ropes=[];this.fuses=[];this.marks=[];this.pads={};this.tips=[];
    this.trauma=0;this.shakeT=0;this.blz=0;this.hitstop=0;this.hurtT=0;this.hurtDirs=[];this.killT=0;this.fall=null;}
  /* Trauma 0..1: Wackeln = Trauma², klingt gleichmäßig ab (game-feel) */
  addTrauma(a){if(AC.settings&&AC.settings.shake===0)return;this.trauma=Math.min(1,this.trauma+a);}
  shakeOffset(){const s=this.trauma*this.trauma,t=this.shakeT;return{x:18*s*(Math.sin(t*1.7)+.5*Math.sin(t*4.1)),y:13*s*(Math.sin(t*2.3)+.5*Math.sin(t*3.7))};}
  /* Emote über dem Kopf; der Ton kommt nur, wenn man die Figur auch sieht */
  emote(u,i,v,me,audio){if(!AC.EMOTES[i])return;u._emo=i;u._emoT=now();if(!me||v.visibleTo(u,me))audio.play('emote',me?clamp(1.1-dist(me.x,me.y,u.x,u.y)/1000,0,1):1);}
  /* Mündungsfeuer und Blitzlinien (l = this.flashes oder this.zaps). k: wie hell sie die 3D-Welt beleuchten. Einzelne leuchten voll. Kommen mehr als zehn in einer Sekunde (blz zählt mit, in echten Runden sind es höchstens neun), wird jedes schwächer, sonst flackert der ganze Boden (tests/flash.mjs) */
  blitz(l,o){o.k=Math.min(1,10/++this.blz);l.push(o);}
  /* Kurzes Anhalten der Simulation, wenn etwas Wichtiges passiert (nur offline) */
  stop(sec){this.hitstop=Math.max(this.hitstop,sec);}
  add(p){if(AC.soft&&!p.smoke&&!p.plus&&Math.random()<.5)return;if(this.parts.length<(AC.lowFx?220:500))this.parts.push(p);}
  burst(x,y,color,n,sp,size,life=.6,grav=0){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=sp*(.25+Math.random());
    this.add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:life*(.6+Math.random()*.6),max:life,color,size:size*(.6+Math.random()*.8),grav});}}
  smoke(x,y,n,r){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=40+Math.random()*80;
    this.add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,life:.8,max:.8,color:'rgba(80,70,60,.5)',size:r*(.5+Math.random()),smoke:1});}}
  text(x,y,txt,color,big,key){
    /* Schaden, der kurz hintereinander auf dasselbe Ziel geht (z. B. 5 Schrotkugeln), wird zu einer Zahl zusammengefasst */
    if(key&&typeof txt==='number'){const o=this.texts.find(t=>t.key===key&&t.age<(AC.soft?.8:.35));
      if(o){o.txt+=txt;o.age=0;o.life=Math.max(o.life,.9);o.pop=AC.soft?0:.45;o.x=x+o.dx;o.y=y;return;}}
    /* Statustexte mit gleichem Schlüssel (z. B. „SUPER BEREIT!“ und gleich danach „SUPER!“) ersetzen sich, statt übereinander zu stehen */
    if(key&&typeof txt==='string')this.texts=this.texts.filter(t=>t.key!==key);
    const dx=typeof txt==='string'?0:Math.random()*16-8;this.texts.push({x:x+dx,dx,y,txt,color,life:big?1.3:.9,big,key,age:0,pop:1});}
  /* Staubring: fliegt vom Mittelpunkt nach außen (Stampfer, Aufprall) */
  dust(x,y,r,n){for(let i=0;i<(AC.lowFx?n>>1:n);i++){const a=i/n*TAU+Math.random()*.3,d=r*(.55+Math.random()*.45);this.add({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,vx:Math.cos(a)*120,vy:Math.sin(a)*120-20,life:.7,max:.7,color:'rgba(150,135,115,.5)',size:9+Math.random()*10,smoke:1});}}
  process(evs,v,me,audio){
    const myId=me?me.id:-1,vol=(e,f=1200)=>clamp(1.15-(me?dist(me.x,me.y,e.x,e.y):0)/f,0,1);
    for(const e of evs){
      const u=e.id?v.unitById(e.id):null;
      switch(e.k){
        case 'shot':{if(e.id===myId&&e.own===undefined&&v.client)break;if(u)u._kickT=now();const a=(e.a||0)/100;
          const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('shot_'+e.t,clamp(1-near/1200,0,1));
          if(!NOFLASH.has(e.t))this.blitz(this.flashes,{x:e.x+Math.cos(a)*30,y:e.y+Math.sin(a)*30,life:.07,r:e.t==='nova'?16:12});break;}
        case 'dmg':{if(!u)break;const c=e.s===myId?'#ffe14d':(e.id===myId?'#ff5d5d':'#ffffff');
          if(u.npc===2)this.text(u.x+(e.s*37)%76-38,u.y-u.r-34,e.v,c,false,u.id+':'+e.s);   // Boss: Jeder Spieler hat seine eigene Stelle für die Zahlen
          else this.text(u.x,u.y-40,e.v,c,false,u.id+':'+e.s);
          const src=e.s?v.unitById(e.s):null;u._hitT=now();
          if(src){const d=dist(src.x,src.y,u.x,u.y)||1;u._hx=(u.x-src.x)/d;u._hy=(u.y-src.y)/d;}else{u._hx=u._hy=0;}
          if(e.id===myId){this.addTrauma(e.v>=1000?.38:.22);this.hurtT=.35;audio.play('hurt',.7);if(AC.vibrate)AC.vibrate(25);
            if(src){const a=Math.atan2(src.y-u.y,src.x-u.x),o=this.hurtDirs.find(h=>Math.abs(Math.atan2(Math.sin(h.a-a),Math.cos(h.a-a)))<.4);
              if(o){o.a=a;o.life=.9;}else this.hurtDirs.push({a,life:.9});}}
          else if(e.s===myId)audio.play('hit',.6);break;}
        case 'emo':if(u&&!(e.id===myId&&v.client))this.emote(u,e.i,v,me,audio);break;   // eigenes Emote zeigt der Gast schon selbst
        case 'leech':if(u&&(!me||v.visibleTo(u,me))){const n=AC.lowFx?1:Math.min(4,1+Math.round(e.v/250)),t=.34;for(let i=0;i<n;i++){const x=e.x+(Math.random()-.5)*22,y=e.y+(Math.random()-.5)*22;this.add({x,y,vx:(u.x-x)/t,vy:(u.y-10-y)/t,life:t*(1+i*.12),max:t*(1+i*.12),color:i%2?'#ff9ab0':'#ff3f66',size:7});}}break;
        case 'heal':if(u&&e.v>=40)this.text(u.x,u.y-40,'+'+e.v,'#6dff8a');break;
        case 'hit':this.burst(e.x,e.y,'#fff',4,140,3,.25);break;
        case 'spark':this.burst(e.x,e.y,'#e8d2b0',4,120,3,.3);break;
        case 'boxhit':this.burst(e.x,e.y,'#c58a4a',4,150,4,.4);break;
        case 'box':this.burst(e.x,e.y,'#8a5a2b',16,260,7,.7,300);this.burst(e.x,e.y,'#d99050',8,200,5,.6,300);audio.play('crate',.7);break;
        case 'rubble':this.burst(e.x,e.y,'#9b6a42',8,220,7,.7,300);this.smoke(e.x,e.y,3,14);break;
        case 'boom':{
          if(e.c===4){for(let i=0;i<(AC.lowFx?8:16);i++){const a=Math.random()*TAU,d=Math.random()*e.r*.8;
              this.add({x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,vx:Math.cos(a)*40,vy:Math.sin(a)*40-10,life:1.1,max:1.1,color:'rgba(215,218,225,.6)',size:14+Math.random()*16,smoke:1});}
            const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('puff',clamp(1.1-near/1100,0,1));break;}
          if(e.c===5){this.burst(e.x,e.y,'#8be07a',e.r>60?18:8,e.r>60?300:220,4,.4);this.burst(e.x,e.y,'#fffbe0',e.r>60?14:6,320,3,.3);
            const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('needles',clamp(1-near/1000,0,1));
            if(e.r>60){this.rings.push({x:e.x,y:e.y,r:e.r,life:.35,max:.35,c:'#b6ff9a'});if(near<600)this.addTrauma(.15);}break;}
          if(e.c===7){this.burst(e.x,e.y,'#8a95b2',AC.lowFx?6:12,260,7,.6,420);this.dust(e.x,e.y,e.r*.8,10);this.rings.push({x:e.x,y:e.y,r:e.r,life:.3,max:.3,c:'#ffd9c2'});
            audio.play('rock',vol(e,900));if(vol(e,700)>.3)this.addTrauma(.14);break;}
          if(e.c===11){['#ffd23f','#ff5f9e','#8fd8ff','#c98cff'].forEach(c=>this.burst(e.x,e.y,c,AC.lowFx?4:9,320,6,.75,260));   // Zauberhut: Wölkchen und Glitzer
            for(let i=0;i<(AC.lowFx?6:12);i++){const a=i/12*TAU*(AC.lowFx?2:1),d=e.r*(.35+Math.random()*.4);this.add({x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,vx:Math.cos(a)*70,vy:Math.sin(a)*70-20,life:.8,max:.8,color:'rgba(240,230,255,.6)',size:13+Math.random()*12,smoke:1});}
            this.rings.push({x:e.x,y:e.y,r:e.r,life:.4,max:.4,c:'#e2b0ff'});audio.play('poof',vol(e,1100));if(vol(e,700)>.4)this.addTrauma(.14);break;}
          if(e.c>=8)this.marks.push({x:e.x,y:e.y,r:e.r*(e.c===8?.8:.6),life:7,max:7});if(e.c===8)this.burst(e.x,e.y,'#c8352a',12,340,7,.8,420);   // 8 Pulverfass, 9 Feuerregen, 10 Knallfrosch: Brandfleck am Boden
          const cols=['#ffcf4a','#ff8a2f','#ffe04a','#ff5a2f','#ccc','#8be07a','#ff9a3f','#ffcf4a','#ffb02e','#ff7a2f','#8be07a'],big=e.c===1||e.c===8,few=e.c===9&&AC.lowFx;
          this.burst(e.x,e.y,cols[e.c||0],big?44:few?8:22,big?460:280,big?9:6,.7);this.smoke(e.x,e.y,big?10:few?2:5,big?26:16);
          if(e.c===2)this.burst(e.x,e.y,'#fff6b0',20,320,3,.4);
          this.rings.push({x:e.x,y:e.y,r:e.r,life:.4,max:.4,c:e.c===2?'#fff27a':'#ffe0a0'});
          const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play(e.c===2?'zap':'boom',clamp(1.2-near/1100,0,1));
          if(near<700)this.addTrauma((e.c===1?.6:e.c===8?.45:e.c===6||e.c===9?.2:.3)*(1-near/900));break;}
        case 'die':{
          if(e.t==='kiesel'){this.burst(e.x,e.y,'#8a95b2',12,230,5,.6,420);this.burst(e.x,e.y,'#d38cff',5,170,4,.5);this.smoke(e.x,e.y,3,10);audio.play('pebble',vol(e)*.9);break;}
          if(e.t==='groll'){this.fall={x:e.x,y:e.y,a:u?u.ang:1.5,age:0,b:0,ph:v.boss?v.boss.ph:2};this.addTrauma(1);this.stop(.14);audio.play('bossdown',1);if(AC.vibrate)AC.vibrate([60,60,140]);
            this.banner={text:'BESIEGT!',sub:'König Groll ist zu Geröll zerfallen',color:'#ffd23f',life:3};break;}
          const b=AC.look(BR[e.t]?e.t:'funke',u?u.skin:0).b;if(e.id===myId){this.addTrauma(.7);this.stop(.14);}this.burst(e.x,e.y,b.color,26,330,7,.8);this.burst(e.x,e.y,'#fff',12,220,4,.5);this.smoke(e.x,e.y,6,18);
          this.rings.push({x:e.x,y:e.y,r:70,life:.35,max:.35,c:'#fff'});audio.play('die',.8);
          if(e.t==='puppe')this.burst(e.x,e.y,'#ffd766',26,260,8,.9);else if(BR[e.t]&&!v.boss)this.ghosts.push({t:e.t,x:e.x,y:e.y,a:u?u.ang:.5,sk:u?u.skin:0,sz:u&&u._sz||1,life:.9,max:.9});break;}
        case 'kill':{const a=e.a?v.unitById(e.a):null,b=v.unitById(e.b);if(!b)break;
          if(b.npc){if(b.npc===1&&a&&a.id===myId){audio.play('cube',.35);this.text(b.x,b.y-34,'+1','#d7def0');}break;}   // Kiesel stehen nicht in der Abschussliste
          this.feed.unshift({a:a?a.name:null,at:a?a.type:null,b:b.name,bt:b.type,life:5,mine:(a&&a.id===myId)||b.id===myId,good:a&&a.id===myId});
          if(this.feed.length>4)this.feed.length=4;
          if(a&&a.id===myId){audio.play('kill',1);this.text(b.x,b.y-84-hoch(b),'BESIEGT!','#ffd23f',true,'st'+b.id);this.stop(.09);this.addTrauma(.35);this.killT=.5;if(AC.vibrate)AC.vibrate([30,40,60]);}break;}
        case 'pick':{const gem=e.c===1;
          if(e.c===2){this.burst(e.x,e.y,'#ff9ec0',16,190,4,.55);this.rings.push({x:e.x,y:e.y,r:44,life:.35,max:.35,c:'#ff9ec0'});if(e.id===myId)audio.play('heal',1);break;}
          this.burst(e.x,e.y,gem?'#d38cff':'#6dff8a',10,170,4,.5);
          if(e.id===myId){audio.play(gem?'gem':'cube',1);this.text(e.x,e.y-50,gem?'+1':'POWER!',gem?'#e2b0ff':'#6dff8a');}break;}
        case 'sprout':this.burst(e.x,e.y,'#ffc2d6',8,90,3,.5);this.rings.push({x:e.x,y:e.y,r:30,life:.45,max:.45,c:'#ff9ec0'});break;
        case 'super':{if(e.id===myId&&v.client&&!e.own)break;if(u){u._kickT=now()+.05;if(e.id===myId)this.addTrauma(.25);this.rings.push({x:u.x,y:u.y,r:60,life:.3,max:.3,c:'#ffd23f'});this.text(u.x,u.y-84-hoch(u),e.t==='rex'?'TURM!':'SUPER!','#ffd23f',true,'st'+u.id);}
          const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('super',clamp(1.2-near/1200,0,1));break;}
        case 'trick':{const K=AC.TRICKS[e.t],mine=e.id===myId;if(!K||!u)break;const hid=!mine&&me&&!v.visibleTo(u,me);   // im Busch verrät ihn nur ein leiser Ton
          audio.play('tk_'+e.t,vol(e,1100)*(hid?.45:1));if(hid)break;u._kickT=now()+.03;if(mine){this.addTrauma(.1);if(AC.vibrate)AC.vibrate(25);}
          this.rings.push({x:e.x,y:e.y,r:50,life:.32,max:.32,c:TRICKC});this.text(u.x,u.y-84-hoch(u),trickName(e.t),TRICKC,true,'st'+u.id);
          const c={funke:'#ffb02e',nova:'#fff0a0',junkie:'#b8ff6a',flora:'#ff9ec0',gummi:'#ff8fd0',glut:'#ff7a2a',mira:'#7ffcff',frost:'#dff6ff',schatten:'#b9aee0',bumm:'#8be07a',bollwerk:'#ffd23a',stachel:'#7fdc5a',kiwi:'#ffe1ae',buh:'#d9ccff',kasimir:'#ffd23f',plopp:'#ff9af2',buddel:'#a8794a'}[e.t];
          if(c)this.burst(e.x,e.y,c,AC.lowFx?6:13,230,5,.5);if(e.t==='rex')for(let i=0;i<9;i++)this.add({x:e.x+(Math.random()-.5)*44,y:e.y+(Math.random()-.5)*36,vx:0,vy:-60-Math.random()*50,life:.8,max:.8,color:'#8dffa0',size:9,plus:1});break;}
        case 'slam':this.rings.push({x:e.x,y:e.y,r:e.r,life:.38,max:.38,c:'#ffd9a8'});this.dust(e.x,e.y+6,e.r*.7,16);this.burst(e.x,e.y,'#a8794a',AC.lowFx?6:12,300,6,.55,420);if(vol(e,700)>.35)this.addTrauma(e.id===myId?.32:.2);break;
        case 'swirl':this.spins.push({x:e.x,y:e.y,r:e.r*.55,life:.3});for(let i=0;i<(AC.lowFx?12:26);i++){const a=i/26*TAU*(AC.lowFx?2.17:1),d=e.r*(.65+Math.random()*.35);
            this.add({x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,vx:-Math.cos(a)*d*2+Math.sin(a)*150,vy:-Math.sin(a)*d*2-Math.cos(a)*150,life:.42,max:.42,color:i%3?'#d6ecff':'#fff',size:5});}break;
        case 'rally':{const hid=u&&e.id!==myId&&me&&!v.visibleTo(u,me);if(hid)break;this.rings.push({x:e.x,y:e.y,r:e.r,life:.5,max:.5,c:'#ffd23a'});for(const o of v.units)if(o.alive&&u&&o.team===u.team&&dist(o.x,o.y,e.x,e.y)<e.r)this.burst(o.x,o.y+10,'#ffd23a',7,150,4,.45);break;}
        case 'rewind':if(u&&e.id!==myId&&me&&!v.visibleTo(u,me))break;this.blitz(this.zaps,{x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,life:.3,wide:1});this.ghosts.push({t:'volt',x:e.x1,y:e.y1,a:u?u.ang:0,sk:u?u.skin:0,life:.4,max:.4,echo:1});this.burst(e.x2,e.y2,'#fff27a',12,200,4,.4);
          this.rings.push({x:e.x2,y:e.y2,r:54,life:.32,max:.32,c:'#fff27a'});break;
        case 'boing':this.rings.push({x:e.x,y:e.y,r:26,life:.22,max:.22,c:'#ff8fd0'});this.burst(e.x,e.y,'#ffb3dc',3,150,4,.3);audio.play('boing',.8*vol(e,900));break;
        // Hein, Buddel, Kiwi, Buh, Kasimir und Plopp
        case 'swipe':{const a=e.a/100;if(u)u._kickT=now();this.spins.push({x:e.x,y:e.y,r:e.r,a,life:.24});
          for(let i=0;i<(AC.lowFx?5:11);i++){const q=a+(Math.random()-.5)*2.1,d=e.r*(.5+Math.random()*.4);this.add({x:e.x+Math.cos(q)*d,y:e.y+Math.sin(q)*d,vx:Math.cos(q)*160,vy:Math.sin(q)*160-70,life:.45,max:.45,color:i%3?'#9b6a42':'#d9b27a',size:5,grav:460});}break;}
        case 'dig':this.burst(e.x,e.y+8,'#8a5a34',AC.lowFx?7:15,240,7,.55,460);this.dust(e.x,e.y+8,22,8);this.marks.push({x:e.x,y:e.y+10,r:26,life:3,max:3});audio.play('dig',vol(e,1000));break;
        case 'emerge':if(e.id===myId&&v.client&&!e.own)break;this.rings.push({x:e.x,y:e.y,r:e.r,life:.38,max:.38,c:'#ffd9a8'});this.dust(e.x,e.y+6,e.r*.75,18);this.burst(e.x,e.y,'#8a5a34',AC.lowFx?10:22,370,8,.7,480);this.burst(e.x,e.y,'#5a3a20',8,280,6,.6,480);
          this.marks.push({x:e.x,y:e.y+8,r:44,life:4,max:4});if(u)u._landT=now();audio.play('emerge',vol(e,1200));if(vol(e,700)>.35)this.addTrauma(e.id===myId?.36:.2);break;
        case 'boo':this.ghosts.push({t:'buh',x:e.x,y:e.y,a:1.4,sk:u?u.skin:0,life:.6,max:.6,boo:1});this.rings.push({x:e.x,y:e.y,r:e.r,life:.5,max:.5,c:'#d9ccff'},{x:e.x,y:e.y,r:e.r*.65,life:.36,max:.36,c:'#fff'});audio.play('boo',vol(e,1200));if(vol(e,600)>.4)this.addTrauma(.2);break;
        case 'giant':this.rings.push({x:e.x,y:e.y,r:74,life:.45,max:.45,c:'#c98cff'});this.burst(e.x,e.y,'#c98cff',AC.lowFx?8:18,230,6,.6);audio.play('giant',vol(e,1000));break;
        case 'net':this.spins.push({x:e.x,y:e.y,r:e.r,net:1,life:.55,max:.55});break;
        case 'gust':this.rings.push({x:e.x,y:e.y,r:e.r,life:.4,max:.4,c:'#ffe9c4'});for(let i=0;i<(AC.lowFx?12:28);i++){const a=i/28*TAU*(AC.lowFx?2.3:1)+Math.random()*.3,d=20+Math.random()*26;   // Federn und Wind nach außen
            this.add({x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,vx:Math.cos(a)*(e.r*3)-Math.sin(a)*170,vy:Math.sin(a)*(e.r*3)+Math.cos(a)*170,life:.55,max:.55,color:['#fff6e0','#ffd596','#b07a45'][i%3],size:6});}break;
        case 'luck':if(u&&e.id!==myId&&me&&!v.visibleTo(u,me))break;if(u)this.text(u.x,u.y-84-hoch(u),['HEILUNG!','MUNITION!','TEMPO!','SCHUTZ!'][e.i],['#8dffa0','#ffb02e','#dff6ff','#ffe38a'][e.i],true,'st'+u.id);
          this.burst(e.x,e.y-20,['#8dffa0','#ffb02e','#dff6ff','#ffe38a'][e.i],9,190,4,.5);break;
        case 'shrink':this.rings.push({x:e.x,y:e.y,r:e.r,life:.42,max:.42,c:'#ff9af2'});for(let i=0;i<(AC.lowFx?10:22);i++){const a=i*2.4,d=e.r*Math.sqrt((i+.5)/22);this.add({x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,vx:-Math.cos(a)*60,vy:-Math.sin(a)*60-20,life:.6,max:.6,color:i%2?'#ff9af2':'#c98cff',size:6});}break;
        case 'hen':{for(let i=0;i<(AC.lowFx?6:12);i++){const a=Math.random()*TAU,s=60+Math.random()*150;this.add({x:e.x,y:e.y-6,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:.9,max:.9,color:i%4?'#ffffff':'#f3d9a8',size:6,grav:170});}
          audio.play('hen',e.id===myId?1:vol(e,900));if(u)this.text(u.x,u.y-84-hoch(u),'GACK!','#fff3c4',true,'st'+u.id);break;}
        case 'reel':{const a=v.unitById(e.a),b=v.unitById(e.b);if(!a||!b)break;this.ropes.push({a,b,life:e.t/100+.1});audio.play('reel',vol(b,1000));this.text(b.x,b.y-84-hoch(b),'AM HAKEN!','#dff0ff',true,'st'+b.id);if(b.id===myId&&AC.vibrate)AC.vibrate(40);break;}
        case 'snap':this.burst(e.x,e.y,'#8a5a34',AC.lowFx?6:13,220,6,.5,460);this.burst(e.x,e.y,'#6fae3a',6,170,5,.5,300);this.dust(e.x,e.y,28,9);this.marks.push({x:e.x,y:e.y+3,r:32,life:2,max:2});audio.play('snap',vol(e,1000));if(u)this.text(u.x,u.y-84-hoch(u),'REINGEFALLEN!','#ffd9a8',true,'st'+u.id);break;
        case 'thaw':this.burst(e.x,e.y-6,'#dff6ff',AC.lowFx?6:14,260,6,.55,420);this.rings.push({x:e.x,y:e.y,r:44,life:.28,max:.28,c:'#bfeaff'});audio.play('thaw',.8*vol(e,900));break;
        case 'zap':this.blitz(this.zaps,{x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,life:.2});audio.play('zap',.5);break;
        case 'blink':this.blitz(this.zaps,{x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,life:.3,wide:1});this.burst(e.x1,e.y1,'#fff27a',12,200,4,.4);break;
        case 'bloom':this.burst(e.x,e.y,'#ff8fd0',18,200,5,.6);this.rings.push({x:e.x,y:e.y,r:140,life:.4,max:.4,c:'#8dffa0'});audio.play('heal',.7);break;
        case 'respawn':if(u){this.burst(u.x,u.y,'#9fd8ff',14,160,4,.5);u._spawnT=now();}break;
        case 'spin':{this.spins.push({x:e.x,y:e.y,r:e.r,life:.3});this.rings.push({x:e.x,y:e.y,r:e.r,life:.25,max:.25,c:'#d6ecff'});
          for(let i=0;i<(AC.lowFx?6:12);i++){const a=i/12*TAU;this.add({x:e.x+Math.cos(a)*e.r*.8,y:e.y+Math.sin(a)*e.r*.8,vx:-Math.sin(a)*260,vy:Math.cos(a)*260,life:.25,max:.25,color:'#e6f2ff',size:4});}
          if(e.id===myId)this.addTrauma(.08);break;}
        case 'vanish':{for(let i=0;i<10;i++){const a=Math.random()*TAU,sp=40+Math.random()*90;this.add({x:e.x,y:e.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-20,life:.7,max:.7,color:'rgba(60,50,90,.6)',size:10+Math.random()*10,smoke:1});}
          this.burst(e.x,e.y,'#b9aee0',10,200,3,.4);const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('vanish',clamp(1-near/1000,0,1));break;}
        case 'guard':{this.rings.push({x:e.x,y:e.y,r:e.r,life:.5,max:.5,c:'#ffd23f'});this.burst(e.x,e.y,'#ffe38a',18,260,4,.5);
          const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('guard',clamp(1.1-near/1100,0,1));break;}
        case 'grow':{this.burst(e.x,e.y,'#4fb84a',10,200,5,.5,300);this.burst(e.x,e.y,'#9b6a42',6,150,4,.4,300);
          const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('grow',clamp(1-near/1000,0,1));break;}
        case 'wilt':this.burst(e.x,e.y,'#7fa84a',10,160,5,.5,250);this.smoke(e.x,e.y,2,10);break;
        case 'gemspawn':audio.play('gemspawn',.35);break;
        // Zonenkampf: Besitzer wechselt (nur einmal je Team melden, nicht bei jedem kurzen Verlassen), Zone wandert
        case 'zown':{if(e.t===this.zoneOwn)break;this.zoneOwn=e.t;const mine=me&&e.t===me.team,c=mine?COL.ally:COL.enemy;
          this.rings.push({x:e.x,y:e.y,r:AC.ZONE.r*1.25,life:.5,max:.5,c});this.burst(e.x,e.y-30,c,14,240,5,.6);audio.play(mine?'zone':'zonelost',.9);break;}
        case 'znext':audio.play('zonemove',.6);if(!this.zoneTold){this.zoneTold=true;this.banner={text:'Die Zone wandert!',color:'#ffd23f',life:1.6};}break;
        case 'zmove':this.zoneOwn=-1;this.rings.push({x:e.x,y:e.y,r:AC.ZONE.r*1.4,life:.6,max:.6,c:'#ffd23f'});this.burst(e.x,e.y,'#ffd23f',22,300,6,.7);audio.play('zonemove',1);break;
        case 'kick':{const own=e.id===myId&&v.client,near=me?dist(me.x,me.y,e.x,e.y):0;
          if(!own){if(u)u._kickT=now();audio.play('kick',clamp(1.1-near/1200,0,1)*(e.p?1.2:1));}this.burst(e.x,e.y,e.p?'#ffd23f':'#ffffff',e.p?14:6,e.p?260:160,4,.35);
          if(e.p)this.rings.push({x:e.x,y:e.y,r:46,life:.3,max:.3,c:'#ffd23f'});if(e.id===myId)this.addTrauma(e.p?.3:.12);break;}
        case 'ballpick':if(e.id===myId){audio.play('cube',.6);if(u)this.text(u.x,u.y-84-hoch(u),'BALL!','#ffffff',true,'st'+u.id);if(this.ballHintOk&&!this.ballHint){this.ballHint=4;}}break;
        case 'balldrop':this.burst(e.x,e.y,'#ffffff',8,180,4,.4);this.smoke(e.x,e.y,2,10);break;
        case 'bounce':{const near=me?dist(me.x,me.y,e.x,e.y):0;audio.play('bounce',clamp(.8-near/1200,0,.8));this.burst(e.x,e.y,'#e8e8e8',3,100,3,.25);break;}
        // Besonderheiten der Welten (special.js). Eigene Sprünge zeigt der Gast schon selbst
        case 'hop':{if(e.id===myId&&v.client&&!e.own)break;this.pads[e.n]=now();this.rings.push({x:e.x,y:e.y,r:46,life:.3,max:.3,c:'#9ff0ff'});this.burst(e.x,e.y,'#bff6ff',9,190,4,.4);
          audio.play('hop',e.id===myId?1:.8*vol(e,900));if(e.id===myId&&AC.vibrate)AC.vibrate(20);break;}
        case 'land':{if(e.id===myId&&v.client&&!e.own)break;this.dust(e.x,e.y+12,20,9);if(u)u._landT=now();audio.play('land',e.id===myId?.9:.6*vol(e,800));if(e.id===myId)this.addTrauma(.16);break;}
        case 'gate':{if(e.id===myId&&v.client&&!e.own)break;const c=GATEC[v.sp&&v.sp.list[e.n]?v.sp.list[e.n].c:0];
          for(const[x,y]of[[e.x1,e.y1],[e.x2,e.y2]]){this.burst(x,y,c[0],14,230,5,.5);this.burst(x,y,'#fff',5,150,3,.4);this.rings.push({x,y,r:58,life:.4,max:.4,c:c[1]});}
          if(u)u._spawnT=now();if(e.id===myId){this.gateT=.3;this.gateJump=[e.x2-e.x1,e.y2-e.y1];audio.play('gate',1);if(AC.vibrate)AC.vibrate(30);}else audio.play('gate',.7*Math.max(vol({x:e.x1,y:e.y1},900),vol({x:e.x2,y:e.y2},900)));break;}
        case 'fuse':this.fuses.push({x:e.x,y:e.y,t:e.t,life:e.d/100,max:e.d/100});audio.play('fuse',vol(e,1000));break;
        case 'kegup':this.burst(e.x,e.y,'#e8c98c',10,150,5,.5,250);this.rings.push({x:e.x,y:e.y,r:34,life:.35,max:.35,c:'#ffd9a0'});audio.play('grow',.7*vol(e,800));break;
        case 'quake':audio.play('quake',.9);this.addTrauma(.34);if(AC.vibrate)AC.vibrate([60,40,60]);if(!this.quaked){this.quaked=1;this.banner={text:'FEUERREGEN!',sub:'Raus aus den roten Kreisen',color:'#ff9a5a',life:1.9};}else this.tip={text:'Feuerregen!',life:1.8,max:1.8};break;
        case 'extra':v.extra=true;this.banner={text:'VERLÄNGERUNG!',sub:'Das nächste Tor gewinnt',color:'#ffd23f',life:2.4};audio.play('zonemove',1);break;
        // Bosskampf (boss.js)
        case 'bwarn':{const st=BOSS.states[e.a];audio.play(st==='charge'?'bcharge':st==='call'?'bcall':'bwarn',vol(e,1500));
          if(st==='charge'&&this.bossTips&&!this.tipped){this.tipped=1;this.tip={text:'Lock ihn gegen eine Mauer: Dann ist er betäubt!',life:4.2,max:4.2};}break;}
        case 'broar':audio.play('roar',.9);this.addTrauma(.45);this.rings.push({x:e.x,y:e.y,r:190,life:.5,max:.5,c:'#dfe6f5'});break;
        case 'bslam':{if(v.boss)v.boss.u._slamT=now();this.rings.push({x:e.x,y:e.y,r:e.r*1.08,life:.42,max:.42,c:'#ffd0b0'},{x:e.x,y:e.y,r:e.r*.7,life:.3,max:.3,c:'#fff'});this.dust(e.x,e.y,e.r,26);this.burst(e.x,e.y+20,'#9b8a72',18,330,6,.6,420);
          audio.play('stomp',vol(e,1300));this.addTrauma(.65*vol(e,900));if(AC.vibrate&&vol(e,500)>.4)AC.vibrate(45);break;}
        case 'bdash':audio.play('bdash',vol(e,1300));this.dust(e.x,e.y+20,50,12);break;
        case 'bcrash':this.burst(e.x,e.y,'#c3ccdf',18,330,7,.7,420);this.dust(e.x,e.y,50,14);this.rings.push({x:e.x,y:e.y,r:110,life:.35,max:.35,c:'#fff'});audio.play('crash',vol(e,1500));this.addTrauma(.6*vol(e,1100));this.stop(.07);
          if(u)this.text(u.x,u.y-u.r-58,'BETÄUBT!','#ffe14d',true,'st'+u.id);break;
        case 'bring':audio.play('shards',vol(e,1300));this.rings.push({x:e.x,y:e.y,r:130,life:.35,max:.35,c:'#e2b0ff'});this.burst(e.x,e.y,'#e6c9ff',14,300,4,.4);break;
        case 'bkid':if(u)u._spawnT=now();this.burst(e.x,e.y,'#9b8a72',8,170,5,.5,380);audio.play('pebble',vol(e)*.7);break;
        case 'brage':{const two=v.boss&&v.boss.ph>0;this.banner={text:two?'LETZTE KRAFT!':'GROLL WIRD WÜTEND!',sub:two?'Er rennt jetzt zweimal los':'Er schleudert Kristalle und ruft Kiesel',color:'#ff8a5a',life:2.3};
          audio.play('roar',1);this.addTrauma(.8);if(AC.vibrate)AC.vibrate(80);this.rings.push({x:e.x,y:e.y,r:240,life:.55,max:.55,c:'#ff8a5a'},{x:e.x,y:e.y,r:160,life:.4,max:.4,c:'#fff'});this.dust(e.x,e.y,120,22);this.burst(e.x,e.y-30,GLOW[two?2:1],26,380,6,.8);break;}
        case 'revive':{const h=e.s?v.unitById(e.s):null;this.rings.push({x:e.x,y:e.y,r:BOSS.revR*1.3,life:.5,max:.5,c:'#8dffa0'});for(let i=0;i<12;i++)this.add({x:e.x+(Math.random()-.5)*70,y:e.y+(Math.random()-.5)*50,vx:0,vy:-70-Math.random()*50,life:.9,max:.9,color:'#8dffa0',size:7,plus:1});
          audio.play('revive',e.id===myId||e.s===myId?1:.6*vol(e));if(u){u._spawnT=now();if(e.id===myId)this.banner={text:'WIEDER DA!',sub:h?h.name+' hat dich gerettet':'',color:'#8dffa0',life:1.8};}
          if(h&&u){this.feed.unshift({txt:h.name+' rettet '+u.name,life:5,mine:e.id===myId,good:e.s===myId});if(this.feed.length>4)this.feed.length=4;if(e.s===myId)this.text(h.x,h.y-84-hoch(h),'GERETTET!','#8dffa0',true,'st'+h.id);}break;}
        case 'goal':{const mine=me&&e.t===me.team,c=mine?'#ffd23f':'#ff6b6b',sc=e.id?v.unitById(e.id):null;
          for(const col of[c,'#ffffff',mine?'#5bd0ff':'#ff9b9b'])this.burst(e.x,e.y,col,26,420,7,1.1,260);
          this.rings.push({x:e.x,y:e.y,r:160,life:.6,max:.6,c});audio.play('goal',1);this.addTrauma(.5);if(AC.vibrate)AC.vibrate(mine?[40,60,80]:60);
          this.banner={text:mine?'TOR!':'GEGENTOR!',color:mine?'#ffd23f':'#ff6b6b',life:2};
          this.feed.unshift({txt:'⚽  '+(sc?sc.name:(mine?'Eigentor der Gegner':'Eigentor')),life:5,mine,good:mine});if(this.feed.length>4)this.feed.length=4;break;}
      }
    }
  }
  update(dt){
    for(const p of this.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.05,dt);p.vy*=Math.pow(.05,dt);if(p.grav)p.vy+=p.grav*dt;if(p.smoke)p.size+=dt*14;}
    this.parts=this.parts.filter(p=>p.life>0);
    for(const t of this.texts){t.life-=dt;t.age+=dt;t.pop=Math.max(0,t.pop-dt*6);t.y-=(AC.soft?14:30)*dt;}this.texts=this.texts.filter(t=>t.life>0);
    for(const h of this.hurtDirs)h.life-=dt;this.hurtDirs=this.hurtDirs.filter(h=>h.life>0);
    this.hurtT=Math.max(0,this.hurtT-dt);this.killT=Math.max(0,this.killT-dt);if(this.ballHint>0)this.ballHint=Math.max(0,this.ballHint-dt);
    for(const z of this.zaps)z.life-=dt;this.zaps=this.zaps.filter(z=>z.life>0);
    for(const r of this.rings)r.life-=dt;this.rings=this.rings.filter(r=>r.life>0);
    for(const f of this.flashes)f.life-=dt;this.flashes=this.flashes.filter(f=>f.life>0);this.blz*=Math.exp(-dt);
    for(const h of this.ghosts)h.life-=dt;this.ghosts=this.ghosts.filter(h=>h.life>0);
    for(const h of this.ropes)h.life-=dt;this.ropes=this.ropes.filter(h=>h.life>0);for(const h of this.spins)h.life-=dt;this.spins=this.spins.filter(h=>h.life>0);
    if(this.fuses.length){for(const f of this.fuses)f.life-=dt;this.fuses=this.fuses.filter(f=>f.life>-.3);}if(this.marks.length){for(const m of this.marks)m.life-=dt;this.marks=this.marks.filter(m=>m.life>0);}
    this.gateT=Math.max(0,(this.gateT||0)-dt);
    if(this.tip&&(this.tip.life-=dt)<=0)this.tip=this.tips.shift()||null;if(this.fall)this.stepFall(dt);
    for(const f of this.feed)f.life-=dt;this.feed=this.feed.filter(f=>f.life>0);
    this.trauma=Math.max(0,this.trauma-1.5*dt);this.shakeT+=dt*30;
  }
  /* Der besiegte Boss wackelt, bröckelt und zerfällt dann in Steine und Kristalle (nur Grafik) */
  stepFall(dt){
    const f=this.fall;f.age+=dt;
    if(f.age<1.05){f.b-=dt;if(f.b<=0){f.b=.09;const x=f.x+(Math.random()-.5)*90,y=f.y+(Math.random()-.5)*80;this.burst(x,y,'#8a95b2',5,190,6,.6,420);this.smoke(x,y,1,12);}}
    else if(!f.done){f.done=1;this.burst(f.x,f.y,'#8a95b2',46,430,11,1.2,420);this.burst(f.x,f.y-30,'#c98cff',26,480,7,1.2,260);this.burst(f.x,f.y,'#ffd23f',20,380,5,1);this.dust(f.x,f.y,90,26);this.addTrauma(.6);
      this.rings.push({x:f.x,y:f.y,r:230,life:.6,max:.6,c:'#ffe9a0'},{x:f.x,y:f.y,r:140,life:.45,max:.45,c:'#fff'});}
  }
}
AC.FX=FX;

/* ================= Feuerwerk (Silvester) =================
   Raketen steigen auf und zerplatzen zu Kugeln, Ringen, Sternen, Herzen oder zu Schrift (z. B. der Jahreszahl). Nur Grafik, für Menü, Geschenk und Siege.
   Nichts davon blitzt: Es wird nie der ganze Himmel hell, jede Explosion wächst aus einem Punkt und verglüht langsam. */
const FWC=[['#ffd23f','#fff3b0'],['#ff5f9e','#ffd0e4'],['#5fd8ff','#dff7ff'],['#8dff8a','#e9ffe4'],['#c08bff','#efe0ff'],['#ff8a3d','#ffe0b8']],FWK=['ball','ring','text','star','ball','heart','ring','ball','star'],DOTS={};
/* Leuchtpunkte einer Schrift: Mitte bei 0,0, Höhe 1 (wird gemerkt) */
function textDots(txt){
  if(DOTS[txt])return DOTS[txt];const c=document.createElement('canvas'),h=30,g=c.getContext('2d',{willReadFrequently:true}),f=h+'px "Lilita One",system-ui';g.font=f;c.width=Math.ceil(g.measureText(txt).width)+4;c.height=h+6;
  g.font=f;g.textBaseline='middle';g.fillText(txt,2,c.height/2);let d=[];const l=[],q=2.9;try{d=g.getImageData(0,0,c.width,c.height).data;}catch(e){}
  for(let y=1;y<c.height;y+=q)for(let x=1;x<c.width;x+=q)if(d[(Math.round(y)*c.width+Math.round(x))*4+3]>120)l.push([(x-c.width/2)/h,(y-c.height/2)/h]);
  if(l.length)DOTS[txt]=l;return l;
}
class Fireworks{
  constructor(){this.up=[];this.dots=[];this.next=.35;this.n=0;this.txt='';this.onPop=null;}
  /* Rakete zum Punkt x,y (ohne Angabe: irgendwo im oberen Teil des Himmels) */
  launch(w,h,x,y,kind){
    if(this.up.length>5)return;const k=kind||FWK[this.n++%FWK.length],mid=k==='text'&&this.txt;
    x=x??w*(mid?.36+Math.random()*.28:.1+Math.random()*.8);y=y??h*(mid?.14+Math.random()*.08:.08+Math.random()*.26);
    this.up.push({x0:x+(Math.random()-.5)*w*.16,y0:h+8,x,y,t:0,d:.75+Math.random()*.35,k:k==='text'&&!this.txt?'star':k,c:FWC[Math.floor(Math.random()*FWC.length)]});
  }
  pop(r,w,h){
    const q=AC.clamp(Math.min(w,h)/520,.66,1.5),few=AC.lowFx||AC.soft?.65:1,R=()=>.8+Math.random()*.35,
      add=(x,y,life,c,s,drag,grav)=>this.dots.push({x:r.x,y:r.y,vx:x*q,vy:y*q,l:life*R(),m:life,c,s:s*q,d:drag,g:grav*q});
    if(r.k==='text'){const z=Math.min(h*.23,w*.44/(this.txt.length*.56)),D=3.2;for(const[x,y]of textDots(this.txt))this.dots.push({x:r.x,y:r.y,vx:x*z*D,vy:y*z*D,l:3.1*R(),m:3.1,c:r.c[Math.random()<.3?1:0],s:z*.058,d:D,g:7});}
    else if(r.k==='ball'){const n=Math.round(64*few),two=FWC[Math.floor(Math.random()*FWC.length)];for(let i=0;i<n;i++){const a=i*2.4,v=(.2+.8*Math.sqrt((i+.5)/n))*(265+Math.random()*30);add(Math.cos(a)*v,Math.sin(a)*v,1.9,i<n*.4?two[i%2]:r.c[i%3?0:1],4.2,2.1,52);}}
    else{const n=Math.round((r.k==='ring'?34:50)*(few<1?.8:1));
      for(let i=0;i<n;i++){const a=i/n*TAU;let x=Math.cos(a),y=Math.sin(a);
        if(r.k==='star'){const p=a/TAU*10%2,k=1-.55*(p<1?p:2-p);x=Math.cos(a-Math.PI/2)*k*1.2;y=Math.sin(a-Math.PI/2)*k*1.2;}
        else if(r.k==='heart'){x=1.08*Math.sin(a)**3;y=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/15.5;}
        add(x*265,y*265,2,r.c[i%4?0:1],4.4,2.3,40);}
      if(r.k==='ring')for(let i=0;i<20*few;i++){const a=i*2.4,v=22+i*6;add(Math.cos(a)*v,Math.sin(a)*v,1.6,r.c[1],3.6,2.1,40);}}
    if(this.onPop)this.onPop(r);
  }
  /* every = Sekunden zwischen zwei Raketen (0: es steigen keine neuen auf) */
  step(dt,w,h,every=1.2){
    if(every&&(this.next-=dt)<=0){this.next=every*(.55+Math.random()*.9)*(AC.soft?1.5:1);this.launch(w,h);}
    for(const r of this.up){r.t+=dt/r.d;const k=1-(1-Math.min(1,r.t))**2;r.px=r.x0+(r.x-r.x0)*k;r.py=r.y0+(r.y-r.y0)*k;
      if(this.dots.length<420)this.dots.push({x:r.px,y:r.py,vx:(Math.random()-.5)*26,vy:36+Math.random()*30,l:.5,m:.5,c:'#ffcf7a',s:2,d:2,g:30});if(r.t>=1)this.pop(r,w,h);}
    this.up=this.up.filter(r=>r.t<1);
    for(const p of this.dots){p.l-=dt;const k=Math.exp(-p.d*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=k;p.vy=p.vy*k+p.g*dt;}
    this.dots=this.dots.filter(p=>p.l>0);
  }
  draw(g,al=1){
    g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
    for(const p of this.dots){const k=p.l/p.m,a=al*Math.min(1,k*2.2)*(k<.45&&!AC.soft?.7+.3*Math.sin(p.x*3+p.l*24):1),x=p.x-p.vx*.06+.01,y=p.y-p.vy*.06,s=p.s*(.55+.45*k);g.strokeStyle=p.c;
      if(!AC.lowFx&&p.s>2){g.globalAlpha=a*.2;g.lineWidth=s*3;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(x,y);g.stroke();}   // weicher Schein
      g.globalAlpha=a;g.lineWidth=s;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(x,y);g.stroke();}
    g.globalAlpha=1;for(const r of this.up)if(r.px!=null){g.fillStyle='#fff3c4';circ(g,r.px,r.py,2.6);g.fill();}
    g.restore();
  }
}
AC.Fireworks=Fireworks;

/* ================= Renderer ================= */
/* k Form, r Reichweite, w Breite, s halber Winkel, n Abpraller, fest: prallt auch mit der Spaßregel Flummi nicht ab */
const AIM={
  funke:{a:{k:'cone',r:300,s:.25},s:{k:'line',r:384,w:44}},
  nova:{a:{k:'line',r:650,w:14},s:{k:'cone',r:820,s:.14}},
  brocken:{a:{k:'lob',r:420,min:60,rad:85},s:{k:'lob',r:520,min:80,rad:150}},
  flora:{a:{k:'line',r:520,w:20},s:{k:'lob',r:450,min:0,rad:140}},
  volt:{a:{k:'line',r:470,w:16},s:{k:'jump',r:400,min:40,rad:120}},
  glut:{a:{k:'cone',r:255,s:.3},s:{k:'lob',r:420,min:60,rad:115}},
  frost:{a:{k:'line',r:560,w:16},s:{k:'circle',r:520,min:0,rad:150}},
  rex:{a:{k:'cone',r:500,s:.08},s:{k:'circle',r:44,min:44,rad:24}},
  junkie:{a:{k:'line',r:460,w:34},s:{k:'lob',r:440,min:0,rad:170}},
  schatten:{a:{k:'cone',r:430,s:.2},s:{k:'self',rad:70}},
  bumm:{a:{k:'line',r:540,w:18,end:82},s:{k:'lob',r:540,min:80,rad:210}},
  mira:{a:{k:'line',r:520,w:22},s:{k:'self',rad:300}},
  gummi:{a:{k:'bounce',r:620,w:16,n:2},s:{k:'bounce',r:1100,w:44,n:4}},
  wirbel:{a:{k:'self',rad:125},s:{k:'line',r:600,w:176}},
  bollwerk:{a:{k:'line',r:300,w:48},s:{k:'self',rad:280}},
  stachel:{a:{k:'line',r:500,w:18,end:70},s:{k:'lob',r:480,min:60,rad:110}},
  hein:{a:{k:'line',r:470,w:32},s:{k:'line',r:620,w:26}},
  buddel:{a:{k:'cone',r:140,s:1.08,fest:1},s:{k:'jump',r:430,min:70,rad:120}},
  kiwi:{a:{k:'line',r:430,w:30,fest:1},s:{k:'self',rad:138}},
  buh:{a:{k:'line',r:430,w:48,fest:1},s:{k:'self',rad:270}},
  kasimir:{a:{k:'cards',r:480,min:170,w:18},s:{k:'lob',r:480,min:60,rad:120}},
  plopp:{a:{k:'cone',r:440,s:.23},s:{k:'self',rad:60}}
};
AC.AIM=AIM;

/* Was in der 3D-Welt leuchtet: Farbe, Stärke, Reichweite */
const SCHEIN={pellet:['#ffc93a',.55],mini:['#ff9a2e',.6],turret:['#4fd0ff',.8],snipe:['#b49cff',1],bolt:['#8f6cff',1.7,120],thorn:['#6fe06f',.35],volt:['#ffe93a',1.6,110],flame:['#ff6a1a',1.2,90],ice:['#7fd2ff',.8],shuriken:['#cfe0ff',.35],rocket:['#ff9a3a',1.2,100],wisp:['#3fe6ff',1.4,100],gum:['#ff5fb4',.6],megagum:['#ff4fae',1.1,130],shieldwave:['#ffc22e',1.3,110],shard:['#b04cff',1.4,95],card:['#ff8fa8',.5],spook:['#a88cff',1.2,100],boomer:['#ffcf7a',.5],bubble:['#b45cff',.8],needle:['#b8ff7a',.4],puffer:['#ffc22e',.4],hook:['#dfe8ff',.25]},
  ZSCHEIN={heal:['#3dff6e',.7],lava:['#ff5a14',1.5],trail:['#ff6a1a',1.3],tornado:['#cfe4ff',.35],thorns:['#a8ff5a',.25],orbit:['#ffd27a',.3],storm:['#9fe0ff',.6]},
  KAKTUS=[[-11,-6,10,31],[10,-9,9.5,27],[0,8,11,34],[-14,13,7,20],[15,11,7.5,22]],LK={},licht=c=>LK[c]||(LK[c]=AC.Shapes.lin(c));   // KAKTUS: Säulen der Kaktuswand (shapes.js)
/* Umriss eines Quaders, so wie ihn die 3D-Welt zeigt: Grundfläche und angehobene Oberseite, außen herum gezeichnet */
function block(g,x0,y0,x1,y1,h,cam){
  const L=AC.GL.lift,p=[[x0,y0],[x1,y0],[x0,y1],[x1,y1],L(x0,y0,h,cam),L(x1,y0,h,cam),L(x0,y1,h,cam),L(x1,y1,h,cam)].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),o=[];
  const go=q=>{while(o.length>n+1&&(o[o.length-1][0]-o[o.length-2][0])*(q[1]-o[o.length-2][1])-(o[o.length-1][1]-o[o.length-2][1])*(q[0]-o[o.length-2][0])<=0)o.pop();o.push(q);};
  let n=0;for(const q of p)go(q);o.pop();n=o.length;for(let i=7;i>=0;i--)go(p[i]);o.pop();o.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();}
/* … und einer Säule */
function pipe(g,x,y,r,r1,h,cam){const[a,b]=AC.GL.lift(x,y,h,cam);g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI);g.arc(a,b,r1,Math.PI,TAU);g.closePath();}

/* Tornetz, flach auf dem Boden */
function goalNet(g,x0,y,w){g.fillStyle='rgba(10,20,30,.55)';g.fillRect(x0,y,w,T);g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1.5;g.beginPath();
  for(let x=x0+8;x<x0+w;x+=12){g.moveTo(x,y);g.lineTo(x,y+T);}for(let q=y+8;q<y+T;q+=12){g.moveTo(x0,q);g.lineTo(x0+w,q);}g.stroke();}
class Renderer{
  constructor(cv){this.cv=cv;this.g=cv.getContext('2d');this.ground=null;this.mini=null;this.bushes=[];this.gl=null;this.is3d=false;this._low=0;this.da=false;this.outT=0;}   // gl: 3D-Welt darunter (gl.js), setzt main.js
  setMap(v){
    this.da=false;this.v=v;this.lvOn=v.units.some(u=>u.lv>1);const th=this.th=THEMES[v.theme]||THEMES.meadow;
    this.is3d=!!(this.gl&&this.gl.ok&&this.gl.on);if(this.gl)this.gl.cv.style.display=this.is3d?'block':'none';
    if(this.is3d){   // Den Boden zeichnet gl.js, hier entstehen nur die Linien, die darauf liegen
      const at=(x,y)=>x>=0&&y>=0&&x<v.MW&&y<v.MH?v.map[y*v.MW+x]:-1,on=v.mode!=='showdown'||v.sp&&v.sp.k==='wind',c=on?mkCanvas(v.MW*T,v.MH*T):null;
      if(on){const g=c.getContext('2d');paintWind(g,at,v.MW,v.MH);this.lines(g);if(v.mode==='ball')for(const y of[0,(v.MH-1)*T])goalNet(g,AC.BALL.goalX0*T,y,(AC.BALL.goalX1-AC.BALL.goalX0+1)*T);}this.ground=null;this.gl.setMap(v,c);this.buildMini();this.da=true;return;}
    this.outside=null;this.outT=0;this.muster();
    this.wall=wallSprite(th);this.box=boxSprite();this.cactus=this.cactus||cactusSprite();this.keg=this.keg||kegSprite();this.bushes=[0,1,2].map(i=>bushSprite(th,17+i*31));
    const W=v.MW*T,H=v.MH*T,c=this.ground=mkCanvas(W,H),g=c.getContext('2d');
    for(let y=0;y<v.MH;y++)for(let x=0;x<v.MW;x++){g.fillStyle=(x+y)%2?th.g1:th.g2;g.fillRect(x*T,y*T,T,T);}
    let s=7;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
    const grassy=th.deco==='flowers'||th.deco==='leaves';
    for(let i=0;i<v.MW*v.MH*1.4;i++){const x=rnd()*W,y=rnd()*H;g.fillStyle=th.dots[Math.floor(rnd()*th.dots.length)];
      if(grassy&&rnd()<.5){g.fillRect(x,y,2,6);g.fillRect(x+3,y+1,2,5);}else{circ(g,x,y,1.5+rnd()*2.5);g.fill();}}
    this.decorate(g,th,W,H,v.MW*v.MH,rnd);
    if(this.raw){this.raw=mkCanvas(W,H);this.raw.getContext('2d').drawImage(c,0,0);}
    this.floor();this.buildMini();this.da=true;
  }
  /* Muster für alles neben der Karte. Safari wirft hier einen Fehler, wenn die Grafik gerade neu startet: Dann bleibt es bei der einfachen Farbe, und gleich kommt der nächste Versuch */
  muster(){const n=performance.now();if(this.outside||n<this.outT)return;try{this.outside=this.g.createPattern(outsideSprite(this.th),'repeat');}catch(e){this.outT=n+500;}}
  /* Alle eigenen Bilder neu malen */
  frisch(){this.cactus=this.keg=this.glut=this.lamp=this.dk=this.mini=null;if(this.v)this.setMap(this.v);}
  /* Was auf dem Boden liegt: Eis, Wind und die Linien des Modus. Der Karten-Baukasten hebt den leeren Boden auf (raw) und malt nach jedem Strich nur das hier neu */
  floor(){
    const v=this.v,g=this.ground.getContext('2d'),W=v.MW*T,H=v.MH*T;if(this.raw)g.drawImage(this.raw,0,0);
    {const at=(x,y)=>x>=0&&y>=0&&x<v.MW&&y<v.MH?v.map[y*v.MW+x]:-1;paintIce(g,v.ru&&v.ru.ice?(x,y)=>[2,3,-1].includes(at(x,y))?-1:TI.ice:at,v.MW,v.MH);paintWind(g,at,v.MW,v.MH);}   // Eisbahn: auch unter Mauern und Kisten, falls sie jemand wegsprengt
    this.lines(g);
  }
  /* Linien des Modus */
  lines(g){
    const v=this.v,W=v.MW*T,H=v.MH*T;
    // Minenbereich (Edelsteinjagd): leichter Lila-Schimmer mit gestricheltem Rand, damit er nicht wie ein Schatten aussieht
    if(v.mode==='gems'){const cx=W/2,cy=H/2;circ(g,cx,cy,T*2.4);g.fillStyle='rgba(150,80,230,.12)';g.fill();
      g.strokeStyle='rgba(190,130,255,.6)';g.lineWidth=4;g.setLineDash([16,11]);g.stroke();g.setLineDash([]);}
    if(v.mode==='ball'){const cx=W/2,cy=H/2,B=AC.BALL,gx0=B.goalX0*T,gx1=(B.goalX1+1)*T;
      g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=5;
      g.beginPath();g.moveTo(T,cy);g.lineTo(W-T,cy);g.stroke();circ(g,cx,cy,T*2.3);g.stroke();
      g.fillStyle='rgba(255,255,255,.6)';circ(g,cx,cy,7);g.fill();
      for(const top of[true,false]){const y0=top?T:H-T,dir=top?1:-1;
        g.beginPath();g.moveTo(gx0-T*1.5,y0);g.lineTo(gx0-T*1.5,y0+dir*T*3.2);g.lineTo(gx1+T*1.5,y0+dir*T*3.2);g.lineTo(gx1+T*1.5,y0);g.stroke();
        g.beginPath();g.arc(cx,y0+dir*T*3.2,T*1.2,top?0:Math.PI,top?Math.PI:TAU);g.stroke();}}
    if(v.mode==='boss'){const cx=BOSS.start[0]*T+T/2,cy=BOSS.start[1]*T+T/2+20;g.save();g.translate(cx,cy);g.scale(1,.82);
      g.fillStyle='rgba(20,22,44,.16)';circ(g,0,0,122);g.fill();g.strokeStyle='rgba(40,40,70,.42)';g.lineWidth=5;circ(g,0,0,122);g.stroke();g.lineWidth=2.5;circ(g,0,0,100);g.stroke();
      for(let i=0;i<12;i++){g.save();g.rotate(i/12*TAU);g.translate(0,-111);g.beginPath();g.moveTo(-5,5);g.lineTo(0,-6);g.lineTo(5,5);if(i%2)g.moveTo(-5,-1),g.lineTo(5,-1);g.stroke();g.restore();}g.restore();}
  }
  // Boden-Deko je Welt (flach und blass, damit Items und Figuren klar erkennbar bleiben)
  decorate(g,th,W,H,n,rnd){
    const pebble=(x,y,r,c)=>{g.fillStyle='rgba(0,0,0,.15)';ell(g,x+1.5,y+2,r,r*.7);g.fill();g.fillStyle=c;ell(g,x,y,r,r*.7);g.fill();g.fillStyle='rgba(255,255,255,.25)';ell(g,x-r*.3,y-r*.25,r*.4,r*.25);g.fill();};
    switch(th.deco){
      case 'flowers':for(let i=0;i<n*.1;i++){const x=rnd()*W,y=rnd()*H,c=['#fff','#ffe066','#ffb3d1','#b9a6ff'][Math.floor(rnd()*4)];
        g.fillStyle=c;for(let k=0;k<5;k++){const a=k/5*TAU;circ(g,x+Math.cos(a)*3,y+Math.sin(a)*3,2.4);g.fill();}g.fillStyle='#f5a623';circ(g,x,y,1.8);g.fill();}
        for(let i=0;i<n*.03;i++)pebble(rnd()*W,rnd()*H,3+rnd()*3,'#9aa59a');break;
      case 'cracks':g.strokeStyle='rgba(150,100,50,.25)';g.lineWidth=1.5;for(let i=0;i<n*.04;i++){const x=rnd()*W,y=rnd()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x+10+rnd()*14,y+rnd()*10-5);g.lineTo(x+18+rnd()*14,y+rnd()*14-7);g.stroke();}
        for(let i=0;i<n*.05;i++)pebble(rnd()*W,rnd()*H,2.5+rnd()*3.5,'#c49a62');
        g.strokeStyle='rgba(110,140,60,.55)';g.lineWidth=1.5;for(let i=0;i<n*.03;i++){const x=rnd()*W,y=rnd()*H;g.beginPath();for(const a of[-.6,-.2,.2,.6]){g.moveTo(x,y);g.lineTo(x+Math.sin(a)*7,y-6-rnd()*3);}g.stroke();}break;
      case 'snow':for(let i=0;i<n*.06;i++){const x=rnd()*W,y=rnd()*H,r=6+rnd()*9;g.fillStyle='rgba(120,160,200,.18)';ell(g,x+2,y+3,r,r*.45);g.fill();g.fillStyle='#f6fbff';ell(g,x,y,r,r*.45);g.fill();}
        g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.2;for(let i=0;i<n*.08;i++){const x=rnd()*W,y=rnd()*H,r=2+rnd()*2.5;g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);g.stroke();}
        for(let i=0;i<n*.02;i++)pebble(rnd()*W,rnd()*H,3+rnd()*2,'#8fa5ba');break;
      case 'leaves':for(let i=0;i<n*.14;i++){const x=rnd()*W,y=rnd()*H,a=rnd()*TAU,c=['#e07a2f','#c9452a','#f2b43a','#a8582a'][Math.floor(rnd()*4)];
        g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;ell(g,0,0,5,2.6);g.fill();g.strokeStyle='rgba(80,30,10,.45)';g.lineWidth=.8;g.beginPath();g.moveTo(-5,0);g.lineTo(5,0);g.stroke();g.restore();}
        for(let i=0;i<n*.02;i++)pebble(rnd()*W,rnd()*H,3+rnd()*3,'#8d8270');break;
      case 'glow':for(let i=0;i<n*.05;i++){const x=rnd()*W,y=rnd()*H,c=rnd()<.5?'127,240,255':'255,158,232';
        const gr=g.createRadialGradient(x,y,0,x,y,9);gr.addColorStop(0,`rgba(${c},.55)`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;circ(g,x,y,9);g.fill();g.fillStyle=`rgba(${c},.9)`;circ(g,x,y,1.6);g.fill();}
        for(let i=0;i<n*.04;i++)pebble(rnd()*W,rnd()*H,4+rnd()*4,'#4d5890');break;
      case 'lava':for(let i=0;i<n*.035;i++){const x=rnd()*W,y=rnd()*H;g.lineCap='round';
        for(const[w,c]of[[4,'rgba(255,90,20,.35)'],[1.6,'rgba(255,190,80,.85)']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x+8+rnd()*8,y+rnd()*8-4);g.lineTo(x+16+rnd()*10,y+rnd()*12-6);g.stroke();}g.lineCap='butt';}
        for(let i=0;i<n*.05;i++)pebble(rnd()*W,rnd()*H,3+rnd()*4,'#3d302d');break;
    }
  }
  /* Felder haben sich geändert (Kiste kaputt, Kaktus gewachsen …) */
  tiles(){this.buildMini();if(this.is3d&&this.gl.ok)this.gl.tiles();}
  buildMini(){
    const v=this.v,c=this.mini=this.mini&&this.mini.width===v.MW*3?this.mini:mkCanvas(v.MW*3,v.MH*3),g=c.getContext('2d');
    const th=this.th,cols=[th.mini,th.wallSide,th.bush2,th.water,'#a86a30','#2f8a3a','#8fdcee','#d3301f',th.mini,th.mini,'#dfe6b8','#dfe6b8','#dfe6b8','#dfe6b8'];
    for(let y=0;y<v.MH;y++)for(let x=0;x<v.MW;x++){g.fillStyle=cols[v.map[y*v.MW+x]]||cols[0];g.fillRect(x*3,y*3,3,3);}
    if(v.sp)for(const p of v.sp.list){const x=(p.x/T-.5)*3-1.5,y=(p.y/T-.5)*3-1.5;g.fillStyle='#fff';g.fillRect(x-1,y-1,8,8);g.fillStyle=v.sp.k==='gate'?GATEC[p.c][0]:PADC;g.fillRect(x,y,6,6);}
  }
  rel(u,me){if(!me)return'enemy';if(u.id===me.id)return'me';if(this.v.teams&&u.team===me.team)return'ally';return'enemy';}

  draw(v,me,fx,cam,aim,time){
    const g=this.g,W=this.cv.width/this.dpr,H=this.cv.height/this.dpr,sc=cam.scale,da=u=>Math.abs(u.x-cam.x)<W/2/sc+(u.npc===2?200:90);if(AC.figTakt)AC.figTakt();   // da: Figur ist im Bild (links und rechts, oben und unten regeln die Zeilen)
    if(!this.da||this.is3d!==!!(this.gl&&this.gl.ok&&this.gl.on))this.setMap(v);   // beim letzten Mal schiefgegangen, Grafikkarte weg oder wieder da
    const so=fx.shakeOffset(),sx=so.x,sy=so.y,gl=this.is3d?this.gl:null,vis=v.units.filter(u=>u.alive&&(!me||v.visibleTo(u,me)));
    g.setTransform(this.dpr,0,0,this.dpr,0,0);
    if(gl)g.clearRect(0,0,W,H);else{g.fillStyle=this.th.edge;g.fillRect(0,0,W,H);}
    g.save();g.translate(W/2+sx,H/2+sy);g.scale(sc,sc);g.translate(-cam.x,-cam.y);
    if(!gl&&!this.outside)this.muster();if(!gl&&this.outside){g.fillStyle=this.outside;g.fillRect(cam.x-W/2/sc-T,cam.y-H/2/sc-T,W/sc+2*T,H/sc+2*T);}
    const vx0=Math.max(0,Math.floor((cam.x-W/2/sc)/T)-1),vx1=Math.min(v.MW-1,Math.ceil((cam.x+W/2/sc)/T)+1);
    const vy0=Math.max(0,Math.floor((cam.y-H/2/sc)/T)-1),vy1=Math.min(v.MH-1,Math.ceil((cam.y+H/2/sc)/T)+2);
    // Boden
    const gx=vx0*T,gy=vy0*T,gw=(vx1-vx0+1)*T,gh=(vy1-vy0+1)*T;
    if(!gl)g.drawImage(this.ground,gx,gy,gw,gh,gx,gy,gw,gh);
    for(const m of fx.marks){const k=clamp(m.life/2,0,1);g.globalAlpha=.42*k;g.fillStyle='#1c1210';ell(g,m.x,m.y,m.r,m.r*.8);g.fill();g.globalAlpha=.3*k;ell(g,m.x,m.y,m.r*.6,m.r*.46);g.fill();}g.globalAlpha=1;
    // Wer mit einem Sprungpilz fliegt, ist z Punkte über dem Boden (nur Grafik, dieselbe Uhr wie die Simulation)
    for(const u of v.units){if(!u.air||!u.alive||u.dig){u._air=u._z=0;continue;}if(!u._air)u._air=v.time;const k=clamp((v.time-u._air)/SPX.jump.dur,0,1);u._z=4*SPX.jump.h*k*(1-k);}
    // Spawn-Felder: leichte Fläche mit gestricheltem Rand in Teamfarbe (sonst wirkt das Feld auf Sand wie ein grauer Fleck)
    if(v.mode==='training'){const[sx,sy]=AC.TRAIN.start;rr(g,(sx-1)*T,(sy-1)*T,T*3,T*3,18);g.globalAlpha=.13;g.fillStyle=COL.ally;g.fill();g.globalAlpha=.7;g.strokeStyle=COL.ally;g.lineWidth=4;g.setLineDash([18,12]);g.stroke();g.setLineDash([]);g.globalAlpha=1;}
    else if(v.boss){rr(g,8.3*T,15.3*T,8.4*T,4.1*T,22);g.globalAlpha=.12;g.fillStyle=COL.ally;g.fill();g.globalAlpha=.6;g.strokeStyle=COL.ally;g.lineWidth=4;g.setLineDash([18,12]);g.stroke();g.setLineDash([]);g.globalAlpha=1;}
    else if(v.teams&&me){for(const t of[0,1]){const y=t===0?(v.MH-3)*T:2*T,col=t===me.team?COL.ally:COL.enemy;
      rr(g,6*T,y-T*.5,9*T,T*2,20);g.globalAlpha=.13;g.fillStyle=col;g.fill();
      g.globalAlpha=.7;g.strokeStyle=col;g.lineWidth=4;g.setLineDash([18,12]);g.stroke();g.setLineDash([]);g.globalAlpha=1;}}
    // Wasser
    for(let y=vy0;y<=vy1;y++)for(let x=vx0;x<=vx1;x++){if(v.map[y*v.MW+x]!==3)continue;const px=x*T,py=y*T,th=this.th;
      if(gl){if(th.lava&&Math.random()<.012)fx.add({x:px+Math.random()*T,y:py+Math.random()*T,vx:0,vy:-50,life:.6,max:.6,color:Math.random()<.5?'#ffb02e':'#ff5a2f',size:4});continue;}
      g.fillStyle=th.water;g.fillRect(px,py,T,T);
      if(th.lava){g.fillStyle=`rgba(255,200,70,${.25+.2*Math.sin(time*3+x*1.7+y)})`;circ(g,px+T/2+Math.sin(x*3.1+y)*8,py+T/2+Math.cos(x+y*2.3)*8,11);g.fill();
        if(Math.random()<.012)this._fx&&this._fx.add({x:px+Math.random()*T,y:py+Math.random()*T,vx:0,vy:-50,life:.6,max:.6,color:Math.random()<.5?'#ffb02e':'#ff5a2f',size:4});}
      g.strokeStyle=th.wave;g.lineWidth=2;g.beginPath();
      for(let k=0;k<2;k++){const yy=py+12+k*22+Math.sin(time*2+x+k)*3;g.moveTo(px+6,yy);g.quadraticCurveTo(px+T/2,yy-5,px+T-6,yy);}g.stroke();
      const n=(dx,dy)=>v.map[(y+dy)*v.MW+x+dx]!==3;g.fillStyle=th.foam;
      if(n(0,-1))g.fillRect(px,py,T,4);if(n(0,1))g.fillRect(px,py+T-4,T,4);if(n(-1,0))g.fillRect(px,py,4,T);if(n(1,0))g.fillRect(px+T-4,py,4,T);}
    // Tore (Torjagd): Netz in der Lücke der Randmauer, Farbe nach eigenem/gegnerischem Tor
    if(v.mode==='ball'){const B=AC.BALL,gx0=B.goalX0*T,gw=(B.goalX1-B.goalX0+1)*T;
      for(const top of[true,false]){const y=top?0:(v.MH-1)*T,defT=top?1:0,mineG=me&&me.team===defT,col=mineG?COL.ally:COL.enemy;
        if(!gl)goalNet(g,gx0,y,gw);
        const ly=top?T:(v.MH-1)*T;g.strokeStyle=col;g.lineWidth=6;g.beginPath();g.moveTo(gx0,ly);g.lineTo(gx0+gw,ly);g.stroke();
        if(!gl)for(const px of[gx0,gx0+gw]){g.fillStyle='#fff';circ(g,px,ly,8);g.fill();g.strokeStyle=col;g.lineWidth=3;g.stroke();}}}
    // Edelsteinmine
    if(v.mode==='gems'&&!gl){const cx=v.MW*T/2,cy=v.MH*T/2;g.fillStyle='#4a3a5e';circ(g,cx,cy,34);g.fill();g.fillStyle='#2b2140';circ(g,cx,cy,24);g.fill();
      const cols=['#b56cff','#d9a6ff','#8a3cff'];for(let i=0;i<5;i++){const a=i/5*TAU+.3;g.fillStyle=cols[i%3];g.save();g.translate(cx+Math.cos(a)*22,cy+Math.sin(a)*22);g.rotate(a);
        g.beginPath();g.moveTo(0,-10);g.lineTo(6,0);g.lineTo(0,10);g.lineTo(-6,0);g.closePath();g.fill();g.restore();}}
    if(v.sp)this.drawSpecial(g,v,me,fx,time,vx0,vx1,vy0,vy1);
    if(v.hold)this.drawHold(g,v.hold,me,time);
    if(v.guide&&!v.guide.u)this.drawMark(g,v.guide,time);
    // Zonen
    for(const z of v.zones){const a=.25+.25*Math.min(1,z.f*3);
      if(z.kind==='heal'){g.fillStyle=`rgba(90,255,130,${a*.7})`;circ(g,z.x,z.y,z.r);g.fill();g.strokeStyle='rgba(180,255,190,.8)';g.lineWidth=3;g.setLineDash([10,8]);g.lineDashOffset=-time*30;g.stroke();g.setLineDash([]);
        if(Math.random()<.4)fx.add({x:z.x+(Math.random()-.5)*z.r*1.4,y:z.y+(Math.random()-.5)*z.r*1.4,vx:0,vy:-40,life:.7,max:.7,color:'#b6ffc4',size:4,plus:1});}
      else if(z.kind==='lava'){const gr=g.createRadialGradient(z.x,z.y,4,z.x,z.y,z.r);gr.addColorStop(0,`rgba(255,220,80,${a+.2})`);gr.addColorStop(.6,`rgba(255,90,30,${a+.15})`);gr.addColorStop(1,'rgba(160,20,10,0)');
        g.fillStyle=gr;circ(g,z.x,z.y,z.r);g.fill();if(Math.random()<.5)fx.add({x:z.x+(Math.random()-.5)*z.r*1.3,y:z.y+(Math.random()-.5)*z.r*1.3,vx:0,vy:-30,life:.5,max:.5,color:'#ffcf4a',size:5});}
      else if(z.kind==='smoke'){const al=Math.min(1,z.f*4);g.fillStyle=`rgba(190,195,205,${.38*al})`;circ(g,z.x,z.y,z.r);g.fill();
        g.strokeStyle=me&&z.team===me.team?COL.ally:COL.enemy;g.globalAlpha=.55*al;g.lineWidth=3;g.setLineDash([12,10]);g.lineDashOffset=time*20;g.stroke();g.setLineDash([]);g.globalAlpha=1;}
      else if(z.kind==='tornado'){const al=Math.min(1,z.f*5);g.fillStyle=`rgba(200,225,255,${.2*al})`;circ(g,z.x,z.y,z.r);g.fill();
        g.lineCap='round';for(let i=0;i<5;i++){const r2=z.r*(1-i*.17),a0=time*(9+i*2)+i;g.strokeStyle=`rgba(230,242,255,${(.6-i*.08)*al})`;g.lineWidth=6-i;g.beginPath();g.arc(z.x,z.y-i*7,r2,a0,a0+3.6);g.stroke();}
        if(Math.random()<.7)fx.add({x:z.x+(Math.random()-.5)*z.r*1.6,y:z.y+(Math.random()-.5)*z.r*1.6,vx:0,vy:-90,life:.4,max:.4,color:'#e8f4ff',size:3});}
      else if(z.kind==='trail'){const al=Math.min(1,z.f*3),n=z.id*1.7;g.globalAlpha=.85*al;g.drawImage(this.glut||(this.glut=glow('255,110,30')),z.x-46,z.y-38,92,76);   // Feuerspur von Glut
        g.globalAlpha=al;for(let i=0;i<(AC.lowFx?1:2);i++){const x=z.x+(i?13:-9)+Math.sin(n+i*3)*6,y=z.y+9-i*7,h=(24+7*Math.sin(time*(AC.soft?4:11)+n+i*2))*(.55+.45*al),w=6.5;g.fillStyle='#ff5a1f';flame(g,x,y,h,w);g.fill();g.fillStyle='#ffd84a';flame(g,x,y-1,h*.55,w*.55);g.fill();}g.globalAlpha=1;}
      else if(z.kind==='thorns'){const al=Math.min(1,z.f*6),col=me&&z.team===me.team?COL.ally:COL.enemy,age=(1-z.f)*AC.TRICKS.stachel.keep,up=clamp(age/.22,0,1)*al;   // Dornen von Stachel wachsen aus dem Boden
        g.fillStyle=`rgba(70,95,35,${.42*al})`;circ(g,z.x,z.y,z.r);g.fill();g.globalAlpha=.8*al;g.strokeStyle=col;g.lineWidth=3;g.setLineDash([12,9]);g.lineDashOffset=time*14;g.stroke();g.setLineDash([]);g.globalAlpha=al;
        g.lineJoin='round';for(let i=0;i<22;i++){const q=i*2.4+z.id,d=z.r*.92*Math.sqrt((i+.5)/22),x=z.x+Math.cos(q)*d,y=z.y+4+Math.sin(q)*d*.95;   // je drei Stacheln, die auseinanderstehen
          for(const[a,h]of[[-.62,11],[.62,11],[0,16]]){const w=h*up,tx=x+Math.sin(a)*w,ty=y-Math.cos(a)*w;poly(g,[[x-2.6,y],[tx,ty],[x+2.6,y]]);g.strokeStyle='#2b2412';g.lineWidth=2.6;g.stroke();g.fillStyle=a?'#e2d59a':'#fff6cf';g.fill();}}g.globalAlpha=1;}
      else if(z.kind==='pit'){const K=AC.TRICKS.buddel,hot=(1-z.f)*K.keep>=K.arm,y=z.y+3;g.globalAlpha=hot?1:.5;   // Fallgrube von Buddel: Loch unter Zweigen und Blättern
        ell(g,z.x,y,z.r,z.r*.74);g.fillStyle='rgba(22,11,6,.68)';g.fill();g.strokeStyle=me&&z.team===me.team?COL.ally:COL.enemy;g.lineWidth=3.5;g.setLineDash([12,8]);g.stroke();g.setLineDash([]);
        g.lineCap='round';for(const[w,c]of[[5.2,'#3a2210'],[3,'#a06a3c']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const[a,l]of[[.2,.95],[1.15,.8],[2.05,.9],[2.75,.95]]){const p=Math.cos(a+z.id)*z.r*l,q=Math.sin(a+z.id)*z.r*.72*l;g.moveTo(z.x-p,y-q);g.lineTo(z.x+p,y+q);}g.stroke();}
        for(let i=0;i<6;i++){const a=i*1.05+z.id,d=z.r*(.3+(i%3)*.24);g.save();g.translate(z.x+Math.cos(a)*d,y+Math.sin(a)*d*.72);g.rotate(a*2);ell(g,0,0,7,3.7);g.fillStyle=i%2?'#6fae3a':'#8fcb4a';g.fill();g.strokeStyle='#2f5a18';g.lineWidth=1.4;g.stroke();g.restore();}g.globalAlpha=1;}
      else if(z.kind==='orbit'){const al=Math.min(1,z.f*6);g.fillStyle=g.strokeStyle=me&&z.team===me.team?COL.ally:COL.enemy;g.globalAlpha=.13*al;circ(g,z.x,z.y,z.r+13);g.fill();g.globalAlpha=.6*al;g.lineWidth=3;g.setLineDash([14,11]);g.lineDashOffset=-time*40;g.stroke();g.setLineDash([]);g.globalAlpha=1;}   // die Bumerange selbst: weiter unten, über den Figuren
      else if(z.kind==='frog'){const K=AC.TRICKS.bumm,mineF=me&&z.team===me.team,hot=(1-z.f)*K.keep>=K.arm,hp=hot?Math.max(0,Math.sin(time*3.1+z.id))*3:0;   // Knallfrosch von Bumm
        g.globalAlpha=hot?.75:.4;g.strokeStyle=mineF?COL.ally:COL.enemy;g.lineWidth=3.5;ell(g,z.x,z.y+9,24,11);g.stroke();g.globalAlpha=hot?1:.6;g.fillStyle='rgba(0,0,0,.3)';ell(g,z.x,z.y+10,15,5.5);g.fill();
        g.save();g.translate(z.x,z.y-hp);g.scale(1.06,1.06);frog(g,AC.soft?0:time,hot&&blink(time,9));g.restore();g.globalAlpha=1;}
      else{g.fillStyle=`rgba(170,225,255,${a*.8})`;circ(g,z.x,z.y,z.r);g.fill();g.strokeStyle='rgba(230,248,255,.9)';g.lineWidth=3;g.beginPath();
        for(let i=0;i<3;i++)g.arc(z.x,z.y,z.r*(.35+i*.28),time*3+i*2,time*3+i*2+2.2);g.stroke();
        if(Math.random()<.6)fx.add({x:z.x+(Math.random()-.5)*z.r*1.4,y:z.y+(Math.random()-.5)*z.r*1.4,vx:60,vy:40,life:.6,max:.6,color:'#fff',size:3});}}
    if(v.boss){for(const u of v.units)if(u.team===0&&!u.alive)this.drawDown(g,u,v,me,time);this.drawBossWarn(g,v,time);}
    // Items: Kraftwürfel, Edelsteine, Heilpilze. Groß, mit Umriss und pulsierendem Leuchtring am Boden, damit man sie sofort sieht
    for(const p of v.pickups){const bb=Math.sin(time*4+p.x)*4,pl=.5+.5*Math.sin(time*5+p.y*.1),k=p.kind;
      const col=k==='gem'?'#c98cff':k==='heal'?'#ff6b9a':'#5dff80';
      g.globalAlpha=.35+.35*pl;g.strokeStyle=col;g.lineWidth=3;ell(g,p.x,p.y+11,17+pl*5,6.5+pl*2);g.stroke();g.globalAlpha=1;
      g.fillStyle='rgba(0,0,0,.25)';ell(g,p.x,p.y+11,11,4);g.fill();
      g.save();g.translate(p.x,p.y-8+(k==='heal'?bb*.4:bb));g.scale(1.3,1.3);
      if(k==='gem'){g.shadowColor='#d38cff';g.shadowBlur=14;g.fillStyle='#b56cff';g.beginPath();g.moveTo(0,-12);g.lineTo(9,-3);g.lineTo(0,11);g.lineTo(-9,-3);g.closePath();g.fill();
        g.shadowBlur=0;g.fillStyle='#e9c9ff';g.beginPath();g.moveTo(0,-12);g.lineTo(9,-3);g.lineTo(0,-3);g.closePath();g.fill();g.strokeStyle='#fff';g.lineWidth=3.5;g.globalAlpha=.6;
        g.beginPath();g.moveTo(0,-12);g.lineTo(9,-3);g.lineTo(0,11);g.lineTo(-9,-3);g.closePath();g.stroke();g.globalAlpha=1;g.strokeStyle='#4a1a7a';g.lineWidth=1.5;g.stroke();}
      else if(k==='heal'){g.shadowColor='#ff7aa8';g.shadowBlur=12;
        g.fillStyle='#fff3dc';rr(g,-4.5,-2,9,12,3);g.fill();g.shadowBlur=0;g.strokeStyle='#8a5a3a';g.lineWidth=1.5;g.stroke();
        g.fillStyle='#ff3f6e';g.beginPath();g.ellipse(0,-3,12,9,0,Math.PI,TAU);g.closePath();g.fill();g.strokeStyle='#7a1030';g.lineWidth=1.8;g.stroke();
        g.fillStyle='#fff';for(const[a,b,r]of[[-6,-6,2.2],[2,-9,2],[6.5,-4.5,1.8],[-1,-4,1.4]]){circ(g,a,b,r);g.fill();}
        const py=-17-pl*3;g.fillStyle='#fff';g.strokeStyle='#d0285a';g.lineWidth=1.5;rr(g,-1.8,py-5,3.6,10,1.2);g.fill();g.stroke();rr(g,-5,py-1.8,10,3.6,1.2);g.fill();g.stroke();}
      else{g.rotate(Math.PI/4);g.shadowColor='#6dff8a';g.shadowBlur=14;g.fillStyle='#3ad15a';g.fillRect(-9,-9,18,18);g.shadowBlur=0;g.fillStyle='#a6ffb8';g.fillRect(-9,-9,18,6);
        g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3.5;g.strokeRect(-10,-10,20,20);g.strokeStyle='#0d4a1a';g.lineWidth=2;g.strokeRect(-9,-9,18,18);}
      g.restore();}
    // Bomben-Schatten
    for(const l of v.lobs){const c=l.kind==='seed'?'rgba(90,255,130,.22)':l.kind==='lava'?'rgba(255,120,40,.25)':l.kind==='smokebomb'?'rgba(170,175,190,.28)':l.kind==='cactus'?'rgba(80,200,80,.24)':l.kind==='hat'?'rgba(200,110,255,.26)':'rgba(255,50,50,.2)';
      if(l.kind==='rock'||l.kind==='ember'){this.danger(g,l.x1,l.y1,l.rad,l.k,time);continue;}   // Steinhagel: füllt sich wie die Warnflächen des Bosses
      g.fillStyle=c;circ(g,l.x1,l.y1,l.rad*(.55+.45*l.k));g.fill();g.strokeStyle=c.replace(/[\d.]+\)$/,'.6)');g.lineWidth=2;circ(g,l.x1,l.y1,l.rad);g.stroke();}
    // Zielhilfe
    if(aim&&me&&me.alive)this.drawAim(g,me,aim);
    // Reihenweise: Wände, Kisten, Figuren, Türme
    if(gl)this.world3d(gl,v,me,fx,cam,sx,sy,time,W,H,vis);for(const u of vis)if(u.dig)this.drawMound(g,u,me,time,fx);   // unter der Erde: Die Mauern liegen darüber
    const rows=new Map();for(const u of vis){const r=Math.floor(u.y/T);if(!rows.has(r))rows.set(r,[]);rows.get(r).push(u);}
    const trows=new Map();for(const t of v.turrets){const r=Math.floor(t.y/T);if(!trows.has(r))trows.set(r,[]);trows.get(r).push(t);}
    for(let y=vy0;y<=vy1+1;y++){
      if(gl&&y<=vy1)this.cut(g,v,y,vx0,vx1,cam,time,fx);
      else if(y<=vy1)for(let x=vx0;x<=vx1;x++){const t=v.map[y*v.MW+x],px=x*T,py=y*T;
        if(t===1){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(px+6,py+8,T,T);g.drawImage(this.wall,px,py-14);}
        else if(t===4){g.fillStyle='rgba(0,0,0,.2)';g.fillRect(px+6,py+8,T-6,T-6);g.drawImage(this.box,px,py-9);
          const hp=v.boxHp?v.boxHp.get(y*v.MW+x):3200;if(hp<3200){g.fillStyle='#000';g.fillRect(px+6,py-16,T-12,6);g.fillStyle='#ffb02e';g.fillRect(px+7,py-15,(T-14)*hp/3200,4);}}
        else if(t===5){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(px+8,py+8,T-10,T-4);g.drawImage(this.cactus,px,py-12);}
        else if(t===TI.keg){g.fillStyle='rgba(0,0,0,.24)';ell(g,px+T/2+4,py+T-7,22,10);g.fill();const f=fx.fuses.find(q=>q.life>0&&Math.abs(q.x-px-T/2)<2&&Math.abs(q.y-py-T/2)<2);if(!f){g.drawImage(this.keg,px,py-16);continue;}
          const k=1-f.life/f.max,s=1+.12*k;g.save();g.translate(px+T/2+Math.sin(time*75)*2.4*k,py+T-4);g.scale(s,s);g.drawImage(this.keg,-T/2,-T-12);
          if(Math.sin(time*(26+40*k))>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(this.keg,-T/2,-T-12);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
          g.fillStyle='#fff3a0';star(g,9,-T-6,7+Math.random()*5);g.fill();g.restore();if(Math.random()<.6)fx.add({x:px+T/2+9,y:py-12,vx:(Math.random()-.5)*140,vy:-60-Math.random()*70,life:.3,max:.3,color:Math.random()<.5?'#ffd25a':'#ff8a2f',size:4});}}
      const ts=trows.get(y);if(ts)for(const t of ts)this.drawTurret(g,t,me,time);
      const us=rows.get(y);if(us){us.sort((a,b)=>a.y-b.y);for(const u of us)if(!u.air&&da(u)){if(gl)this.mirror(g,u,v,time);this.drawUnit(g,u,me,time);if(gl&&u.inBush)this.cutBush(g,gl.busch.filter(b=>Math.abs(b.x-u.x)<64&&Math.abs(b.y-u.y)<70),cam,u);}}
    }
    // Büsche (über den Figuren, unter den Geschossen: Kugeln soll man immer sehen). In der 3D-Welt macht das cut
    if(!gl)for(let y=vy0;y<=vy1;y++)for(let x=vx0;x<=vx1;x++){if(v.map[y*v.MW+x]!==2)continue;const px=x*T,py=y*T;
      g.globalAlpha=Math.min(.97,this.bushAlpha(px+T/2,py+T/2,v,me,vis));g.drawImage(this.bushes[(x*7+y*13)%3],px-BUSH_X,py-BUSH_Y);}
    g.globalAlpha=1;
    // Wirbelschlag: drei kreisende Schwünge um die Figur
    for(const sp of fx.spins){
      if(sp.net){const k=1-sp.life/sp.max,q=1-(1-Math.min(1,k*2.4))**3;g.save();g.globalAlpha=clamp((1-k)*2.2,0,1);g.translate(sp.x,sp.y);g.rotate(.2-k*.2);mesh(g,sp.r*q,'rgba(20,40,60,.55)',5.5);mesh(g,sp.r*q,'#f2fbff',2.4);for(let i=0;i<8;i++){const a=i/8*TAU;circ(g,Math.cos(a)*sp.r*q,Math.sin(a)*sp.r*q,5);g.fillStyle='#ffcf33';g.fill();g.strokeStyle='#5a3a00';g.lineWidth=2;g.stroke();}g.restore();continue;}   // Fischernetz
      if(sp.a!==undefined){const k=1-sp.life/.24,e=Math.min(1,k*1.7),a1=sp.a-1.08+2.16*e,a0=Math.max(sp.a-1.08,a1-1.5*(1-k*.7)),R=sp.r*.78;g.lineCap='butt';g.globalAlpha=1-k*k;   // Schaufelschlag
        for(const[w,c]of[[34,'rgba(255,255,255,.28)'],[17,'rgba(240,246,255,.85)']]){g.strokeStyle=c;g.lineWidth=w*(1-.45*k);g.beginPath();g.arc(sp.x,sp.y-2,R,a0,a1);g.stroke();}g.globalAlpha=1;continue;}
      const k=1-sp.life/.3;g.lineCap='round';
      for(let i=0;i<3;i++){const a0=k*TAU*1.5+i*TAU/3;g.strokeStyle=`rgba(225,240,255,${.85*(1-k)})`;g.lineWidth=9*(1-k)+2;g.beginPath();g.arc(sp.x,sp.y-2,sp.r*.82,a0,a0+1.5);g.stroke();}}
    // Besiegte Figuren: steigen als Geist mit X-Augen auf und verblassen
    for(const h of fx.ghosts){const k=1-h.life/h.max;if(h.boo){const q=1-(1-k)**3,s=1+5.4*q;g.save();g.globalAlpha=(AC.soft?.3:.55)*(1-k);g.translate(h.x,h.y-26*q);g.scale(s,s);drawBrawler(g,'buh',h.a,0,{t:time,skin:h.sk,mv:0,atk:1,noBlink:1,noWeapon:1,lg:h.lg||(h.lg={}),iv:.05});g.restore();continue;}if(h.echo){g.save();g.globalAlpha=.55*(1-k);g.translate(h.x,h.y);drawBrawler(g,h.t,h.a,0,{t:time,skin:h.sk,mv:0,noBlink:1,lg:h.lg||(h.lg={}),iv:.2});g.restore();continue;}g.save();g.globalAlpha=clamp((1-k)*1.6,0,1)*.85;g.translate(h.x,h.y-k*60);
      const s=(1-k*.3)*(h.sz||1);g.rotate(Math.sin(k*10)*.22);g.scale(s*(1+Math.sin(k*18)*.05),s);
      drawBrawler(g,h.t,h.a,0,{t:time,skin:h.sk,dead:1,flash:k<.1&&!AC.soft,mv:0,lg:h.lg||(h.lg={}),iv:.05});
      g.strokeStyle='#fff6b0';g.lineWidth=3;ell(g,0,koerper(h.t,h.sk)?-53:-40,11,4);g.stroke();g.restore();}
    g.globalAlpha=1;
    if(fx.fall&&fx.fall.age<1.05){const f=fx.fall,k=f.age/1.05;g.save();g.translate(f.x+Math.sin(time*66)*(2+5*k),f.y);g.fillStyle='rgba(0,0,0,.28)';ell(g,0,51,66,24);g.fill();g.translate(0,48);g.scale(1+.12*k,1-.34*k*k);g.translate(0,-48);
      drawBrawler(g,'groll',f.a,0,{t:time,dead:1,flash:f.age%.36<.09&&!AC.soft,boss:{st:'walk',t:0,dur:1,ph:f.ph}});g.restore();}
    // Geschosse
    for(const p of fx.ropes)if(p.a.alive&&p.b.alive)rope(g,p.a.x,p.a.y-2,p.b.x,p.b.y-2);
    for(const b of v.bullets)this.drawBullet(g,b,me,time);
    for(const l of v.lobs){if(l.kind==='ember'){const q=1-l.k;ember(g,l.x1+q*170,l.y1-q*540,14,time+l.x1);if(!AC.lowFx&&Math.random()<.35)fx.add({x:l.x1+q*170,y:l.y1-q*540,vx:30,vy:-60,life:.35,max:.35,color:'#ffb02e',size:4});continue;}
      const H=l.kind==='mega'?190:l.kind==='rocket'?170:l.kind==='rock'?330:120,x=l.x0+(l.x1-l.x0)*l.k,y=l.y0+(l.y1-l.y0)*l.k-Math.sin(l.k*Math.PI)*H;
      g.fillStyle='rgba(0,0,0,.2)';ell(g,l.x0+(l.x1-l.x0)*l.k,l.y0+(l.y1-l.y0)*l.k,10,4);g.fill();
      if(l.kind==='seed'){g.fillStyle='#4cc45a';ell(g,x,y,9,12);g.fill();g.fillStyle='#ff8fd0';circ(g,x,y-10,5);g.fill();}
      else if(l.kind==='smokebomb'){g.save();g.translate(x,y);g.rotate(l.k*9);g.fillStyle='#6b4fa0';rr(g,-7,-9,14,18,5);g.fill();g.fillStyle='#ffd23a';g.fillRect(-7,-2,14,4);g.restore();
        if(Math.random()<.5)fx.add({x,y,vx:0,vy:-20,life:.5,max:.5,color:'rgba(220,222,230,.5)',size:6,smoke:1});}
      else if(l.kind==='rocket'){const a=Math.atan2((l.y1-l.y0)-Math.cos(l.k*Math.PI)*Math.PI*H,l.x1-l.x0);g.save();g.translate(x,y);g.rotate(a);
        g.fillStyle='rgba(255,170,60,.8)';g.beginPath();g.moveTo(-9,-3);g.lineTo(-17-Math.random()*6,0);g.lineTo(-9,3);g.closePath();g.fill();
        g.fillStyle='#e9edf2';rr(g,-10,-4,18,8,4);g.fill();g.fillStyle='#e8402f';g.beginPath();g.moveTo(6,-4);g.lineTo(13,0);g.lineTo(6,4);g.closePath();g.fill();g.restore();}
      else if(l.kind==='rock'){g.save();g.translate(x,y);g.rotate(l.k*7+l.x1);g.scale(.95,.95);poly(g,FIST);g.fillStyle='#8a95b2';g.fill();g.strokeStyle='#232838';g.lineWidth=4;g.stroke();g.fillStyle='rgba(255,255,255,.3)';ell(g,-5,-8,8,5);g.fill();g.restore();}
      else if(l.kind==='hat'){g.save();g.translate(x,y);g.rotate(l.k*10);g.scale(1.15,1.15);topHat(g);g.restore();if(Math.random()<.6)fx.add({x:x+(Math.random()-.5)*16,y:y+(Math.random()-.5)*16,vx:0,vy:20,life:.5,max:.5,color:Math.random()<.5?'#ffd23f':'#e2b0ff',size:4});}
      else if(l.kind==='cactus'){g.fillStyle='#4fb84a';ell(g,x,y,8,10);g.fill();g.strokeStyle='#1f5e1d';g.lineWidth=2;g.stroke();g.fillStyle='#ff6fae';circ(g,x,y-10,4);g.fill();}
      else if(l.kind==='lava'){g.fillStyle='#ff5a2f';g.shadowColor='#ffb02e';g.shadowBlur=12;circ(g,x,y,11);g.fill();g.shadowBlur=0;g.fillStyle='#ffe04a';circ(g,x-3,y-3,4);g.fill();}
      else{const r=l.kind==='mega'?17:10;g.fillStyle='#1e1e22';circ(g,x,y,r);g.fill();g.fillStyle='rgba(255,255,255,.3)';circ(g,x-r*.35,y-r*.35,r*.35);g.fill();
        g.fillStyle=blink(time,30)?'#ffcc33':'#ff5a2f';circ(g,x+r*.4,y-r-2,4);g.fill();}}
    for(const u of vis)if(u.air&&!u.dig&&da(u))this.drawUnit(g,u,me,time);   // Fliegende sind über Mauern und Büschen
    for(const z of v.zones)if(z.kind==='orbit'){const al=Math.min(1,z.f*6),R=z.r*.86;g.globalAlpha=al;   // Bumerang-Kreis von Kiwi
      for(let i=0;i<3;i++){const q=time*(AC.soft?5:7.5)+i*TAU/3;g.lineCap='round';g.strokeStyle='rgba(255,226,160,.5)';g.lineWidth=8;g.beginPath();g.arc(z.x,z.y,R,q-.8,q-.2);g.stroke();g.save();g.translate(z.x+Math.cos(q)*R,z.y+Math.sin(q)*R);g.rotate(time*(AC.soft?9:17));g.scale(1.3,1.3);boomerang(g,me&&z.team===me.team?'#1c3f86':COL.enemyEdge);g.restore();}g.globalAlpha=1;}
    // Rauchwolken (Junkie) liegen über den Figuren, bleiben aber durchsichtig
    for(const z of v.zones)if(z.kind==='smoke'){const al=Math.min(1,z.f*4);g.fillStyle=`rgba(228,231,238,${.24*al})`;
      for(let i=0;i<9;i++){const a=i*2.4+time*.25*(i%2?1:-1),r2=z.r*(.2+.6*((i*37)%10)/10);circ(g,z.x+Math.cos(a)*r2,z.y+Math.sin(a)*r2*.8,z.r*.33);g.fill();}}
    // Ball
    if(v.ball){const id=v.ballCarrierId(),c=id&&v.unitById(id);drawBall(g,v.ball,time,id,c?c._z:0);}
    if(v.guide&&v.guide.u&&v.guide.u.alive)this.drawMark(g,v.guide,time);
    if(v.ru&&v.ru.dark&&(!me||me.alive||v.teams))this.drawDark(g,v,me,vis,cam,W,H,sx,sy,fx);   // wer im Showdown nur noch zuschaut, sieht wieder alles
    // Balken über Figuren
    // Hinter der Anzeige oben in der Mitte (this.oben) wäre beides unlesbar. Namen, Balken und Texte verblassen davor (frei: 1 = ganz zu sehen, 0 = weg; x, y: Mitte und Oberkante, halb: halbe Breite), Sprechblasen rutschen darunter
    const hinter=(x,halb)=>{let h=0;for(const[w,u]of this.oben||[])if(u>h&&Math.abs(x-cam.x)*sc<w+halb*sc)h=u;return h;},   // wie weit die Anzeige an dieser Stelle herunterreicht
      frei=(x,y,halb)=>{const h=hinter(x,halb);return h?clamp(((y-cam.y)*sc+H/2-h+6)/16,0,1):1;};
    for(const u of vis)this.drawBars(g,u,me,time,v,frei);
    for(const u of vis)if(u._emo!==undefined)this.drawBubble(g,u,cam.y+(hinter(u.x,57)-H/2)/sc+8);
    for(const t of v.turrets){const r=this.rel({id:-1,team:t.team},me),w=40;g.globalAlpha=frei(t.x,t.y-40,w/2);g.fillStyle='#000';g.fillRect(t.x-w/2-1,t.y-40,w+2,7);g.fillStyle=r==='enemy'?COL.enemy:COL.ally;g.fillRect(t.x-w/2,t.y-39,w*clamp(t.hp/t.maxHp,0,1),5);g.globalAlpha=1;}
    // Gas
    if(v.mode==='showdown'){const s=v.safeHalf(),c=v.MW*T/2;
      if(s<c-1){const nebel=gl&&gl.lev>1;g.fillStyle=nebel?'rgba(60,210,90,.2)':'rgba(70,215,90,.42)';   // nebel: dicker Nebel aus der 3D-Welt, ab Stufe 2g.beginPath();g.rect(-600,-600,v.MW*T+1200,v.MH*T+1200);g.rect(c-s,c-s,2*s,2*s);g.fill('evenodd');
        g.strokeStyle='rgba(170,255,170,.9)';g.lineWidth=4;g.strokeRect(c-s,c-s,2*s,2*s);
        if(!nebel)for(let i=0;i<46;i++){const a=i*2.39+time*.15,r=s+30+((i*53)%260);const x=c+Math.cos(a)*r*1.15,y=c+Math.sin(a)*r*1.15;
          if(Math.abs(x-c)>s||Math.abs(y-c)>s){g.fillStyle='rgba(140,255,140,.16)';circ(g,x,y,26+(i%5)*7);g.fill();}}}}
    // Effekte
    for(const f of fx.flashes){g.fillStyle=`rgba(255,240,180,${f.life/.07*(AC.soft?.35:1)})`;circ(g,f.x,f.y,f.r);g.fill();}
    for(const z of fx.zaps){g.strokeStyle=AC.soft?`rgba(255,240,150,${z.life*2})`:`rgba(255,250,170,${z.life*4})`;g.lineWidth=z.wide?6:3;g.shadowColor='#fff27a';g.shadowBlur=AC.soft?0:10;g.beginPath();g.moveTo(z.x1,z.y1);
      const n=6,q=z.x1+z.y2+(AC.soft?0:Math.floor(z.life*9)*2.1),j=i=>Math.sin(q+i*2.4)*(AC.soft?8:11);for(let i=1;i<n;i++){g.lineTo(z.x1+(z.x2-z.x1)*i/n+j(i),z.y1+(z.y2-z.y1)*i/n+j(i+9));}g.lineTo(z.x2,z.y2);g.stroke();g.shadowBlur=0;}
    for(const r of fx.rings){const k=1-r.life/r.max;g.strokeStyle=r.c;g.globalAlpha=(1-k)*(AC.soft?.35:.55);g.lineWidth=(AC.soft?4:5.5)*(1-k)+2;circ(g,r.x,r.y,r.r*(.35+.65*k));g.stroke();}
    g.globalAlpha=1;
    for(const p of fx.parts){g.globalAlpha=clamp(p.life/p.max*1.5,0,1)*(AC.soft?.6:1);g.fillStyle=p.color;
      if(p.plus){g.fillRect(p.x-p.size/2,p.y-1.5,p.size,3);g.fillRect(p.x-1.5,p.y-p.size/2,3,p.size);}
      else if(p.smoke){circ(g,p.x,p.y,p.size);g.fill();}else g.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);}
    g.globalAlpha=1;g.textAlign='center';
    for(const t of fx.texts){const big=t.big,num=typeof t.txt==='number',base=big?28:num?(t.txt>=1000?24:20):22,pop=1+.55*t.pop*t.pop,a=clamp(t.life*2,0,1)*frei(t.x,t.y-base*.8,String(t.txt).length*base*.27);
      if(a<=0)continue;g.globalAlpha=a;
      g.save();g.translate(t.x,t.y);g.scale(pop,pop);g.font=base+'px "Lilita One",system-ui';
      g.lineWidth=5;g.strokeStyle='#000';g.strokeText(t.txt,0,0);g.fillStyle=t.color;g.fillText(t.txt,0,0);g.restore();}
    // Trefferrichtung: roter Bogen um die eigene Figur zeigt, woher der Schaden kam
    if(me&&me.alive)for(const h of fx.hurtDirs){g.globalAlpha=clamp(h.life*1.4,0,1)*.85;g.strokeStyle='#ff3b3b';g.lineWidth=7;g.lineCap='round';
      g.beginPath();g.arc(me.x,me.y-4,46,h.a-.45,h.a+.45);g.stroke();g.lineCap='butt';}
    g.globalAlpha=1;
    g.restore();
    if(fx.gateT>0){g.globalAlpha=fx.gateT/.3*(AC.soft?.1:.27);g.fillStyle='#ffd6f4';g.fillRect(0,0,W,H);g.globalAlpha=1;}   // Mondtor: kurzer Schimmer
  }

  /* Wie dicht ein Busch gezeichnet wird: Wo man selbst, ein Mitspieler oder der Boss steht, kann man hindurchsehen */
  bushAlpha(x,y,v,me,vis){
    if(me&&me.alive&&dist(x,y,me.x,me.y)<(me.inBush?170:70))return .42;
    const bo=v.boss&&v.boss.u.alive?v.boss.u:null;if(bo&&dist(x,y-14,bo.x,bo.y)<bo.r+38)return .5;   // der Boss ist größer als jeder Busch
    if(v.teams&&me)for(const u of vis)if(u.team===me.team&&u.inBush&&dist(x,y,u.x,u.y)<90)return .6;
    return 1;}

  /* ---------- 3D-Welt (gl.js) ----------
     Sie liegt auf einer eigenen Fläche unter dieser hier. Alles, was sie beleuchten oder bewegen soll, bekommt sie von hier: Lichter, Schatten der Figuren, Gas, wie durchsichtig die Büsche sind */
  world3d(gl,v,me,fx,cam,sx,sy,time,W,H,vis){
    const L=[],add=(x,y,z,r,c,k,kern)=>{const q=licht(c);L.push([x,y,z,r,q[0]*k,q[1]*k,q[2]*k,kern]);},so=AC.soft?.5:1;
    for(const b of v.bullets){const s=SCHEIN[b.style];if(s)add(b.x,b.y,12,s[2]||78,s[0],s[1],(s[2]||78)*.42);}
    for(const l of v.lobs){const c=l.kind==='lava'||l.kind==='ember'||l.kind==='rocket'?'#ff7a1f':l.kind==='seed'?'#5dff80':l.kind==='hat'?'#c46cff':'';if(c)add(l.x0+(l.x1-l.x0)*l.k,l.y0+(l.y1-l.y0)*l.k,20,95,c,1.1,34);}
    for(const f of fx.flashes)add(f.x,f.y,14,f.r*3.4,'#ffc46a',2.4*clamp(f.life/.07,0,1)*so*f.k,f.r*1.5);
    for(const z of fx.zaps)add((z.x1+z.x2)/2,(z.y1+z.y2)/2,16,130,'#ffee66',1.6*clamp(z.life*4,0,1)*so*z.k,50);
    for(const z of v.zones){const s=ZSCHEIN[z.kind];if(s)add(z.x,z.y,8,z.r*1.5,s[0],s[1]*Math.min(1,z.f*4),0);}
    for(const p of v.pickups)add(p.x,p.y,10,64,p.kind==='gem'?'#a04cff':p.kind==='heal'?'#ff4f86':'#3dff6e',.75+.2*Math.sin(time*5+p.y*.1),30);
    if(v.sp&&v.sp.k==='gate')v.sp.list.forEach((p,i)=>{const o=v.spotOpen(i);add(p.x,p.y,14,110,GATEC[p.c][0],o?1.1:.3,o?46:0);});
    if(v.sp&&v.sp.k==='jump')for(const p of v.sp.list)add(p.x,p.y,10,60,PADC,.35,0);
    for(const f of fx.fuses)if(f.life>0)add(f.x+6,f.y-6,30,120,'#ff8a2f',1+.5*Math.sin(time*37)*so,30);
    if(v.hold&&v.hold.own>=0)add(v.hold.x,v.hold.y,6,v.hold.r*1.35,me&&v.hold.own!==me.team?COL.enemy:COL.ally,.55,0);
    if(v.mode==='gems')add(v.MW*T/2,v.MH*T/2,8,130,'#8a3cff',.8+.15*Math.sin(time*2),44);
    const feet=[],push=[];for(const u of vis){if(u.dig)continue;const q=(u.r||20)/20*(u._sz||1);feet.push([u.x,u.y+12,30*q]);if(!u.air)push.push([u.x,u.y+4,2300*q,.95]);if(u.burning)add(u.x,u.y,16,90,'#ff7a1f',.9,0);}
    for(const t of v.turrets)feet.push([t.x,t.y+10,28]);if(v.ball)feet.push([v.ball.x,v.ball.y+6,17]);
    if(me)push.sort((a,b)=>dist(a[0],a[1],me.x,me.y)-dist(b[0],b[1],me.x,me.y));
    const k=me&&me.maxHp?me.hp/me.maxHp:1,low=!me?0:!me.alive?(v.teams?.55:0):k<.3?(.3-k)/.3*.8:0;this._low+=(low-this._low)*.07;
    const h=v.mode==='showdown'?v.safeHalf():1e9,c=v.MW*T/2;
    gl.frame({W,H,dpr:this.dpr>1?this.dpr:Math.min(2,window.devicePixelRatio||1),cam,sx,sy,time,lights:L,feet,push,gas:h<c-1?[c,c,h]:null,low:this._low,fade:b=>this.bushAlpha(b.x,b.y,v,me,vis)});
  }
  /* Was in der 3D-Welt weiter vorn steht als das bisher Gezeichnete, wird an seinem Umriss herausgeschnitten: Mauern, Kisten, Fässer, Kakteen und Büsche einer Reihe */
  cut(g,v,y,x0,x1,cam,time,fx){
    const m=v.map,MW=v.MW,gl=this.gl;g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.beginPath();let n=0;
    for(let x=x0;x<=x1;x++){const t=m[y*MW+x],px=x*T,py=y*T;
      if(t===1){let e=x;while(e<x1&&m[y*MW+e+1]===1)e++;block(g,px,py,(e+1)*T,py+T,17,cam);x=e;n++;}
      else if(t===4){block(g,px+4,py+4,px+T-4,py+T-3.5,25,cam);n++;}
      else if(t===TI.keg){pipe(g,px+T/2,py+T/2,19,15,33,cam);n++;}
      else if(t===5){for(const[a,b,r,h]of KAKTUS)pipe(g,px+T/2+a,py+T/2+b,r,r*.55,h*.93,cam);n++;}}
    if(n)g.fill();g.restore();
    const bs=gl.busch.filter(b=>b.ty===y&&b.tx>=x0-1&&b.tx<=x1+1);if(bs.length)this.cutBush(g,bs,cam);
    for(let x=x0;x<=x1;x++){const t=m[y*MW+x],px=x*T,py=y*T;   // Lebensbalken der Kisten, Funken am brennenden Fass
      if(t===4){const hp=v.boxHp?v.boxHp.get(y*MW+x):3200;if(hp<3200){g.fillStyle='#000';g.fillRect(px+6,py-20,T-12,6);g.fillStyle='#ffb02e';g.fillRect(px+7,py-19,(T-14)*hp/3200,4);}}
      else if(t===TI.keg){const f=fx.fuses.find(q=>q.life>0&&Math.abs(q.x-px-T/2)<2&&Math.abs(q.y-py-T/2)<2);if(!f)continue;const k=1-f.life/f.max;
        g.globalCompositeOperation='lighter';g.globalAlpha=(AC.soft?.12:.2)+(AC.soft?.1:.3)*k*(.5+.5*Math.sin(time*(26+40*k)));g.fillStyle='#ff5a2f';g.beginPath();pipe(g,px+T/2,py+T/2,19,15,33,cam);g.fill();g.globalCompositeOperation='source-over';g.globalAlpha=1;
        g.fillStyle='#fff3a0';star(g,px+T/2+5,py-9,7+Math.random()*5);g.fill();if(Math.random()<.6)fx.add({x:px+T/2+5,y:py-12,vx:(Math.random()-.5)*140,vy:-60-Math.random()*70,life:.3,max:.3,color:Math.random()<.5?'#ffd25a':'#ff8a2f',size:4});}}
  }
  /* u: nur an dieser Figur, sie steht im Busch */
  cutBush(g,list,cam,u){
    if(!list.length)return;g.save();if(u){g.beginPath();g.rect(u.x-60,u.y-90,120,130);g.clip();}g.globalCompositeOperation='destination-out';g.fillStyle='#000';
    const by=new Map();for(const b of list){const f=Math.round(b.f*20)/20;if(!by.has(f))by.set(f,[]);by.get(f).push(b);}
    for(const[f,l]of by){g.globalAlpha=f;g.beginPath();for(const b of l)for(const[x,y,z,r]of b.m.blobs){const h=z*.72+r*.3,p=AC.GL.lift(b.x+x,b.y+y,h,cam),q=r*1.06/(1-h/AC.GL.D);g.moveTo(p[0]+q,p[1]);g.arc(p[0],p[1],q,0,TAU);}g.fill();}
    g.restore();
  }
  /* Spiegelbild einer Figur in Wasser und Eis unter ihr */
  mirror(g,u,v,time){
    const y0=u.y+17,nass=(x,y)=>{const t=v.map[Math.floor(y/T)*v.MW+Math.floor(x/T)];return t===3&&!this.th.lava||t===TI.ice||!!(v.ru&&v.ru.ice&&t!==2&&t!==1);};
    if(u.dig||u.npc||!(nass(u.x,y0+6)||nass(u.x,y0+44)))return;const x0=Math.floor((u.x-30)/T),x1=Math.floor((u.x+30)/T),a=Math.floor(y0/T);
    g.save();g.beginPath();for(let y=a;y<=a+1;y++)for(let x=x0;x<=x1;x++)if(nass(x*T+T/2,y*T+T/2))g.rect(x*T,y*T,T,T);g.clip();
    g.globalAlpha=(u.invis?.1:.26)*(u.inBush?.5:1);g.translate(u.x+Math.sin(time*2.1+u.x*.02)*1.2,y0*2-u.y+(u._z||0)-2);g.scale(u._sz||1,-(u._sz||1));drawBrawler(g,u.type,u.ang,u.walk,{skin:u.skin,t:time+u.id*1.37,mv:0,hen:u.hen,noBlink:1,lg:u._lg||(u._lg={}),alt:1});g.restore();
  }

  /* Spaßregel „Im Dunkeln“: Nur um die eigene Figur und ihr Team ist es hell. Kleine Lichter gibt es für alles, was man trotzdem sehen muss: Ball, Zone, Mine, Items, Kugeln, Warnkreise und wer gerade schießt.
     Gerechnet wird auf einer kleinen Fläche (ein Fünftel so fein), die weich vergrößert wird. So kostet es fast nichts */
  drawDark(g,v,me,vis,cam,W,H,sx,sy,fx){
    const F=5,w=Math.max(1,Math.ceil(W/F)),h=Math.max(1,Math.ceil(H/F)),s=cam.scale,c=this.dk&&this.dk.width===w&&this.dk.height===h?this.dk:(this.dk=mkCanvas(w,h)),d=c.getContext('2d'),L=this.lamp||(this.lamp=lamp()),C=v.MW*T/2,M=v.MH*T/2;
    const at=(x,y,r,a=1)=>{const X=((x-cam.x)*s+W/2+sx)/F,Y=((y-cam.y)*s+H/2+sy)/F,R=r*s/F;if(X<-R||Y<-R||X>w+R||Y>h+R)return;d.globalAlpha=a;d.drawImage(L,X-R,Y-R,2*R,2*R);};
    d.globalAlpha=1;d.globalCompositeOperation='copy';d.fillStyle='rgba(7,6,30,.9)';d.fillRect(0,0,w,h);d.globalCompositeOperation='destination-out';
    for(const u of vis)if(me&&u.team===me.team||u===me)at(u.x,u.y,v.ru.dark*1.25);else at(u.x,u.y,95,.85);
    if(v.ball)at(v.ball.x,v.ball.y,105);if(v.hold)at(v.hold.x,v.hold.y,v.hold.r*1.35,.7);if(v.mode==='gems')at(C,M,T*3,.5);if(v.mode==='ball')for(const y of[T*.4,v.MH*T-T*.4])at(C,y,T*4.4,.5);
    for(const p of v.pickups)at(p.x,p.y,56,.75);for(const b of v.bullets)at(b.x,b.y,52,.8);for(const l of v.lobs)at(l.x1,l.y1,l.rad*1.35,.7);for(const z of v.zones)at(z.x,z.y,z.r*1.3,.65);for(const t of v.turrets)at(t.x,t.y,75,.65);
    if(v.sp)for(const p of v.sp.list)at(p.x,p.y,62,.5);for(const f of fx.fuses)if(f.life>0)at(f.x,f.y,SPX.keg.r*1.3,.8);for(const f of fx.flashes)at(f.x,f.y,f.r*(AC.soft?1.6:2.6),.8);for(const o of fx.ghosts)at(o.x,o.y,80,clamp(o.life*2,0,.8));
    g.save();g.setTransform(this.dpr,0,0,this.dpr,0,0);g.imageSmoothingEnabled=true;g.drawImage(c,0,0,w*F,h*F);g.restore();
  }

  drawUnit(g,u,me,time){
    const r=this.rel(u,me),big=u.npc===2,nz=now(),RS=!u.npc&&this.v.ru?this.v.ru.size:1,zz=(u.big?MORPH.big.size:u.tiny?MORPH.tiny.size:1)*RS;   // RS: Spaßregeln Riesen und Winzlinge
    u._sz=u._sz===undefined?RS:u._sz+(zz-u._sz)*Math.min(1,(nz-(u._szT||nz))*9);u._szT=nz;if(Math.abs(u._sz-zz)<.004)u._sz=zz;   // Riesentrank und Schrumpfpulver: wächst und schrumpft weich
    const sz=u._sz,q=(u.r||20)/20*sz,q1=q/RS;   // q: Größe im Vergleich zu einem Brawler
    g.save();g.translate(u.x,u.y);
    const z=u._z||0,fl=z/SPX.jump.h;   // fl: 0 am Boden, 1 ganz oben. Schatten und Kreis bleiben unten
    g.fillStyle='rgba(0,0,0,.28)';ell(g,0,17*q,22*q*(1-.35*fl),8*q*(1-.35*fl));g.fill();
    g.strokeStyle=COL[r];g.lineWidth=big?5:3.5;g.globalAlpha=.85;ell(g,0,17*q,24*q,10*q);g.stroke();g.globalAlpha=1;if(z){g.translate(0,-z);const e=1+.16*fl;g.scale(e,e);}
    let alpha=1;if(u.inBush)alpha=r==='enemy'?.7:.55;if(u.invis)alpha=r==='enemy'?.45:.38;if(u.ghost)alpha=.5;
    g.globalAlpha=alpha;
    // Nur Grafik: Rückstoß beim Schießen, Stauchen und Wegdrücken bei Treffern (Kollision bleibt unverändert)
    const nt=now(),kk=u._kickT?clamp(1-(nt-u._kickT)/.12,0,1):0,hk=u._hitT?clamp(1-(nt-u._hitT)/.22,0,1):0;
    if(u.walk!==u._lw){u._lw=u.walk;u._mvT=nt;}
    const mv=clamp(1-(nt-(u._mvT||-9)-.08)/.15,0,1);
    const hurt=u._hitT?clamp(1-(nt-u._hitT)/.35,0,1):0,atk=u._kickT?clamp(1-(nt-u._kickT)/.25,0,1):0;
    // Auftauchen (Spielstart, Wiederbelebung): kurz aus dem Boden federn
    if(u._spawnT===undefined)u._spawnT=(this.v.time||0)<1.5?nt:-9;
    const sp=clamp((nt-u._spawnT)/.38,0,1);
    // Beine laufen dorthin, wohin sie sich bewegt, auch wenn sie woandershin zielt. iv: so oft wird sie neu gemalt, im Kampf und beim Laufen öfter als im Stand, die eigene öfter als die anderen, auf schwachen Geräten seltener
    const neu=koerper(u.type,u.skin),dt=Math.min(.1,nz-(u._gaT||nz)),vx=u.vx||0,vy=u.vy||0;u._gaT=nz;
    if(Math.hypot(vx,vy)>40){const z=Math.atan2(vy,vx);u._ga=u._ga===undefined||mv<.1?z:u._ga+Math.atan2(Math.sin(z-u._ga),Math.cos(z-u._ga))*Math.min(1,dt*12);}
    const lg=u._lg||(u._lg={}),low=AC.lowFx,iv=atk>0||hurt>0?(low?.05:.033):mv<.05?(low?.15:.08):u===me?(low?.05:.033):low?.08:.05;
    g.save();
    if(sz!==1){g.translate(0,15);g.scale(sz,sz);g.translate(0,-15);}if(u.scared&&!AC.soft)g.translate(Math.sin(time*62)*1.7,0);if(u.ghost)g.translate(0,-4+Math.sin(time*5)*3);
    if(sp<1&&!big){const e=1+2.70158*Math.pow(sp-1,3)+1.70158*Math.pow(sp-1,2);g.translate(0,15);g.scale(e,e);g.translate(0,-15);}
    if(big){if(hk>0)g.translate((u._hx||0)*2.5*hk*hk,(u._hy||0)*2.5*hk*hk);}   // den Boss bringt nichts aus der Ruhe
    else if(kk>0)g.translate(-Math.cos(u.ang)*5*kk,-Math.sin(u.ang)*5*kk);
    {const lk=u._landT&&!u.air?clamp(1-(nt-u._landT)/.24,0,1):0;if(lk>0){const a=Math.sin(lk*Math.PI)*.2;g.translate(0,15);g.scale(1+a,1-a);g.translate(0,-15);}}   // Landung federt nach
    if(big);else if(hk>0){const e=hk*hk;g.translate((u._hx||0)*6*e,(u._hy||0)*6*e);const sq=Math.sin(hk*Math.PI)*.14;g.translate(0,15);g.scale(1+sq,1-sq);g.translate(0,-15);}
    else if(kk>0){const sq=kk*.07;g.translate(0,15);g.scale(1-sq,1+sq);g.translate(0,-15);}
    if(u.air&&u.type==='mira'){g.save();g.translate(0,15);if(Math.cos(u.ang)>0)g.scale(-1.7,1.7);else g.scale(1.7,1.7);broom(g);g.restore();}   // Mira fliegt immer auf ihrem Besen
    drawBrawler(g,u.type,u.ang,u.walk,{skin:u.skin,kind:u.kind,boss:big?this.v.boss:null,slam:u._slamT?clamp(1-(nt-u._slamT)/.3,0,1):0,haste:u.haste,go:Math.hypot(u.vx||0,u.vy||0)>60,flash:u.flash>0&&!AC.soft,t:time+u.id*1.37,mv,hurt:u.scared?.8:hurt,atk,hen:u.hen,emo:u._emo!==undefined?AC.EMOTES[u._emo].face:'',ga:u._ga,lg,iv,ich:u===me});
    g.restore();
    if(u.dash&&!u.air&&!u.scared&&!u.stun&&!u.hen){g.save();g.globalAlpha=.35;g.translate(-Math.cos(u.ang)*18,-Math.sin(u.ang)*18);drawBrawler(g,u.type,u.ang,u.walk,{t:time,skin:u.skin,lg,alt:1});g.restore();}
    g.globalAlpha=1;if(RS!==1){g.translate(0,15);g.scale(RS,RS);g.translate(0,-15);}   // alles Weitere gehört an die Figur und wächst mit
    if(neu&&!u.hen){g.translate(0,-10);g.scale(1,1.14);}   // Schild, Eis, Sterne und Ringe sitzen um den ganzen Körper
    if(u.slow){g.strokeStyle='rgba(170,230,255,.9)';g.lineWidth=3;circ(g,0,-2,24*q1);g.stroke();}
    if(u.burning&&Math.random()<.5)this._fx&&this._fx.add({x:u.x+(Math.random()-.5)*24*q,y:u.y-10+(Math.random()-.5)*20*q,vx:0,vy:-60,life:.4,max:.4,color:Math.random()<.5?'#ffb02e':'#ff5a2f',size:5});
    if(u.invis){g.strokeStyle='rgba(210,200,255,.75)';g.lineWidth=2;g.setLineDash([4,6]);g.lineDashOffset=-time*30;circ(g,0,-2,25);g.stroke();g.setLineDash([]);}
    if(u.ghost){g.lineCap='round';for(let i=0;i<4;i++){const p=(time*.8+i/4)%1,x=Math.sin(i*2.4+time)*20;g.strokeStyle=`rgba(200,235,255,${.75*(1-p)})`;g.lineWidth=3;g.beginPath();g.moveTo(x,14-p*42);g.quadraticCurveTo(x+6*Math.sin(p*9+i),7-p*42,x,-p*42);g.stroke();}}   // Geisterform: Schleier steigen auf
    if(u.scared){g.fillStyle='#fff';g.strokeStyle='#5a3ab0';g.lineWidth=3;g.lineJoin='round';const y=-32-Math.abs(Math.sin(time*9))*4;for(const x of[-9,9]){poly(g,[[x-3.4,y-15],[x+3.4,y-15],[x+1.8,y-3],[x-1.8,y-3]]);g.stroke();g.fill();circ(g,x,y+1.6,2.6);g.stroke();g.fill();}}   // erschrocken
    if(u.haste){const hx=u.vx||u.svx||0,hy=u.vy||u.svy||0,hs=Math.hypot(hx,hy);
      if(hs>30){const dx=hx/hs,dy=hy/hs;g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2.5;g.lineCap='round';g.beginPath();
        for(const k of[-1,0,1]){const ox=-dy*k*11,oy=dx*k*11,ph=(time*4+k*.3)%1;g.moveTo(ox-dx*(22+ph*10),oy-dy*(22+ph*10));g.lineTo(ox-dx*(34+ph*16),oy-dy*(34+ph*16));}g.stroke();}}
    if(u.guard){g.strokeStyle=`rgba(255,210,63,${.65+.25*Math.sin(time*6)})`;g.fillStyle='rgba(255,210,63,.12)';g.lineWidth=3;g.beginPath();
      for(let k=0;k<6;k++){const q=k/6*TAU+time*.8;g.lineTo(Math.cos(q)*31,-3+Math.sin(q)*31);}g.closePath();g.fill();g.stroke();}
    if(u.trail&&!AC.lowFx&&Math.random()<.5)this._fx&&this._fx.add({x:u.x+(Math.random()-.5)*26,y:u.y+10,vx:(Math.random()-.5)*40,vy:-50,life:.4,max:.4,color:Math.random()<.5?'#ffb02e':'#ff5a2f',size:5});
    if(u.rub){const w=(AC.soft?.6:1.8)*Math.sin(time*9);g.fillStyle='rgba(255,111,190,.3)';g.strokeStyle='#ff8fd0';g.lineWidth=4;ell(g,0,-4,30+w,30-w);g.fill();g.stroke();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3;g.lineCap='round';g.beginPath();g.arc(0,-4,23,-2.7,-1.9);g.stroke();}   // Gummihaut
    if(u.ice){g.save();g.translate(0,-5);g.fillStyle='rgba(150,220,255,.4)';g.strokeStyle='#e9fbff';g.lineWidth=3;g.lineJoin='round';poly(g,[[-27,-22],[-13,-35],[17,-34],[28,-19],[27,19],[13,28],[-17,27],[-28,14]]);g.fill();g.stroke();   // Eisblock
      g.fillStyle='rgba(255,255,255,.42)';poly(g,[[-22,-19],[-12,-29],[-5,-29],[-19,-6]]);g.fill();poly(g,[[3,-30],[8,-30],[-14,8],[-18,3]]);g.fill();g.strokeStyle='rgba(90,170,225,.75)';g.lineWidth=2;g.beginPath();g.moveTo(28,-19);g.lineTo(13,-9);g.lineTo(13,28);g.moveTo(13,-9);g.lineTo(-13,-35);g.stroke();g.restore();}
    if(u.shield&&!u.ice){g.strokeStyle=`rgba(150,220,255,${.6+.3*Math.sin(time*8)})`;g.fillStyle='rgba(150,220,255,.15)';g.lineWidth=3;circ(g,0,-3,big?84:30*q1);g.fill();g.stroke();}
    if(u.stun&&!u.ice){g.fillStyle='#fff27a';const n=big?5:3;for(let i=0;i<n;i++){const a=time*(big?4:6)+i*TAU/n;g.save();if(big){g.translate(Math.cos(a)*50,-78+Math.sin(a)*13);g.scale(2.3,2.3);}else g.translate(Math.cos(a)*16,-30+Math.sin(a)*5);g.rotate(a);
      g.beginPath();for(let k=0;k<5;k++){const aa=k/5*TAU-Math.PI/2;g.lineTo(Math.cos(aa)*5,Math.sin(aa)*5);const ab=aa+Math.PI/5;g.lineTo(Math.cos(ab)*2,Math.sin(ab)*2);}g.closePath();g.fill();g.restore();}}
    g.restore();
  }
  /* Buddel gräbt sich unter der Erde durch: ein wandernder Erdhügel, von unten fliegen Klumpen */
  drawMound(g,u,me,time,fx){
    const w=Math.sin(time*26)*1.4;g.save();g.translate(u.x,u.y+8);g.strokeStyle=COL[this.rel(u,me)];g.lineWidth=3.5;g.globalAlpha=.85;ell(g,0,5,31,14);g.stroke();g.globalAlpha=1;
    for(const[x,y,a,b,c]of[[0,4,27,12,'#4a2e1a'],[-9,-1,14,9.5,'#6b4426'],[10,0+w,13,9,'#6b4426'],[0,-5-w*.6,15,11,'#8a5a34']]){g.fillStyle=c;g.strokeStyle='#2c1a0e';g.lineWidth=2.4;ell(g,x,y,a,b);g.stroke();g.fill();}
    g.fillStyle='#b07a45';for(const[x,y]of[[-5,-10],[6,-7],[-14,-3],[14,-2],[1,-3]]){circ(g,x,y+w*.4,2.3);g.fill();}g.restore();
    if(Math.random()<(AC.lowFx?.25:.6))fx.add({x:u.x+(Math.random()-.5)*34,y:u.y,vx:(Math.random()-.5)*150,vy:-90-Math.random()*90,life:.45,max:.45,color:Math.random()<.5?'#8a5a34':'#5a3a20',size:6,grav:460});
  }
  /* Besonderheiten, die flach am Boden liegen: Glitzern auf dem Eis, ziehender Wind, Sprungpilze mit Landestelle, Mondtore. Dazu die Gefahrenkreise brennender Fässer */
  drawSpecial(g,v,me,fx,time,x0,x1,y0,y1){
    const s=v.sp,k=s.k,low=AC.lowFx;
    if(k==='ice'){g.fillStyle='#fff';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(v.map[y*v.MW+x]!==TI.ice||(low&&(x+y)%2))continue;
      const h=(x*127+y*311)%97/97,p=Math.sin(time*1.7+h*TAU*3);if(p<.8)continue;const q=(p-.8)*5,a=x*T+8+h*32,b=y*T+8+((h*7)%1)*32;g.globalAlpha=q;g.beginPath();for(let i=0;i<8;i++){const r=(i%2?1.4:7.5)*(.5+.5*q),w=i/8*TAU;g.lineTo(a+Math.cos(w)*r,b+Math.sin(w)*r);}g.fill();}g.globalAlpha=1;}
    else if(k==='wind'){g.lineCap='round';g.strokeStyle='#fff';g.lineWidth=2.6;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=v.map[y*v.MW+x];if(t<TI.wind||(low&&(x+y)%2))continue;
        const w=AC.WIND_DIR[t-TI.wind],h=(x*53+y*97)%31/31,p=(time*1.5+h)%1,o=(h*5%1-.5)*34,L=11+8*h,cx=x*T+T/2+w[0]*(p-.5)*T*1.5-w[1]*o,cy=y*T+T/2+w[1]*(p-.5)*T*1.5+w[0]*o;
        g.globalAlpha=.75*Math.sin(p*Math.PI);g.beginPath();g.moveTo(cx-w[0]*L,cy-w[1]*L);g.lineTo(cx+w[0]*L,cy+w[1]*L);g.stroke();
        if(Math.random()<(low?.002:.007))fx.add({x:cx,y:cy,vx:w[0]*330+(Math.random()-.5)*60,vy:w[1]*330+(Math.random()-.5)*60,life:.9,max:.9,color:['#e07a2f','#c9452a','#f2b43a'][Math.floor(Math.random()*3)],size:6});}g.globalAlpha=1;g.lineCap='butt';}
    const seen=(x,y)=>x>x0*T-80&&x<x1*T+130&&y>y0*T-80&&y<y1*T+130,nt=now();
    if(k==='jump')for(const p of s.list)if(seen(p.lx,p.ly)&&v.spotOpen(s.list.indexOf(p))){   // Landestelle
      const on=me&&me.alive&&(dist(me.x,me.y,p.x,p.y)<150||me.air),q=.5+.5*Math.sin(time*5);g.globalAlpha=on?.95:.5;g.strokeStyle='#0a5f7c';g.lineWidth=6;ell(g,p.lx,p.ly+6,20,13);g.stroke();g.strokeStyle='#8ff0ff';g.lineWidth=3;g.setLineDash([9,6]);g.lineDashOffset=-time*14;g.stroke();g.setLineDash([]);
      g.fillStyle='#8ff0ff';ell(g,p.lx,p.ly+6,4+(on?2*q:0),2.8+(on?1.4*q:0));g.fill();g.globalAlpha=1;}
    s.list.forEach((p,i)=>{if(!seen(p.x,p.y))return;const open=v.spotOpen(i);
      if(k==='jump'){drawPad(g,p.x,p.y,Math.atan2(p.ly-p.y,p.lx-p.x),time,fx.pads[i]?clamp((nt-fx.pads[i])/.8,0,1)%1:0,!open);
        const d=me&&me.alive&&!me.air?dist(me.x,me.y,p.x,p.y):1e9;if(d<170&&open){g.globalAlpha=clamp((170-d)/60,0,1)*.9;for(let n=1;n<10;n++){const q=(n+time*2%1)/10,x=p.x+(p.lx-p.x)*q,y=p.y+(p.ly-p.y)*q+6*q-4*SPX.jump.h*q*(1-q);g.fillStyle='#0a5f7c';circ(g,x,y,5);g.fill();g.fillStyle='#fff';circ(g,x,y,3.4);g.fill();}g.globalAlpha=1;}}
      else drawGate(g,p.x,p.y,p.c,time,open,me&&me.spT>v.time?clamp((me.spT-v.time)/SPX.gate.cool,0,1):0);});
    for(const f of fx.fuses)if(f.life>0){const mine=me&&f.t===me.team;if(!mine)this.danger(g,f.x,f.y,SPX.keg.r,1-f.life/f.max,time);   // das eigene Fass tut einem nichts: nur ein dünner Kreis
      else{g.globalAlpha=.7;g.strokeStyle=COL.ally;g.lineWidth=4;g.setLineDash([14,10]);circ(g,f.x,f.y,SPX.keg.r);g.stroke();g.setLineDash([]);g.globalAlpha=1;}}
  }
  /* Karten-Baukasten (main.js, Abschnitt „Bauen“): Raster, Spiegelachsen, was frei bleibt und was das Spiel weglässt.
     b = {out:[[x,y,Feld]] gebaut, aber nicht im Spiel · hot:[x,y] Feld unter Maus oder Tasten · no: so viele Sekunden ist „Geht hier nicht“ her} */
  drawBuild(b,cam,time){
    const g=this.g,v=this.v,W=this.cv.width/this.dpr,H=this.cv.height/this.dpr,p=1/cam.scale,hell=this.th.lava||this.th.deco==='glow',X=v.MW*T,Y=v.MH*T,no=clamp(1-b.no/.8,0,1);
    g.save();g.setTransform(this.dpr,0,0,this.dpr,0,0);g.translate(W/2,H/2);g.scale(cam.scale,cam.scale);g.translate(-cam.x,-cam.y);
    g.lineWidth=p;g.strokeStyle=hell?'rgba(255,255,255,.14)':'rgba(24,12,60,.15)';g.beginPath();for(let x=1;x<v.MW;x++){g.moveTo(x*T,T);g.lineTo(x*T,Y-T);}for(let y=1;y<v.MH;y++){g.moveTo(T,y*T);g.lineTo(X-T,y*T);}g.stroke();
    for(const[x,y,w,h]of[[5,1,11,4],[5,28,11,4],[8,14,5,5]]){   // Startplätze und Mitte: Hier wird nicht gebaut
      g.save();g.beginPath();g.rect(x*T,y*T,w*T,h*T);g.clip();if(no){g.fillStyle=`rgba(255,50,60,${.42*no})`;g.fillRect(x*T,y*T,w*T,h*T);}
      g.strokeStyle=hell?'rgba(255,255,255,.2)':'rgba(24,12,60,.2)';g.lineWidth=1.6*p;g.beginPath();for(let i=-h;i<w;i+=.5){g.moveTo((x+i)*T,(y+h)*T);g.lineTo((x+i+h)*T,y*T);}g.stroke();g.restore();}
    if(v.mode==='zone')for(const x of AC.ZONE.spots){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2.2*p;g.setLineDash([7*p,6*p]);circ(g,(x+.5)*T,Y/2,AC.ZONE.r);g.stroke();g.setLineDash([]);}
    g.strokeStyle='#ffd23f';g.lineWidth=1.8*p;g.globalAlpha=.8;g.setLineDash([9*p,7*p]);g.beginPath();g.moveTo(X/2,0);g.lineTo(X/2,Y);g.moveTo(0,Y/2);g.lineTo(X,Y/2);g.stroke();g.setLineDash([]);g.globalAlpha=1;   // hier spiegelt sich die Karte
    for(const[x,y,t]of b.out){const c=t===1?this.th.wallTop:t===2?this.th.bush2:t===3?this.th.water:'#ffd23f';g.globalAlpha=.34;g.fillStyle=c;rr(g,x*T+3,y*T+3,T-6,T-6,9);g.fill();g.globalAlpha=1;g.strokeStyle='#fff';g.lineWidth=2*p;g.setLineDash([4*p,3.4*p]);g.stroke();g.setLineDash([]);}
    if(b.hot){const[x,y]=b.hot,a=v.MW-1-x,q=v.MH-1-y;for(const[m,n,i]of[[a,y,1],[x,q,1],[a,q,1],[x,y,0]]){if(i&&m===x&&n===y)continue;g.globalAlpha=i?.55:1;g.strokeStyle=INK;g.lineWidth=(i?3:5)*p;rr(g,m*T,n*T,T,T,7);g.stroke();g.strokeStyle='#fff';g.lineWidth=(i?1.4:2.4)*p;g.stroke();}g.globalAlpha=1;}
    g.restore();
  }
  /* Zonenkampf: Kreis in der Farbe des Teams, das ihn hält, mit Fahne. Am Rand zwei Fortschrittsbögen: das eigene Team füllt
     die rechte Hälfte, der Gegner die linke (beide von oben nach unten). Gestrichelt = hierhin wandert die Zone als Nächstes. */
  drawHold(g,h,me,time){
    const mt=me?me.team:0,col=h.own<0?'#ffffff':h.own===mt?COL.ally:COL.enemy,r=h.r,leave=h.next?.5+.5*Math.sin(time*9):1;
    g.save();g.translate(h.x,h.y);
    g.globalAlpha=(h.own<0?.12:.22)*(h.cont?AC.soft?.8:.75+.45*Math.sin(time*16):1)*(.6+.4*leave);g.fillStyle=col;circ(g,0,0,r);g.fill();
    // Wellen laufen nach außen, solange jemand die Zone hält
    if(h.own>=0&&!AC.lowFx)for(let k=0;k<2;k++){const q=(time*.45+k*.5)%1;g.globalAlpha=.4*(1-q);g.strokeStyle=col;g.lineWidth=4;circ(g,0,0,r*(.2+.8*q));g.stroke();}
    g.globalAlpha=.55;g.strokeStyle='#120a33';g.lineWidth=14;circ(g,0,0,r);g.stroke();
    g.globalAlpha=.5;g.strokeStyle='#ffffff';g.lineWidth=8;circ(g,0,0,r);g.stroke();
    g.globalAlpha=1;g.lineWidth=8;
    for(const[t,d,c]of[[mt,1,COL.ally],[1-mt,-1,COL.enemy]]){const k=h.p[t]/100;if(k<=0)continue;g.strokeStyle=c;g.beginPath();g.arc(0,0,r,-Math.PI/2,-Math.PI/2+d*Math.PI*k,d<0);g.stroke();}
    g.fillStyle='#fff';for(const y of[-r,r]){rr(g,-3,y-8,6,16,3);g.fill();}
    // Fahne in der Mitte
    g.fillStyle='rgba(0,0,0,.3)';ell(g,0,4,13,5);g.fill();g.strokeStyle='#4a3a2a';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(0,3);g.lineTo(0,-46);g.stroke();g.strokeStyle='#d9b98a';g.lineWidth=2.4;g.stroke();
    const w1=Math.sin(time*5)*3,w2=Math.sin(time*5+1.4)*4;g.fillStyle=h.own<0?'#e8ebf2':col;g.strokeStyle='#120a33';g.lineWidth=2;g.beginPath();g.moveTo(1,-46);g.quadraticCurveTo(13,-49+w1,30,-42+w2);g.lineTo(26,-32+w2);g.lineTo(30,-23+w2);g.quadraticCurveTo(13,-29+w1,1,-24);g.closePath();g.fill();g.stroke();
    g.restore();
    if(h.next){const p=.5+.5*Math.sin(time*7);g.save();g.translate(h.nx,h.ny);g.globalAlpha=.12+.1*p;g.fillStyle='#ffd23f';circ(g,0,0,r);g.fill();
      g.globalAlpha=.95;g.strokeStyle='#ffd23f';g.lineWidth=6;g.setLineDash([20,14]);g.lineDashOffset=-time*50;circ(g,0,0,r);g.stroke();g.setLineDash([]);
      g.font='46px "Lilita One",system-ui';g.textAlign='center';g.lineWidth=7;g.strokeStyle='#120a33';const n=Math.max(1,Math.ceil(h.left));g.strokeText(n,0,16);g.fillStyle='#ffd23f';g.fillText(n,0,16);g.restore();}
  }
  /* ---------- Bosskampf ---------- */
  /* Gefahr am Boden: Der Rand steht sofort, innen füllt sich der Kreis (k = 0 bis 1). Ist er voll, trifft der Angriff */
  danger(g,x,y,r,k,time){
    k=clamp(k,0,1);g.fillStyle=COL.enemy;g.globalAlpha=.17;circ(g,x,y,r);g.fill();g.globalAlpha=.3;circ(g,x,y,r*k);g.fill();
    g.globalAlpha=.55+.45*k;g.strokeStyle='#2a0a14';g.lineWidth=7;circ(g,x,y,r);g.stroke();g.strokeStyle=k>.75&&blink(time,40)?'#fff':COL.enemy;g.lineWidth=3.6;g.stroke();g.globalAlpha=1;
  }
  drawBossWarn(g,v,time){
    const B=v.boss,u=B.u,p=clamp(B.t/(B.dur||1),0,1),S=AC.solidMove;if(!u.alive)return;
    if(B.st==='stomp')this.danger(g,u.x,u.y,BOSS.stomp.r,p,time);
    else if(B.st==='charge'||B.st==='dash'){   // Streifen bis zur Mauer (dort warten Sterne: Er wird betäubt) oder bis zum Ende des Ansturms
      const C=BOSS.charge,cx=Math.cos(B.ang),cy=Math.sin(B.ang),w=C.w/2,f=B.st==='dash'?.45:1;let d=0,wall=false;
      while(d<C.len&&!wall){d+=12;for(const k of[-.8,-.4,0,.4,.8])if(S(v.tileAt(B.sx+cx*(d+u.r)-cy*k*u.r,B.sy+cy*(d+u.r)+cx*k*u.r))){wall=true;break;}}
      const L=d+u.r;g.save();g.translate(B.sx,B.sy);g.rotate(B.ang);g.fillStyle=COL.enemy;g.globalAlpha=.17*f;rr(g,0,-w,L,w*2,16);g.fill();if(f===1){g.globalAlpha=.28;rr(g,0,-w,Math.max(20,L*p),w*2,16);g.fill();}
      g.globalAlpha=(.55+.45*p)*f;rr(g,0,-w,L,w*2,16);g.strokeStyle='#2a0a14';g.lineWidth=7;g.stroke();g.strokeStyle=f===1&&p>.7&&blink(time,40)?'#fff':COL.enemy;g.lineWidth=3.6;g.stroke();
      g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.globalAlpha=.6*f;g.strokeStyle=COL.enemy;for(let x=u.r+24+time*150%72;x<L-26;x+=72){g.beginPath();g.moveTo(x-12,-22);g.lineTo(x+8,0);g.lineTo(x-12,22);g.stroke();}
      if(wall&&f===1){g.globalAlpha=.95;g.fillStyle='#ffe14d';g.strokeStyle='#5a3a00';g.lineWidth=2;for(const[i,y]of[[0,-30],[1,0],[2,30]]){g.save();g.translate(L-14,y);g.rotate(time*3+i);star(g,0,0,10+Math.sin(time*8+i)*1.6);g.fill();g.stroke();g.restore();}}
      g.restore();g.globalAlpha=1;}
    else if(B.st==='ring'){const C=BOSS.ring,n=B.cnt;g.lineCap='round';
      for(let i=0;i<n;i++){const a=B.ang+i/n*TAU,cx=Math.cos(a),cy=Math.sin(a),m=u.r+(C.len-u.r)*clamp(p*1.5,.15,1);let d=u.r;while(d<m&&!AC.solidShot(v.tileAt(u.x+cx*d,u.y+cy*d)))d+=20;
        g.beginPath();g.moveTo(u.x+cx*u.r,u.y+cy*u.r);g.lineTo(u.x+cx*d,u.y+cy*d);g.globalAlpha=.16+.12*p;g.strokeStyle='#c98cff';g.lineWidth=26;g.stroke();g.globalAlpha=.5+.5*p;g.strokeStyle='#f0dcff';g.lineWidth=2.5;g.setLineDash([12,10]);g.lineDashOffset=-time*120;g.stroke();g.setLineDash([]);}
      g.globalAlpha=1;g.lineCap='butt';}
  }
  /* Besiegte Mitspieler liegen im grünen Kreis. Wer darin steht, füllt den Ring und holt sie zurück */
  drawDown(g,u,v,me,time){
    const R=BOSS.revR,k=clamp(u.rev||0,0,1),pl=.5+.5*Math.sin(time*4),c='#7dffa0',own=me&&u.id===me.id;
    g.fillStyle=c;g.globalAlpha=.1+.07*pl;circ(g,u.x,u.y,R);g.fill();g.globalAlpha=.85;g.strokeStyle=c;g.lineWidth=4;g.setLineDash([14,11]);g.lineDashOffset=-time*22;circ(g,u.x,u.y,R);g.stroke();g.setLineDash([]);
    if(k>0){g.globalAlpha=1;g.strokeStyle='#0c3a1c';g.lineWidth=13;g.beginPath();g.arc(u.x,u.y,R,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();g.strokeStyle=c;g.lineWidth=8;g.stroke();}
    g.globalAlpha=.8;g.save();g.translate(u.x,u.y+4);g.fillStyle='rgba(0,0,0,.25)';ell(g,0,12,26,8);g.fill();g.rotate(-1.3);drawBrawler(g,u.type,.6,0,{t:time,skin:u.skin,dead:1,mv:0,noWeapon:1,lg:u._ld||(u._ld={}),iv:.08});g.restore();
    const y=u.y-44-pl*5;g.globalAlpha=1;g.fillStyle='#fff';g.strokeStyle='#0c5a2a';g.lineWidth=3;rr(g,u.x-4,y-13,8,26,2.5);g.stroke();rr(g,u.x-13,y-4,26,8,2.5);g.stroke();g.fill();rr(g,u.x-4,y-13,8,26,2.5);g.fill();
    g.font='15px "Lilita One",system-ui';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000';const n=own?'Du':u.name;g.strokeText(n,u.x,u.y+R-8);g.fillStyle=own?'#ffe14d':'#c9ffd6';g.fillText(n,u.x,u.y+R-8);
  }
  /* Einführung: gelber Kreis am Boden (x,y,r) oder hüpfender Pfeil über einer Figur (u) */
  drawMark(g,m,time){
    const x=m.u?m.u.x:m.x,y=m.u?m.u.y:m.y,p=.5+.5*Math.sin(time*5);
    if(!m.u){g.globalAlpha=.16+.12*p;g.fillStyle='#ffd23f';circ(g,x,y,m.r);g.fill();
      for(let k=0;k<2;k++){const q=(time*.6+k*.5)%1;g.globalAlpha=.7*(1-q);g.strokeStyle='#ffd23f';g.lineWidth=4;circ(g,x,y,m.r*(.25+.75*q));g.stroke();}
      g.globalAlpha=1;g.strokeStyle='#120a33';g.lineWidth=9;circ(g,x,y,m.r);g.stroke();g.strokeStyle='#ffd23f';g.lineWidth=5;g.setLineDash([18,12]);g.lineDashOffset=-time*40;g.stroke();g.setLineDash([]);}
    const h=y-(m.u?84:12)-Math.abs(Math.sin(time*4))*14;
    g.fillStyle='#ffd23f';g.strokeStyle='#120a33';g.lineWidth=5;g.lineJoin='round';g.beginPath();g.moveTo(x,h);g.lineTo(x-19,h-22);g.lineTo(x-8,h-22);g.lineTo(x-8,h-42);g.lineTo(x+8,h-42);g.lineTo(x+8,h-22);g.lineTo(x+19,h-22);g.closePath();g.stroke();g.fill();
  }
  drawTurret(g,t,me,time){
    const r=this.rel({id:-1,team:t.team},me);
    g.save();g.translate(t.x,t.y);g.fillStyle='rgba(0,0,0,.25)';ell(g,0,14,20,7);g.fill();
    g.strokeStyle=COL[r==='me'?'ally':r];g.lineWidth=3;ell(g,0,14,22,9);g.stroke();
    g.fillStyle='#454e60';rr(g,-16,-4,32,18,5);g.fill();g.fillStyle='#aab4c6';circ(g,0,-4,13);g.fill();g.strokeStyle='#454e60';g.lineWidth=2.5;g.stroke();
    g.rotate(t.ang);g.fillStyle='#22262e';rr(g,4,-4,24,8,3);g.fill();g.fillStyle='#ff3b3b';circ(g,0,0,4);g.fill();
    g.restore();
  }
  drawBullet(g,b,me,time){
    const st=b.style,a=b.ang??Math.atan2(b.vy,b.vx),f=b.f??(b.dist/b.max),mine=me&&(b.team===me.team);
    const edge=mine?(this.v.teams?'#1a4d80':'#000'):COL.enemyEdge;
    g.save();g.translate(b.x,b.y);g.rotate(a);
    switch(st){
      case 'pellet':case 'mini':case 'turret':{const c=st==='pellet'?'#ffe14d':st==='mini'?'#ffb02e':'#7fe8ff';
        g.fillStyle=edge;ell(g,0,0,9,5.5);g.fill();g.fillStyle=c;ell(g,0,0,7,4);g.fill();break;}
      case 'snipe':g.fillStyle='rgba(205,189,255,.45)';rr(g,-40,-3,40,6,3);g.fill();g.fillStyle=edge;ell(g,0,0,12,6);g.fill();g.fillStyle='#e4d9ff';ell(g,0,0,10,4.5);g.fill();break;
      case 'bolt':g.shadowColor='#b9a6ff';g.shadowBlur=18;g.fillStyle='rgba(185,166,255,.5)';rr(g,-60,-8,60,16,8);g.fill();g.fillStyle='#fff';ell(g,0,0,18,9);g.fill();g.shadowBlur=0;break;
      case 'thorn':g.fillStyle=edge;g.beginPath();g.moveTo(13,0);g.lineTo(-8,-6);g.lineTo(-8,6);g.closePath();g.fill();g.fillStyle='#6fe06f';g.beginPath();g.moveTo(10,0);g.lineTo(-6,-4);g.lineTo(-6,4);g.closePath();g.fill();break;
      case 'volt':g.strokeStyle='#fff27a';g.shadowColor='#fff27a';g.shadowBlur=12;g.lineWidth=3;g.beginPath();g.moveTo(-26,0);g.lineTo(-17,-6);g.lineTo(-9,5);g.lineTo(0,-4);g.lineTo(8,0);g.stroke();g.shadowBlur=0;
        g.fillStyle='#fff';circ(g,6,0,4);g.fill();break;
      case 'flame':{const s=10+f*16;g.globalAlpha=1-f*.75;g.fillStyle=f<.4?'#fff27a':f<.7?'#ffb02e':'#ff5a2f';circ(g,0,0,s*.7);g.fill();g.globalAlpha=(1-f)*.5;g.fillStyle='#ff5a2f';circ(g,-4,0,s);g.fill();break;}
      case 'ice':g.fillStyle=edge;g.beginPath();g.moveTo(13,0);g.lineTo(0,-7);g.lineTo(-11,0);g.lineTo(0,7);g.closePath();g.fill();g.fillStyle='#dff4ff';g.beginPath();g.moveTo(10,0);g.lineTo(0,-5);g.lineTo(-8,0);g.lineTo(0,5);g.closePath();g.fill();
        g.fillStyle='rgba(220,245,255,.4)';rr(g,-30,-2,22,4,2);g.fill();break;
      case 'smoke':{const s=9+f*10;g.globalAlpha=.9-f*.35;g.fillStyle=mine?'#eceff4':'#f4dada';circ(g,0,0,s);g.fill();
        g.fillStyle=mine?'#c9ced8':'#dcaaaa';circ(g,-s*.5,s*.25,s*.6);g.fill();circ(g,s*.35,-s*.3,s*.5);g.fill();
        g.strokeStyle=edge;g.lineWidth=2;g.globalAlpha*=.6;circ(g,0,0,s);g.stroke();break;}
      case 'shuriken':{g.rotate(time*25);for(const[rr1,rr2,c]of[[11.5,4.2,edge],[9,3.2,'#e4e9f4']]){g.fillStyle=c;g.beginPath();
        for(let k=0;k<4;k++){const q=k*Math.PI/2;g.lineTo(Math.cos(q)*rr1,Math.sin(q)*rr1);g.lineTo(Math.cos(q+Math.PI/4)*rr2,Math.sin(q+Math.PI/4)*rr2);}g.closePath();g.fill();}break;}
      case 'rocket':{g.fillStyle='rgba(255,170,60,.75)';const fl=8+Math.random()*7;g.beginPath();g.moveTo(-10,-3.5);g.lineTo(-10-fl,0);g.lineTo(-10,3.5);g.closePath();g.fill();
        g.fillStyle=edge;rr(g,-12,-5.5,24,11,5);g.fill();g.fillStyle='#e9edf2';rr(g,-10,-4,18,8,4);g.fill();
        g.fillStyle='#e8402f';g.beginPath();g.moveTo(6,-4);g.lineTo(13,0);g.lineTo(6,4);g.closePath();g.fill();
        g.beginPath();g.moveTo(-9,-4);g.lineTo(-14,-9);g.lineTo(-5,-4);g.closePath();g.fill();g.beginPath();g.moveTo(-9,4);g.lineTo(-14,9);g.lineTo(-5,4);g.closePath();g.fill();break;}
      case 'wisp':g.fillStyle='rgba(127,252,255,.25)';ell(g,-14,0,16,7);g.fill();g.fillStyle='#7ffcff';g.shadowColor='#7ffcff';g.shadowBlur=12;circ(g,0,0,8);g.fill();g.shadowBlur=0;
        g.fillStyle='#fff';circ(g,1,-1,3.5);g.fill();g.strokeStyle=edge;g.lineWidth=2;circ(g,0,0,8.5);g.stroke();break;
      case 'bat':{const fl=Math.sin(time*30+b.x*.05)*4;g.fillStyle='#2a1f3d';
        for(const sg of[-1,1]){g.beginPath();g.moveTo(2,sg*2);g.quadraticCurveTo(-2,sg*(9+fl),-9,sg*(13+fl));g.quadraticCurveTo(-6,sg*7,-8,sg*3);g.closePath();g.fill();}
        ell(g,0,0,7,4.5);g.fill();g.strokeStyle=edge;g.lineWidth=1.5;g.stroke();g.fillStyle='#ff4d4d';circ(g,4,-1.6,1.1);g.fill();circ(g,4,1.6,1.1);g.fill();break;}
      case 'gum':g.fillStyle=edge;circ(g,0,0,9.5);g.fill();g.fillStyle='#ff6fbe';circ(g,0,0,8);g.fill();g.fillStyle='rgba(255,255,255,.6)';circ(g,-2.5,-2.5,2.6);g.fill();break;
      case 'megagum':g.fillStyle=edge;circ(g,0,0,24.5);g.fill();g.fillStyle='#ff4fae';circ(g,0,0,22);g.fill();g.save();g.rotate(time*6);g.strokeStyle='#ffb3dc';g.lineWidth=3;
        g.beginPath();g.arc(0,0,14,0,2);g.stroke();g.beginPath();g.arc(0,0,8,3,5);g.stroke();g.restore();g.fillStyle='rgba(255,255,255,.55)';circ(g,-7,-7,5);g.fill();break;
      case 'shieldwave':g.globalAlpha=1-f*.5;g.lineCap='round';g.strokeStyle=edge;g.lineWidth=10;g.beginPath();g.arc(-14,0,27,-1,1);g.stroke();
        g.strokeStyle='#ffd23a';g.lineWidth=6;g.stroke();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;g.stroke();break;
      case 'shard':g.fillStyle='rgba(201,140,255,.35)';rr(g,-30,-5,30,10,5);g.fill();g.fillStyle=edge;poly(g,[[17,0],[2,-9],[-14,0],[2,9]]);g.fill();g.fillStyle='#c98cff';poly(g,[[13,0],[2,-6],[-10,0],[2,6]]);g.fill();g.fillStyle='#fff';poly(g,[[10,0],[2,-3],[-4,0]]);g.fill();break;
      case 'cball':g.rotate(time*12);g.fillStyle=edge;circ(g,0,0,9.5);g.fill();g.fillStyle='#4fb84a';circ(g,0,0,8);g.fill();g.strokeStyle='#fffbe0';g.lineWidth=1.3;g.beginPath();
        for(let k=0;k<8;k++){const q=k/8*TAU;g.moveTo(Math.cos(q)*7,Math.sin(q)*7);g.lineTo(Math.cos(q)*11.5,Math.sin(q)*11.5);}g.stroke();break;
      case 'puffer':{const r=10+13*f,s=Math.cos(a)<0?-1:1;g.rotate(-a);g.scale(s,1);g.rotate(Math.asin(Math.sin(a))*.6);g.lineJoin='round';   // Kugelfisch: bläst sich auf, je weiter er fliegt
        poly(g,[[-r*.8,0],[-r*1.55,-r*.55],[-r*1.35,0],[-r*1.55,r*.55]]);g.strokeStyle=edge;g.lineWidth=3.6;g.stroke();g.fillStyle='#ff9b2f';g.fill();
        if(f>.12){g.beginPath();for(let k=0;k<14;k++){const q=k/14*TAU+.1,o=r*(1+.42*Math.min(1,f*1.6));g.moveTo(Math.cos(q-.13)*r,Math.sin(q-.13)*r);g.lineTo(Math.cos(q)*o,Math.sin(q)*o);g.lineTo(Math.cos(q+.13)*r,Math.sin(q+.13)*r);}g.strokeStyle=edge;g.lineWidth=3;g.stroke();g.fillStyle='#ffe9a0';g.fill();}
        circ(g,0,0,r);g.fillStyle='#ffd23f';g.fill();g.save();g.clip();g.fillStyle='#fff8e0';ell(g,r*.1,r*.75,r*1.05,r*.72);g.fill();g.restore();circ(g,0,0,r);g.strokeStyle=edge;g.lineWidth=2.6;g.stroke();
        g.fillStyle='#fff';circ(g,r*.42,-r*.26,r*.3);g.fill();g.strokeStyle='#3a2a00';g.lineWidth=1.2;g.stroke();g.fillStyle='#1a1a1a';circ(g,r*.5,-r*.24,r*.15);g.fill();g.strokeStyle='#a8460f';g.lineWidth=2;circ(g,r*.78,r*.16,r*.13);g.stroke();break;}
      case 'hook':{const o=b.owner,L=o&&o.x!==undefined&&o.alive?0:(b.d??b.dist)+16;g.rotate(-a);rope(g,L?-Math.cos(a)*L:o.x-b.x,L?-Math.sin(a)*L:o.y-b.y,0,0);g.rotate(a);   // Angelhaken am Seil
        g.lineCap=g.lineJoin='round';const p=()=>{g.beginPath();g.moveTo(-4,0);g.lineTo(9,0);g.arc(9,8,8,-Math.PI/2,Math.PI*.55);g.lineTo(3,12);};p();g.strokeStyle=edge;g.lineWidth=8;g.stroke();p();g.strokeStyle='#e4ebf6';g.lineWidth=4.4;g.stroke();circ(g,-5,0,4);g.fillStyle='#e8402f';g.fill();g.strokeStyle=edge;g.lineWidth=2;g.stroke();break;}
      case 'card':g.rotate(time*(AC.soft?8:20));g.fillStyle=edge;rr(g,-8.6,-11,17.2,22,4);g.fill();g.fillStyle='#fff';rr(g,-6.6,-9,13.2,18,2.6);g.fill();heart(g,0,-.6,4,'#ff3b5c');break;
      case 'spook':{if(Math.cos(a)<0)g.scale(1,-1);const w=Math.sin(time*13+b.y*.05)*3;g.globalAlpha=.82;g.beginPath();g.arc(2,0,11,-Math.PI/2,Math.PI/2);g.quadraticCurveTo(-8,12,-19,8+w);g.quadraticCurveTo(-13,3,-23,-w);g.quadraticCurveTo(-13,-3,-18,-9+w);g.quadraticCurveTo(-8,-12,2,-11);g.closePath();   // Spukgeist
        g.strokeStyle=edge;g.lineWidth=4;g.lineJoin='round';g.stroke();g.fillStyle='#efe8ff';g.fill();g.globalAlpha=1;g.fillStyle='#2b1f55';for(const y of[-5,2.6]){ell(g,5.4,y,2.2,3);g.fill();}ell(g,9.4,-1.2,1.5,2.2);g.fill();break;}
      case 'boomer':g.globalAlpha=.4;g.fillStyle='#ffe2a0';ell(g,-13,0,20,9);g.fill();g.globalAlpha=1;g.rotate(time*(AC.soft?9:22));g.scale(1.2,1.2);boomerang(g,edge);break;
      case 'bubble':{const w=Math.sin(time*9+b.x*.03)*.07,r=14+f*3;g.globalAlpha=f>.88?Math.max(.15,(1-f)/.12):1;g.rotate(-a);g.scale(1+w,1-w);circ(g,0,0,r);g.fillStyle='rgba(196,120,255,.42)';g.fill();g.strokeStyle=edge;g.lineWidth=4.4;g.stroke();g.strokeStyle='#e9c4ff';g.lineWidth=2.2;g.stroke();
        g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.arc(0,0,r*.66,-2.7,-1.7);g.stroke();g.fillStyle='rgba(255,255,255,.7)';circ(g,r*.34,r*.36,2.2);g.fill();break;}
      case 'needle':g.fillStyle=edge;g.beginPath();g.moveTo(10,0);g.lineTo(-6,-3);g.lineTo(-6,3);g.closePath();g.fill();g.fillStyle='#e9ffd0';g.beginPath();g.moveTo(8,0);g.lineTo(-4,-1.6);g.lineTo(-4,1.6);g.closePath();g.fill();break;
    }
    g.restore();
  }
  drawBars(g,u,me,time,v,frei){
    if(u.npc===2)return;   // Grolls Leben steht groß oben im Bild
    if(u.npc===1){const w=34,x=u.x,y=u.y-36;if(u.hp>=u.maxHp)return;g.globalAlpha=frei(x,y,w/2);g.fillStyle='#000';rr(g,x-w/2-1.5,y-1.5,w+3,8,3);g.fill();g.fillStyle=COL.enemy;rr(g,x-w/2,y,w*clamp(u.hp/u.maxHp,0,1),5,2);g.fill();g.globalAlpha=1;return;}
    const r=this.rel(u,me),x=u.x,sz=u._sz||1,y=u.y-50-hoch(u)-(u._z||0)-(sz-1)*(sz>1?44:26),w=60;
    g.font='15px "Lilita One",system-ui';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000';
    const nm=u.away?u.name+' 💤':u.name;   // 💤: Verbindung hängt oder Handy gesperrt, der Bot spielt so lange weiter
    const rk=u.isBot?0:u.rk|0,nx=rk?x+10:x;g.globalAlpha=frei(x,y-20,g.measureText(nm).width/2+(rk?24:4));if(rk)g.drawImage(rankImg(rk),nx-g.measureText(nm).width/2-24,y-24.5,22,22);   // Rang-Abzeichen vor dem Namen echter Spieler
    g.strokeText(nm,nx,y-8);g.fillStyle=r==='me'?'#ffe14d':r==='ally'?'#9fd8ff':'#fff';g.fillText(nm,nx,y-8);
    g.globalAlpha=frei(x,y-10,w/2+(v.mode==='bounty'?32:u.gems>0||u.cubes>0?24:14));g.fillStyle='#000';rr(g,x-w/2-2,y-2,w+4,12,5);g.fill();
    g.fillStyle=COL[r];rr(g,x-w/2,y,w*clamp(u.hp/u.maxHp,0,1),8,4);g.fill();
    g.font='11px "Lilita One",system-ui';g.lineWidth=3;g.strokeText(Math.ceil(u.hp),x,y+8);g.fillStyle='#fff';g.fillText(Math.ceil(u.hp),x,y+8);
    let bx=x+w/2+6;
    if(v.mode==='showdown'&&u.cubes>0){g.fillStyle='#3ad15a';g.strokeStyle='#0d4a1a';g.lineWidth=2;rr(g,bx,y-4,18,16,4);g.fill();g.stroke();
      g.fillStyle='#fff';g.font='12px "Lilita One",system-ui';g.fillText(u.cubes,bx+9,y+8);}
    if(v.mode==='gems'&&u.gems>0){g.fillStyle='#b56cff';g.beginPath();g.moveTo(bx+8,y-6);g.lineTo(bx+15,y+2);g.lineTo(bx+8,y+12);g.lineTo(bx+1,y+2);g.closePath();g.fill();
      g.font='14px "Lilita One",system-ui';g.lineWidth=3;g.strokeStyle='#000';g.strokeText(u.gems,bx+8,y-8);g.fillStyle='#fff';g.fillText(u.gems,bx+8,y-8);}
    const lv=this.lvOn&&!u.kind?u.lv|0:0;
    if(v.mode==='bounty'){const sx=x-w/2-(lv?24:12);g.fillStyle='#ffd23f';star(g,sx,y+3,8);g.fill();g.strokeStyle='#7a5a00';g.lineWidth=1.5;g.stroke();
      g.font='12px "Lilita One",system-ui';g.fillStyle='#3a2a00';g.fillText(u.bounty,sx,y+7);}
    if(lv)levelBadge(g,x-w/2-4,y+4,10,lv);
    if(r==='me'){const empty=now()-(this.emptyAt||-9)<.35;
      for(let i=0;i<3;i++){const fx=x-w/2+i*(w/3);g.fillStyle=empty?'#ff2a2a':'#000';g.fillRect(fx,y+11,w/3-2,6);
      g.fillStyle='#ff9b2f';g.fillRect(fx+1,y+12,(w/3-4)*clamp(u.ammo-i,0,1),4);}}
    g.globalAlpha=1;if(u.sup>=1){g.strokeStyle='#ffd23f';g.lineWidth=3;g.globalAlpha=.55+.45*Math.sin(time*8);circ(g,u.x,u.y+15-17*sz-(u._z||0),29*(sz>1?sz:.3+.7*sz));g.stroke();g.globalAlpha=1;}
  }
  /* Sprechblase mit Emote über Name und Balken: springt auf, verblasst am Ende. top = oberer Bildrand in Weltkoordinaten */
  drawBubble(g,u,top){
    const e=AC.EMOTES[u._emo],a=now()-u._emoT,L=AC.EMOTE.show;if(!e||a>L||!u.alive){u._emo=undefined;return;}
    const long=e.txt&&e.txt.length>4,w=long?114:e.txt?70:62,h=e.txt?40:56,R=14,q=clamp(a/.2,0,1),s=q<1?Math.max(.01,1+2.70158*Math.pow(q-1,3)+1.70158*Math.pow(q-1,2)):1;
    const y=Math.max(u.y-72-hoch(u)-(u._z||0)-Math.max(-.4,(u._sz||1)-1)*44,top+h+12),l=-w/2,r=w/2,b=-10,o=b-h;
    g.save();g.translate(u.x,y);g.scale(s,s);g.globalAlpha=clamp((L-a)/.25,0,1);
    g.beginPath();g.moveTo(l+R,o);g.arcTo(r,o,r,b,R);g.arcTo(r,b,l,b,R);g.lineTo(8,b);g.lineTo(0,0);g.lineTo(-8,b);g.arcTo(l,b,l,o,R);g.arcTo(l,o,r,o,R);g.closePath();
    g.fillStyle='#fff';g.fill();g.strokeStyle='#1a0f3a';g.lineWidth=3;g.lineJoin='round';g.stroke();
    g.translate(0,b-h/2);AC.drawEmote(g,u._emo,u.type,now(),undefined,u.skin);
    g.restore();
  }
  /* Weg mit Abprallern an Wänden vorausberechnen (Gummi, Spaßregel Flummi): r Länge, w Breite, n Abpraller */
  springPath(g,me,a,r,w,n){
    const v=this.v,S=AC.solidShot;let x=me.x+Math.cos(a)*24,y=me.y+Math.sin(a)*24,vx=Math.cos(a),vy=Math.sin(a);
    g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.strokeStyle=g.fillStyle;g.beginPath();g.moveTo(x,y);
    while(r>0){const px=x,py=y;x+=vx*8;y+=vy*8;r-=8;
      if(S(v.tileAt(x,y))){x=px;y=py;if(n<=0)break;n--;const hx=S(v.tileAt(x+vx*8,y)),hy=S(v.tileAt(x,y+vy*8));
        if(hx)vx=-vx;if(hy)vy=-vy;if(!hx&&!hy){vx=-vx;vy=-vy;}g.lineTo(x,y);}}
    g.lineTo(x,y);g.stroke();
  }
  drawAim(g,me,aim){
    const carry=this.v&&this.v.ball&&this.v.ballCarrierId()===me.id;
    const spec=carry?{k:'line',r:aim.sup?820:560,w:26}:AIM[me.type][aim.sup?'s':'a'];
    g.save();g.globalAlpha=aim.sup?.4:.26;g.fillStyle=aim.sup?'#ffd23f':'#fff';
    const a=aim.a,fl=this.v&&this.v.ru&&!carry&&!spec.fest&&(!aim.sup||spec.k==='bounce')?this.v.ru:null,weit=fl&&fl.bounce&&/^(line|cone|cards|bounce)$/.test(spec.k);   // Spaßregel Flummi: Die Zielhilfe zeigt den Weg um die Ecke
    if(weit){this.springPath(g,me,a,spec.r*fl.range,/line|bounce/.test(spec.k)?spec.w:12,(spec.n||0)+fl.bounce);if(/line|bounce/.test(spec.k)){g.restore();return;}}
    if(spec.k==='cone'){g.translate(me.x,me.y);g.beginPath();g.moveTo(0,0);g.arc(0,0,spec.r,a-spec.s,a+spec.s);g.closePath();g.fill();}
    else if(spec.k==='line'){g.translate(me.x,me.y);g.rotate(a);rr(g,18,-spec.w/2,spec.r-18,spec.w,spec.w/2);g.fill();if(spec.end){circ(g,spec.r,0,spec.end);g.fill();}}
    else if(spec.k==='self'){circ(g,me.x,me.y,spec.rad);g.fill();}
    else if(spec.k==='cards'){const D=clamp(aim.d??spec.r,spec.min,spec.r);g.translate(me.x,me.y);g.rotate(a);g.lineWidth=spec.w;g.lineCap='round';g.strokeStyle=g.fillStyle;   // Kasimirs Karten treffen sich dort, wo man hinzielt
      for(const k of[-1,0,1]){g.beginPath();for(let i=0;i<=16;i++){const q=i/16;g.lineTo(24+(D-24)*q,Math.sin(Math.PI*q)*k*D*.2);}g.stroke();}circ(g,D,0,16);g.fill();}
    else if(spec.k==='bounce')this.springPath(g,me,a,spec.r,spec.w,spec.n);
    else{const d=clamp(aim.d??spec.r,spec.min||0,spec.r),x=me.x+Math.cos(a)*d,y=me.y+Math.sin(a)*d;
      circ(g,x,y,spec.rad);g.fill();
      if(spec.k==='lob'){g.globalAlpha=.6;g.strokeStyle='#fff';g.setLineDash([8,8]);g.lineWidth=3;g.beginPath();g.moveTo(me.x,me.y);g.quadraticCurveTo((me.x+x)/2,(me.y+y)/2-90,x,y);g.stroke();}
      if(spec.k==='jump'){g.globalAlpha=.5;g.strokeStyle='#fff27a';g.setLineDash([6,6]);g.lineWidth=3;g.beginPath();g.moveTo(me.x,me.y);g.lineTo(x,y);g.stroke();}}
    g.restore();
  }

  /* ---------- HUD ---------- */
  /* Einführung am Handy: eine Hand macht die Geste vor (links ziehen, rechts und auf dem Stern tippen) */
  finger(x,y,kind,t,r){
    const g=this.g,p=t%1.8/1.8;let dx=0,dy=0,down=1;
    if(kind!=='move')down=p<.5?Math.sin(p*TAU):0;
    else{const k=clamp((p-.15)/.4,0,1),e=k*k*(3-2*k);dx=-.75*r*e;dy=-.55*r*e;down=p>.08&&p<.9?1:0;}
    g.save();g.translate(x+dx,y+dy);g.globalAlpha=down?.95:.5;const s=down?1:1.18;g.scale(s,s);
    g.fillStyle='#fff';g.strokeStyle='#120a33';g.lineWidth=3;g.lineJoin='round';g.beginPath();g.moveTo(-8,2);g.arc(0,0,8,Math.PI,TAU);g.lineTo(8,15);g.quadraticCurveTo(22,15,22,27);g.lineTo(20,44);g.lineTo(-10,44);g.quadraticCurveTo(-22,30,-17,25);g.quadraticCurveTo(-13,21,-8,26);g.closePath();g.fill();g.stroke();
    g.restore();g.globalAlpha=1;
  }
  // Text der Anzeige mit schwarzem Rand. Mittige Texte werden kleiner, wenn sie sonst über den Bildschirmrand hinausgingen
  hudText(t,x,y,size,color,align='center',lw=5){const g=this.g,f=s=>{g.font=s+'px "Lilita One",system-ui';};f(size);
    if(align==='center'){const w=g.measureText(t).width,m=2*Math.min(x,this.cv.width/this.dpr-x)-16;if(w>m&&m>0)f(size*m/w);}
    g.textAlign=align;g.lineWidth=lw;g.strokeStyle='#000';g.strokeText(t,x,y);g.fillStyle=color;g.fillText(t,x,y);}
  /* Zeile unter der Anzeige oben. Auch dahinter soll nichts Lesbares stehen */
  zeile(t,x,y,size,color,ui){this.hudText(t,x,y,size,color);this.oben.push([this.g.measureText(t).width/2+4,(ui.insetT||0)+y+4]);}
  /* Hinweis am unteren Rand: bricht an „ · “ (sonst am Doppelpunkt) in mehrere Zeilen um, wenn der Bildschirm zu schmal ist oder rechts der Trick-Knopf steht (platz = freie Breite). Gibt die Höhe der obersten Zeile zurück. */
  hudFit(t,x,y,size,color,lw=4,platz=1e9){const g=this.g,max=Math.min(this.cv.width/this.dpr-24,platz),out=[];g.font=size+'px "Lilita One",system-ui';
    let ps=t.split(' · ');if(ps.length<2&&g.measureText(t).width>max)ps=t.split(/(?<=:) /);
    for(const p of ps){const i=out.length-1,l=i<0?p:out[i]+' · '+p;if(i>=0&&g.measureText(l).width<=max)out[i]=l;else out.push(p);}
    out.forEach((l,i)=>this.hudText(l,x,y-(out.length-1-i)*size*1.35,size,color,'center',lw));return y-(out.length-1)*size*1.35;}
  /* Leben des Bosses mit Marken, an denen er wütend wird. Der helle Rest zeigt kurz, wie viel der letzte Treffer gekostet hat */
  bossBar(v,W,H,mmss,bTop,small,ui){
    const g=this.g,B=v.boss,u=B.u,pw=Math.min(small?380:470,W-2*((ui.leftW||58)+8)),x0=W/2-pw/2,w=pw-24,k=u.alive?clamp(u.hp/u.maxHp,0,1):0,stun=B.st==='stun';
    this.lag=this.lagV===v?Math.max(k,this.lag-.006-(this.lag-k)*.03):k;this.lagV=v;
    this.oben.push([pw/2,(ui.insetT||0)+60]);g.fillStyle='rgba(10,8,30,.66)';rr(g,x0,8,pw,50,14);g.fill();
    this.hudText('König Groll',x0+13,28,pw<240?14:18,'#fff','left',4);this.hudText(mmss(v.timeLeft),x0+pw-13,28,pw<240?15:19,v.timeLeft<30?'#ff8a8a':'#ffe9a0','right',4);
    if(pw>300)this.hudText(Math.ceil(k*100)+' %',W/2+18,28,15,'#cfc6ff','center',3);
    const bx=x0+12,by=36;g.fillStyle='#000';rr(g,bx-2,by-2,w+4,17,7);g.fill();if(this.lag>k){g.fillStyle='#ffe9c9';rr(g,bx,by,w*this.lag,13,5);g.fill();}
    if(k>0){const q=g.createLinearGradient(0,by,0,by+13),c=stun?['#fff3a0','#ffc62e']:[['#8fe9ff','#3a9ad0'],['#ffc45a','#f0821e'],['#ff8a6a','#e0302a']][clamp(B.ph,0,2)];q.addColorStop(0,c[0]);q.addColorStop(1,c[1]);g.fillStyle=q;rr(g,bx,by,Math.max(6,w*k),13,5);g.fill();}
    for(const m of BOSS.phases){g.fillStyle='#000';g.fillRect(bx+w*m-1.5,by-2,3,17);g.fillStyle=k>m?'#ffd23f':'#5a5470';g.beginPath();g.moveTo(bx+w*m-5,by-5);g.lineTo(bx+w*m+5,by-5);g.lineTo(bx+w*m,by+2);g.closePath();g.fill();g.strokeStyle='#000';g.lineWidth=1;g.stroke();}
    if(stun&&bTop>86)this.zeile('Jetzt draufhauen: +'+Math.round((BOSS.stunBonus-1)*100)+' % Schaden!',W/2,78,small?16:19,'#ffe14d',ui);
  }
  drawHUD(v,me,fx,ui){
    const g=this.g,W=this.cv.width/this.dpr,H=this.cv.height/this.dpr,small=Math.min(W,H)<500;
    g.setTransform(this.dpr,0,0,this.dpr,0,0);
    // Oberkante des großen Banners (LOS!, TOR! …): Texte oben in der Mitte dürfen nicht darunter liegen
    // Im Bosskampf steht es beim Aufwachen in der Bildmitte und danach klein unter der Leiste, damit es den Boss nicht verdeckt
    const it=ui.insetT||0,il=ui.insetL||0,ir=ui.insetR||0,wake=v.boss&&v.boss.st==='intro',bs=(small?40:58)*(v.boss&&!wake?.8:1),bY=!v.boss?H*.32:wake?H*.48:it+Math.max(H*.2,108);
    const flat=H<480,bTop=ui.banner?bY-it-bs*(ui.banner.rule&&!flat?2.35:.75):1e9;   // flat: Auf flachen Handys steht das Zeichen der Regel neben dem Namen, darüber ist die Uhr im Weg
    const mt=me?me.team:0,ot=1-mt;
    // Roter Bildschirmrand: kurz bei Treffern, pulsierend bei wenig Leben
    if(me&&me.alive){const low=me.hp<me.maxHp*.35?(.45+(AC.soft?0:.13*Math.sin(v.time*5)))*(1-me.hp/(me.maxHp*.35)*.5):0,a=Math.max(low,fx.hurtT/.35*(AC.soft?.12:.3));
      if(a>.01){const gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);gr.addColorStop(0,'rgba(255,0,0,0)');gr.addColorStop(1,`rgba(220,0,0,${a})`);g.fillStyle=gr;g.fillRect(0,0,W,H);}}
    // Pfeile am Rand zu Mitspielern und sichtbaren Gegnern außerhalb des Bildes
    if(me&&ui.cam&&v.mode!=='training'){const c=ui.cam,m=26;
      for(const u of v.units){const down=v.boss&&u.team===0&&!u.alive&&me.alive;if(!u.alive&&!down||u.npc===1||u.id===me.id||!down&&!v.visibleTo(u,me))continue;const ally=v.teams&&u.team===me.team;
        if(!ally&&dist(u.x,u.y,me.x,me.y)>1500)continue;
        const ed=(u.r||20)*c.scale*.6,sx=(u.x-c.x)*c.scale+W/2,sy=(u.y-c.y)*c.scale+H/2;if(sx>-ed&&sx<W+ed&&sy>-ed&&sy<H+ed)continue;
        const px=clamp(sx,m+il,W-m-ir),top=Math.abs(px-W/2)<(v.boss?250:v.teams?165:110)?(v.boss&&small?74:96)+it:(px<200+il?ui.pauseH+80:m+it),py=clamp(sy,top,H-m),a=Math.atan2(sy-py,sx-px);
        g.save();g.translate(px,py);g.rotate(a);if(u.npc===2)g.scale(1.6,1.6);g.globalAlpha=.85;g.fillStyle=down?'#7dffa0':ally?COL.ally:COL.enemy;g.strokeStyle='#000';g.lineWidth=2;
        g.beginPath();g.moveTo(14,0);g.lineTo(-8,-10);g.lineTo(-4,0);g.lineTo(-8,10);g.closePath();g.fill();g.stroke();g.restore();
        const bx=px-Math.cos(a)*(u.npc===2?27:16),by=py-Math.sin(a)*(u.npc===2?27:16);
        g.globalAlpha=.9;circ(g,bx,by,u.npc===2?15:9);g.fillStyle=AC.look(u.type,u.skin).b.color;g.fill();g.stroke();if(down){g.fillStyle='#fff';g.fillRect(bx-1.8,by-6,3.6,12);g.fillRect(bx-6,by-1.8,12,3.6);}g.globalAlpha=1;}}
    // Pfeil zum Ball, wenn er außerhalb des Bildes ist
    if(v.ball&&ui.cam){const c=ui.cam,b=v.ball,sx=(b.x-c.x)*c.scale+W/2,sy=(b.y-c.y)*c.scale+H/2;
      if(!(sx>0&&sx<W&&sy>0&&sy<H)){const m=30,px=clamp(sx,m+il,W-m-ir),top=Math.abs(px-W/2)<165?100+it:(px<200+il?ui.pauseH+80:m+it),py=clamp(sy,top,H-m),a=Math.atan2(sy-py,sx-px);
        g.save();g.translate(px,py);g.rotate(a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2.5;g.beginPath();g.moveTo(18,0);g.lineTo(-6,-12);g.lineTo(-1,0);g.lineTo(-6,12);g.closePath();g.fill();g.stroke();g.restore();
        g.save();g.translate(px-Math.cos(a)*18,py-Math.sin(a)*18);g.scale(.8,.8);drawBall(g,{x:0,y:0,vx:0,vy:0},0,true);g.restore();}}
    // Pfeil zur Zone (bzw. kurz vor dem Wechsel zur nächsten), wenn sie außerhalb des Bildes ist
    if(v.hold&&ui.cam){const c=ui.cam,h=v.hold;for(const z of h.next?[[h.nx,h.ny,'#ffd23f']]:[[h.x,h.y,h.own<0?'#ffffff':h.own===mt?COL.ally:COL.enemy]]){
        const sx=(z[0]-c.x)*c.scale+W/2,sy=(z[1]-c.y)*c.scale+H/2,o=h.r*c.scale*.4;if(sx>-o&&sx<W+o&&sy>-o&&sy<H+o)continue;
        const m=34,px=clamp(sx,m+il,W-m-ir),top=Math.abs(px-W/2)<165?112+it:(px<200+il?ui.pauseH+80:m+it),py=clamp(sy,top,H-m),a=Math.atan2(sy-py,sx-px);
        g.save();g.translate(px,py);g.save();g.rotate(a);g.fillStyle=z[2];g.strokeStyle='#000';g.lineWidth=2.5;g.beginPath();g.moveTo(22,0);g.lineTo(-2,-13);g.lineTo(3,0);g.lineTo(-2,13);g.closePath();g.fill();g.stroke();g.restore();
        g.translate(-Math.cos(a)*16,-Math.sin(a)*16);g.fillStyle='rgba(0,0,0,.6)';circ(g,0,0,12);g.fill();g.strokeStyle=z[2];g.lineWidth=4;circ(g,0,0,9);g.stroke();g.restore();}}
    // Ball-Tipp unten an der Stelle der Steuerungs-Hilfe (die wird solange ausgeblendet)
    if(fx.ballHint>0&&!(me&&v.ball&&v.ballCarrierId()===me.id))fx.ballHint=0; // nur zeigen, solange man den Ball wirklich hat
    if(fx.ballHint>0){g.globalAlpha=Math.min(1,fx.ballHint);const by=H-(ui.insetB||0)-(ui.touch?24:30);
      const top=this.hudFit(ui.touch?'Rechter Daumen: passen oder schießen · Stern: Powerschuss':'Klick: passen oder aufs Tor schießen · Leertaste: Powerschuss',W/2,by,ui.touch?15:18,'#fff',4,ui.textW);
      this.hudText('Du hast den Ball!',W/2,top-(ui.touch?24:28),ui.touch?20:24,'#ffd23f','center',4);g.globalAlpha=1;}
    g.save();g.translate(0,it);
    this.oben=[];const panel=w=>{this.oben.push([w/2,it+58]);g.fillStyle='rgba(10,8,30,.6)';rr(g,W/2-w/2,8,w,48,14);g.fill();};   // oben: halbe Breite und Unterkante von allem, was oben in der Mitte steht. Dahinter verblassen Namen, Balken und Texte (draw)
    const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
    if(v.mode==='training'){
      if(!ui.tut){const pw=Math.min(270,W-132),d=v.dps(),q=pw/4;panel(pw);   // Schaden pro Sekunde (letzte 3 s) und Bestwert mit diesem Brawler
        for(const[x,t,n,c]of[[-q,'Schaden / Sek.',d,'#fff'],[q,'Bestwert',v.bestDps,'#ffd23f']]){this.hudText(t,W/2+x,24,12,'#cfc6ff','center',3);this.hudText(String(n).replace(/\B(?=(\d{3})+$)/g,'.'),W/2+x,48,23,c);}}
    }else if(v.mode==='showdown'){
      panel(190);const alive=v.units.filter(u=>u.alive).length;
      skull(g,W/2-58,32,11);this.hudText(alive+' übrig',W/2+12,41,26,'#fff');
      const gs=v.gasStart-v.time,last=v.gasDur+AC.GAS.wait+gs;   // auf kleinen Handys erst nach dem LOS!-Banner, sonst überlappen sich beide
      if(bTop>86)this.zeile(gs>0?'Giftgas in '+Math.ceil(gs)+' s':gs>-v.gasDur?'Giftgas rückt vor!':last>0?'Letzter Kreis: noch '+Math.ceil(last)+' s':'Das Gas schließt sich!',W/2,76,17,gs>0?'#b9ffb9':gs>-v.gasDur?'#6dff6d':'#ffd23f',ui);
    }else if(v.boss){this.bossBar(v,W,H,mmss,bTop,small,ui);
    }else{
      const pw=Math.min(300,W-132),nar=pw<260,ix=pw/2-(nar?18:30),sx=pw/2-(nar?33:62);   // Hochformat: schmaler, damit der Pause-Knopf frei bleibt
      panel(pw);
      const s=v.score,isGems=v.mode==='gems';
      const isBall=v.mode==='ball',isZone=v.mode==='zone';
      const icon=(x,c)=>{if(isZone){g.fillStyle='rgba(0,0,0,.45)';circ(g,x,32,12);g.fill();g.strokeStyle='#000';g.lineWidth=8;circ(g,x,32,9);g.stroke();g.strokeStyle=c;g.lineWidth=5;g.stroke();}
        else if(isBall){g.fillStyle='#fff';circ(g,x,32,12);g.fill();g.strokeStyle=c;g.lineWidth=4;g.stroke();g.fillStyle='#2b2f3a';circ(g,x,32,4);g.fill();}
        else if(isGems){g.fillStyle=c;g.beginPath();g.moveTo(x,20);g.lineTo(x+10,32);g.lineTo(x,46);g.lineTo(x-10,32);g.closePath();g.fill();g.strokeStyle='#000';g.lineWidth=2;g.stroke();}
        else{g.fillStyle=c;star(g,x,32,12);g.fill();g.strokeStyle='#000';g.lineWidth=2;g.stroke();}};
      icon(W/2-ix,COL.ally);this.hudText(isZone?s[mt]+'%':s[mt],W/2-sx,isZone?39:nar?41:43,isZone?(nar?17:23):nar?24:30,'#9fd8ff','left');
      icon(W/2+ix,COL.enemy);this.hudText(isZone?s[ot]+'%':s[ot],W/2+sx,isZone?39:nar?41:43,isZone?(nar?17:23):nar?24:30,COL.enemyText,'right');
      this.hudText(mmss(v.timeLeft),W/2,nar?40:42,nar?18:22,v.extra?'#ffd23f':'#fff');
      if(v.extra&&!ui.banner)this.zeile('Das nächste Tor gewinnt!',W/2,72,nar?14:16,'#ffd23f',ui);
      if(isZone&&v.hold){const h=v.hold,bw=pw/2-30;   // zwei Balken, die sich zur Mitte hin füllen, darunter die Lage in Worten
        for(const[t,dir,c]of[[mt,-1,COL.ally],[ot,1,COL.enemy]]){const x0=W/2+dir*(bw+14);g.fillStyle='rgba(0,0,0,.55)';rr(g,Math.min(x0,x0-dir*bw),46,bw,6,3);g.fill();
          const w=bw*h.p[t]/100;if(w>1){g.fillStyle=c;rr(g,Math.min(x0,x0-dir*w),46,w,6,3);g.fill();}}
        if(bTop>86){const[t,c]=h.next?['Neue Zone in '+Math.max(1,Math.ceil(h.left))+' s','#ffd23f']:h.cont?['Umkämpft!','#ffe9a0']:h.own<0?['Die Zone ist frei','#ffffff']:h.own===mt?['Eure Zone!','#9fd8ff']:['Gegner halten die Zone!',COL.enemyText];
          this.zeile(t,W/2,76,17,c,ui);}}
      if(v.countdown){const c=v.countdown,mine=c.team===mt;
        this.hudText(Math.ceil(c.left),W/2,110,small?44:60,mine?'#5bd0ff':'#ff6b6b');
        this.hudText(mine?'Haltet die Edelsteine!':'Holt euch die Edelsteine!',W/2,small?136:146,nar?14:18,'#fff');}
    }
    g.restore();
    // eigene Werte
    if(me&&v.mode!=='training'){
      let y=ui.pauseH+28;
      if(v.mode==='showdown'){cube(g,26+il,y-8);this.hudText(me.cubes,44+il,y,22,'#6dff8a','left');y+=28;}
      if(!v.boss)this.hudText('Besiegt: '+me.kills,16+il,y,17,'#fff','left');
    }
    // Minimap + Killfeed
    let fy=34;
    if(W>=760&&H>=520&&this.mini){
      const mw=Math.round(v.MW*(v.MW>30?3:4.4)),mh=Math.round(v.MH*(v.MW>30?3:4.4)),mx=W-mw-12-ir,my=10+it;
      g.globalAlpha=.85;g.fillStyle='#000';rr(g,mx-3,my-3,mw+6,mh+6,6);g.fill();g.drawImage(this.mini,mx,my,mw,mh);
      const k=mw/(v.MW*T);
      if(v.mode==='showdown'){const s=v.safeHalf(),c=v.MW*T/2;if(s<c){g.strokeStyle='#6dff6d';g.lineWidth=1.5;g.strokeRect(mx+(c-s)*k,my+(c-s)*k,2*s*k,2*s*k);}}
      for(const p of v.pickups){g.fillStyle=p.kind==='gem'?'#d38cff':p.kind==='heal'?'#ff6b9a':'#5dff80';g.fillRect(mx+p.x*k-2,my+p.y*k-2,4,4);}
      if(v.hold){const h=v.hold;g.strokeStyle=h.own<0?'#fff':h.own===mt?COL.ally:COL.enemy;g.lineWidth=2.5;circ(g,mx+h.x*k,my+h.y*k,h.r*k);g.stroke();if(h.next&&v.time%.5<.3){g.strokeStyle='#ffd23f';circ(g,mx+h.nx*k,my+h.ny*k,h.r*k);g.stroke();}}
      for(const u of v.units){if(!u.alive||(me&&!v.visibleTo(u,me)))continue;g.fillStyle=COL[this.rel(u,me)];circ(g,mx+u.x*k,my+u.y*k,u===me?3.5:u.npc===2?6.5:u.npc?1.9:2.6);g.fill();}
      if(v.boss)for(const u of v.units)if(u.team===0&&!u.alive){const x=mx+u.x*k,y=my+u.y*k;g.fillStyle='#7dffa0';g.fillRect(x-1.3,y-4,2.6,8);g.fillRect(x-4,y-1.3,8,2.6);}
      if(v.ball){g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1.5;circ(g,mx+v.ball.x*k,my+v.ball.y*k,3.5);g.fill();g.stroke();}
      g.globalAlpha=1;fy=my+mh+24;
    }else if(W<760){fy=(v.countdown&&W<520?176:v.mode==='showdown'||v.mode==='zone'?104:84)+it;}  // schmal: unter die Punkteanzeige, sonst verdeckt die Liste die Punkte
    const fsz=W<760?15:16,fgap=W<760?22:24;
    fx.feed.forEach((f,i)=>{g.globalAlpha=clamp(f.life,0,1);const txt=f.txt||((f.a?f.a+'  ✖  ':'☠  ')+f.b);
      this.hudText(txt,W-14-ir,fy+i*fgap,fsz,f.good?'#ffd23f':f.mine?'#ff9d9d':'#fff','right',4);});g.globalAlpha=1;
    // Super-Knopf
    if(me){const b=ui.superBtn,ready=me.sup>=1&&me.alive;
      g.fillStyle='rgba(0,0,0,.5)';circ(g,b.x,b.y,b.r+6);g.fill();
      g.fillStyle=ready?'#ffd23f':'#6a5a30';g.beginPath();g.moveTo(b.x,b.y);g.arc(b.x,b.y,b.r,-Math.PI/2,-Math.PI/2+TAU*me.sup);g.closePath();g.fill();
      if(ready){g.strokeStyle='#fff';g.lineWidth=3;g.globalAlpha=.5+.5*Math.sin(v.time*8);circ(g,b.x,b.y,b.r+10);g.stroke();g.globalAlpha=1;}
      g.fillStyle=ready?'#fff':'#c9bfa0';star(g,b.x,b.y,b.r*.5);g.fill();
      if(!ui.touch)this.hudText('Leertaste',b.x,b.y+b.r+22,13,'#fff','center',4);
    }
    // Trick-Knopf: türkis, mit dem Bild des Tricks. In der Pause läuft ein Kreis herum und die Sekunden stehen darin
    if(me&&!ui.noTrick){const b=ui.trickBtn,K=AC.TRICKS[me.type],cd=v.mode==='training'?Math.min(K.cd,AC.TRAIN.trick):K.cd,w=clamp((me.trT||0)-v.time,0,cd),ready=w<=0&&me.alive,pop=clamp(1-(now()-(ui.trickT||-9))/.3,0,1),q=b.r*(1+.22*Math.sin(pop*Math.PI));
      g.fillStyle='rgba(0,0,0,.5)';circ(g,b.x,b.y,q+5);g.fill();g.fillStyle=ready?TRICKC:'#1f4a52';circ(g,b.x,b.y,q);g.fill();
      if(!ready){g.fillStyle='#2f7f86';g.beginPath();g.moveTo(b.x,b.y);g.arc(b.x,b.y,q,-Math.PI/2,-Math.PI/2+TAU*(1-w/cd));g.closePath();g.fill();}
      g.globalAlpha=ready?1:.45;AC.drawTrick(g,me.type,b.x,b.y,q*.74,v.time);g.globalAlpha=1;
      if(ready){g.strokeStyle='#fff';g.lineWidth=2.5;g.globalAlpha=.75;circ(g,b.x,b.y,q);g.stroke();g.globalAlpha=1;}else if(me.alive)this.hudText(Math.ceil(w),b.x,b.y+8,23,'#fff','center',5);
      if(!ui.touch)this.hudText('Q',b.x,b.y+b.r+19,14,'#fff','center',4);
    }
    if(ui.touch){
      // Steuerkreise: auf kleinen Bildschirmen kleiner; in Ruhe nach den ersten Sekunden nur noch ganz blass, damit sie das Spielfeld nicht verdecken
      const R=clamp(Math.min(W,H)*.17,46,64),idle=v.time<8?1:.5;
      const st=(s,dx,dy,col)=>{const ox=s?s.ox:dx,oy=s?s.oy:dy;g.globalAlpha=s?.5:.22*idle;g.fillStyle='#000';circ(g,ox,oy,R);g.fill();
        g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
        let kx=ox,ky=oy;if(s){const ddx=s.x-s.ox,ddy=s.y-s.oy,l=Math.hypot(ddx,ddy),k=Math.min(1,R*.875/(l||1));kx=ox+ddx*k;ky=oy+ddy*k;}
        g.globalAlpha=s?.9:.45*idle;g.fillStyle=col;circ(g,kx,ky,R*.44);g.fill();g.globalAlpha=1;};
      st(ui.sticks.move,ui.moveHome.x,ui.moveHome.y,'#7fe0ff');st(ui.sticks.aim,ui.aimHome.x,ui.aimHome.y,'#ff9b2f');
      if(ui.superTouch){const s=ui.superTouch,dx=s.x-s.ox,dy=s.y-s.oy,l=Math.hypot(dx,dy),k=Math.min(1,50/(l||1));g.fillStyle='#fff';g.globalAlpha=.75;circ(g,s.ox+dx*k,s.oy+dy*k,16);g.fill();g.globalAlpha=1;}
    }
    if(ui.glow&&me&&me.alive){const T0=now(),q=(T0*1.1)%1,knob=ui.glow==='super'?ui.superBtn:ui.glow==='trick'?ui.trickBtn:null,at=knob||(ui.touch?(ui.glow==='move'?ui.moveHome:ui.aimHome):null);
      if(at&&(knob||!ui.sticks[ui.glow])){const r0=knob?at.r:clamp(Math.min(W,H)*.17,46,64);g.strokeStyle='#ffd23f';
        for(const k of[0,.5]){const e=(q+k)%1;g.globalAlpha=1-e;g.lineWidth=5;circ(g,at.x,at.y,r0*(1+e*.55));g.stroke();}
        g.globalAlpha=1;g.lineWidth=4;circ(g,at.x,at.y,r0+3);g.stroke();
        if(ui.touch&&ui.tut)this.finger(at.x,at.y,ui.glow,T0,r0);}}
    // Tod / Zuschauen
    if(me&&!me.alive&&!v.over){
      if(v.boss){const y=H*(small?.24:.3);if(!ui.banner){this.hudText('Zurück in '+Math.ceil(Math.max(0,me.respawnIn??0))+' s',W/2,y,small?26:34,'#fff');this.hudFit('Ein Mitspieler im grünen Kreis holt dich früher zurück',W/2,y+(small?24:32),small?15:18,'#b6ffc8');}}
      else if(v.teams)this.hudText('Zurück in '+Math.ceil(Math.max(0,me.respawnIn??0))+' s',W/2,H*.4,small?30:38,'#fff');
      else this.hudText(ui.spectating?'Du schaust zu · Platz #'+(me.rank||'?'):'BESIEGT!',W/2,H/2-20,ui.spectating?28:56,ui.spectating?'#fff':'#ff5d5d');
    }
    if(fx.tip&&!ui.hint&&!(fx.ballHint>0)){g.globalAlpha=clamp(Math.min(fx.tip.life,(fx.tip.max-fx.tip.life)*4),0,1);this.hudFit(fx.tip.text,W/2,H-(ui.insetB||0)-(ui.touch?24:30),ui.touch?16:20,'#ffe14d',4,ui.textW);g.globalAlpha=1;}
    // Banner nicht über den Edelstein-Countdown legen (der zeigt dann dasselbe an)
    if(ui.banner&&!(v.countdown&&bTop<(small?136:146)+6)){g.globalAlpha=clamp(ui.banner.life,0,1);const ru=ui.banner.rule,dx=ru&&flat?bs*.72:0;this.hudText(ui.banner.text,W/2+dx,bY,bs,ui.banner.color);if(ru){const a=Math.min(1,(ui.banner.max-ui.banner.life)*5);AC.drawRule(g,ru,flat?W/2+dx-g.measureText(ui.banner.text).width/2-bs*.86:W/2,flat?bY:bY-bs*1.52,bs*(flat?.6:.72)*(a<1?.5+a*.6:1),now());}
      if(ui.banner.sub)this.hudText(ui.banner.sub,W/2,bY+bs*.82,bs*.47,'#fff');g.globalAlpha=1;}
    if(ui.net&&!(fx.tip&&!ui.hint))this.hudText(ui.net,W/2,H-14,13,'#ddd','center',3);
    if(ui.wait){const w=ui.wait;g.font='18px "Lilita One",system-ui';const tw=g.measureText(w).width+36;g.fillStyle='rgba(10,8,30,.8)';rr(g,W/2-tw/2,H*.45-20,tw,40,20);g.fill();this.hudText(w,W/2,H*.45+6,18,'#ffd23f','center',3);}
  }
}
function drawBall(g,b,time,carried,up){
  const r=AC.BALL.r,sp=Math.hypot(b.vx||0,b.vy||0),z=carried?4+(up||0):Math.min(7,sp/140)*Math.abs(Math.sin(time*14));
  g.fillStyle='rgba(0,0,0,.3)';ell(g,b.x,b.y+r*.7,r*.95,r*.45);g.fill();
  g.save();g.translate(b.x,b.y-z);
  const gr=g.createRadialGradient(-4,-5,2,0,0,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#cfd6e0');
  g.fillStyle=gr;circ(g,0,0,r);g.fill();
  g.save();g.beginPath();g.arc(0,0,r,0,TAU);g.clip();g.rotate((b.x+b.y)/r*.5);g.fillStyle='#2b2f3a';
  for(let i=0;i<5;i++){const a=i/5*TAU;g.beginPath();for(let k=0;k<5;k++){const aa=k/5*TAU;g.lineTo(Math.cos(a)*r*.75+Math.cos(aa)*4,Math.sin(a)*r*.75+Math.sin(aa)*4);}g.closePath();g.fill();}
  g.beginPath();for(let k=0;k<5;k++){const aa=k/5*TAU-Math.PI/2;g.lineTo(Math.cos(aa)*4.5,Math.sin(aa)*4.5);}g.closePath();g.fill();
  g.restore();g.strokeStyle='#1a1d24';g.lineWidth=2;circ(g,0,0,r);g.stroke();
  g.restore();
}
AC.drawBall=drawBall;
/* Weicher Lichtfleck als fertiges Bild, viele davon kosten kaum Zeit */
/* Lichtkreis für die Dunkelheit: innen ganz hell, der Rand läuft weich aus */
function lamp(){const c=mkCanvas(128,128),g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.58,'rgba(0,0,0,.97)');q.addColorStop(.8,'rgba(0,0,0,.55)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return c;}
function glow(rgb){const c=mkCanvas(96,96),g=c.getContext('2d'),q=g.createRadialGradient(48,48,4,48,48,48);q.addColorStop(0,`rgba(${rgb},.75)`);q.addColorStop(.6,`rgba(${rgb},.4)`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.fillRect(0,0,96,96);return c;}
function star(g,x,y,r){g.beginPath();for(let k=0;k<5;k++){const a=k/5*TAU-Math.PI/2;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);const b=a+Math.PI/5;g.lineTo(x+Math.cos(b)*r*.45,y+Math.sin(b)*r*.45);}g.closePath();}
function skull(g,x,y,r){g.fillStyle='#fff';circ(g,x,y-2,r);g.fill();g.fillRect(x-r*.6,y+r*.4,r*1.2,r*.6);g.fillStyle='#1a1230';circ(g,x-r*.4,y-2,r*.28);g.fill();circ(g,x+r*.4,y-2,r*.28);g.fill();}
function cube(g,x,y){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#3ad15a';g.fillRect(-8,-8,16,16);g.fillStyle='#a6ffb8';g.fillRect(-8,-8,16,5);g.strokeStyle='#0d4a1a';g.lineWidth=2;g.strokeRect(-8,-8,16,16);g.restore();}
AC.star=star;
AC.Renderer=Renderer;
})();
