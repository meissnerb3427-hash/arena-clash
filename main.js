/* Arena Clash – Menüs, Steuerung, Spielablauf, Multiplayer */
(function(){
'use strict';
const AC=window.AC,T=AC.T,BR=AC.BRAWLERS,MODES=AC.MODES,clamp=AC.clamp,dist=AC.dist,Audio=AC.Audio,Music=AC.Music;
const $=id=>document.getElementById(id);

/* ================= Profil ================= */
const KEY='arenaclash2_profile';
let P;
function defaults(){return{name:'Spieler'+Math.floor(100+Math.random()*900),trophies:0,bt:{},sel:'funke',mode:'showdown',games:0,wins:0,
  settings:{sound:1,music:1,vib:1,lvl:3,all:0,shake:1,cb:0},seen:{}};}
try{P=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){P=null;}
const oldSet=(P&&P.settings)||{};
P=Object.assign(defaults(),P||{});P.settings=Object.assign(defaults().settings,P.settings||{});
// Alte Profile hatten Leicht/Normal/Schwer (0/1/2): in Bot-Stufe 2/4/7 umrechnen
if(oldSet.lvl==null&&oldSet.diff!=null)P.settings.lvl=AC.levelOfDiff(oldSet.diff);
P.settings.lvl=clamp(Math.round(P.settings.lvl)||3,1,10);delete P.settings.diff;
if(!BR[P.sel])P.sel='funke';if(!MODES[P.mode])P.mode='showdown';
function save(){try{localStorage.setItem(KEY,JSON.stringify(P));}catch(e){}}
AC.settings=P.settings;Audio.on=!!P.settings.sound;Music.setOn(P.settings.music);AC.setPalette(P.settings.cb);
const isUnlocked=k=>!!P.settings.all||P.trophies>=BR[k].unlock;
const cleanName=s=>String(s||'').replace(/[<>&"']/g,'').trim().slice(0,12)||'Spieler';

let touchMode=matchMedia('(pointer:coarse)').matches,rotDismissed=false;
/* ================= UI-Helfer ================= */
let screen='home';const navStack=[];
const MENU_SCREENS=['home','brawlers','modes','friends','lobby'];   // hier läuft die Menü-Musik
function show(id,push=true){
  if(push&&screen&&screen!==id&&screen!=='game')navStack.push(screen);
  document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));
  screen=id;$('pauseBtn').style.display=$('emoBtn').style.display=id==='game'?'grid':'none';if(id!=='game')emoPanel(false);
  if(id==='home')renderHome();if(id==='brawlers'){renderBrawlers();const c=$('bgrid').querySelector('.sel');if(c)c.scrollIntoView({block:'nearest'});}if(id==='modes')renderModes();
  if(id==='friends'){$('fName').value=P.name;$('fStatus').textContent=window.top!==window.self&&!/[?&]local=1/.test(location.search)?'Hinweis: In der Vorschau bei Claude ist der Multiplayer gesperrt. Nutze die installierte App oder die Web-App.':'';}
  if(MENU_SCREENS.includes(id))Music.play('menu');if(id!=='game')Music.duck(false);
  checkRotate();
}
function back(){let t=navStack.pop()||'home';if(t==='lobby'&&!L)t='home';show(t,false);}
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{Audio.play('click');back();});
let toastT=null;
function toast(msg,ms=2600){const t=$('toast');t.textContent=msg;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms);}
function confirmBox(text,info=false){return new Promise(res=>{$('cText').textContent=text;$('confirm').classList.add('on');
  $('cNo').style.display=info?'none':'';$('cYes').textContent=info?'OK':'JA';$('cYes').className=info?'btn':'btn red';
  $('cYes').onclick=()=>{$('confirm').classList.remove('on');res(true);};$('cNo').onclick=()=>{$('confirm').classList.remove('on');res(false);};});}
const infoBox=text=>confirmBox(text,true);
document.addEventListener('pointerdown',()=>Audio.resume(),{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('button'))Audio.play('click',.6);});

/* ================= Zeichnen für Menüs ================= */
/* Standbild einer Figur. Klasse 'pic': Zeichenfläche ist per CSS 1,35-mal so groß wie ihr Platz, damit Waffen nicht abgeschnitten werden */
function portrait(cv,type,ang=.6,locked=false){
  const g=cv.getContext('2d'),k=cv.classList.contains('pic')?1.35:1,s=cv.width/120/k,o=60*(k-1)*s;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
  g.setTransform(s,0,0,s,o,o);
  const gr=g.createRadialGradient(60,70,5,60,70,58);gr.addColorStop(0,BR[type].color+'66');gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(0,0,120,120);
  g.translate(60,70);g.scale(1.9,1.9);if(locked)g.filter='brightness(.25)';
  AC.drawBrawler(g,type,ang,0,{t:1,mv:0,noBlink:1});g.filter='none';
}
function modeIcon(cv,mode){
  const g=cv.getContext('2d'),w=cv.width;g.clearRect(0,0,w,w);g.save();g.translate(w/2,w/2);const s=w/80;g.scale(s,s);
  g.fillStyle=MODES[mode].color;g.beginPath();g.arc(0,0,36,0,7);g.fill();g.strokeStyle='#120a33';g.lineWidth=4;g.stroke();
  if(mode==='showdown'){g.fillStyle='#fff';g.beginPath();g.arc(0,-4,18,0,7);g.fill();g.fillRect(-10,8,20,10);g.fillStyle='#1a0f3a';g.beginPath();g.arc(-7,-4,5,0,7);g.arc(7,-4,5,0,7);g.fill();g.fillRect(-6,12,3,6);g.fillRect(3,12,3,6);}
  else if(mode==='gems'){g.fillStyle='#fff';g.beginPath();g.moveTo(0,-22);g.lineTo(16,-6);g.lineTo(0,22);g.lineTo(-16,-6);g.closePath();g.fill();g.fillStyle='#e2c4ff';g.beginPath();g.moveTo(0,-22);g.lineTo(16,-6);g.lineTo(0,-6);g.closePath();g.fill();}
  else if(mode==='bounty'){g.fillStyle='#fff';AC.star(g,0,0,22);g.fill();}
  else if(mode==='zone'){g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.ellipse(0,13,23,10,0,0,7);g.stroke();g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(-3,14);g.lineTo(-3,-24);g.stroke();
    g.fillStyle='#fff';g.beginPath();g.moveTo(-1,-26);g.lineTo(21,-18);g.lineTo(-1,-7);g.closePath();g.fill();}
  else{g.scale(1.9,1.9);AC.drawBall(g,{x:0,y:1,vx:0,vy:0},0,true);}
  g.restore();
}
let showT=0,menuT=0,resultAnim=null;
/* Animierte Figur für Menüs: atmet, blinzelt, schaut sich um und hüpft ab und zu.
   win = jubelt (springt), sad = lässt den Kopf hängen, ring = goldener Ring am Boden (Startbildschirm)
   Die Zeichenfläche ist per CSS (.fig) 1,55-mal so groß wie ihr Platz im Menü, damit Hüte und Waffen auch beim Springen nicht abgeschnitten werden.
   Maße in Figuren-Einheiten: Fläche 121 breit, Boden bei 73 % der Höhe. */
function animPortrait(cv,type,t,o={}){
  const g=cv.getContext('2d'),W=cv.width,s=W/121;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,W);
  const gr=g.createRadialGradient(W/2,W*.58,4*s,W/2,W*.58,38*s);gr.addColorStop(0,BR[type].color+(o.locked?'33':'88'));gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(0,0,W,W);
  let jump=0,sq=0;
  if(o.win){const p=t%1.1;jump=p<.55?Math.sin(p/.55*Math.PI):0;sq=p>=.55&&p<.75?Math.sin((p-.55)/.2*Math.PI):0;}
  else if(!o.sad&&!o.locked){const p=t%5;jump=p<.45?Math.sin(p/.45*Math.PI)*.55:0;sq=p>=.45&&p<.6?Math.sin((p-.45)/.15*Math.PI)*.6:0;}
  g.translate(W/2,W*.73);g.scale(s,s);
  const sh=1-jump*.35;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,19.6*sh,5.2*sh,0,0,7);g.fill();
  if(o.ring){g.strokeStyle='#ffd23f88';g.lineWidth=.9;g.beginPath();g.ellipse(0,0,22.4,6.3,0,0,7);g.stroke();}
  g.scale(1+sq*.12,1-sq*.12);g.translate(0,-15-jump*18);
  if(o.locked)g.filter='brightness(.25)';
  const ang=o.sad?1+Math.sin(t*.8)*.14:.25+Math.sin(t*.7)*.75;
  AC.drawBrawler(g,type,ang,0,{t,mv:0,atk:jump>.25&&!o.sad?1:0,sad:o.sad,noBlink:o.locked});
  g.filter='none';
}
function drawShowcase(dt){
  showT+=dt;menuT+=dt;
  if(screen==='home'){const cv=$('show');if(cv)animPortrait(cv,P.sel,showT,{ring:1});}
  else if(screen==='brawlers'&&detailSel){const cv=$('bdetail').querySelector('canvas');if(cv)animPortrait(cv,detailSel,menuT,{locked:!isUnlocked(detailSel)});}
  else if(screen==='result'&&resultAnim){animPortrait($('rCv'),resultAnim.type,menuT,resultAnim);}
}

