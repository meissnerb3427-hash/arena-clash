/* Arena Clash – Formen für die 3D-Grafik (gl.js): Mauersteine, Büsche, Kisten, Fässer, Bäume, Felsen, Gras …
   Alles wird hier gerechnet, es gibt keine Modell-Dateien. Kein DOM, läuft auch in Node.
   Maße wie in der Spielwelt: x nach rechts, y nach unten (Süden), z nach oben. Eine Kachel ist 48 breit, die Mitte liegt bei 0,0.
   Man schaut von Süden schräg auf die Welt. Rückseiten (Norden) und Unterseiten sieht man nie, deshalb fehlen sie */
(function(){
'use strict';
const AC=window.AC,TAU=Math.PI*2;
/* Zufall mit festem Anfang: Jede Form sieht auf jedem Gerät gleich aus */
const dice=s=>()=>{s=Math.imul(s,1664525)+1013904223>>>0;return s/4294967296;};
/* Farbe aus dem Malkasten (#rrggbb) in Lichtstärke umrechnen */
const lin=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>Math.pow(v/255,2.2));};
const mixc=(a,b,k)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*k),mul=(c,k)=>c.map(v=>v*k);
/* Plätze der Oberflächen in den Textur-Stapeln (gemalt in gl.js, je Welt andere) */
const M={bodenA:0,bodenB:1,stein:2,decke:3,holz:4,metall:5,glatt:6,fels:7};

