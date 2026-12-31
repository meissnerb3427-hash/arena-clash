/* Arena Clash – 3D-Grafik (WebGL 2): Boden, Mauern, Büsche, Wasser, Licht und Nebel der sechs Welten.
   Sie zeichnet auf eine eigene Fläche (#gl) unter dem Spielbild (#game). Figuren, Geschosse, Balken und Texte malt weiter render.js darüber,
   deshalb bleiben sie scharf, auch wenn die Welt auf schwachen Geräten gröber gerechnet wird. Kann ein Gerät kein WebGL 2, bleibt alles wie bisher (2D).
   Ablauf je Bild: Lichter → Spiegelung (Wasser und Eis) → Welt (HDR) → Leuchten (Bloom) → Nebel (in Schichten durchleuchtet) → Farbstimmung.
   Formen kommen aus shapes.js, Oberflächen (Farbe, Relief, Rauheit) malt die Grafikkarte selbst, es gibt keine Bilddateien. */
(function(){
'use strict';
const AC=window.AC,T=AC.T,SH=AC.Shapes,lin=SH.lin,clamp=AC.clamp,TI=AC.TILE;
/* Blick: von Süden schräg auf die Welt. Der Boden (z=0) liegt genau dort, wo ihn auch render.js zeichnet, alles Höhere rückt nach oben (K) und wächst etwas (D = Augenhöhe) */
const K=.78,D=900,ZT=190,ZB=-70,RAND=4;
const DA=(-(1-ZT/D)-(1-ZB/D))/(ZT-ZB),DB=(1-ZB/D)-DA*ZB;
/* Wo ein Punkt in der Höhe z auf dem Bild erscheint, in Weltpunkten des Bodens */
const lift=(x,y,z,cam)=>{const w=1-z/D;return[cam.x+(x-cam.x)/w,cam.y+(y-cam.y-K*z)/w];};

/* ================= Shader ================= */
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\n';
const VQ='out vec2 vU;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);vU=p;gl_Position=vec4(p*2.-1.,0,1);}';
const PROJ=`uniform vec4 uCam,uPro;uniform vec2 uDep;
vec4 proj(vec3 p){float w=1.-p.z/uPro.y;vec2 d=p.xy-uCam.xy;d.y-=uPro.x*p.z;return vec4(d.x*uCam.z+uPro.z*w,-d.y*uCam.w+uPro.w*w,uDep.x*p.z+uDep.y,w);}
`;
/* Rauschen, das sich nahtlos wiederholt */
const NOI=`uint uh(uvec2 q){q*=uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return n;}
vec2 h2(vec2 p){uint n=uh(uvec2(ivec2(floor(p+.5))+ivec2(4096)));return vec2(n&65535u,n>>16)/65535.;}
float gn(vec2 p,vec2 per){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);vec2 a=h2(mod(i,per))*2.-1.,b=h2(mod(i+vec2(1,0),per))*2.-1.,c=h2(mod(i+vec2(0,1),per))*2.-1.,d=h2(mod(i+1.,per))*2.-1.;
return mix(mix(dot(a,f),dot(b,f-vec2(1,0)),u.x),mix(dot(c,f-vec2(0,1)),dot(d,f-1.),u.x),u.y);}
float fbm(vec2 p,vec2 per,int n){float a=.6,s=0.;for(int i=0;i<n;i++){s+=a*gn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
vec4 vor(vec2 p,vec2 per){vec2 i=floor(p),f=p-i,id=vec2(0);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),h=h2(mod(i+o,per)+31.),r=o+h*.8+.1-f;float d=dot(r,r);if(d<a){b=a;a=d;id=mod(i+o,per);}else if(d<b)b=d;}return vec4(sqrt(a),sqrt(b),id);}
`;
/* Oberflächen malen, erster Durchgang: Farbe, Höhe, Rauheit, Schatten in den Ritzen. uK = Sorte, uC0 bis uC2 = Farben von dunkel nach hell */
const F_MAT=NOI+`in vec2 vU;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;uniform int uK;uniform vec3 uC0,uC1,uC2;
vec3 rampe(float k){k=clamp(k,0.,1.);return k<.5?mix(uC0,uC1,k*2.):mix(uC1,uC2,k*2.-1.);}
/* Halme (art 0) oder Blätter (art 1), übereinander gestreut */
vec4 streu(vec2 u,float n,float l,float w,int art,float saat){vec2 p=u*n,i=floor(p);vec4 b=vec4(0);
 for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 c=i+vec2(x,y),k=mod(c,n)+saat,h=h2(k),g=h2(k+97.),d=p-c-h;float a=art==0?-1.5708+(g.x-.5)*2.4:g.x*6.2832,s=sin(a),q=cos(a),L=l*(.65+g.y*.6);d=vec2(d.x*q+d.y*s,-d.x*s+d.y*q);
  float t=d.x/L;if(t<0.||t>1.)continue;float W=art==0?w*(1.-t*.8):w*sin(3.1416*pow(t,.8)),e=1.-abs(d.y+(art==0?sin(t*2.)*.12*(g.y-.5):0.))/W;if(e<=0.)continue;
  float z=(.25+.75*h.x)*(art==0?.45+.55*t:.7+.3*e);if(z>b.x)b=vec4(z,t,min(e*2.,1.),g.y);}return b;}
void main(){vec2 u=vU;vec3 c=uC1;float h=.5,r=.8,a=1.;
 if(uK==0){float m=fbm(u*5.,vec2(5),4);h=.1;c=rampe(.12+m*.3);for(int l=0;l<3;l++){float n=l==0?26.:l==1?36.:48.;vec4 s=streu(u,n,1.7,.17,0,float(l)*13.);float z=s.x*(.72+.14*float(l));if(z>h){h=z;c=rampe(.16+.62*s.y*(.55+.45*s.x)+m*.4+(s.w-.5)*.22);}}a=mix(.5,1.,smoothstep(.1,.6,h));r=.78-.12*h;}
 else if(uK==1){float m=fbm(u*6.,vec2(6),5);vec4 v=vor(u*18.,vec2(18)),w=vor(u*42.+.5,vec2(42));float s=smoothstep(.42,.12,v.x)*step(.62,h2(v.zw).x),g=smoothstep(.4,.1,w.x)*step(.5,h2(w.zw).y);h=.35+m*.45+s*.4+g*.14;c=rampe(.42+m*.9+s*.35+g*.2);r=.92-.25*s;a=1.-.25*smoothstep(.0,.3,.35-h);}
 else if(uK==2){float m=fbm(u*8.,vec2(8),5),f=fbm(u*40.,vec2(40),3);vec4 v=vor(u*vec2(5,5)+vec2(gn(u*12.,vec2(12)),gn(u*12.+5.,vec2(12)))*.35,vec2(5));float k=smoothstep(.0,.035,v.y-v.x),p=smoothstep(.16,.02,vor(u*30.,vec2(30)).x);k=mix(1.,k,step(.45,h2(v.zw).x));
  h=.6+m*.5+f*.28-p*.22-(1.-k)*.45;c=rampe(.52+m*.75+f*.35-p*.3)*mix(.62,1.,k);r=.78+f*.2;a=mix(.6,1.,k)*(1.-p*.3);}
 else if(uK==3){float m=fbm(u*7.,vec2(7),4);vec4 s=streu(u,44.,1.1,.2,0,5.);h=.4+m*.5+s.x*.35;c=rampe(.35+m*.8+s.x*.35);r=.95;a=.75+.25*s.x;}
 else if(uK==4){float w=gn(u*vec2(4,2),vec2(4,2))*.9,g=fbm(vec2(u.x*22.+w*5.,u.y*2.),vec2(22,2),4),f=gn(vec2(u.x*90.+w*9.,u.y*5.),vec2(90,5)),q=sin((u.x*9.+w*1.6+g*.5)*6.2832);h=.55+g*.35+f*.25+q*.07;c=rampe(.5+q*.2+g*.6+f*.35);r=.68+f*.25;a=.85+.15*smoothstep(.3,.6,h);}
 else if(uK==5){float s=gn(vec2(u.x*6.,u.y*120.),vec2(6,120)),k=fbm(u*9.,vec2(9),4),z=smoothstep(.985,1.,1.-abs(gn(u*vec2(14,5),vec2(14,5))));h=.6+s*.12-z*.25;c=rampe(.55+s*.4+k*.4);r=.36+s*.18+max(k,0.)*.5;}
 else if(uK==6){float m=fbm(u*10.,vec2(10),3);h=.5+m*.16;c=rampe(.5+m*.35);r=.5+m*.12;}
 else if(uK==7){float m=fbm(u*5.,vec2(5),5),q=1.-abs(fbm(u*9.+3.,vec2(9),4))*2.6;vec4 v=vor(u*6.+m*.8,vec2(6));float k=smoothstep(0.,.09,v.y-v.x);h=.35+m*.6+q*.22-(1.-k)*.3;c=rampe(.35+m*.8+q*.25)*mix(.7,1.,k);r=.86;a=mix(.65,1.,k);}
 else if(uK==8){float w=fbm(u*4.,vec2(4),4),s=sin((u.y*15.+w*2.4+sin(u.x*12.566)*.22)*6.2832),f=fbm(u*70.,vec2(70),2);s=s*.5+.5;h=.35+s*.32+w*.35+f*.14;c=rampe(.36+s*.26+w*.5+f*.45);r=.88+f*.15;a=.86+.14*s;}
 else if(uK==9){float w=fbm(u*4.,vec2(4),4),f=fbm(u*24.,vec2(24),3),g=step(.93,h2(floor(u*256.)).x);h=.5+w*.7+f*.25;c=rampe(.55+w*.8+f*.35);r=mix(.62+f*.2,.2,g);a=.9+.1*smoothstep(.3,.6,h);}
 else if(uK==10){h=.12;c=rampe(.1);for(int l=0;l<3;l++){float n=l==0?9.:l==1?11.:14.;vec4 s=streu(u,n,1.05,.3,1,40.+float(l)*21.);float z=s.x*(.7+.15*float(l));if(z>h){h=z;float q=s.w;c=(q<.34?uC0:q<.68?uC1:uC2)*(.72+.45*s.z)*(1.-.3*smoothstep(.16,.0,abs(1.-s.z)));}}a=mix(.45,1.,smoothstep(.1,.5,h));r=.75;}
 else if(uK==11){vec2 q=u*7.+vec2(gn(u*9.,vec2(9)),gn(u*9.+3.,vec2(9)))*.45;vec4 v=vor(q,vec2(7));float e=v.y-v.x,k=smoothstep(.03,.16,e),m=fbm(u*16.,vec2(16),4),i=h2(v.zw).x;h=mix(.12,.62+i*.16+m*.22,k);c=mix(uC0,rampe(.45+i*.4+m*.6),k);r=mix(.95,.72,k);a=mix(.5,1.,k);}
 else if(uK==12){vec2 q=u*5.+vec2(fbm(u*6.,vec2(6),3),fbm(u*6.+7.,vec2(6),3))*.9;vec4 v=vor(q,vec2(5));float e=v.y-v.x,k=smoothstep(.0,.13,e),m=fbm(u*20.,vec2(20),4);h=mix(.0,.55+m*.4+h2(v.zw).y*.15,k);c=mix(uC0,rampe(.4+m*.9+h2(v.zw).x*.3),k);r=.82;a=mix(.6,1.,k);}
 else if(uK==13){vec4 v=vor(u*9.+vec2(gn(u*20.,vec2(20)),gn(u*20.+9.,vec2(20)))*.25,vec2(9));float e=v.y-v.x,k=smoothstep(.0,.07,e),m=fbm(u*12.,vec2(12),4);h=mix(.1,.6+m*.3-e*.12,k);c=mix(uC0*.7,rampe(.5+m*.6+h2(v.zw).x*.25),k);r=.9;a=mix(.55,1.,k);}
 o0=vec4(max(c,0.)/1.6,clamp(h,0.,1.));o1=vec4(clamp(r,.08,1.),clamp(a,0.,1.),0,1);}`;
/* zweiter Durchgang: aus der Höhe wird das Relief (Normalen) */
const F_NRM=`in vec2 vU;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;uniform sampler2D uA,uB;uniform float uS;
float h(ivec2 p,ivec2 s){return texelFetch(uA,(p+s)%s,0).a;}
void main(){ivec2 s=textureSize(uA,0),p=ivec2(vU*vec2(s));vec4 a=texelFetch(uA,p,0),b=texelFetch(uB,p,0);
 vec2 d=vec2(h(p-ivec2(1,0),s)-h(p+ivec2(1,0),s),h(p-ivec2(0,1),s)-h(p+ivec2(0,1),s))+.5*vec2(h(p-ivec2(2,0),s)-h(p+ivec2(2,0),s),h(p-ivec2(0,2),s)-h(p+ivec2(0,2),s));
 vec3 n=normalize(vec3(d*uS*float(s.x)/256.,1.));o0=a;o1=vec4(n.xy*.5+.5,b.xy);}`;
/* Rauschen für Wolken, Nebel und Flecken im Boden (x, y grob, z Zellen, w Körnchen) */
const F_NOISE=NOI+'in vec2 vU;out vec4 o;void main(){vec4 v=vor(vU*8.,vec2(8));o=vec4(fbm(vU*4.,vec2(4),6)*.95+.5,fbm(vU*7.+3.3,vec2(7),5)*.95+.5,v.y-v.x,h2(floor(vU*256.)).x);}';
/* Wellen: x, y Neigung · z Lichtnetz (und Risse in der Lavakruste) · w Schaum */
const F_WAVE=NOI+`in vec2 vU;out vec4 o;float w(vec2 u){return fbm(u*6.,vec2(6),5)+.35*gn(u*14.+2.,vec2(14));}
void main(){float e=1./256.;vec2 u=vU;vec2 n=vec2(w(u-vec2(e,0))-w(u+vec2(e,0)),w(u-vec2(0,e))-w(u+vec2(0,e)))*9.;vec2 q=vec2(gn(u*5.,vec2(5)),gn(u*5.+9.,vec2(5)))*.9;vec4 v=vor(u*6.+q,vec2(6));float s=fbm(u*10.,vec2(10),4);vec4 b=vor(u*22.+q*2.,vec2(22));
 o=vec4(clamp(n*.5+.5,0.,1.),pow(clamp(1.-(v.y-v.x)*1.7,0.,1.),3.),clamp(.5+s*.8+(.35-b.x)*.6,0.,1.));}`;

/* Licht: Sonne mit Schatten, Himmel, Aufhellung von vorn, Lichter der Umgebung. Rauheit und Metall nach dem üblichen PBR-Modell (GGX) */
const LICHT=`uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uFill,uZen,uHor,uClo;uniform float uTime,uNs,uShS;uniform vec2 uPx;uniform vec4 uShB;
uniform sampler2DArray uAlb,uNrm;uniform sampler2D uNoise,uLight,uMirT;uniform sampler2DShadow uShadow;
float schatten(vec3 p){vec2 q=(p.xy-uSun.xy/uSun.z*p.z-uShB.xy)*uShB.zw;vec2 w=abs(q-.5);if(max(w.x,w.y)>.498)return 1.;float r=1.-(p.z+30.)/220.-.009;vec2 e=vec2(uShS,-uShS);
return .25*(texture(uShadow,vec3(q+e.xx,r))+texture(uShadow,vec3(q+e.xy,r))+texture(uShadow,vec3(q+e.yx,r))+texture(uShadow,vec3(q+e.yy,r)));}
vec3 himmel(vec3 R,vec2 p){float k=clamp(R.z,0.,1.);vec3 c=mix(uHor,uZen,sqrt(k));float w=texture(uNoise,R.xy/(R.z+.4)*.17+p*.00035+uTime*vec2(.0042,.0016)).x;return mix(c,uClo,smoothstep(.5,.74,w)*.8*k);}
vec3 licht(vec3 N,vec3 V,vec3 al,float ro,float me,float ao,float sh,vec3 pl,float blatt,vec3 um){
 float nv=max(dot(N,V),.03),nl=dot(N,uSun),n0=max(nl,0.);vec3 F0=mix(vec3(.04),al,me),df=al*(1.-me),H=normalize(uSun+V);
 float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=ro*ro,a2=a*a,q=nh*nh*(a2-1.)+1.,k=(ro+1.)*(ro+1.)*.125,g=min(a2/(q*q)/(4.*(nv*(1.-k)+k)*(n0*(1.-k)+k)),24.);
 vec3 c=(df*mix(n0,clamp(nl*.62+.38,0.,1.),blatt)+g*(F0+(1.-F0)*pow(1.-vh,5.))*n0)*uSunC*sh;
 c+=df*(mix(uGnd,uSky,N.z*.5+.5)+uFill*max(dot(N,vec3(.33,.84,.43)),0.))*ao+(df*(.6+.4*N.z)+F0*.4)*pl;
 return c+um*(F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.))*ao*(1.-ro*.65);}
`;
/* Alles mit Form: Mauern, Kisten, Büsche, Bäume … Ein Aufruf zeichnet viele Stück davon (iPos: Ort, Drehung, Größe · iVar: Zufall, Glut, Deckkraft) */
const V_FORM=PROJ+`in vec3 aPos;in vec3 aNor;in vec2 aUv;in vec4 aCol;in vec4 aMat;in vec4 iPos;in vec4 iVar;
uniform float uTime,uWind,uMir,uFade;uniform vec4 uPush[6];out vec3 vPos,vNor,vCol;out vec2 vUv;flat out vec4 vMat;invariant gl_Position;
void main(){float s=abs(iPos.w),c=cos(iPos.z),d=sin(iPos.z);vec3 p=aPos*s,n=aNor;if(iPos.w<0.){p.x=-p.x;n.x=-n.x;}mat2 m=mat2(c,d,-d,c);p.xy=m*p.xy+iPos.xy;n.xy=m*n.xy;
 float w=aMat.y;if(w>0.){float q=uTime*1.35+iPos.x*.016+iPos.y*.011,h=min(p.z,46.)*.06*w;p.xy+=vec2(sin(q)+.5*sin(q*2.7+p.x*.07),.45*cos(q*1.4+p.y*.05))*h*uWind;
  for(int i=0;i<6;i++){vec2 e=p.xy-uPush[i].xy;float l=dot(e,e);if(l<uPush[i].z)p.xy+=e*inversesqrt(l+1.)*(1.-l/uPush[i].z)*h*uPush[i].w;}}
 vPos=p;vNor=n;vUv=aUv;vCol=aCol.rgb*aCol.rgb*2.*(.9+.2*iVar.x);vMat=vec4(aMat.x*255.,w>0.?1.:0.,aMat.z,aMat.w*(1.+iVar.y));
 if(uMir>-900.)p.z=2.*uMir-p.z;gl_Position=proj(p);if(uFade<.5&&iVar.z<.985)gl_Position=vec4(0,0,-9,1);}`;
const F_FORM=LICHT+`in vec3 vPos,vNor,vCol;in vec2 vUv;flat in vec4 vMat;out vec4 o;uniform float uEmi;
void main(){vec3 N=normalize(vNor);vec4 a=texture(uAlb,vec3(vUv,vMat.x));vec3 al=a.rgb*1.6*vCol;float fu=mix(.5,1.,smoothstep(-2.,15.,vPos.z)),pu=.88+.12*sin(uTime*2.1+vPos.x*.03+vPos.y*.05);
#ifdef MIR
 o=vec4(al*(uSunC*max(dot(N,uSun),0.)*.75+mix(uGnd,uSky,N.z*.5+.5)*fu)+vCol*vMat.w*uEmi*pu,1);
#else
 vec3 V=normalize(uEye-vPos),X=dFdx(vPos),Y=dFdy(vPos);vec4 m=texture(uNrm,vec3(vUv,vMat.x));vec2 ux=dFdx(vUv),uy=dFdy(vUv);vec3 p=cross(Y,N),q=cross(N,X),t=p*ux.x+q*uy.x,b=p*ux.y+q*uy.y;float iv=inversesqrt(max(dot(t,t),dot(b,b))+1e-14);vec2 r=(m.xy*2.-1.)*uNs;
 N=normalize((t*r.x+b*r.y)*iv+N);vec4 l=texture(uLight,gl_FragCoord.xy*uPx);float sh=schatten(vPos+N*1.6);
 vec3 R=reflect(-V,N);o=vec4(licht(N,V,al,m.z,vMat.z,m.w*fu,sh,l.rgb,vMat.y,himmel(R,vPos.xy))+vCol*vMat.w*uEmi*pu,vPos.z);
#endif
}`;
/* Schattenkarte: die Welt aus Sicht der Sonne. Gespeichert wird nur, was am höchsten liegt */
const V_SCHATTEN=`in vec3 aPos;in vec4 iPos;uniform vec3 uSun;uniform vec4 uShB;void main(){float s=abs(iPos.w),c=cos(iPos.z),d=sin(iPos.z);vec3 p=aPos*s;if(iPos.w<0.)p.x=-p.x;p.xy=mat2(c,d,-d,c)*p.xy+iPos.xy;
gl_Position=vec4((p.xy-uSun.xy/uSun.z*p.z-uShB.xy)*uShB.zw*2.-1.,1.-2.*(p.z+30.)/220.,1);}`;
/* Boden mit Wasser, Lava und Eis */
const V_BODEN=PROJ+'out vec2 vP;uniform vec4 uView;void main(){vec2 p=mix(uView.xy,uView.zw,vec2(gl_VertexID&1,gl_VertexID>>1));vP=p;gl_Position=proj(vec3(p,0));}';
const F_BODEN=LICHT+`in vec2 vP;out vec4 o;uniform sampler2D uTile,uDecal,uWave;uniform vec4 uMap,uBod;uniform vec2 uTs;uniform vec3 uWa,uWb,uFoam,uHot;uniform float uLava,uMirOn,uDecOn,uCrack,uWl,uEmi;
/* Felder weich verbunden: x Wasser, y Eis, z Mauern, w Büsche. q: wie eckig die Ufer sind */
vec4 feld(vec2 p,float q){vec2 a=p/48.+4.-.5,i=floor(a),f=clamp((a-i-.5)*q+.5,0.,1.);return texture(uTile,(i+.5+f)/uTs);}
float tief(vec2 p){float n=texture(uNoise,p*.0056).x-.5;return 9.*smoothstep(.34,.62,feld(p,2.).x+n*.2)+9.*smoothstep(.55,1.05,feld(p,1.).x+n*.22);}
void boden(vec2 p,out vec3 al,out vec3 N,out float ro,out float ao,out float hg){vec4 n=texture(uNoise,p*.00117),k=texture(uNoise,p*.0043+.37);vec2 ua=p*uBod.y,ub=p*uBod.z;
 vec4 a=texture(uAlb,vec3(ua,0)),b=texture(uAlb,vec3(ub,1));float m=smoothstep(-.05,.07,n.x*.68+k.x*.32-uBod.x+(b.a-a.a)*.13);
 al=mix(a.rgb,b.rgb,m)*1.6*(.84+.32*k.y);vec4 q=mix(texture(uNrm,vec3(ua,0)),texture(uNrm,vec3(ub,1)),m);N=normalize(vec3((q.xy*2.-1.)*uNs,1));ro=q.z;ao=q.w;hg=mix(1.,b.a,m);}
void main(){vec2 P=vP,Q=vP,st=(P-uEye.xy)/uEye.z,uv=gl_FragCoord.xy*uPx;vec3 V=normalize(vec3(-st,1));vec4 t=feld(P,1.);float z=0.,dep=0.,ufer=0.;bool wa=false;
 if(t.x>.01){float b=tief(P);if(b>.05){float h0=0.,g0=b;wa=true;for(int i=1;i<6;i++){float h=uWl*float(i)/5.,g=tief(P+st*h)-h;if(g<=0.){z=-mix(h0,h,g0/(g0-g));wa=false;break;}h0=h;g0=g;}
  if(wa)z=-uWl;Q=P-st*z;dep=tief(Q)-uWl;ufer=1.;}}
 vec4 lm=texture(uLight,uv);float sh=schatten(vec3(Q,z))*(1.-clamp(lm.a,0.,.62));vec3 c,al,N;float ro,ao,hg;
 vec2 od=max(-P,P-uMap.xy);float ou=max(od.x,od.y);
 if(wa&&uLava>.5){vec2 f=texture(uWave,Q*.0021+uTime*.0032).xy-.5;float r=texture(uWave,Q*.0052+f*.5+uTime*vec2(.0036,.0021)).z,n=texture(uNoise,Q*.0049+f*.35-uTime*.0045).x,k=smoothstep(.12,.95,r*.75+(n-.42)*1.25+.55*smoothstep(2.6,0.,dep));
  vec2 w=texture(uWave,Q*.011).xy*2.-1.;N=normalize(vec3(w*.8,1));vec3 kr=licht(N,V,vec3(.035,.026,.024),.6,0.,1.,sh,vec3(0),0.,himmel(reflect(-V,N),Q));
  c=mix(kr+uHot*.10,mix(uHot*.8,uHot*vec3(1.7,2.6,2.8),smoothstep(.55,1.,k)),k)*(1.+.12*sin(uTime*1.3+Q.x*.02+Q.y*.013));}
 else if(wa){vec2 a=texture(uWave,Q*.0068+uTime*vec2(.019,.011)).xy,b=texture(uWave,Q*.0117-uTime*vec2(.015,-.021)).xy;N=normalize(vec3((a+b-1.)*.62,1));
  float ca=texture(uWave,Q*.0088+N.xy*.05+uTime*.009).z*texture(uWave,Q*.0067-uTime*.012).z,k=clamp(dep/11.,0.,1.);vec3 Nb;boden(Q+N.xy*8.,al,Nb,ro,ao,hg);
  vec3 li=uSunC*.5*(.4+.6*sh)+uSky*.75+lm.rgb,gr=al*uWa*1.5*(li+uSunC*ca*2.6*sh);c=mix(gr,mix(uWa,uWb,k*k)*li*.95,.3+.62*k)+uWa*uSunC*ca*.75*sh*(1.-k*.5);
  vec3 rf=himmel(reflect(-V,N),Q);if(uMirOn>.5){vec4 m=texture(uMirT,uv+N.xy*vec2(.014,.018));rf=mix(rf,m.rgb,m.a);}
  c=mix(c,rf,.2+.8*pow(1.-max(dot(N,V),0.),2.6));vec3 H=normalize(uSun+V);vec2 g2=texture(uWave,Q*.031+uTime*vec2(-.02,.027)).xy*2.-1.;c+=uSunC*pow(max(dot(normalize(vec3(N.xy*.62+g2*.3,1)),H),0.),260.)*.5*sh;
  float sc=texture(uWave,Q*.0165+N.xy*.03+uTime*vec2(.006,-.004)).w,e=1.-smoothstep(0.,3.6,dep+.8*sin(uTime*1.15+Q.x*.03+Q.y*.021)),fo=smoothstep(.6,.95,e*.7+sc*.42);c=mix(c,uFoam*li*.9,fo*.8);}
 else{boden(Q,al,N,ro,ao,hg);float inn=step(ou,0.);vec2 kf=floor(P/48.);al*=1.+(mod(kf.x+kf.y,2.)-.5)*uBod.w*inn;vec3 um=himmel(reflect(-V,N),Q);vec3 gl=vec3(0);
  if(uDecOn>.5&&inn>.5){vec4 d=texture(uDecal,P/uMap.xy);al=pow(mix(pow(al,vec3(.4545)),d.rgb/max(d.a,.004),d.a*.85),vec3(2.2));ro=mix(ro,.6,d.a);}
  if(ufer>.5){vec2 g=vec2(tief(Q+vec2(2,0))-tief(Q-vec2(2,0)),tief(Q+vec2(0,2))-tief(Q-vec2(0,2)))*.25;N=normalize(vec3(N.xy+g*1.2,1));al*=mix(.86,.5,smoothstep(0.,-uWl,z));ro=mix(ro,.32,smoothstep(-uWl*.45,-uWl,z)*(1.-uLava));if(uLava>.5)gl=uHot*.55*smoothstep(-1.,-uWl,z);}
  else if(t.y>.02){float n=texture(uNoise,P*.0071).x-.5,ic=feld(P,2.4).y+n*.1,g=smoothstep(.47,.5,ic),r=smoothstep(.26,.4,ic)*(1.-g);al=mix(al,vec3(.88,.93,.97),r*.8);
   if(g>0.){vec2 q=P+st*7.;float ri=texture(uWave,q*.0052).z,ti=texture(uNoise,q*.0036).x,kr=smoothstep(.72,.8,texture(uNoise,vec2(P.x*.011+P.y*.0021,P.y*.052)).x);vec3 ie=mix(vec3(.06,.34,.54),vec3(.34,.72,.88),clamp(ti*.9+ri*.6-.1,0.,1.));vec2 w=texture(uWave,P*.005).xy*2.-1.;vec3 Ni=normalize(vec3(w*.05,1));
    al=mix(al,ie*(1.+kr*.35),g);N=normalize(mix(N,Ni,g));ro=mix(ro,.1+kr*.35+ti*.12,g);ao=mix(ao,1.,g);vec3 rf=himmel(reflect(-V,N),Q);if(uMirOn>.5){vec4 m=texture(uMirT,uv+w*.0035);rf=mix(rf,m.rgb,m.a*.95);}um=mix(um,rf,g);gl+=rf*g*(.1+.45*pow(1.-max(dot(N,V),0.),2.));}}
  ao*=(1.-.6*smoothstep(.04,.6,t.z)*(1.-t.x))*(1.-.45*t.w);sh*=1.-.25*t.w;if(ou>0.)al*=mix(1.,.62,smoothstep(0.,160.,ou));
  if(uCrack>0.){float q=smoothstep(.17,.03,hg)*uCrack*(.55+.45*sin(uTime*.9+P.x*.011+P.y*.017));gl+=uHot*q;}
  c=licht(N,V,al,ro,0.,ao,sh,lm.rgb,0.,um)+gl;}
 o=vec4(c,z);}`;
/* Lichter: einmal als Schein auf Boden und Mauern (kleine Fläche), einmal als leuchtender Kern im Bild. art 1: Schatten einer Figur */
const V_SCHEIN=PROJ+'in vec4 iPos;in vec4 iVar;out vec2 vQ;flat out vec4 vC;uniform float uKern;uniform vec2 uSv;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=q;vC=iVar;vec2 p=q*iPos.w;if(iVar.w<0.&&uKern<.5){p=vec2(p.x,p.y*.52);p+=uSv*(p.x*uSv.x+p.y*uSv.y>0.?.9:.0)*iPos.w*.5;}gl_Position=proj(vec3(iPos.xy+p,uKern>.5?iPos.z:0.));}';
const F_SCHEIN='in vec2 vQ;flat in vec4 vC;out vec4 o;uniform float uKern;void main(){float d=dot(vQ,vQ);if(d>1.)discard;float f=1.-d;if(uKern>.5){f*=f;o=vec4(vC.rgb*(f*f*.8+f*.1),0);}else if(vC.w<0.)o=vec4(0,0,0,-vC.w*smoothstep(0.,.75,f));else o=vec4(vC.rgb*f*f,0);}';
/* Was in der Luft schwebt: Pollen, Staub, Schneeflocken, Blätter, Glühwürmchen, Funken */
const V_STAUB=PROJ+`uniform vec4 uBox,uVel;uniform float uTime,uPs;uniform int uArt;out float vA;out vec2 vR;
void main(){float i=float(gl_VertexID)+1.;vec4 r=fract(sin(vec4(i*12.9898,i*78.233,i*37.719,i*93.989))*43758.5453);vec2 s=uBox.xy,w=r.xy*s+uVel.xy*uTime*(.55+.9*r.z);w+=vec2(sin(uTime*(.5+r.w)+i),cos(uTime*(.4+r.z)+i*1.7))*uVel.w;
 vec2 p=uCam.xy+s*(fract((w-uCam.xy)/s)-.5);float k=fract(r.w+uTime*abs(uVel.z)*(.6+.8*r.x)),z=(uVel.z<0.?1.-k:k)*uBox.w;vA=smoothstep(0.,.12,k)*smoothstep(1.,.8,k);if(uArt==4)vA*=pow(max(0.,sin(uTime*(.8+r.x)+i*2.)),2.);vR=vec2(r.z*6.28+uTime*(r.x-.5)*3.,r.y);gl_Position=proj(vec3(p,z));gl_PointSize=uPs*(.55+.9*r.z)*(uArt==2?1.7:1.);}`;
const F_STAUB='in float vA;in vec2 vR;out vec4 o;uniform int uArt;uniform vec3 uCol,uCol2;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(uArt==2){float s=sin(vR.x),c=cos(vR.x);q=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);q.y*=2.1+abs(sin(vR.x*.7))*2.;d=dot(q,q);}if(d>1.)discard;float a=vA*(uArt==2?smoothstep(1.,.85,d):(1.-d)*(1.-d));vec3 c=mix(uCol,uCol2,step(.5,vR.y));o=uArt==0||uArt>=3?vec4(c*a,0):vec4(c*a,a);}';
/* Leuchten: helle Stellen heraussuchen, stufenweise verkleinern, weich wieder vergrößern */
const F_HELL='in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uE;uniform float uThr;void main(){vec3 c=vec3(0);float w=0.;for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;vec3 a=min(texture(uA,vU+q*uE).rgb,vec3(24));float g=1./(1.+max(a.r,max(a.g,a.b))*.35);c+=a*g;w+=g;}c/=w;float m=max(c.r,max(c.g,c.b)),k=clamp(m-uThr+.4,0.,.8);k=max(k*k/1.6,m-uThr)/max(m,1e-4);o=vec4(c*max(k,0.),1);}';
const F_AB='in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uE;void main(){vec3 c=texture(uA,vU).rgb*4.;for(int i=0;i<4;i++)c+=texture(uA,vU+(vec2(i&1,i>>1)*2.-1.)*uE).rgb;o=vec4(c/8.,1);}';
const F_AUF='in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uE;uniform float uM;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;c+=texture(uA,vU+q*uE).rgb*2.;c+=texture(uA,vU+(i<2?vec2(q.x*2.,0):vec2(0,q.x*2.))*uE).rgb;}o=vec4(c/12.*uM,1);}';
/* Nebel: Der Blick geht in Schichten durch die Luft. Jede Schicht hat eigene Schwaden, bekommt Sonne oder Schatten ab und nimmt das Licht von Lava, Kristallen und Schüssen an */
const F_NEBEL=PROJ+LICHT+`in vec2 vU;out vec4 o;uniform sampler2D uScene;uniform vec4 uFog,uGas,uMap;uniform vec3 uFogC,uGasC;uniform vec2 uFw;
void main(){float zs=texture(uScene,vU).a;vec2 n=vU*2.-1.,G=uCam.xy+vec2((n.x-uPro.z)/uCam.z,-(n.y-uPro.w)/uCam.w),st=(G-uEye.xy)/uEye.z;vec3 L=texture(uLight,vU).rgb;
 float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),Tr=1.,top=uFog.z,dz=(top-clamp(zs,-8.,top-1.))/float(SCHICHT);vec3 A=vec3(0);
 for(int i=0;i<SCHICHT;i++){float z=top-(float(i)+j)*dz;vec2 p=G-st*z;float q=texture(uNoise,p*.00165+uTime*uFw+z*.0023).x*.62+texture(uNoise,p*.0041-uTime*uFw*1.6-z*.0031).y*.38,d=uFog.x*smoothstep(.34,.8,q)*exp(-max(z,0.)/uFog.y);
  vec2 od=max(-p,p-uMap.xy);float ou=max(od.x,od.y);d+=uFog.w*smoothstep(0.,240.,ou)*(.45+q);vec3 C=uFogC;
  if(uGas.z<9e3){vec2 g=abs(p-uGas.xy)-uGas.z;float e=smoothstep(-4.,56.,max(g.x,g.y));d+=e*uGas.w*(.25+1.5*smoothstep(.3,.75,q))*exp(-max(z,0.)/52.);C=mix(C,uGasC,e);}
  float a=1.-exp(-d*dz*.012);A+=Tr*a*(C*(uSunC*(.1+.42*schatten(vec3(p,max(z,0.))))+uSky*.55)+L*.55);Tr*=1.-a;}
 o=vec4(A,Tr);}`;
/* Zum Schluss: alles zusammensetzen, Belichtung, Farbstimmung der Welt, dunkler Rand. low: wenig Leben, die Welt wird blass */
const F_ENDE=`in vec2 vU;out vec4 o;uniform sampler2D uScene,uFogT,uBloom,uNoise;uniform vec2 uE;uniform float uBl,uExp,uSat,uCon,uVig,uLow,uAa,uFogOn;uniform vec3 uLift,uGam,uGain,uTint;
vec3 ton(vec3 x){x*=uExp;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float he(vec3 c){c*=uExp;return sqrt(dot(c/(1.+c),vec3(.3,.59,.11)));}
void main(){vec3 c=texture(uScene,vU).rgb;
 if(uAa>.5){float m=he(c),a=he(texture(uScene,vU+vec2(-uE.x,-uE.y)).rgb),b=he(texture(uScene,vU+vec2(uE.x,-uE.y)).rgb),d=he(texture(uScene,vU+vec2(-uE.x,uE.y)).rgb),e=he(texture(uScene,vU+uE).rgb),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
  if(hi-lo>.045){vec2 r=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float q=max((a+b+d+e)*.03,.008);r=clamp(r/(min(abs(r.x),abs(r.y))+q),-7.,7.)*uE;vec3 A=.5*(texture(uScene,vU-r*.1667).rgb+texture(uScene,vU+r*.1667).rgb),B=A*.5+.25*(texture(uScene,vU-r*.5).rgb+texture(uScene,vU+r*.5).rgb);float l=he(B);c=l<lo||l>hi?A:B;}}
 if(uFogOn>.5){vec4 f=texture(uFogT,vU);c=c*f.a+f.rgb;}c+=texture(uBloom,vU).rgb*uBl;vec2 q=(vU-.5)*vec2(1.9,1.75);c*=1.-uVig*smoothstep(.35,1.7,dot(q,q));
 c=ton(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat*(1.-.7*uLow));c=clamp((c-.42)*uCon+.42,0.,1.);c=pow(c,uGam)*uGain+uLift*(1.-c);c=mix(c,c*uTint*1.25,uLow*.45);
 c=pow(max(c,0.),vec3(.4545));c+=(texture(uNoise,gl_FragCoord.xy/256.).w-.5)/200.;o=vec4(c,1);}`;

/* ================= Aussehen der sechs Welten =================
   sun: Richtung zur Sonne [x,y,z] · sc, sky, gnd, fill: Farbe und Stärke von Sonne, Himmel, Licht vom Boden, Aufhellung · zen, hor, clo: Himmel im Spiegelbild
   A, B: Bodensorten [Sorte, dunkel, mittel, hell] · bod: [ab wann B, Größe A, Größe B, Schachbrett] · wa: Wasser [flach, tief, Schaum] · fog: [Farbe, Dichte, Dicke, Höhe, außen]
   gr: Farbstimmung · st: was schwebt [Art, Zahl, Größe, x, y, Steigen, Flattern, Farbe, Farbe 2] */
const W1=['#c8c8c8','#ffffff','#ffffff'];
const LOOK={
  meadow:{sun:[-.5,-.44,.86],sc:['#fff1d2',2.5],sky:['#b4d2ff',.72],gnd:['#7c9a52',.4],fill:['#ffe6bd',.42],zen:'#58a8f0',hor:'#d8eeff',clo:'#ffffff',A:[0,'#2f7526','#69b23f','#b3e06a'],B:[1,'#7a6238','#a98d58','#cdb582'],bod:[.62,1/210,1/230,.075],decke:[3,...W1],
    wa:['#3fc3e6','#0d62ac','#f4fdff'],wl:6.5,fog:['#e3f1ff',.36,26,64,.85],gr:{e:.88,s:1.13,c:1.05,lift:[.0,.004,.014],gam:[1,1,1.02],gain:[1.03,1.01,.96],v:.22},emi:1.4,bl:.55,st:[0,46,5,7,-3,.05,16,'#fff6c8','#ffffff']},
  desert:{sun:[-.55,-.4,.8],sc:['#ffe3b0',2.75],sky:['#bcd6f6',.62],gnd:['#d8a565',.5],fill:['#ffd9a0',.45],zen:'#3f9be0',hor:'#ffe9c4',clo:'#fff4e0',A:[8,'#c99a5a','#e9c386','#fbe3b0'],B:[13,'#8a5e34','#cf9f62','#e9c48c'],bod:[.6,1/230,1/240,.06],decke:[8,'#d2a566','#eecb90','#ffe8bb'],
    wa:['#3fd0d0','#0f7f9c','#f8fffa'],wl:7,fog:['#ffe3b4',.36,30,66,.9],gr:{e:.76,s:1.08,c:1.09,lift:[.006,.002,.0],gam:[1,1,1.04],gain:[1.04,1,.93],v:.24},emi:1.4,bl:.5,st:[0,60,4.5,34,6,.04,20,'#ffe6b4','#fff3d8']},
  snow:{sun:[-.6,-.42,.68],sc:['#ffe9cf',2.0],sky:['#a9cbff',.85],gnd:['#c4d8ee',.5],fill:['#dfeaff',.35],zen:'#6db4f0',hor:'#f2e9e4',clo:'#ffffff',A:[9,'#a8c0dc','#d2e0ef','#eef5fc'],B:[9,'#93b1d2','#bcd1e6','#dfeaf6'],bod:[.55,1/250,1/170,.07],decke:[9,'#cfe0f2','#f3f8fe','#ffffff'],
    wa:['#5cc8ea','#1a6aa8','#ffffff'],wl:7,fog:['#e8f2ff',.42,30,70,.9],gr:{e:.78,s:1.1,c:1.05,lift:[.0,.004,.014],gam:[1.02,1,.98],gain:[1,1.0,1.02],v:.2},emi:1.4,bl:.5,st:[1,130,6.5,-26,14,-.13,14,'#ffffff','#eaf4ff']},
  autumn:{sun:[-.62,-.36,.66],sc:['#ffe0b4',2.6],sky:['#b9c6ea',.7],gnd:['#a6834a',.42],fill:['#ffd8a4',.42],zen:'#6a9fd8',hor:'#ffdcb0',clo:'#fff0dc',A:[0,'#56602a','#8f9744','#c8c474'],B:[10,'#9a4220','#c97a30','#dfae52'],bod:[.585,1/215,1/190,.07],decke:[3,...W1],
    wa:['#48b0c4','#125a80','#fff8ea'],wl:6.5,fog:['#ffe4c0',.45,28,68,.95],gr:{e:.84,s:1.02,c:1.07,lift:[.008,.002,.004],gam:[.98,1,1.05],gain:[1.05,1,.92],v:.28},emi:1.4,bl:.6,st:[2,34,8,46,20,-.09,26,'#e88a30','#d0482a']},
  night:{sun:[-.46,-.5,.82],sc:['#c2ccff',1.3],sky:['#8c94dc',.6],gnd:['#4a5490',.4],fill:['#a79cf0',.3],zen:'#1c2468',hor:'#5a62c8',clo:'#aab4ff',A:[0,'#22384e','#446478','#74a09c'],B:[11,'#262b4a','#5c6290','#8a90bc'],bod:[.52,1/210,1/240,.1],decke:[3,...W1],
    wa:['#4fa6f0','#1f4aa8','#cfeaff'],wl:7,fog:['#a2a8f4',.6,30,72,1.15],gr:{e:1.12,s:.98,c:1.08,lift:[.006,.004,.024],gam:[1,1,.96],gain:[.99,1,1.05],v:.34},emi:2.8,bl:.95,st:[4,40,7,10,-6,.05,34,'#9ff8ff','#ffa6ee']},
  volcano:{sun:[-.5,-.42,.78],sc:['#ffe2cc',1.9],sky:['#a49aa8',.62],gnd:['#94604a',.42],fill:['#ffb890',.3],zen:'#4a2c34',hor:'#c86a40',clo:'#e08a5a',A:[7,'#3a302f','#6c5c58','#958680'],B:[12,'#241817','#544846','#7e706c'],bod:[.5,1/210,1/250,.09],decke:[7,...W1],lava:1,crack:1,hot:[3.4,.62,.09],
    wa:['#ff7a20','#a01c04','#ffd25a'],wl:8,fog:['#c4a69e',.5,30,74,1.0],gr:{e:.98,s:1.06,c:1.08,lift:[.008,.002,.006],gam:[.99,1,1.02],gain:[1.03,1,.96],v:.32},emi:3,bl:.85,st:[3,70,5,12,-10,.16,18,'#ffb04a','#ff6a2a']}};
/* Stein, Holz, Metall, Glattes, Fels: in jeder Welt gleich, die Farbe bringt die Form mit */
const FEST={2:[2,'#8f8f8f','#e0e0e0','#ffffff'],4:[4,'#8a7a6c','#d8cdc0','#fffaf0'],5:[5,'#9a9a9a','#dedede','#ffffff'],6:[6,'#e0e0e0','#f4f4f4','#ffffff'],7:[7,'#8a8a8a','#d6d6d6','#ffffff']};
/* Stufen: s Bildpunkte je Punkt der Anzeige (höchstens), aa Kantenglättung, mir Spiegelung, fog Schichten im Nebel, bloom Stufen, deco Kleinkram, tex Texturen, sh Schattenkarte */
const STUFE=[null,
  {n:1,s:.8,aa:0,mir:0,fog:0,bloom:3,deco:.45,tex:256,sh:1024,baum:.6,staub:.4},
  {n:2,s:1.15,aa:0,mir:1,fog:4,bloom:4,deco:.8,tex:256,sh:2048,baum:.85,staub:.8},
  {n:3,s:2,aa:4,mir:1,fog:6,bloom:5,deco:1,tex:512,sh:2048,baum:1,staub:1}];
const ATT=['aPos','aNor','aUv','aCol','aMat','iPos','iVar'];
const col=(c,k)=>lin(c).map(v=>v*k),norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
const hash=(x,y)=>{let n=Math.imul(x+91,73856093)^Math.imul(y+17,19349663);n=Math.imul(n^n>>>13,1274126177);return(n^n>>>16)>>>0;};

class Scene{
  constructor(cv,g){this.cv=cv;this.gl=g;this.ok=true;this.lev=3;this.res=1;this.bilder=0;this.p={};this.t0=performance.now();this.welt=null;this.map=null;
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false;});
    cv.addEventListener('webglcontextrestored',()=>{this.p={};this.rtk='';this.welt=this.noise=this.sm=this.tt=this.dt=this.sc=this.ms=this.mi=this.lm=this.fo=this.bl=null;this.bilder=0;if(this.err)return;this.ok=true;this.sicher(()=>{this.init();if(this.map){const v=this.map;this.map=null;this.baue(v,this.dec);}});});
    this.init();}
  init(){
    const g=this.gl;this.half=g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float');g.getExtension('OES_texture_float_linear');this.ani=g.getExtension('EXT_texture_filter_anisotropic');
    this.leer=g.createVertexArray();this.dyn=g.createBuffer();this.vDyn=g.createVertexArray();g.bindVertexArray(this.vDyn);g.bindBuffer(g.ARRAY_BUFFER,this.dyn);this.inst(0);g.bindVertexArray(null);
    const P=(n,v,f)=>this.make(n,v,f);
    P('mat',VQ,F_MAT);P('nrm',VQ,F_NRM);P('noise',VQ,F_NOISE);P('wave',VQ,F_WAVE);P('form',V_FORM,F_FORM);P('mir',V_FORM,'#define MIR\n'+F_FORM);P('schatten',V_SCHATTEN,'void main(){}');P('boden',V_BODEN,F_BODEN);P('schein',V_SCHEIN,F_SCHEIN);P('staub',V_STAUB,F_STAUB);
    P('hell',VQ,F_HELL);P('ab',VQ,F_AB);P('auf',VQ,F_AUF);P('nebel4',VQ,F_NEBEL.replace(/SCHICHT/g,'4'));P('nebel6',VQ,F_NEBEL.replace(/SCHICHT/g,'6'));P('ende',VQ,F_ENDE);
  }
  /* Shader übersetzen: Alle werden nur angestoßen, geprüft wird erst beim ersten Benutzen. So übersetzt der Browser sie nebeneinander */
  make(n,v,f){const g=this.gl,p=g.createProgram(),l=[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].map(([t,s])=>{const h=g.createShader(t);g.shaderSource(h,HEAD+s);g.compileShader(h);g.attachShader(p,h);return h;});ATT.forEach((a,i)=>g.bindAttribLocation(p,i,a));g.linkProgram(p);this.p[n]={p,l,u:null};}
  use(n,o){
    const g=this.gl,q=this.p[n];
    if(!q.u){if(!g.getProgramParameter(q.p,g.LINK_STATUS)&&!g.isContextLost())throw new Error('Shader '+n+': '+(q.l.map(h=>g.getShaderInfoLog(h)).filter(Boolean).join('\n')||g.getProgramInfoLog(q.p)));
      q.u={};for(let i=0,c=g.getProgramParameter(q.p,g.ACTIVE_UNIFORMS);i<c;i++){const a=g.getActiveUniform(q.p,i),k=a.name.replace('[0]','');q.u[k]={l:g.getUniformLocation(q.p,a.name),i:a.type===g.INT||a.type>=0x8B5E&&a.type<=0x8DD7};}q.l.forEach(h=>g.deleteShader(h));}
    g.useProgram(q.p);this.now=q;if(o)this.set(o);return q;}
  set(o){const g=this.gl,u=this.now.u;for(const k in o){const l=u[k];if(!l)continue;const v=o[k];if(typeof v==='number'){if(l.i)g.uniform1i(l.l,v);else g.uniform1f(l.l,v);}else if(k==='uPush')g.uniform4fv(l.l,v);else g['uniform'+v.length+'fv'](l.l,v);}}
  bind(o){const g=this.gl;let i=0;for(const k in o){const l=this.now.u[k];if(!l){i++;continue;}g.activeTexture(g.TEXTURE0+i);const t=o[k];g.bindTexture(t.art||g.TEXTURE_2D,t.t||t);g.uniform1i(l.l,i++);}}
  quad(){const g=this.gl;g.bindVertexArray(this.leer);g.drawArrays(g.TRIANGLE_STRIP,0,4);}
  tex(w,h,f,o={}){const g=this.gl,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,o.mip?Math.floor(Math.log2(Math.max(w,h)))+1:1,f,w,h);this.par(g.TEXTURE_2D,o);return t;}
  par(z,o){const g=this.gl;g.texParameteri(z,g.TEXTURE_MIN_FILTER,o.mip?g.LINEAR_MIPMAP_LINEAR:o.near?g.NEAREST:g.LINEAR);g.texParameteri(z,g.TEXTURE_MAG_FILTER,o.near?g.NEAREST:g.LINEAR);const w=o.rep?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(z,g.TEXTURE_WRAP_S,w);g.texParameteri(z,g.TEXTURE_WRAP_T,w);}
  /* Zeichenfläche im Speicher der Grafikkarte */
  rt(w,h,f,o={}){const g=this.gl,r={w,h,t:this.tex(w,h,f,o),f:g.createFramebuffer()};g.bindFramebuffer(g.FRAMEBUFFER,r.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,r.t,0);
    if(o.tief){r.d=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r.d);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,r.d);}return r;}
  weg(r){if(!r)return;const g=this.gl;if(r.t)g.deleteTexture(r.t);if(r.f)g.deleteFramebuffer(r.f);if(r.d)g.deleteRenderbuffer(r.d);if(r.c)g.deleteRenderbuffer(r.c);}
  to(r,clear){const g=this.gl;g.bindFramebuffer(g.FRAMEBUFFER,r?r.f:null);g.viewport(0,0,r?r.w:this.cv.width,r?r.h:this.cv.height);if(clear){g.clearColor(...clear);g.clear(g.COLOR_BUFFER_BIT|(r&&r.d?g.DEPTH_BUFFER_BIT:0));}}
  /* Merker je Stück: Ort, Drehung, Größe (4 Zahlen) und Zufall, Glut, Deckkraft, frei (4 Zahlen) */
  inst(off){const g=this.gl;for(const[i,o]of[[5,0],[6,16]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,off*32+o);g.vertexAttribDivisor(i,1);}}

  /* ---------- Welt laden: Oberflächen malen, Formen in die Grafikkarte ---------- */
  load(key){
    const xmas=AC.season&&AC.season()==='xmas',id=key+(xmas?'x':'')+this.q.tex;if(this.welt&&this.welt.id===id)return;const g=this.gl;
    if(this.welt){const w=this.welt;g.deleteTexture(w.alb);g.deleteTexture(w.nrm);for(const m of w.alle){g.deleteVertexArray(m.va);g.deleteBuffer(m.vb);g.deleteBuffer(m.ib);g.deleteBuffer(m.in);if(m.vm){g.deleteVertexArray(m.vm);g.deleteBuffer(m.im);}}}
    const L=LOOK[key]||LOOK.meadow,S=this.q.tex,A=SH.world(LOOK[key]?key:'meadow',xmas),w=this.welt={id,key,L,A,alle:[]};
    g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.colorMask(true,true,true,true);
    if(!this.noise)for(const n of['noise','wave']){const t=this[n]=this.tex(256,256,g.RGBA8,{rep:1,mip:1}),f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.viewport(0,0,256,256);this.use(n);this.quad();g.deleteFramebuffer(f);g.bindTexture(g.TEXTURE_2D,t);g.generateMipmap(g.TEXTURE_2D);}
    const arr=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.texStorage3D(g.TEXTURE_2D_ARRAY,Math.log2(S)+1,g.RGBA8,S,S,8);this.par(g.TEXTURE_2D_ARRAY,{rep:1,mip:1});if(this.ani)g.texParameterf(g.TEXTURE_2D_ARRAY,this.ani.TEXTURE_MAX_ANISOTROPY_EXT,this.lev>2?4:2);return t;};
    w.alb=arr();w.nrm=arr();const a=this.rt(S,S,g.RGBA16F,{near:1}),b=this.tex(S,S,g.RGBA16F,{near:1}),f=g.createFramebuffer(),two=[g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1];
    g.bindFramebuffer(g.FRAMEBUFFER,a.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT1,g.TEXTURE_2D,b,0);g.drawBuffers(two);
    const mats={...FEST,0:L.A,1:L.B,3:L.decke};g.viewport(0,0,S,S);
    for(let i=0;i<8;i++){const m=mats[i],c=m.slice(1).map(x=>lin(x));
      g.bindFramebuffer(g.FRAMEBUFFER,a.f);this.use('mat',{uK:m[0],uC0:c[0],uC1:c[1],uC2:c[2]});this.quad();
      g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,w.alb,0,i);g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT1,w.nrm,0,i);g.drawBuffers(two);
      this.use('nrm',{uS:[1.5,1.6,1.8,1.3,1.1,.5,.35,2.2][i]});this.bind({uA:a.t,uB:b});this.quad();}
    g.deleteFramebuffer(f);g.deleteTexture(b);this.weg(a);for(const t of[w.alb,w.nrm]){g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.generateMipmap(g.TEXTURE_2D_ARRAY);}
    const up=(o,k)=>{const m={n:o.n,top:o.top,blobs:o.blobs,vb:g.createBuffer(),ib:g.createBuffer(),in:g.createBuffer(),va:g.createVertexArray(),k,l:[],c:0};
      const bau=ib=>{g.bindBuffer(g.ARRAY_BUFFER,m.vb);const at=(i,n,t,no,o)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,no,40,o);};at(0,3,g.FLOAT,false,0);at(1,3,g.FLOAT,false,12);at(2,2,g.FLOAT,false,24);at(3,4,g.UNSIGNED_BYTE,true,32);at(4,4,g.UNSIGNED_BYTE,true,36);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.ib);g.bindBuffer(g.ARRAY_BUFFER,ib);this.inst(0);g.bindVertexArray(null);};
      g.bindVertexArray(m.va);g.bindBuffer(g.ARRAY_BUFFER,m.vb);g.bufferData(g.ARRAY_BUFFER,o.buf,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,o.idx,g.STATIC_DRAW);bau(m.in);
      if(/wall|bush|box|keg|cactus/.test(k)){m.im=g.createBuffer();m.vm=g.createVertexArray();m.lm=[];m.cm=0;g.bindVertexArray(m.vm);bau(m.im);}   // eigene Liste fürs Spiegelbild
      w.alle.push(m);return m;};
    for(const k of['wall','bush','box','keg','cactus','mine','post'])w[k]=A[k].map(o=>up(o,k));w.deco=A.deco.map(o=>({m:up(o.m,'deco'),k:o.k}));w.tree=A.tree.map(o=>({m:up(o.m,'tree'),k:o.k,r:o.r}));
    // Licht und Farben in Zahlen, die der Shader versteht
    const c=x=>col(x[0],x[1]);w.u={uSun:norm(L.sun),uSunC:c(L.sc),uSky:c(L.sky),uGnd:c(L.gnd),uFill:c(L.fill),uZen:lin(L.zen),uHor:lin(L.hor),uClo:lin(L.clo),uBod:L.bod,uWa:lin(L.wa[0]),uWb:lin(L.wa[1]),uFoam:lin(L.wa[2]),uWl:L.wl,uLava:L.lava|0,uCrack:L.crack||0,uHot:L.hot||[0,0,0],uEmi:L.emi,uNs:1};
  }
  /* Von außen gerufen: Geht irgendwo etwas schief (Treiber, Speicher), ist ok falsch, und das Spiel zeichnet ohne 3D weiter */
  setMap(v,dec){this.sicher(()=>this.baue(v,dec));}
  tiles(){if(this.ok)this.sicher(()=>this.felder());}
  frame(o){if(this.ok)this.sicher(()=>{this.bild(o);if(++this.bilder===3)this.pruefe();});}
  sicher(f){try{f();}catch(e){this.err=AC.GL.err=String(e&&e.message||e).slice(0,400);this.ok=false;}}
  /* Manche Treiber melden keinen Fehler und zeichnen einfach nichts. Deshalb einmal nachsehen, ob wirklich ein Bild da ist */
  pruefe(){
    const g=this.gl,px=new Uint8Array(4),W=this.cv.width,H=this.cv.height;let hell=0;if(g.isContextLost())return;
    for(let i=0;i<16;i++){g.readPixels(Math.floor(W*(.1+.8*(i%4)/3)),Math.floor(H*(.1+.8*(i>>2)/3)),1,1,g.RGBA,g.UNSIGNED_BYTE,px);if(Math.max(px[0],px[1],px[2])>14)hell++;}
    if(hell<4)throw new Error('Bild bleibt dunkel');const e=g.getError();if(e)throw new Error('WebGL-Fehler '+e);}
  /* ---------- Karte aufbauen ----------
     v: Welt oder Ansicht des Gasts · dec: Fläche mit den Linien am Boden (render.js), dw/dh ihre Größe, oder null */
  baue(v,dec){
    const g=this.gl;this.q=STUFE[this.lev];this.load(v.theme);this.map=v;this.dec=dec;if(this.dt){g.deleteTexture(this.dt);this.dt=null;}
    if(dec){const t=this.dt=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,dec);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);this.par(g.TEXTURE_2D,{});}
    this.alt=null;this.felder();
  }
  /* Nach jeder Änderung an den Feldern (Kiste kaputt, Kaktus gewachsen …): Listen, Feldkarte und Schatten neu. Sind keine Büsche dabei (teil), bleiben Büsche, Kleinkram und Wald, wie sie sind: So stockt mitten im Kampf nichts */
  felder(){
    const v=this.map,w=this.welt,g=this.gl;if(!v||!w)return;const alt=this.alt,teil=!!alt&&alt.length===v.map.length&&!alt.some((t,i)=>t!==v.map[i]&&(t===2||v.map[i]===2)),neu=teil?w.alle.filter(m=>/wall|box|keg|cactus/.test(m.k)):w.alle;this.alt=Array.from(v.map);
    const MW=v.MW,MH=v.MH,X=MW*T,Y=MH*T,q=this.q,at=(x,y)=>x<0||y<0||x>=MW||y>=MH?-1:v.map[y*MW+x],bahn=v.ru&&v.ru.ice,eis=(x,y)=>{const t=at(x,y);return t===TI.ice||bahn&&t!==2&&t!==3&&t!==-1;};
    for(const m of neu){m.l.length=0;if(m.lm)m.lm.length=0;}
    const add=(m,x,y,r,s,h,glut=0,sp=0)=>{m.l.push([x,y,r,s,(h%997)/997,glut,1,0]);if(sp&&m.lm)m.lm.push([x,y,r,s,(h%997)/997,glut,1,0]);};
    const frei=[];if(v.sp)for(const p of v.sp.list){frei.push([p.x,p.y,46]);if(p.lx)frei.push([p.lx,p.ly,30]);}if(v.mode==='gems')frei.push([X/2,Y/2,56]);if(v.mode==='boss')frei.push([X/2,Y/2,1e4]);
    const deco=(x,y,h)=>{for(const f of frei)if(Math.hypot(x-f[0],y-f[1])<f[2])return;let k=(h%1000)/1000*w.dk;for(const d of w.deco){if((k-=d.k)<0){const s=.8+(h>>>10&255)/255*.45;add(d.m,x,y,(h>>>18&255)/255*.9-.45,h>>>26&1?s:-s,h);return;}}};
    w.dk=w.deco.reduce((a,d)=>a+d.k,0);this.glut=[];if(!teil)this.busch=[];
    const data=new Uint8Array((MW+2*RAND)*(MH+2*RAND)*4);
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=at(x,y),h=hash(x,y),cx=x*T+T/2,cy=y*T+T/2,i=((y+RAND)*(MW+2*RAND)+x+RAND)*4;
      if(t===3)data[i]=255;else if(eis(x,y))data[i+1]=255;if(t===1||t===4||t===5||t===TI.keg)data[i+2]=t===1?255:190;if(t===2)data[i+3]=255;
      let sp=0;if(t&&t!==3)for(let a=-1;a<2&&!sp;a++)for(let b=1;b<3;b++)if(at(x+a,y+b)===3&&!w.L.lava||eis(x+a,y+b)){sp=1;break;}
      if(t===1){const n=w.wall.length;let k=h%n;if(w.A.glowWall.includes(k)&&(h>>>8)%3)k=(h>>>12)%w.A.glowWall[0];add(w.wall[k],cx,cy,0,h>>>20&1?1:-1,h,0,sp);if(w.A.glowWall.includes(k))this.glut.push([cx,cy,28,k===3?1:0]);}
      else if(t===2){if(teil)continue;const k=(x*7+y*13)%w.bush.length,m=w.bush[k];this.busch.push({x:cx,y:cy,tx:x,ty:y,m,n:m.l.length,f:1});add(m,cx,cy,0,1,h,0,sp);}
      else if(t===4)add(w.box[h%w.box.length],cx,cy,0,1,h,0,sp);else if(t===TI.keg)add(w.keg[0],cx,cy,0,1,h,0,sp);else if(t===5)add(w.cactus[0],cx,cy,0,1,h,0,sp);
      else if(t===0||t>=TI.ice&&t!==TI.keg){if(teil)continue;const n=eis(x,y)||t?0:2.2*q.deco;for(let j=0;j<n;j++){const e=hash(x*5+j,y*3+j*7);if((e>>>5)%100/100>n-j)continue;deco(cx+((e&1023)/1023-.5)*44,cy+((e>>>10&1023)/1023-.5)*44,hash(e&65535,j));}}
      else if(t===3&&w.L.lava)this.glut.push([cx,cy,0,2]);}
    if(!teil){
    if(v.mode==='gems')add(w.mine[0],X/2,Y/2,0,1,0);
    if(v.mode==='ball')for(const y of[T*.9,Y-T*.9])for(const x of[AC.BALL.goalX0*T,(AC.BALL.goalX1+1)*T])add(w.post[0],x,y,0,1,0);
    // Rund um die Karte: Wald, Felsen, Kristalle. Im Süden mit Abstand, damit nichts ins Spielfeld ragt
    const A=84/Math.sqrt(q.baum),R=640,dk=w.tree.reduce((a,d)=>a+d.k,0);
    for(let y=-R;y<Y+R+120;y+=A)for(let x=-R;x<X+R;x+=A){const h=hash(Math.round(x/A)+400,Math.round(y/A)+400),px=x+((h&255)/255-.5)*A*.8,py=y+((h>>>8&255)/255-.5)*A*.8;let k=(h>>>16&1023)/1023*dk;
      for(const d of w.tree){if((k-=d.k)>=0)continue;const s=.8+(h>>>26)/63*.42,r=d.r*s,o=d.m.top*s*K;if(px>-r&&px<X+r&&py>-r*.4&&py<Y+o+r)break;add(d.m,px,py,0,h>>>25&1?s:-s,h);break;}}
    // Kleinkram auch draußen, gleich neben der Mauer
    for(let j=0;j<220*q.deco;j++){const h=hash(j,777),s=h&3,u=(h>>>2&2047)/2047,o=6+(h>>>13&255)/255*180;deco(s===0?-o:s===1?X+o:u*(X+300)-150,s===2?-o:s===3?Y+o:u*(Y+300)-150,hash(h&65535,5));}}
    for(const m of neu){const l=m.l;if(m.k==='bush')for(const b of this.busch)if(b.m===m)l[b.n].b=b;l.sort((a,b)=>a[1]-b[1]);if(m.k==='bush')l.forEach((e,i)=>{if(e.b)e.b.n=i;});
      m.c=l.length;m.d=new Float32Array(l.length*8);l.forEach((e,i)=>m.d.set(e.slice(0,8),i*8));g.bindBuffer(g.ARRAY_BUFFER,m.in);g.bufferData(g.ARRAY_BUFFER,m.d,m.k==='bush'?g.DYNAMIC_DRAW:g.STATIC_DRAW);
      if(m.lm){m.lm.sort((a,b)=>a[1]-b[1]);m.cm=m.lm.length;m.dm=new Float32Array(m.cm*8);m.lm.forEach((e,i)=>m.dm.set(e,i*8));g.bindBuffer(g.ARRAY_BUFFER,m.im);g.bufferData(g.ARRAY_BUFFER,m.dm,g.STATIC_DRAW);}}
    this.nass=v.map.includes(3)&&!w.L.lava;this.eis=bahn||v.map.includes(TI.ice);
    if(this.tt)g.deleteTexture(this.tt);this.tt=this.tex(MW+2*RAND,MH+2*RAND,g.RGBA8);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texSubImage2D(g.TEXTURE_2D,0,0,0,MW+2*RAND,MH+2*RAND,g.RGBA,g.UNSIGNED_BYTE,data);
    // Schattenkarte
    const S=q.sh;if(!this.sm||this.sm.w!==S){this.weg(this.sm);const t=this.tex(S,S,g.DEPTH_COMPONENT24);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);this.sm={t,f,w:S,h:S};}
    const B=300,b=w.u.uShB=[-B,-B,1/(X+2*B),1/(Y+2*B)];w.u.uShS=1.15/S;w.u.uMap=[X,Y,0,0];w.u.uTs=[MW+2*RAND,MH+2*RAND];
    g.bindFramebuffer(g.FRAMEBUFFER,this.sm.f);g.viewport(0,0,S,S);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.clearDepth(1);g.clear(g.DEPTH_BUFFER_BIT);this.use('schatten',{uSun:w.u.uSun,uShB:b});
    for(const m of w.alle){if(!m.c)continue;g.bindVertexArray(m.va);g.bindBuffer(g.ARRAY_BUFFER,m.in);this.inst(0);g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0,m.c);}
    g.bindVertexArray(null);
  }
  /* Flächen anlegen, wenn sich Größe oder Stufe geändert hat */
  size(W,H,dpr){
    const g=this.gl,q=this.q,s=Math.min(q.s,dpr)*this.res,w=Math.max(64,Math.round(W*s)),h=Math.max(64,Math.round(H*s)),k=[w,h,q.n].join();if(k===this.rtk)return;this.rtk=k;this.cv.width=w;this.cv.height=h;
    for(const r of[this.sc,this.ms,this.mi,this.lm,this.fo,...(this.bl||[])])this.weg(r);this.ms=null;
    const F=g.RGBA16F;this.sc=this.rt(w,h,F,{tief:!q.aa||dpr>=1.75});
    if(q.aa&&dpr<1.75){const n=Math.min(q.aa,Math.max(0,...(g.getInternalformatParameter(g.RENDERBUFFER,F,g.SAMPLES)||[0])));if(n>1){const r=this.ms={w,h,f:g.createFramebuffer(),c:g.createRenderbuffer(),d:g.createRenderbuffer()};g.bindFramebuffer(g.FRAMEBUFFER,r.f);
        g.bindRenderbuffer(g.RENDERBUFFER,r.c);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,F,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,r.c);
        g.bindRenderbuffer(g.RENDERBUFFER,r.d);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,r.d);
        if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){this.weg(r);this.ms=null;}}
      if(!this.ms){this.weg(this.sc);this.sc=this.rt(w,h,F,{tief:1});}}
    const c=v=>Math.max(8,Math.ceil(v));this.mi=q.mir?this.rt(c(w/2),c(h/2),F,{tief:1}):null;this.lm=this.rt(c(w/5),c(h/5),F);this.fo=q.fog?this.rt(c(w/4),c(h/4),F):null;
    this.bl=[];for(let i=0,a=w/2,b=h/2;i<q.bloom;i++,a/=2,b/=2)this.bl.push(this.rt(c(a),c(b),F));
  }
  /* Sichtbarer Teil einer nach y sortierten Liste */
  part(d,c,y0,y1){let a=0,b=c;while(a<b){const m=a+b>>1;if(d[m*8+1]<y0)a=m+1;else b=m;}const s=a;b=c;while(a<b){const m=a+b>>1;if(d[m*8+1]<=y1)a=m+1;else b=m;}return[s,a-s];}
  forms(list,y0,y1,mir){const g=this.gl;for(const m of list){const c=mir?m.cm:m.c;if(!c)continue;const[s,n]=this.part(mir?m.dm:m.d,c,y0,y1+m.top*1.2);if(!n)continue;g.bindVertexArray(mir?m.vm:m.va);g.bindBuffer(g.ARRAY_BUFFER,mir?m.im:m.in);this.inst(s);g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0,n);this.tri+=m.n/3*n;}}

  /* ---------- Ein Bild ----------
     o: {W,H,dpr Größe der Anzeige · cam · sx,sy Wackeln · time · lights [[x,y,z,Radius,r,g,b,Kern]] · feet [[x,y,Radius]] Schatten der Figuren · push [[x,y,r²,Kraft]] · gas [x,y,halbe Breite] · low 0..1 · fade(Busch) → Deckkraft} */
  bild(o){
    const g=this.gl,w=this.welt,q=this.q,v=this.map;if(!v)return;this.size(o.W,o.H,o.dpr);this.tri=0;
    const sc=o.cam.scale,cx=o.cam.x,cy=o.cam.y,W=o.W,H=o.H,t=o.time,hw=W/2/sc,hh=H/2/sc,ox=-o.sx/sc,oy=-o.sy/sc,x0=cx-hw+ox-6,x1=cx+hw+ox+6,y0=cy-hh+oy-6,y1=cy+hh+oy+6;
    const U=w.u,V={uCam:[cx,cy,2*sc/W,2*sc/H],uPro:[K,D,2*o.sx/W,-2*o.sy/H],uDep:[DA,DB],uEye:[cx,cy+K*D,D],uTime:t,uView:[x0,y0,x1,y1],uPx:[1/this.sc.w,1/this.sc.h],uPush:this.pu||(this.pu=new Float32Array(24)),uWind:1,uMir:-999,uFade:0,uKern:0};
    this.pu.fill(0);this.pu.forEach((_,i)=>{if(i%4<2)this.pu[i]=1e6;});(o.push||[]).slice(0,6).forEach((p,i)=>this.pu.set(p,i*4));
    const E={art:g.TEXTURE_2D_ARRAY},tex={uAlb:{...E,t:w.alb},uNrm:{...E,t:w.nrm},uNoise:this.noise,uLight:this.lm.t,uShadow:this.sm.t},go=(n,x)=>{this.use(n,U);this.set(V);if(x)this.set(x);this.bind(tex);};
    // 1. Lichter: feste (Lava, Kristalle) und bewegte (Schüsse, Explosionen), dazu die Schatten der Figuren
    const L=[],kern=[],gk=U.uHot;for(const[a,b,z,k]of this.glut){if(a<x0-110||a>x1+110||b<y0-110||b>y1+130)continue;if(k===2)L.push(a,b,0,104,gk[0]*.16,gk[1]*.2,gk[2]*.3,0);else{const c=k?[.09,.36,.46]:[.44,.15,.37],p=.85+.15*Math.sin(t*2+a);L.push(a,b,z,120,c[0]*p,c[1]*p,c[2]*p,0);kern.push(a,b,z,46,c[0]*.5,c[1]*.5,c[2]*.5,0);}}
    for(const l of o.lights||[]){L.push(l[0],l[1],l[2],l[3],l[4],l[5],l[6],0);if(l[7])kern.push(l[0],l[1],l[2],l[7],l[4],l[5],l[6],0);}
    for(const f of o.feet||[])L.push(f[0],f[1],0,f[2],0,0,0,-.62);
    const nL=L.length/8,nK=kern.length/8;g.disable(g.DEPTH_TEST);g.depthMask(true);g.colorMask(true,true,true,true);this.to(this.lm,[0,0,0,0]);
    g.bindBuffer(g.ARRAY_BUFFER,this.dyn);g.bufferData(g.ARRAY_BUFFER,new Float32Array(L.concat(kern)),g.DYNAMIC_DRAW);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);
    if(nL){const s=U.uSun;this.use('schein',V);this.set({uSv:[-s[0]/s[2],-s[1]/s[2]]});g.bindVertexArray(this.vDyn);this.inst(0);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,nL);}
    g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
    // 2. Spiegelbild: die Welt noch einmal, an der Wasserfläche gespiegelt
    const mir=this.mi&&(this.nass||this.eis);
    if(mir){this.to(this.mi,[0,0,0,0]);go('mir',{uMir:this.nass?-U.uWl:0});this.forms(w.alle.filter(m=>m.lm),y0-80,y1,1);}
    // 3. Welt
    const ziel=this.ms||this.sc;this.to(ziel,[0,0,0,0]);
    // Büsche in der Nähe werden durchsichtig: Deckkraft ändert sich weich
    const zart=[];for(const b of this.busch){const z=o.fade?o.fade(b):1;if(b.f!==z){b.f+=clamp(z-b.f,-.09,.09);if(Math.abs(z-b.f)<.01)b.f=z;const e=b.m.d;e[b.n*8+6]=b.f;g.bindBuffer(g.ARRAY_BUFFER,b.m.in);g.bufferSubData(g.ARRAY_BUFFER,b.n*32+24,e,b.n*8+6,1);}if(b.f<.985&&b.x>x0-60&&b.x<x1+60&&b.y>y0-60&&b.y<y1+70)zart.push(b);}
    go('form');this.forms(w.alle,y0-60,y1+8);
    this.use('boden',U);this.set(V);this.set({uMirOn:mir?1:0,uDecOn:this.dt?1:0});this.bind({...tex,uMirT:mir?this.mi.t:this.noise,uTile:this.tt,uWave:this.wave,uDecal:this.dt||this.noise});this.quad();
    if(zart.length){go('form',{uFade:1});const mal=b=>{const m=b.m;g.bindVertexArray(m.va);g.bindBuffer(g.ARRAY_BUFFER,m.in);this.inst(b.n);g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0,1);};
      g.colorMask(false,false,false,false);zart.forEach(mal);g.colorMask(true,true,true,true);g.enable(g.BLEND);g.blendFunc(g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA);for(const b of zart){g.blendColor(b.f,b.f,b.f,b.f);mal(b);}}
    g.enable(g.BLEND);g.depthMask(false);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);
    const S=w.L.st,n=Math.round(S[1]*q.staub*Math.min(1.4,W*H/9e5+.35));this.use('staub',V);this.set({uArt:S[0],uBox:[2*hw+120,2*hh+160,n,S[0]===3||S[0]===0?70:120],uVel:[S[3],S[4],S[5],S[6]],uPs:S[2]*sc*this.sc.w/W,uCol:col(S[7],S[0]===4||S[0]===3?2.6:S[0]===0?.55:.95),uCol2:col(S[8],S[0]===4||S[0]===3?2.6:S[0]===0?.4:.95)});g.bindVertexArray(this.leer);g.drawArrays(g.POINTS,0,n);
    if(nK){g.blendFuncSeparate(g.ONE,g.ONE,g.ZERO,g.ONE);this.use('schein',V);this.set({uKern:1,uSv:[0,0]});g.bindVertexArray(this.vDyn);g.bindBuffer(g.ARRAY_BUFFER,this.dyn);this.inst(nL);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,nK);}
    g.disable(g.BLEND);g.depthMask(true);g.disable(g.DEPTH_TEST);
    if(this.ms){g.bindFramebuffer(g.READ_FRAMEBUFFER,this.ms.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,this.sc.f);g.blitFramebuffer(0,0,this.sc.w,this.sc.h,0,0,this.sc.w,this.sc.h,g.COLOR_BUFFER_BIT,g.NEAREST);g.invalidateFramebuffer(g.READ_FRAMEBUFFER,[g.COLOR_ATTACHMENT0,g.DEPTH_ATTACHMENT]);}
    else{g.bindFramebuffer(g.FRAMEBUFFER,this.sc.f);g.invalidateFramebuffer(g.FRAMEBUFFER,[g.DEPTH_ATTACHMENT]);}
    // 4. Leuchten
    const B=this.bl;this.to(B[0]);this.use('hell',{uThr:1.05,uE:[.5/B[0].w,.5/B[0].h]});this.bind({uA:this.sc.t});this.quad();
    for(let i=1;i<B.length;i++){this.to(B[i]);this.use('ab',{uE:[1/B[i-1].w,1/B[i-1].h]});this.bind({uA:B[i-1].t});this.quad();}
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);for(let i=B.length-1;i>0;i--){this.to(B[i-1]);this.use('auf',{uE:[1/B[i].w,1/B[i].h],uM:.85});this.bind({uA:B[i].t});this.quad();}g.disable(g.BLEND);
    // 5. Nebel
    const f=w.L.fog;
    if(this.fo){this.to(this.fo);go('nebel'+(q.fog>4?6:4),{uFog:[f[1],f[2],f[3],f[4]],uFogC:lin(f[0]),uGas:o.gas?[o.gas[0],o.gas[1],o.gas[2],3.4]:[0,0,1e4,0],uGasC:[.16,.95,.2],uFw:[.006,.0024]});this.bind({...tex,uScene:this.sc.t});this.quad();}
    // 6. Zusammensetzen
    const G=w.L.gr;this.to(null);this.use('ende',{uE:[1/this.sc.w,1/this.sc.h],uBl:w.L.bl/B.length*(AC.soft?.6:1),uExp:G.e,uSat:G.s,uCon:G.c,uVig:G.v,uLow:o.low||0,uAa:this.ms||dpr2(o.dpr,q)?0:1,uFogOn:this.fo?1:0,uLift:G.lift,uGam:G.gam,uGain:G.gain,uTint:[1,.72,.7]});
    this.bind({uScene:this.sc.t,uFogT:this.fo?this.fo.t:this.noise,uBloom:B[0].t,uNoise:this.noise});this.quad();
  }
}
const dpr2=(d,q)=>q.n===3&&d>=1.75;

AC.GL={K,D,lift,LOOK,STUFE,Scene,
  /* Kann das Gerät die 3D-Grafik? force: auch ohne echte Grafikkarte (nur zum Prüfen, sehr langsam) */
  make(cv,force){let g=null;try{g=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});}catch(e){}if(!g)return null;
    const x=g.getExtension('WEBGL_debug_renderer_info'),name=String(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER));AC.GL.karte=name;
    if(!force&&/swiftshader|llvmpipe|software|basic render/i.test(name))return null;if(!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))return null;
    try{return new Scene(cv,g);}catch(e){AC.GL.err=String(e);return null;}}
};
})();