/* ================= Startbildschirm ================= */
function nextUnlock(){return AC.BRAWLER_KEYS.filter(k=>BR[k].unlock>P.trophies).sort((a,b)=>BR[a].unlock-BR[b].unlock)[0];}
function renderHome(){
  $('pName').textContent=P.name;$('pTro').textContent=P.trophies;renderLevels();
  $('bName').textContent=BR[P.sel].name;$('bRole').textContent=BR[P.sel].role+(P.bt[P.sel]?' · '+P.bt[P.sel]+' Trophäen':'');
  $('modeName').textContent=MODES[P.mode].name;$('modeShort').textContent=MODES[P.mode].short;modeIcon($('modeIcon'),P.mode);
  const n=nextUnlock(),road=$('road');road.textContent='';
  if(n&&!P.settings.all){const prev=AC.BRAWLER_KEYS.map(k=>BR[k].unlock).filter(u=>u<=P.trophies).reduce((a,b)=>Math.max(a,b),0);
    const k=clamp((P.trophies-prev)/(BR[n].unlock-prev),0,1);
    road.append('Nächster Brawler: '+BR[n].name+' bei '+BR[n].unlock+' Trophäen');
    const bar=document.createElement('div');bar.className='bar';const i=document.createElement('i');i.style.width=(k*100)+'%';bar.append(i);road.append(bar);}
  else road.textContent='Alle Brawler freigeschaltet. Jag jetzt Trophäen!';
}
$('toBrawlers').onclick=()=>{brawlerReturn=null;show('brawlers');};
$('toModes').onclick=()=>show('modes');
$('toFriends').onclick=()=>show('friends');
$('playBtn').onclick=()=>{tryFullscreen();startOffline();};
$('profBtn').onclick=()=>openSettings();
$('setBtn').onclick=()=>openSettings();

/* ================= Brawler-Auswahl ================= */
let brawlerReturn=null,detailSel=null;
function renderBrawlers(){
  const grid=$('bgrid');grid.textContent='';detailSel=detailSel&&BR[detailSel]?detailSel:P.sel;
  const n=nextUnlock();$('unlockInfo').textContent=P.settings.all?'Alle frei (Einstellungen)':n?'Nächster: '+BR[n].name+' bei '+BR[n].unlock+' Trophäen':'';
  for(const k of AC.BRAWLER_KEYS){const b=BR[k],un=isUnlocked(k);
    const d=document.createElement('div');d.className='bc'+(k===detailSel?' sel':'');d.tabIndex=0;
    const cv=document.createElement('canvas');cv.width=256;cv.height=256;cv.className='pic';d.append(cv);
    const nm=document.createElement('div');nm.className='n';nm.textContent=b.name;nm.style.color=b.light;d.append(nm);
    const r=document.createElement('div');r.className='r';r.textContent=b.role+(un&&P.bt[k]?' · '+P.bt[k]:'');d.append(r);
    if(!un){const l=document.createElement('div');l.className='lock';l.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="#ffd23f"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
      const s=document.createElement('span');s.textContent=b.unlock+' Trophäen';l.append(s);d.append(l);}
    d.setAttribute('role','button');d.setAttribute('aria-label',b.name+', '+b.role+(un?'':', gesperrt bis '+b.unlock+' Trophäen'));
    d.onclick=()=>{const kb=document.activeElement===d;detailSel=k;renderBrawlers();if(kb){const c=$('bgrid').children[AC.BRAWLER_KEYS.indexOf(k)];if(c)c.focus();}};
    grid.append(d);portrait(cv,k,.6,!un);
  }
  renderDetail();
}
function renderDetail(){
  const k=detailSel,b=BR[k],un=isUnlocked(k),box=$('bdetail'),el=document.createElement('div');box.textContent='';el.className='dbody';box.append(el);
  const cv=document.createElement('canvas');cv.width=420;cv.height=420;cv.className='fig';el.append(cv);animPortrait(cv,k,menuT,{locked:!un});
  const h=document.createElement('h2');h.textContent=b.name;h.style.color=b.light;el.append(h);
  const sub=document.createElement('div');sub.className='sub';sub.textContent=b.role+(un?P.bt[k]?' · '+P.bt[k]+' Trophäen':'':' · gesperrt bis '+b.unlock+' Trophäen');el.append(sub);
  const stats=[['Leben',b.hp,b.hp/6000],['Tempo',b.speed>=200?'sehr schnell':b.speed>=180?'schnell':b.speed>=165?'normal':'langsam',b.speed/215],
    ['Reichweite',b.range>=600?'sehr weit':b.range>=450?'weit':b.range>=350?'mittel':'kurz',b.range/650],['Nachladen',String(b.reload).replace('.',',')+' s',clamp((2.2-b.reload)/1.1,.1,1)]];
  for(const[n,v,f]of stats){const r=document.createElement('div');r.className='stat';const a=document.createElement('span');a.textContent=n+': '+v;
    const bar=document.createElement('div');bar.className='b';const i=document.createElement('i');i.style.width=Math.round(f*100)+'%';bar.append(i);r.append(a,bar);el.append(r);}
  for(const[t,txt]of[['Angriff',b.atk],['Super',b.sup]]){const a=document.createElement('div');a.className='ab';const bb=document.createElement('b');bb.textContent=t;const p=document.createElement('p');p.textContent=txt;a.append(bb,p);el.append(a);}
  const btn=document.createElement('button');btn.className='btn';
  if(!un){btn.textContent='GESPERRT';btn.disabled=true;}
  else if(k===P.sel){btn.textContent='AUSGEWÄHLT';btn.className='btn green';}
  else btn.textContent='AUSWÄHLEN';
  btn.onclick=()=>{P.sel=k;save();if(brawlerReturn==='lobby'){lobbyPick(k);show('lobby',false);navStack.length=0;navStack.push('home');}else renderBrawlers();};
  box.append(btn);
}

/* ================= Modi ================= */
function renderModes(){
  const g=$('mgrid');g.textContent='';
  for(const k of AC.MODE_KEYS){const m=MODES[k],d=document.createElement('div');d.className='mc'+(k===P.mode?' sel':'');d.tabIndex=0;
    d.style.background=`linear-gradient(${m.color},${m.color}aa 60%,#2a1d63)`;
    const cv=document.createElement('canvas');cv.width=180;cv.height=180;d.append(cv);modeIcon(cv,k);
    const n=document.createElement('div');n.className='n';n.textContent=m.name;const s=document.createElement('div');s.className='s';s.textContent=m.short;
    if(k==='zone'&&!P.seen.m_zone){const w=document.createElement('span');w.className='new';w.textContent='NEU';d.append(w);}
    const p=document.createElement('p');p.textContent=m.desc;d.append(n,s,p);
    d.setAttribute('role','button');d.setAttribute('aria-label',m.name+': '+m.short);
    d.onclick=()=>{P.mode=k;save();back();};g.append(d);}
}

/* ================= Einstellungen ================= */
function openSettings(){
  $('sName').value=P.name;
  document.querySelectorAll('#settings .seg').forEach(seg=>{const key=seg.dataset.key;
    seg.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',String(P.settings[key])===b.dataset.v);
      b.onclick=()=>{P.settings[key]=+b.dataset.v;Audio.on=!!P.settings.sound;Music.setOn(P.settings.music);AC.setPalette(P.settings.cb);save();openSettings();};});});
  renderLevels();
  $('settings').classList.add('on');
}
/* Bot-Stufe 1–10: Knöpfe in den Einstellungen und −/+ auf dem Startbildschirm */
const lvlText=l=>'Stufe '+l+' · '+AC.BOT_LEVEL_NAMES[l];
function setLevel(l){P.settings.lvl=clamp(l,1,10);save();renderLevels();}
function renderLevels(){
  const l=P.settings.lvl,box=$('lvls');
  if(box){box.textContent='';
    for(let i=1;i<=10;i++){const b=document.createElement('button');b.textContent=i;b.style.setProperty('--c','hsl('+(125-(i-1)*13.5)+',62%,40%)');
      b.className=i===l?'on':'';b.setAttribute('aria-label','Bot-Stufe '+i+': '+AC.BOT_LEVEL_NAMES[i]);b.onclick=()=>setLevel(i);box.append(b);}}
  if($('lvlName'))$('lvlName').textContent=lvlText(l);
  if($('lvlHome')){$('lvlHome').textContent=l;$('lvlChip').title=lvlText(l);$('lvlChip').style.setProperty('--c','hsl('+(125-(l-1)*13.5)+',62%,40%)');}
}
$('lvlDown').onclick=()=>{setLevel(P.settings.lvl-1);toast('Bots: '+lvlText(P.settings.lvl));};
$('lvlUp').onclick=()=>{setLevel(P.settings.lvl+1);toast('Bots: '+lvlText(P.settings.lvl));};
$('setClose').onclick=()=>{P.name=cleanName($('sName').value);save();$('settings').classList.remove('on');if(screen==='home')renderHome();};
$('resetBtn').onclick=async()=>{$('settings').classList.remove('on');if(await confirmBox('Alle Trophäen und Freischaltungen löschen?')){const n=P.name;P=defaults();P.name=n;AC.settings=P.settings;save();renderHome();toast('Fortschritt gelöscht');}};

/* ================= Eingabe ================= */
const cv=$('game'),renderer=new AC.Renderer(cv);
let W=0,H=0,DPR=1,inset={t:0,r:0,b:0,l:0};
function resize(){DPR=AC.lowFx?1:Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';renderer.dpr=DPR;
  const s=getComputedStyle($('safe'));inset={t:parseFloat(s.paddingTop)||0,r:parseFloat(s.paddingRight)||0,b:parseFloat(s.paddingBottom)||0,l:parseFloat(s.paddingLeft)||0};checkRotate();}
