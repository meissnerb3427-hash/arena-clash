/* Körper der Brawler (seit v5.1): Jeder hat eine eigene Gestalt mit Kopf, Rumpf, Armen und Beinen, die geht, zielt, wirft und jubelt.
   Kein Bild und keine Modell-Datei: Eine Figur ist eine Liste einfacher Formen im Raum (Kugeln, Röhren, Glocken, Kästen, Blätter). Sie dreht sich mit der Blickrichtung,
   wird schräg von oben gesehen (wie die 3D-Welt), nach Tiefe sortiert und mit Umriss, Licht und Schatten auf die 2D-Fläche gezeichnet.
   Deshalb sieht sie überall gleich aus: im Spiel, in den Menüs und auf Handys ohne 3D.
   Maße wie bisher: Bodenpunkt bei 0/16, etwa 56 hoch, die Trefferfläche bleibt ein Kreis um 0/0. Räumlich: x nach vorn, y zur rechten Seite der Figur, z nach oben.
   Die alten runden Figuren stehen weiter in render.js (Ur-Look, AC.SKIN_UR). Vom Browser braucht das hier nur Flächen für die Zwischenbilder. */
'use strict';
(function(){
const AC=globalThis.AC=globalThis.AC||{},PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,abs=Math.abs,max=Math.max,min=Math.min,hyp=Math.hypot;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI;};
const EL=.6,KY=sin(EL),KZ=cos(EL),INK='#1b1030';   // EL: So schräg schaut man auf die Figur (0 = von der Seite, 1,57 = genau von oben)

/* ================= Farben ================= */
const RGB=new Map(),TON=new Map();
const rgb=h=>{let c=RGB.get(h);if(!c){const s=h.length===4?h.replace(/[0-9a-f]/gi,'$&$&'):h;c=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));RGB.set(h,c);}return c;};
const mixc=(a,b,k)=>{const p=rgb(a),q=rgb(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('');};
/* Aus einer Farbe wird ein Satz: hi Licht, lo Schatten, ln Linie, k = Verlauf für Kugeln, w = Verlauf für Röhren und Glocken (beide für die Größe 1, werden gemerkt) */
function ton(g,h){
  let t=TON.get(h);if(t)return t;const c=rgb(h),L=(c[0]*.3+c[1]*.59+c[2]*.11)/255,hi=mixc(h,'#fff8e6',.2+.26*L),lo=mixc(h,'#2a1260',.3+.1*L),ln=mixc(h,INK,.74);
  const k=g.createRadialGradient(-.36,-.46,.04,-.04,-.06,1.1);k.addColorStop(0,hi);k.addColorStop(.38,h);k.addColorStop(.74,mixc(h,lo,.45));k.addColorStop(1,lo);
  const w=g.createLinearGradient(-1,0,1,0);w.addColorStop(0,mixc(h,lo,.3));w.addColorStop(.26,mixc(h,hi,.75));w.addColorStop(.52,h);w.addColorStop(1,lo);
  t={c:h,hi,lo,ln,k,w};TON.set(h,t);return t;
}
/* Aussehen der Figur, die gerade gebaut wird. C() tauscht feste Farben gegen die des Skins */
let SK=null,B=null,WEISS=false,HELL=0,DI=1,RAND=INK;   // HELL: alles etwas heller (Treffer beim Boss), DI: Dicke der Linien, RAND: Farbe des Umrisses
const C=c=>SK.m&&SK.m[c]||c;
const farbe=c=>WEISS?'#ffffff':c;

/* ================= Raum ================= */
/* Rahmen = drei Achsen (vorn, rechts, oben) und ein Ursprung. dreh() hängt einen neuen an: erst verschoben, dann gedreht um yaw (nach rechts), pit (Nase hoch), rol (nach rechts geneigt) */
const rahmen=(a,x=0,y=0,z=0)=>{const c=cos(a),s=sin(a);return[c,s,0,-s,c,0,0,0,1,x,y,z];};
function dreh(f,x,y,z,yaw=0,pit=0,rol=0){
  let[ax,ay,az,bx,by,bz,cx,cy,cz,ox,oy,oz]=f;ox+=x*ax+y*bx+z*cx;oy+=x*ay+y*by+z*cy;oz+=x*az+y*bz+z*cz;
  if(yaw){const c=cos(yaw),s=sin(yaw),p=ax,q=ay,r=az;ax=p*c+bx*s;ay=q*c+by*s;az=r*c+bz*s;bx=bx*c-p*s;by=by*c-q*s;bz=bz*c-r*s;}
  if(pit){const c=cos(pit),s=sin(pit),p=ax,q=ay,r=az;ax=p*c+cx*s;ay=q*c+cy*s;az=r*c+cz*s;cx=cx*c-p*s;cy=cy*c-q*s;cz=cz*c-r*s;}
  if(rol){const c=cos(rol),s=sin(rol),p=bx,q=by,r=bz;bx=p*c-cx*s;by=q*c-cy*s;bz=r*c-cz*s;cx=cx*c+p*s;cy=cy*c+q*s;cz=cz*c+r*s;}
  return[ax,ay,az,bx,by,bz,cx,cy,cz,ox,oy,oz];
}
const pt=(f,x,y,z)=>[f[9]+x*f[0]+y*f[3]+z*f[6],f[10]+x*f[1]+y*f[4]+z*f[7],f[11]+x*f[2]+y*f[5]+z*f[8]];
const sy=p=>p[1]*KY-p[2]*KZ,tief=p=>p[1]*KZ+p[2]*KY;   // Bildschirmhöhe und Tiefe eines Punkts (größer = näher am Betrachter)
const zw=(p,q,k)=>[mix(p[0],q[0],k),mix(p[1],q[1],k),mix(p[2],q[2],k)];

/* ================= Formen =================
   Jede Form legt ein Teil auf die Liste Q: d = Tiefe, path = Umriss, fill = Farbe, on = Bemalung danach. o: dz rückt es in der Tiefe vor, w = Dicke der Linie, ln = Linienfarbe, nc = ohne dicken Umriss */
let Q=[];
function teil(d,path,fill,o,col){const p={d:d+(o&&o.dz||0),path,fill,ln:o&&o.ln||null,col,w:o&&o.w!==undefined?o.w:1.1,nc:o&&o.nc||0,on:o&&o.on||null};Q.push(p);return p;}   // dick(g,d) = derselbe Umriss, um d größer. Wer das kann, bekommt seinen Rand durch Füllen statt durch Nachziehen, das ist halb so teuer
/* zwei Kreise mit gemeinsamer Hülle */
function huelle(g,x1,y1,r1,x2,y2,r2){
  const dx=x2-x1,dy=y2-y1,d=hyp(dx,dy);if(d<=abs(r1-r2)+.01){const a=r1>r2,x=a?x1:x2,y=a?y1:y2,r=a?r1:r2;g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);return;}
  const t=Math.atan2(dy,dx),b=Math.acos(clamp((r1-r2)/d,-1,1));g.moveTo(x1+cos(t+b)*r1,y1+sin(t+b)*r1);g.arc(x1,y1,r1,t+b,t-b+TAU);g.arc(x2,y2,r2,t-b,t+b);g.closePath();
}
/* Kugel oder Ei: Mitte x,y,z im Rahmen f, r Halbmesser (Zahl oder [vorn, seitlich, hoch]) */
function kugel(f,x,y,z,r,col,o){
  col=farbe(col);const rx=r[0]||r,ry=r[1]||r,rz=r[2]||r,m=pt(f,x,y,z),X=m[0],Y=sy(m),a1=f[0]*rx,a2=(f[1]*KY-f[2]*KZ)*rx,b1=f[3]*ry,b2=(f[4]*KY-f[5]*KZ)*ry,c1=f[6]*rz,c2=(f[7]*KY-f[8]*KZ)*rz;
  const p=a1*a1+b1*b1+c1*c1,q=a1*a2+b1*b2+c1*c2,s=a2*a2+b2*b2+c2*c2,h=(p+s)/2,e=hyp((p-s)/2,q),ra=Math.sqrt(h+e),rb=Math.sqrt(max(.01,h-e)),fi=.5*Math.atan2(2*q,p-s);
  const A=Math.sqrt(p),K=q/A,D=Math.sqrt(max(.01,s-K*K));
  const T=teil(tief(m),g=>{g.moveTo(X+cos(fi)*ra,Y+sin(fi)*ra);g.ellipse(X,Y,ra,rb,fi,0,TAU);},g=>{g.save();g.transform(A,K,0,D,X,Y);g.fillStyle=AC.lowFx?col:ton(g,col).k;g.beginPath();g.arc(0,0,1.004,0,TAU);g.fill();g.restore();},o,col);
  T.f=f;T.m=m;T.r=[rx,ry,rz];T.dick=(g,d)=>{g.moveTo(X+cos(fi)*(ra+d),Y+sin(fi)*(ra+d));g.ellipse(X,Y,ra+d,rb+d,fi,0,TAU);};return T;
}
/* Röhre durch Punkte im Raum (Arme, Beine, Schwänze, Locken): r = Dicke, Zahl oder je Punkt */
function rohr(ps,r,col,o){
  col=farbe(col);const n=ps.length,R=i=>r[i]!==undefined?r[i]:typeof r==='number'?r:r[r.length-1],S=ps.map(p=>[p[0],sy(p)]);let d=0;for(const p of ps)d+=tief(p);d/=n;
  const path=g=>{for(let i=1;i<n;i++)huelle(g,S[i-1][0],S[i-1][1],R(i-1),S[i][0],S[i][1],R(i));};
  // Licht und Schatten: möglichst in einem Zug, das ist viel billiger als ein Strich je Stück. Nur wo die Röhre deutlich dünner oder dicker wird, fängt ein neuer an
  const strich=(g,dx,dy,k,c)=>{g.strokeStyle=c;let i=0;while(i<n-1){let j=i,lo=R(i),hi=lo,su=lo;while(j<n-1){const q=R(j+1);if(j>i&&max(hi,q)>min(lo,q)*1.7)break;lo=min(lo,q);hi=max(hi,q);su+=q;j++;}
    g.lineWidth=su/(j-i+1)*2*k;g.beginPath();for(let m=i;m<=j;m++){const a=R(m),x=S[m][0]+dx*a,y=S[m][1]+dy*a;m>i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();i=j;}};
  const T=teil(d,path,g=>{const t=ton(g,col);g.fillStyle=col;g.beginPath();path(g);g.fill();if(AC.lowFx||o&&o.glatt)return;g.lineCap='round';g.globalAlpha*=.6;strich(g,.34,.38,.34,t.lo);strich(g,-.3,-.34,.24,t.hi);g.globalAlpha/=.6;},o,col);
  T.dick=(g,d)=>{for(let i=1;i<n;i++)huelle(g,S[i-1][0],S[i-1][1],R(i-1)+d,S[i][0],S[i][1],R(i)+d);};return T;
}
/* Glocke, Zylinder, Kegel: Ringe [Höhe, Halbmesser, nach vorn, nach rechts] entlang der Hochachse von f. o.sx/sy = Querschnitt gestreckt, o.cap = Farbe der Deckfläche oben, o.boden = Farbe der Öffnung unten */
function glocke(f,rs,col,o={}){
  col=farbe(col);const kx=o.sx||1,ky=o.sy||1,a1=f[0]*kx,a2=(f[1]*KY-f[2]*KZ)*kx,b1=f[3]*ky,b2=(f[4]*KY-f[5]*KZ)*ky,p=a1*a1+b1*b1,q=a1*a2+b1*b2,s=a2*a2+b2*b2,A=Math.sqrt(max(p,.0004)),K=q/A,D=Math.sqrt(max(.0009,s-K*K));
  let M=0,d=0;const P=rs.map(([z,r,x=0,y=0])=>pt(f,x,y,z)),X=P[0][0],Y=sy(P[0]);const R=rs.map((e,i)=>{const u=(P[i][0]-X)/A,v=(sy(P[i])-Y-K*u)/D;M=max(M,e[1]);d+=tief(P[i]);return[u,v,e[1]];});d/=rs.length;const n=R.length;
  const path=g=>{g.save();g.transform(A,K,0,D,X,Y);for(let i=1;i<n;i++)huelle(g,R[i-1][0],R[i-1][1],R[i-1][2],R[i][0],R[i][1],R[i][2]);g.restore();};
  const ring=(g,i,c)=>{g.save();g.transform(A,K,0,D,X,Y);g.beginPath();g.arc(R[i][0],R[i][1],max(.01,R[i][2]-.6),0,TAU);g.restore();g.fillStyle=farbe(c);g.fill();};
  const up=f[8]*KY+f[7]*KZ;   // schaut die Oberseite zum Betrachter?
  const T=teil(d,path,g=>{g.beginPath();path(g);g.save();g.transform(A*M,K*M,0,D,X,Y);g.fillStyle=AC.lowFx?col:ton(g,col).w;g.fill();g.restore();if(o.cap&&up>0)ring(g,n-1,o.cap);if(o.boden&&up<0)ring(g,0,o.boden);},o,col);
  // dicker: Die Ringe wachsen um d. Quer zur langen Seite sind sie flach gesehen, deshalb rücken der erste und der letzte zusätzlich auseinander, sonst wäre der Rand dort zu dünn
  const h=(p+s)/2,w=hyp((p-s)/2,q),G=Math.sqrt(h+w),fl=1-Math.sqrt(max(0,h-w))/G,ex=P[n-1][0]-X,ey=sy(P[n-1])-Y,el=hyp(ex,ey)||1,eu=ex/el*fl/A,ev=(ey/el*fl-K*eu)/D;
  T.dick=(g,d)=>{const e=d/G;g.save();g.transform(A,K,0,D,X,Y);for(let i=1;i<n;i++){const v=i===1?d:0,z=i===n-1?d:0;huelle(g,R[i-1][0]-eu*v,R[i-1][1]-ev*v,R[i-1][2]+e,R[i][0]+eu*z,R[i][1]+ev*z,R[i][2]+e);}g.restore();};
  T.f=f;T.rs=rs;T.kx=kx;T.ky=ky;return T;
}
/* Kasten mit der Mitte x,y,z und halben Kanten a (vorn), b (seitlich), c (hoch) */
function kasten(f,x,y,z,a,b,c,col,o={}){
  col=farbe(col);const E=[];for(const i of[-1,1])for(const j of[-1,1])for(const k of[-1,1])E.push(pt(f,x+i*a,y+j*b,z+k*c));const F=[];
  for(const[n,id,s]of[[0,[4,5,7,6],1],[0,[0,2,3,1],-1],[3,[2,6,7,3],1],[3,[0,1,5,4],-1],[6,[1,3,7,5],1],[6,[0,4,6,2],-1]]){const v=(f[n+1]*KZ+f[n+2]*KY)*s;if(v<=.02)continue;const l=clamp((-f[n]*.55*s)+(-f[n+1]*.1*s)+(f[n+2]*.75*s),-1,1);F.push([id.map(i=>[E[i][0],sy(E[i])]),l,n*s||s*.5]);}
  const poly=(g,q)=>{q.forEach((e,i)=>i?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1]));g.closePath();},path=g=>{for(const q of F)poly(g,q[0]);};
  const T=teil(tief(pt(f,x,y,z)),path,g=>{const t=ton(g,col);for(const[q,l]of F){g.beginPath();poly(g,q);g.fillStyle=l>.35?mixc(col,t.hi,.55):l>-.2?col:mixc(col,t.lo,.65);g.fill();g.strokeStyle=t.ln;g.globalAlpha*=.55;g.lineWidth=.9;g.stroke();g.globalAlpha/=.55;}},o,col);
  T.f=f;T.c=[x,y,z];T.h=[a,b,c];return T;
}
/* Blatt, Flamme, Ohr, Stachel: von a nach b, w = halbe Breite, m = wo es am dicksten ist (0 bis 1), o.eck = gerade Kanten, o.krumm = seitlich gebogen */
function blatt(a,b,w,col,o={}){
  col=farbe(col);const x0=a[0],y0=sy(a),x1=b[0],y1=sy(b),dx=x1-x0,dy=y1-y0,l=hyp(dx,dy)||.01,nx=-dy/l,ny=dx/l,m=o.m===undefined?.4:o.m,kr=o.krumm||0,mx=x0+dx*m+nx*kr,my=y0+dy*m+ny*kr,e=o.stumpf||0;
  const path=(g,k=1)=>{const W=w*k,X=x0+dx*(1-k)*.35,Y=y0+dy*(1-k)*.35,U=x1-dx*(1-k)*.35,V=y1-dy*(1-k)*.35;
    if(o.eck){g.moveTo(X-nx*W*e,Y-ny*W*e);g.lineTo(mx-nx*W,my-ny*W);g.lineTo(U,V);g.lineTo(mx+nx*W,my+ny*W);g.lineTo(X+nx*W*e,Y+ny*W*e);g.closePath();return;}
    g.moveTo(X-nx*W*e,Y-ny*W*e);g.quadraticCurveTo(mx-nx*W*1.9-dx*.12,my-ny*W*1.9-dy*.12,U,V);g.quadraticCurveTo(mx+nx*W*1.9-dx*.12,my+ny*W*1.9-dy*.12,X+nx*W*e,Y+ny*W*e);g.closePath();};
  const T=teil((tief(a)+tief(b))/2,path,g=>{const t=ton(g,col);g.fillStyle=col;g.beginPath();path(g);g.fill();
    if(o.in){g.fillStyle=farbe(o.in);g.beginPath();path(g,o.ik||.55);g.fill();}
    else if(!AC.lowFx){g.fillStyle=nx*.5+ny*.8<0?t.hi:t.lo;g.globalAlpha*=.5;g.beginPath();g.moveTo(x0,y0);if(o.eck){g.lineTo(mx+nx*w,my+ny*w);g.lineTo(x1,y1);}else g.quadraticCurveTo(mx+nx*w*1.8-dx*.12,my+ny*w*1.8-dy*.12,x1,y1);g.closePath();g.fill();g.globalAlpha/=.5;}},o,col);
  const vx=dx/l,vy=dy/l;T.dick=(g,d)=>{const X=x0-vx*d,Y=y0-vy*d,U=x1+vx*d*.6,V=y1+vy*d*.6,h=w*e+d*.8;   // ringsum d größer, an der Spitze rund wie ein nachgezogener Strich
    if(o.eck){const W=w+d*1.1;g.moveTo(X-nx*h,Y-ny*h);g.lineTo(mx-nx*W,my-ny*W);g.lineTo(U-nx*d*.8,V-ny*d*.8);g.lineTo(U+nx*d*.8,V+ny*d*.8);g.lineTo(mx+nx*W,my+ny*W);g.lineTo(X+nx*h,Y+ny*h);g.closePath();return;}
    const W=w*1.9+d*2.1;g.moveTo(X-nx*h,Y-ny*h);g.quadraticCurveTo(mx-nx*W-dx*.12,my-ny*W-dy*.12,U-nx*d*.75,V-ny*d*.75);g.lineTo(U+nx*d*.75,V+ny*d*.75);g.quadraticCurveTo(mx+nx*W-dx*.12,my+ny*W-dy*.12,X+nx*h,Y+ny*h);g.closePath();};return T;
}
/* Fläche durch Punkte im Rahmen f (Umhang, Mantelschöße, Flügel). o.innen = Farbe der Rückseite, o.rund = weiche Kanten */
function flaeche(f,ps,col,o={}){
  const W=ps.map(p=>pt(f,p[0],p[1],p[2])),S=W.map(p=>[p[0],sy(p)]),n=S.length;let d=0,ar=0;for(let i=0;i<n;i++){d+=tief(W[i]);const q=S[(i+1)%n];ar+=S[i][0]*q[1]-q[0]*S[i][1];}
  const c=farbe(o.innen&&ar<0?o.innen:col),path=g=>{if(!o.rund){S.forEach((e,i)=>i?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1]));g.closePath();return;}
    for(let i=0;i<n;i++){const p=S[i],q=S[(i+1)%n],x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;if(!i){const r=S[n-1];g.moveTo((r[0]+p[0])/2,(r[1]+p[1])/2);}g.quadraticCurveTo(p[0],p[1],x,y);}g.closePath();};
  return teil(d/n,path,g=>{g.fillStyle=c;g.beginPath();path(g);g.fill();},o,c);
}
/* ----- Steine und Kristalle: Körper mit flachen Kanten, jede Fläche hat ihre eigene Helligkeit ----- */
/* Rohling: ri = Ringe [Höhe, Halbmesser] von oben (1) nach unten (-1), n Ecken je Ring, s = Zufallszahl, b = wie verbeult. Wird einmal gerechnet und gemerkt. V Ecken, F Flächen */
const NETZE={},STUFEN=new Map();
function rohling(art,ri,n,s,b){
  if(NETZE[art])return NETZE[art];let q=s*7919+17;const z=()=>(q=q*16807%2147483647)/2147483647-.5,V=[],F=[Array.from({length:n},(_,i)=>i)],m=ri.length;
  for(const[h,w]of ri)for(let i=0;i<n;i++){const a=(i+z()*b*2)/n*TAU,e=w*(1+z()*b);V.push([cos(a)*e,sin(a)*e,h+z()*b*.5]);}
  for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n;F.push([j*n+i,j*n+n+i,j*n+n+k,j*n+k]);}
  F.push(Array.from({length:n},(_,i)=>m*n-1-i));return NETZE[art]={V,F,n};
}
/* Farbe einer Fläche: l von -1 (im Schatten) bis 1 (zum Licht) in neun Stufen, auf schwachen Geräten in drei */
function stufe(h,l){
  let s=STUFEN.get(h);if(!s){s=[];for(let i=0;i<9;i++){const k=i/8;s.push(k<.45?mixc(mixc(h,'#2a1260',.6),h,k/.45):mixc(h,'#fffaf0',(k-.45)/.55*.6));}STUFEN.set(h,s);}
  const i=clamp(Math.round((l+.62)/1.5*8),0,8);return s[AC.lowFx?i<3?1:i<6?4:7:i];
}
/* Umriss einer Punktwolke (konvexe Hülle), rechtsherum wie die Kreise */
function umriss(S){
  const P=S.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=[],kr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  for(const p of P){while(h.length>1&&kr(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);}
  const n=h.length+1;for(let i=P.length-2;i>=0;i--){const p=P[i];while(h.length>=n&&kr(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);}h.pop();return h;
}
/* Netz N mit der Mitte x,y,z im Rahmen f, r = Halbmesser (Zahl oder [vorn, seitlich, hoch]). o.hell = heller, o.kante = Farbe der Glanzkante oben. Bemalen mit auf() wie bei einer Kugel */
function netz(f,x,y,z,r,N,col,o={}){
  col=farbe(col);const rx=r[0]||r,ry=r[1]||r,rz=r[2]||r,m=pt(f,x,y,z),W=N.V.map(v=>pt(f,x+v[0]*rx,y+v[1]*ry,z+v[2]*rz)),S=W.map(p=>[p[0],sy(p)]),L=new Map(),he=(o.hell||0)+HELL;let oben=0;
  N.F.forEach((q,j)=>{let a=0,b=0,c=0;for(let i=0,n=q.length;i<n;i++){const p=W[q[i]],s=W[q[(i+1)%n]];a+=(p[1]-s[1])*(p[2]+s[2]);b+=(p[2]-s[2])*(p[0]+s[0]);c+=(p[0]-s[0])*(p[1]+s[1]);}
    const l=hyp(a,b,c);if(l<.01||b*KZ+c*KY<=0)return;if(!j)oben=1;const h=stufe(col,(-.5*a+.14*b+.82*c)/l+he),w=L.get(h);w?w.push(q):L.set(h,[q]);});   // gleich helle Flächen kommen in einen Zug, das spart
  const P=umriss(S),n=P.length,O=P.map((e,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],x1=e[1]-a[1],y1=a[0]-e[0],l1=hyp(x1,y1)||1,x2=b[1]-e[1],y2=e[0]-b[0],l2=hyp(x2,y2)||1,X=x1/l1+x2/l2,Y=y1/l1+y2/l2,l=hyp(X,Y)||1,k=1/(l*max(.55,l/2));return[X*k,Y*k];});
  const zug=(g,q)=>{q.forEach((i,j)=>j?g.lineTo(S[i][0],S[i][1]):g.moveTo(S[i][0],S[i][1]));g.closePath();},path=g=>{P.forEach((e,i)=>i?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1]));g.closePath();};
  const T=teil(tief(m),path,g=>{g.fillStyle=stufe(col,-.4);g.beginPath();path(g);g.fill();for(const[c,w]of L){g.fillStyle=c;g.beginPath();for(const q of w)zug(g,q);g.fill();}if(o.kante&&oben&&!AC.lowFx){g.strokeStyle=o.kante;g.lineWidth=1.1*DI;g.beginPath();zug(g,N.F[0]);g.stroke();}},o,col);
  T.dick=(g,d)=>{P.forEach((e,i)=>i?g.lineTo(e[0]+O[i][0]*d,e[1]+O[i][1]*d):g.moveTo(e[0]+O[i][0]*d,e[1]+O[i][1]*d));g.closePath();};
  T.f=f;T.m=m;T.r=[rx,ry,rz];T.S=S;T.W=W;T.N=N;return T;
}
/* Malen auf einer Kugel: an der Stelle yaw (nach rechts, von vorn gesehen) und pit (nach oben). fn malt um 0/0, die Verzerrung der Rundung kommt von selbst. Auf der abgewandten Seite passiert nichts */
function auf(g,p,yaw,pit,fn,rand=.06){
  const f=p.f,[rx,ry,rz]=p.r,cy=cos(yaw),s=sin(yaw),cp=cos(pit),sp=sin(pit),L=(x,y,z)=>[x*f[0]+y*f[3]+z*f[6],x*f[1]+y*f[4]+z*f[7],x*f[2]+y*f[5]+z*f[8]];
  const m=L(rx*cy*cp,-ry*s*cp,rz*sp),u=L(-s*rx,-cy*ry,0),v=L(cy*sp*rx,-s*sp*ry,-cp*rz),lu=hyp(...u),lv=hyp(...v),a=u[0]/lu,b=(u[1]*KY-u[2]*KZ)/lu,c=v[0]/lv,d=(v[1]*KY-v[2]*KZ)/lv,det=a*d-b*c;
  if(det<rand)return false;g.save();g.transform(a,b,c,d,p.m[0]+m[0],sy(p.m)+m[1]*KY-m[2]*KZ);fn(g,det);g.restore();return true;
}
/* dasselbe auf einer Glocke: yaw und Höhe z */
function aufG(g,p,yaw,z,fn,rand=.06){
  const f=p.f,rs=p.rs;let i=1;while(i<rs.length-1&&rs[i][0]<z)i++;const A=rs[i-1],E=rs[i],k=clamp((z-A[0])/((E[0]-A[0])||1),0,1),r=mix(A[1],E[1],k),ox=mix(A[2]||0,E[2]||0,k),oy=mix(A[3]||0,E[3]||0,k),cy=cos(yaw),s=sin(yaw),dr=(E[1]-A[1])/((E[0]-A[0])||1);
  const L=(x,y,q)=>[x*f[0]+y*f[3]+q*f[6],x*f[1]+y*f[4]+q*f[7],x*f[2]+y*f[5]+q*f[8]],m=pt(f,ox+r*cy*p.kx,oy-r*s*p.ky,z),u=L(-s*p.kx,-cy*p.ky,0),v=L(-cy*dr*p.kx,s*dr*p.ky,-1),lu=hyp(...u),lv=hyp(...v);
  const a=u[0]/lu,b=(u[1]*KY-u[2]*KZ)/lu,c=v[0]/lv,d=(v[1]*KY-v[2]*KZ)/lv,det=a*d-b*c;if(det<rand)return false;g.save();g.transform(a,b,c,d,m[0],sy(m));fn(g,det);g.restore();return true;
}
/* Linie auf einer Glocke von [yaw, z] über viele Punkte, was hinten liegt, fällt weg (Streifen, Rippen, Nähte) */
function aufL(g,p,ps,col,w){
  const f=p.f,rs=p.rs;g.strokeStyle=col;g.lineWidth=w;g.beginPath();let n=0;
  for(const[yaw,z]of ps){let i=1;while(i<rs.length-1&&rs[i][0]<z)i++;const A=rs[i-1],E=rs[i],k=clamp((z-A[0])/((E[0]-A[0])||1),0,1),r=mix(A[1],E[1],k),c=cos(yaw),s=sin(yaw),q=pt(f,mix(A[2]||0,E[2]||0,k)+r*c*p.kx,mix(A[3]||0,E[3]||0,k)-r*s*p.ky,z),v=(c*f[1]-s*f[4])*KZ+(c*f[2]-s*f[5])*KY-(E[1]-A[1])/((E[0]-A[0])||1)*(f[8]*KY+f[7]*KZ);
    if(v<-.05){n=0;continue;}n++?g.lineTo(q[0],sy(q)):g.moveTo(q[0],sy(q));}
  g.stroke();
}
/* Bemalung auf einer Seite des Kastens p: 0 vorn, 1 hinten, 2 rechts, 3 links, 4 oben. Mitte der Seite bei 0/0, x nach rechts, y nach unten, wenn man davor steht */
function aufK(g,p,n,fn){
  const f=p.f,[x,y,z]=p.c,[a,b,c]=p.h,m=pt(f,...[[x+a,y,z],[x-a,y,z],[x,y+b,z],[x,y-b,z],[x,y,z+c]][n]),L=(i,s)=>[f[i]*s,f[i+1]*s,f[i+2]*s],[N,U,V]=[[L(0,1),L(3,-1),L(6,-1)],[L(0,-1),L(3,1),L(6,-1)],[L(3,1),L(0,1),L(6,-1)],[L(3,-1),L(0,-1),L(6,-1)],[L(6,1),L(3,-1),L(0,1)]][n];
  if(N[1]*KZ+N[2]*KY<.05)return;g.save();g.transform(U[0],sy(U),V[0],sy(V),m[0],sy(m));fn(g);g.restore();
}
/* innerhalb der Form malen */
function innen(g,p,fn){g.save();g.beginPath();p.path(g);g.clip();fn(g);g.restore();}
const kreis=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU);},oval=(g,x,y,a,b,w=0)=>{g.beginPath();g.ellipse(x,y,a,b,w,0,TAU);};
function herz(g,x,y,s){g.beginPath();g.moveTo(x,y+s*.95);g.bezierCurveTo(x-s*1.6,y-s*.1,x-s*.85,y-s*1.2,x,y-s*.35);g.bezierCurveTo(x+s*.85,y-s*1.2,x+s*1.6,y-s*.1,x,y+s*.95);}
function stern(g,x,y,r,k=.46,n=5,w=-PI/2){g.beginPath();for(let i=0;i<n*2;i++){const a=w+i*PI/n,q=i%2?r*k:r;i?g.lineTo(x+cos(a)*q,y+sin(a)*q):g.moveTo(x+cos(a)*q,y+sin(a)*q);}g.closePath();}
/* Flaches Teil, das immer zum Betrachter zeigt: Mitte p im Raum, um w gedreht. form(g) = Umriss um 0/0, mal(g) = Inneres */
function bild(p,w,form,mal,col,o){const X=p[0],Y=sy(p),rein=(g,fn)=>{g.save();g.translate(X,Y);g.rotate(w);fn(g);g.restore();};return teil(tief(p),g=>rein(g,form),g=>rein(g,g=>{if(col){g.fillStyle=farbe(col);g.beginPath();form(g);g.fill();}if(mal&&!WEISS)mal(g);}),o,col||'#ffffff');}
AC.FigurLabor={rahmen,dreh,pt,kugel,rohr,glocke,kasten,blatt,flaeche};
/* ================= Haltung =================
   Z = Zustand: a Blickrichtung im Raum, da Laufrichtung dagegen, rw -1 = läuft rückwärts, w Schrittphase, mv wie stark sie läuft (0 bis 1), hop Hüpfen, at Angriff (1 bis 0), hu getroffen, ju Jubel, sd traurig, dd besiegt, ohne = ohne Waffe
   Rahmen: G Boden, H Hüfte, T Rumpf (Ursprung an der Hüfte), K Kopf (Ursprung in seiner Mitte), W Waffe (x zeigt genau dorthin, wohin geschossen wird) */
