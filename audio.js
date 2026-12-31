/* Arena Clash – Klangeffekte, komplett synthetisch (keine Dateien nötig) */
(function(){
'use strict';
const AC=window.AC;
const A={ctx:null,on:true,last:{},master:null,noiseBuf:null};
A.init=function(){
  if(A.ctx)return;
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A.ctx=new C();
    // Endstufe: Begrenzer, damit viele Effekte gleichzeitig (plus Musik) nicht übersteuern; duckt die Musik bei Explosionen leicht
    const L=A.out=A.ctx.createDynamicsCompressor();L.threshold.value=-9;L.knee.value=6;L.ratio.value=12;L.attack.value=.002;L.release.value=.14;L.connect(A.ctx.destination);
    A.master=A.ctx.createGain();A.master.gain.value=.9;A.master.connect(L);
    const n=A.ctx.sampleRate,b=A.ctx.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;A.noiseBuf=b;
  }catch(e){A.ctx=null;}
};
A.resume=function(){A.init();if(!A.ctx)return;
  if(A.ctx.state!=='running'||A.nap){A.nap=false;A.ctx.resume().then(()=>M.kick()).catch(()=>{});}else M.kick();};
function tone(type,f0,f1,dur,vol,delay=0){
  const c=A.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(A.master);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,vol,ftype,f0,f1,delay=0){
  const c=A.ctx,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=A.noiseBuf;f.type=ftype;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(A.master);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
}
const S={
  zone:v=>{tone('triangle',523,0,.12,.16*v);tone('triangle',659,0,.12,.16*v,.09);tone('triangle',784,0,.2,.16*v,.18);},
  zonelost:v=>{tone('triangle',440,0,.14,.15*v);tone('triangle',330,0,.24,.15*v,.12);},
  zonemove:v=>{tone('sine',330,990,.28,.12*v);tone('sine',495,1480,.28,.07*v,.06);},
  emote:v=>{tone('sine',420,900,.09,.16*v);tone('sine',900,1300,.08,.1*v,.07);},
  shot_funke:v=>{noise(.18,.5*v,'lowpass',2500,300);tone('square',140,60,.12,.15*v);},
  shot_nova:v=>{tone('sawtooth',1400,300,.16,.12*v);noise(.08,.25*v,'highpass',3000);},
  shot_brocken:v=>{noise(.25,.25*v,'bandpass',600,200);},
  shot_flora:v=>{for(let i=0;i<3;i++)tone('triangle',900+i*120,500,.07,.12*v,i*.09);},
  shot_volt:v=>{tone('sawtooth',1800,200,.12,.15*v);tone('square',2400,800,.08,.07*v);},
  shot_glut:v=>{noise(.3,.35*v,'bandpass',900,400);},
  shot_frost:v=>{tone('sine',2200,1500,.15,.12*v);tone('triangle',3300,2500,.1,.06*v);},
  shot_rex:v=>{for(let i=0;i<8;i++)noise(.04,.22*v,'highpass',1500,0,i*.07);},
  shot_turret:v=>{noise(.05,.15*v,'highpass',1800);},
  shot_junkie:v=>{noise(.35,.3*v,'lowpass',700,250);tone('sine',180,120,.2,.08*v);tone('sine',90,70,.3,.06*v,.05);},
  shot_schatten:v=>{for(let i=0;i<3;i++)noise(.08,.22*v,'bandpass',3000,6000,i*.035);},
  shot_bumm:v=>{noise(.3,.35*v,'bandpass',400,1600);tone('square',90,50,.2,.12*v);},
  shot_mira:v=>{[880,1320].forEach((f,i)=>tone('sine',f,f*1.5,.25,.1*v,i*.05));},
  shot_gummi:v=>{tone('sine',300,700,.12,.18*v);tone('sine',330,760,.12,.12*v,.06);},
  shot_wirbel:v=>{noise(.3,.35*v,'bandpass',300,2500);tone('triangle',200,400,.2,.06*v);},
  shot_bollwerk:v=>{tone('sine',120,60,.18,.35*v);tone('square',620,300,.12,.06*v);noise(.1,.2*v,'lowpass',1200,300);},
  shot_stachel:v=>{tone('triangle',520,180,.12,.15*v);noise(.06,.15*v,'highpass',4000);},
  shot_hein:v=>{tone('sine',260,560,.14,.24*v);noise(.2,.26*v,'bandpass',700,1900);},
  shot_buddel:v=>{noise(.16,.4*v,'bandpass',500,1700);tone('triangle',720,300,.1,.12*v,.05);noise(.14,.28*v,'lowpass',900,200,.08);},
  shot_kiwi:v=>{for(let i=0;i<4;i++)noise(.07,.26*v,'bandpass',900+i*250,1700+i*300,i*.055);tone('triangle',420,760,.16,.08*v);},
  shot_buh:v=>{tone('sine',520,330,.34,.16*v);tone('sine',545,350,.34,.1*v,.03);noise(.3,.12*v,'bandpass',900,500);},
  shot_kasimir:v=>{for(let i=0;i<3;i++)noise(.055,.26*v,'highpass',2400+i*500,0,i*.04);tone('sine',1320,1760,.12,.08*v,.05);},
  shot_plopp:v=>{for(let i=0;i<3;i++)tone('sine',300+i*90,760+i*120,.09,.17*v,i*.06);},
  puff:v=>{noise(.6,.35*v,'lowpass',500,120);},
  // Hein, Buddel, Kiwi, Buh, Kasimir und Plopp
  dig:v=>{for(let i=0;i<4;i++)noise(.09,.34*v,'lowpass',1300-i*180,260,i*.075);tone('sine',120,70,.3,.2*v);},
  emerge:v=>{tone('sine',95,34,.42,.5*v);noise(.4,.5*v,'lowpass',900,90);for(let i=0;i<4;i++)noise(.07,.2*v,'bandpass',1100-i*150,500,.08+i*.05);},
  boo:v=>{tone('sawtooth',210,320,.2,.09*v);tone('sine',210,330,.2,.24*v);tone('sine',330,150,.42,.26*v,.2);tone('sawtooth',330,150,.36,.07*v,.2);noise(.5,.14*v,'bandpass',700,1500);},
  hen:v=>{tone('square',540,860,.07,.13*v);tone('square',560,900,.07,.13*v,.12);tone('square',680,1180,.2,.14*v,.25);tone('sawtooth',690,1190,.2,.05*v,.25);},   // gack gack gaaack
  reel:v=>{for(let i=0;i<7;i++)tone('square',900+i*60,700,.028,.09*v,i*.045);noise(.35,.16*v,'bandpass',1400,2600);},
  snap:v=>{noise(.07,.4*v,'bandpass',2400,900);tone('triangle',300,90,.18,.26*v,.03);noise(.25,.34*v,'lowpass',800,150,.05);},
  poof:v=>{noise(.34,.4*v,'lowpass',2100,240);[1319,1760,2217,2637].forEach((f,i)=>tone('sine',f,0,.2,.08*v,.07+i*.05));},
  giant:v=>{tone('sawtooth',70,150,.5,.12*v);tone('sine',80,190,.55,.34*v);for(let i=0;i<4;i++)tone('sine',220+i*70,420+i*90,.09,.11*v,.05+i*.09);},
  // Besonderheiten der Welten
  hop:v=>{tone('sine',190,620,.2,.3*v);tone('triangle',95,310,.16,.16*v);noise(.09,.12*v,'bandpass',900,2400);},
  land:v=>{tone('sine',150,52,.14,.34*v);noise(.1,.22*v,'lowpass',900,180);},
  gate:v=>{[440,587,880,1175].forEach((f,i)=>tone('sine',f,f*1.5,.26,.1*v,i*.045));noise(.35,.12*v,'bandpass',600,3600);},
  fuse:v=>{noise(.4,.22*v,'highpass',4200,7000);tone('square',1500,2300,.07,.05*v);tone('square',1500,2300,.07,.05*v,.16);},
  quake:v=>{noise(1.5,.5*v,'lowpass',260,70);tone('sine',46,34,1.4,.4*v);for(let i=0;i<4;i++)noise(.16,.26*v,'lowpass',420,120,.15+i*.3);},
  // Tricks (tk_ und der Name des Brawlers)
  tk_funke:v=>{for(let i=0;i<3;i++){noise(.05,.34*v,'bandpass',1800,900,i*.07);tone('square',320+i*110,0,.05,.09*v,i*.07);}noise(.09,.34*v,'lowpass',1400,300,.22);},
  tk_nova:v=>{noise(.28,.3*v,'bandpass',700,4200);tone('sine',700,2100,.22,.13*v);},
  tk_brocken:v=>{tone('sine',110,30,.4,.5*v);noise(.35,.45*v,'lowpass',600,60);},
  tk_junkie:v=>{for(let i=0;i<5;i++)tone('triangle',330+i*95,420+i*120,.09,.15*v,i*.05);},
  tk_flora:v=>{tone('sine',260,620,.16,.22*v);tone('sine',520,1040,.14,.1*v,.08);},
  tk_volt:v=>{tone('sawtooth',300,1900,.26,.1*v);tone('sine',1200,240,.3,.15*v,.05);},
  tk_gummi:v=>{tone('sine',150,420,.14,.28*v);tone('sine',420,210,.16,.22*v,.13);},
  tk_glut:v=>{noise(.5,.38*v,'bandpass',500,1700);tone('sawtooth',90,160,.35,.08*v);},
  tk_mira:v=>{[784,988,1319].forEach((f,i)=>tone('sine',f,f*1.35,.22,.12*v,i*.06));noise(.45,.18*v,'bandpass',800,2600);},
  tk_frost:v=>{[2093,1661,1319].forEach((f,i)=>tone('triangle',f,f*.96,.16,.12*v,i*.045));noise(.25,.18*v,'highpass',4500,0,.05);},
  tk_wirbel:v=>{noise(.45,.4*v,'bandpass',2600,350);tone('triangle',420,110,.4,.14*v);},
  tk_rex:v=>{for(const d of[0,.11,.22]){tone('square',980,700,.05,.1*v,d);noise(.05,.24*v,'bandpass',3200,1800,d);}},
  tk_schatten:v=>{for(let i=0;i<4;i++)noise(.1,.26*v,'bandpass',2600,6500,i*.03);},
  tk_bumm:v=>{tone('square',150,240,.07,.14*v);tone('square',170,270,.08,.14*v,.1);noise(.2,.12*v,'highpass',4500,0,.18);},   // Quaken und Zischen
  tk_bollwerk:v=>{tone('sawtooth',196,0,.16,.12*v);tone('sawtooth',294,0,.28,.12*v,.14);tone('triangle',392,0,.28,.13*v,.14);},   // Horn
  tk_stachel:v=>{for(let i=0;i<6;i++)noise(.05,.24*v,'highpass',2600+i*300,0,i*.03);tone('triangle',420,180,.16,.12*v);},
  tk_hein:v=>{noise(.3,.34*v,'bandpass',500,2100);tone('triangle',330,140,.24,.16*v,.06);for(let i=0;i<3;i++)noise(.04,.16*v,'highpass',2600,0,.16+i*.05);},
  tk_buddel:v=>{for(let i=0;i<3;i++)noise(.08,.36*v,'lowpass',1200-i*200,240,i*.09);noise(.2,.16*v,'highpass',3000,0,.26);},   // buddeln und mit Laub zudecken
  tk_kiwi:v=>{noise(.4,.38*v,'bandpass',500,2600);tone('sine',1250,1900,.09,.11*v);tone('sine',1500,2300,.12,.11*v,.1);},
  tk_buh:v=>{tone('sine',420,980,.4,.15*v);tone('sine',430,1010,.4,.1*v,.05);noise(.45,.16*v,'bandpass',1200,3600);},
  tk_kasimir:v=>{for(let i=0;i<4;i++)noise(.045,.26*v,'highpass',2600+i*300,0,i*.035);[1047,1319,1568].forEach((f,i)=>tone('triangle',f,0,.2,.12*v,.15+i*.06));},
  tk_plopp:v=>{[1568,1175,880,587].forEach((f,i)=>tone('sine',f,f*.8,.12,.15*v,i*.06));noise(.35,.18*v,'highpass',5200,2400);},
  tready:v=>{tone('sine',988,0,.1,.13*v);tone('sine',1319,0,.16,.13*v,.07);},
  boing:v=>{tone('sine',240,640,.1,.26*v);tone('sine',640,330,.1,.13*v,.08);},
  thaw:v=>{for(let i=0;i<4;i++)tone('triangle',2400-i*260,1500,.07,.09*v,i*.025);noise(.16,.24*v,'highpass',3200);},
  // Bosskampf
  roar:v=>{tone('sawtooth',130,52,.9,.2*v);tone('square',92,40,1,.13*v,.03);noise(.95,.42*v,'lowpass',850,180);tone('sawtooth',196,70,.6,.09*v,.1);},
  stomp:v=>{tone('sine',120,28,.5,.6*v);noise(.45,.6*v,'lowpass',700,60);noise(.2,.2*v,'bandpass',1800,400,.03);},
  rock:v=>{noise(.28,.4*v,'lowpass',1000,120);tone('triangle',150,55,.22,.22*v);},
  crash:v=>{noise(.5,.55*v,'lowpass',1600,120);tone('sine',100,32,.4,.4*v);for(let i=0;i<4;i++)tone('triangle',900-i*130,300,.06,.07*v,.08+i*.06);},
  shards:v=>{for(let i=0;i<5;i++)tone('triangle',2100-i*170,1200,.09,.07*v,i*.018);noise(.2,.2*v,'highpass',3500);},
  pebble:v=>{tone('triangle',420,190,.07,.14*v);noise(.07,.15*v,'bandpass',900,400);},
  revive:v=>{[523,659,784,1046].forEach((f,i)=>tone('sine',f,0,.3,.14*v,i*.07));},
  bossdown:v=>{noise(1.5,.55*v,'lowpass',700,50);tone('sine',90,24,1.3,.45*v);tone('sawtooth',160,40,1,.14*v);for(let i=0;i<7;i++)noise(.16,.3*v,'bandpass',500+i*60,160,.25+i*.13);},
  bwarn:v=>{for(const d of[0,.17]){tone('sawtooth',196,233,.15,.2*v,d);tone('triangle',392,466,.15,.16*v,d);}},
  bcharge:v=>{for(let i=0;i<3;i++)noise(.16,.34*v,'bandpass',380+i*140,900,i*.2);tone('sawtooth',70,150,.65,.2*v);},
  bdash:v=>{noise(.5,.4*v,'bandpass',300,1500);tone('sawtooth',95,60,.5,.12*v);},
  bcall:v=>{for(let i=0;i<3;i++){tone('sine',150,70,.14,.3*v,i*.28);noise(.08,.2*v,'lowpass',900,200,i*.28);}},
  needles:v=>{for(let i=0;i<4;i++)tone('triangle',1800-i*200,900,.05,.06*v,i*.03);},
  vanish:v=>{noise(.4,.25*v,'bandpass',2000,300);tone('sine',600,150,.3,.08*v);},
  guard:v=>{[523,784,1046].forEach((f,i)=>tone('triangle',f,0,.3,.12*v,i*.07));tone('sine',130,0,.4,.15*v);},
  grow:v=>{tone('sine',200,500,.2,.12*v);noise(.15,.15*v,'lowpass',800,200);},
  hit:v=>tone('square',700,400,.05,.13*v),
  hurt:v=>{tone('square',220,110,.1,.12*v);},
  boom:v=>{noise(.6,.7*v,'lowpass',900,60);tone('sine',90,35,.5,.4*v);},
  zap:v=>{tone('sawtooth',2000,300,.18,.1*v);noise(.12,.2*v,'highpass',4000);},
  crate:v=>{noise(.25,.4*v,'bandpass',500,150);tone('triangle',180,90,.15,.15*v);},
  die:v=>{tone('square',500,80,.45,.15*v);},
  kill:v=>{tone('triangle',660,0,.09,.2*v);tone('triangle',990,0,.14,.2*v,.08);},
  cube:v=>{[523,659,784,1046].forEach((f,i)=>tone('triangle',f,0,.12,.15*v,i*.05));},
  gem:v=>{[1046,1318,1568].forEach((f,i)=>tone('sine',f,0,.15,.15*v,i*.05));},
  gemspawn:v=>tone('sine',1568,2093,.2,.08*v),
  super:v=>{tone('sawtooth',200,1200,.35,.12*v);noise(.3,.2*v,'bandpass',800,3000);},
  heal:v=>{[392,523,659].forEach((f,i)=>tone('sine',f,0,.25,.12*v,i*.08));},
  click:v=>tone('triangle',800,500,.06,.15*v),
  place:v=>{tone('sine',330,190,.08,.34*v);noise(.045,.2*v,'bandpass',1500,700);},   // Karten bauen: ein Feld setzen, wegradieren
  rub:v=>{noise(.09,.3*v,'bandpass',1000,2300);tone('sine',240,330,.07,.08*v);},
  tick:v=>{tone('sine',1180,1180,.12,.2*v);tone('triangle',2360,2360,.05,.06*v);},   // die letzten zehn Sekunden vor Mitternacht
  kick:v=>{tone('sine',150,60,.12,.45*v);noise(.07,.3*v,'lowpass',1800,400);},
  bounce:v=>{tone('sine',240,140,.06,.18*v);},
  goal:v=>{noise(.9,.25*v,'bandpass',900,2400);[523,659,784,1046,1318,1568].forEach((f,i)=>tone('triangle',f,0,.22,.18*v,i*.07));tone('square',1046,0,.5,.1*v,.45);},
  empty:v=>{tone('square',260,200,.04,.08*v);tone('square',200,150,.04,.06*v,.05);},
  ready:v=>{[659,880,1175].forEach((f,i)=>tone('triangle',f,0,.14,.14*v,i*.06));noise(.2,.08*v,'highpass',5000,0,.12);},
  beat:v=>{tone('sine',70,45,.12,.35*v);tone('sine',65,40,.1,.25*v,.16);},
  win:v=>{[523,659,784,1046,1318].forEach((f,i)=>tone('triangle',f,0,.25,.2*v,i*.11));},
  lose:v=>{[392,330,262,196].forEach((f,i)=>tone('triangle',f,0,.3,.18*v,i*.15));},
  coin:v=>{tone('sine',1760,0,.1,.09*v);tone('sine',2637,0,.16,.06*v,.025);noise(.03,.05*v,'highpass',6500);},
  task:v=>{[659,831,988].forEach((f,i)=>tone('triangle',f,0,.2,.16*v,i*.09));tone('sine',1976,0,.35,.06*v,.27);},
  rankup:v=>{[523,659,784,1046].forEach((f,i)=>{tone('triangle',f,0,.3,.17*v,i*.1);tone('sine',f*2,0,.22,.05*v,i*.1);});[1046,1318,1568].forEach(f=>tone('triangle',f,0,.7,.1*v,.44));noise(.5,.06*v,'highpass',7000,0,.44);},
  buy:v=>{[587,740,880,1175].forEach((f,i)=>tone('triangle',f,0,.2,.16*v,i*.07));noise(.35,.07*v,'highpass',6000,0,.2);},
  // Truhen und Level
  crattle:v=>{for(let i=0;i<4;i++){noise(.045,.26*v,'bandpass',1500,700,i*.075);tone('triangle',210+i*18,120,.05,.12*v,i*.075);}},
  copen:v=>{noise(.3,.34*v,'bandpass',420,2400);tone('sine',120,60,.2,.3*v);[523,659,784,1046].forEach((f,i)=>tone('triangle',f,0,.32,.14*v,.08+i*.06));noise(.45,.07*v,'highpass',6500,0,.2);},
  copenbig:v=>{noise(.45,.4*v,'bandpass',300,3200);tone('sine',90,40,.35,.4*v);[392,523,659,784,1046,1318].forEach((f,i)=>{tone('triangle',f,0,.42,.14*v,.08+i*.06);tone('sine',f*2,0,.3,.05*v,.08+i*.06);});noise(.7,.08*v,'highpass',6500,0,.3);},
  cardin:v=>{noise(.09,.24*v,'bandpass',1800,3600);tone('sine',740,990,.12,.14*v,.03);},
  xp:v=>{tone('sine',880,1175,.07,.12*v);},
  key:v=>{tone('triangle',1568,0,.07,.12*v);tone('triangle',2093,0,.12,.1*v,.05);},
  lvlup:v=>{[392,523,659,784].forEach((f,i)=>{tone('square',f,0,.12,.07*v,i*.07);tone('triangle',f,0,.18,.17*v,i*.07);});[1046,1318].forEach(f=>tone('triangle',f,0,.5,.12*v,.3));noise(.4,.07*v,'highpass',6500,0,.3);},
  newhero:v=>{noise(.6,.22*v,'bandpass',400,4000);[523,659,784].forEach((f,i)=>tone('triangle',f,0,.16,.17*v,.1+i*.09));[784,1046,1318,1568].forEach(f=>{tone('triangle',f,0,.9,.1*v,.42);tone('sine',f*2,0,.6,.03*v,.42);});noise(.9,.07*v,'highpass',7000,0,.42);},
  pokal:v=>{[[392,0,.13],[523,.14,.13],[659,.28,.13],[784,.42,.3],[659,.74,.12],[784,.88,.85]].forEach(([f,d,l])=>{tone('square',f,0,l,.05*v,d);tone('triangle',f,0,l+.1,.17*v,d);tone('triangle',f*1.5,0,l,.06*v,d);});[523,1046,1318].forEach(f=>tone('triangle',f,0,.9,.08*v,.88));noise(.9,.06*v,'highpass',7000,0,.88);},
  gift:v=>{noise(.35,.2*v,'bandpass',2500,5200);[784,988,1175,1568,1976].forEach((f,i)=>tone('sine',f,0,.4,.11*v,.18+i*.09));},
  // Silvester: Rakete steigt auf (leises Pfeifen), Knall mit Knistern
  rocket:v=>{tone('sine',620,1750,.55,.05*v);noise(.5,.07*v,'bandpass',1500,3600);},
  pop:v=>{noise(.3,.34*v,'lowpass',1100,110);tone('sine',130,42,.24,.3*v);for(let i=0;i<7;i++)noise(.05,(.11-.011*i)*v,'highpass',4200,0,.16+i*.07+Math.random()*.05);},
  start:v=>{[392,523].forEach((f,i)=>tone('square',f,0,.15,.12*v,i*.15));tone('square',784,0,.4,.14*v,.3);}
};
A.names=Object.keys(S);
A.play=function(name,vol=1){
  if(!A.on||!A.ctx||vol<=.02||A.ctx.state!=='running')return;
  const now=performance.now();if(A.last[name]&&now-A.last[name]<45)return;A.last[name]=now;
  const f=S[name];if(f)try{f(vol);}catch(e){}
};

/* ================= Musik =================
   Kleiner Sequenzer im 16tel-Raster, komplett synthetisch (keine Dateien, läuft offline).
   Stücke: 'menu' (lockerer Groove in C-Dur) und 'battle' (treibend in a-Moll). Jede Welt färbt die
   Kampfmusik anders (Tonart, Tempo, Klangfarbe). In der Schlussphase (setIntensity(1)) wird sie schneller
   und dichter. Jede Spur hat einen eigenen Bus: Beim Wechsel wird der alte Bus ausgeblendet, damit schon
   geplante Töne nicht hart abbrechen. */
const mtof=m=>440*Math.pow(2,(m-69)/12);
const M={on:true,want:null,wantOpt:{},opt:{},cur:null,curKey:'',trk:null,bus:null,out:null,lp:null,timer:null,
  bar:0,step:0,nextT:0,sp:.11,int:0,hidden:false,ducked:false};
function mInit(){if(M.out||!A.ctx)return;const c=A.ctx;
  M.out=c.createGain();M.out.gain.value=1;M.lp=c.createBiquadFilter();M.lp.type='lowpass';M.lp.frequency.value=16000;
  M.lp.connect(M.out);M.out.connect(A.out||c.destination);}
// Ein Ton: w Wellenform, m MIDI-Note, d Dauer, v Lautstärke, f Tiefpass, pluck = kurz abklingend
function mv(t,o){const c=A.ctx,os=c.createOscillator(),g=c.createGain();
  os.type=o.w||'square';os.frequency.setValueAtTime(mtof(o.m),t);if(o.det)os.detune.setValueAtTime(o.det,t);
  let node=os;if(o.f){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(o.f,t);os.connect(fl);node=fl;}
  const a=o.a||.005,d=Math.max(.04,o.d),r=Math.min(o.r||.05,d*.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v,t+a);
  if(o.pluck)g.gain.exponentialRampToValueAtTime(.0006,t+d);
  else{g.gain.setValueAtTime(o.v*.85,t+Math.max(a+.001,d-r));g.gain.linearRampToValueAtTime(0,t+d);}
  node.connect(g);g.connect(o.bus);os.start(t);os.stop(t+d+.05);}
function mNoise(t,dur,v,type,f,bus,q){const c=A.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();
  s.buffer=A.noiseBuf;fl.type=type;fl.frequency.setValueAtTime(f,t);if(q)fl.Q.value=q;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fl);fl.connect(g);g.connect(bus);s.start(t,Math.random()*.5);s.stop(t+dur+.02);}