addEventListener('resize',resize);resize();
const keys=new Set(),mouse={x:0,y:0,down:false,seen:false};
const sticks={move:null,aim:null};let superTouch=null;
const superBtn={x:0,y:0,r:40};
addEventListener('keydown',e=>{const act=e.key==='Enter'||e.key===' ',el=e.target;
  if(act&&e.repeat&&el.closest&&el.closest('button,a,.bc,.mc')){e.preventDefault();return;}  // gehaltene Taste = nur ein Klick
  if(act&&!S&&el.classList&&(el.classList.contains('bc')||el.classList.contains('mc'))){e.preventDefault();el.click();}},true);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys.add(e.code);
  if(e.code==='Space'&&S){e.preventDefault();doSuper(mouseAim());}
  if(S&&screen==='game'&&!e.repeat){const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);   // 1–8 = Emote sofort, E = Auswahl
    if(n)doEmote(n[1]-1);else if(e.code==='KeyE'&&!S.paused)emoPanel(!emoOpen());}
  if(e.code==='Escape'&&!e.repeat){const on=id=>$(id).classList.contains('on');
    if(on('confirm'))($('cNo').style.display==='none'?$('cYes'):$('cNo')).click();   // Dialog: Nein bzw. OK
    else if(on('settings'))$('setClose').click();
    else if(S){if(emoOpen())emoPanel(false);else if(on('pause'))$('resume').click();else openPause();}                    // im Spiel: Pause an/aus
    else if(['brawlers','modes','friends'].includes(screen))back();}});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();mouse.down=false;});
// App im Hintergrund (z. B. Anruf oder andere App): Musik aus und ein Offline-Spiel anhalten
document.addEventListener('visibilitychange',()=>{Music.setHidden(document.hidden);if(!document.hidden&&Audio.ctx)Audio.resume();
  if(document.hidden){keys.clear();mouse.down=false;sticks.move=sticks.aim=null;superTouch=null;if(S&&S.kind==='offline'&&!S.paused&&!S.view.over)openPause();}});
cv.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.seen=true;touchMode=false;});
cv.addEventListener('mousedown',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.seen=true;touchMode=false;emoPanel(false);if(!S)return;
  // Klick = ein Schuss; erst wer die Taste hält, bekommt nach 340 ms das Dauerfeuer (vorher feuerte ein Klick oft doppelt)
  if(e.button===2)doSuper(mouseAim());else{mouse.down=true;S.lastAuto=performance.now();doFire(mouseAim());}});
addEventListener('mouseup',e=>{if(e.button===0)mouse.down=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function toWorld(sx,sy){return{x:(sx-W/2)/cam.scale+cam.x,y:(sy-H/2)/cam.scale+cam.y};}
function mouseAim(){const me=S&&S.me;if(!me)return null;const w=toWorld(mouse.x,mouse.y);return{a:Math.atan2(w.y-me.y,w.x-me.x),d:dist(me.x,me.y,w.x,w.y)};}
function stickAim(s,range){const dx=s.x-s.ox,dy=s.y-s.oy,l=Math.hypot(dx,dy);return{a:Math.atan2(dy,dx),d:clamp(l/70,.12,1)*range,l};}
function autoAim(sup){
  const me=S.me,v=S.view,range=BR[me.type].range*(sup?1.15:1.05);let best=null,bd=range;
  if(carrying()){const gx=v.MW*T/2,gy=me.team===0?T*.4:v.MH*T-T*.4;return{a:Math.atan2(gy-me.y,gx-me.x),d:dist(me.x,me.y,gx,gy)};}
  for(const u of v.units){if(!u.alive||u.id===me.id||(v.teams&&u.team===me.team)||!v.visibleTo(u,me))continue;const d=dist(me.x,me.y,u.x,u.y);if(d<bd){bd=d;best=u;}}
  if(!best)for(const t of v.turrets){if(t.team===me.team)continue;const d=dist(me.x,me.y,t.x,t.y);if(d<bd){bd=d;best=t;}}
  if(best)return{a:Math.atan2(best.y-me.y,best.x-me.x),d:bd};
  if(v.mode==='showdown'){let bx=null,bb=range;const cx=Math.floor(me.x/T),cy=Math.floor(me.y/T),R=Math.ceil(range/T);
    for(let dx=-R;dx<=R;dx++)for(let dy=-R;dy<=R;dy++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=v.MW||y>=v.MH||v.map[y*v.MW+x]!==4)continue;
      const d=dist(me.x,me.y,x*T+T/2,y*T+T/2);if(d<bb){bb=d;bx={x:x*T+T/2,y:y*T+T/2};}}
    if(bx)return{a:Math.atan2(bx.y-me.y,bx.x-me.x),d:bb};}
  if(sup&&me.type==='flora')return{a:me.ang,d:0};
  return{a:me.ang,d:range*.8};
}
cv.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault();touchMode=true;mouse.seen=false;Audio.resume();emoPanel(false);if(!S)return;
  for(const t of e.changedTouches){const x=t.clientX,y=t.clientY,o={id:t.identifier,ox:x,oy:y,x,y,t0:performance.now()};
    if(dist(x,y,superBtn.x,superBtn.y)<superBtn.r+16&&!superTouch){
      // Super noch nicht geladen: Ziehen vom Stern aus ist ein normaler Schuss (sonst ginge er verloren), Antippen zeigt den Ladestand
      if(S.me&&S.me.sup<1&&!sticks.aim){o.star=true;sticks.aim=o;}else superTouch=o;}
    else if(x<W*.45){if(!sticks.move)sticks.move=o;}
    else if(!sticks.aim)sticks.aim=o;}
},{passive:false});
cv.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();
  for(const t of e.changedTouches)for(const s of[sticks.move,sticks.aim,superTouch])if(s&&s.id===t.identifier){s.x=t.clientX;s.y=t.clientY;}
},{passive:false});
function touchEnd(e){if(e.cancelable)e.preventDefault();
  for(const t of e.changedTouches){const id=t.identifier;
    if(sticks.move&&sticks.move.id===id)sticks.move=null;
    if(sticks.aim&&sticks.aim.id===id){const s=sticks.aim;sticks.aim=null;if(S&&S.me){const a=stickAim(s,BR[S.me.type].range);if(a.l>20)doFire(a);else if(s.star)noSuper();else doFire(autoAim(false));}}
    if(superTouch&&superTouch.id===id){const s=superTouch;superTouch=null;if(S&&S.me){const a=stickAim(s,AC.AIM[S.me.type].s.r);doSuper(a.l>20?a:autoAim(true));}}
  }}
cv.addEventListener('touchend',touchEnd,{passive:false});cv.addEventListener('touchcancel',touchEnd,{passive:false});
function currentAim(){
  if(!S||!S.me)return null;
  if(sticks.aim){const a=stickAim(sticks.aim,BR[S.me.type].range);if(a.l>20)return{a:a.a,d:a.d,sup:false};}
  if(superTouch){const a=stickAim(superTouch,AC.AIM[S.me.type].s.r);if(a.l>20)return{a:a.a,d:a.d,sup:true};}
  if(!touchMode&&mouse.seen){const m=mouseAim();return m&&{a:m.a,d:m.d,sup:false};}
  return null;
}
function moveInput(){
  let mx=0,my=0;
  if(keys.has('KeyW')||keys.has('ArrowUp'))my-=1;if(keys.has('KeyS')||keys.has('ArrowDown'))my+=1;
  if(keys.has('KeyA')||keys.has('ArrowLeft'))mx-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))mx+=1;
  if(sticks.move){const dx=sticks.move.x-sticks.move.ox,dy=sticks.move.y-sticks.move.oy,l=Math.hypot(dx,dy);if(l>8){mx=dx/Math.max(l,50);my=dy/Math.max(l,50);}}
  return[mx,my];
}
function aimTarget(aim){const me=S.me;return{a:aim.a,x:me.x+Math.cos(aim.a)*aim.d,y:me.y+Math.sin(aim.a)*aim.d};}
function carrying(){return!!(S&&S.view.ball&&S.view.ballCarrierId()===S.me.id);}
function doFire(aim){if(!S||!S.me||!aim||!S.me.alive||S.paused)return;
  if(S.me.ammo<1&&!carrying()){renderer.emptyAt=performance.now()/1000;Audio.play('empty',.6);return;}
  const t=aimTarget(aim);S.fire(t.a,t.x,t.y);}
/* ----- Emotes (Sprechblasen) ----- */
// Knopf, der auch reagiert, während ein anderer Finger schon auf dem Steuerkreis liegt (dann gibt es sonst keinen Klick)
function onTap(el,fn){el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();touchMode=true;Audio.resume();Audio.play('click',.6);fn();},{passive:false});el.addEventListener('click',fn);}
let emoT=0;const emoOpen=()=>$('emoPanel').classList.contains('on');
function emoPanel(on){const p=$('emoPanel');if(on===emoOpen())return;p.classList.toggle('on',on);$('emoBtn').setAttribute('aria-expanded',on);
  if(!on){if(p.contains(document.activeElement))document.activeElement.blur();return;}
  emoT=performance.now();document.body.classList.toggle('touch',touchMode);
  if(!p.children.length)AC.EMOTES.forEach((e,i)=>{const b=document.createElement('button'),c=document.createElement('canvas'),k=document.createElement('b');
    c.width=128;c.height=116;k.textContent=i+1;b.setAttribute('aria-label',e.name);b.title=e.name+' (Taste '+(i+1)+')';b.append(c,k);onTap(b,()=>doEmote(i));p.append(b);});}