let Z={},G,H,T,K,W;
const FIG=AC.FIG={},F0={blink:false,hurt:0,atk:0,dead:false,sad:false,emo:'',t:0};let F=F0;
const raum=ang=>Math.atan2(sin(ang)/KY,cos(ang));   // Richtung auf dem Bildschirm → Richtung im Raum, damit die Waffe auch schräg genau auf der Schusslinie liegt
function haltung(m,ang,walk,o){
  const t=o.t||0,a=raum(ang),dd=F.dead?1:0,mv=dd?0:o.mv===undefined?1:o.mv,sn=sin(walk),cs=cos(walk),hu=F.hurt,sd=!dd&&(F.sad||F.emo==='cry')?1:0,ju=o.cheer||0,at=o.atk||0;let da=0,rw=1;
  if(mv>0&&o.ga!==undefined){da=wrap(raum(o.ga)-a);if(abs(da)>1.7){da=wrap(da+PI);rw=-1;}}
  const atem=sin(t*2.6)*(1-mv),hop=abs(sn)*(m.hop===undefined?2.2:m.hop)*mv,dev=wrap(a-PI/2),hd=dev*(1-.7*(1+cos(dev))/2),lach=F.emo==='laugh'?abs(sin(t*13))*1.6:0;
  Z={hz:m.h,t,a,da,rw,w:walk,sn,cs,mv,hop,at,hu,ju,sd,dd,atem,ohne:!!o.noWeapon||!!dd,bx:clamp((hd-dev)*1.15,-1,1),by:.25*sin(a)};
  Z.kd=PI/2+hd+sin(t*.9)*.05*(1-mv);G=rahmen(a);const z=m.h+hop+lach-dd*1;
  H=dreh(rahmen(a+da*.6,0,0,z),0,0,0,0,0,sn*.05*mv);
  T=dreh(rahmen(a,0,0,z+atem*.25),0,0,0,cs*.12*mv,-(m.v||0)-.1*mv*rw*cos(da)+.2*hu+.08*at-.16*sd+.08*ju,-sn*.05*mv+(m.wank?sin(t*1.7)*m.wank:0));
  const n=pt(T,m.kx||0,0,m.r);
  K=dreh(dreh(rahmen(Z.kd,n[0],n[1],n[2]),0,0,0,0,.3*(1+cos(dev))/2+.2*hu-.34*sd+.1*ju+(lach?.16:0)-(m.kn||0),sin(t*1.25)*.035*(1-mv)+sn*.04*mv+(m.wank?-sin(t*1.7+.5)*m.wank*.8:0)),0,0,m.k+atem*.25);
  const w=m.w||[6,0,20],matt=ju?0:sd||dd?1:0;
  W=dreh(rahmen(a),w[0]-at*(m.rs===undefined?4:m.rs)-ju*(w[0]-2),w[1]+ju*(m.jy===undefined?12:m.jy),w[2]+hop*.6+atem*.35+lach+ju*(9+sin(t*9)*1.4)-matt*3,0,ju?1.32+sin(t*9)*.1:at*(m.rh||0)-matt*.45,0);
}
/* mittleres Gelenk (Ellbogen, Knie) zwischen p und q, beide Hälften l lang, es zeigt zu pol */
function knick(p,q,l,pol){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],dd=x*x+y*y+z*z||.01,h=Math.sqrt(max(0,l*l-dd/4)),k=(pol[0]*x+pol[1]*y+pol[2]*z)/dd,a=pol[0]-x*k,b=pol[1]-y*k,c=pol[2]-z*k,n=hyp(a,b,c)||1;
  return[(p[0]+q[0])/2+a/n*h,(p[1]+q[1])/2+b/n*h,(p[2]+q[2])/2+c/n*h];
}
/* weicher Bogen von p über m nach q (n Punkte) */
const bogen=(p,m,q,n=5)=>{const c=[m[0]*2-(p[0]+q[0])/2,m[1]*2-(p[1]+q[1])/2,m[2]*2-(p[2]+q[2])/2],r=[];for(let i=0;i<n;i++){const k=i/(n-1);r.push(zw(zw(p,c,k),zw(c,q,k),k));}return r;};
/* Zwei Beine mit Schuhen. b Abstand, r Dicke, col Farbe, fuss Schuhfarbe, fg [lang, breit, hoch], s Schrittlänge, hub wie hoch sie heben, bau(s, Rahmen des Fußes) für eigene Füße */
function beine(o){
  const m=Z.mv,A=(o.s||9)*m,S=rahmen(Z.a+Z.da),fg=o.fg||[6.2,4,3.3],r=o.r||3.3,L=o.l||(Z.hz-3.8)*.54,hang=Z.dd||Z.ju>.5&&o.luft;
  for(const s of[-1,1]){
    const p=Z.w+(s>0?0:PI),c=cos(p),q=sin(p),hoch=clamp(q*2+.5,0,1),x=hang?-2+sin(Z.t*3+s)*1.5:-c*A*Z.rw+(o.x||0)+(1-m)*(s>0?-.6:.8),z=hang?2.5:max(0,q)*(o.hub||6)*m,f=dreh(S,x,s*(o.b+(1-m)*.5),fg[2]*.72+z,s*(1-m)*.32,hang?-.7:-c*.5*m*hoch*Z.rw);
    const hf=pt(H,0,s*o.b*.85,o.hz||0),kn=pt(f,-fg[0]*.25,0,fg[2]*.5),pol=[S[0]*2+S[3]*s*.5,S[1]*2+S[4]*s*.5,0];
    rohr(o.krumm?bogen(hf,knick(hf,kn,L,pol.map(v=>v*o.krumm)),kn,4):[hf,knick(hf,kn,L,pol),kn],o.rr||[r*1.08,r,r*.9],o.col,o.o);
    if(o.stiefel){const kk=zw(knick(hf,kn,L,pol),kn,.3);rohr([kk,kn],[r*1.35,r*1.3],o.stiefel,{dz:.3});}
    if(o.bau)o.bau(s,f);else if(o.fuss){kugel(f,fg[0]*.22,0,0,fg,o.fuss,{dz:.6});if(o.sohle)kugel(f,fg[0]*.22,0,-fg[2]*.55,[fg[0]*1.02,fg[1]*1.02,fg[2]*.42],o.sohle,{dz:.3,w:.7});}
  }
}
/* Schulter der Seite s (1 rechts, -1 links), sch=[nach vorn, zur Seite, hoch] im Rumpf */
const SCH=[0,7.5,10.5];
/* Arm von der Schulter zur Hand (Punkt im Raum). r Dicke, l halbe Länge, col Ärmel, hand Farbe, hr Größe, sch Schulter, aerm = [Farbe, Anteil] für kurze Ärmel */
function arm(s,hd,o){
  const q=o.sch||SCH,sh=pt(T,q[0],s*q[1],q[2]),l=o.l||8.6,r=o.r||2.9,m=knick(sh,hd,l,[T[3]*s*1.1-T[0]*.5,T[4]*s*1.1-T[1]*.5,-1]),ps=bogen(sh,m,hd,5);
  rohr(ps,[r*1.1,r*1.05,r,r*.95,r*.9],o.col,o.o);
  if(o.aerm)rohr(ps.slice(0,3),[r*1.45,r*1.5,r*1.55],o.aerm,{dz:.5});
  if(o.hand)kugel(rahmen(Z.a,hd[0],hd[1],hd[2]),0,0,0,o.hr||3.7,o.hand,{dz:o.hdz===undefined?1.2:o.hdz});
  return ps;
}
/* Wo eine freie Hand gerade ist: schwingt beim Laufen, geht beim Jubeln hoch, hängt, wenn sie traurig ist */
function frei(s,o={}){
  const q=o.sch||SCH,l=(o.l||8.6)*1.75,ju=Z.ju,hu=Z.hu,sw=Z.cs*s*.75*Z.mv;
  if(Z.dd)return pt(T,l*.55,s*(q[1]+1),q[2]-l*.7+sin(Z.t*3+s)*1.4);
  if(ju>.3)return pt(T,2,s*(q[1]+l*.45),q[2]+l*.82+sin(Z.t*11+s)*1.8);
  if(hu>.3)return pt(T,l*.2,s*(q[1]+l*.75),q[2]+l*.35);
  if(F.emo==='cry')return pt(K,o.weinX||12,s*5.2,-2.5);
  const w=sw+(o.vor||.12),k=Z.sd?.1:.32;return pt(T,sin(w)*l*(1-k*.2),s*(q[1]+l*k),q[2]-cos(w)*l*.92);
}

/* ================= Gesicht ================= */
function zug(g,c,w,...p){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);if(p.length===6&&p.krumm!==0)g.quadraticCurveTo(p[2],p[3],p[4],p[5]);g.stroke();}
const linie=(g,c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[0],p[1]);g.stroke();};
/* Punkt auf der Kugel p (Bildschirm) und ein Band oder Fleck aus solchen Punkten [yaw, pit]. Was hinten liegt, fällt weg */
const auf0=(p,yaw,pit,k=1)=>{const c=cos(pit);return pt(p.f,...[0,0,0].map((_,i)=>[cos(yaw)*c*p.r[0],-sin(yaw)*c*p.r[1],sin(pit)*p.r[2]][i]*k));};
function fleck(g,p,ps,col){const f=p.f,o=[p.m[0]-pt(f,0,0,0)[0],p.m[1]-pt(f,0,0,0)[1],p.m[2]-pt(f,0,0,0)[2]];g.fillStyle=col;g.beginPath();let n=0;for(const[y,q]of ps){const c=auf0(p,y,q),v=[c[0]-f[9],c[1]-f[10],c[2]-f[11]];if(v[1]*KZ+v[2]*KY<-p.r[1]*.12)continue;const e=[c[0]+o[0],c[1]+o[1],c[2]+o[2]];n++?g.lineTo(e[0],sy(e)):g.moveTo(e[0],sy(e));}g.closePath();g.fill();}
function band(g,p,y0,y1,p0,p1,col,n=12){const a=[],b=[];for(let i=0;i<=n;i++){const y=mix(y0,y1,i/n);a.push([y,p1]);b.unshift([y,p0]);}innen(g,p,g=>fleck(g,p,a.concat(b),col));}
/* Ein Auge bei 0/0, s = Seite auf dem Bildschirm. o: r Größe, ink Linie, white, pupil, brow Braue, zorn = schaut immer grimmig, lid = halb geschlossen (0 bis 1), pr = Größe der Pupille, wimper Farbe */
function auge(g,s,o){
  const r=o.r||4.1,ink=o.ink||'#1a1a1a',E=F.emo;g.lineCap=g.lineJoin='round';
  if(F.dead){linie(g,ink,2.1,-r*.66,-r*.66,r*.66,r*.66);linie(g,ink,2.1,r*.66,-r*.66,-r*.66,r*.66);return;}
  if(F.hurt>.3)linie(g,ink,2.1,s*r*.7,-r*.78,-s*r*.6,0,s*r*.7,r*.78);
  else if(E==='laugh')zug(g,ink,2.2,-r*.9,r*.5,0,-r*1.5,r*.9,r*.5);
  else if(E==='love'){herz(g,0,0,r*1.1*(1+.13*sin(F.t*9)));g.fillStyle='#ff2f63';g.fill();g.fillStyle='rgba(255,255,255,.8)';kreis(g,-r*.4,-r*.35,r*.2);g.fill();}
  else if(E==='cry'){const l=r*2.3+sin(F.t*9+s)*1.2;g.fillStyle='#4fb9ff';g.beginPath();g.roundRect(-r*.5,0,r,l,r*.5);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.fillRect(-r*.24,r*.4,r*.28,l-r);zug(g,ink,2.2,-s*r*.8,-r*.6,s*r*.1,-r*.35,s*r*.95,r*.4);}
  else if(F.blink)zug(g,ink,1.9,-r,0,0,r*.6,r,0);
  else if(o.mal)o.mal(g,s,r);
  else{
    const ry=r*1.14*(E==='angry'?.74:F.atk>0?.84:F.sad?.86:1),px=Z.bx*r*.42,py=Z.by*r*.4+(F.sad?r*.3:0),pr=r*(o.pr||.56);
    g.save();oval(g,0,0,r,ry);g.fillStyle=o.white||'#fff';g.fill();g.save();g.clip();
    if(o.adern){g.strokeStyle='#ff6a5a';g.lineWidth=.7;for(const w of[.5,1.4,2.7,3.6,5.2]){g.beginPath();g.moveTo(cos(w)*r,sin(w)*ry);g.quadraticCurveTo(cos(w+.3)*r*.8,sin(w+.3)*ry*.8,cos(w)*r*.6,sin(w)*ry*.6);g.stroke();}}
    g.fillStyle=o.pupil||'#1a1a1a';if(o.schlitz)oval(g,px,py,pr*.42,ry*.86);else kreis(g,px,py,pr);g.fill();if(o.iris){g.fillStyle=o.iris;kreis(g,px,py+pr*.25,pr*.55);g.fill();}
    g.fillStyle='rgba(20,10,50,.16)';g.fillRect(-r,-ry,r*2,ry*.5);g.fillStyle='#fff';kreis(g,px+pr*.38,py-pr*.45,pr*.42);g.fill();
    if(o.lid){g.fillStyle=o.lidc||B.color;g.fillRect(-r-1,-ry-1,r*2+2,ry*2*o.lid+1);linie(g,ink,1.1,-r,-ry+ry*2*o.lid,r,-ry+ry*2*o.lid);}
    g.restore();oval(g,0,0,r,ry);g.strokeStyle=o.rim||'rgba(20,8,40,.62)';g.lineWidth=.95;g.stroke();if(o.wimper)for(const k of[.25,.75])linie(g,o.wimper,1.4,s*cos(k)*r,-sin(k)*ry-.2,s*cos(k)*(r+2.6),-sin(k)*(ry+2.4)-.6);g.restore();
  }
  if((o.brow||E==='angry')&&E!=='love'){const an=E==='angry'?1.5:E==='laugh'?-.5:E==='cry'?-1.3:F.sad?-1:o.zorn||F.atk>0?1:o.bq||0,y=-r*1.14-(o.by||1.9);linie(g,o.brow||ink,o.bw||(E==='angry'?2.7:2.2),s*(r+.6),y-an*1.6,-s*(r*.72),y+.6+an*1.6);}
}
/* Bemalung an der Stelle yaw/pit, auf einer Kugel oder auf einer Glocke (die hat dafür gz = Höhe des Gesichts, gs = Punkte je Winkeleinheit) */
const setz=(g,p,yaw,pit,fn)=>p.rs?aufG(g,p,yaw,p.gz+pit*p.gs,fn):auf(g,p,yaw,pit,fn);
/* Ganzes Gesicht auf der Kugel oder Glocke p. gap Abstand der Augen (Winkel), y Höhe, mund Art, mc Farbe, mw Breite, my Höhe, rot = Wangen */
function gesicht(g,p,o){
  const gap=o.gap||.4,y=o.y||0;
  if(o.rot)for(const s of[-1,1])setz(g,p,s*(gap+.32),y-.36,g=>{g.fillStyle=o.rot;oval(g,0,0,2.7,1.8);g.fill();});
  if(o.nase)setz(g,p,0,o.ny===undefined?-.18:o.ny,o.nase);
  if(o.mund!==0)setz(g,p,o.mx||0,o.my===undefined?-.5:o.my,g=>AC.mund(g,0,0,o.mc||'#3a1408',o.mund||'smile',o.mw||3));
  for(const s of[-1,1])setz(g,p,s*gap,y,g=>auge(g,s,s<0&&o.links?Object.assign({},o,o.links):o));
}

/* ================= Mützen aus Skins ================= */
/* z = Höhe der Krempe über der Kopfmitte, s = Größe, x = nach hinten versetzt */
function muetze(art,z,s,x=0){
  const f=dreh(K,x,0,z,0,.12),t=Z.t,w=sin(t*2.3)*.8+Z.sn*Z.mv*1.2;
  if(art==='santa'){
    glocke(f,[[0,11.6*s],[4*s,10.6*s,-.6*s],[8.5*s,8*s,-2.6*s],[12*s,5.2*s,-6*s]],'#f03a40',{dz:3});
    rohr([pt(f,-6.4*s,0,12*s),pt(f,-11*s,w*s,12.2*s),pt(f,-15*s,w*1.8*s,8*s)],[4.6*s,3.4*s,2.2*s],'#f03a40',{dz:2.6});kugel(f,-16*s,w*2*s,5*s,3.7*s,'#ffffff',{dz:3});
    glocke(f,[[-2.6*s,11.6*s],[-1.2*s,12.9*s],[1.2*s,12.9*s],[1.8*s,12*s]],'#ffffff',{dz:2});
  }else if(art==='crown'){
    glocke(f,[[0,9.6*s],[5*s,10.4*s]],'#ffc93a',{dz:2,cap:'#b87408',on:(g,p)=>{for(let i=0;i<8;i++)aufG(g,p,i*PI/4,2.3*s,g=>{g.fillStyle=i%2?'#ffffff':'#e23b46';kreis(g,0,0,1.5*s);g.fill();});}});
    for(let i=0;i<8;i++){const a=i*PI/4,c=cos(a),q=sin(a),e=pt(f,c*11.4*s,q*11.4*s,12.4*s);blatt(pt(f,c*10.3*s,q*10.3*s,4*s),e,2.9*s,'#ffc93a',{eck:1,m:.05,stumpf:1,dz:2.4});kugel(rahmen(0,...e),0,0,0,1.5*s,i%2?'#ff6a8a':'#7fe8ff',{dz:2.6,w:.7});}
  }else if(art==='party'){
    glocke(f,[[0,8.8*s],[19*s,.8*s]],'#16b4c8',{dz:2,on:(g,p)=>innen(g,p,g=>{const q=pt(f,0,0,0),e=pt(f,0,0,19*s),x=q[0],y=sy(q),dx=e[0]-x,dy=sy(e)-y;g.lineWidth=3*s;for(let i=0;i<5;i++){const k=i*.24;g.strokeStyle=i%2?'#ff4f8b':'#ffd23f';g.beginPath();g.moveTo(x+dx*k-12*s,y+dy*k+5*s);g.lineTo(x+dx*k+12*s,y+dy*k-3*s);g.stroke();}})});
    const e=pt(f,0,0,19*s);teil(tief(e)+3,g=>{},g=>{for(let i=0;i<9;i++){const a=i/9*TAU+.3,q=(4+sin(t*3+i*2)*.6)*s;linie(g,['#ffd23f','#ff4f8b','#fff'][i%3],1.7*s,e[0],sy(e),e[0]+cos(a)*q,sy(e)+sin(a)*q);}},{w:0,nc:1},'#fff');
  }
}

/* ================= Zeichnen ================= */
function malen(g){
  Q.sort((a,b)=>a.d-b.d);g.lineCap=g.lineJoin='round';
  g.fillStyle=RAND;g.beginPath();for(const p of Q)if(!p.nc&&p.dick)p.dick(g,2.2*DI);g.fill();g.strokeStyle=RAND;g.lineWidth=4.4*DI;g.beginPath();for(const p of Q)if(!p.nc&&!p.dick)p.path(g);g.stroke();
  for(const p of Q){if(p.w>0){const c=p.ln||ton(g,p.col).ln;g.beginPath();if(p.dick){g.fillStyle=c;p.dick(g,p.w*DI);g.fill();}else{g.strokeStyle=c;g.lineWidth=p.w*2*DI;p.path(g);g.stroke();}}p.fill(g);if(p.on)p.on(g,p);if(SK.stars&&!WEISS&&p.col===B.color)himmel(g,p);}
}
/* Sternen-Look: Auf allem in der Hauptfarbe zieht ein Nachthimmel vorbei */
const NACHT=Array.from({length:22},(_,i)=>[(i*7.7)%44-22,(i*11.3)%66-46,.6+(i*37%10)/13,i*1.9]);
function himmel(g,p){
  const t=Z.t;innen(g,p,g=>{for(const[x,y,r,c]of[[-7+sin(t*.4)*5,-4,20,'rgba(255,90,210,.42)'],[9,-26+cos(t*.35)*5,20,'rgba(70,200,255,.36)']]){const n=g.createRadialGradient(x,y,1,x,y,r);n.addColorStop(0,c);n.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=n;g.fillRect(-26,-52,52,74);}
    g.fillStyle='#fff';const A=g.globalAlpha;for(const[x,y,r,q]of NACHT){g.globalAlpha=A*(.3+.7*abs(sin(t*1.3+q)));kreis(g,((x+22+t*1.6)%44)-22,y,r);g.fill();}g.globalAlpha=A;});
}
/* Figur zeichnen. Aufruf wie AC.drawBrawler, dazu: ga = Laufrichtung auf dem Bildschirm, cheer = Jubel (0 bis 1), kopf = nur der Kopf (Emotes), Mitte bei 0/0.
   lg = eigenes Lager der Figur (anfangs ein leeres Objekt): Sie wird dann auf eine kleine Fläche gemalt und nur alle iv Sekunden neu, dazwischen kommt dasselbe Bild noch einmal. Das spart auf Handys viel.
   Sofort neu: wenn sie schießt, getroffen wird, anders aussieht oder sich schnell dreht. Sonst werden je Bild höchstens zwei neu gemalt, die übrigen kommen in den nächsten Bildern dran. So ruckelt es nicht, wenn alle gleichzeitig fällig sind.
   ich = die eigene Figur: Sie kommt zuerst dran, damit das Zielen nicht hakt.
   alt = nur das gelagerte Bild benutzen (Spiegelung, Schweif beim Sprint) */