// Schlagzeug (der Klick macht die Bassdrum auch auf Handy-Lautsprechern hörbar)
function mKick(t,v,bus){const c=A.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';
  o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.22);
  mNoise(t,.02,v*.25,'highpass',2500,bus);}
const mSnare=(t,v,bus)=>{mNoise(t,.14,v*.5,'bandpass',1900,bus,.8);mv(t,{w:'triangle',m:55,d:.08,v:v*.3,pluck:1,bus});};
const mHat=(t,v,bus,open)=>mNoise(t,open?.12:.035,v*.2,'highpass',7800,bus);
const mCrash=(t,v,bus)=>mNoise(t,1.1,v*.2,'highpass',5200,bus);
const chord=(r,mi)=>[r,r+(mi?3:4),r+7];
// Melodie [Takt, 16tel, Note, Länge] in eine Nachschlagetabelle umbauen
function melMap(bars,mel){const m=[];for(let b=0;b<bars;b++)m.push({});for(const [b,s,n,l] of mel)m[b][s]=[n,l];return m;}

const TRACKS={
  menu:{bpm:104,bars:16,vol:.24,
    ch:[[48,0],[45,1],[41,0],[43,0],[48,0],[45,1],[41,0],[43,0],[41,0],[43,0],[40,1],[45,1],[41,0],[43,0],[48,0],[48,0]],
    mel:melMap(16,[[0,0,76,2],[0,2,79,2],[0,4,81,4],[0,10,79,2],[0,12,76,4],[1,0,72,2],[1,2,76,2],[1,4,74,6],[1,12,72,4],
      [2,0,69,2],[2,2,72,2],[2,4,74,4],[2,8,76,2],[2,10,74,2],[2,12,72,4],[3,0,74,6],[3,8,67,2],[3,10,69,2],[3,12,71,4],
      [4,0,76,2],[4,2,79,2],[4,4,84,4],[4,10,81,2],[4,12,79,4],[5,0,76,2],[5,2,79,2],[5,4,81,6],[5,12,79,2],[5,14,76,2],
      [6,0,77,4],[6,4,76,2],[6,6,74,2],[6,8,72,4],[6,12,69,4],[7,0,71,4],[7,4,74,4],[7,8,79,8],
      [8,0,81,8],[8,8,79,8],[9,0,74,8],[9,8,71,8],[10,0,76,8],[10,8,79,8],[11,0,81,12],[11,12,79,4],
      [12,0,81,4],[12,4,79,4],[12,8,77,4],[12,12,76,4],[13,0,74,4],[13,4,76,2],[13,6,77,2],[13,8,79,8],
      [14,0,76,4],[14,4,74,2],[14,6,72,2],[14,8,76,4],[14,12,79,4],[15,0,84,12]]),
    fn(tr,bar,s,t,sp,bus){const [r,mi]=tr.ch[bar],ch=chord(r,mi);
      if(s===0||s===8||(s===10&&bar%2))mKick(t,.5,bus);
      if(s===4||s===12)mSnare(t,.28,bus);
      if(s%2===0)mHat(t,s%4===2?.45:.25,bus);
      const bp={0:[0,3],6:[0,2],8:[7,3],14:[12,2]}[s];
      if(bp)mv(t,{w:'square',m:r+bp[0],d:bp[1]*sp,v:.2,f:650,r:.04,bus});
      if(s%4===2)for(const n of ch)mv(t,{w:'triangle',m:n+24,d:sp*1.6,v:.045,pluck:1,bus});
      const n=tr.mel[bar][s];if(n)mv(t,{w:'square',m:n[0],d:n[1]*sp*.92,v:.085,f:2400,a:.01,r:.07,bus});
      // Schlittenglöckchen zur Weihnachtszeit
      if(M.bells&&s%2===0){const v=s%4===0?1:.55;mNoise(t,.07,.07*v,'highpass',9000,bus);for(const m of[103,107.5,111])mv(t,{w:'sine',m,d:.09,v:.011*v,pluck:1,bus});}}},
  battle:{bpm:136,bars:16,vol:.16,
    ch:[[45,1],[41,0],[48,0],[43,0],[45,1],[41,0],[48,0],[43,0],[38,1],[45,1],[41,0],[40,0],[38,1],[41,0],[43,0],[40,0]],
    mel:melMap(16,[[0,0,69,2],[0,3,72,1],[0,4,76,2],[0,6,81,2],[0,8,79,4],[0,12,76,4],[1,0,77,2],[1,2,76,2],[1,4,72,4],[1,8,69,4],[1,12,72,4],
      [2,0,79,2],[2,2,76,2],[2,4,72,4],[2,8,76,2],[2,10,79,2],[2,12,84,4],[3,0,83,4],[3,4,81,2],[3,6,79,2],[3,8,74,8],
      [4,0,69,2],[4,3,72,1],[4,4,76,2],[4,6,81,2],[4,8,79,4],[4,12,76,4],[5,0,77,2],[5,2,76,2],[5,4,72,4],[5,8,69,4],[5,12,72,4],
      [6,0,79,2],[6,2,76,2],[6,4,72,4],[6,8,76,2],[6,10,79,2],[6,12,84,4],[7,0,83,4],[7,4,86,4],[7,8,79,8],
      [8,0,74,4],[8,4,77,4],[8,8,81,6],[8,14,79,2],[9,0,76,6],[9,6,72,2],[9,8,76,4],[9,12,69,4],
      [10,0,77,4],[10,4,76,2],[10,6,74,2],[10,8,72,4],[10,12,69,4],[11,0,68,4],[11,4,71,4],[11,8,76,8],
      [12,0,81,4],[12,4,79,2],[12,6,77,2],[12,8,76,4],[12,12,74,4],[13,0,72,4],[13,4,74,4],[13,8,77,4],[13,12,81,4],
      [14,0,83,6],[14,6,81,2],[14,8,79,4],[14,12,74,4],[15,0,76,8],[15,8,80,4],[15,12,83,4]]),
    fn(tr,bar,s,t,sp,bus,o){const hot=M.int>0,[r0,mi]=tr.ch[bar],tp=o.tp||0,r=r0+tp,ch=chord(r,mi);
      if(s%4===0)mKick(t,.75,bus);if(s===14&&bar%4===3)mKick(t,.55,bus);
      if(s===4||s===12)mSnare(t,.55*(o.dv||1),bus);
      if(bar%8===7&&s>=13)mSnare(t,.2+.1*(s-12),bus);
      if(s%4===2||(hot&&s%2===1))mHat(t,s%4===2?.7:.35,bus,s===14&&bar%2===1);
      if(s===0&&bar%8===0&&(hot||bar>0))mCrash(t,.45,bus);
      if(s%2===0)mv(t,{w:o.bw||'square',m:r+((s===6||s===14)?12:0),d:sp*1.6,v:.17,f:o.bf||620,r:.03,bus});
      const ai=[0,1,2,1,0,1,2,3,0,1,2,1,0,2,1,3][s];
      mv(t,{w:o.aw||'square',m:(ai===3?ch[0]+12:ch[ai])+24,d:sp*.9,v:hot?.05:.035,f:3000,pluck:1,bus});
      const n=tr.mel[bar][s];if(n&&(bar>=8||hot))mv(t,{w:o.lw||'square',m:n[0]+tp,d:n[1]*sp*.95,v:.075,f:o.lf||2600,a:.008,r:.06,bus});}}
};
// Klangfarbe der Kampfmusik je Welt: tp = Tonart verschieben, bpm, Wellenformen für Bass/Arpeggio/Melodie
const FLAVOR={meadow:{},desert:{tp:-2,bpm:128,lw:'sawtooth',lf:1800},snow:{tp:3,bpm:128,aw:'sine',lw:'triangle',lf:4000},
  autumn:{tp:-1,bpm:132,lw:'triangle',lf:3500},night:{tp:-3,bpm:118,aw:'triangle',lw:'sine',lf:5000,dv:.7},
  volcano:{tp:-4,bpm:146,bw:'sawtooth',bf:800,lw:'sawtooth',lf:2200}};