function drawEmoPanel(t){if(!emoOpen())return;if(performance.now()-emoT>7000||!S.me.alive||S.paused){emoPanel(false);return;}
  [...$('emoPanel').children].forEach((b,i)=>{const g=b.firstChild.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,116);g.setTransform(2,0,0,2,64,58);AC.drawEmote(g,i,S.me.type,t,52);});}
function doEmote(i){emoPanel(false);if(!S||!S.me||!S.me.alive||S.paused||!AC.EMOTES[i])return;
  const t=performance.now();if(t-(S.emoT||-1e9)<AC.EMOTE.cool*1000+60)return;S.emoT=t;S.emote(i);}
onTap($('emoBtn'),()=>{if(S&&S.me.alive)emoPanel(!emoOpen());});
// Super noch nicht bereit: kurz zeigen, wie weit er geladen ist
function noSuper(){const me=S&&S.me;if(!me||!me.alive||S.paused||S.view.over)return;Audio.play('empty',.5);fx.text(me.x,me.y-62,'Super '+Math.floor(me.sup*100)+' %','#ffe9a0',false,'st'+me.id);}
function doSuper(aim){if(!S||!S.me||!aim||!S.me.alive||S.paused)return;if(S.me.sup<1){noSuper();return;}const t=aimTarget(aim);S.sup(t.a,t.x,t.y);}

/* ================= Spielsitzung ================= */
let S=null,fx=new AC.FX(),cam={x:0,y:0,scale:1};
const ui={touch:false,sticks,superTouch:null,superBtn,pauseH:56,banner:null,net:'',spectating:false,moveHome:{x:110,y:0},aimHome:{x:0,y:0}};
function beginGame(view,me,kind,extra={}){
  S=Object.assign({view,me,kind,paused:false,endAt:null,sendT:0,snapT:0,pingT:0,rtt:0},extra);
  fx=new AC.FX();renderer._fx=fx;renderer.setMap(view);
  if(view.mode==='ball'){fx.ballHintOk=(P.seen.ball||0)<3;P.seen.ball=(P.seen.ball||0)+1;}
  cam.x=me.x;cam.y=me.y;sticks.move=sticks.aim=null;superTouch=null;keys.clear();mouse.down=false;
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  const sm='m_'+view.mode,first=(P.seen[sm]||0)<2;P.seen[sm]=(P.seen[sm]||0)+1;   // Die ersten zwei Runden je Modus steht beim Start die Aufgabe statt des Kartennamens
  ui.banner={text:'LOS!',sub:first?MODES[view.mode].goal:view.mapName||'',color:'#ffd23f',life:first?3:2.2};ui.hint=!P.seen.controls;P.seen.controls=1;save();
  show('game');Audio.play('start');Music.setIntensity(0);Music.play('battle',{theme:view.theme});requestWake();
}
function camTarget(){
  const v=S.view,me=S.me;
  if(me.alive||v.teams){ui.spectating=false;return me;}
  ui.spectating=true;
  let t=S.specId&&v.unitById(S.specId);if(!t||!t.alive){t=v.units.find(u=>u.alive);S.specId=t&&t.id;}
  return t||me;
}
function stepGame(dt){
  const v=S.view,me=S.me;
  if(S.kind!=='client'){
    if(!S.paused){
      const[mx,my]=moveInput();me.ctrl.mx=mx;me.ctrl.my=my;
      const aim=currentAim();if(aim&&me.alive&&!me.dash)me.ang=aim.a;else if(Math.hypot(mx,my)>.1&&me.alive)me.ang=Math.atan2(my,mx);
      if(mouse.down&&!touchMode&&me.alive&&me.ammo>=1&&!carrying()&&performance.now()-(S.lastAuto||0)>340){S.lastAuto=performance.now();doFire(mouseAim());}
      // Treffer-Stopp: offline hält die Welt kurz an (im Mehrspieler nicht, sonst ruckelt es für alle)
      if(fx.hitstop>0&&S.kind==='offline')fx.hitstop-=dt;else{fx.hitstop=0;v.update(dt);}
      const evs=v.events.splice(0);fx.process(evs,v,me,Audio);
      const tc=v.tileChanges.splice(0);if(tc.length)renderer.buildMini();
      if(S.kind==='host'){S.pendEv.push(...evs.filter(e=>e.k!=='over'));S.pendTC.push(...tc);hostNet(dt);}
      me.respawnIn=me.respawnAt?me.respawnAt-v.time:0;
      if(v.over&&!S.endAt){S.endAt=performance.now()+1600;S.result=v.result;
        if(S.kind==='host'){hostNet(1);L.net.broadcast({t:'end',result:v.result});}}
    }
  }else{fx.hitstop=0;clientStep(dt);}
  fx.update(dt);
  if(!S)return;
  if(fx.banner){ui.banner=fx.banner;fx.banner=null;}
  // Super bereit: einmal deutlich melden
  const rdy=me.alive&&me.sup>=1;
  if(rdy&&!S.supReady){fx.text(me.x,me.y-84,'SUPER BEREIT!','#ffd23f',true,'st'+me.id);Audio.play('ready',.8);AC.vibrate(40);}
  S.supReady=rdy;
  // Schlussphase: Musik wird schneller (letzte 30 s, Edelstein-Countdown, letztes Duell im Showdown)
  Music.setIntensity(!v.over&&((v.teams&&v.timeLeft<30)||v.countdown||(v.hold&&Math.max(...v.score)>=80)||(!v.teams&&v.units.filter(u=>u.alive).length<=2))?1:0);
  // Herzschlag bei wenig Leben
  if(me.alive&&me.hp<me.maxHp*.35&&!v.over){S.beatT=(S.beatT||0)-dt;if(S.beatT<=0){S.beatT=.85;Audio.play('beat',.7);}}else S.beatT=0;
  if(ui.banner){ui.banner.life-=dt;if(ui.banner.life<=0)ui.banner=null;}
  if(v.mode==='gems'&&v.countdown&&!S.cdShown){S.cdShown=true;const mine=v.countdown.team===me.team;ui.banner={text:mine?'Haltet durch!':'Achtung!',color:mine?'#5bd0ff':'#ff6b6b',life:1.5};}
  if(!v.countdown)S.cdShown=false;
  // Kamera blickt etwas in Zielrichtung voraus (Maus: Richtung Mauszeiger; Handy: nur bei längerem Zielen)
  const t=camTarget(),k=Math.min(1,dt*7);let lx=0,ly=0;
  if(t===me&&me.alive&&!S.paused){
    if(!touchMode&&mouse.seen){lx=clamp((mouse.x-W/2)/cam.scale*.22,-170,170);ly=clamp((mouse.y-H/2)/cam.scale*.22,-120,120);}
    else if(sticks.aim&&performance.now()-sticks.aim.t0>250){const a=stickAim(sticks.aim,1);if(a.l>20){const r=Math.min(BR[me.type].range,650)*.28;lx=Math.cos(a.a)*r;ly=Math.sin(a.a)*r;}}}
  cam.x+=(t.x+lx-cam.x)*k;cam.y+=(t.y+ly-cam.y)*k;
  // Zoom: die lange Seite zeigt etwa 1000 (Team) bzw. 1150 (Showdown) Pixel der Welt. Auf sehr breiten Handys quer
  // wäre der Blick nach oben/unten sonst zu kurz, deshalb zeigt die kurze Seite immer mindestens 480 bzw. 520 Pixel (10–11 Kacheln)
  cam.scale=Math.min(Math.max(W,H)/(v.teams?1000:1150),Math.min(W,H)/(v.teams?480:520));
  // In der Torjagd darf die Kamera weiter über den Rand, damit die Tore nicht unter der Anzeige oben verschwinden
  const hw=W/2/cam.scale,hh=H/2/cam.scale,mw=v.MW*T,mh=v.MH*T,pad=T*.5,padY=v.mode==='ball'?T*2.2:pad;
  cam.x=mw+2*pad<=2*hw?mw/2:clamp(cam.x,hw-pad,mw-hw+pad);cam.y=mh+2*padY<=2*hh?mh/2:clamp(cam.y,hh-padY,mh-hh+padY);
  if(S.endAt&&performance.now()>=S.endAt){const r=S.result;S.endAt=null;showResult(r);}
}
function drawGame(time){
  const v=S.view;
  ui.touch=touchMode;ui.superTouch=superTouch;ui.cam=cam;ui.pauseH=56+inset.t+(W<=560?56:0);ui.insetB=inset.b;
  superBtn.x=W-inset.r-(touchMode?84:72);superBtn.y=H-inset.b-(touchMode?Math.min(205,H*.47):72);
  const nar=W<520;   // Hochformat: Kreise an den Rand, sonst liegen sie übereinander
  ui.moveHome={x:inset.l+(nar?80:110),y:H-inset.b-110};ui.aimHome={x:W-inset.r-(nar?80:210),y:H-inset.b-(nar?110:100)};
  if(nar&&touchMode)superBtn.y=H-inset.b-228;
  ui.net=S.kind==='client'?(S.rtt?'Ping '+Math.round(S.rtt)+' ms':''):S.kind==='host'?'Gastgeber · Raum '+L.code:'';
  renderer.draw(v,S.me,fx,cam,currentAim(),time);
  renderer.drawHUD(v,S.me,fx,ui);drawEmoPanel(time);
  if(ui.hint&&!(fx.ballHint>0)){const msg=touchMode?'Linker Daumen: laufen · Rechter Daumen: zielen und loslassen · Stern: Super':'WASD: laufen · Maus: zielen · Klick: schießen · Leertaste: Super · 1–8: Emotes';
    const life=Math.max(0,6-v.time);if(life<=0)ui.hint=false;else{renderer.g.globalAlpha=Math.min(1,life);renderer.hudText(msg,W/2,H-inset.b-(touchMode?24:30),touchMode?15:18,'#fff','center',4);renderer.g.globalAlpha=1;}}
}