const BOX=AC.FIGBOX=[61,61,122,113],LAG={};   // Zwischenbild einer Figur: wie weit nach links und oben, wie breit und hoch. So knapp wie möglich (tests/figuren.cjs misst nach)
AC.GEN=0;   // zählt hoch, wenn alle gemerkten Bilder leer sind (AC.vergiss in render.js)
/* Haushalt: Das Malen der Figuren darf höchstens ein Fünftel der Zeit eines Bildes brauchen, sonst würde ein langsames Gerät dadurch noch langsamer. guth = angesparte Zeit (ms), rest = wie viele in diesem Bild noch turnusmäßig drankommen. figTakt ruft der Renderer am Anfang jedes Bildes (Tests geben guth vor) */
let rest=2,guth=0,uhr=0;AC.figTakt=v=>{const n=performance.now();guth=v===undefined?min(8,guth+min(40,n-uhr)*.2):v;uhr=n;rest=2;};
AC.drawFigur=function(g,type,ang,walk,o={}){
  const fig=o.hen?MEHR.huhn:FIG[type]||MEHR[type];if(!fig)return false;const[BX,BY,BW,BH]=fig.box||BOX;
  const L=o.lg||(g.globalAlpha<.99?LAG:null);   // halb durchsichtig (Busch, Geist): erst ganz malen, dann auf einmal durchscheinen lassen, sonst sähe man die Teile übereinander
  if(!L){male(g,fig,type,ang,walk,o);return true;}
  const m=g.getTransform(),s=max(.2,hyp(m.a,m.b)),n0=performance.now(),n=n0/1000,k=type+'/'+(o.skin|0)+'/'+(o.emo||'')+(o.flash?'w':'')+(o.dead?'x':'')+(o.kopf?'k':'')+(o.noWeapon?'o':'')+(o.hen?'h':'')+(o.boss?o.boss.st+o.boss.ph:'')+(o.slam>0?'s':'')+(o.haste&&!o.go?'d':'')+(o.kind||'');
  const alt=n-L.t,iv=o.iv||0,neu=L===LAG||L.gen!==AC.GEN||L.k!==k||s>L.s*1.25||s<L.s*.55||(o.atk||0)>L.at+.05||(o.hurt||0)>L.hu+.05,dran=neu||alt>=iv-.003||alt>.03&&abs(wrap(ang-L.a))>(o.ich?.05:.22);let gemalt=false;
  if(!(o.alt&&L.type===type)&&dran&&(neu||alt>.4||(o.ich?guth>-8:guth>0&&rest>0))){if(!neu&&!o.ich)rest--;gemalt=true;
    const w=Math.ceil(BW*s),h=Math.ceil(BH*s),c=L.c||(L.c=document.createElement('canvas'));if(c.width<w||c.height<h||c.width>w*1.6){c.width=w;c.height=h;}
    const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,c.width,c.height);q.setTransform(s,0,0,s,BX*s,BY*s);male(q,fig,type,ang,walk,o);
    L.t=L.type?n:n-Math.random()*(o.iv||0);L.type=type;L.gen=AC.GEN;L.k=k;L.s=s;L.a=ang;L.at=o.atk||0;L.hu=o.hurt||0;   // erstes Bild: verschieden alt tun, damit nicht alle Figuren im selben Moment neu gemalt werden
  }
  const w=Math.ceil(BW*L.s),h=Math.ceil(BH*L.s);g.drawImage(L.c,0,0,w,h,-BX,-BY,w/L.s,h/L.s);if(gemalt)guth=max(-16,guth-performance.now()+n0);return true;
};
/* Wie groß ist der Kopf mit Haaren und Hut? {x,y,w,h} um 0/0, einmal je Figur und Look nachgemessen (für Sprechblasen) */
const MASS={};
AC.kopfMass=function(type,skin){
  const k=type+(skin|0);if(MASS[k])return MASS[k];const c=document.createElement('canvas'),N=110;c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),f=F;F=F0;g.translate(N/2,N/2);const E=AC.FACE;AC.FACE=null;male(g,FIG[type],type,PI/2,0,{t:0,mv:0,skin,noWeapon:1,kopf:1});AC.FACE=E;F=f;
  let d=[],a=N,b=N,p=0,q=0;try{d=g.getImageData(0,0,N,N).data;}catch(e){}   // Safari wirft hier einen Fehler, wenn die Grafik gerade neu startet
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(d[(y*N+x)*4+3]>60){a=min(a,x);b=min(b,y);p=max(p,x+1);q=max(q,y+1);}
  return p>a?MASS[k]={x:(a+p)/2-N/2,y:(b+q)/2-N/2,w:p-a,h:q-b}:{x:0,y:-6,w:46,h:50};   // nichts zu sehen: ungefähr, beim nächsten Mal wird wieder gemessen
};
function male(g,fig,type,ang,walk,o){
  SK=AC.look(type,o.skin|0);B=SK.b;F=AC.FACE||F0;WEISS=!!o.flash&&!fig.fest;HELL=o.flash&&fig.fest?.3:0;DI=fig.di||1;RAND=INK;Q=[];if(o.hen&&o.ga!==undefined)ang=o.ga;
  haltung(fig.m,ang,walk||0,o);if(o.kopf)K=dreh(rahmen(PI/2,0,-16/KY,0),0,0,0,0,.24);else if(fig.zit){const q=sin(Z.t*40)*fig.zit;for(const f of[T,K,W])f[9]+=q;}
  if(o.kopf)fig.kopf(B);else fig.bau(B,o);
  g.save();g.translate(0,fig.boden||16);if(fig.vor)fig.vor(g,B);malen(g);if(fig.nach)fig.nach(g,B);if(F.emo&&AC.emoExtras){const p=pt(K,0,0,0);g.save();g.translate(p[0],sy(p));g.scale(.78,.78);AC.emoExtras(g,F.emo,Z.t);g.restore();}g.restore();Q=[];WEISS=false;HELL=0;DI=1;RAND=INK;
}

/* ================= Die Figuren =================
   m = Maße: h Hüfthöhe, r Rumpflänge bis zum Hals, k Hals bis Kopfmitte, w Waffe [vorn, rechts, hoch], rs Rückstoß, rh wie weit die Mündung hochgeht, v Neigung nach vorn, hop Hüpfen, wank Schwanken
   bau(b) legt alle Teile auf die Liste, b = Farben (color, dark, light). Feste Farben immer mit C('#…'), damit Skins sie tauschen können */
const hand2=(o,a,c)=>{arm(1,pt(W,...a),o);arm(-1,Z.ju>.3?frei(-1,o):pt(W,...c),o);};   // beide Hände an der Waffe
const vorn=(f,x,y,z)=>dreh(f,x,y,z,0,-PI/2);   // Rahmen, dessen Hochachse nach vorn zeigt (Läufe, Trichter, Düsen als glocke)