class Mesh{
  constructor(){this.f=[];this.b=[];this.ix=[];this.n=0;this.top=0;this.set({});}
  set(o){return Object.assign(this,{mat:M.glatt,col:[1,1,1],emi:0,metal:0,sway:0,ox:0,oy:0},o);}
  use(o){return Object.assign(this,o);}
  /* Ein Punkt: Ort, Normale, Texturort, Farbe, Schwanken im Wind. Farben wurzelcodiert (0 bis 2), damit dunkle Töne nicht stufig werden */
  p(x,y,z,nx,ny,nz,u,v,c=this.col,sw=this.sway){
    this.f.push(x,y,z,nx,ny,nz,u,v);const q=k=>Math.max(0,Math.min(255,Math.round(k)));
    this.b.push(q(Math.sqrt(c[0]/2)*255),q(Math.sqrt(c[1]/2)*255),q(Math.sqrt(c[2]/2)*255),255,this.mat,q(sw*255),q(this.metal*255),q(this.emi*255));
    if(z>this.top)this.top=z;return this.n++;}
  /* Texturort: flach von der Seite aufgelegt, in die die Fläche schaut (0 seitlich, 1 vorn, 2 oben) */
  t(x,y,z,ax){const s=1/192;return ax===2?[(x+this.ox)*s,(y+this.oy)*s]:ax===1?[(x+this.ox)*s,(this.oy-z)*s]:[(y+this.ox)*s,(this.oy-z)*s];}
  v(x,y,z,nx,ny,nz,c,sw){const a=Math.abs(nz)>.6?2:Math.abs(ny)>=Math.abs(nx)?1:0,t=this.t(x,y,z,a);return this.p(x,y,z,nx,ny,nz,t[0],t[1],c,sw);}
  tri(a,b,c){this.ix.push(a,b,c);}
  quad(a,b,c,d){this.ix.push(a,b,c,a,c,d);}
  /* Quader mit runden Kanten (b). j: so weit sind die Ecken verschoben, dann wirkt er wie behauener Stein */
  box(x0,y0,z0,x1,y1,z1,b=1.5,j=0,R=null){
    const e=[],w=j?()=>(R()-.5)*j:()=>0;
    for(let k=0;k<8;k++){const a=k&1,c=k>>1&1,d=k>>2,x=(a?x1:x0)+w(),y=(c?y1:y0)+w(),z=(d?z1+w():z0),ix=a?-b:b,iy=c?-b:b,iz=d?-b:0;
      e.push([this.v(x,y+iy,z+iz,a?1:-1,0,0),this.v(x+ix,y,z+iz,0,c?1:-1,0),this.v(x+ix,y+iy,z,0,0,d?1:-1)]);}
    const q=(a,b2,c,d,s)=>this.quad(e[a][s],e[b2][s],e[c][s],e[d][s]);
    q(4,5,7,6,2);q(2,3,7,6,1);q(0,2,6,4,0);q(1,3,7,5,0);   // oben, vorn, links, rechts
    const k=(a,b2,s,t)=>this.quad(e[a][s],e[b2][s],e[b2][t],e[a][t]);
    k(4,5,2,1);k(6,7,2,1);k(4,6,2,0);k(5,7,2,0);k(2,6,1,0);k(3,7,1,0);   // Kanten
    for(const a of[4,5,6,7])this.tri(e[a][0],e[a][1],e[a][2]);
    return this;}
  /* Kugel oder Ei, nach unten offen. wob: Beulen */
  blob(cx,cy,cz,rx,ry,rz,{seg=10,rings=5,wob=0,R=null,to=1.9,shade=0,col=this.col,sway=this.sway}={}){
    const row=[];
    for(let i=0;i<=rings;i++){const th=to*i/rings,l=[];
      for(let k=0;k<=(i?seg:0);k++){if(i&&k===seg){l.push(l[0]);break;}
        const ph=k/seg*TAU+i*.3,s=Math.sin(th),c=Math.cos(th),q=1+(wob?(R()-.5)*wob:0),dx=s*Math.cos(ph),dy=s*Math.sin(ph);
        const nx=dx/rx,ny=dy/ry,nz=c/rz,n=1/Math.hypot(nx,ny,nz);
        l.push(this.v(cx+dx*rx*q,cy+dy*ry*q,cz+c*rz*q,nx*n,ny*n,nz*n,shade?mul(col,1-shade*(1-c)/2):col,sway));}
      row.push(l);}
    for(let i=1;i<=rings;i++)for(let k=0;k<seg;k++){if(i===1)this.tri(row[0][0],row[1][k],row[1][k+1]);else this.quad(row[i-1][k],row[i-1][k+1],row[i][k+1],row[i][k]);}
    return this;}
  /* Drehkörper um die Hochachse: Fass, Stamm, Pilzhut. prof: Liste [Radius, Höhe], bend: Neigung je Höhe */
  lathe(cx,cy,prof,seg=10,{bend=[0,0],rib=0,col=this.col,grad=null}={}){
    let old=null;
    for(let i=0;i<prof.length;i++){const[r,z]=prof[i],a=prof[Math.max(0,i-1)],b=prof[Math.min(prof.length-1,i+1)],dr=b[0]-a[0],dz=b[1]-a[1],n=1/(Math.hypot(dr,dz)||1),l=[];
      for(let k=0;k<seg;k++){const ph=k/seg*TAU,q=1+(rib?rib*(k%2?1:-1):0),c=Math.cos(ph),s=Math.sin(ph);
        const t=[(ph*r+this.ox)/192,(this.oy-z)/192];l.push(this.p(cx+c*r*q+bend[0]*z,cy+s*r*q+bend[1]*z,z,c*dz*n,s*dz*n,-dr*n,t[0],t[1],grad?grad(i/(prof.length-1)):col));}
      if(old)for(let k=0;k<seg;k++)this.quad(old[k],old[(k+1)%seg],l[(k+1)%seg],l[k]);old=l;}
    return this;}
  /* Säule mit Ecken (Basalt, Kristall). tip: Spitze so hoch über der Oberkante. lean: Neigung */
  prism(cx,cy,r,z0,z1,{n=6,tip=0,bev=1.2,a0=0,lean=[0,0],col=this.col,low=1,R=null}={}){
    const P=(k,rr,z)=>{const a=a0+k/n*TAU;return[cx+Math.cos(a)*rr+lean[0]*(z-z0),cy+Math.sin(a)*rr+lean[1]*(z-z0),z];},zt=tip?z1:z1-bev,rt=tip?r*.92:r;
    for(let k=0;k<n;k++){const am=a0+(k+.5)/n*TAU,nx=Math.cos(am),ny=Math.sin(am),sh=R?.82+R()*.36:1,c=mul(col,sh),cl=mul(c,low);
      if(ny>-.75){const a=P(k,r*(tip?.8:1),z0),b=P(k+1,r*(tip?.8:1),z0),d=P(k+1,rt,zt),e=P(k,rt,zt);
        this.quad(this.v(...a,nx,ny,0,cl),this.v(...b,nx,ny,0,cl),this.v(...d,nx,ny,.12,c),this.v(...e,nx,ny,.12,c));}
      if(tip){const l=Math.hypot(r,tip),q=P(k,rt,zt),s=P(k+1,rt,zt),t=P(0,0,z1+tip),h=mul(c,1.25);this.tri(this.v(...q,nx*tip/l,ny*tip/l,r/l,c),this.v(...s,nx*tip/l,ny*tip/l,r/l,c),this.v(...t,nx*tip/l,ny*tip/l,r/l,h));}
      else{const q=P(k,rt,zt),s=P(k+1,rt,zt),u=P(k+1,r-bev,z1),w=P(k,r-bev,z1);this.quad(this.v(...q,nx,ny,0),this.v(...s,nx,ny,0),this.v(...u,0,0,1),this.v(...w,0,0,1));}}
    if(!tip){const m=this.v(cx+lean[0]*(z1-z0),cy+lean[1]*(z1-z0),z1+.3,0,0,1),l=[];for(let k=0;k<n;k++){const q=P(k,r-bev,z1);l.push(this.v(...q,0,0,1));}for(let k=0;k<n;k++)this.tri(m,l[k],l[(k+1)%n]);}
    return this;}
  /* Weiche Decke mit runden Rändern (Schnee, Sand): Höhenfeld über einem Rechteck, over = hängt vorn so weit über */
  cap(x0,y0,x1,y1,z,h,R,n=7,over=0){
    const g=[],H=[],w=[];for(let i=0;i<9;i++)w.push([R()*6,R()*6,.06+R()*.12,.06+R()*.12]);
    const f=(u,v)=>{const e=Math.min(1,Math.min(u,1-u,v,1-v)*4.2),q=1-(1-e)*(1-e);let b=0;for(const k of w)b+=Math.sin(k[0]+u*48*k[2])*Math.cos(k[1]+v*48*k[3]);return h*(q*(1+b*.075));};
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/n,z2=f(u,v),e=.02,dx=(f(Math.min(1,u+e),v)-f(Math.max(0,u-e),v))/(2*e*(x1-x0)),dy=(f(u,Math.min(1,v+e))-f(u,Math.max(0,v-e)))/(2*e*(y1-y0)),l=1/Math.hypot(dx,dy,1);
      const drop=j===n?over:0;g.push(this.v(x0+(x1-x0)*u,y0+(y1-y0)*v+(drop?.8:0),z+z2-drop,-dx*l,-dy*l,l));}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;this.quad(g[a],g[a+1],g[a+n+2],g[a+n+1]);}
    return this;}
  /* Blatt: Stiel bei (x,y,z), wächst in Richtung d, N = Richtung, in die es das Licht fängt */
  leaf(x,y,z,d,s,l,w,N,c,sw){
    const c2=mul(c,1.28),m=.46,P=(k,q,cc)=>this.p(x+d[0]*l*k+s[0]*w*q,y+d[1]*l*k+s[1]*w*q,z+d[2]*l*k+s[2]*w*q,N[0],N[1],N[2],(x+k*9)/192,(y+q*9)/192,cc,sw);
    const a=P(0,0,mul(c,.7)),b=P(m,1,c),t=P(1,0,c2),e=P(m,-1,c);this.tri(a,b,t);this.tri(a,t,e);return this;}
  /* Grashalm */
  blade(x,y,h,w,dx,dy,c,z=0){
    const lo=mul(c,.55),hi=mul(c,1.25),N=[dx*.25,.35,.88],q=(X,Y,Z,cc,s)=>this.p(X,Y,Z,N[0],N[1],N[2],x/192,y/192,cc,s);
    const a=q(x-w,y,z,lo,0),b=q(x+w,y,z,lo,0),e=q(x-w*.7+dx*.35,y+dy*.35,z+h*.55,c,.45),f=q(x+w*.7+dx*.35,y+dy*.35,z+h*.55,c,.45),t=q(x+dx,y+dy,z+h,hi,1);
    this.quad(a,b,f,e);this.tri(e,f,t);return this;}
  pack(){const n=this.n,buf=new ArrayBuffer(n*40),F=new Float32Array(buf),B=new Uint8Array(buf);
    for(let i=0;i<n;i++){F.set(this.f.slice(i*8,i*8+8),i*10);B.set(this.b.slice(i*8,i*8+8),i*40+32);}
    return{buf,idx:new Uint16Array(this.ix),n:this.ix.length,verts:n,top:this.top};}
}