/* ----- Offline ----- */
// Bots für eine Runde: Namen und Brawler kommen pro Runde nur einmal vor (taken/usedB werden zwischen den Teams geteilt)
function botPlayers(n,team,taken=[],usedB=[]){const out=[];const names=[...AC.BOT_NAMES].sort(()=>Math.random()-.5).filter(x=>!taken.includes(x));
  for(let i=0;i<n;i++){const name=names[i]||'Bot'+(taken.length+1);taken.push(name);
    let pool=AC.BRAWLER_KEYS.filter(k=>!usedB.includes(k));if(!pool.length)pool=AC.BRAWLER_KEYS;
    const brawler=pool[Math.floor(Math.random()*pool.length)];usedB.push(brawler);
    out.push({name,brawler,team,isBot:true});}return out;}
function startOffline(opt={}){
  if(!isUnlocked(P.sel))P.sel='funke';
  const mode=P.mode,me={name:P.name,brawler:P.sel,team:0,pid:'me'};let players;
  const taken=[P.name],usedB=[P.sel];
  if(MODES[mode].teams)players=[me,...botPlayers(2,0,taken,usedB),...botPlayers(3,1,taken,usedB)];
  else{players=[me,...botPlayers(5,0,taken,usedB)];players.forEach((p,i)=>p.team=i);}
  const w=new AC.World(mode,players,{lvl:P.settings.lvl,theme:opt.theme});
  beginGame(w,w.units.find(u=>u.pid==='me'),'offline',{
    fire(a,x,y){w.attack(this.me,a,x,y);},sup(a,x,y){w.superAtk(this.me,a,x,y);},emote(i){w.emote(this.me,i);}
  });
}

/* ----- Pause ----- */
$('pauseBtn').onclick=()=>openPause();
function openPause(){if(!S)return;
  $('pauseInfo').textContent=S.kind==='offline'?'Das Spiel ist angehalten.':'Im Mehrspielermodus läuft das Spiel weiter.';
  $('quit').textContent=S.kind==='offline'?'AUFGEBEN':S.kind==='host'?'RAUM SCHLIESSEN':'RAUM VERLASSEN';
  if(S.kind==='offline')S.paused=true;$('pause').classList.add('on');Music.duck(true);}
$('resume').onclick=()=>{$('pause').classList.remove('on');if(S)S.paused=false;Music.duck(false);};
$('quit').onclick=async()=>{$('pause').classList.remove('on');if(!S)return;const s0=S;
  if(S.kind==='offline'){const v=S.view,me=S.me;let d;
    if(v.mode==='showdown'){const rank=me.alive?v.units.filter(u=>u.alive).length:me.rank||6;d=AC.SD_TROPHIES[clamp(rank,1,6)-1];}else d=AC.TEAM_TROPHIES.loss;
    // Sicherheitsfrage, weil Aufgeben Trophäen kostet (das Spiel bleibt solange angehalten)
    if(d<0&&P.trophies>0&&!(await confirmBox('Wirklich aufgeben?\nDu verlierst dann '+Math.min(-d,P.trophies)+' Trophäen.'))){if(S===s0)openPause();return;}
    if(S!==s0)return;
    if(d<0){const t0=P.trophies;applyTrophies(me.type,d);toast(P.trophies<t0?'Aufgegeben: '+(P.trophies-t0)+' Trophäen':'Aufgegeben');}
    S=null;releaseWake();show('home',false);navStack.length=0;}
  else if(S.kind==='host'){if(await confirmBox('Raum schließen?\nDas Spiel endet dann für alle.'))leaveRoom();else if(S===s0)openPause();}
  else leaveRoom();};

/* ================= Ergebnis ================= */
function applyTrophies(type,d){
  const before=AC.BRAWLER_KEYS.filter(k=>P.trophies>=BR[k].unlock);
  P.trophies=Math.max(0,P.trophies+d);P.bt[type]=Math.max(0,(P.bt[type]||0)+d);save();
  return AC.BRAWLER_KEYS.filter(k=>P.trophies>=BR[k].unlock&&!before.includes(k));
}
function showResult(res){
  const meId=S.me.id,kind=S.kind,me=res.units.find(u=>u.id===meId)||{team:0,rank:6,type:S.me.type};
  let title,d,win=false,sub=MODES[res.mode].name;
  if(res.mode==='showdown'){const rank=clamp(me.rank||1,1,6);d=AC.SD_TROPHIES[rank-1];win=rank===1;title=win?'SIEG!':'PLATZ #'+rank;sub+=' · '+res.units.length+' Brawler';}
  else{if(res.winTeam===-1){title='UNENTSCHIEDEN';d=AC.TEAM_TROPHIES.draw;}else if(res.winTeam===me.team){title='SIEG!';win=true;d=AC.TEAM_TROPHIES.win;}else{title='NIEDERLAGE';d=AC.TEAM_TROPHIES.loss;}}
  P.games++;if(win)P.wins++;
  const t0=P.trophies,unl=applyTrophies(me.type,d);d=P.trophies-t0;   // echte Änderung (unter 0 kann man nicht fallen)
  $('rSub').textContent=sub;$('rTitle').textContent=title;$('rTitle').style.color=win?'#ffd23f':title==='UNENTSCHIEDEN'?'#fff':'#ff8a8a';
  $('rDelta').textContent=(d>0?'+':'')+d+' Trophäen · gesamt '+P.trophies;$('rDelta').style.color=d>0?'#8dffa0':d<0?'#ff8a8a':'#fff';
  // Bester Spieler der Runde: Besiegte, Schaden, Tore, Platzierung und Sieg zählen
  const mvpScore=u=>u.kills*3+(u.dmg||0)/600+(u.goals||0)*5+(res.mode==='zone'?(u.hold||0)/5:0)+(res.mode==='showdown'?(7-(u.rank||6))*2:(res.winTeam===u.team?3:0));
  const mvp=res.units.reduce((a,b)=>mvpScore(b)>mvpScore(a)?b:a,res.units[0]);
  $('rUnlock').textContent=(unl.length?'Neu freigeschaltet: '+unl.map(k=>BR[k].name).join(', ')+'! ':'')+(mvp&&mvp.id===meId?'⭐ Du warst der beste Spieler der Runde!':'');
  const tb=$('rTable');tb.textContent='';
  const isBall=res.mode==='ball',isZone=res.mode==='zone';
  const hr=document.createElement('tr');for(const h of[res.mode==='showdown'?'Platz':'Team','Name','Brawler',...(isBall?['Tore']:isZone?['Zone']:[]),'Besiegt','Tode',...(isBall||isZone?[]:['Schaden'])])hr.append(Object.assign(document.createElement('th'),{textContent:h}));tb.append(hr);
  const rows=res.units.slice().sort(res.mode==='showdown'?(a,b)=>(a.rank||1)-(b.rank||1):(a,b)=>a.team-b.team||(b.goals||0)-(a.goals||0)||b.kills-a.kills);
  for(const u of rows){const tr=document.createElement('tr');if(u.id===meId)tr.className='me';
    const c0=document.createElement('td');if(res.mode==='showdown')c0.textContent='#'+(u.rank||1);else{c0.textContent=u.team===me.team?'Dein Team':'Gegner';c0.className=u.team===me.team?'t0':'t1';}
    tr.append(c0);for(const v of[u.name+(u.isBot?' (Bot)':'')+(u===mvp?' ⭐':''),BR[u.type].name,...(isBall?[u.goals||0]:isZone?[(u.hold||0)+' s']:[]),u.kills,u.deaths,...(isBall||isZone?[]:[u.dmg])])tr.append(Object.assign(document.createElement('td'),{textContent:v}));tb.append(tr);}
  $('rAgain').style.display=kind==='offline'?'':'none';
  $('rNext').textContent=kind==='offline'?'MENÜ':'ZUR LOBBY';
  // Fanfare frei stehen lassen, danach wieder die Menü-Musik
  Music.stop(.4);Audio.play(win?'win':'lose');setTimeout(()=>{if(!S&&screen==='result')Music.play('menu');},2800);
  resultAnim={type:me.type,win,sad:!win&&d<0};menuT=0;
  S=null;releaseWake();show('result',false);
}
$('rAgain').onclick=()=>startOffline();
$('rNext').onclick=()=>{if(L){if(L.net.isHost){L.inGame=false;broadcastLobby();}show('lobby',false);renderLobby();}else{show('home',false);navStack.length=0;}};

