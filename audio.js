/* Arena Clash – Klangeffekte, komplett synthetisch (keine Dateien nötig) */
(function(){
'use strict';
const AC=window.AC;
const A={ctx:null,on:true,last:{},master:null,noiseBuf:null};
A.init=function(){
  if(A.ctx)return;
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A.ctx=new C();
    A.master=A.ctx.createGain();A.master.gain.value=.55;A.master.connect(A.ctx.destination);
    const n=A.ctx.sampleRate,b=A.ctx.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;A.noiseBuf=b;
  }catch(e){A.ctx=null;}
};
A.resume=function(){A.init();if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume().catch(()=>{});};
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
  shot_funke:v=>{noise(.18,.5*v,'lowpass',2500,300);tone('square',140,60,.12,.15*v);},
  shot_nova:v=>{tone('sawtooth',1400,300,.16,.12*v);noise(.08,.25*v,'highpass',3000);},
  shot_brocken:v=>{noise(.25,.25*v,'bandpass',600,200);},
  shot_flora:v=>{for(let i=0;i<3;i++)tone('triangle',900+i*120,500,.07,.12*v,i*.09);},
  shot_volt:v=>{tone('sawtooth',1800,200,.12,.1*v);tone('square',2400,800,.08,.05*v);},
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
  puff:v=>{noise(.6,.35*v,'lowpass',500,120);},
  needles:v=>{for(let i=0;i<4;i++)tone('triangle',1800-i*200,900,.05,.06*v,i*.03);},
  vanish:v=>{noise(.4,.25*v,'bandpass',2000,300);tone('sine',600,150,.3,.08*v);},
  guard:v=>{[523,784,1046].forEach((f,i)=>tone('triangle',f,0,.3,.12*v,i*.07));tone('sine',130,0,.4,.15*v);},
  grow:v=>{tone('sine',200,500,.2,.12*v);noise(.15,.15*v,'lowpass',800,200);},
  hit:v=>tone('square',700,400,.05,.08*v),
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
  kick:v=>{tone('sine',150,60,.12,.45*v);noise(.07,.3*v,'lowpass',1800,400);},
  bounce:v=>{tone('sine',240,140,.06,.18*v);},
  goal:v=>{noise(.9,.25*v,'bandpass',900,2400);[523,659,784,1046,1318,1568].forEach((f,i)=>tone('triangle',f,0,.22,.18*v,i*.07));tone('square',1046,0,.5,.1*v,.45);},
  empty:v=>{tone('square',260,200,.04,.08*v);tone('square',200,150,.04,.06*v,.05);},
  ready:v=>{[659,880,1175].forEach((f,i)=>tone('triangle',f,0,.14,.14*v,i*.06));noise(.2,.08*v,'highpass',5000,0,.12);},
  beat:v=>{tone('sine',70,45,.12,.35*v);tone('sine',65,40,.1,.25*v,.16);},
  win:v=>{[523,659,784,1046,1318].forEach((f,i)=>tone('triangle',f,0,.25,.2*v,i*.11));},
  lose:v=>{[392,330,262,196].forEach((f,i)=>tone('triangle',f,0,.3,.18*v,i*.15));},
  start:v=>{[392,523].forEach((f,i)=>tone('square',f,0,.15,.12*v,i*.15));tone('square',784,0,.4,.14*v,.3);}
};
A.play=function(name,vol=1){
  if(!A.on||!A.ctx||vol<=.02||A.ctx.state!=='running')return;
  const now=performance.now();if(A.last[name]&&now-A.last[name]<45)return;A.last[name]=now;
  const f=S[name];if(f)try{f(vol);}catch(e){}
};
AC.Audio=A;
AC.vibrate=function(ms){try{if(AC.settings&&AC.settings.vib&&navigator.vibrate)navigator.vibrate(ms);}catch(e){}};
})();