/* ================= Zutaten ================= */
const unit=(x,y,z)=>{const l=1/(Math.hypot(x,y,z)||1);return[x*l,y*l,z*l];};
const cross=(a,b)=>unit(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
/* Laub auf einer Kugel verteilen. cols: Farben von dunkel (unten) nach hell (oben) */
function foliage(m,cx,cy,cz,rx,ry,rz,n,L,cols,R,sway=.6,low=-.25){
  m.use({mat:M.glatt});
  for(let i=0;i<n;i++){const z=low+(1-low)*(i+.5)/n,a=i*2.39996+R()*.7,s=Math.sqrt(Math.max(0,1-z*z)),o=[s*Math.cos(a),s*Math.sin(a),z];if(o[1]<-.72&&z<.35)continue;
    const q=.86+R()*.2,N=unit(o[0]/rx*20,o[1]/ry*20,o[2]/rz*20+.25),d=unit(o[0]+(R()-.5)*1.5,o[1]+(R()-.5)*1.5+.25,o[2]*.22+(R()-.6)*.75),sd=cross(d,N),l=L*(.75+R()*.6);
    const k=Math.min(.999,Math.max(0,(z-low)/(1-low)*.75+R()*.3)),c=mixc(cols[0],cols[1],Math.min(1,k*2)),c2=mixc(c,cols[2],Math.max(0,k*2-1));
    m.leaf(cx+o[0]*rx*q,cy+o[1]*ry*q,cz+o[2]*rz*q,d,sd,l,l*(.3+R()*.12),N,mul(c2,.85+R()*.3),sway*(.4+.6*Math.max(0,z)));}
  return m;}
const cuts=[[0,48],[0,27,48],[0,20,48],[0,15,33,48],[0,30,48],[0,17,48]];
/* Mauer aus behauenen Steinen: zwei Reihen oben, vorn eine zweite Lage darunter. hs: Höhe, b: Rundung, j: Unregelmäßigkeit */
function masonry(m,R,{h=18,b=2,j=1,mat=M.stein,cols,gap=.7,rows=[[-24,0],[0,24]],fuge=.28,seam=9}){
  m.set({mat,col:mul(cols[0],fuge)});m.box(-23.4,-23.4,0,23.4,22.6,h-3,1);
  const stone=(x0,y0,z0,x1,y1,z1,q=1)=>{m.set({mat,col:mul(mixc(cols[0],cols[1],R()),q*(.88+R()*.24)),ox:R()*180,oy:R()*180});m.box(x0+gap,y0+gap,z0,x1-gap,y1-gap,z1,b,j,R);};
  rows.forEach(([a,c],i)=>{const l=cuts[Math.floor(R()*cuts.length)];for(let k=1;k<l.length;k++)stone(l[k-1]-24,a,seam-1,l[k]-24,c,h-R()*2.2,1);});
  const l=cuts[1+Math.floor(R()*5)];for(let k=1;k<l.length;k++)stone(l[k-1]-24,8,0,l[k]-24,23.6+R()*.6,seam,.86);   // untere Lage vorn
  for(const s of[-1,1]){const x=s*23.7;stone(Math.min(x,x-s*9),-23,0,Math.max(x,x-s*9),-1,seam,.86);}   // und an den Seiten
  return m;}
const patch=(m,R,n,h,rx,col,mat=M.decke)=>{for(let i=0;i<n;i++){const e=R()<.6,x=(R()-.5)*(e?44:34),y=e?(R()<.5?-19:19)+(R()-.5)*6:(R()-.5)*34;m.set({mat,col:mul(col,.85+R()*.3),ox:R()*150,oy:R()*150});m.blob(x,y,h-.9,rx*(.6+R()*.8),rx*(.45+R()*.6),1.7+R(),{seg:8,rings:3,wob:.3,R,to:1.5});}};
const tuft=(m,x,y,n,h,col,R,sp=5,z=0)=>{m.set({mat:M.glatt});for(let i=0;i<n;i++){const a=R()*TAU,q=R()*sp;m.blade(x+Math.cos(a)*q,y+Math.sin(a)*q*.6,h*(.65+R()*.6),.75+R()*.35,(R()-.5)*h*.9,(R()-.3)*3,mul(col,.8+R()*.45),z);}};
const stone=(m,x,y,z,r,R,col,mat=M.fels,f=.62)=>{m.set({mat,col:mul(col,.85+R()*.3),ox:R()*180,oy:R()*180});m.blob(x,y,z,r*(.85+R()*.3),r*(.75+R()*.3),r*f,{seg:7,rings:4,wob:.28,R,to:1.75});};
const crystals=(m,x,y,z,n,s,cols,R,emi=.7)=>{for(let i=0;i<n;i++){const a=i/n*TAU+R(),q=i?1:0,l=q*(.22+R()*.25),c=cols[Math.floor(R()*cols.length)];m.set({mat:M.glatt,col:c,emi});m.prism(x+Math.cos(a)*q*s*.34,y+Math.sin(a)*q*s*.26,s*(i?.16+R()*.07:.24),z,z+s*(i?.5+R()*.4:1),{n:5,tip:s*.32,a0:R()*6,lean:[Math.cos(a)*l,Math.sin(a)*l*.7],low:.45,R});}};
const flat=(m,x,y,z,l,a,col,w=.42)=>m.set({mat:M.glatt}).leaf(x-Math.cos(a)*l/2,y-Math.sin(a)*l/2,z,[Math.cos(a),Math.sin(a),.08],[-Math.sin(a),Math.cos(a),.1],l,l*w,[0,.1,.99],col,0);
/* Kisten, Fässer und Kaktusmauern sehen in jeder Welt gleich aus: Man soll sie sofort erkennen */
function crate(R,xmas){
  const m=new Mesh();
  if(xmas){const c=lin('#d8283a'),b=lin('#ffcf3a');m.set({mat:M.glatt,col:c});m.box(-19,-19,0,19,19,24,2.4);m.set({mat:M.glatt,col:mul(c,1.15)});m.box(-20.5,-20.5,20,20.5,20.5,27,2);
    m.set({mat:M.glatt,col:b,metal:.25});m.box(-4,-20.9,0,4,20.9,27.7,.8);m.box(-20.9,-4,19.6,20.9,4,27.7,.8);
    for(const s of[-1,1])m.set({mat:M.glatt,col:b}).blob(s*7,0,30,7,4.6,4.4,{seg:9,rings:5,to:2.6});m.blob(0,0,30.5,3.6,3.6,3.6,{seg:8,rings:4,to:2.4});cube(m,0,13.5,27.8);return m;}
  const wood=[lin('#d9a05c'),lin('#b67a3c')],edge=lin('#8a5526');
  m.set({mat:M.holz,col:mul(edge,.4)});m.box(-18.5,-18.5,0,18.5,18.5,22.5,1);
  for(let i=0;i<5;i++){m.set({mat:M.holz,col:mul(mixc(wood[0],wood[1],R()),.9+R()*.2),ox:R()*180,oy:R()*180});m.box(-18+i*7.2+.3,-18,20,-18+i*7.2+6.9,18,24+R()*.5,.7);}   // Bretter oben
  for(let i=0;i<3;i++){m.set({mat:M.holz,col:mul(mixc(wood[0],wood[1],R()),.82+R()*.2),ox:R()*180,oy:R()*180});m.box(-18,14,1+i*7,18,19.2,7.6+i*7,.7);}      // Bretter vorn
  const bar=(x0,y0,z0,x1,y1,z1)=>{m.set({mat:M.holz,col:mul(edge,.95+R()*.25),ox:R()*180,oy:R()*180});m.box(x0,y0,z0,x1,y1,z1,1);};
  bar(-20.5,-20.5,0,-14.5,-14.5,26);bar(14.5,-20.5,0,20.5,-14.5,26);bar(-20.5,14.5,0,-14.5,20.8,26);bar(14.5,14.5,0,20.5,20.8,26);   // Pfosten
  bar(-15,-20.2,20,15,-15.4,25.6);bar(-15,15.4,20,15,20.4,25.6);bar(-20.2,-15,20,-15.4,15,25.6);bar(15.4,-15,20,20.2,15,25.6);bar(-15,16,0,15,20.4,5);
  for(const x of[-17.5,17.5])for(const y of[-17.5,17.6]){m.set({mat:M.metall,col:lin('#aab4c4'),metal:.9});m.box(x-3.7,y-3.7,18.5,x+3.7,y+3.7,27,1);m.set({mat:M.metall,col:lin('#e2e8f0'),metal:.9});m.blob(x,y,26.8,1.3,1.3,1.2,{seg:6,rings:2,to:1.5});}
  m.set({mat:M.metall,col:lin('#5b6474'),metal:.85});m.box(-9.5,-9.5,23.5,9.5,9.5,25.6,1.2);cube(m,0,0,25.4);return m;}
/* Kraftwürfel-Zeichen: leuchtet grün und sagt, was in der Kiste steckt */
function cube(m,x,y,z){const a=lin('#2be05a');m.set({mat:M.glatt,col:a,emi:.55});m.prism(x,y,8,z,z+3.2,{n:4,bev:1.4});m.set({mat:M.glatt,col:lin('#b8ffcb'),emi:.8});m.prism(x,y,4.2,z+3,z+4.4,{n:4,bev:1});}
function barrel(R){
  const m=new Mesh(),red=lin('#d93426'),iron=lin('#59616f');
  m.set({mat:M.holz,col:red,ox:20,oy:40});m.lathe(0,0,[[15,0],[18.4,8],[19.6,16],[18.4,24],[15.6,31],[14.4,32.4]],18,{rib:.012});
  m.set({mat:M.metall,col:iron,metal:.9});for(const[z,r]of[[4.5,17.9],[24.5,18.9]])m.lathe(0,0,[[r-.7,z],[r+.6,z+.7],[r+.5,z+4],[r-.9,z+4.7]],18);
  m.lathe(0,0,[[15.7,30.4],[16.7,31.2],[16.5,33.4],[14.6,34],[13.4,32.2]],18);
  m.set({mat:M.holz,col:lin('#d6a063'),ox:90,oy:10});m.lathe(0,0,[[13.8,32],[7,32.3],[0,32.4]],14);
  m.set({mat:M.metall,col:iron,metal:.9});m.lathe(0,0,[[3.6,32],[3.4,34],[1.6,34.6]],9);m.set({mat:M.glatt,col:lin('#6b5236')});m.lathe(0,0,[[1.2,34],[1.1,38],[1,42]],6,{bend:[.12,-.04]});
  m.set({mat:M.glatt,col:lin('#ffcf2e'),emi:.12});m.box(-7,17.6,8,7,20.6,21.5,1);   // Warnschild mit Flamme
  m.set({mat:M.glatt,col:lin('#ff5a1f'),emi:.5});m.leaf(0,20.9,9.2,[0,0,1],[1,0,0],11,3.6,[0,1,.2],lin('#ff5a1f'),0);
  return m;}
function cactusWall(R){
  const m=new Mesh(),g=lin('#4fae3e'),g2=lin('#2f8230');
  for(const[x,y,r,h]of[[-11,-6,10,31],[10,-9,9.5,27],[0,8,11,34],[-14,13,7,20],[15,11,7.5,22]]){m.set({mat:M.glatt,col:g});m.lathe(x,y,[[r*.86,0],[r,h*.3],[r*.98,h*.62],[r*.78,h*.86],[r*.35,h*.98],[0,h]],16,{rib:.085,grad:k=>mixc(g2,g,.2+k*.9)});
    for(let i=0;i<15;i++){const a=R()*TAU,z=h*(.18+R()*.74),q=r*Math.sqrt(Math.max(.12,1-Math.pow(z/h,4)));if(Math.sin(a)<-.5)continue;const d=unit(Math.cos(a),Math.sin(a),.4);m.set({mat:M.glatt}).leaf(x+Math.cos(a)*q,y+Math.sin(a)*q,z,d,[-Math.sin(a),Math.cos(a),0],5,.7,[d[0],d[1],.6],lin('#fff6d8'),0);}
    for(let k=0;k<6;k++){const a=k/6*TAU;m.set({mat:M.glatt}).leaf(x,y,h-.6,unit(Math.cos(a),Math.sin(a),.7),[-Math.sin(a),Math.cos(a),0],5.4,2.2,[Math.cos(a)*.3,Math.sin(a)*.3,.9],lin('#ff5fa6'),0);}
    m.set({mat:M.glatt,col:lin('#ffe066')});m.blob(x,y,h+.4,1.8,1.8,1.6,{seg:6,rings:2,to:1.5});}
  return m;}

/* ================= Welten =================
   wall: Mauern (h = Höhe der Oberkante, daran richtet sich, was sie verdecken) · bush: Büsche · deco: Kleinkram am Boden [Form, Anzahl je freier Kachel, Größe]
   tree: steht außerhalb der Karte [Form, Anteil, Radius] */
const bushOf=(R,dark,cols,{n=150,L=9,extra=null,core=.5}={})=>{
  const m=new Mesh(),B=[];for(const[x,y,z,r]of[[-11,-9,10,16],[11,-10,9,15.5],[-9,9,8,16],[12,8,9,16],[0,0,14,15]])B.push([x+(R()-.5)*4,y+(R()-.5)*4,z+(R()-.5)*2,r*(.95+R()*.1)]);
  for(const[x,y,z,r]of B){m.set({mat:M.decke,col:dark,sway:.25});m.blob(x,y,z*.72,r*.9,r*.86,r*.82,{seg:9,rings:4,wob:.16,R,to:1.75,shade:.7,col:mul(dark,1)});}
  B.forEach(([x,y,z,r])=>foliage(m,x,y,z*.72,r,r*.95,r*.92,Math.round(n/5),L,cols,R,.75));if(extra)extra(m,B,R);m.blobs=B;return m;};
const treeOf=(R,trunk,dark,cols,{h=44,r=25,n=230,L=14}={})=>{const m=new Mesh();m.set({mat:M.holz,col:trunk,ox:R()*180});m.lathe(0,0,[[9,0],[6.4,7],[5.4,20],[5,h]],8,{bend:[(R()-.5)*.12,0]});
  const B=[[0,0,h+14,r],[-r*.72,4,h+2,r*.74],[r*.74,2,h+4,r*.72],[2,r*.55,h,r*.72],[-2,-r*.5,h+6,r*.7]];
  for(const[x,y,z,q]of B)m.set({mat:M.decke,col:dark,sway:.2}).blob(x,y,z,q*.9,q*.88,q*.84,{seg:10,rings:5,wob:.14,R,to:2.1,shade:.8});
  for(const[x,y,z,q]of B)foliage(m,x,y,z,q,q*.96,q*.92,Math.round(n/5),L,cols,R,.8,-.35);return m;};
const WORLD={
  meadow(){
    const g=[lin('#256b22'),lin('#3f9a2f'),lin('#8fd45a')],st=[lin('#ccd3e0'),lin('#a9b2c6')],moss=lin('#8ec95a');
    return{h:18,wall:i=>{const R=dice(11+i*97),m=masonry(new Mesh(),R,{cols:st,b:2.2,j:1.4});patch(m,R,3+i%3,18,8,moss);tuft(m,-16+R()*32,24.5,5,9,lin('#6cb63f'),R,8);if(i%2)tuft(m,-10+R()*20,-14+R()*24,4,6,lin('#86c94f'),R,4,17);return m;},
      bush:i=>bushOf(dice(31+i*53),mul(g[0],.45),g,{extra:(m,B,R)=>{const c=[lin('#ff8fc0'),lin('#fff3b0'),lin('#ffffff')][i%3];for(let k=0;k<7;k++){const[x,y,z,r]=B[k%5],a=R()*TAU,q=r*(.35+R()*.45),h=z*.72+Math.sqrt(Math.max(1,r*r*.8-q*q));for(let p=0;p<5;p++){const w=p/5*TAU;flat(m,x+Math.cos(a)*q+Math.cos(w)*1.7,y+Math.sin(a)*q+Math.sin(w)*1.5,h+1.2,3.6,w,c,.5);}m.set({mat:M.glatt,col:lin('#ffc42e')}).blob(x+Math.cos(a)*q,y+Math.sin(a)*q,h+1.7,1.2,1.2,1,{seg:5,rings:2,to:1.5});}}}),
      deco:[[()=>{const m=new Mesh();tuft(m,0,0,8,8.5,lin('#74bf45'),dice(3),6);return m;},.9],[()=>{const m=new Mesh();tuft(m,0,0,6,6,lin('#93d65c'),dice(8),5);return m;},.7],
        ...['#ffffff','#ffd84a','#ff9cc8','#b79cff'].map((c,k)=>[()=>{const m=new Mesh(),R=dice(20+k),q=lin(c);for(const[x,y,h]of[[0,0,7],[5,3,5.2]]){m.set({mat:M.glatt});m.blade(x,y,h,.5,.4,0,lin('#5fae3a'));for(let p=0;p<6;p++){const w=p/6*TAU;m.leaf(x+.4,y,h,unit(Math.cos(w),Math.sin(w),.35),[-Math.sin(w),Math.cos(w),0],3.5,1.35,[Math.cos(w)*.2,Math.sin(w)*.2+.1,.96],q,1);}m.set({mat:M.glatt,col:lin('#ffb52e'),sway:1}).blob(x+.4,y,h+.4,1.15,1.15,.9,{seg:6,rings:2,to:1.5});}return m;},.13]),
        [()=>{const m=new Mesh(),R=dice(5);stone(m,0,0,0,4,R,lin('#c2c8d2'));stone(m,5,2,0,2.4,R,lin('#aab2c0'));return m;},.16],
        [()=>{const m=new Mesh();for(const[x,y,s]of[[0,0,1],[4.6,2.2,.62]]){m.set({mat:M.glatt,col:lin('#f6ead2')});m.lathe(x,y,[[1.5*s,0],[1.2*s,2.6*s],[1.1*s,4.6*s]],7);m.set({mat:M.glatt,col:lin('#d8402f')});m.lathe(x,y,[[4.3*s,3.9*s],[4.1*s,5*s],[2.7*s,6.6*s],[0,7.4*s]],10);}return m;},.05]],
      tree:[[()=>treeOf(dice(2),lin('#a5764a'),mul(g[0],.42),g),.5,34],[()=>treeOf(dice(9),lin('#96683f'),mul(g[0],.5),[lin('#2f7a26'),lin('#58ad38'),lin('#b2e56e')],{h:36,r:22}),.3,30],[()=>{const m=bushOf(dice(4),mul(g[0],.4),g);return m;},.12,24],[()=>{const m=new Mesh(),R=dice(6);stone(m,0,0,0,19,R,lin('#b9c0cc'));stone(m,17,9,0,10,R,lin('#a2abba'));tuft(m,-16,12,6,10,lin('#74bf45'),R,6);return m;},.08,24]]};},
  desert(){
    const st=[lin('#e6a866'),lin('#c47f45')],g=[lin('#3c7a2c'),lin('#5fa83e'),lin('#a5d868')];
    const sag=(m,x,y,h,r)=>{const a=lin('#4f9a3c'),b=lin('#2f6d2b');m.set({mat:M.glatt,col:a});m.lathe(x,y,[[r*.9,0],[r,h*.4],[r*.95,h*.8],[r*.6,h*.96],[0,h]],14,{rib:.09,grad:k=>mixc(b,a,.25+k)});for(const s of[-1,1]){const z=h*(s>0?.42:.55);m.set({mat:M.glatt,col:a});m.blob(x+s*r*1.5,y,z,r*1.1,r*.6,r*.6,{seg:8,rings:4,to:2.9});m.lathe(x+s*r*2.3,y,[[r*.6,z-2],[r*.62,z+h*.18],[r*.4,z+h*.28],[0,z+h*.32]],10,{rib:.08});}};
    return{h:18,wall:i=>{const R=dice(41+i*71),m=masonry(new Mesh(),R,{cols:st,b:3.4,j:1.8,rows:i%3?[[-24,0],[0,24]]:[[-24,24]],fuge:.36});
        if(i%2){m.set({mat:M.stein,col:mul(st[0],1.02),ox:R()*180,oy:R()*180});m.box(-15+R()*4,-15,15,10+R()*6,9,21,2.8,1.5,R);}for(let k=0;k<3;k++){m.set({mat:M.decke,col:[1,1,1],ox:R()*99});m.blob(-20+R()*40,24.5,0,8+R()*6,3.6,2.6,{seg:9,rings:3,to:1.5});}return m;},
      bush:i=>bushOf(dice(37+i*59),mul(g[0],.45),g,{L:10,extra:(m,B,R)=>{for(let k=0;k<6;k++){const[x,y,z,r]=B[k%5],a=R()*TAU,q=r*(.3+R()*.4);m.set({mat:M.glatt,col:lin(i%2?'#ffcf3a':'#ff7a4a')}).blob(x+Math.cos(a)*q,y+Math.sin(a)*q,z*.72+Math.sqrt(Math.max(1,r*r*.85-q*q))+1,1.9,1.9,1.7,{seg:6,rings:3,to:2});}}}),
      deco:[[()=>{const m=new Mesh();tuft(m,0,0,7,8,lin('#c9b45c'),dice(3),5);return m;},.3],[()=>{const m=new Mesh(),R=dice(5);stone(m,0,0,0,4.4,R,lin('#d9ab72'));stone(m,6,2,0,2.6,R,lin('#c4925a'));stone(m,-3,4,0,1.8,R,lin('#e6bd86'));return m;},.32],
        [()=>{const m=new Mesh();m.set({mat:M.decke,col:[1.03,1.02,1]});m.blob(0,0,-.6,15,7,2.6,{seg:12,rings:3,to:1.5});return m;},.3],[()=>{const m=new Mesh();sag(m,0,0,13,3);return m;},.03],
        [()=>{const m=new Mesh(),R=dice(9);for(let k=0;k<6;k++){const a=k/6*TAU;m.set({mat:M.glatt}).leaf(0,0,.5,unit(Math.cos(a),Math.sin(a),.75),[-Math.sin(a),Math.cos(a),0],9,1.9,[Math.cos(a)*.35,Math.sin(a)*.35+.1,.9],lin('#7fae5a'),.3);}return m;},.07]],
      tree:[[()=>{const m=new Mesh(),R=dice(2);for(const[x,y,w,d,z]of[[0,0,30,22,20],[-6,-4,21,15,40],[4,-6,12,10,56]]){m.set({mat:M.stein,col:mul(st[1],.9+R()*.2),ox:R()*180,oy:R()*180});m.box(x-w,y-d,0,x+w,y+d,z,5,5,R);}m.set({mat:M.decke,col:[1,1,1]}).blob(0,24,-1,34,9,6,{seg:12,rings:3,to:1.5});return m;},.3,34],[()=>{const m=new Mesh();sag(m,0,0,64,9);return m;},.22,26],[()=>{const m=new Mesh(),R=dice(7);stone(m,0,0,0,18,R,lin('#d29a5e'));stone(m,16,8,0,9,R,lin('#c08a52'));return m;},.3,24],[()=>{const m=new Mesh();m.set({mat:M.decke,col:[1,1,1]}).blob(0,0,-3,40,22,12,{seg:14,rings:4,to:1.5});return m;},.18,38]]};},
  snow(){
    const st=[lin('#9fd4f6'),lin('#62aade')],g=[lin('#1d5a48'),lin('#2f8268'),lin('#e8f6ff')];
    const fir=(m,R,h,r)=>{m.set({mat:M.holz,col:lin('#7a5638')});m.lathe(0,0,[[r*.2,0],[r*.16,h*.25]],7);for(let k=0;k<4;k++){const z=h*(.16+k*.2),q=r*(1-k*.21);m.set({mat:M.glatt,col:mul(g[0],.8)});m.lathe(0,0,[[q*.9,z],[q*.35,z+h*.2],[0,z+h*.32]],11,{rib:.06});
        for(let i=0;i<20-k*3;i++){const a=i/(20-k*3)*TAU+k,l=q*.62;if(Math.sin(a)<-.8)continue;m.set({mat:M.glatt}).leaf(Math.cos(a)*q*.5,Math.sin(a)*q*.5,z+h*.115,unit(Math.cos(a),Math.sin(a),-.42),[-Math.sin(a),Math.cos(a),0],l,l*.34,unit(Math.cos(a)*.6,Math.sin(a)*.6,.8),R()<.45?lin('#f4fbff'):mul(g[1],.8+R()*.4),.3);}}
      m.set({mat:M.decke,col:[1,1,1]});m.blob(0,0,h*.98,r*.16,r*.16,h*.07,{seg:7,rings:3,to:1.8});};
    return{h:18,wall:i=>{const R=dice(61+i*43),m=masonry(new Mesh(),R,{cols:st,b:3,j:.8,h:17,fuge:.42,seam:8}),a=R()*7,b=R()*7;m.set({mat:M.decke,col:[1,1,1],ox:R()*99,oy:R()*99});m.cap(-22+a,-22.5,22-b,8+R()*6,15.2,4,R,8);
        for(let k=0;k<6;k++){const x=-21+k*8+R()*4,l=3+R()*6.5;m.set({mat:M.stein,col:lin('#e2f5ff')});m.lathe(x,24.8,[[0,14-l],[.9,14-l*.5],[1.7,15]],6);}return m;},
      bush:i=>bushOf(dice(33+i*61),mul(g[0],.5),[g[0],g[1],lin('#4aa286')],{L:9,n:120,extra:(m,B,R)=>{for(const[x,y,z,r]of B){m.set({mat:M.decke,col:[1,1,1]});m.blob(x-1,y-1,z*.72+r*.44,r*.66,r*.6,r*.42,{seg:9,rings:3,wob:.2,R,to:1.5});}for(let k=0;k<6;k++){const a=R()*TAU;m.set({mat:M.glatt,col:lin('#e8303a')}).blob(Math.cos(a)*17,Math.abs(Math.sin(a))*15+3,9+R()*6,1.5,1.5,1.5,{seg:6,rings:3,to:2});}}}),
      deco:[[()=>{const m=new Mesh();m.set({mat:M.decke,col:[1.04,1.04,1.05]});m.blob(0,0,-.8,13,7,3.2,{seg:12,rings:3,to:1.5});return m;},.42],[()=>{const m=new Mesh();m.set({mat:M.decke,col:[1.04,1.04,1.05]});m.blob(0,0,-.5,6,4,2.4,{seg:9,rings:3,to:1.5});m.blob(7,2,-.5,4,3,1.8,{seg:8,rings:3,to:1.5});return m;},.4],
        [()=>{const m=new Mesh(),R=dice(5);stone(m,0,0,0,4,R,lin('#9fb4c8'));m.set({mat:M.decke,col:[1,1,1]});m.blob(-.4,-.6,1.5,3.2,2.8,1.6,{seg:7,rings:2,to:1.4});return m;},.12],[()=>{const m=new Mesh();tuft(m,0,0,6,7,lin('#8fae9c'),dice(3),4);return m;},.16],
        [()=>{const m=new Mesh();crystals(m,0,0,0,4,9,[lin('#a8e4ff'),lin('#d8f4ff')],dice(8),.12);return m;},.05]],
      tree:[[()=>{const m=new Mesh();fir(m,dice(2),92,30);return m;},.5,30],[()=>{const m=new Mesh();fir(m,dice(3),70,24);return m;},.32,26],[()=>{const m=new Mesh(),R=dice(6);stone(m,0,0,0,18,R,lin('#93aac0'));m.set({mat:M.decke,col:[1,1,1]});m.blob(-1,-2,6,15,13,8,{seg:10,rings:3,wob:.1,R,to:1.5});return m;},.18,24]]};},
  autumn(){
    const st=[lin('#c9b698'),lin('#a08c6e')],g=[lin('#8a2f14'),lin('#d9581f'),lin('#ffb43c')],lf=['#e07a2f','#c9452a','#f2b43a','#a8582a'].map(lin);
    return{h:18,wall:i=>{const R=dice(73+i*37),m=masonry(new Mesh(),R,{cols:st,b:2.6,j:2.4,fuge:.24});patch(m,R,4,18,8.5,lin('#9aa84a'));for(let k=0;k<7;k++)flat(m,(R()-.5)*42,(R()-.5)*42,18.6+R()*.8,6+R()*2,R()*TAU,lf[k%4]);for(let k=0;k<4;k++)flat(m,(R()-.5)*44,26+R()*4,.7+R(),6+R()*2,R()*TAU,lf[(k+i)%4]);return m;},
      bush:i=>bushOf(dice(35+i*67),mul(g[0],.42),i%2?g:[lin('#7a2412'),lin('#c23a1c'),lin('#ff8a3a')],{L:9.5}),
      deco:[[()=>{const m=new Mesh(),R=dice(4);for(let k=0;k<4;k++)flat(m,(R()-.5)*16,(R()-.5)*12,.5+R()*.7,5.5+R()*2,R()*TAU,lf[k]);return m;},.75],[()=>{const m=new Mesh(),R=dice(14);for(let k=0;k<3;k++)flat(m,(R()-.5)*14,(R()-.5)*12,.5+R()*.7,5+R()*2,R()*TAU,lf[(k+2)%4]);return m;},.6],
        [()=>{const m=new Mesh();tuft(m,0,0,8,8,lin('#a9a94a'),dice(3),6);return m;},.5],[()=>{const m=new Mesh(),R=dice(5);stone(m,0,0,0,4,R,lin('#b3a68c'));stone(m,5,3,0,2.2,R,lin('#998c74'));return m;},.14],
        [()=>{const m=new Mesh();for(const[x,y,s]of[[0,0,1],[-4.4,2.4,.7],[3.8,3,.55]]){m.set({mat:M.glatt,col:lin('#f0e2c6')});m.lathe(x,y,[[1.5*s,0],[1.2*s,2.6*s],[1.2*s,4.4*s]],7);m.set({mat:M.glatt,col:lin('#b8763a')});m.lathe(x,y,[[4*s,3.8*s],[4*s,4.9*s],[2.6*s,6.2*s],[0,6.8*s]],10);}return m;},.06],
        [()=>{const m=new Mesh();m.set({mat:M.glatt,col:lin('#e8761e')});m.lathe(0,0,[[2.6,0],[5.4,1.6],[5.8,4],[4.6,6.6],[1.2,7.4]],14,{rib:.07});m.set({mat:M.glatt,col:lin('#6f7a34')});m.lathe(0,0,[[1,7],[.7,9.4]],5,{bend:[.1,0]});return m;},.035]],
      tree:[[()=>treeOf(dice(2),lin('#8a6240'),mul(g[0],.4),g),.42,34],[()=>treeOf(dice(9),lin('#7d5a3c'),mul(g[0],.4),[lin('#9a3a14'),lin('#e08a24'),lin('#ffd65a')],{h:38,r:23}),.3,31],[()=>treeOf(dice(12),lin('#7d5a3c'),lin('#3a0f08'),[lin('#6a1a10'),lin('#b8301c'),lin('#f0702f')],{h:34,r:21}),.18,29],[()=>{const m=new Mesh(),R=dice(6);stone(m,0,0,0,18,R,lin('#a89a82'));stone(m,15,9,0,9,R,lin('#94876f'));return m;},.1,24]]};},
  night(){
    const st=[lin('#8a8fd0'),lin('#666cab')],g=[lin('#0f4a52'),lin('#1f8078'),lin('#4fe0c4')],cy=lin('#4fe9ff'),pk=lin('#ff7ae0');
    const shroom=(m,x,y,s,c,e=.75)=>{m.set({mat:M.glatt,col:lin('#c9c2f2'),emi:.08});m.lathe(x,y,[[2*s,0],[1.4*s,4*s],[1.3*s,9*s]],8,{bend:[.05,0]});m.set({mat:M.glatt,col:c,emi:e});m.lathe(x+.4*s,y,[[1.2*s,8.2*s],[6.4*s,7.4*s],[6.6*s,8.6*s],[4.6*s,11.4*s],[0,12.8*s]],13);};
    return{h:18,wall:i=>{const R=dice(83+i*31),m=masonry(new Mesh(),R,{cols:st,b:1.8,j:.9,rows:i%2?[[-24,0],[0,24]]:[[-24,24]],fuge:.2});const c=i%4===1?pk:cy;
        m.set({mat:M.glatt,col:c,emi:.6});if(i%2){m.box(-24,-.55,16.2,24,.55,17.3,.2);m.box(-10,23.7,3.6,10,24.5,4.8,.2);}else{for(const s of[-1,1]){m.box(-13,s*13-.7,17.4,13,s*13+.7,18.3,.2);m.box(s*13-.7,-13,17.4,s*13+.7,13,18.3,.2);}m.prism(0,0,4.4,17,18.4,{n:4,bev:.5});}
        if(i===3)crystals(m,8,-6,16,5,20,[cy,lin('#8ff6ff')],R);if(i===4)crystals(m,-9,-4,16,5,18,[pk,lin('#ffb0ee')],R);return m;},n:6,glowWall:[3,4],
      bush:i=>bushOf(dice(39+i*73),mul(g[0],.45),g,{L:9.5,extra:(m,B,R)=>{for(let k=0;k<9;k++){const[x,y,z,r]=B[k%5],a=R()*TAU,q=r*(.3+R()*.5);m.set({mat:M.glatt,col:k%3?cy:pk,emi:.85,sway:.6}).blob(x+Math.cos(a)*q,y+Math.sin(a)*q,z*.72+Math.sqrt(Math.max(1,r*r*.85-q*q))+1.5,1.25,1.25,1.25,{seg:5,rings:3,to:2.2});}}}),
      deco:[[()=>{const m=new Mesh();tuft(m,0,0,7,8,lin('#4a6fae'),dice(3),5);return m;},.55],[()=>{const m=new Mesh();shroom(m,0,0,.62,cy);shroom(m,5,2.6,.42,cy);return m;},.075],[()=>{const m=new Mesh();shroom(m,0,0,.6,pk);shroom(m,-4.6,2,.42,pk);return m;},.06],
        [()=>{const m=new Mesh(),R=dice(5);stone(m,0,0,0,4.2,R,lin('#7a80c0'));stone(m,5.4,2,0,2.4,R,lin('#666cab'));return m;},.2],[()=>{const m=new Mesh();crystals(m,0,0,0,4,10,[cy],dice(7),.6);return m;},.035]],
      tree:[[()=>{const m=treeOf(dice(2),lin('#4a4470'),mul(g[0],.4),g);const R=dice(3);for(let k=0;k<16;k++){const a=R()*TAU,q=12+R()*22;m.set({mat:M.glatt,col:k%2?cy:pk,emi:.9}).blob(Math.cos(a)*q,Math.sin(a)*q*.8+6,58+R()*24,1.8,1.8,1.8,{seg:5,rings:3,to:2.2});}return m;},.42,34],[()=>{const m=new Mesh();shroom(m,0,0,4.2,lin('#7a4fe0'),.4);shroom(m,24,10,2.2,pk,.5);return m;},.2,30],[()=>{const m=new Mesh();crystals(m,0,0,0,7,44,[cy,lin('#6fb8ff')],dice(5),.45);return m;},.12,26],[()=>{const m=new Mesh(),R=dice(6);stone(m,0,0,0,19,R,lin('#5d63a4'));stone(m,16,9,0,10,R,lin('#53598f'));return m;},.26,25]]};},
  volcano(){
    const st=[lin('#8d8488'),lin('#625a5f')],g=[lin('#2f3416'),lin('#59642a'),lin('#9aa040')],hot=lin('#ff6a1a');
    const cols=(m,R,h,w=24)=>{m.set({mat:M.glatt,col:hot,emi:.55});m.box(-w+.8,-w+.8,0,w-.8,w-1.4,h-9,.5);const s=9.3;for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=-w+7.4+i*(2*w-14.8)/3+(j%2?1.6:-1.6),y=-w+7+j*(2*w-14)/3,z=h-R()*5;m.set({mat:M.stein,col:mul(mixc(st[0],st[1],R()),.85+R()*.3),ox:R()*180,oy:R()*180});m.prism(x,y,s,0,z,{n:6,a0:.52+R()*.12,bev:1.5,low:.6});}};
    return{h:18,wall:i=>{const R=dice(91+i*29),m=new Mesh();cols(m,R,19);return m;},
      bush:i=>bushOf(dice(43+i*79),lin('#1d1c0c'),g,{L:8.5,extra:(m,B,R)=>{for(let k=0;k<8;k++){const[x,y,z,r]=B[k%5],a=R()*TAU,q=r*(.3+R()*.5);m.set({mat:M.glatt,col:lin('#ff8a2a'),emi:.7,sway:.6}).blob(x+Math.cos(a)*q,y+Math.sin(a)*q,z*.72+Math.sqrt(Math.max(1,r*r*.85-q*q))+1.2,1.2,1.2,1.2,{seg:5,rings:3,to:2.2});}}}),
      deco:[[()=>{const m=new Mesh(),R=dice(5);stone(m,0,0,0,4.6,R,lin('#7a6a66'));stone(m,6,2,0,2.8,R,lin('#5f5250'));stone(m,-4,3,0,2,R,lin('#8a7a74'));return m;},.4],[()=>{const m=new Mesh(),R=dice(6);m.set({mat:M.stein,col:lin('#8d8488')});for(const[x,y,h]of[[0,0,9],[4,2,6],[-4,1.6,5]])m.prism(x,y,2.8,0,h*.6,{n:5,tip:h*.5,a0:R()*6,lean:[(R()-.5)*.5,0]});return m;},.12],
        [()=>{const m=new Mesh(),R=dice(8);stone(m,0,0,0,3.6,R,lin('#4a3c38'));m.set({mat:M.glatt,col:hot,emi:.9});m.box(-2.4,1.6,1,2,2.7,1.8,.3);return m;},.12],[()=>{const m=new Mesh();tuft(m,0,0,6,7,lin('#8a7a3a'),dice(3),4);return m;},.14]],
      tree:[[()=>{const m=new Mesh(),R=dice(2);for(const[x,y,r,h]of[[0,0,17,64],[-20,7,12,40],[18,9,13,46],[4,17,10,26]]){m.set({mat:M.stein,col:mul(st[1],.8+R()*.4),ox:R()*180,oy:R()*180});m.prism(x,y,r,0,h*.62,{n:6,tip:h*.4,a0:R()*6,lean:[(R()-.5)*.24,0],low:.55,R});}m.set({mat:M.glatt,col:hot,emi:.9});m.leaf(2,17.4,3,[.1,0,1],[1,0,0],34,1.5,[0,1,.2],hot,0);return m;},.42,32],
        [()=>{const m=new Mesh(),R=dice(7);stone(m,0,0,0,20,R,lin('#6b5c58'));stone(m,17,9,0,11,R,lin('#574a47'));m.set({mat:M.glatt,col:hot,emi:.85});m.leaf(-8,15,2,[.5,0,.8],[.8,0,-.5],16,1.4,[0,1,.2],hot,0);return m;},.34,26],
        [()=>{const m=new Mesh(),R=dice(4);m.set({mat:M.holz,col:lin('#5b4a42')});m.lathe(0,0,[[8,0],[5,9],[4,32],[2.4,56]],7,{bend:[.1,0]});for(const[a,z,l]of[[.4,24,26],[2.6,32,24],[5.4,40,18],[1.6,44,16]])for(let k=0;k<4;k++){const q=k/4;m.set({mat:M.holz,col:lin('#5b4a42')});m.blob(z*.1+Math.cos(a)*l*q,Math.sin(a)*l*q*.7,z+q*l*.8,2.6-q*1.6,2.6-q*1.6,l*.16,{seg:5,rings:3,to:3});}return m;},.24,26]]};}
};
/* Edelsteinmine: ein Loch mit violettem Schimmer, darum Steine und Kristalle. Man läuft darüber, deshalb bleibt alles flach */
function mineOf(R,st){
  const m=new Mesh(),li=lin('#8f4dff'),hell=lin('#d9a6ff');
  m.set({mat:M.fels,col:mul(st,.5)});m.lathe(0,0,[[33,.2],[31,3.6],[25,4.4],[21.5,1.2]],22);
  m.set({mat:M.glatt,col:lin('#1c1030')});m.lathe(0,0,[[23,1.1],[14,.7],[0,.5]],18);
  m.set({mat:M.glatt,col:li,emi:.42});m.lathe(0,0,[[12.5,.95],[6,1.2],[0,1.3]],12,{rib:.16});
  for(let i=0;i<11;i++){const a=i/11*TAU+R()*.25,q=30+R()*4;stone(m,Math.cos(a)*q,Math.sin(a)*q,0,5.4+R()*2.6,R,mul(st,.62+R()*.3));}
  for(let i=0;i<6;i++){const a=i/6*TAU+.42+R()*.3,q=25.5+R()*3;m.set({mat:M.glatt,col:mixc(li,hell,R()*.8),emi:.5});
    for(let k=0;k<3;k++){const b=a+(k-1)*.17,h=k===1?8.5:4.6;m.prism(Math.cos(b)*(q+(k===1?0:2.5)),Math.sin(b)*(q+(k===1?0:2.5)),k===1?3.3:2.2,1.5,1.5+h*.5,{n:5,tip:h*.6,a0:R()*6,lean:[Math.cos(b)*.45,Math.sin(b)*.45],R});}}
  return m;}