/* ================= Multiplayer ================= */
let L=null;
function lobbyPlayersView(){return L.players;}
function renderLobby(){
  if(!L)return;const host=L.net.isHost,m=L.mode;
  $('lCode').textContent=L.code;$('lModeName').textContent=MODES[m].name;$('lModeShort').textContent=MODES[m].short+' · Bots Stufe '+(host?P.settings.lvl:(L.lvl||'?'))+(host?' · tippen zum Wechseln':'');modeIcon($('lModeIcon'),m);
  $('lStart').style.display=host?'':'none';$('lTeam').style.display=MODES[m].teams?'':'none';
  const list=$('plist');list.textContent='';
  const ps=L.players.slice(),teams=MODES[m].teams;
  const ordered=teams?[0,1].flatMap(t=>{const a=ps.filter(p=>p.team===t);while(a.length<3)a.push({empty:1,team:t});return a;}):[...ps,...Array(Math.max(0,6-ps.length)).fill({empty:1})];
  for(let i=0;i<6;i++){const p=ordered[i].empty?null:ordered[i],d=document.createElement('div');
    if(p){d.className='pl '+(MODES[m].teams?(p.team===1?'t1':''):'sd');const c=document.createElement('canvas');c.width=132;c.height=132;c.className='pic';d.append(c);portrait(c,p.brawler,.6);
      const t=document.createElement('div');const n=document.createElement('div');n.className='n';n.textContent=p.name;const s=document.createElement('div');s.className='s';
      s.textContent=BR[p.brawler].name+(p.pid===L.myPid?' · Du':'')+(p.host?' · Gastgeber':'')+(MODES[m].teams?(p.team===0?' · Blau':' · Rot'):'');t.append(n,s);d.append(t);}
    else{d.className='pl empty'+(teams?(ordered[i].team===1?' t1':''):' sd');d.textContent='Freier Platz (Bot)';}
    list.append(d);}
  const humans=L.players.length;
  $('lStatus').textContent=host?(humans<2?'Warte auf Freunde. Du kannst auch gleich mit Bots starten.':humans+' Spieler im Raum. Freie Plätze bekommen Bots.'):'Warte, bis der Gastgeber startet …';
}
function broadcastLobby(){if(!L||!L.net.isHost)return;const msg={t:'lobby',code:L.code,mode:L.mode,players:L.players,v:AC.VERSION,lvl:P.settings.lvl};
  for(const p of L.players)if(p.pid!=='host')L.net.send(p.pid,Object.assign({you:p.pid},msg));renderLobby();}
function autoTeam(){const c=[0,0];for(const p of L.players)c[p.team===1?1:0]++;return c[0]<=c[1]?0:1;}
function reteam(){const c=[0,0];for(const p of L.players){if(!MODES[L.mode].teams){p.team=0;continue;}if(c[p.team]>=3||p.team===undefined)p.team=c[0]<=c[1]?0:1;c[p.team]++;}}

async function createRoom(){
  P.name=cleanName($('fName').value);save();
  const net=AC.makeNet();if(!net){$('fStatus').textContent='Dieses Gerät unterstützt keine Direktverbindung.';return;}
  $('fStatus').textContent='Raum wird erstellt …';
  let code;
  for(let i=0;i<4;i++){try{code=await net.host(AC.newCode());break;}catch(e){if(e.message!=='taken'){$('fStatus').textContent=friendlyErr(e);net.close();return;}}}
  if(!code){$('fStatus').textContent='Kein freier Code gefunden. Versuch es nochmal.';return;}
  L={net,code,mode:P.mode,players:[{pid:'host',name:P.name,brawler:P.sel,team:0,host:true}],myPid:'host',inGame:false,map:{}};
  net.onMsg=hostMsg;net.onJoin=()=>{};net.onLeave=hostLeave;net.onError=e=>toast(friendlyErr(e));
  navStack.length=0;navStack.push('home');show('lobby',false);renderLobby();
}
function friendlyErr(e){const m=String(e&&e.message||e);if(/browser-incompatible|webrtc/i.test(m))return'Dein Browser unterstützt keine Direktverbindung.';
  if(/network|server/i.test(m))return'Keine Verbindung zum Vermittlungsserver. Bist du online?';return m;}
async function joinRoom(){
  P.name=cleanName($('fName').value);save();
  const code=$('joinCode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==5){$('fStatus').textContent='Der Code hat 5 Zeichen.';return;}
  const net=AC.makeNet();if(!net){$('fStatus').textContent='Dieses Gerät unterstützt keine Direktverbindung.';return;}
  $('fStatus').textContent='Verbinde mit Raum '+code+' …';
  net.onMsg=clientMsg;net.onLeave=()=>{if(L&&L.net===net){toast('Verbindung zum Gastgeber verloren.',3500);closeRoom();}};
  try{await net.join(code);}catch(e){$('fStatus').textContent=friendlyErr(e);net.close();return;}
  L={net,code,mode:'showdown',players:[],myPid:null,inGame:false};
  net.send('host',{t:'hello',name:P.name,brawler:P.sel,v:AC.VERSION});
  $('fStatus').textContent='Verbunden, warte auf Lobby …';
}
$('createRoom').onclick=createRoom;$('joinRoom').onclick=joinRoom;
$('joinCode').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom();});
$('copyCode').onclick=()=>{try{navigator.clipboard.writeText(L.code).then(()=>toast('Code kopiert'),()=>toast('Code: '+L.code));}catch(e){toast('Code: '+L.code);}};
$('lMode').onclick=()=>{if(!L||!L.net.isHost)return;const i=AC.MODE_KEYS.indexOf(L.mode);L.mode=AC.MODE_KEYS[(i+1)%AC.MODE_KEYS.length];reteam();broadcastLobby();};
$('lBrawler').onclick=()=>{brawlerReturn='lobby';detailSel=P.sel;show('brawlers');};
$('lTeam').onclick=()=>{if(!L)return;if(L.net.isHost){const p=L.players[0],o=1-p.team;if(L.players.filter(x=>x.team===o).length<3){p.team=o;broadcastLobby();}else toast('Das andere Team ist voll.');}
  else L.net.send('host',{t:'team'});};
$('lLeave').onclick=()=>leaveRoom();
$('lStart').onclick=()=>hostStart();
function lobbyPick(k){if(!L)return;if(L.net.isHost){L.players[0].brawler=k;broadcastLobby();}else L.net.send('host',{t:'pick',brawler:k});}
async function leaveRoom(){
  if(!L)return;if(L.net.isHost&&!(await confirmBox('Raum schließen? Alle Spieler fliegen raus.')))return;
  closeRoom();
}
function closeRoom(){if(!L)return;try{if(L.net.isHost)L.net.broadcast({t:'closed'});}catch(e){}const n=L.net;L=null;setTimeout(()=>n.close(),150);
  if(S&&S.kind!=='offline'){S=null;releaseWake();}$('pause').classList.remove('on');navStack.length=0;show('home',false);}

/* ----- Host ----- */
function hostMsg(pid,m){
  if(!L||!m||typeof m!=='object')return;
  const p=L.players.find(x=>x.pid===pid);
  switch(m.t){
    case 'hello':{
      if(L.inGame){L.net.send(pid,{t:'reject',msg:'Das Spiel läuft gerade. Versuch es nach der Runde nochmal.'});setTimeout(()=>L&&L.net.kick(pid),300);return;}
      if(L.players.length>=6){L.net.send(pid,{t:'reject',msg:'Der Raum ist voll.'});setTimeout(()=>L&&L.net.kick(pid),300);return;}
      if(p)return;
      L.players.push({pid,name:cleanName(m.name),brawler:BR[m.brawler]?m.brawler:'funke',team:MODES[L.mode].teams?autoTeam():0});
      toast(cleanName(m.name)+' ist beigetreten');broadcastLobby();return;}
    case 'pick':if(p&&BR[m.brawler]&&!L.inGame){p.brawler=m.brawler;broadcastLobby();}return;
    case 'team':if(p&&!L.inGame&&MODES[L.mode].teams){const o=1-p.team;if(L.players.filter(x=>x.team===o).length<3){p.team=o;broadcastLobby();}}return;
    case 'p':L.net.send(pid,{t:'P',c:m.c});return;
  }
  if(!S||S.kind!=='host')return;
  const u=S.uOf[pid];if(!u)return;const w=S.view;
  if(m.t==='i')w.applyRemote(u,+m.x||0,+m.y||0,(+m.a||0)/100,m.ep|0,+m.mx||0,+m.my||0);
  else if(m.t==='f')w.attack(u,+m.a||0,+m.x||0,+m.y||0);
  else if(m.t==='S')w.superAtk(u,+m.a||0,+m.x||0,+m.y||0);
  else if(m.t==='e')w.emote(u,m.i|0);
}
function hostLeave(pid){
  if(!L)return;const p=L.players.find(x=>x.pid===pid);if(!p)return;
  L.players=L.players.filter(x=>x!==p);toast(p.name+' hat den Raum verlassen');
  if(S&&S.kind==='host'&&S.uOf[pid]){const u=S.uOf[pid];u.isBot=true;u.remote=false;u.name=u.name+' (Bot)';delete S.uOf[pid];}
  if(!L.inGame)broadcastLobby();
}
function hostStart(){
  if(!L||!L.net.isHost)return;tryFullscreen();
  const mode=L.mode,teams=MODES[mode].teams;reteam();
  const humans=L.players.map(p=>({name:p.name,brawler:p.brawler,team:p.team,pid:p.pid,remote:p.pid!=='host'}));
  let players;
  const taken=humans.map(h=>h.name),usedB=humans.map(h=>h.brawler);
  if(teams){const c=[0,0];humans.forEach(h=>c[h.team]++);
    players=[...humans,...botPlayers(3-c[0],0,taken,usedB),...botPlayers(3-c[1],1,taken,usedB)];}
  else{players=[...humans,...botPlayers(6-humans.length,0,taken,usedB)];players.forEach((p,i)=>p.team=i);}
  const w=new AC.World(mode,players,{lvl:P.settings.lvl});
  const uOf={};for(const u of w.units)if(u.pid&&u.pid!=='host')uOf[u.pid]=u;
  const roster=w.units.map(u=>({id:u.id,name:u.name,type:u.type,team:u.team,pid:u.pid,isBot:u.isBot,x:Math.round(u.x),y:Math.round(u.y)}));
  const base={t:'start',mode,MW:w.MW,MH:w.MH,theme:w.theme,mn:w.mapName,map:Array.from(w.map),gs:w.gasStart,gd:w.gasDur,roster,boxes:Array.from(w.boxHp.keys())};
  for(const pid in uOf)L.net.send(pid,Object.assign({you:uOf[pid].id},base));
  L.inGame=true;
  beginGame(w,w.units.find(u=>u.pid==='host'),'host',{uOf,pendEv:[],pendTC:[],
    fire(a,x,y){w.attack(this.me,a,x,y);},sup(a,x,y){w.superAtk(this.me,a,x,y);},emote(i){w.emote(this.me,i);}});
}
function hostNet(dt){
  S.snapT-=dt;if(S.snapT>0)return;S.snapT=.05;
  const s=S.view.snap();s.t='s';s.ev=S.pendEv.splice(0).filter(e=>e.k!=='heal'||e.v>=40);s.tc=S.pendTC.splice(0);
  L.net.broadcast(s);
}