function mTick(){
  const c=A.ctx;if(!M.trk||!c||c.state!=='running')return;
  if(M.nextT<c.currentTime-.25){M.nextT=c.currentTime+.05;}   // nach Hängern nicht nachholen
  while(M.nextT<c.currentTime+.14){
    if(M.step===0)M.sp=60/(M.trk.bpm*(M.int>0?1.07:1))/4;   // Tempo ändert sich nur am Taktanfang
    try{M.trk.fn(M.trk,M.bar,M.step,M.nextT,M.sp,M.bus,M.opt);}catch(e){}
    M.nextT+=M.sp;if(++M.step>=16){M.step=0;M.bar=(M.bar+1)%M.trk.bars;}
  }
}
function halt(fade){
  if(M.bus&&A.ctx){const b=M.bus,t=A.ctx.currentTime;b.gain.cancelScheduledValues(t);b.gain.setValueAtTime(b.gain.value,t);
    b.gain.linearRampToValueAtTime(0,t+fade);setTimeout(()=>{try{b.disconnect();}catch(e){}},fade*1000+2000);}
  M.bus=null;M.cur=null;M.curKey='';M.trk=null;if(M.timer){clearInterval(M.timer);M.timer=null;}
}
// Stück anfordern: läuft sofort, sobald Ton erlaubt ist (erste Berührung), sonst später über kick()
M.play=function(name,opt={}){
  M.want=name;M.wantOpt=opt;const key=name+JSON.stringify(opt);
  if(!M.on||M.hidden||!A.ctx||A.ctx.state!=='running'||!TRACKS[name])return;
  if(M.cur&&M.curKey===key)return;
  mInit();halt(.5);
  const base=TRACKS[name],fl=name==='battle'?(FLAVOR[opt.theme]||{}):{};
  M.bells=!!AC.season&&AC.season()==='xmas';M.opt=Object.assign({},fl,opt);M.trk=Object.assign({},base,{bpm:fl.bpm||base.bpm});
  const c=A.ctx;M.bus=c.createGain();M.bus.gain.setValueAtTime(0,c.currentTime);M.bus.gain.linearRampToValueAtTime(base.vol,c.currentTime+.4);
  M.bus.connect(M.lp);M.cur=name;M.curKey=key;M.bar=0;M.step=0;M.nextT=c.currentTime+.08;
  M.timer=setInterval(mTick,30);mTick();
};
M.stop=function(fade=.6){M.want=null;halt(fade);};          // bewusst aus (z. B. für die Sieg-Fanfare)
M.kick=function(){if(M.want&&!M.cur)M.play(M.want,M.wantOpt);};  // nach Freigabe/Rückkehr wieder anwerfen
M.setOn=function(on){M.on=!!on;if(M.on)M.kick();else halt(.3);};
// App im Hintergrund: Musik ausblenden, danach schläft die ganze Tonausgabe (spart Akku). A.resume() weckt sie wieder
M.setHidden=function(h){M.hidden=!!h;if(!M.hidden){M.kick();return;}
  halt(.1);const c=A.ctx;if(!c||c.state!=='running')return;
  const nap=()=>{if(M.hidden&&c.state==='running'&&!A.nap){A.nap=true;c.suspend().catch(()=>{});}};
  // Wann die Musik aus ist, meldet das Ende eines stummen Tons. Ein Zeitgeber allein reicht nicht: Verdeckte Seiten bekommen dafür kaum noch Rechenzeit
  try{const o=c.createOscillator(),g=c.createGain();g.gain.value=0;o.connect(g);g.connect(c.destination);o.onended=nap;o.start();o.stop(c.currentTime+.15);}catch(e){}
  setTimeout(nap,300);};
M.setIntensity=function(i){M.int=i;};
// Pause: leiser und dumpfer
M.duck=function(on){M.ducked=!!on;if(!M.out||!A.ctx)return;const t=A.ctx.currentTime;
  M.out.gain.setTargetAtTime(on?.45:1,t,.08);M.lp.frequency.setTargetAtTime(on?700:16000,t,.08);};
M._tracks=TRACKS;AC.Music=M;
AC.Audio=A;
AC.vibrate=function(ms){try{if(!AC.settings||!AC.settings.vib)return;if(navigator.vibrate)navigator.vibrate(ms);
  else if(AC.LADEN==='ios'&&window.Capacitor)Capacitor.nativePromise('Spiel','zittern',{ms:Math.max(...[].concat(ms))}).catch(()=>{});}catch(e){}};   // Safari kennt keine Vibration, die iPhone-App bringt eine mit
})();