/* Zunder: Feuerwicht mit brennenden Haaren, Weste, Patronengurt und Doppelflinte */
FIG.funke={m:{h:14,r:13,k:10.5,w:[8,1.5,19.5],rs:6,rh:.28,v:.05},bau(b){
  const t=Z.t,haut=b.color;
  beine({b:4.5,r:3.6,col:b.dark,fuss:C('#6b3b1c'),fg:[6.6,4.3,3.5]});
  glocke(T,[[-3,6.6],[2,7.6],[8,8.4],[12.4,6]],C('#6b3b1c'),{sx:.86,on:(g,p)=>{
    innen(g,p,g=>{aufG(g,p,0,6,g=>{g.fillStyle=farbe(haut);g.beginPath();g.moveTo(-4.4,-9);g.lineTo(4.4,-9);g.lineTo(1.8,4);g.lineTo(3,12);g.lineTo(-3,12);g.lineTo(-1.8,4);g.closePath();g.fill();});});
    for(let i=-4;i<5;i++)aufG(g,p,i*.36,5.4+i*1.25,g=>{g.rotate(-.42);g.fillStyle='#2a1408';g.fillRect(-2.2,-2.1,4.4,4.2);g.fillStyle='#ffcf3a';g.beginPath();g.roundRect(-1.1,-2.8,2.2,5.4,1);g.fill();g.fillStyle='#c4381e';g.fillRect(-1.1,-2.6,2.2,1.6);});}});
  const ar={col:haut,hand:C('#2c2c33'),r:2.9,sch:[0,8,10]};
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{
    hand2(ar,[-1,1.2,-1.5],[11,-1.4,-1.6]);
    rohr([pt(W,-8,0,-2.6),pt(W,2,0,-.4)],[2.9,2.2],C('#6b3b1c'));for(const s of[1,-1])rohr([pt(W,2,s*1.7,.6),pt(W,25,s*1.7,.6)],1.75,C('#2c2c33'));
    rohr([pt(W,8,0,-.8),pt(W,15,0,-.8)],2.1,C('#6b3b1c'),{dz:.6});rohr([pt(W,18.6,-1.5,.7),pt(W,18.6,1.5,.7)],2,C('#55555f'),{dz:.8});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,haut=b.color;
  for(const s of[-1,1])blatt(pt(K,-1,s*10.5,1),pt(K,-5,s*20.5,6+Z.sn*Z.mv),3.6,haut,{in:b.light,stumpf:.5});
  const k=kugel(K,0,0,0,[12.4,12.8,12.2],haut,{on:(g,p)=>gesicht(g,p,{ink:C('#5a1a05'),brow:C('#5a1a05'),zorn:1,mund:'smile',mc:C('#5a1a05'),mw:3.4,mx:.12})});
  for(const s of[-1,1]){const w=sin(t*7+s)*2.2;rohr([pt(K,-11,s*1.5,5),pt(K,-16,s*3+w*.5,4),pt(K,-21-Z.mv*2,s*4+w,1.5+w*.5)],[1.5,1.9,1.1],C('#d6261e'));}
  glocke(K,[[3.6,12.5],[6.9,11.5]],C('#d6261e'),{dz:.8,cap:C('#ff9b2f')});
  if(SK.hat)return muetze(SK.hat,7,1);
  for(const[a,q,l,w]of[[.5,5,15,4.4],[-.5,5,14,4.2],[1.5,7.8,13,4],[-1.5,7.8,13,4],[2.6,7.6,17,4.8],[-2.6,7.6,17,4.8],[0,-2,25,6.2]]){const n=sin(t*8+a*3+l)*1.7,c=cos(a)*q,s=sin(a)*q;blatt(pt(K,c,s,5.4),pt(K,c*1.2-4.5-Z.mv*2.5+n*.4,s*1.45+n,6+l*.86+sin(t*11+a*2)*1.8),w,C('#ff9b2f'),{in:C('#fff27a'),ik:.56,ln:C('#a8460f'),m:.32,dz:2});}
}};

/* Novalie: große, schlanke Scharfschützin im Raumanzug, langer Zopf, Visier mit leuchtenden Augen */
FIG.nova={m:{h:18,r:13,k:10,w:[10,1.5,23],rs:3.5,rh:.12},bau(b){
  const t=Z.t,dkl=C('#40258f'),licht=C('#7fe8ff');
  beine({b:3.7,r:2.9,rr:[3.8,2.8,2.6],col:b.color,stiefel:dkl,fuss:dkl,fg:[6,3.6,3],s:10});
  glocke(T,[[-2.6,5.6],[2.4,4.6],[8.4,6.9],[12.2,5]],b.color,{sx:.84,on:(g,p)=>{innen(g,p,g=>{for(let i=-6;i<7;i++)aufG(g,p,i*.3,.6,g=>{g.fillStyle=C('#2a1660');g.fillRect(-1.4,-1.2,2.8,2.4);});});aufG(g,p,0,.6,g=>{g.fillStyle=licht;kreis(g,0,0,1.3);g.fill();});aufG(g,p,0,7.6,g=>{linie(g,licht,1.2,-3,-1.4,0,1.2,3,-1.4);});}});
  const ar={col:b.color,hand:dkl,r:2.4,hr:3.2,l:8.8,sch:[0,6.8,9.6]};for(const s of[-1,1])kugel(T,0,s*7,10.4,[3.6,3.8,3.2],dkl,{dz:1.4});
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{
    hand2(ar,[0,1,-2.8],[14,-1.2,-1.8]);
    kasten(W,-3,0,-.4,5,1.5,2.2,C('#1d1830'));kasten(W,7,0,0,7.5,1.7,2.1,C('#2e2650'));rohr([pt(W,14,0,.4),pt(W,34,0,.4)],1.5,C('#1d1830'));rohr([pt(W,31,0,.4),pt(W,36,0,.4)],2.3,C('#9a7bff'));
    rohr([pt(W,2,0,4.6),pt(W,11,0,4.6)],[1.7,2.1],C('#1d1830'),{dz:1,on:g=>{const p=pt(W,12,0,4.6);g.fillStyle=licht;kreis(g,p[0],sy(p),1.4);g.fill();}});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,dkl=C('#40258f'),licht=C('#7fe8ff');
  const w=sin(t*2.1)*2.4-Z.sn*Z.mv*3;rohr(bogen(pt(K,-9,0,6),pt(K,-19-Z.mv*2,w*.4,3),pt(K,-19-Z.mv*3,w*1.4,-14+Z.mv*3),6),[2.6,3.4,3.7,3.2,2.3,.8],C('#cdbdff'));kugel(K,-10.6,0,5.6,2.7,dkl,{dz:.4});
  kugel(K,-1.6,0,1.2,[11.4,12.2,12],dkl);
  kugel(K,.6,0,0,[11,11.2,11.4],b.color,{on:(g,p)=>{band(g,p,-1.25,1.25,-.42,.36,C('#120c26'));band(g,p,-1.1,1.1,.24,.33,'rgba(255,255,255,.14)');
    for(const s of[-1,1])auf(g,p,s*.4,-.02,g=>auge(g,s,{r:3.6,ink:licht,mal:(g,s,r)=>{const h=F.atk>0?1.1:1.7;g.fillStyle=licht;g.globalAlpha*=.35;g.beginPath();g.roundRect(-r-1+Z.bx*1.4,-h-1.2,r*2+2,h*2+2.4,3);g.fill();g.globalAlpha/=.35;g.beginPath();g.roundRect(-r+Z.bx*1.4,-h,r*2,h*2,h);g.fill();g.fillStyle='#fff';g.beginPath();g.roundRect(-r*.5+Z.bx*1.4,-h*.4,r,h*.7,.5);g.fill();}}));}});
  if(SK.hat)return muetze(SK.hat,8,.94,-1);
  rohr([pt(K,-1,-9.5,7),pt(K,-3,-11.5+sin(t*5)*.4,18)],1,C('#2a1660'));kugel(K,-3,-11.5+sin(t*5)*.4,19,2.1,licht,{dz:1});
  blatt(pt(K,-2,0,10),pt(K,-13,0,17),2.6,dkl,{stumpf:.8,m:.3,dz:.6});
}};

/* Mampfred: Kobold mit Riesenbauch, großen Ohren, Grubenhelm und einer Bombe im Arm */
FIG.brocken={m:{h:9.5,r:19,k:10.6,kx:2.5,w:[18,0,12.5],rs:0,hop:1.5,v:-.04},bau(b){
  const t=Z.t,p=1-Z.at,leer=Z.at>.05,hose='#6b4a2a';
  beine({b:6.4,r:4.6,l:5.4,s:6.5,hub:4,col:hose,fg:[7.4,5,3.6],bau:(s,f)=>{kugel(f,1.6,0,0,[7.4,5.2,3.6],b.color,{dz:.6});for(const k of[-1,0,1])kugel(f,8,k*3,-.6,[2,1.7,1.7],b.color,{dz:.9,w:.8});}});
  kugel(T,0,0,8,[12.4,13.8,12.6],b.color,{on:(g,p)=>{auf(g,p,0,-.18,g=>{g.fillStyle=farbe(b.light);g.globalAlpha*=.7;oval(g,0,0,9,8.4);g.fill();g.globalAlpha/=.7;g.strokeStyle=b.dark;g.lineWidth=1.3;g.beginPath();g.arc(0,2.4,1.5,.3,PI-.3);g.stroke();});
    for(const s of[-1,1]){g.strokeStyle='#8a4f0a';g.lineWidth=2.8;g.beginPath();let n=0;for(let q=-.7;q<1.2;q+=.2){const c=auf0(p,s*.72,q),v=(c[1]-T[10])*KZ+(c[2]-T[11])*KY;if(v<0)continue;const e=[c[0]+p.m[0]-T[9],c[1]+p.m[1]-T[10],c[2]+p.m[2]-T[11]];n++?g.lineTo(e[0],sy(e)):g.moveTo(e[0],sy(e));}g.stroke();}}});
  glocke(T,[[-4,9.6],[-.5,12.6],[3,13.7]],hose,{dz:.8,sx:.92,cap:b.color,on:(g,p)=>{for(const s of[-1,1])aufG(g,p,s*.72,2,g=>{g.fillStyle='#ffd23a';kreis(g,0,0,1.6);g.fill();});}});
  const ar={col:b.color,hand:b.color,r:3.2,hr:4.2,l:9.5,sch:[1,12.4,13]};
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{
    const f=leer?sin(p*PI):0,x=leer?mix(4,-1,p):0,z=leer?mix(4,0,p)+f*5:0,s0=Z.at>.6?0:clamp((p-.4)/.45,0,1)*(1+.18*sin(clamp((p-.4)/.6,0,1)*PI));
    for(const s of[-1,1])arm(s,pt(W,x+1,s*(leer?7+f*4:8.6),z-.5),ar);
    if(s0>0){const B1=dreh(W,0,0,0);kugel(B1,0,0,0,9*s0,C('#1e1e22'),{on:(g,p)=>{g.fillStyle='rgba(255,255,255,.3)';oval(g,p.m[0]-3.4*s0,sy(p.m)-3.8*s0,2.8*s0,1.9*s0,-.6);g.fill();}});
      const c=pt(B1,0,0,8.4*s0),e=pt(B1,4*s0,2,14*s0);glocke(B1,[[7.6*s0,2.8*s0],[10*s0,2.8*s0]],'#4a4a54',{dz:1,cap:'#15151a'});rohr(bogen(c,pt(B1,.5,0,13*s0),e,4),1.2,C('#c98b3a'),{dz:1});
      kugel(rahmen(0,...e),0,0,0,2.4+sin(t*25)*.6,sin(t*25)>0?C('#ffe04a'):C('#ff7a2f'),{dz:3,ln:C('#ff7a2f')});}}
  this.kopf(b);
},kopf(b){
  const t=Z.t;
  for(const s of[-1,1])blatt(pt(K,-1,s*9,0),pt(K,-4,s*24,5+sin(t*2.3+s)*1.2-Z.hop),5.6,b.color,{in:b.light,stumpf:.55,m:.36});
  kugel(K,0,0,0,[12.4,13.2,11.8],b.color,{on:(g,p)=>{gesicht(g,p,{y:-.04,gap:.38,r:4.4,mund:'teeth',mc:C('#1e4a0a'),mw:4.6,my:-.55});if(F.calm!==false)for(const s of[-1,1])auf(g,p,s*.3,-.5,g=>{g.fillStyle='#fff';g.beginPath();g.moveTo(-1.6,1);g.lineTo(0,-3.4);g.lineTo(1.6,1);g.closePath();g.fill();linie(g,C('#1e4a0a'),.8,-1.6,1,0,-3.4,1.6,1);});}});
  if(SK.hat)return muetze(SK.hat,5.4,1.02);
  const h=dreh(K,-1.5,0,2.4,0,.16);glocke(h,[[2.6,13.6],[4.4,13.4]],C('#8a4f0a'),{dz:.7});glocke(h,[[4,12.6],[8,11.6],[11.4,8.2],[13.2,3]],C('#e08a1e'),{dz:1.4});
  kugel(h,11.2,0,8,[2,3.6,3.6],C('#8a4f0a'),{dz:2});kugel(h,12.4,0,8.2,[1.6,2.7,2.7],C('#fff6b0'),{dz:2.6,w:.6});
}};

/* Junkie: dürrer, krummer Vogel mit Rastamütze, Dreadlocks, Batikhemd, Schlaghose, Joint und irrem Blick */
FIG.junkie={m:{h:15.5,r:12.6,k:10.6,kx:1.5,w:[10,3,18.5],rs:2,rh:.15,v:.14,kn:-.06,wank:.075,hop:2.8},bau(b){
  const t=Z.t;
  beine({b:4,r:2.6,rr:[3.1,2.5,4.5],col:C('#6b4fa0'),s:9.5,fg:[6,3.4,2.4],bau:(s,f)=>{kugel(f,2.4,0,-.4,[5.6,3.2,2.2],b.color,{dz:.3});rohr([pt(f,2.6,-3,.8),pt(f,2.6,3,.8)],1.1,'#7a4a22',{dz:1});}});
  glocke(T,[[-3.4,6],[1,5.6],[8,6.6],[11.6,4.6]],C('#8a5cff'),{sx:.86,on:(g,p)=>innen(g,p,g=>{const c=pt(T,0,0,4);g.translate(c[0]+sin(Z.a)*0,sy(c)-1);for(const[r,f]of[[10.5,'#ff5fc8'],[7.8,'#ffe14d'],[5.4,'#3fd6c0'],[2.9,'#ff8a2f']]){g.fillStyle=farbe(C(f));g.beginPath();for(let i=0;i<=16;i++){const a=i/16*TAU,w=r+(i%2?-.9:.9);g.lineTo(cos(a)*w,sin(a)*w*.9);}g.closePath();g.fill();}})});
  const ar={col:b.color,hand:b.color,r:2.1,hr:3.2,l:9.4,sch:[0,6.4,9.6],aerm:C('#8a5cff'),vor:.2};
  arm(-1,frei(-1,ar),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{arm(1,pt(W,3,0,-3.4),ar);
    rohr([pt(W,-3,0,0),pt(W,8,0,0)],4.1,C('#6b4fa0'),{on:g=>{const p=pt(W,2.5,0,1);g.strokeStyle='#fff';g.lineWidth=1;kreis(g,p[0],sy(p),2.5);g.stroke();linie(g,'#fff',1,p[0],sy(p)-2.5,p[0],sy(p)+2.5);linie(g,'#fff',1,p[0]-1.7,sy(p)+1.8,p[0],sy(p),p[0]+1.7,sy(p)+1.8);}});
    glocke(vorn(W,9,0,0),[[0,2.3],[3,3],[10,7.6]],C('#ffd23a'),{ln:C('#a87a10'),cap:'#5a3a05'});rohr([pt(W,0,0,4),pt(W,0,0,6.4),pt(W,4,0,6.4),pt(W,4,0,4)],1,C('#3a2560'));}
  this.kopf(b);
},kopf(b){
  const t=Z.t,haar=C('#8a3fc2'),q=sin(t*1.7);
  for(let i=0;i<9;i++){const a=1.3+i*(TAU-2.6)/8,c=cos(a),s=sin(a),w=sin(t*2.4+i*1.7)*1.3-Z.sn*Z.mv*1.6,l=i%2?-12.5:-16;const ps=bogen(pt(K,c*9-1,s*10,3),pt(K,c*13-2.4,s*14,-5),pt(K,c*12-2.6-1.5*Z.mv,s*13.4+w,l),4);rohr(ps,[1.9,2.4,2.3,1.6],haar);kugel(rahmen(0,...ps[2]),0,0,0,2.5,i%3?i%3>1?C('#ffd23a'):C('#e8402f'):C('#2e9e44'),{dz:.7,w:.8});}
  kugel(K,0,0,0,[11.2,11.2,12],b.color,{on:(g,p)=>{gesicht(g,p,{y:0,gap:.43,r:4.1,white:C('#fffbe8'),lid:.46,brow:C('#14501f'),bq:-.7,links:{r:5.5,lid:0,pr:.34,adern:1,by:1.4},mund:'grin',mc:C('#0f3d2b'),mw:4.4,my:-.55});
    if(F.calm!==false)auf(g,p,.06,-.5,g=>{g.fillStyle=C('#0f3d2b');g.fillRect(-1,-.4,2,2.6);});}});
  if(AC.LADEN){const p=pt(K,9.6,-3.4,-5),e=pt(K,18.5,-8,-3.4+q*.6);rohr([p,e],1,'#f4eedf',{ln:'#9c8f73',dz:3});kugel(rahmen(0,...e),0,0,0,4.3,'#ff5fc8',{dz:3.6,w:.8,on:g=>{g.strokeStyle='#fff';g.lineWidth=1.3;g.beginPath();for(let i=0;i<=18;i++){const a=i*.55+.6,r=i*.2;g.lineTo(e[0]+cos(a)*r,sy(e)+sin(a)*r);}g.stroke();}});}   // Fassung für die Läden: ein Lolli
  else{const p=pt(K,9.6,-3.4,-5),e=pt(K,19,-7.4,-4+q*.6);rohr([p,e],[1.4,1.9],C('#f4eedf'),{ln:C('#9c8f73'),dz:3});kugel(rahmen(0,...e),0,0,0,2,sin(t*4)>-.3?C('#ff8a2f'):C('#fff27a'),{dz:3.6,w:.7,ln:'#a83a10'});this.rauch=e;}
  if(SK.hat)return muetze(SK.hat,6,1.02);
  const h=dreh(K,-1.6,0,2.4,0,.2);glocke(h,[[2.6,11.2],[5.2,11.6]],C('#2e9e44'),{dz:.8});glocke(h,[[5.2,12],[9,12.9,-1]],C('#ffd23a'),{dz:1.2});glocke(h,[[9,12.9,-1.2],[13.5,11.8,-4+q*.4],[17,8,-7.4+q*.8],[18,3,-9.6+q]],C('#e8402f'),{dz:1.6});
},nach(g){const e=this.rauch,t=Z.t;if(!e||WEISS||F.dead)return;for(let i=0;i<4;i++){const k=(t*.42+i/4)%1;g.fillStyle='rgba(238,238,244,'+(.42*(1-k)).toFixed(2)+')';kreis(g,e[0]+sin(t*1.9+i*2.1)*3*k-4*k,sy(e)-3-k*19,1.6+k*4.4);g.fill();}}};

/* Florabell: Blumenmädchen. Der Kopf sitzt in einer Blüte, das Kleid ist aus Blütenblättern, die Beine sind Stängel */
FIG.flora={m:{h:14,r:11.5,k:10.6,w:[9,3,19],rs:3,rh:.3,hop:2.8},bau(b){
  const t=Z.t,gr=C('#2f8a3a'),bl=C('#4cc45a'),rosa=C('#ffc3e6'),rand=C('#d0559a');
  beine({b:3.6,r:2,rr:[2.3,1.9,1.9],col:gr,fuss:bl,fg:[5.6,3.5,2.6]});
  for(const[n,r0,r1,z0,z1,w,c]of[[8,4,12.4,3,-7,5,rosa],[7,3.6,9.6,5,-2.4,4.4,b.color]])for(let i=0;i<n;i++){const a=(i+(c===rosa?0:.5))/n*TAU,k=cos(a),s=sin(a),q=sin(t*2.6+i*1.4)*.7+Z.cs*Z.mv*1.2*s;blatt(pt(T,k*r0,s*r0,z0),pt(T,k*r1-Z.mv*2,s*r1,z1+q),w,c,{ln:rand,m:.62,stumpf:.7,on:null});}
  glocke(T,[[1.5,5.4],[5,4.7],[9.4,5.8],[11.4,4.2]],b.color,{sx:.88});for(let i=0;i<6;i++){const a=i/6*TAU+.5,k=cos(a),s=sin(a);blatt(pt(T,k*2.4,s*2.4,11.6),pt(T,k*8.4,s*8.8,8),2.5,bl,{ln:gr,dz:1});}
  const ar={col:b.color,hand:b.color,r:2,hr:3,l:8.4,sch:[0,5.6,9.4]};arm(-1,Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(-1,ar):pt(T,3.4,-11.4,1.8+sin(t*2.6)*.6),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{arm(1,pt(W,0,0,-1.4),ar);
    rohr(bogen(pt(W,-6,0,-3),pt(W,8,0,2.6),pt(W,20,0,.4),5),1.4,gr);blatt(pt(W,8,0,2),pt(W,13,4.6,6),2.3,bl,{ln:gr,dz:.6});blatt(pt(W,4,0,1),pt(W,8,-5,4.6),2.2,bl,{ln:gr,dz:.6});
    for(let i=0;i<5;i++){const a=i/5*TAU+t*2+(1-Z.at)*Z.at*8;kugel(W,21.4,cos(a)*4.3,sin(a)*4.3,[2,3.1,3.1],C('#ff5fb8'),{ln:rand});}kugel(W,23,0,0,2.7,C('#ffe066'),{dz:1.5});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,rosa=C('#ffc3e6'),rand=C('#d0559a');
  if(!SK.hat||1)for(let i=0;i<11;i++){const a=i/11*TAU+.14,k=cos(a),s=sin(a),q=1+sin(t*2.2+i*1.9)*.035;blatt(pt(K,-1.5,k*7,s*7-.5),pt(K,-3.6,k*19.4*q,s*18.4*q),5.2,rosa,{ln:rand,m:.6,stumpf:.8});}
  kugel(K,0,0,0,[11.2,11.8,11.4],b.color,{on:(g,p)=>gesicht(g,p,{y:-.02,r:4.5,rot:'rgba(255,70,140,.42)',wimper:'#7a1f4e',mund:'smile',mc:C('#a0306e'),mw:3,my:-.52,pupil:'#5a1438'})});
  if(SK.hat)return muetze(SK.hat,7.4,.9);
  const f=dreh(K,2.6,-4.6,10.4,0,.2);for(let i=0;i<5;i++){const a=i/5*TAU+.4;kugel(f,cos(a)*3,sin(a)*3,0,[2.4,2.4,1.5],'#ffffff',{dz:2,ln:rand});}kugel(f,0,0,1,[2,2,1.7],C('#ffe066'),{dz:3.2});
  blatt(pt(K,1,-1,11),pt(K,0,7.4,14.6),2.8,C('#4cc45a'),{ln:C('#2f8a3a'),dz:2});
}};

/* Zacko: schmaler Sprinter unter Strom, Zackenhaare, Schutzbrille auf der Stirn, Blitzkanone mit Ringen */
FIG.volt={m:{h:16,r:11.4,k:10,w:[9,2.4,20],rs:4,rh:.16,v:.09,hop:3.2},bau(b){
  const t=Z.t,dkl=C('#33384a');
  beine({b:3.9,r:2.6,rr:[3.4,2.6,2.3],col:dkl,stiefel:b.color,fuss:'#ffffff',sohle:b.color,fg:[6.8,3.6,3],s:12,hub:8});
  glocke(T,[[-2.6,5.6],[2,5],[8,7],[11.4,5]],b.color,{sx:.84,on:(g,p)=>{for(const s of[-1,1])aufL(g,p,[[s*1.35,-2.6],[s*1.35,3],[s*1.2,11]],dkl,2.4);aufG(g,p,0,5.4,g=>{g.fillStyle=C('#fffbe0');g.strokeStyle=C('#c99a00');g.lineWidth=.9;g.beginPath();g.moveTo(1.4,-4.8);g.lineTo(-3,.8);g.lineTo(-.3,.8);g.lineTo(-1.4,5);g.lineTo(3,-.9);g.lineTo(.3,-.9);g.closePath();g.fill();g.stroke();});}});
  const ar={col:b.color,hand:dkl,r:2.3,hr:3.3,l:8.6,sch:[0,6.8,9.4]};
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{hand2(ar,[-2,1,-2.6],[7,-2,-3]);
    rohr([pt(W,-5,0,0),pt(W,5,0,0)],[3,3.7],dkl);rohr([pt(W,5,0,0),pt(W,21,0,0)],1.6,'#59607a');for(const[x,r]of[[7.5,5.4],[12,4.7],[16.5,4]])glocke(vorn(W,x+sin(t*20+x)*.15,0,0),[[0,r],[1.5,r]],C('#ffd93a'),{ln:C('#c99a00'),cap:'#8a6a00'});kugel(W,22.6,0,0,3+sin(t*30)*.6+Z.at*2,C('#fff6b0'),{ln:C('#c99a00'),dz:.6});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,dkl=C('#33384a'),haar=C('#fffbe0'),ln=C('#c99a00');
  if(!SK.hat)for(const[a,l,x,w]of[[-1.15,13,-3,3.4],[1.15,13,-3,3.4],[-.72,17,-5,3.8],[.72,17,-5,3.8],[-.3,20,-1,4.2],[.3,20,-1,4.2],[0,23,-6,4.6]]){const n=sin(t*17+a*9)*.7,s=sin(a),c=cos(a),p0=pt(K,x,s*7,6.4+c*1.6),p1=pt(K,x-2.4-Z.mv*2,s*(8+l*.66)+n,8+c*l);
    const m=zw(p0,p1,.5);m[0]+=(a<0||a===0?-1:1)*2.2*cos(Z.kd-PI/2);blatt(p0,p1,w,haar,{eck:1,m:.3,stumpf:.6,ln,dz:a&&abs(a)<.5?1.4:0});}
  kugel(K,0,0,0,[11.4,11.6,11.4],b.color,{on:(g,p)=>gesicht(g,p,{y:-.08,r:4.2,pupil:C('#004a7a'),mund:'grin',mc:C('#7a5a00'),mw:3.4,my:-.56,brow:ln,bq:.4,by:.9})});
  if(SK.hat)return muetze(SK.hat,6,.96);
  const h=dreh(K,0,0,1.4,0,.14);glocke(h,[[2.6,11.8],[6,10.8]],dkl,{dz:.6,cap:haar});for(const s of[-1,1])kugel(h,10.2,s*4.3,4.6,[2.4,3.7,3.4],dkl,{dz:1.2});for(const s of[-1,1])kugel(h,11.6,s*4.3,4.8,[1.6,2.7,2.5],C('#7fe8ff'),{dz:2,w:.6});
},nach(g){   // Funken springen über
  if(WEISS||F.dead||AC.lowFx)return;const n=Math.floor(Z.t*(AC.soft?3:9));g.strokeStyle=C('#fff6b0');g.lineWidth=1.3;g.lineCap=g.lineJoin='round';for(let i=0;i<2;i++){const q=abs(sin(n*12.9+i*78.2)*43758.5)%1,u=abs(sin(n*39.3+i*11.1)*24634.6)%1;if(q>.62)continue;const x=(q*60-19)*(i?1:-1),y=-8-u*38;g.beginPath();g.moveTo(x,y);g.lineTo(x+3.4,y+3);g.lineTo(x+.6,y+4.4);g.lineTo(x+4.6,y+8.4);g.stroke();}
}};

/* Bubblina: ein Kaugummi-Tropfen ohne Beine. Sie hüpft, wird dabei lang und platt und macht Kaugummiblasen */
FIG.gummi={m:{h:16,r:10,k:8,w:[14,3,9.5],rs:-4,rh:.1,hop:0},leib(b,z0,st){
  const f=rahmen(Z.kd,0,0,z0),q=1/Math.sqrt(st),n=sin(Z.t*3)*.6,P=dreh(f,0,0,0,0,-.05*Z.mv,Z.sn*.05*Z.mv);
  const p=glocke(P,[[1.5,11.4],[5,14],[13,14.4],[22,12.6],[30,9],[37,4.8],[41,2.6]].map(([z,r])=>[z*st,r*q]),b.color,{on:(g,p)=>{p.gz=25*st;p.gs=13;g.fillStyle='rgba(255,255,255,.35)';for(const[y,z,r]of[[.9,8,1.5],[-.7,6,1.1],[-1.1,13,1.4]])aufG(g,p,y,z*st,g=>{kreis(g,0,0,r);g.fill();});
    gesicht(g,p,{y:.08,gap:.4,r:4.6,rot:'rgba(255,255,255,.35)',mund:Z.bl>0?0:'smile',mc:C('#7a0e45'),mw:3.2,my:-.42,pupil:'#5a0a34'});}});
  rohr([pt(P,0,0,38.5*st),pt(P,-1,1.4+n*.4,43*st),pt(P,-3,5+n,46*st),pt(P,-4.4,8.6+n*1.4,44*st),pt(P,-4.4,8.4+n*1.4,40.6*st)],[3.6,3.1,2.6,1.9,1],b.color,{dz:.5});return[P,p];
},bau(b){
  const hz=abs(Z.sn)*8*Z.mv,st=1+(abs(Z.sn)-.45)*.26*Z.mv+sin(Z.t*3)*.028*(1-Z.mv)-Z.hu*.14+Z.ju*.06-Z.at*.1-Z.sd*.1,k=Z.t%4.4;Z.bl=!Z.mv&&!Z.at&&!Z.hu&&!Z.sd&&!Z.dd&&!Z.ju&&!F.emo&&k<2.3?k/2.3:0;
  const[P]=this.leib(b,hz+(Z.dd?3:0),st),ar={col:b.color,hand:b.color,r:2.9,hr:3.9,l:6.4,sch:[0,11.8,4]};T=dreh(rahmen(Z.a,0,0,hz+10*st),0,0,0);
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{const zug=1-Z.at,h=C('#8a5a2b'),bd=C('#ff4fae'),ta=pt(W,Z.at>.1?6:-3.4,0,4.6);arm(1,pt(W,4,0,-2.4),ar);arm(-1,Z.ju>.3?frei(-1,ar):Z.at>.1?pt(W,1,-3,4):pt(W,-4.4,-1,4),ar);
    rohr([pt(W,4,0,-6),pt(W,4.2,0,.6)],1.8,h);for(const s of[-1,1]){rohr(bogen(pt(W,4.2,0,.6),pt(W,4.4,s*4.6,2),pt(W,4.8,s*5.4,8),4),1.6,h);rohr([pt(W,4.8,s*5.4,7.4),ta],.9,bd,{dz:.8});}if(zug>.5)kugel(rahmen(0,...ta),0,0,0,3.1,C('#ff8cc8'),{dz:1.4});}
  if(Z.bl>0){const e=aufP(P,.0,19*st,13),r=1.4+Z.bl*6.4,m=pt(P,12+r*.8,0,19.5*st);bild(m,0,g=>{g.moveTo(r,0);g.arc(0,0,r,0,TAU);},g=>{const q=g.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r);q.addColorStop(0,'rgba(255,225,242,.95)');q.addColorStop(.5,'rgba(255,140,200,.86)');q.addColorStop(1,'rgba(240,80,160,.9)');g.fillStyle=q;kreis(g,0,0,r);g.fill();g.fillStyle='rgba(255,255,255,.85)';oval(g,-r*.38,-r*.42,r*.24,r*.15,-.6);g.fill();},null,{dz:7,w:1,ln:'#a01860'});}
  if(SK.hat){K=dreh(P,0,0,31*st);muetze(SK.hat,5,.78);}
},kopf(b){Z.kd=PI/2;Z.bl=0;const[P]=this.leib(b,-2,1);if(SK.hat){K=dreh(P,0,0,31);muetze(SK.hat,5,.78);}}};
const aufP=(f,yaw,z,r)=>pt(f,cos(yaw)*r,-sin(yaw)*r,z);

/* Brandolf: Feuerteufel mit Hörnern, brennendem Schopf, Hufen, Schwanz und Flammenwerfer mit Tank auf dem Rücken */
FIG.glut={m:{h:15.5,r:12.6,k:10.4,w:[9,3,20],rs:2.5,rh:.12,v:.1},bau(b){
  const t=Z.t,ho=C('#3a0c08'),st=C('#4a4a52');
  beine({b:4.8,r:3.3,rr:[5,3.6,2.3],col:b.dark,s:9,bau:(s,f)=>glocke(dreh(f,0,0,0),[[-2.2,4.4,1.4],[.6,3.7,.8],[2.6,2.8,0]],ho,{sx:1.15,dz:.5})});
  {const w=sin(t*2.7)*4-Z.sn*Z.mv*3,q=[pt(T,-5,0,-1),pt(T,-12,w*.3,-6),pt(T,-18,w*.8,-3),pt(T,-20,w*1.2,4),pt(T,-17,w*1.4,9)];rohr(q,[2.6,2.1,1.8,1.6,1.4],b.color);const e=q[4],d=q[3];blatt([e[0]-(e[0]-d[0])*.1,e[1],e[2]-1],[e[0]+(e[0]-d[0])*.9+1.5,e[1]+(e[1]-d[1]),e[2]+7],4,ho,{eck:1,m:.3,stumpf:.2,dz:.5});}
  glocke(T,[[-3,6.4],[1,6.2],[8,9.4],[12,6.4]],b.color,{sx:.8,on:(g,p)=>{aufG(g,p,0,6.4,g=>{g.strokeStyle=b.dark;g.lineWidth=1.4;g.beginPath();g.moveTo(-6,.6);g.quadraticCurveTo(-3,2.6,0,.4);g.quadraticCurveTo(3,2.6,6,.6);g.moveTo(0,-2.4);g.lineTo(0,6.4);g.stroke();});aufL(g,p,Array.from({length:17},(_,i)=>[-2+i*.25,-1.6]),C('#2b2b30'),3);aufG(g,p,0,-1.6,g=>{g.fillStyle='#ffd23a';g.fillRect(-2,-1.7,4,3.4);});}});
  rohr([pt(T,-9.4,0,0),pt(T,-9.4,0,10)],4.9,C('#8a2a1a'));glocke(dreh(T,-9.4,0,13.4),[[0,2.2],[2.6,2.2]],C('#2b2b30'),{cap:'#6a6a74'});
  const ar={col:b.color,hand:b.color,r:3.2,hr:4.1,l:8.6,sch:[0,9,9.8]};
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{hand2(ar,[-1,1,-2.4],[9,-1.6,-2.2]);rohr(bogen(pt(T,-9.4,3,13),pt(T,-2,15,4),pt(W,-5,0,-1),5),1.3,C('#2b2b30'),{glatt:1});
    rohr([pt(W,-4,0,0),pt(W,8,0,0)],[2.6,3.4],st);glocke(vorn(W,9,0,0),[[0,2.2],[8,2.1],[11.4,3.7]],C('#2b2b30'),{cap:'#120608'});const l=5+sin(t*23)*1.2+Z.at*13;blatt(pt(W,20,0,-.2),pt(W,21+l,0,1.4+sin(t*17)*.6),2.1+Z.at*2.6,C('#ff5a2f'),{in:C('#ffb02e'),ik:.6,m:.3,stumpf:.6,dz:1,nc:1,ln:'#a82a0a'});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,ho=C('#3a0c08');
  for(const s of[-1,1]){rohr([pt(K,0,s*8.4,6),pt(K,-1,s*14.4,8.6),pt(K,0,s*17,14),pt(K,2,s*15.4,20)],[3.4,3,2.1,.6],ho,{dz:.8});blatt(pt(K,-1,s*10.6,1),pt(K,-4,s*18.6,1.4),2.6,b.color,{in:b.light,stumpf:.5});}
  kugel(K,0,0,0,[11.8,12.2,11.8],b.color,{on:(g,p)=>{gesicht(g,p,{y:0,r:4.2,white:C('#ffe04a'),pupil:ho,schlitz:1,brow:ho,zorn:1.3,bw:2.7,mund:'grin',mc:ho,mw:3.8,my:-.54});}});
  blatt(pt(K,9.4,0,-7.4),pt(K,11.4,sin(t*3)*.6,-15),2.6,ho,{stumpf:.8,dz:1.6});
  if(SK.hat)return muetze(SK.hat,7,.78);
  for(const[y,x,l,w]of[[-4.2,-1,10,3.6],[4.2,-1,10,3.6],[-2,-4,14,4],[2.2,-4,14,4],[0,1,18,4.6]]){const n=sin(t*9+y*2+l)*1.2;blatt(pt(K,x,y,8.6),pt(K,x-3-Z.mv*2,y*1.3+n,9+l+sin(t*12+y)*1.4),w,C('#ff9b2f'),{in:C('#fff27a'),ik:.56,m:.32,stumpf:.3,dz:2,ln:'#a83a0a'});}
}};

/* Hexlinde: Hexe im langen Sternenkleid mit Schlapphut, langem Haar, Zauberstab und kleinem Hausgeist */
FIG.mira={m:{h:13,r:12.6,k:10.4,w:[10,5,19],rs:2,rh:.5,hop:1.6},bau(b){
  const t=Z.t,st=C('#ffe66b');
  beine({b:3.4,r:2,col:C('#1a1f5c'),fuss:C('#0c0f33'),fg:[6.4,3.2,2.8],s:6,hub:3,x:1.6});
  const q=Z.cs*Z.mv;glocke(T,[[-10.6,12.4,-Z.mv*2.4,q*1.4],[-7,11,-Z.mv*1.4,q],[0,7.4],[5,6],[9,6.6],[11.8,4.8]],b.color,{sx:.92,on:(g,p)=>{for(const[y,z,r]of[[.5,-5,2.4],[-.7,-2.4,2],[1.6,-3.4,2.2],[-1.8,-6,2.3],[2.7,-4,2.4],[.1,8,1.5]])aufG(g,p,y,z,g=>{g.fillStyle=st;stern(g,0,0,r,.45,5,-1.4);g.fill();});aufL(g,p,Array.from({length:25},(_,i)=>[-PI+i*PI/12,-9.4]),st,1.5);aufL(g,p,Array.from({length:21},(_,i)=>[-2+i*.2,2.6]),C('#8a3cff'),2.6);aufG(g,p,0,2.6,g=>{g.strokeStyle=C('#ffd23a');g.lineWidth=1.2;g.strokeRect(-1.8,-1.7,3.6,3.4);});}});
  const ar={col:b.color,r:2.6,l:8.4,sch:[0,6.6,9.6],hand:b.light,hr:2.9},ae=(s,h)=>{const ps=arm(s,h,ar);rohr(ps.slice(2),[2.9,3.6,4.6],b.color,{dz:.9});};ae(-1,Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(-1,ar):pt(T,8,-9,3+sin(t*2)*.8));
  if(Z.ohne)ae(1,frei(1,ar));else{ae(1,pt(W,1,0,-1));rohr([pt(W,-4,0,-1.4),pt(W,13,0,.6)],[1.1,1.5],C('#5a3a1a'));kugel(W,15.6,0,1,3.2+sin(t*5)*.5+Z.at*2.4,C('#7ffcff'),{dz:.6,ln:'#1a7a9a'});}
  if(!Z.dd){const e=pt(T,-11,-15.5,17),f=dreh(rahmen(PI/2+sin(t*.9)*.35,e[0]+sin(t*1.3)*2.2,e[1],e[2]+sin(t*2.6)*2.2),0,0,0,0,.1,sin(t*1.7)*.16);
    glocke(f,[[-5.4,3.6,-1,sin(t*4)*1.2],[-2,4.4],[2,4.6],[4.6,3.2],[6,1.4]],C('#eaf6ff'),{ln:'#5a78b0',on:(g,p)=>{for(const s of[-1,1])aufG(g,p,s*.44,2.4,g=>{g.fillStyle='#2b1f55';oval(g,0,0,1,1.5);g.fill();g.fillStyle='#fff';kreis(g,.3,-.5,.4);g.fill();});aufG(g,p,0,-.4,g=>{g.fillStyle='#2b1f55';oval(g,0,0,.9,.7);g.fill();});}});
    for(const s of[-1,1])kugel(f,.6,s*4.6,-.4+sin(t*5+s)*.7,1.5,C('#eaf6ff'),{ln:'#5a78b0',dz:.4});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,h1=C('#1a1f5c'),haar=C('#ddd0ff'),hl=C('#8f6fd0');
  for(let i=0;i<7;i++){const a=1.25+i*(TAU-2.5)/6,c=cos(a),s=sin(a),w=sin(t*2+i)*1.1-Z.sn*Z.mv*1.4;rohr(bogen(pt(K,c*8.6,s*9.6,4),pt(K,c*13-1,s*13.6,-5),pt(K,c*11.4-2-Z.mv*2,s*12.6+w,-16-(i%2)*2.4),4),[3,3.4,2.8,.8],haar,{ln:hl});}
  kugel(K,0,0,0,[11,11.2,11.4],b.light,{on:(g,p)=>gesicht(g,p,{y:-.08,r:4.4,pupil:C('#5a2ca0'),wimper:C('#1a1240'),rot:'rgba(255,80,170,.32)',mund:'smile',mc:C('#7a1f6e'),mw:3,my:-.56})});
  for(const s of[-1,1])blatt(pt(K,7.6,s*1.4,9),pt(K,8.6,s*10.4,-1.4),3,haar,{ln:hl,dz:1.5,m:.4,stumpf:.7});
  if(SK.hat)return muetze(SK.hat,6.4,1);
  const n=sin(t*2.3)*1.2-Z.sn*Z.mv,h=dreh(K,-2,0,4.6,0,.34);glocke(h,[[0,16.4],[1.6,16]],h1,{dz:1.4,ln:C('#0c0f33')});glocke(h,[[1.6,10.8],[4.8,9.9]],C('#8a3cff'),{dz:2.2});kugel(h,10.4,0,3.4,[1.4,2.7,2.4],C('#ffd23a'),{dz:3});
  glocke(h,[[4.8,9.9],[11,7.2,-.8],[17,4.8,-3.2,n*.3],[22,2.8,-7.4,n*.7],[24,1.3,-12.6,n]],h1,{dz:2.6,ln:C('#0c0f33')});const e=pt(h,-13.4,n*1.2,22);bild(e,sin(t*2)*.3,g=>stern2(g,4.4),null,st0(),{dz:4,ln:'#a8780a'});
},nach(g){if(WEISS||Z.ohne)return;const p=pt(W,15.6,0,1),r=(9+sin(Z.t*5)*1.6)*(1+Z.at*.5),q=g.createRadialGradient(p[0],sy(p),1,p[0],sy(p),r);q.addColorStop(0,'rgba(140,255,255,.5)');q.addColorStop(1,'rgba(140,255,255,0)');g.fillStyle=q;kreis(g,p[0],sy(p),r);g.fill();}};
const st0=()=>C('#ffe66b'),stern2=(g,r,k=.46)=>{for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,q=i%2?r*k:r;i?g.lineTo(cos(a)*q,sin(a)*q):g.moveTo(cos(a)*q,sin(a)*q);}g.closePath();};

/* Bibbernd: Yeti, dem immer kalt ist. Zotteliges Fell, Eiskristalle auf Kopf und Rücken, dicker Schal, Eisstab. Er zittert */
FIG.frost={zit:.32,m:{h:11.5,r:15.4,k:10,w:[12,6,18],rs:2,rh:.25,hop:1.7},bau(b){
  const t=Z.t,eis=C('#e8f8ff'),el=C('#5cb8e6');
  beine({b:5.6,r:4.4,col:b.color,s:7.5,hub:4.6,bau:(s,f)=>{kugel(f,1.6,0,0,[7,5,3.6],b.light,{dz:.6});for(const k of[-1,0,1])kugel(f,7.6,k*2.9,-.7,[2,1.6,1.6],b.light,{dz:.9,w:.7});}});
  for(const[a,z,l]of[[-.7,11,9],[.7,11,9],[0,13,13],[0,5,10]])blatt(pt(T,-8.4,sin(a)*6,z-1),pt(T,-13-l*.5,sin(a)*12,z+l*.75),3.4,eis,{eck:1,ln:el,m:.35,stumpf:.5});
  kugel(T,0,0,7,[11,12.4,12.2],b.color,{on:(g,p)=>auf(g,p,0,-.12,g=>{g.fillStyle=farbe(b.light);g.beginPath();for(let i=0;i<=22;i++){const a=i/22*TAU,r=i%2?7.4:8.8;g.lineTo(cos(a)*r,sin(a)*r*.95);}g.closePath();g.fill();})});
  for(let i=0;i<11;i++){const a=i/11*TAU,c=cos(a),s=sin(a);blatt(pt(T,c*8.6,s*9.8,1.4),pt(T,c*11.8,s*13.2,-6.4+sin(t*3+i)*.5),3.4,b.color,{stumpf:.8,m:.3});}
  glocke(T,[[11.4,8.8],[13.4,9.8],[16,9.4]],C('#2d6e96'),{dz:1.6});{const w=sin(t*2.4)*1.6-Z.sn*Z.mv*2;rohr([pt(T,7,-5.6,13),pt(T,10.6,-7,8),pt(T,11.4-Z.mv*3,-7.6+w,1)],[2.6,3,3.3],C('#2d6e96'),{dz:2.6});}
  const ar={col:b.color,hand:b.light,r:3.9,hr:4.5,l:9,sch:[0,11,12]};
  arm(-1,Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(-1,ar):pt(T,10.4,-5.4,5+sin(t*30)*.3),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{arm(1,pt(W,0,0,-.6),ar);rohr([pt(W,-10,0,-4.4),pt(W,12,0,.4)],1.5,eis,{ln:el});blatt(pt(W,10,0,0),pt(W,26+Z.at*4,0,1.4),5,C('#bdeaff'),{eck:1,ln:el,m:.34,stumpf:.15,dz:.6});blatt(pt(W,10,0,0),pt(W,17,0,8.4),2.6,eis,{eck:1,ln:el,m:.35,stumpf:.3,dz:.4});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,eis=C('#e8f8ff'),el=C('#5cb8e6');
  for(const s of[-1,1])for(const[z,l]of[[2,6],[-3,6.4],[-7.4,5]])blatt(pt(K,-1,s*10.4,z+1),pt(K,-2,s*(11.6+l),z-3.4),3,b.color,{stumpf:.8,m:.3});
  kugel(K,0,0,0,[12,12.4,11.6],b.color,{on:(g,p)=>{auf(g,p,0,-.14,g=>{g.fillStyle=farbe(b.light);oval(g,-4,-1.4,6.4,6.8);g.fill();oval(g,4,-1.4,6.4,6.8);g.fill();oval(g,0,3.4,7.6,5.6);g.fill();});gesicht(g,p,{y:.02,r:4.2,pupil:C('#1d4f75'),brow:C('#2d6e96'),bq:-1,rot:'rgba(120,150,255,.4)',mund:'teeth',mc:C('#1d4f75'),mw:3.4,my:-.5});}});
  if(SK.hat)return muetze(SK.hat,6.4,1);
  for(const[y,x,l,w]of[[-7.4,-1,9,2.8],[7.4,-1,9,2.8],[-4,0,14,3.4],[4,0,14,3.4],[0,-1,18,4]])blatt(pt(K,x,y*.9,8.4-abs(y)*.3),pt(K,x-1.6,y*1.5,9.4+l),w,eis,{eck:1,ln:el,m:.3,stumpf:.7,dz:2});
},nach(g){if(WEISS||F.dead||AC.lowFx)return;const k=(Z.t*.55)%1;if(k>.62)return;const p=pt(K,13+k*9,0,-3+k*3);g.fillStyle='rgba(255,255,255,'+(.5*(1-k/.62)).toFixed(2)+')';kreis(g,p[0],sy(p),1.6+k*5);g.fill();kreis(g,p[0]+3*k,sy(p)-3*k,1+k*4);g.fill();}};

/* Kreiselda: Der ganze Körper ist ein Kreisel, der auf seiner Spitze tanzt. Boxhandschuhe, Propellermütze, Zöpfe, die im Schwung abstehen */
FIG.wirbel={m:{h:15,r:11,k:10.6,w:[12,8,22],rs:-9,hop:0,jy:4},bau(b){
  const t=Z.t,st=C('#3a8cff'),sd=C('#1a4f99'),sp=t*(4+Z.mv*8)+(1-Z.at)*Z.at*22,q=(Z.dd?.3:.06)+.04*Z.mv,k=dreh(rahmen(Z.a,0,0,Z.dd?2:0),0,0,0,0,cos(t*(Z.dd?2:6))*q-.12*Z.mv*Z.rw*cos(Z.da),sin(t*(Z.dd?2:6))*q);
  kugel(k,0,0,1.2,[1.7,1.7,2.2],'#c4cede');
  glocke(k,[[1.6,1.5],[5,3.6],[11,10.8],[15,14.4],[18,13.8],[21.6,8.4],[25.4,5]],b.color,{on:(g,p)=>{for(let i=0;i<6;i++){const a=wrap(sp+i*TAU/6);aufL(g,p,[3,6,8.6,11,13,15,16.6,18,19.8,21.6].map((z,j)=>[a+j*.1,z]),i%2?st:C('#ffd23a'),i%2?3.6:2);}aufL(g,p,Array.from({length:29},(_,i)=>[-PI+i*PI/14,15.6]),sd,1.6);}});
  T=dreh(k,0,0,15);const ar={col:b.color,r:2.1,l:8.8,sch:[0,6.6,9],hand:st,hr:5.2};
  for(const s of[-1,1]){let h;
    if(Z.at>.02){const w=(1-Z.at)*TAU+(s>0?.3:PI+.3),f=rahmen(Z.a+w);h=pt(f,17.5,0,22);}
    else if(Z.dd||Z.ju>.3||Z.hu>.3||Z.sd)h=frei(s,ar);else{const u=sin(t*4+s*1.6)*1.4+Z.sn*s*3*Z.mv;h=pt(rahmen(Z.a),12.5+u,s*8.8,22.5+sin(t*4+s)*1.1);}
    arm(s,h,ar);kugel(rahmen(Z.a,h[0],h[1],h[2]),-4,0,-1.4,[1.8,3.2,3.2],'#ffffff',{dz:1});kugel(rahmen(Z.a,h[0],h[1],h[2]),1,-s*3.4,2,2.2,st,{dz:1.8});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,rot=C('#ff4d4d'),tk=C('#3fd6c0'),gb=C('#ffd23a'),br=C('#2a3550'),fl=.5+Z.mv*.5+Z.at*.7;
  for(const s of[-1,1]){const w=sin(t*5+s)*1.4,ps=bogen(pt(K,-3,s*9.4,3),pt(K,-5,s*(14+fl*3),4+fl*3),pt(K,-7-fl*3,s*(16+fl*5),-2+fl*6+w),4);rohr(ps,[3,3.4,3,1],br);kugel(rahmen(0,...ps[1]),0,0,0,2,rot,{dz:1,w:.8});}
  kugel(K,0,0,0,[11.6,12,11.6],b.color,{on:(g,p)=>gesicht(g,p,{y:-.06,r:4.4,pupil:'#1a3a78',brow:br,bq:.6,rot:'rgba(255,90,110,.3)',mund:'grin',mc:br,mw:3.6,my:-.55})});
  if(SK.hat)return muetze(SK.hat,6.4,.98);
  const h=dreh(K,-1,0,2.6,0,.14);glocke(h,[[2.4,11.9],[6,11.2],[9.6,8.2],[11.6,3.4]],rot,{dz:1.2,on:(g,p)=>innen(g,p,g=>{for(let i=0;i<6;i++){g.fillStyle=farbe([rot,tk,gb][i%3]);const c=pt(h,0,0,12.4);g.beginPath();g.moveTo(c[0],sy(c));let n=0;for(let j=0;j<=6;j++){const a=i*TAU/6+j*TAU/36,e=pt(h,cos(a)*13.4,sin(a)*13.4,1);g.lineTo(e[0],sy(e));}g.closePath();if(i%3)g.fill();}})});
  blatt(pt(h,9,0,3.6),pt(h,17.4,0,1.8),5.4,sd0(),{stumpf:.9,m:.4,dz:1.8});
  rohr([pt(h,0,0,11.6),pt(h,0,0,14.6)],1,'#8a94a8',{dz:1.4});const w=t*(9+Z.mv*14+Z.at*30);for(const s of[0,PI])blatt(pt(h,0,0,15),pt(h,cos(w+s)*12.4,sin(w+s)*12.4,15),2.7,s?tk:gb,{m:.62,dz:2.4});kugel(h,0,0,15.2,1.6,rot,{dz:3,w:.7});
}};
const sd0=()=>C('#1a4f99');

/* Rostbert: Roboter auf Ketten mit Kastenkopf, Sehschlitz, Greifzange und Drehkanone. Er ist schon etwas rostig */
FIG.rex={m:{h:9.5,r:15,k:8.6,w:[9,11,17],rs:3.5,hop:.5,jy:2},bau(b){
  const t=Z.t,ste=C('#3a404d'),dkl=C('#22262e'),F1=rahmen(Z.a+Z.da*.35),lauf=Z.w*2.2*Z.rw;
  for(const s of[-1,1])for(const y of s*F1[4]<0?[5.4,8.6]:[8.6,5.4])rohr([pt(F1,-6.6,s*y,4.2),pt(F1,6.6,s*y,4.2)],4.2,ste,{ln:dkl,dz:s*F1[4]>0&&y>7?1:-.5,on:g=>{
    if(y<7){return;}const q=[];for(let i=0;i<14;i++){const u=((i/14+lauf/TAU/3)%1+1)%1*38,a=u<13.2?[u-6.6,4.2]:u<19?[6.6+sin((u-13.2)/5.8*PI)*4.2,cos((u-13.2)/5.8*PI)*4.2]:u<32.2?[6.6-(u-19),-4.2]:[-6.6-sin((u-32.2)/5.8*PI)*4.2,-cos((u-32.2)/5.8*PI)*4.2];q.push(a);}
    if(s*F1[4]*KZ<.12)return;for(const[x,z]of q)linie(g,dkl,1.7,pt(F1,x*.98,s*y,4.2+z*.96)[0],sy(pt(F1,x*.98,s*y,4.2+z*.96)),pt(F1,x*.86,s*y,4.2+z*.66)[0],sy(pt(F1,x*.86,s*y,4.2+z*.66)));
    for(const x of[-6,0,6]){const c=pt(F1,x,s*(y+4),4.2);g.fillStyle='#8a94a8';oval(g,c[0]-0,sy(c)-0,max(.6,2.1*abs(F1[4])),2.1);g.fill();g.strokeStyle=dkl;g.lineWidth=.8;g.stroke();}}});
  glocke(T,[[-2,5],[1,5]],ste);
  kasten(T,0,0,7.6,7.4,9,7,b.color,{on:(g,p)=>{
    aufK(g,p,0,g=>{g.fillStyle='rgba(150,78,30,.55)';oval(g,5.6,4.4,3,2.2,.4);g.fill();oval(g,-7,-5,1.7,1.4);g.fill();g.fillStyle=farbe(dkl);g.beginPath();g.roundRect(-5.4,-3.6,10.8,6.6,1.6);g.fill();g.fillStyle='#ffb02e';for(let i=0;i<4;i++){const h=2+abs(sin(t*3+i*1.7))*2.6;g.fillRect(-4.2+i*2.3,2-h,1.5,h);}g.fillStyle=farbe(C('#6b7488'));for(const x of[-7.4,7.4])for(const y of[-5.4,5.4]){kreis(g,x,y,.9);g.fill();}});
    aufK(g,p,1,g=>{g.fillStyle=farbe(ste);g.beginPath();g.roundRect(-5.6,-4,11.2,8,1.4);g.fill();for(let i=-1;i<2;i++)linie(g,'#8a94a8',1.1,-3.8,i*2.2,3.8,i*2.2);g.fillStyle='rgba(150,78,30,.5)';oval(g,6.4,4.6,2,1.5);g.fill();});
    for(const n of[2,3])aufK(g,p,n,g=>{g.fillStyle='rgba(150,78,30,.45)';oval(g,3,5,3.6,1.6);g.fill();g.fillStyle=farbe(C('#6b7488'));kreis(g,0,-1,3.6);g.fill();});}});
  for(const x of[-1,1])rohr([pt(T,-7.6,x*4,8),pt(T,-10,x*4,12),pt(T,-10,x*4,16)],1.7,dkl,{glatt:1});if(!Z.dd&&!WEISS)this.dampf=pt(T,-10,4,18);
  const ar={col:ste,r:2.4,hr:3,l:8.4,sch:[0,10.4,11.6],hand:C('#6b7488')};for(const s of[-1,1])kugel(T,0,s*9.8,11.6,3.8,C('#6b7488'),{dz:.8});
  const zange=(h,a,z)=>{const f=dreh(rahmen(a,h[0],h[1],h[2]),1.6,0,0,0,z);const o=.55+sin(t*2.2)*.28;for(const s of[-1,1]){const m=pt(f,3.4,s*(2.4+o),0),e=pt(f,7.6,s*(1+o*.6),0);rohr([pt(f,0,s*1,0),m,e],[1.8,1.7,.9],ste,{dz:1.6});}};
  {const l=Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(-1,ar):pt(T,9.6,-9.6,4+sin(t*1.8)*1.2);arm(-1,l,ar);zange(l,Z.a,Z.ju>.3?1.2:Z.mv||Z.dd?-.9:-.1);}
  if(Z.ohne){const l=frei(1,ar);arm(1,l,ar);zange(l,Z.a,-.9);}else{arm(1,pt(W,-2,0,0),Object.assign({},ar,{hand:0}));rohr([pt(W,-4,0,0),pt(W,4,0,0)],5,ste);const v=t*(2+Z.at*40);
    for(let i=0;i<5;i++){const a=v+i*TAU/5;rohr([pt(W,4,cos(a)*2.5,sin(a)*2.5),pt(W,19,cos(a)*2.5,sin(a)*2.5)],1.25,i%2?dkl:'#59606f',{glatt:1});}glocke(vorn(W,15.4,0,0),[[0,4],[2.2,4]],ste,{cap:dkl});glocke(vorn(W,5,0,0),[[0,4.6],[1.6,4.6]],C('#ffb02e'));}
  this.kopf(b);
},kopf(b){
  const t=Z.t,ste=C('#3a404d'),auge1=C('#ff3b3b');glocke(K,[[-9,4],[-6,4]],ste);
  kasten(K,0,0,0,8.2,10,7.2,b.color,{on:(g,p)=>{
    aufK(g,p,0,g=>{g.fillStyle=farbe(C('#1a1d24'));g.beginPath();g.roundRect(-8.8,-4.8,17.6,7.4,2.6);g.fill();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=.8;g.stroke();
      const ruhe=!F.dead&&F.hurt<=.3&&!F.emo&&!F.blink;if(ruhe){const x=clamp(sin(t*2.3)*4+Z.bx*2,-5,5);g.fillStyle='rgba(255,59,59,.3)';g.beginPath();g.roundRect(x-4.6,-3.4,9.2,4.6,2.3);g.fill();g.fillStyle=farbe(auge1);g.beginPath();g.roundRect(x-3.2,F.atk>0?-1.8:-2.4,6.4,F.atk>0?1.6:2.6,1.3);g.fill();g.fillStyle='#ffd0c8';kreis(g,x+1.4,-1.5,.7);g.fill();}
      else for(const s of[-1,1]){g.save();g.translate(s*4.3,-1);auge(g,s,{r:3,ink:auge1,brow:0});g.restore();}
      if(F.emo||F.sad||F.hurt>.3||F.dead){g.save();g.translate(0,4.8);AC.mund(g,0,0,farbe(ste),'flat',3);g.restore();}else{g.fillStyle=farbe(ste);for(let i=-2;i<3;i++)g.fillRect(i*2.4-.7,3.6,1.4,2.4);}
      g.fillStyle='rgba(150,78,30,.55)';oval(g,-8,5.4,2.2,1.4,.5);g.fill();});
    for(const n of[2,3])aufK(g,p,n,g=>{g.fillStyle=farbe(C('#6b7488'));kreis(g,0,0,3.4);g.fill();g.strokeStyle=farbe(ste);g.lineWidth=1;g.stroke();});aufK(g,p,4,g=>{g.fillStyle='rgba(150,78,30,.4)';oval(g,4,3,3,1.8,.6);g.fill();});}});
  for(const s of[-1,1])kugel(K,0,s*10.6,0,[3,1.8,3],C('#6b7488'),{dz:.2});
  if(SK.hat)return muetze(SK.hat,7,.9);
  const w=sin(t*3.1)*.7+Z.sn*Z.mv;rohr([pt(K,-3,6,7),pt(K,-4+w*.4,6.6,12),pt(K,-5+w,7,16.4)],1,C('#454e60'));kugel(K,-5+w,7,17.6,2.2,(t*1.4)%1<.5?auge1:C('#ffb02e'),{dz:1});
},nach(g){const e=this.dampf,t=Z.t;if(!e||WEISS||F.dead||AC.lowFx)return;for(let i=0;i<3;i++){const k=(t*(.5+Z.mv*.5)+i/3)%1;g.fillStyle='rgba(70,72,84,'+(.34*(1-k)).toFixed(2)+')';kreis(g,e[0]+sin(t+i)*2*k,sy(e)-k*13,1.4+k*3.4);g.fill();}}};

/* Munkel: Ninja-Katze. Schleicht geduckt, der Schwanz pendelt, die Bänder flattern, der Wurfstern fliegt aus dem Handgelenk */
FIG.schatten={m:{h:13.5,r:10.6,k:10.2,kx:2.4,w:[10,7,19],rs:-7,v:.2,hop:1.6,kn:-.1},bau(b){
  const t=Z.t,rot=C('#d62a2a'),mk=C('#1d1a27'),fell=b.color;
  {const w=sin(t*1.9),q=[pt(T,-5,0,-1),pt(T,-12,w*1.4,-3),pt(T,-17.4,w*3.4,2),pt(T,-18,w*4.8,9),pt(T,-15.4,w*6.4,15)];rohr(q,[2.6,2.5,2.5,2.4,1.7],fell);}
  beine({b:4.2,r:2.8,rr:[3.6,2.8,2.4],col:mk,s:13,hub:7,krumm:.9,fuss:mk,fg:[6.2,3.6,2.9]});
  glocke(T,[[-2.6,5.8],[1,5.2],[7,6.8],[10.6,4.8]],mk,{sx:.86,on:(g,p)=>{for(const s of[-1,1])aufL(g,p,[[s*.9,10.4],[s*.42,7.4],[-s*.12,4.4],[-s*.6,1.6]],b.dark,2.6);aufL(g,p,Array.from({length:23},(_,i)=>[-2.2+i*.2,.6]),rot,2.8);}});
  {const w=sin(t*4)*1.2-Z.mv*2;rohr([pt(T,4.6,-3.4,.4),pt(T,5.6+w*.3,-5,-4),pt(T,5+w,-5.4,-8)],[1.4,1.7,1.1],rot,{dz:1.6});}
  const ar={col:mk,hand:fell,r:2.2,hr:3.3,l:8.4,sch:[0,6.6,8.8]};
  arm(-1,Z.ju||Z.hu||Z.dd||Z.sd?frei(-1,ar):Z.mv?pt(T,-11,-9.5,3+Z.cs):pt(T,8.4,-6,4.6),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{const p=1-Z.at,h=Z.at>.02?pt(W,sin(p*PI)*4,-sin(p*PI)*5,0):pt(W,0,0,0);arm(1,h,ar);
    if(Z.at<.35){const k=Z.at>0?1-Z.at/.35:1;bild([h[0]+cos(Z.a)*4,h[1]+sin(Z.a)*4,h[2]+1],t*3.4,g=>{for(let i=0;i<8;i++){const a=i*PI/4,q=(i%2?2.7:8)*k;i?g.lineTo(cos(a)*q,sin(a)*q):g.moveTo(cos(a)*q,sin(a)*q);}g.closePath();},g=>{g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<4;i++){const a=i*PI/2;g.beginPath();g.moveTo(0,0);g.lineTo(cos(a)*8*k,sin(a)*8*k);g.lineTo(cos(a+PI/4)*2.7*k,sin(a+PI/4)*2.7*k);g.fill();}g.fillStyle=C('#4a5060');kreis(g,0,0,1.5*k);g.fill();},C('#d5dbe8'),{dz:3,ln:C('#4a5060')});}}
  this.kopf(b);
},kopf(b){
  const t=Z.t,rot=C('#d62a2a'),mk=C('#1d1a27'),fell=b.color,z=t%3.4<.16?.35:0;
  for(const s of[-1,1])blatt(pt(K,-1.4,s*6.6,6),pt(K,-2,s*(11.4+z*3),19.4),5,fell,{in:C('#ff9ec4'),ik:.5,eck:1,m:.12,stumpf:1,dz:-.4});
  for(const s of[-1,1]){const w=sin(t*6+s)*1.8;rohr([pt(K,-10,s*1.4,4),pt(K,-16-Z.mv*2,s*3+w*.5,4+Z.mv*2),pt(K,-21-Z.mv*4,s*4.4+w,1+w*.5+Z.mv*5)],[1.5,2,1.2],rot);}
  kugel(K,0,0,0,[11.6,12.2,11],fell,{on:(g,p)=>{if(F.calm!==false||F.atk>0)band(g,p,-PI,PI,-1.5,-.3,mk,26);gesicht(g,p,{y:.02,gap:.42,r:4.4,white:C('#ffe04a'),pupil:C('#5a4a00'),schlitz:1,mund:F.emo||F.hurt>.3||F.dead||F.sad?'flat':0,mc:'#ffffff',my:-.5});
    if(F.calm!==false||F.atk>0)setz(g,p,0,-.3,g=>{g.fillStyle=C('#ff9ec4');g.beginPath();g.moveTo(-1.7,-1.3);g.lineTo(1.7,-1.3);g.lineTo(0,.9);g.closePath();g.fill();});}});
  for(const s of[-1,1])for(const k of[-1,1])rohr([pt(K,8.4,s*7,-2.6),pt(K,8.6,s*16,-3+k*2.2+sin(t*2+k)*.5)],.42,b.light,{nc:1,w:0,glatt:1,dz:2});
  glocke(K,[[2.9,12],[6.6,11]],rot,{dz:.9,cap:fell,on:(g,p)=>aufG(g,p,0,4.7,g=>{g.fillStyle=C('#d5dbe8');g.beginPath();g.roundRect(-4.6,-1.9,9.2,3.8,1);g.fill();g.strokeStyle=C('#4a5060');g.lineWidth=.8;g.stroke();linie(g,C('#4a5060'),1,-1.6,-1,0,1,1.6,-1);})});
  if(SK.hat)muetze(SK.hat,7.4,.86);
}};

/* Knallfred: großer, gemütlicher Bär mit Fliegermütze und einem Raketenrohr auf der Schulter */
FIG.bumm={m:{h:10.5,r:17,k:9.8,kx:1.6,w:[2,15.4,26],rs:6,rh:.1,hop:1.4,jy:1},bau(b){
  const t=Z.t,ol=C('#4f5d33'),od=C('#2c351b');
  beine({b:6.2,r:4.8,col:b.color,s:7.5,hub:4.4,bau:(s,f)=>{kugel(f,1.4,0,0,[6.6,5,3.7],b.color,{dz:.6});}});kugel(T,-11,0,0,3.2,b.color,{dz:-.5});
  kugel(T,0,0,7.4,[11.8,13.4,12.8],b.color,{on:(g,p)=>auf(g,p,0,-.16,g=>{g.fillStyle=farbe(b.light);oval(g,0,0,8.8,8.4);g.fill();})});
  glocke(T,[[-1.4,12.6],[1.4,13.6]],C('#6b4423'),{sx:.9,dz:1,on:(g,p)=>aufG(g,p,0,0,g=>{g.fillStyle=C('#ffd23a');g.beginPath();g.roundRect(-3,-2.2,6,4.4,1);g.fill();g.fillStyle=farbe(C('#6b4423'));g.fillRect(-1.4,-.9,2.8,1.8);})});
  const ar={col:b.color,hand:b.color,r:3.9,hr:4.7,l:9.4,sch:[0,12,13]};
  arm(-1,Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(-1,ar):pt(T,9,-11,5+sin(t*1.8)*.8),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{arm(1,Z.ju>.3?pt(W,0,1,-2):pt(W,7,1.6,-5.4),ar);
    glocke(vorn(W,-14,0,0),[[0,6],[3,4.6]],od,{cap:'#111'});rohr([pt(W,-10,0,0),pt(W,14,0,0)],4.9,ol,{on:g=>{for(const x of[-5,8]){const p=pt(W,x,0,0),n=[W[0]*0,0];const c=pt(W,x,0,4.7),d=pt(W,x,0,-4.7);linie(g,C('#6b7d45'),2.4,c[0],sy(c),d[0],sy(d));}}});glocke(vorn(W,14,0,0),[[0,5.6],[3.4,6]],od,{cap:'#15180c',dz:.6});
    const k=Z.at>.12?0:1;if(k){glocke(vorn(W,16.4,0,0),[[0,3.6],[3.4,3.4],[6.4,1.4]],C('#e8402f'),{dz:1.6});}kasten(W,3,-3.4,6,2.2,1.2,1.8,od,{dz:1});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,led=C('#6b4423'),ld=C('#3a2410');
  for(const s of[-1,1])kugel(K,-1,s*10.4,9,[3,4.4,4.4],b.color,{dz:.6,on:(g,p)=>auf(g,p,0,.1,g=>{g.fillStyle=farbe(C('#ffb3b3'));oval(g,0,0,2.4,2.4);g.fill();})});
  kugel(K,0,0,0,[12,13,11.8],b.color,{on:(g,p)=>gesicht(g,p,{y:.02,gap:.4,r:3.9,mund:0})});
  kugel(K,9.6,0,-4.4,[4.6,5.8,4.6],b.light,{dz:1.4,on:(g,p)=>{auf(g,p,0,-.12,g=>AC.mund(g,0,1.4,ld,'smile',2.8));auf(g,p,0,.62,g=>{g.fillStyle=farbe(C('#ff7a8a'));g.beginPath();g.ellipse(0,0,2.7,2,0,0,TAU);g.fill();g.strokeStyle=ld;g.lineWidth=.9;g.stroke();g.fillStyle='rgba(255,255,255,.7)';oval(g,-.8,-.7,.8,.5);g.fill();});}});
  if(SK.hat)return muetze(SK.hat,6.6,1.02);
  const h=dreh(K,-1.6,0,1.4,0,.16);glocke(h,[[2,13],[6,12.4],[10,9.4],[12.4,4]],led,{dz:1.5,ln:ld});for(const s of[-1,1])rohr([pt(K,-1,s*12.4,3),pt(K,.6,s*13,-4),pt(K,1.6,s*12.4,-8.4)],[3.4,3.4,2.4],led,{ln:ld,dz:1.6});
  glocke(h,[[2.4,13.4],[4.6,13]],ld,{dz:1.8,cap:led});for(const s of[-1,1]){kugel(h,11,s*4.9,6,[2.6,4.5,3.9],C('#c9a24a'),{dz:2.4});kugel(h,12.6,s*4.9,6.2,[1.8,3.3,2.8],C('#8fe3ff'),{dz:3.2,w:.7,on:(g,p)=>{g.fillStyle='rgba(255,255,255,.75)';oval(g,p.m[0]-1,sy(p.m)-.9,1,.7,-.6);g.fill();}});}
}};

/* Burghart: Ritter in voller Rüstung mit Federbusch und einem Schild, hinter dem er fast verschwindet */
FIG.bollwerk={m:{h:13,r:13.5,k:10,w:[13,-5,14.5],rs:-9,hop:1.4,jy:-4},bau(b){
  const t=Z.t,st=C('#eef2f8'),sg=C('#8a94a8'),sl=C('#4a5266'),rot=C('#d62a2a');
  if(!Z.dd)flaeche(T,[[-6,-8,13],[-6,8,13],[-9.6-Z.mv*5,9.4+Z.sn,1],[-11-Z.mv*6,11,-11],[-12-Z.mv*6,sin(t*2)*2,-10],[-11-Z.mv*6,-11,-11],[-9.6-Z.mv*5,-9.4+Z.sn,1]],rot,{innen:C('#7a0e0e'),ln:C('#7a0e0e'),dz:-1,rund:1,on:g=>{if(T[1]>.1)return;for(const y of[-3.4,.4,4])linie(g,'rgba(60,4,10,.4)',1.3,pt(T,-7,y*.7,10)[0],sy(pt(T,-7,y*.7,10)),pt(T,-11-Z.mv*5,y*1.3+sin(t*2+y)*.5,-7)[0],sy(pt(T,-11-Z.mv*5,y*1.3+sin(t*2+y)*.5,-7)));}});
  beine({b:5.2,r:3.4,rr:[4.2,3.4,3.4],col:sl,stiefel:st,fuss:sg,fg:[6.8,4.4,3.4],s:7.5,hub:4.6});
  glocke(T,[[-3.6,8],[.4,7],[7,9.6],[12.6,6]],st,{sx:.86,ln:sl,on:(g,p)=>{aufL(g,p,Array.from({length:23},(_,i)=>[-2.2+i*.2,.2]),b.color,3);aufG(g,p,0,7,g=>{linie(g,sg,1.2,0,-5,0,6);});aufG(g,p,.0,7.4,g=>{g.fillStyle=farbe(b.color);g.beginPath();g.moveTo(0,-3.6);g.lineTo(3.2,-1);g.lineTo(0,3.6);g.lineTo(-3.2,-1);g.closePath();g.fill();});}});
  const ar={col:sl,hand:sg,r:3,hr:4.1,l:8.8,sch:[0,9,10]};
  arm(1,Z.ju||Z.hu||Z.dd||Z.sd||Z.mv||Z.at?frei(1,Object.assign({vor:.5},ar)):pt(T,3,13,1+sin(t*2)*.5),ar);
  for(const s of[-1,1])kugel(T,0,s*9.4,11.4,[5,5.2,4.4],b.color,{dz:2,on:(g,p)=>auf(g,p,s*1.2,.5,g=>{g.strokeStyle=farbe(b.dark);g.lineWidth=1;g.beginPath();g.arc(0,2,4,PI*1.1,PI*1.9);g.stroke();})});
  if(Z.ohne)arm(-1,frei(-1,ar),ar);else{arm(-1,pt(W,-2.4,0,0),Object.assign({},ar,{hdz:0}));const S=vorn(W,-1,0,0);
    glocke(S,[[-.4,12.6],[1.6,12.8],[2.6,11.4]],C('#ffd23a'),{dz:3,ln:C('#7a5210'),cap:C('#ffd23a')});glocke(S,[[1.6,10.6],[3.4,9.2],[4.6,5.4],[5,1.5]],C('#5b6fa8'),{dz:3.6,ln:'#26305a',on:(g,p)=>{const m=pt(S,0,0,5),a=S[0],q=S[3];g.save();g.transform(S[3]*-1,-(S[4]*KY-S[5]*KZ),-S[0]*-1*-1,-((S[1]*KY-S[2]*KZ)),m[0],sy(m));g.restore();
      if(S[8]*KY+S[7]*KZ<.1)return;g.save();g.transform(-S[3],-(S[4]*KY-S[5]*KZ),S[0],S[1]*KY-S[2]*KZ,m[0],sy(m));g.rotate(PI);g.fillStyle=farbe(C('#ffd23a'));g.strokeStyle=C('#7a5210');g.lineWidth=1;stern(g,0,0,6.8);g.fill();g.stroke();g.restore();}});
    for(let i=0;i<8;i++){const a=i*PI/4+.4;const c=pt(S,cos(a)*11.7,sin(a)*11.7,2.4);if(S[8]*KY+S[7]*KZ>.1)kugel(rahmen(0,...c),0,0,0,1.1,'#fff6d0',{dz:4.4,w:.6,nc:1});}}
  this.kopf(b);
},kopf(b){
  const t=Z.t,st=C('#eef2f8'),sg=C('#8a94a8'),sl=C('#4a5266'),rot=C('#d62a2a');
  if(!SK.hat){const w=sin(t*2.6)*1.6-Z.sn*Z.mv*2;rohr([pt(K,-2,0,10),pt(K,-4,0,16.4),pt(K,-9,w*.4,20),pt(K,-15,w,17.6),pt(K,-19-Z.mv*2,w*1.5,11)],[2,3.6,4.4,4,1.6],rot,{ln:C('#7a0e0e')});}
  glocke(K,[[-9.4,8.6],[-6,10.8],[2,11.6],[7,9.6],[10.4,5],[11.4,1.6]],st,{ln:sl,on:(g,p)=>{p.gz=.8;p.gs=11;innen(g,p,g=>aufG(g,p,0,1,g=>{g.fillStyle='#14121f';g.beginPath();g.roundRect(-10.6,-4.4,21.2,8.4,3);g.fill();}));
    if(F.dead||F.hurt>.3||F.emo||F.sad)gesicht(g,p,{y:0,gap:.42,r:3.4,ink:C('#fff6c8'),mund:F.emo||F.sad?'flat':0,mc:sl,my:-.62});else for(const s of[-1,1])aufG(g,p,s*.42,1,g=>{if(F.blink){linie(g,C('#fff6c8'),1.2,-2.6,0,2.6,0);return;}g.fillStyle='rgba(255,240,150,.35)';oval(g,Z.bx*1.5,0,4,3.2);g.fill();g.fillStyle=C('#fff6c8');oval(g,Z.bx*1.5,Z.by*1.4,2.5,F.atk>0?1.3:2.1);g.fill();});
    aufL(g,p,Array.from({length:33},(_,i)=>[-PI+i*PI/16,5.6]),b.color,2.6);for(const a of[0,PI])aufL(g,p,[[a,11.2],[a,8.6],[a,5.6]],b.color,3);for(const s of[-1,1])for(let i=0;i<3;i++)aufG(g,p,s*(.34+i*.24),-6.2,g=>{g.fillStyle=farbe(sl);oval(g,0,0,.7,1.5);g.fill();});}});
  for(const s of[-1,1])kugel(K,0,s*11,1,[3,1.7,3],b.color,{dz:.5});
  if(SK.hat)muetze(SK.hat,7,.92);
}};

/* Kaktor: ein Kaktus in Stiefeln. Sombrero, Schnauzbart und eine Stachelkugel in der Hand */
FIG.stachel={m:{h:6,r:20,k:12,w:[13,9,9],rs:-8,rh:-.2,hop:2.2,jy:6},saeule(b,z0){
  const w=sin(Z.t*2.1)*.045*(1-Z.mv)+Z.sn*.06*Z.mv,f=dreh(rahmen(Z.kd,0,0,z0),0,0,0,0,-.06*Z.mv,w),q=1+Z.hu*-.08;
  const p=glocke(f,[[1,8.4],[4,10.4],[12,11],[22,11.2],[29,10.2],[34,7],[36.6,2.6]].map(([z,r])=>[z*q,r]),b.color,{on:(g,p)=>{p.gz=22.4*q;p.gs=12;for(let i=0;i<10;i++){const a=wrap(i*TAU/10+.3);aufL(g,p,[2,8,14,20,26,31,34].map(z=>[a,z*q]),'rgba(20,70,24,.42)',1.6);}
    for(let i=0;i<20;i++){const a=wrap(i*TAU/10),z=[5,9.5,14,30][i%4]*q+(i>9?2:0);if(abs(a)<.95&&z>12&&z<33)continue;aufG(g,p,a,z,g=>{for(const k of[-.9,0,.9])linie(g,C('#fffbe0'),.9,0,0,sin(k)*2.8,-cos(k)*2.8);});}
    gesicht(g,p,{y:.12,gap:.42,r:4.2,brow:C('#1f5e1d'),bq:.7,mund:F.calm!==false?0:'flat',mc:C('#1f3d10'),mw:3,my:-.66});
    if(F.calm!==false)aufG(g,p,0,16.4*q,g=>{g.fillStyle=farbe(C('#2a1a0a'));for(const s of[-1,1]){g.beginPath();g.moveTo(0,-1.6);g.quadraticCurveTo(s*4,-3.6,s*7.6,1.6+sin(Z.t*3)*.5);g.quadraticCurveTo(s*4.4,1.4,s*2,2);g.quadraticCurveTo(s*.6,2,0,.8);g.closePath();g.fill();}});}});
  return[f,p,q];
},hut(b,f,q){
  if(SK.hat){K=dreh(f,0,0,27*q);return muetze(SK.hat,6,.86);}
  const h=dreh(f,-1.6,0,31.5*q,0,.24),st=C('#a8763c'),sd=C('#5a3a14');glocke(h,[[0,10],[.6,14.6],[1.9,16.2]],st,{dz:2,ln:sd,on:(g,p)=>{for(let i=0;i<16;i++)aufG(g,p,i*TAU/16,2,g=>{g.fillStyle=i%2?C('#ff6fae'):C('#ffe066');oval(g,0,-.4,1.5,1.1);g.fill();},.02);}});
  glocke(h,[[2,9.4],[5,8.4],[12,6],[15,3]],st,{dz:3,ln:sd,on:(g,p)=>aufL(g,p,Array.from({length:23},(_,i)=>[-2.2+i*.2,4.4]),C('#e8402f'),2.6)});
  const b1=pt(h,8,-4.4,5.6);for(let i=0;i<5;i++){const a=i/5*TAU+.3;kugel(rahmen(0,b1[0]+cos(a)*2.4,b1[1],b1[2]+sin(a)*2.4),0,0,0,1.8,C('#ff6fae'),{dz:5,ln:'#a02a60',w:.8});}kugel(rahmen(0,...b1),0,0,0,1.6,C('#ffe066'),{dz:6,w:.7});
},bau(b){
  const t=Z.t,sp=C('#fffbe0');beine({b:5,r:3,l:5,s:8,hub:6,col:b.dark,fuss:'#8a5a2b',sohle:'#3a2410',fg:[6.6,4.2,3.4]});
  const[f,p,q]=this.saeule(b,Z.hop+3+(Z.dd?0:0));T=dreh(rahmen(Z.a,0,0,Z.hop+3),0,0,0,0,0,sin(t*2.1)*.045);
  const wk=Z.ju>.3?sin(t*10)*3:sin(t*2.6)*1.2,lk=Z.dd?[pt(T,0,-9,18),pt(T,0,-15,17),pt(T,1,-17,8)]:Z.hu>.3?[pt(T,0,-9,18),pt(T,0,-17,18),pt(T,0,-20,27)]:[pt(T,0,-9,14),pt(T,0,-16.6,14+Z.cs*Z.mv),pt(T,-1,-17+wk*.4,Z.sd?6:25+Z.cs*Z.mv*2)];
  const dorn=(ps,n)=>({on:g=>{for(let i=0;i<n;i++){const c=zw(ps[1],ps[2],i/(n-1||1)),x=c[0],y=sy(c);for(const k of[-1,1])linie(g,sp,.9,x+k*2,y,x+k*4.6,y-1.4);}}});
  rohr(lk,[4,4,3.4],b.color,dorn(lk,3));
  let h;if(Z.ohne)h=Z.dd?pt(T,1,17,8):Z.ju>.3?pt(T,0,17-wk*.4,27):pt(T,3,15,8);else if(Z.at>.02){const u=1-Z.at;h=pt(W,sin(u*PI)*5,-1,3-u*3);}else h=pt(W,0,0,0);
  const st=pt(T,0,8,12),el=Z.ohne?knick(st,h,8.4,[T[3],T[4],-.6]):pt(T,1,15.6,9.4),rk=[st,el,h];rohr(rk,[4,3.9,3.6],b.color,dorn(rk,2));
  if(!Z.ohne&&Z.at<.4){const k=Z.at>0?1-Z.at/.4:1,c=[h[0]+cos(Z.a)*3,h[1]+sin(Z.a)*3,h[2]+5.4*k];for(let i=0;i<11;i++){const a=i/11*TAU+t*1.2;blatt([c[0]+cos(a)*4*k,c[1],c[2]+sin(a)*4*k],[c[0]+cos(a)*8.4*k,c[1],c[2]+sin(a)*8.4*k],1.3*k,sp,{eck:1,m:.1,stumpf:1,dz:1.6,ln:'#7a6a30'});}kugel(rahmen(0,...c),0,0,0,5.2*k,C('#3d9a3a'),{dz:2.6});}
  this.hut(b,f,q);
},kopf(b){Z.kd=PI/2;const[f,p,q]=this.saeule(b,-5);this.hut(b,f,q);}};

/* Hinnerk: alter Fischer mit Holzbein, Ölmantel, Südwester und langem Bart. Die Angel wippt, beim Auswerfen schnellt sie nach vorn */
FIG.hein={m:{h:12.5,r:13.4,k:10,kx:1.4,w:[9,6,15],rs:0,hop:1.8,wank:.03,jy:7},bau(b){
  const t=Z.t,gelb=C('#ffcf33'),gd=C('#8a5f00'),gl=C('#d99a00'),holz=C('#b57a3c'),hd=C('#4a2a12');
  beine({b:4.8,r:3,rr:[3.6,3,2.6],col:b.dark,s:7.5,hub:5,bau:(s,f)=>{if(s<0){const p=pt(f,-1.6,0,5.4),e=pt(f,-1.2,0,-2.2);rohr([p,e],[2.6,1.7],holz,{ln:hd,dz:1.6});kugel(f,-1.6,0,5.6,3,hd,{dz:1.4});}else{rohr([pt(f,-1.4,0,1),pt(f,-1.4,0,5.4)],3.3,'#2f3a44',{dz:.4});kugel(f,1.6,0,0,[6.6,4,3.4],'#2f3a44',{dz:.8});}}});
  glocke(T,[[-6.6,11.4,-Z.mv*1.2,Z.cs*Z.mv],[-2,10],[3,9],[8.6,8.6],[13,5.6]],gelb,{sx:.88,ln:gd,on:(g,p)=>{aufL(g,p,[[0,-6.6],[0,0],[0,6],[0,12]],gd,1.2);for(const z of[-3.4,1.6,6.6])aufG(g,p,-.2,z,g=>{g.fillStyle=hd;kreis(g,0,0,1.3);g.fill();});aufL(g,p,Array.from({length:25},(_,i)=>[-PI+i*PI/12,-5.4]),gl,1.6);aufL(g,p,Array.from({length:21},(_,i)=>[-2+i*.2,2.8]),b.color,2.2);}});
  const ar={col:gelb,o:{ln:gd},hand:C('#f6cba6'),r:3,hr:3.6,l:8.6,sch:[0,8.2,10.2]},wurf=Z.at>.02?1-Z.at:-1,pit=wurf<0?.62+sin(t*1.6)*.05:wurf<.35?mix(.62,-.1,wurf/.35):mix(-.1,.62,(wurf-.35)/.65);
  if(Z.ohne)for(const s of[-1,1])arm(s,frei(s,ar),ar);else{const R=Z.ju>.3?W:dreh(W,0,0,0,0,pit+(Z.sd?.34:0));arm(1,pt(R,0,0,0),ar);arm(-1,Z.ju>.3||Z.mv?frei(-1,ar):pt(R,7,-1,-.4),ar);
    const bg=wurf>=0?-3:-1.6,ps=[pt(R,-6,0,0),pt(R,4,0,0),pt(R,15,0,.6),pt(R,25,0,-.2),pt(R,32,0,bg)];rohr(ps,[1.9,1.6,1.2,.9,.6],holz,{ln:hd});
    kugel(R,4.4,1,-2.6,[2.6,1.6,2.6],C('#cfd8e6'),{dz:1.6,on:(g,p)=>{g.fillStyle=C('#4a5266');kreis(g,p.m[0],sy(p.m),1);g.fill();}});
    const e=ps[4],sw=sin(t*2.2)*2.4,l=wurf>=0?6:11,u=[e[0]+sw*.6+(wurf>=0?cos(Z.a)*9:0),e[1]+(wurf>=0?sin(Z.a)*9:0),max(3,e[2]-l)];rohr([e,zw(e,u,.5),u],.4,'#e8eef8',{nc:1,w:0,glatt:1,dz:1});const f=rahmen(0,...u);kugel(f,0,0,-1,2.6,C('#e8402f'),{dz:1.4});kugel(f,0,0,.6,[2.1,2.1,1.6],'#ffffff',{dz:1.8,w:.6});}
  this.kopf(b);
},kopf(b){
  const t=Z.t,gelb=C('#ffcf33'),gd=C('#8a5f00'),bart=C('#fbfdff'),bl=C('#9fb0c4'),haut=C('#f6cba6');
  kugel(K,0,0,0,[10.8,11.4,11.2],haut,{on:(g,p)=>gesicht(g,p,{y:.1,gap:.42,r:4,brow:C('#c9d4e2'),bw:2.8,by:1.5,bq:-.4,pupil:'#1f4a6b',mund:0,rot:'rgba(230,90,70,.35)'})});
  {const w=sin(t*2)*.8-Z.sn*Z.mv;for(const[y,z0,z1,x,r]of[[-7,-3.4,-12,2.4,3.4],[7,-3.4,-12,2.4,3.4],[-3.8,-6,-16,4.6,3.8],[3.8,-6,-16,4.6,3.8],[0,-6.4,-19,6,4.2]])blatt(pt(K,x+2,y,z0+2),pt(K,x+3.4,y*.86+w,z1),r,bart,{ln:bl,stumpf:.9,m:.4,dz:2.4+(y?0:1)});
    for(const s of[-1,1])blatt(pt(K,10.6,s*.6,-4.4),pt(K,8.4,s*9.4,-7.4+sin(t*3)*.4),2.2,bart,{ln:bl,stumpf:.8,m:.4,dz:4.6});if(F.emo||F.hurt>.3||F.sad||F.dead)setz0(K,10.4,-7,'flat',2.6,'#8a4a3a');}
  kugel(K,10.8,0,-2.6,[2.6,2.8,2.4],C('#f08a6a'),{dz:5});
  if(SK.hat)return muetze(SK.hat,6,.98);
  const h=dreh(K,-2,0,5.2,0,.3);glocke(h,[[0,13.6,-3.8],[1.6,12.8,-3],[3,11.4,-.6]],gelb,{dz:1.6,ln:gd});glocke(h,[[3,10.8],[8,9.6],[11.6,6],[12.6,2.6]],gelb,{dz:2.2,ln:gd,on:(g,p)=>{aufL(g,p,Array.from({length:21},(_,i)=>[-2+i*.2,3.9]),C('#d99a00'),2.2);for(const a of[-.8,0,.8])aufL(g,p,[[a,4],[a,8],[a,12]],'rgba(138,95,0,.5)',1);}});
}};
/* Mund, der auf dem Bart sitzt */
const setz0=(f,x,z,art,w,c)=>{const p=pt(f,x,0,z);teil(tief(p)+7,()=>{},g=>{g.save();g.translate(p[0],sy(p));AC.mund(g,0,0,c,art,w);g.restore();},{w:0,nc:1},c);};

/* Maulwin: breiter, geduckter Maulwurf mit Sternnase, Riesenkrallen, Sonnenbrille, Grubenhelm und Schaufel */
FIG.buddel={m:{h:8,r:14,k:9.6,kx:4.6,w:[10,9,11],rs:0,hop:1.6,v:.22,kn:.02,jy:7},bau(b){
  const t=Z.t,kr=C('#fff3d6'),holz=C('#b57a3c'),hd=C('#4a2a12');
  beine({b:6,r:4,l:4.6,s:7,hub:4,col:b.color,bau:(s,f)=>{kugel(f,1,0,0,[5.6,4.2,3],C('#ff8fae'),{dz:.6,ln:C('#9a2f55')});for(const k of[-1,0,1])rohr([pt(f,5,k*2.4,-.4),pt(f,8,k*2.8,-1)],[1.2,.7],kr,{dz:1,ln:'#8a6a3a'});}});kugel(T,-11,0,-1,[2.6,1.8,1.8],C('#ff8fae'),{dz:-.4});
  kugel(T,-1,0,5.6,[12.6,13.4,12],b.color,{on:(g,p)=>auf(g,p,0,-.3,g=>{g.fillStyle=farbe(b.light);g.globalAlpha*=.55;oval(g,0,0,8,7.4);g.fill();g.globalAlpha/=.55;})});
  glocke(T,[[-4.6,9.6],[-1,12.6],[2,13.4]],'#3b5a9a',{sx:.94,dz:.6,cap:b.color,on:(g,p)=>{for(const s of[-1,1])aufG(g,p,s*.6,1,g=>{g.fillStyle='#ffd23a';kreis(g,0,0,1.4);g.fill();});}});for(const s of[-1,1])rohr(bogen(pt(T,10,s*5.6,2),pt(T,11.4,s*6.6,8),pt(T,4,s*7.4,14.6),4),1.3,'#3b5a9a',{dz:.8});
  const ar={col:b.color,r:3.6,l:7.4,sch:[2,10.8,9.6]};
  const pfote=(h,a)=>{const f=rahmen(a,h[0],h[1],h[2]);kugel(f,0,0,0,[4,4.6,3.6],C('#ff8fae'),{dz:1.4,ln:C('#9a2f55')});for(const k of[-1.2,-.4,.4,1.2])rohr([pt(f,2,k*2.8,.4),pt(f,6.8,k*3.4,-1.4)],[1.4,.6],kr,{dz:2,ln:'#8a6a3a'});};
  if(Z.ohne)for(const s of[-1,1]){const h=frei(s,ar);arm(s,h,ar);pfote(h,Z.a);}else{
    const u=Z.at>.02?1-Z.at:-1,pit=u<0?.5+sin(t*2)*.04:u<.3?mix(.5,1.25,u/.3):u<.6?mix(1.25,-.6,(u-.3)/.3):mix(-.6,.5,(u-.6)/.4),R=Z.ju>.3?W:dreh(W,0,-3,0,0,pit-(Z.sd?.7:0)),a=pt(R,2,0,0),c=Z.ju>.3||Z.mv&&u<0?frei(-1,ar):pt(R,11,-1.4,0);
    rohr([pt(R,-6,0,0),pt(R,19,0,0)],1.5,holz,{ln:hd});rohr([pt(R,-6.4,-2.6,0),pt(R,-6.4,2.6,0)],1.3,hd);const S=dreh(R,18,0,0,0,-.2);teil(tief(pt(S,6,0,0))+.6,g=>{const q=[[0,-4.4],[8,-4.8],[13,0],[8,4.8],[0,4.4]].map(([x,y])=>pt(S,x,y,abs(y)>1?1.2:0));q.forEach((e,i)=>i?g.lineTo(e[0],sy(e)):g.moveTo(e[0],sy(e)));g.closePath();},function(g){g.fillStyle=farbe(C('#cfd8e6'));g.beginPath();this.path(g);g.fill();const p=pt(S,1,0,0),e=pt(S,11,0,0);linie(g,C('#4a5266'),1.3,p[0],sy(p),e[0],sy(e));},{ln:C('#4a5266')},C('#cfd8e6'));
    arm(1,a,ar);pfote(a,Z.a);arm(-1,c,ar);pfote(c,Z.a);}
  this.kopf(b);
},kopf(b){
  const t=Z.t,nl=C('#9a2f55');
  kugel(K,0,0,0,[11.4,12,10.6],b.color,{on:(g,p)=>{const br=C('#1f1a24');
    if(F.hurt>.3||F.dead||F.emo&&F.emo!=='cool')gesicht(g,p,{y:.12,gap:.42,r:4,ink:br,mund:0});else for(const s of[-1,1])auf(g,p,s*.44,.1,g=>{g.fillStyle=br;g.beginPath();g.roundRect(-5.2,-3.4,10.4,6.8,3);g.fill();g.strokeStyle='#0c0a10';g.lineWidth=.9;g.stroke();g.fillStyle='rgba(255,255,255,.42)';g.save();g.rotate(-.5);g.fillRect(-1.6,-3.4,1.5,6);g.fillRect(.8,-3,.8,5);g.restore();});
    if(!(F.hurt>.3||F.dead||F.emo))auf(g,p,0,.14,g=>linie(g,br,1.7,-3,0,0,-.6,3,0));}});
  kugel(K,9,0,-5.4,[5.4,5.6,4],b.light,{dz:2});{const p=pt(K,12,0,-9.2);teil(tief(p)+3,()=>{},g=>{if(K[1]*KZ+K[2]*KY<.05)return;g.save();g.translate(p[0],sy(p)+.6);AC.mund(g,0,0,C('#3a1f28'),'teeth',3.2);g.restore();},{w:0,nc:1},'#fff');}
  {const e=pt(K,14.4,0,-3.8);for(let i=0;i<7;i++){const a=i/7*TAU+PI/2+sin(t*4)*.08,w=1+sin(t*7+i*2)*.12;rohr([e,pt(K,14.8,cos(a)*3.5*w,-3.8+sin(a)*3.2*w)],[1.2,.8],C('#ff8fae'),{dz:4,ln:nl});}kugel(rahmen(0,...e),0,0,0,1.6,C('#ff8fae'),{dz:5,ln:nl});}
  if(SK.hat)return muetze(SK.hat,6.4,.98);
  const h=dreh(K,-2.4,0,3.4,0,.24),rot=C('#e5432f');glocke(h,[[3,13],[4.6,12.8]],C('#7a1408'),{dz:1.6});glocke(h,[[4.6,12.2],[8.4,10.8],[11.4,7.4],[12.8,3]],rot,{dz:2,on:(g,p)=>{for(const y of[-.42,.42])aufL(g,p,[[y,4.6],[y*.9,8],[y*1.4,11.6]],C('#ffffff'),1.6);}});
  kugel(h,10.6,0,8.2,[2.2,3.8,3.8],C('#5a6070'),{dz:3});kugel(h,12,0,8.4,[1.6,2.8,2.8],C('#fff6b0'),{dz:3.6,w:.6});
},nach(g){if(WEISS||F.dead||SK.hat||AC.lowFx)return;}};

/* Kiwilma: Laufvogel auf langen Beinen, kugeliges Federkleid, langer Schnabel, halbe Kiwi als Hut, Bumerang im Flügel. Beim Gehen nickt der Kopf */
FIG.kiwi={m:{h:18,r:10,k:9.4,kx:6.4,w:[10,8,20],rs:-8,hop:2.6,v:.06,jy:7},bau(b){
  const t=Z.t,or=C('#ffa53a'),ol=C('#8a4a10'),fd=C('#6b4420');
  beine({b:4.2,r:1.7,rr:[3.2,1.7,1.6],col:or,s:12,hub:9,krumm:1,hz:-1,l:8.4,o:{ln:ol},bau:(s,f)=>{for(const w of[-.55,0,.55])rohr([pt(f,-2,0,-.6),pt(f,-2+cos(w)*7.6,sin(w)*7.6,-1.6)],[1.6,1.2],or,{dz:.6,ln:ol});rohr([pt(f,-2,0,-.6),pt(f,-5.4,0,-1.4)],[1.5,1],or,{ln:ol});}});
  for(const[a,z,l]of[[0,1,9],[.5,3,8],[-.5,3,8],[.26,-3,7],[-.26,-3,7]])blatt(pt(T,-8,sin(a)*8,z),pt(T,-9-cos(a)*l,sin(a)*15,z+1+sin(t*2+a*4)*.8-Z.hop*.5),3.4,fd,{stumpf:.7,ln:'#2f1c08'});
  kugel(T,-1.4,0,3.4,[12.6,12,11.4],b.color,{on:(g,p)=>{auf(g,p,0,-.34,g=>{g.fillStyle=farbe(b.light);g.globalAlpha*=.75;oval(g,0,0,7.4,7);g.fill();g.globalAlpha/=.75;});
    for(let i=0;i<26;i++){const y=((i*2.4)%TAU)-PI,q=.95-(i%6)*.36;if(abs(y)<.7&&q<.3&&q>-.9)continue;auf(g,p,y,q,g=>{g.strokeStyle=fd;g.lineWidth=1.2;g.beginPath();g.moveTo(-1.5,-1.6);g.quadraticCurveTo(0,1.6,1.5,-1.6);g.stroke();},.15);}}});
  rohr([pt(T,6,0,8),pt(K,-2,0,-4)],[6.4,5.4],b.color,{dz:.4});
  const fl=(s,h)=>{const a=pt(T,0,s*10.4,7.6),m=zw(a,h,.55);m[2]+=1;rohr([a,m,h],[4.4,4,2.4],b.color,{dz:.8});blatt(zw(a,h,.4),[h[0]+(h[0]-a[0])*.3,h[1]+(h[1]-a[1])*.3,h[2]-3],3,fd,{stumpf:.7,dz:.5,ln:'#2f1c08'});};
  const ar={l:6.6,sch:[0,10.4,7.6]};fl(-1,Z.ju>.3?pt(T,0,-20+sin(t*14)*1.5,14+sin(t*14)*4):Z.mv?pt(T,-5,-15,6+Z.cs*2):frei(-1,ar));
  if(Z.ohne)fl(1,frei(1,ar));else{const u=Z.at>.02?1-Z.at:-1,h=u<0?pt(W,0,0,0):pt(W,sin(u*PI)*4,-sin(u*PI)*5,0);fl(1,h);
    if(Z.at<.35){const k=Z.at>0?1-Z.at/.35:1,c=[h[0]+cos(Z.a)*4.4,h[1]+sin(Z.a)*4.4,h[2]+2];bild(c,-.5+sin(t*2)*.12+(1-k)*6,g=>{g.moveTo(-9*k,4*k);g.quadraticCurveTo(-6*k,-7*k,3*k,-7.4*k);g.quadraticCurveTo(10*k,-7*k,9.4*k,3*k);g.quadraticCurveTo(7*k,6*k,5.4*k,2.6*k);g.quadraticCurveTo(5*k,-2.6*k,1*k,-2.8*k);g.quadraticCurveTo(-3.6*k,-2.6*k,-5*k,4.6*k);g.quadraticCurveTo(-7.4*k,7*k,-9*k,4*k);g.closePath();},g=>{g.strokeStyle=farbe(C('#ffb02e'));g.lineWidth=2.2*k;for(const[x,y,x2,y2]of[[-8,-.6,-4.4,1],[5.4,-6.4,3.6,-2.6],[9.4,-.4,5.6,.8]]){g.beginPath();g.moveTo(x*k,y*k);g.lineTo(x2*k,y2*k);g.stroke();}},C('#3f86ff'),{dz:3,ln:C('#1c3f86')});}}
  if(Z.mv)K=dreh(K,Z.sn*2.4,0,0);this.kopf(b);
},kopf(b){
  const t=Z.t,sch=C('#f6e2ae'),sl=C('#8a6428'),auf1=F.emo==='laugh'||F.hurt>.3||F.emo==='angry'?1.6+abs(sin(t*13))*1.4:.25;
  kugel(K,0,0,0,[10,10.4,10],b.color,{on:(g,p)=>gesicht(g,p,{y:.16,gap:.5,r:4,mund:0,rot:'rgba(255,120,80,.3)'})});
  rohr([pt(K,7.4,0,-2.4-auf1),pt(K,15,0,-6-auf1*1.6),pt(K,21,0,-11-auf1*2)],[2.6,1.7,.8],sch,{dz:1.8,ln:sl});rohr([pt(K,7.4,0,-1),pt(K,15.6,0,-3.4),pt(K,23.4,0,-9.4)],[3.4,2.4,1],sch,{dz:2.4,ln:sl,on:g=>{for(const s of[-1,1]){const p=pt(K,12,s*1.4,-1);g.fillStyle=sl;kreis(g,p[0],sy(p),.6);g.fill();}}});
  if(SK.hat)return muetze(SK.hat,5.6,.86);
  const h=dreh(K,-3.4,0,6.6,0,-.34+sin(t*2)*.02);glocke(h,[[0,10.6],[4,11.4]],C('#8a6230'),{dz:1.2,ln:C('#3f2a10'),cap:C('#8a6230')});glocke(h,[[4,11],[4.6,11]],C('#8a6230'),{dz:1.8,ln:C('#3f2a10'),cap:C('#8fd63f'),on:(g,p)=>{const X=(r,a)=>{const c=pt(h,cos(a)*r,sin(a)*r,4.7);return[c[0],sy(c)];};g.fillStyle=farbe(C('#f3f9d0'));g.beginPath();for(let i=0;i<=20;i++){const e=X(3.4+(i%2)*.6,i/20*TAU);i?g.lineTo(...e):g.moveTo(...e);}g.closePath();g.fill();for(let i=0;i<12;i++){const e=X(6,i/12*TAU);g.fillStyle=C('#1f2a10');oval(g,e[0],e[1],.95,.8);g.fill();}}});
}};

/* Buhnifaz: Gespenst unter einem Laken mit Schlafmütze und Laterne. Es schwebt und das Laken weht hinterher */
FIG.buh={m:{h:14,r:14,k:10,w:[9,17,12],rs:-5,hop:0,jy:5},laken(b,z0){
  const t=Z.t,f=dreh(rahmen(Z.kd,0,0,z0),0,0,0,0,-.05-.12*Z.mv+.1*Z.hu,sin(t*1.6)*.05),wv=Z.mv*5;
  for(let i=0;i<9;i++){const a=i/9*TAU+.2,c=cos(a),s=sin(a),q=sin(t*3.4+i*1.7)*1.4;blatt(pt(f,c*8.6-wv*.5,s*9.4,6),pt(f,c*12.6-wv*1.3,s*13.4,-4.4+q+(i%2)*2.2),4.6,b.color,{stumpf:.95,m:.42});}
  const p=glocke(f,[[1,12.4,-wv*.7],[6,11.8,-wv*.3],[14,11.6],[24,12],[30,10],[34.6,5.4],[36,1.6]],b.color,{on:(g,p)=>{p.gz=22.6;p.gs=12.5;for(const a of[-1.1,-.4,.5,1.2,2.6,-2.5])aufL(g,p,[[a,1.4],[a,6],[a*.96,11]],'rgba(93,74,156,.32)',1.5);
    if(F.calm!==false&&!F.atk||F.blink)gesicht(g,p,{y:.06,gap:.38,r:4,ink:C('#2b1f55'),rot:'rgba(255,110,190,.4)',mund:0,mal:(g,s,r)=>{g.fillStyle=C('#2b1f55');oval(g,Z.bx*1.2,Z.by*1,r*.78,r*1.18);g.fill();g.fillStyle='#fff';kreis(g,Z.bx*1.2+1,Z.by-1.8,1.2);g.fill();}});
    else gesicht(g,p,{y:.08,gap:.38,r:4.4,ink:C('#2b1f55'),pupil:C('#2b1f55'),rot:'rgba(255,110,190,.4)',mund:F.atk>0?0:'flat',mc:C('#2b1f55'),mw:3.2,my:-.5});
    if(!F.hurt&&!F.emo&&!F.dead&&!F.sad)aufG(g,p,0,16.4,g=>{const o=F.atk>0?1.5:1;g.fillStyle=C('#2b1f55');oval(g,0,0,2.7*o,2.5*o);g.fill();g.fillStyle=C('#ff7ab0');oval(g,0,1.5*o,1.7*o,1.2*o);g.fill();});}});
  return[f,p];
},muetz(b,f){
  const t=Z.t;K=dreh(f,0,0,24);if(SK.hat)return muetze(SK.hat,6.4,.96);
  const li=C('#6a45d8'),w=sin(t*2)*1.6-Z.sn*Z.mv*2,h=dreh(K,-1,0,4.4,0,.12);glocke(h,[[2.6,11.4],[6,9.6,-1],[10,6.6,-3.6,w*.3],[13,4,-7.6,w*.7]],li,{dz:2.6,on:(g,p)=>{for(const z of[4.8,8.4])aufL(g,p,Array.from({length:27},(_,i)=>[-PI+i*PI/13,z]),C('#a78bff'),2);}});
  rohr([pt(h,-7.6,w*.7,12.6),pt(h,-12.4,w*1.2,11),pt(h,-15.6,w*1.7,5)],[4,3,1.6],li,{dz:2.2});glocke(h,[[-.6,11.8],[1.2,12.9],[3,12.4]],C('#efe8ff'),{dz:1.6});const e=pt(h,-16,w*1.9,2.6);bild(e,sin(t*2)*.3,g=>stern2(g,4.6,.5),null,C('#ffdf4d'),{dz:3,ln:'#9a7010'});
},bau(b){
  const t=Z.t,z=7+sin(t*2.2)*1.7*(Z.dd?.3:1),[f]=this.laken(b,z);T=dreh(rahmen(Z.a,0,0,z+14),0,0,0);const ar={col:b.color,r:3.2,l:6,sch:[0,10.4,2],hand:b.color,hr:3.9};
  arm(-1,Z.ju||Z.hu||Z.dd||Z.sd?frei(-1,ar):pt(T,6,-13.4,3+sin(t*2.6)*1.2),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{const h=pt(W,-1,0,sin(t*2.2)*1.4+2);arm(1,h,ar);const sw=sin(t*2.7)*.22+Z.cs*.1*Z.mv,L=dreh(rahmen(Z.a,h[0],h[1],h[2]),4,0,-1,0,sw),di=C('#4a3a63'),gl=C('#eafcff');
    rohr([h,pt(L,0,0,0),pt(L,0,0,-3)],1,di,{dz:1.6});glocke(L,[[-6,4.2],[-4,2.4],[-3,1.2]],di,{dz:2});glocke(L,[[-13.4,3.6],[-9.6,4],[-6,3.4]],gl,{dz:1.8,ln:C('#35c8ff')});glocke(L,[[-15,4.4],[-13.4,4.2]],di,{dz:1.9});this.licht=pt(L,0,0,-9.6);}
  this.muetz(b,f);
},kopf(b){Z.kd=PI/2;const[f]=this.laken(b,-6);this.muetz(b,f);},nach(g){const p=this.licht;if(!p||WEISS||Z.ohne||F.dead)return;const r=(12+sin(Z.t*4)*1.4)*(1+Z.at*.6),q=g.createRadialGradient(p[0],sy(p),1,p[0],sy(p),r);q.addColorStop(0,'rgba(190,245,255,.75)');q.addColorStop(.35,'rgba(90,215,255,.36)');q.addColorStop(1,'rgba(60,200,255,0)');g.fillStyle=q;kreis(g,p[0],sy(p),r);g.fill();}};

/* Kartomir: langer, dünner Zauberkünstler mit Zylinder, Umhang, Monokel und einem Kartenfächer */
FIG.kasimir={m:{h:17,r:13,k:9.6,w:[11,8,19],rs:-6,rh:.2,hop:1.6,jy:7},bau(b){
  const t=Z.t,um=C('#2a1836'),in1=C('#e0304f'),w=Z.sn*Z.mv,wh=Z.mv*5+sin(t*1.8)*.7;
  flaeche(T,[[-3.4,-7.6,13],[-3.4,7.6,13],[-7-wh*.6,10.4+w,3],[-9.4-wh,13+w*2,-10.4],[-10.6-wh*1.2,5,-13],[-10.6-wh*1.2,-5,-13],[-9.4-wh,-13+w*2,-10.4],[-7-wh*.6,-10.4+w,3]],um,{innen:in1,ln:C('#0f0816'),dz:-2.4,rund:1,on:g=>{if(T[1]>.1)return;for(const y of[-5,0,5]){const p=pt(T,-6,y*.8,9),e=pt(T,-10-wh,y*1.5+w,-10);linie(g,'rgba(0,0,0,.35)',1.3,p[0],sy(p),e[0],sy(e));}}});
  beine({b:3.5,r:2.3,rr:[2.8,2.2,2],col:um,fuss:'#17101f',fg:[6.6,3,2.6],s:10,hub:7});
  glocke(T,[[-3.4,5.6],[1,5],[8,6.8],[12.4,4.6]],b.color,{sx:.82,on:(g,p)=>{innen(g,p,g=>aufG(g,p,0,6,g=>{g.fillStyle='#ffffff';g.beginPath();g.moveTo(-3,-7);g.lineTo(3,-7);g.lineTo(0,4);g.closePath();g.fill();}));for(const z of[2.4,-.4])aufG(g,p,0,z,g=>{g.fillStyle=C('#ffd23a');kreis(g,0,0,1);g.fill();});}});
  for(const s of[-1,1])blatt(pt(T,5,0,11.4),pt(T,4.6,s*5.4,12+sin(t*3)*.2),2.6,C('#ffd23a'),{ln:C('#7a4a00'),dz:2.2,stumpf:.4,m:.75});kugel(T,5.6,0,11.4,1.3,C('#ffd23a'),{dz:2.8,ln:C('#7a4a00')});
  for(const s of[-1,1])blatt(pt(T,-2,s*3,14),pt(T,-4.4,s*10.4,17.4),4,in1,{ln:C('#0f0816'),stumpf:.9,m:.4,dz:-.6});
  const ar={col:um,hand:'#ffffff',r:2.2,hr:3.1,l:8.8,sch:[0,6.6,10]};
  {const s=-1,h=Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(s,ar):pt(T,8+cos(t*1.9)*1.2,-11,6+sin(t*1.9)*1.8);arm(s,h,ar);}
  if(Z.ohne)arm(1,frei(1,ar),ar);else{const h=pt(W,0,0,0);arm(1,h,ar);const n=5,c=[h[0]+cos(Z.a)*2,h[1]+sin(Z.a)*2,h[2]+2],leer=Z.at>.5;
    for(let i=0;i<n;i++){if(leer&&i%2)continue;const a=(i-(n-1)/2)*.34+sin(t*2.4)*.05;bild([c[0],c[1],c[2]],a+Z.bx*.3,g=>{g.roundRect(-3.2,-13,6.4,10,1.3);},g=>{const x=i%2;g.fillStyle=x?C('#3a1220'):C('#ff3b5c');g.save();g.translate(0,-8);if(x)stern(g,0,0,2.1,.5,4);else herz(g,0,0,1.9);g.fill();g.restore();},'#ffffff',{dz:3+i*.02,ln:C('#3a1220'),w:.8});}}
  this.kopf(b);
},kopf(b){
  const t=Z.t,haut=C('#ffe1cf'),zy=C('#2a2038'),bt=C('#2a0d18');
  for(const s of[-1,1])kugel(K,-3,s*9.6,-1,[4.6,2.6,4.6],bt,{dz:-.4});
  kugel(K,0,0,0,[10,10.2,11.4],haut,{on:(g,p)=>{gesicht(g,p,{y:0,gap:.42,r:3.8,brow:bt,bq:.5,pupil:'#5a1228',mund:F.calm!==false?0:'flat',mc:bt,mw:2.6,my:-.66});
    if(F.calm!==false||F.atk>0)auf(g,p,0,-.44,g=>{g.fillStyle=farbe(bt);for(const s of[-1,1]){g.beginPath();g.moveTo(0,-.9);g.quadraticCurveTo(s*4,-1.4,s*6.6,-3.4+sin(t*3)*.4);g.quadraticCurveTo(s*8.4,-5.4,s*6.6,-5.8);g.quadraticCurveTo(s*9.6,-4.6,s*7.4,-1.4);g.quadraticCurveTo(s*4,2.4,0,1);g.closePath();g.fill();}});
    auf(g,p,.42,0,g=>{g.strokeStyle=C('#e0a020');g.lineWidth=1.5;kreis(g,0,0,5.2);g.stroke();g.fillStyle='rgba(190,230,255,.25)';g.fill();linie(g,C('#e0a020'),.8,4,3.4,5.6,8,4.4,12);});}});
  if(SK.hat)return muetze(SK.hat,6.6,.88);
  const h=dreh(K,-1.4,0,6,0,.2,sin(t*1.7)*.03);glocke(h,[[0,14.4],[1.4,14.2]],zy,{dz:1.6,ln:C('#0d0814')});glocke(h,[[1.4,9.4],[4.6,9.4]],C('#ff3b5c'),{dz:2.2});glocke(h,[[4.6,9.4],[12,9.8],[16,10.8]],zy,{dz:2.6,ln:C('#0d0814'),cap:'#3d3050'});
}};

/* Blubbert: zerstreuter Professor im Kittel, wirres Haar, Schutzbrille, Kolben in der Hand und ein blubbernder Tank auf dem Rücken */
FIG.plopp={m:{h:12.5,r:13,k:10.6,kx:2,w:[11,8,16],rs:-5,rh:.5,v:.12,kn:-.02,hop:2,jy:8},bau(b){
  const t=Z.t,ki=C('#ffffff'),kl=C('#8a93c0'),gr=C('#4fe07a');
  {glocke(dreh(T,-9.4,0,0),[[0,5],[1.6,5.4]],C('#4a5a80'),{});glocke(dreh(T,-9.4,0,0),[[1.6,4.9],[13,4.9]],gr,{ln:C('#4a5a80'),on:(g,p)=>innen(g,p,g=>{for(let i=0;i<6;i++){const k=(t*.5+i/6)%1,c=pt(T,-9.4+sin(i*2.4)*3-1.6,cos(i*2.4)*3,2+k*11);g.fillStyle='rgba(235,255,225,.85)';kreis(g,c[0],sy(c),.8+(i%3)*.5);g.fill();}})});glocke(dreh(T,-9.4,0,13),[[0,5.4],[2,4.6],[3.4,2]],C('#4a5a80'),{});}
  beine({b:4.2,r:2.6,col:'#4a4468',fuss:'#2b2440',fg:[6.6,3.8,3],s:7.5});
  glocke(T,[[-8,10.4,-Z.mv*1.6,Z.cs*Z.mv],[-3,9.2],[3,7.6],[8.6,8],[12.6,5.2]],ki,{sx:.86,ln:kl,on:(g,p)=>{innen(g,p,g=>aufG(g,p,0,8,g=>{g.fillStyle=farbe('#6a4fb0');g.beginPath();g.moveTo(-3,-6);g.lineTo(3,-6);g.lineTo(0,5);g.closePath();g.fill();}));aufL(g,p,[[0,4],[0,-2],[0,-8]],kl,1.2);for(const z of[1,-3.4])aufG(g,p,-.2,z,g=>{g.fillStyle=kl;kreis(g,0,0,1);g.fill();});aufG(g,p,.62,-2.4,g=>{g.strokeStyle=farbe(kl);g.lineWidth=1;g.strokeRect(-2.6,-1.6,5.2,4.4);});aufG(g,p,-.62,6.4,g=>{g.fillStyle='#ff5a6a';g.fillRect(-.6,-3,1.2,3.4);g.fillStyle='#3a86ff';g.fillRect(1,-2.6,1.2,3);});}});
  const ar={col:ki,o:{ln:kl},hand:gr,r:2.6,hr:3.6,l:8.4,sch:[0,7.4,9.8]};
  arm(-1,Z.ju||Z.hu||Z.dd||Z.sd||Z.mv?frei(-1,ar):pt(T,8.4,-7.6,8+sin(t*3.2)*1.6),ar);
  if(Z.ohne)arm(1,frei(1,ar),ar);else{const h=pt(W,0,0,0),f=dreh(rahmen(Z.a,h[0],h[1],h[2]),3,0,1.4,0,-Z.at*.9,sin(t*2)*.08+Z.cs*.1*Z.mv);arm(1,h,ar);
    glocke(f,[[-3.6,6.4],[-1,6.2],[4,2.4],[8.4,2.2]],'#dff2ff',{dz:2,ln:C('#4a5a80'),on:(g,p)=>{innen(g,p,g=>{const c=pt(f,0,0,.8),n=sin(t*3)*.8;g.fillStyle=farbe(gr);g.beginPath();g.moveTo(c[0]-12,sy(c)+n);g.quadraticCurveTo(c[0],sy(c)-n*2,c[0]+12,sy(c)+n);g.lineTo(c[0]+12,sy(c)+16);g.lineTo(c[0]-12,sy(c)+16);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.7)';oval(g,c[0]-3,sy(c)+2.4,1,1.8,.4);g.fill();});}});glocke(f,[[8.4,2.8],[9.6,2.8]],'#dff2ff',{dz:2.2,ln:C('#4a5a80'),cap:'#b8d4ea'});this.kolben=pt(f,0,0,10.4);}
  this.kopf(b);
},kopf(b){
  const t=Z.t,haar=C('#f6f8ff'),hl=C('#8a93c0'),rd=C('#ffb02e');
  /* Haare: lauter kurze Büschel, die in alle Richtungen abstehen, jedes ein bisschen anders */
  for(const s of[-1,1])for(const[x,w,l,d]of[[-5,-.5,6.4,3],[-1,-.12,8.6,3.3],[-4.6,.24,7.4,3.2],[.4,.62,8.4,3.2],[-4,.98,7,3],[-.6,1.3,6,2.8]]){const n=sin(t*2.6+w*5+s)*.09,k=w+n+(s>0?.1:0),r=8.4;blatt(pt(K,x,s*cos(w)*r,sin(w)*r+1),pt(K,x-2,s*cos(k)*(r+l),sin(k)*(r+l)+1),d,haar,{ln:hl,stumpf:.9,m:.3,krumm:s*(l>7.2?1.2:-1)});}
  for(const[y,z,l]of[[-5,6,6],[5,5,7],[0,8,7],[-3,0,7],[4,-2,6]])blatt(pt(K,-8,y,z),pt(K,-9-l,y*1.7,z*1.4+1+sin(t*2.4+y)*.8),3.3,haar,{ln:hl,stumpf:.9,m:.32});
  kugel(K,0,0,0,[11,11.4,12],b.color,{on:(g,p)=>{const d=C('#3a0f55');gesicht(g,p,{y:0,gap:.44,r:3.9,pupil:d,mund:'grin',mc:d,mw:3.8,my:-.55,brow:haar,bw:2.8,by:3.6,bq:-.4});if(F.dead||F.hurt>.3||F.emo)return;band(g,p,-PI,PI,.02,.22,C('#3a3350'),24);
    for(const s of[-1,1])auf(g,p,s*.44,.02,g=>{g.fillStyle=farbe(C('#7dffa0'));kreis(g,0,0,5);g.fill();g.globalAlpha*=.999;g.fillStyle='#fff';kreis(g,0,0,3.7);g.fill();g.fillStyle=C('#3a0f55');kreis(g,Z.bx*1.5,Z.by*1.3+(F.sad?1:0),F.blink?.5:s<0?2.3:1.6);g.fill();g.fillStyle='rgba(125,255,160,.35)';kreis(g,0,0,5);g.fill();g.strokeStyle=farbe(rd);g.lineWidth=2;kreis(g,0,0,5.2);g.stroke();g.fillStyle='rgba(255,255,255,.8)';oval(g,-1.8,-2,1.2,.8,-.7);g.fill();});}});
  if(SK.hat)return muetze(SK.hat,7.4,.92);
  {const w=sin(t*3)*1.2;rohr(bogen(pt(K,-1,0,11),pt(K,0,w*.4,16),pt(K,2.6,w,18.4),4),[1.6,1.5,1.2,.6],haar,{ln:hl,dz:.4});}
},nach(g){const p=this.kolben,t=Z.t;if(!p||WEISS||Z.ohne||F.dead||AC.lowFx)return;for(let i=0;i<3;i++){const k=(t*.6+i/3)%1,x=p[0]+sin(t*2+i*2)*2.4*k,y=sy(p)-k*13,r=1+k*1.8;g.globalAlpha*=1-k;g.fillStyle='rgba(125,255,160,.35)';g.strokeStyle='rgba(225,255,230,.9)';g.lineWidth=.8;kreis(g,x,y,r);g.fill();g.stroke();g.globalAlpha/=max(.001,1-k);}}};

/* ================= Boss, Helfer, Übungspuppe und Huhn (seit v5.4) =================
   Sie stehen in einer eigenen Liste, weil sie keine Brawler sind: keine Looks, keine Waffe, und Balken und Texte sitzen bei ihnen wie bisher.
   Zusätzlich zu m, bau und nach: boden = Höhe des Bodenpunkts (Brawler: 16), di = wie dick die Linien sind, box = Zwischenbild, fest = wird bei Treffern nur etwas heller statt ganz weiß */
const MEHR=AC.FIGMEHR={},GLUT=['#6fe3ff','#ffb02e','#ff4a2f'];   // GLUT: So glühen Grolls Augen und Risse in den drei Phasen
const fels=i=>rohling('f'+i,[[.86,.58],[.28,1],[-.45,.94],[-.92,.54]],6,i+1,.24),kiesel=i=>rohling('k'+i,[[.84,.62],[.02,1],[-.84,.64]],6,i+3,.22),prisma=i=>rohling('p'+i,[[1,.02],[.66,1],[-.12,.78]],5,i+2,.16);
/* Weiche Bewegung: merkt sich die letzte Haltung im Lager der Figur und gleitet von dort zur neuen (v = Zahlen, sp = wie schnell) */
function weich(lg,v,sp){
  if(!lg)return v;const t=Z.t,a=lg.h,d=a?t-lg.ht:9;lg.ht=t;if(d<0||d>.4||a.length!==v.length)return lg.h=v;const k=1-Math.exp(-d*sp);return lg.h=v.map((x,i)=>mix(a[i],x,k));
}
/* Kristall: von der Stelle x,y,z im Rahmen f nach oben, h hoch, w dick, geneigt um pit und rol */
const kristall=(f,x,y,z,h,w,pit,rol,i,o)=>netz(dreh(f,x,y,z,0,pit,rol),0,0,0,[w,w,h],prisma(i%3),'#a855f2',o);
/* Vordere Hälfte eines Reifs um die Hochachse von f (Krone): von Höhe a bis b, Halbmesser ra und rb. Die hintere Hälfte und das Innere zeichnet vorher eine glocke */
function reif(f,a,b,ra,rb,col,o){
  const w=Math.atan2(f[4]*KZ+f[5]*KY,f[1]*KZ+f[2]*KY),U=[],V=[];for(let i=0;i<=10;i++){const q=w-PI/2+i*PI/10;U.push(pt(f,cos(q)*ra,sin(q)*ra,a));V.unshift(pt(f,cos(q)*rb,sin(q)*rb,b));}
  const S=U.concat(V).map(p=>[p[0],sy(p)]),path=g=>{S.forEach((e,i)=>i?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1]));g.closePath();};
  return teil(tief(pt(f,cos(w)*ra,sin(w)*ra,(a+b)/2)),path,g=>{const x=f[9],q=g.createLinearGradient(x-rb,0,x+rb,0),t=ton(g,col);q.addColorStop(0,col);q.addColorStop(.3,t.hi);q.addColorStop(.55,col);q.addColorStop(1,t.lo);g.fillStyle=q;g.beginPath();path(g);g.fill();},o,col);
}
/* Moos auf einem Stein p, an der Stelle yaw/pit */
const moos=(g,p,yaw,pit,k)=>AC.lowFx||innen(g,p,g=>{for(const[c,l]of[['#35803d',[[0,0,9],[-9,1,6.4],[9,2,7],[-4,6,6],[5,7,5.4]]],['#5fb457',[[-2,-3,6],[6,-1,4.4],[-8,-1,3.8]]]]){g.fillStyle=c;for(const[x,y,r]of l)auf(g,p,yaw+x*.05*k,pit-y*.05*k,g=>{kreis(g,0,0,r*k);g.fill();},.02);}});

/* König Groll: ein Riese aus Felsbrocken, die von einer alten Kraft zusammengehalten werden. Goldkrone mit Kristallen, Moos auf den Schultern, glühende Risse.
   o.boss = v.boss (st Zustand, t Zeit darin, dur Dauer, ph Phase), ohne steht er ruhig da (Menüs). Seine Haltung kündigt jeden Angriff an, dazu kommen die Warnflächen am Boden (Renderer.drawBossWarn). o.slam = 1 bis 0 kurz nach dem Aufstampfen */
MEHR.groll={m:{h:34,r:60,k:14,hop:5},boden:50,di:1.6,fest:1,box:[118,170,236,271],bau(b,o){
  const t=Z.t,A=o.boss||{st:'walk',t:0,dur:1,ph:0},st=F.dead?'dead':A.st,p=clamp(A.t/(A.dur||1),0,1),e=p*p*(3-2*p),ph=clamp(A.ph|0,0,2),gl=GLUT[ph],zit=a=>AC.soft?0:sin(t*61)*a,sleep=st==='intro'&&A.t<1.1,roar=st==='rage'||st==='intro'&&!sleep,mv=Z.mv,sn=Z.sn,cs=Z.cs,renn=st==='dash'||st==='charge';
  /* Haltung: hz Hüfte, zj Sprung, vor (+ zurückgelehnt), rol Seitneigung, tw Drehung, kp Kopf hoch, mu Mund auf, kr Krone leuchtet, Fäuste l und r [vorn, zur Seite, hoch] vom Boden aus */
  let hz=34+sin(t*2.4)*.8*(1-mv),zj=0,vor=-.1,rol=sn*.06*mv,tw=cs*.12*mv,kp=0,mu=.15,kr=0,l=[8+cs*17*mv,-65,38+sin(t*2.4)*1.5],r=[8-cs*17*mv,65,38+sin(t*2.4+.6)*1.5],tempo=16,lauf=Z.w,gang=mv;
  switch(st){
    case'intro':if(sleep){hz=21+sin(t*2.4)*1.4;vor=-.34;kp=-.34;mu=0;l=[40,-40,15];r=[40,40,15];}else{hz=37;vor=.2;kp=.3;mu=1;l=[2,-58,158+zit(3)];r=[2,58,158-zit(3)];}break;
    case'stomp':{const up=clamp(p/.5,0,1),j=clamp((p-.62)/.38,0,1),dn=clamp((p-.86)/.14,0,1);hz=34-13*sin(clamp(p/.62,0,1)*PI);zj=sin(j*PI)*42;vor=.16*up-.5*dn;kp=.2*up-.2*dn;mu=up*.5+dn*.5;const z=mix(mix(38,164,up),14,dn);l=[mix(8,mix(4,36,dn),up),-mix(65,48,up),z];r=[l[0],-l[1],z];tempo=dn>0?50:16;break;}
    case'charge':hz=34-7*e;vor=.28*e;kp=-.25*e;tw=zit(.015*p);l=[8-34*e,-62,38+18*e];r=[8-34*e,62,38+18*e];gang=.75*e;lauf=t*9%TAU;break;
    case'dash':hz=32;vor=-.55;kp=.3;mu=.8;l=[54,-38,44+sin(t*20)*4];r=[54,38,44-sin(t*20)*4];gang=1;lauf=t*21;tempo=30;break;
    case'rain':hz=36;vor=.14;kp=.26;mu=.35;l=[6,-50,164+zit(3.4)];r=[6,50,164-zit(3.4)];break;
    case'ring':hz=35+3*e;vor=.05;kp=.12;kr=e;l=[12,-43,130+8*e];r=[12,43,130+8*e];break;
    case'call':{const k=abs(sin(p*PI*3));hz=31;vor=-.28;rol=.07;tw=.16;kp=.16;l=[4,-63,40];r=[40,46,14+54*k];tempo=40;break;}
    case'rage':hz=37;vor=.2+zit(.02);kp=.32;mu=1;kr=.6;l=[4,-58,160+zit(4)];r=[4,58,160-zit(4)];break;
    case'stun':mu=.1;hz=17;vor=-.06+sin(t*3)*.03;rol=sin(t*3)*.13;kp=-.02;l=[32,-60,15];r=[20,62,15];tempo=10;break;
    case'dead':mu=.2;hz=19;vor=-.36;rol=.1;kp=-.16;l=[36,-54,14];r=[28,58,14];tempo=10;break;
    case'rest':{const a=sin(t*7);hz=27+a*1.2;vor=-.34+a*.02;kp=.1+a*.03;mu=.42+a*.14;l=[36,-52,15];r=[36,52,15];break;}
  }
  if(o.slam>0){hz=34-15*o.slam;zj=0;vor=-.45*o.slam;kp=-.1*o.slam;mu=.6;l=[36,-48,14];r=[36,48,14];tempo=50;}
  [hz,zj,vor,rol,tw,kp,mu,kr,...l]=weich(o.lg,[hz,zj,vor,rol,tw,kp,mu,kr,...l,...r],tempo);r=l.slice(3);l=l.slice(0,3);
  /* Von der Seite dreht er sich etwas zum Betrachter: So sieht man immer beide Fäuste und das Gesicht */
  const dev=wrap(Z.a-PI/2),a=PI/2+dev-(renn?.28:.5)*sin(dev),kd=a-sin(wrap(a-PI/2))*.3,roll=abs(sin(lauf))*5*gang,grau=b.color,hell=mixc(grau,b.light,.45),dkl=mixc(grau,b.dark,.34),S0=rahmen(a,0,0,zj);
  T=dreh(rahmen(a+tw,zit(roar?1.6:st==='charge'?1.8*p:0),0,hz+zj+roll),0,0,0,0,vor,rol);
  /* Füße und Beine. Beim Anlauf scharrt er mit einem Fuß */
  for(const s of[-1,1]){const q=lauf+(s>0?0:PI),scharr=st==='charge',c=cos(q),h=scharr&&s<0?0:max(0,sin(q)),f=dreh(S0,-c*(scharr?s>0?15:0:18)*gang+(scharr?6:0),s*26,10+h*13*gang,s*.2*(1-gang),-c*.3*gang*clamp(h*2,0,1)),hf=pt(T,0,s*20,-4),m=zw(hf,pt(f,0,0,6),.5);
    netz(f,4,0,0,[22,16.5,11.5],kiesel(s>0?1:2),dkl,{dz:-4});netz(rahmen(a,...m),0,0,0,[14,14.5,12.5],kiesel(0),mixc(grau,b.dark,.2),{dz:-2});}
  netz(T,-1,0,3,[27,32,17],fels(3),dkl);
  /* Rumpf mit glühenden Rissen: mehr und heißer, je wütender er ist */
  const ru=rohling('rumpf',[[.98,.5],[.64,.93],[.06,1],[-.56,.8],[-.98,.48]],8,5,.17),puls=.7+.3*sin(t*(3+ph*2.5)),riss=(g,p,w,...ws)=>{const f=p.f,[x,y,z]=p.r,L=ws.map(q=>q.map(([u,v])=>{const c=cos(v),A=cos(u)*c,E=-sin(u)*c,I=sin(v),n=[A/x,E/y,I/z],e=pt(f,A*x*.97,E*y*.97,I*z*.97);return(n[0]*f[1]+n[1]*f[4]+n[2]*f[7])*KZ+(n[0]*f[2]+n[1]*f[5]+n[2]*f[8])*KY<.002?null:[e[0]+p.m[0]-f[9],sy(e)+sy(p.m)-sy([f[9],f[10],f[11]])];}));
    g.lineJoin='miter';for(const[c,d,a]of[['#1d1a2c',w*2.4,1],[gl,w,puls]]){g.strokeStyle=c;g.lineWidth=d;g.globalAlpha*=a;g.beginPath();for(const q of L){let n=0;for(const e of q){if(!e){n=0;continue;}n++?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1]);}}g.stroke();g.globalAlpha/=a;}g.lineJoin='round';};
  netz(T,0,0,40,[38,48,40],ru,grau,{kante:'rgba(255,255,255,.35)',on:(g,p)=>{moos(g,p,2.5,.78,1.5);moos(g,p,-2.2,.9,1.2);riss(g,p,2.6,...[[[[.56,.16],[.4,-.02],[.52,-.16],[.3,-.36],[.38,-.52]],[[.4,-.02],[.24,-.1]],[[-.7,-.04],[-.54,-.2],[-.72,-.34],[-.5,-.56]],[[-.54,-.2],[-.36,-.24]]],[[[.02,-.24],[-.12,-.42],[.06,-.56],[-.06,-.8]],[[1.34,.3],[1.14,.06],[1.3,-.12],[1.06,-.36]],[[-1.24,.3],[-1.1,.08],[-1.32,-.1]]],[[[2.9,.16],[2.66,-.04],[2.84,-.24],[2.6,-.44]],[[-2.5,.2],[-2.7,-.02],[-2.46,-.24]],[[1.14,.06],[.9,.1]],[[.3,-.36],[.1,-.34]],[[-.5,-.56],[-.3,-.7]]]].slice(0,ph+1).flat());}});
  /* Kristalle auf dem Rücken */
  for(const[y,z,h,w,i]of[[-10,64,26,6.4,0],[9,52,30,7,1],[-5,33,21,5.6,2]])kristall(T,-32,y,z,h,w,1.15,y*.02,i);
  /* Arme: schwebende Brocken zwischen Schulter und Faust */
  for(const[s,h]of[[-1,l],[1,r]]){
    const sch=pt(T,-3,s*52,63),hd=pt(rahmen(a,0,0,zj),...h),el=knick(sch,hd,42,[T[3]*s*1.3-T[0]*.9,T[4]*s*1.3-T[1]*.9,-.3]),sf=rahmen(a);
    for(const[q,w]of[[sch,el],[el,hd]])rohr([q,w],3.2,gl,{nc:1,w:0,glatt:1}).d=min(tief(q),tief(w))-6;
    netz(T,-3,s*52,63,[22,20,20],fels(s>0?0:1),hell,{dz:4,kante:'rgba(255,255,255,.3)',on:(g,p)=>{moos(g,p,s*(s>0?-.5:.6),1.02,s>0?.9:1.15);if(ph>1)riss(g,p,2.2,[[s*-1.5,.3],[s*-1.2,.02],[s*-1.5,-.2],[s*-1.2,-.5]],[[.3,.2],[.1,-.1],[.32,-.34]]);}});
    const v=zw(el,hd,.5);sf[9]=el[0];sf[10]=el[1];sf[11]=el[2];netz(sf,0,0,0,[13,13,12.5],kiesel(0),grau,{dz:2});netz(rahmen(a+1,...v),0,0,0,[14,14,13],kiesel(1),hell,{dz:3});
    const hf=dreh(rahmen(a,...hd),0,0,0,0,h[2]>90?.5:0);netz(hf,0,0,0,[18,17,16.5],fels(s>0?2:0),hell,{dz:6,kante:'rgba(255,255,255,.3)'});for(const k of[-1,0,1])netz(hf,14.4,k*10,-1,[6.8,5.4,9],kiesel(k+1),hell,{dz:7});netz(hf,6,-s*15,4,[7.4,5.4,5.8],kiesel(1),hell,{dz:7});}
  {const q=dreh(T,-4,54,81,0,-.1,.12);glocke(q,[[-2,2.8],[7,2.4]],'#f4ead8',{dz:16});glocke(q,[[6,8.4],[8.6,7.6],[12.4,2.4]],'#e2483a',{dz:17,on:(g,p)=>{g.fillStyle='#fff';for(const[y,z]of[[0,8],[.9,9.6],[-.8,9.2],[1.9,8],[-2,8.4]])aufG(g,p,y,z,g=>{kreis(g,0,0,1.5);g.fill();});}});}
  /* Kopf: Schädel, Brauen aus Stein, Unterkiefer mit Hauern, Krone */
  const n=pt(T,20,0,62);K=dreh(dreh(rahmen(kd,...n),0,0,0,0,kp+vor*.25,rol*.6+(st==='stun'?sin(t*3+1)*.16:0)),0,0,12);
  const J=dreh(K,-6,0,-11,0,-.04-.4*mu);if(mu>.06){kugel(K,8,0,-15-3*mu,[17,21,5+9*mu],'#2a0f1c',{dz:1});kugel(J,13,0,-2,[12,12,3.6],'#ff6a5a',{dz:3,w:.8});for(const y of[-16,-6,5,15])kasten(K,22-abs(y)*.3,y,-17.5,2,3.4,4,'#eef1f7',{dz:5,w:.6});}
  netz(J,9,0,-8,[21,25,9.4],kiesel(2),hell,{dz:3});for(const s of[-1,1])blatt(pt(J,27,s*15,-6),pt(J,28.5,s*17.4,4.6),4,'#eef1f7',{eck:1,stumpf:1,m:.2,dz:8});
  const schl=rohling('kopf',[[.95,.66],[.42,.98],[-.36,1],[-.95,.78]],7,11,.13);
  netz(K,0,0,0,[27,31,22],schl,hell,{dz:3.5,kante:'rgba(255,255,255,.35)',on:(g,p)=>{for(const s of[-1,1])auf(g,p,s*.47,-.12,g=>{g.fillStyle='#151426';oval(g,0,0,12,11);g.fill();g.lineCap='round';
    if(st==='dead'){linie(g,'#e9edf6',4,-5.6,-5.6,5.6,5.6);linie(g,'#e9edf6',4,5.6,-5.6,-5.6,5.6);}
    else if(st==='stun'){g.strokeStyle='#ffe14d';g.lineWidth=2.4;g.beginPath();for(let i=0;i<=20;i++){const q=i/20*TAU*1.8+t*7*s,r=i/20*9.6;i?g.lineTo(cos(q)*r,sin(q)*r):g.moveTo(0,0);}g.stroke();}
    else if(sleep){g.strokeStyle='#8f9ac4';g.lineWidth=3.4;g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(0,6,8,0);g.stroke();}
    else{const mt=st==='rest';g.fillStyle=gl;oval(g,Z.bx*2.6,1+Z.by*2+(mt?2:0),8.6,roar?9:mt?4:7.2);g.fill();if(mt){linie(g,'#8f9ac4',3,-9,-2,9,-2);return;}g.fillStyle='#fffbe8';kreis(g,Z.bx*3.6,1+Z.by*2.6,3.5);g.fill();}},.02);}});
  for(const s of[-1,1])netz(dreh(K,21,s*14.6,9.4+(sleep?-4:roar?2.4:0),s*-.18,0,-s*(sleep||st==='dead'?-.14:st==='stun'?-.34:st==='rest'?-.1:roar?.5:.34)),0,0,0,[7.4,15,5],kiesel(s>0?0:1),mixc(grau,'#ffffff',.42),{dz:8});
  const kf=dreh(K,-3,0,18,0,.06),gold='#ffc93a',gr=glocke(kf,[[-2,19],[6,21]],gold,{dz:1,ln:'#7a4a08',cap:'#5a3208'});
  for(const[x,y,h,w,q,ro,i]of[[-11,0,33,7.6,.3,0,1],[-3,-13.6,29,7,0,-.42,2],[-3,13.6,29,7,0,.42,0],[5,-9,37,7.8,-.04,-.2,1],[5,9,37,7.8,-.04,.2,2],[9,0,50,9.4,-.04,0,0]])kristall(kf,x,y,3,h,w,q,ro,i,{dz:6+x*.1,hell:kr*.5,kante:'rgba(255,255,255,.5)'});
  reif(kf,-2,6.4,19,21,gold,{dz:6,ln:'#7a4a08',on:g=>{for(let i=0;i<8;i++)aufG(g,gr,i*PI/4,2,g=>{g.fillStyle=i%2?'#e9f7ff':gl;g.strokeStyle='#7a4a08';g.lineWidth=1;oval(g,0,0,2.8,2.8);g.fill();g.stroke();});}});
  this.kr=kr;this.kf=kf;this.gl=gl;this.auge=st==='dead'||st==='stun'||sleep?0:1;
},nach(g){
  if(AC.lowFx)return;const hof=(x,y,r,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r),[R,G1,B1]=rgb(c);q.addColorStop(0,`rgba(${R},${G1},${B1},${a})`);q.addColorStop(1,`rgba(${R},${G1},${B1},0)`);g.fillStyle=q;kreis(g,x,y,r);g.fill();};
  if(this.auge&&K[1]*KZ+K[2]*KY>.12)for(const s of[-1,1]){const p=pt(K,26,s*12.6,-3);hof(p[0],sy(p),17,this.gl,.4);}
  if(this.kr>.05){const p=pt(this.kf,0,0,26);hof(p[0],sy(p),56,'#e2b0ff',.6*this.kr);}
}};

/* Kiesel, Grolls Helfer: ein Steinchen mit Füßen, schwebenden Händen und einem Kristall auf dem Kopf. Duckt sich und zittert mit rotem Rand, bevor er springt (o.haste ohne Bewegung) */
MEHR.kiesel={m:{h:8,r:14,k:0,hop:2.6},boden:12.75,di:.85,box:[29,39,58,64],bau(b,o){
  const t=Z.t,mv=Z.mv,duck=o.haste&&!o.go,flug=o.haste&&o.go,q=duck?.74:flug?1.06:1+sin(t*3.2)*.025*(1-mv),br=duck?1.14:1,dev=wrap(Z.a-PI/2),a=PI/2+dev-.6*sin(dev),hell=mixc(b.color,b.light,.5),dkl=mixc(b.color,b.dark,.45),z=(flug?8:Z.hop)+(duck?2:4);
  if(duck)RAND='#ff3b2a';const S=rahmen(a,duck&&!AC.soft?sin(t*75)*1.3:0,0,0);T=dreh(S,0,0,z,0,flug?-.3:duck?.12:-.05-.1*mv,Z.sn*.1*mv);
  for(const s of[-1,1]){const p=Z.w+(s>0?0:PI),h=max(0,sin(p))*mv;netz(dreh(S,flug?-6:-cos(p)*6*mv,s*7,3.4+(flug?6:h*4),0,flug?.5:0),1.4,0,0,[6.4,5.2,3.7],kiesel(s>0?1:2),dkl,{dz:-4});
    netz(T,flug?-3:duck?-2:2+Z.cs*s*5*mv,s*(flug?17:16.5),(flug?24:duck?17:10)*q+sin(t*3.2+s)*.6,[4.8,4.6,4.4],kiesel(s>0?0:1),hell,{dz:2});}
  netz(T,0,0,13*q,[13.4*br,15*br,13.2*q],rohling('kopfstein',[[.9,.58],[.36,.98],[-.4,.98],[-.9,.64]],7,4,.17),b.color,{hell:.12,kante:'rgba(255,255,255,.4)',on:(g,p)=>{moos(g,p,2.3,.62,.62);
    gesicht(g,p,{y:.06,gap:.38,r:4.3,ink:'#232838',brow:'#232838',zorn:1,bw:2.3,mund:0});
    if(!F.dead)auf(g,p,0,-.46,g=>{const w=flug||Z.hu>.3?1:0;g.fillStyle='#232838';g.beginPath();g.roundRect(-4.6,-1.4,9.2,w?5.4:2.8,1.4);g.fill();g.fillStyle='#eef1f7';for(const x of[-3.7,-1.1,1.5]){g.fillRect(x,-1.4,2.2,1.7);}},.05);}});
  kristall(T,-1,1.5,24*q,13,4.3,-.1,.16,0,{dz:3});kristall(T,-4,-5,22*q,8.4,3.2,.2,-.5,1,{dz:2});
}};

/* Übungspuppe (Trainingsplatz): Strohsack mit Zielscheibe auf dem Bauch, kippt bei Treffern hin und her.
   o.kind: stand = auf einer Holzplatte, move = auf einem Wägelchen (mit Stirnband), shoot = mit Wurfrohr (und Kochtopf als Helm) */
MEHR.puppe={m:{h:15,r:14,k:9,w:[7,9,17],rs:5},box:[36,40,72,70],bau(b,o){
  const t=Z.t,h=Z.hu,art=o.kind||'stand',holz='#a06a34',hh='#c48e50',hd='#4a2c10',stroh='#ffd766',sl='#a8791f',ro='#e8402f',karre=art==='move',dev=wrap(Z.a-PI/2),a=art==='shoot'?PI/2+dev-.5*sin(dev):PI/2+sin(t*.8)*.07,bo=karre?8.4:3.4;
  if(karre){const C=rahmen(raum(o.ga===undefined?0:o.ga));for(const s of[-1,1])for(const x of[-7.6,7.6]){const R=dreh(dreh(C,x,s*9.4,4.4,0,0,s*PI/2),0,0,0,(Z.w||0)*.5*-s);glocke(R,[[0,4.6],[2.4,4.6]],'#7a4f26',{ln:hd,cap:hh,dz:s*C[4]*3,on:(g,p)=>{if(R[8]*KY+R[7]*KZ<.05)return;for(let i=0;i<3;i++){const c=cos(i*PI/3)*3.6,q=sin(i*PI/3)*3.6,u=pt(R,c,q,2.5),v=pt(R,-c,-q,2.5);linie(g,hd,1.1,u[0],sy(u),v[0],sy(v));}}});}
    kasten(C,0,0,7,12.4,8.4,1.7,holz,{ln:hd,on:(g,p)=>aufK(g,p,4,g=>{for(const x of[-2.8,2.8])linie(g,'rgba(74,44,16,.55)',1,x,-12,x,12);})});}
  else glocke(rahmen(a),[[0,12.4],[2.2,12.4]],holz,{ln:hd,cap:hh,on:(g,p)=>innen(g,p,g=>{for(const y of[-6,0,6]){const u=pt(p.f,y,-12,2.2),v=pt(p.f,y,12,2.2);linie(g,'rgba(74,44,16,.5)',1,u[0],sy(u),v[0],sy(v));}})});
  T=dreh(rahmen(a,0,0,bo),0,0,0,0,cos(t*21)*h*.16+Z.at*.1,sin(t*24)*h*.34+sin(t*1.7)*.025);
  rohr([pt(T,0,0,-1),pt(T,0,0,8)],2.5,'#8a5a2c',{ln:hd});
  for(let i=0;i<7;i++){const q=i/7*TAU+.3;blatt(pt(T,cos(q)*5,sin(q)*5,6),pt(T,cos(q)*8.4,sin(q)*8.4,.8+(i%2)*1.2),2.2,stroh,{ln:sl,stumpf:.8,w:.7,dz:-9});}
  for(const s of[-1,1]){for(const[i,y,z]of[[0,25,21.6],[1,26,18],[2,24.4,14.8],[3,23.6,24]])blatt(pt(T,(i%2)*2-1,s*14,18.4),pt(T,(i%3-1)*3,s*y,z+sin(t*2.4+i+s)*.6),2,stroh,{ln:sl,stumpf:.9,w:.7,dz:-.5});rohr([pt(T,0,s*5,18),pt(T,0,s*15.4,18.4)],[5,4.5],b.color,{dz:.6});rohr([pt(T,0,s*13.6,16),pt(T,0,s*13.6,20.8)],[1.5,1.5],'#b98046',{dz:1.6,ln:hd,w:.8});}
  glocke(T,[[4.4,6.6],[7.4,10.8],[13,12],[19,9.8],[22.6,5.2]],b.color,{on:(g,p)=>{for(const y of[1.35,-1.35,2.7,-2.7])aufL(g,p,[5,9,13,17,21].map(z=>[y,z]),'rgba(122,74,28,.5)',1.1);
    aufG(g,p,0,12.4,g=>{for(const[r,c]of[[7.8,'#fff'],[5.7,ro],[3.6,'#fff'],[1.6,ro]]){g.fillStyle=farbe(c);kreis(g,0,0,r);g.fill();}g.strokeStyle=hd;g.lineWidth=1.2;kreis(g,0,0,7.8);g.stroke();});
    aufG(g,p,2,9,g=>{g.fillStyle=farbe('#d98f6a');g.fillRect(-3,-3,6,6);g.strokeStyle=hd;g.lineWidth=.8;g.setLineDash([1.6,1.2]);g.strokeRect(-3,-3,6,6);g.setLineDash([]);});}});
  glocke(T,[[21.6,5.5],[24,5.5]],'#b98046',{ln:hd,dz:1.4});
  K=dreh(dreh(rahmen(a,...pt(T,0,0,23)),0,0,0,0,-T[2]*.4,sin(t*24-.9)*h*.3+sin(t*1.7-.6)*.05),0,0,9);
  if(art!=='shoot')for(const[x,y,l]of[[-2,0,8],[-1,5,7],[-1,-5,7],[2,2.6,6.4],[2,-2.6,6.4],[-5,2,6]])blatt(pt(K,x,y*.8,6),pt(K,x*1.6,y*1.7,7+l+sin(t*2.4+y)*.6),2.5,stroh,{ln:sl,stumpf:.9,m:.3,w:.7,dz:x});
  kugel(K,0,0,0,[9.4,10,9],mixc(b.color,b.light,.35),{on:(g,p)=>{if(karre)band(g,p,-PI,PI,.34,.66,ro,20);
    for(const s of[-1,1]){auf(g,p,s*.42,art==='shoot'?-.1:.06,g=>{g.lineCap='round';if(h>.25||F.dead){linie(g,hd,2,s*2.6,-2.8,-s*1.8,0,s*2.6,2.8);return;}g.fillStyle='#2a1a0c';kreis(g,0,0,2.9);g.fill();linie(g,'#8a6a48',.9,-1.1,-1.1,1.1,1.1);linie(g,'#8a6a48',.9,1.1,-1.1,-1.1,1.1);g.fillStyle='rgba(255,255,255,.85)';kreis(g,-1.1,-1.4,.7);g.fill();});
      auf(g,p,s*.72,-.34,g=>{g.fillStyle='rgba(240,110,80,.38)';oval(g,0,0,2.4,1.7);g.fill();});}
    auf(g,p,0,-.44,g=>{g.strokeStyle=hd;g.lineWidth=1.4;g.lineCap='round';g.beginPath();g.moveTo(-4.4,-.6);g.quadraticCurveTo(0,h>.25?-3:2.2,4.4,-.6);g.stroke();g.lineWidth=1;g.beginPath();for(const x of[-2.6,0,2.6]){const y=(h>.25?-1.7:.8)*(1-x*x/18);g.moveTo(x,y-1.3);g.lineTo(x,y+1.3);}g.stroke();});}});
  if(karre){const v=pt(K,-9,1,4.6);for(const s of[-1,1])blatt(v,pt(K,-19-sin(t*6+s)*1.4,s*3.4+sin(t*5+s)*2,1+s*2.6),2.3,ro,{ln:'#7a1810',stumpf:.8,m:.6,dz:-.5});kugel(rahmen(0,...v),0,0,0,2.1,ro,{ln:'#7a1810'});}
  if(art==='shoot'){const P=dreh(K,-2.4,0,3.4,0,.3);glocke(P,[[0,11.6],[1.8,11.8]],'#8d99b0',{dz:2,ln:'#343c50'});glocke(P,[[1.8,10.6],[8,10.2],[11,8.4],[12,5]],'#a9b4c8',{dz:2.6,ln:'#343c50',on:(g,p)=>{aufL(g,p,[[-.9,3],[-.7,6],[-.9,9]],'rgba(255,255,255,.55)',1.6);aufG(g,p,.7,6.4,g=>{g.strokeStyle='#5d6880';g.lineWidth=1;g.beginPath();g.arc(0,0,2.4,.4,2.6);g.stroke();});}});kugel(P,0,0,13,[2.2,2.2,1.9],'#343c50',{dz:3});
    const R=vorn(W,0,0,0),pk='#ff6fbe',pl='#7a1550';glocke(R,[[-7,4.4],[11,4.4]],pk,{dz:2,ln:pl,boden:pl});glocke(R,[[11,5.8],[15.4,6.4]],'#ffc1e2',{dz:2.4,ln:pl,cap:pl});glocke(R,[[1,5],[3.4,5]],'#ffd23f',{dz:2.2,ln:pl,w:.8});}
}};

/* Das Huhn, in das Kartomir seine Gegner verwandelt: weißes Federkleid, es rennt mit flatternden Flügeln, im Stand pickt es. Am Schal in der Farbe des Brawlers sieht man, wer es ist. Die Mütze eines Looks behält es auf */
MEHR.huhn={m:{h:11.5,r:9,k:9,hop:3.6},box:[28,37,56,66],bau(b){
  const t=Z.t,mv=Z.mv,pick=mv<.2&&!Z.hu&&!Z.dd?max(0,sin(t*3))**5:0,ws=F.dead?'#e9e4da':'#fffaf0',wl='#8f7c66',cr='#f3e3c8',or='#ffa53a',ol='#8a4a10',rt='#ef3b3b',rl='#8a1414',fl=Z.hu>.2||mv>.3?.75+sin(t*30)*.6:sin(t*2.2)*.05;
  beine({b:4,r:1.4,rr:[2.6,1.4,1.3],col:or,s:10,hub:7,krumm:1,hz:-1,l:6,o:{ln:ol},bau:(s,f)=>{for(const w of[-.6,0,.6])rohr([pt(f,-2,0,-1.4),pt(f,-2+cos(w)*6.2,sin(w)*6.2,-2)],[1.3,1],or,{dz:.5,ln:ol});}});
  T=dreh(rahmen(Z.a,0,0,Z.hz+Z.hop),0,0,0,Z.cs*.1*mv,.1-.55*pick-.12*mv,Z.sn*.12*mv);
  for(const[y,z,l]of[[0,17,11],[3.4,14,11],[-3.4,14,11],[6,10,9],[-6,10,9]])blatt(pt(T,-7,y*.6,7),pt(T,-11-l*.72,y*1.25,z+4+sin(t*4+y)*.6),3.8,y?cr:ws,{ln:wl,stumpf:.7,m:.58});
  kugel(T,-1,0,5,[12.4,10.4,9.8],ws,{ln:wl,on:(g,p)=>{for(const[y,q]of[[.5,-.5],[-.5,-.5],[0,-.75],[.2,-.2],[-.3,-.15]])auf(g,p,y,q,g=>{g.strokeStyle='rgba(143,124,102,.55)';g.lineWidth=1;g.beginPath();g.moveTo(-1.8,-1);g.quadraticCurveTo(0,1.6,1.8,-1);g.stroke();},.15);}});
  for(const s of[-1,1]){const w=dreh(T,-1,s*8.6,8.6,0,0,-s*fl);for(const[x,z]of[[-9,-7],[-5,-9.4],[0,-9.6]])blatt(pt(w,x*.3,s*1.4,-2),pt(w,x-2,s*2.6,z),3,cr,{ln:wl,stumpf:.8,m:.5,dz:1.4});kugel(w,-1,s*1.2,-3,[7.6,2.8,5],cr,{ln:wl,dz:2});}
  const n0=pt(T,6,0,8),kz=pt(T,11.5+Z.sn*2*mv,0,19),bd=pt(rahmen(Z.a),14.5,0,8),kp=zw(kz,bd,pick),hm=zw(n0,kp,.55);
  rohr([n0,hm,kp],[7,5.4,4.8],ws,{ln:wl,dz:1});
  K=dreh(rahmen(pick>.1?Z.a:Z.kd,...kp),0,0,1.6,0,-.9*pick+.1,Z.sn*.08*mv);
  {const r=dreh(rahmen(Z.a,...zw(n0,kp,.42)),0,0,0,0,-.5-.6*pick);kugel(r,0,0,0,[7.4,7.2,2.7],b.color,{dz:2.4,ln:b.dark});for(const s of[-1,1])blatt(pt(r,-4.6,s*2.4,0),pt(r,-13-mv*5,s*5+sin(t*7+s)*2,-1-(1-mv)*5+sin(t*8+s)*1.4),2.6,b.color,{dz:1.6,ln:b.dark,stumpf:.8,m:.7});}
  kugel(K,0,0,0,[6.8,6.5,6.7],ws,{ln:wl,dz:2,on:(g,p)=>{for(const s of[-1,1])auf(g,p,s*.62,.12,g=>auge(g,s,{r:2.7,pr:.68,ink:'#2a1a0c'}));}});
  const auf1=Z.hu>.2||mv>.3?.28+abs(sin(t*9))*.3:0;glocke(vorn(dreh(K,0,0,-.6,0,auf1*.5),5,0,0),[[0,2.9],[7.2,.5]],'#ffb02e',{dz:3.4,ln:ol});if(auf1)glocke(vorn(dreh(K,0,0,-2,0,-auf1),4.4,0,0),[[0,2.2],[5.4,.4]],'#ffb02e',{dz:3,ln:ol});
  kugel(K,5.6,0,-4.6,[1.8,1.7,2.8],rt,{dz:3,ln:rl,w:.8});
  if(SK.hat)muetze(SK.hat,3.4,.6);else for(const[x,z,r]of[[3.6,6.4,2.4],[.2,7.8,2.9],[-3.4,6.6,2.5]])kugel(K,x,0,z,[r,1.5,r],rt,{dz:2.6,ln:rl,w:.8});
}};
/* Ein Felsbrocken in der Luft (Grolls Steinhagel): x/y auf dem Bildschirm, r = Halbmesser, w = wie weit gedreht, i = welche Form */
AC.drawFels=(g,x,y,r,w,i)=>{SK={};DI=r/18;Q=[];netz(dreh(rahmen(w*.6+i),0,0,0,0,w,w*.45),0,0,0,r,fels(i%4),AC.BRAWLERS.groll.color,{hell:.12,kante:'rgba(255,255,255,.35)'});g.save();g.translate(x,y);malen(g);g.restore();Q=[];DI=1;};

})();