/* ----- Client ----- */
class ClientView{
  constructor(m){
    this.client=true;this.mode=m.mode;this.teams=MODES[m.mode].teams;this.MW=m.MW;this.MH=m.MH;this.map=Uint8Array.from(m.map);this.theme=m.theme;this.mapName=m.mn||'';
    this.gasStart=m.gs;this.gasDur=m.gd;this.meId=m.you;
    this.units=m.roster.map(r=>({id:r.id,name:r.name,type:r.type,team:r.team,pid:r.pid,isBot:r.isBot,x:r.x,y:r.y,tx:r.x,ty:r.y,svx:0,svy:0,ang:0,hp:BR[r.type].hp,maxHp:BR[r.type].hp,
      ammo:3,sup:0,cubes:0,alive:true,dash:false,stun:false,slow:false,burning:false,inBush:false,reveal:false,shield:false,flash:0,gems:0,bounty:2,ep:0,kills:0,walk:0,vx:0,vy:0,r:20,respawnIn:0,ctrl:{mx:0,my:0}}));
    this.byId=new Map(this.units.map(u=>[u.id,u]));
    this.bullets=[];this.lobs=[];this.pickups=[];this.zones=[];this.turrets=[];this.time=0;this.timeLeft=MODES[m.mode].time;
    this.ball=m.mode==='ball'?{x:m.MW*T/2,y:m.MH*T/2,tx:m.MW*T/2,ty:m.MH*T/2,vx:0,vy:0,c:0,predUntil:0}:null;
    this.hold=m.mode==='zone'?{x:m.MW*T/2,y:m.MH*T/2,r:AC.ZONE.r,own:-1,cont:false,p:[0,0],next:false,nx:0,ny:0,left:AC.ZONE.first}:null;
    this.score=[0,0];this.countdown=null;this.over=false;this.boxHp=null;this.dirty=false;
  }
  tile(x,y){return x<0||y<0||x>=this.MW||y>=this.MH?1:this.map[y*this.MW+x];}
  tileAt(px,py){return this.tile(Math.floor(px/T),Math.floor(py/T));}
  unitById(id){return this.byId.get(id)||null;}
  ballCarrierId(){return this.ball?this.ball.c:0;}
  visibleTo(u,v){if(!v||u.team===v.team)return true;if((!u.inBush&&!u.invis)||u.reveal)return true;
    const rr=u.invis?90:150;for(const a of this.units)if(a.alive&&a.team===v.team&&dist(a.x,a.y,u.x,u.y)<rr)return true;return false;}
  safeHalf(){if(this.mode!=='showdown'||this.time<this.gasStart)return this.MW*T/2;const k=clamp((this.time-this.gasStart)/this.gasDur,0,1);return this.MW*T/2-(this.MW*T/2-T*3)*k;}
  apply(s){
    this.time=s.tm;this.score=s.sc;this.countdown=s.cd?{team:s.cd[0],left:s.cd[1]/10}:null;this.timeLeft=s.tl/10;
    for(const a of s.u){const o=this.byId.get(a[0]);if(!o)continue;const f=a[9],was=o.alive;
      o.tx=a[1];o.ty=a[2];o.hp=a[4];o.maxHp=a[5];o.cubes=a[8];o.alive=!!(f&1);o.dash=!!(f&2);o.stun=!!(f&4);o.slow=!!(f&8);o.burning=!!(f&16);
      o.inBush=!!(f&32);o.reveal=!!(f&64);o.shield=!!(f&128);if(f&256)o.flash=.09;o.invis=!!(f&512);o.haste=!!(f&1024);o.guard=!!(f&2048);
      o.gems=a[10];o.bounty=a[11];o.kills=a[13];o.respawnIn=a[14]/10;o.svx=a[15];o.svy=a[16];o.rank=a[17]||0;o.ammo=a[6]/20;o.sup=a[7]/100;
      if(o.id===this.meId){const epCh=a[12]!==o.ep;o.ep=a[12];
        if(epCh||o.dash||o.stun||!o.alive||!was||dist(o.x,o.y,a[1],a[2])>170){o.x=a[1];o.y=a[2];}
        if(o.localAmmoT&&performance.now()-o.localAmmoT<250)o.ammo=Math.min(o.ammo,o.localAmmo);}
      else{o.ang=a[3]/100;if((!was&&o.alive)||dist(o.x,o.y,a[1],a[2])>300){o.x=a[1];o.y=a[2];}}
    }
    this.bullets=s.b.map(b=>{const st=AC.STYLES[b[2]],a=b[4]/100,sp=AC.STYLE_SPEED[st];return{x:b[0],y:b[1],style:st,team:b[3],ang:a,f:b[5]/100,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp};});
    this.lobs=s.l.map(l=>({x0:l[0],y0:l[1],x1:l[2],y1:l[3],k:l[4]/100,kind:AC.LOB_KINDS[l[5]],rad:l[6]}));
    this.pickups=s.p.map(p=>({id:p[0],x:p[1],y:p[2],kind:['cube','gem','heal'][p[3]]||'cube',t:1}));
    this.zones=s.z.map(z=>({x:z[0],y:z[1],r:z[2],kind:AC.ZONE_KINDS[z[3]],f:z[4]/100,team:z[5]}));
    this.turrets=s.tr.map(t=>({id:t[0],x:t[1],y:t[2],ang:t[3]/100,hp:t[4],maxHp:t[5],team:t[6]}));
    if(s.tc&&s.tc.length){for(const[i,v]of s.tc)this.map[i]=v;this.dirty=true;}
    if(s.hd&&this.hold){const h=this.hold,a=s.hd;h.x=a[0];h.y=a[1];h.own=a[2];h.cont=!!a[3];h.next=!!a[4];h.nx=a[5];h.ny=a[6];h.left=a[7]/10;h.p=[a[8]/10,a[9]/10];}
    if(s.bl&&this.ball){const B=this.ball,c=s.bl[2];
      // Nach einem eigenen Schuss kurz der eigenen Vorhersage trauen, bis der Gastgeber den Schuss kennt
      if(!(B.predUntil>performance.now()&&c===this.meId)){B.predUntil=0;B.c=c;B.tx=s.bl[0];B.ty=s.bl[1];B.vx=s.bl[3];B.vy=s.bl[4];
        if(!c&&dist(B.x,B.y,B.tx,B.ty)>160){B.x=B.tx;B.y=B.ty;}}}
  }
  tick(dt){
    this.time+=dt;if(this.timeLeft>0)this.timeLeft-=dt;if(this.countdown)this.countdown.left=Math.max(0,this.countdown.left-dt);if(this.hold)this.hold.left-=dt;
    for(const o of this.units){o.flash=Math.max(0,o.flash-dt);
      if(o.id===this.meId&&!o.dash&&!o.stun&&o.alive)continue;
      o.tx+=o.svx*dt;o.ty+=o.svy*dt;const k=Math.min(1,dt*14),ox=o.x,oy=o.y;o.x+=(o.tx-o.x)*k;o.y+=(o.ty-o.y)*k;
      if(Math.hypot(o.x-ox,o.y-oy)>dt*40)o.walk+=dt*14;}
    for(const b of this.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;}
    const B=this.ball;
    if(B){const c=B.c?this.byId.get(B.c):null;
      if(c){B.x=c.x+Math.cos(c.ang)*18;B.y=c.y+Math.sin(c.ang)*18;if(this.ballSolid(B.x,B.y)){B.x=c.x;B.y=c.y;}B.tx=B.x;B.ty=B.y;}
      else{const sim={x:B.tx,y:B.ty,vx:B.vx,vy:B.vy};this.rollBall(sim,dt);B.tx=sim.x;B.ty=sim.y;B.vx=sim.vx;B.vy=sim.vy;
        const k=Math.min(1,dt*18);B.x+=(B.tx-B.x)*k;B.y+=(B.ty-B.y)*k;}}
    for(const l of this.lobs)l.k=Math.min(1,l.k+dt*1.3);
  }
}
ClientView.prototype.collide=AC.World.prototype.collide;
ClientView.prototype.moveUnit=AC.World.prototype.moveUnit;
ClientView.prototype.ballSolid=AC.World.prototype.ballSolid;ClientView.prototype.rollBall=AC.World.prototype.rollBall;