/* Pfosten eines Tors */
function postOf(){const m=new Mesh();m.set({mat:M.metall,col:lin('#f4f6ff'),metal:.15});m.lathe(0,0,[[7.4,0],[7.4,2.6],[5,4],[4.4,30],[5.6,32],[5.2,35.5],[2.6,38],[0,38.6]],14);return m;}
/* Alle Formen einer Welt, einmal gebaut und dann gemerkt. Liefert fertig gepackte Punktlisten */
const cache={},STEIN={meadow:lin('#b9b6c6'),desert:lin('#c99a5a'),snow:lin('#a9c6dc'),autumn:lin('#b5a78c'),night:lin('#8a8fd0'),volcano:lin('#9a8c88')};
AC.Shapes={M,Mesh,lin,dice,
  world(key,xmas){const id=key+(xmas?'x':'');if(cache[id])return cache[id];const w=WORLD[key](),P=m=>{const o=m.pack();if(m.blobs)o.blobs=m.blobs;return o;},n=w.n||5;
    return cache[id]={h:w.h,wall:Array.from({length:n},(_,i)=>P(w.wall(i))),glowWall:w.glowWall||[],bush:[0,1,2,3].map(i=>P(w.bush(i))),deco:w.deco.map(([f,k])=>({m:P(f()),k})),tree:w.tree.map(([f,k,r])=>({m:P(f()),k,r})),
      box:[0,1].map(i=>P(crate(dice(7+i*13),xmas))),keg:[P(barrel(dice(5)))],cactus:[P(cactusWall(dice(6)))],mine:[P(mineOf(dice(11),STEIN[key]))],post:[P(postOf())]};}};
})();