function clientMsg(_,m){
  if(!L||!m||typeof m!=='object')return;
  switch(m.t){
    case 'lobby':if(m.v&&m.v!==AC.VERSION&&!L.warned){L.warned=1;toast('Achtung: Der Gastgeber hat eine andere Spielversion. Ladet beide die Seite neu.',5000);}
      L.code=m.code;L.mode=m.mode;L.players=m.players;L.myPid=m.you;L.lvl=m.lvl;
      if(screen==='friends'){navStack.length=0;navStack.push('home');show('lobby',false);}
      if(screen==='lobby')renderLobby();
      if(screen==='brawlers'&&brawlerReturn==='lobby'){/* bleibt */}
      return;
    case 'reject':toast(m.msg,4000);$('fStatus').textContent=m.msg;const n=L.net;L=null;setTimeout(()=>n.close(),200);return;
    case 'closed':toast('Der Gastgeber hat den Raum geschlossen.',3500);closeRoom();return;
    case 'P':if(S)S.rtt=performance.now()-m.c;return;
    case 'start':{
      const v=new ClientView(m);const me=v.unitById(m.you);
      $('settings').classList.remove('on');
      beginGame(v,me,'client',{
        fire(a,x,y){const me=this.me,carry=this.view.ballCarrierId()===me.id;if(!me.alive||me.stun||me.dash||(!carry&&me.ammo<1))return;
          me.ang=a;me._kickT=performance.now()/1000;
          L.net.send('host',{t:'f',a:+a.toFixed(3),x:Math.round(x),y:Math.round(y)});
          if(carry){this.predictKick(a,false);return;}
          me.ammo-=1;me.localAmmo=me.ammo;me.localAmmoT=performance.now();
          Audio.play('shot_'+me.type,1);if(me.type!=='brocken')fx.flashes.push({x:me.x+Math.cos(a)*30,y:me.y+Math.sin(a)*30,life:.07,r:12});},
        sup(a,x,y){const me=this.me;if(me.sup<1||!me.alive||me.stun||me.dash)return;me.sup=0;L.net.send('host',{t:'S',a:+a.toFixed(3),x:Math.round(x),y:Math.round(y)});
          if(this.view.ballCarrierId()===me.id)this.predictKick(a,true);},
        emote(i){L.net.send('host',{t:'e',i});fx.emote(this.me,i,this.view,this.me,Audio);},
        predictKick(a,power){const me=this.me,B=this.view.ball,sp=power?AC.BALL.power:AC.BALL.kick;
          B.c=0;B.x=B.tx=me.x+Math.cos(a)*18;B.y=B.ty=me.y+Math.sin(a)*18;B.vx=Math.cos(a)*sp;B.vy=Math.sin(a)*sp;B.predUntil=performance.now()+350;
          Audio.play('kick',power?1.2:1);}
      });
      return;}
    case 's':if(S&&S.kind==='client'){S.view.apply(m);if(S.view.dirty){S.view.dirty=false;renderer.buildMini();}
      if(m.ev&&m.ev.length)fx.process(m.ev,S.view,S.me,Audio);}return;
    case 'end':if(S&&S.kind==='client'&&!S.endAt){S.result=m.result;S.endAt=performance.now()+1600;S.view.over=true;}return;
  }
}
function clientStep(dt){
  const v=S.view,me=S.me;v.tick(dt);
  if(me.alive&&!me.dash&&!me.stun){const[mx,my]=moveInput();me.ctrl.mx=mx;me.ctrl.my=my;v.moveUnit(me,mx,my,dt);
    const aim=currentAim();if(aim)me.ang=aim.a;else if(Math.hypot(mx,my)>.1)me.ang=Math.atan2(my,mx);
    if(mouse.down&&!touchMode&&me.ammo>=1&&!carrying()&&performance.now()-(S.lastAuto||0)>340){S.lastAuto=performance.now();doFire(mouseAim());}}
  else me.vx=me.vy=0;
  me.inBush=v.tileAt(me.x,me.y)===2;
  S.sendT-=dt;if(S.sendT<=0){S.sendT=1/30;L.net.send('host',{t:'i',x:Math.round(me.x),y:Math.round(me.y),a:Math.round(me.ang*100),ep:me.ep,mx:+me.ctrl.mx.toFixed(2),my:+me.ctrl.my.toFixed(2)});}
  S.pingT-=dt;if(S.pingT<=0){S.pingT=2;L.net.send('host',{t:'p',c:performance.now()});}
}

/* ================= Gerät ================= */
let wake=null;
function requestWake(){try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{});}catch(e){}}
function releaseWake(){try{if(wake)wake.release();}catch(e){}wake=null;}
function tryFullscreen(){if(!touchMode||document.fullscreenElement)return;try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen({navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{});
  const so=window.screen&&window.screen.orientation;if(so&&so.lock)so.lock('landscape').catch(()=>{});}catch(e){}}
function checkRotate(){const show=touchMode&&H>W*1.1&&!rotDismissed&&(screen==='game'||screen==='home');$('rotate').style.display=show?'flex':'none';}
$('rotOk').onclick=()=>{rotDismissed=true;checkRotate();};
if('serviceWorker' in navigator&&location.protocol==='https:'&&window.top===window.self&&!window.Capacitor){navigator.serviceWorker.register('sw.js').catch(()=>{});}

/* ================= Hauptschleife ================= */
let last=performance.now(),clock=0;
let ftAvg=1/60,slowT=0;
function perfWatch(ft){
  if(!S||AC.lowFx||ft>.25)return;ftAvg=ftAvg*.95+ft*.05;
  if(ftAvg>1/38){slowT+=ft;if(slowT>3){AC.lowFx=true;
    try{Object.defineProperty(renderer.g,'shadowBlur',{configurable:true,get(){return 0;},set(){}});}catch(e){}
    resize();toast('Grafik etwas vereinfacht, damit es flüssiger läuft');}}
  else slowT=Math.max(0,slowT-ft);
}
function loop(t){
  const ft=(t-last)/1000,dt=Math.min(.05,ft);last=t;clock+=dt;perfWatch(ft);
  if(S){stepGame(dt);if(S)drawGame(clock);}
  else{const g=renderer.g;g.setTransform(1,0,0,1,0,0);g.fillStyle='#120a33';g.fillRect(0,0,cv.width,cv.height);drawShowcase(dt);}
  requestAnimationFrame(loop);
}
/* ================= Teilen, Einladen, Installieren ================= */
const APP_URL=location.origin+location.pathname.replace(/index\.html$/,''),localTest=/[?&]local=1/.test(location.search);
const inviteLink=code=>APP_URL+'?raum='+code+(localTest?'&local=1':'');
async function shareOrCopy(title,text,url){
  if(navigator.share){try{await navigator.share({title,text,url});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(text+' '+url);toast('Link kopiert! Schick ihn deinen Freunden (z. B. per WhatsApp).',3500);}
  catch(e){toast(url,7000);}
}
$('inviteBtn').onclick=()=>{if(L)shareOrCopy('Arena Clash','Komm in meinen Arena-Clash-Raum! Code: '+L.code+' – einfach den Link öffnen:',inviteLink(L.code));};
const shareGame=()=>shareOrCopy('Arena Clash','Spiel mit mir Arena Clash! Kostenlos im Browser oder als App auf dem Handy:',APP_URL);
$('shareBtn').onclick=shareGame;$('setShare').onclick=shareGame;
// App installieren: Android/PC über die Browser-Abfrage, iPhone mit kurzer Anleitung
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function updateInstall(){const can=!standalone()&&!window.Capacitor&&!!(installEvt||isIOS);$('installBtn').hidden=!can;$('setInstall').style.display=can?'':'none';
  $('verInfo').textContent='Version '+AC.VERSION+(standalone()||window.Capacitor?' · App':' · Browser');}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;updateInstall();});
addEventListener('appinstalled',()=>{installEvt=null;updateInstall();toast('Installiert! Arena Clash liegt jetzt auf deinem Startbildschirm.',3500);});
async function doInstall(){
  if(installEvt){const e=installEvt;installEvt=null;e.prompt();try{await e.userChoice;}catch(_){}updateInstall();return;}
  if(isIOS)await infoBox('So kommt Arena Clash auf dein iPhone:\n1. Unten in Safari auf „Teilen“ tippen (Quadrat mit Pfeil nach oben).\n2. „Zum Home-Bildschirm“ wählen.\n3. Oben rechts auf „Hinzufügen“ tippen.');
}
// Fertige Android-App (wird von GitHub automatisch gebaut), nur auf der GitHub-Seite und nicht auf dem iPhone
(function(){const m=/^([\w-]+)\.github\.io$/.exec(location.hostname),repo=location.pathname.split('/')[1];
  if(!m||!repo||isIOS||window.Capacitor)return;const a=$('setApk');a.href='https://github.com/'+m[1]+'/'+repo+'/releases/download/android/ArenaClash.apk';a.hidden=false;})();
$('installBtn').onclick=doInstall;$('setInstall').onclick=()=>{$('settings').classList.remove('on');doInstall();};
updateInstall();

show('home',false);
document.fonts&&document.fonts.ready.then(()=>{if(screen==='home')renderHome();});
// Einladungslink (…?raum=CODE): direkt dem Raum beitreten
(function(){if(/[?&]go=friends/.test(location.search))show('friends');   // Kurzbefehl der installierten App
  const m=/[?&](?:raum|room)=([A-Za-z0-9]{5})/.exec(location.search);if(!m)return;const code=m[1].toUpperCase();
  try{history.replaceState(null,'',location.pathname+(localTest?'?local=1':''));}catch(e){}
  show('friends');$('joinCode').value=code;setTimeout(()=>{if(!L)joinRoom();},400);})();
requestAnimationFrame(loop);

/* Test-Zugriff */
window.__ac={get S(){return S;},get L(){return L;},get P(){return P;},get cam(){return cam;},get ui(){return ui;},startOffline,show,portrait:animPortrait,
  step(n,dt=1/60){for(let i=0;i<n&&S;i++){stepGame(dt);}if(S)drawGame(clock);},
  setP(o){Object.assign(P,o);save();}};
})();
