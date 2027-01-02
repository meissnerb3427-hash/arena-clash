/* Arena Clash – Menüs, Steuerung, Spielablauf, Multiplayer */
(function(){
'use strict';
const AC=window.AC,T=AC.T,BR=AC.BRAWLERS,MODES=AC.MODES,clamp=AC.clamp,dist=AC.dist,Audio=AC.Audio,Music=AC.Music;
const $=id=>document.getElementById(id);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;   // im Gerät ist „Bewegung reduzieren“ an

/* ================= Profil ================= */
const KEY='arenaclash2_profile';
let P;
/* skins = gekaufte Skins je Brawler, skin = getragener Skin je Brawler, st = Statistik und Rangpunkte (AC.statsOf in rewards.js), day = Stand der Tagesaufgaben, gifts = geöffnete Geschenke, giftY und partyY = Jahr des letzten Weihnachts- und Silvestergeschenks, hats und party = Mützen bzw. Partyhüte sind auf (party = was vorher getragen wurde).
   Freigeschaltet, Level, XP, Schlüssel und Truhen: siehe progress.js. settings.lvl und bl = Stufe der Bots und des Bosses im eigenen Raum, 0 = Automatisch. Allein geht beides immer von selbst (botLvl), bf = Niederlagen gegen den Boss in Folge */
function defaults(){return{name:'Spieler'+Math.floor(100+Math.random()*900),trophies:0,coins:AC.COINS.start,bt:{},sel:'funke',mode:'showdown',mix:0,bag:[],world:'',special:1,rule:'',ev:null,maps:[],fr:[],fx:[],games:0,wins:0,skins:{},skin:{},day:null,gifts:[],giftY:0,bl:0,
  settings:{sound:1,music:1,vib:1,lvl:0,shake:1,flash:calm?0:1,cb:0,gfx:0,fr:1},seen:{}};}
/* Spielstand übernehmen: Fehlendes ergänzen, Unmögliches zurechtrücken, alte Stände umziehen. Beim Start und nach einem Umzug von einem anderen Gerät */
function adopt(o){
P=o&&typeof o==='object'?o:null;
// Wer schon vor den Münzen (v3.4) gespielt hat, bekommt sie für seine bisherigen Runden nachträglich
if(P&&P.coins==null)P.coins=AC.COINS.start+Math.min(400,(P.wins||0)*15+(P.games||0)*5);
P=Object.assign(defaults(),P||{});P.settings=Object.assign(defaults().settings,P.settings||{});
P.settings.lvl=clamp(Math.round(P.settings.lvl)||0,0,10);delete P.settings.diff;
if(!BR[P.sel])P.sel='funke';if(!AC.MODE_KEYS.includes(P.mode))P.mode='showdown';if(!Array.isArray(P.bag))P.bag=[];if(!AC.THEME_KEYS.includes(P.world))P.world='';if(!AC.isRule(P.rule)&&P.rule!=='*')P.rule='';P.maps=AC.cleanMaps(P.maps);   // maps: eigene Karten (maps.js). world: ausgesuchte Welt, '' = Zufall. special: Extras der Welten an (1) oder aus (0). rule: Spaßregel für die eigenen Runden, '' = keine, '*' = jede Runde eine andere. ev: Stand der Tages-Events (AC.eventWin)
P.coins=Math.max(0,Math.round(+P.coins)||0);if(!P.skins)P.skins={};if(!P.skin)P.skin={};if(!Array.isArray(P.gifts))P.gifts=[];
if(P.st)P.st=Object.assign(AC.newStats(),P.st);else{AC.statsOf(P);save();}   // Statistik und Ränge (v3.7): Wer schon gespielt hat, bekommt Punkte für seine Runden
if(!P.own){if(AC.moveProfile(P))P.settings.lvl=0;save();}   // Level und Truhen (v4.0): Alte Spielstände behalten ihre Brawler, und die Bots passen sich ab jetzt von selbst an
if(!Array.isArray(P.chests))P.chests=[];for(const k of['lv','xp','own'])if(!P[k]||typeof P[k]!=='object')P[k]={};P.keys=Math.max(0,P.keys|0);
if(!AC.owns(P,P.sel))P.sel='funke';P.bl=clamp(P.bl|0,0,10);P.bf=clamp(P.bf|0,0,4);
if(!P.id){P.id=AC.newId();save();}   // Kennung dieses Spielstands (mergeProfile in progress.js)
if(!AC.isFriendId(P.fid)){AC.friendId(P);save();}P.fr=AC.cleanFriends(P.fr,P.fid);P.fx=AC.cleanGone(P.fx);   // Freunde (friends.js): eigene Kennung, Liste, Entfernte. settings.fr: Freunde sehen, ob man da ist
if(AC.giveUr(P))save();   // Ur-Look für alle, die bis zum 3. Januar 2027 dabei sind (rewards.js)
}
{let t=null,o=null;try{t=localStorage.getItem(KEY);o=JSON.parse(t||'null');}catch(e){try{if(t)localStorage.setItem(KEY+'_kaputt',t);}catch(x){}}adopt(o);}   // unlesbar? Den alten Text aufheben, statt ihn zu überschreiben
{const m=/[?&]season=(\w+)/.exec(location.search);if(m){AC.forceNewYear=m[1]==='silvester';AC.forceSeason=m[1]==='none'?'':AC.forceNewYear?'xmas':m[1];}}   // zum Ausprobieren: ?season=xmas, ?season=silvester oder ?season=none
const SEASON=AC.season();
let YEAR=AC.newYear();   // Silvester: das neue Jahr, sonst 0 (newYearTick hält es aktuell)
const num=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.');
const plural=(n,a,b)=>num(n)+' '+(n===1?a:b);
const LOCK='<svg width="14" height="14" viewBox="0 0 24 24" fill="#ffd23f" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
const ICON=n=>'<svg class="ci" aria-hidden="true"><use href="#ic-'+n+'"/></svg>',COIN=ICON('coin'),KEYS=ICON('key'),CUP=ICON('tro'),GIFT=ICON('gift').replace('ci"','ci gi"');   // Zeichen für Texte: Münze, Schlüssel, Trophäe
function save(){try{localStorage.setItem(KEY,JSON.stringify(P));}catch(e){}if(AC.LADEN==='ios')sichern();}
/* iPhone-App: iOS darf den Speicher von Webseiten leeren, wenn der Platz knapp wird. Deshalb liegt eine Sicherung bei der App selbst (tools/ios/CapacitorView.swift), höchstens alle zwei Sekunden neu. Fehlt der Spielstand beim Start, legt sie ihn zurück */
function sichern(){if(!sichern.t&&window.Capacitor)sichern.t=setTimeout(()=>{sichern.t=0;nativ('merken',{text:JSON.stringify(P)}).catch(()=>{});},2000);}
/* Das Spiel ist in zwei Tabs offen: Was der eine speichert, gilt sofort auch im anderen. Sonst überschreibt der beim nächsten Speichern, was gerade erspielt wurde */
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue||localTest)return;let o=null;try{o=JSON.parse(e.newValue);}catch(x){}if(!o||typeof o!=='object')return;adopt(o);applySettings();if(!S&&!L&&!mo&&['home','brawlers','stats','chests','modes','maps'].includes(screen))show(screen,false);});
const applySettings=()=>{const s=AC.settings=P.settings;Audio.on=!!s.sound;Music.setOn(s.music);AC.setPalette(s.cb);AC.soft=!s.flash;if(gfx)gfxSet();};let gfx=null;applySettings();
const isUnlocked=k=>AC.owns(P,k);
const cleanName=s=>{const n=String(s||'').replace(/[<>&"']/g,'').trim().slice(0,12);return!n||AC.grob(n)?'Spieler':n;};
const nett=l=>{for(const p of Array.isArray(l)?l:[])if(AC.grob(p.name))p.name='Spieler';return l;};   // Namen, die der Gastgeber schickt (seine Fassung hat vielleicht keinen Filter, siehe AC.grob)
/* Der eigene Name aus einem Eingabefeld */
const myName=id=>{const v=$(id).value;if(AC.grob(v)){$(id).value=P.name;toast('Bitte nimm einen anderen Namen.',3500);}else P.name=cleanName(v);save();};

let touchMode=!!window.Capacitor||matchMedia('(pointer:coarse)').matches,rotDismissed=false;
/* ================= UI-Helfer ================= */
let screen='home';const navStack=[];
const MENU_SCREENS=['home','brawlers','modes','friends','lobby','stats','chests','maps','build'];   // hier läuft die Menü-Musik
function show(id,push=true){
  if(push&&screen&&screen!==id&&screen!=='game')navStack.push(screen);
  if(bd&&id!=='build'&&id!=='game')bdEnd();
  document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));
  if(id!=='friends')joining=null;if(id==='home')roomEv=null;
  screen=id;$('toast').classList.toggle('up',toastUp(id));$('pauseBtn').style.display=$('emoBtn').style.display=id==='game'?'grid':'none';if(id!=='game'){emoPanel(false);document.body.classList.remove('training','tutor');}
  if(id==='home')renderHome();if(id==='brawlers'){renderBrawlers();const c=$('bgrid').querySelector('.sel');if(c)c.scrollIntoView({block:'nearest'});}if(id==='chests')renderChests();if(id==='modes')renderModes();if(id==='maps')renderMaps();if(id==='build')bdShow();if(id==='stats')renderStats();if(L)sayAt();if(id==='lobby'&&L){FR.ask();if(L.late)hostCatchUp();if(L.old)setTimeout(oldFriend,600);}
  if(id==='friends'){$('fName').value=P.name;renderFriends(true);FR.ask(true);$('fStatus').textContent=window.top!==window.self&&!/[?&]local=1/.test(location.search)?'Hinweis: In der Vorschau bei Claude ist der Multiplayer gesperrt. Nutze die installierte App oder die Web-App.':'';}
  if(MENU_SCREENS.includes(id))Music.play('menu');if(id!=='game')Music.duck(false);
  checkRotate();guard();
}
function back(){let t=navStack.pop()||'home';if(t==='lobby'&&!L)t='home';show(t,false);}
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{Audio.play('click');back();});
let toastT=null;/* Stehen unten wichtige Knöpfe oder ist ein Fenster offen: Meldungen oben zeigen */
const toastUp=id=>['brawlers','result','lobby'].includes(id)||!!document.querySelector('.modal.on');
function toast(msg,ms=2600,tap=null){const t=$('toast');t.textContent=msg;t.onclick=tap&&(()=>{t.style.display='none';tap();});t.classList.toggle('tap',!!tap);t.classList.toggle('up',toastUp(screen));t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms);}
function confirmBox(text,info=false,gut=false){return new Promise(res=>{$('cText').textContent=text;$('confirm').classList.add('on');
  $('cNo').style.display=info?'none':'';$('cYes').textContent=info?'OK':'JA';$('cYes').className=info||gut?'btn':'btn red';
  $('cYes').onclick=()=>{$('confirm').classList.remove('on');res(true);};$('cNo').onclick=()=>{$('confirm').classList.remove('on');res(false);};});}
const infoBox=text=>confirmBox(text,true);
document.addEventListener('pointerdown',()=>Audio.resume(),{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('button'))Audio.play('click',.6);});
/* Ein Tipp auf einen Knopf löst immer genau einmal aus. Handys schicken den Klick nämlich nicht immer: Nach einem langen Druck (gut eine halbe Sekunde) warten sie auf ihr eigenes Menü, und auf einem überlasteten Gerät fällt er manchmal auch so aus.
   Kommt nach dem Loslassen keiner, holt ihn das Spiel nach. Kommt er danach doch noch, zählt er nicht doppelt. Nicht nachgeholt wird, wenn der Finger verrutscht ist oder nur eine rollende Liste angehalten hat, bei Links und Eingabefeldern
   und bei Knöpfen mit onTap (ev.defaultPrevented: Sie haben schon beim Berühren ausgelöst) */
{let k=null,ev=null,x=0,y=0,rollt=-1e9,nach=0;const O={capture:true,passive:true},jetzt=()=>performance.now(),weit=e=>{const p=e.changedTouches[0];return Math.hypot(p.clientX-x,p.clientY-y)>12;};
  const knopf=n=>{for(n=n.nodeType===1?n:n.parentElement;n&&n!==document.body;n=n.parentElement){if(n.matches('a,input,textarea,select,label'))return null;if(n.onclick||n.matches('button,[role=button]'))return n;}return null;};
  addEventListener('scroll',()=>{rollt=jetzt();},O);
  addEventListener('touchstart',e=>{const p=e.touches[0];nach=0;ev=e;k=e.touches.length===1&&jetzt()-rollt>160?knopf(e.target):null;x=p.clientX;y=p.clientY;},O);
  addEventListener('touchmove',e=>{if(k&&weit(e))k=null;},O);addEventListener('touchcancel',()=>{k=null;},O);
  addEventListener('contextmenu',e=>{if(k)e.preventDefault();},true);   // sonst bricht Android die Berührung beim langen Druck ab, und das Loslassen kommt nie an
  addEventListener('touchend',e=>{const b=k;k=null;if(!b||ev.defaultPrevented||weit(e))return;let da=false;const h=()=>{da=true;};addEventListener('click',h,true);
    setTimeout(()=>{removeEventListener('click',h,true);const o=document.elementFromPoint(x,y);if(da||e.defaultPrevented||!o||!b.contains(o)||b.disabled)return;   // o: liegt inzwischen etwas darüber, zählt der Tipp nicht mehr
      nach=jetzt()+3000;o.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,detail:1,clientX:x,clientY:y}));},90);},O);
  addEventListener('click',e=>{if(e.isTrusted&&jetzt()<nach){nach=0;e.stopImmediatePropagation();e.preventDefault();}},true);}

/* Fenster (.modal): Beim Öffnen bekommt ein Knopf darin den Tastatur-Fokus (nie ein roter wie JA, LÖSCHEN), der Bildschirm dahinter ist so lange nicht erreichbar, beim Schließen geht der Fokus zurück */
{const all=[...document.querySelectorAll('.modal')],behind=()=>document.querySelectorAll('.scr,#pauseBtn,#emoBtn,#swapBtn,#emoPanel');let top=null,from=null;
  for(const m of all)m.firstElementChild.tabIndex=-1;
  const ob=new MutationObserver(()=>{const m=all.filter(x=>x.classList.contains('on')).pop()||null;if(m===top)return;
    const a=document.activeElement,tippt=!!m&&a.tagName==='INPUT'&&m.contains(a);if(m&&!top)from=tippt?null:a;top=m;guard();for(const x of all)x.inert=!!m&&x!==m;$('toast').classList.toggle('up',toastUp(screen));behind().forEach(e=>e.inert=!!m);
    if(tippt)return;if(m){const b=m.id==='settings'?null:m.querySelector('[data-zuerst]')||[...m.querySelectorAll('.btn')].find(x=>!x.hidden&&!x.disabled&&x.style.display!=='none'&&!x.classList.contains('red'));(b||m.firstElementChild).focus({preventScroll:true});}
    else if(from&&from.isConnected&&from.offsetParent)from.focus({preventScroll:true});});
  for(const m of all)ob.observe(m,{attributes:true,attributeFilter:['class']});}

/* ================= Zeichnen für Menüs ================= */
/* Standbild einer Figur: Kopf und Oberkörper in einer runden Scheibe, Haare und Hüte ragen oben heraus. Der Ur-Look zeigt die ganze runde Figur wie früher (ang gilt nur für ihn).
   Klasse 'pic': Zeichenfläche ist per CSS 1,35-mal so groß wie ihr Platz, damit nichts abgeschnitten wird */
function portrait(cv,type,ang=.6,locked=false,skin=0){
  const g=cv.getContext('2d'),k=cv.classList.contains('pic')?1.35:1,s=cv.width/120/k,o=60*(k-1)*s;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
  g.setTransform(s,0,0,s,o,o);g.save();const neu=AC.koerper(type,skin);
  if(neu){const m=AC.FIG[type].m,z=(m.h+m.r+m.k)*.825;g.beginPath();g.rect(-25,-25,170,87);g.arc(60,62,57,0,Math.PI);g.clip();g.translate(58,57+(z-16)*2.45);g.scale(2.45,2.45);AC.drawBrawler(g,type,1.15,0,{t:1,mv:0,noBlink:1,skin});}   // z = Höhe der Kopfmitte
  else{g.translate(60,70);g.scale(1.9,1.9);AC.drawBrawler(g,type,ang,0,{t:1,mv:0,noBlink:1,skin});}
  g.restore();if(locked)dunkler(g);
  g.globalCompositeOperation='destination-over';const gr=g.createRadialGradient(60,70,5,60,70,58);gr.addColorStop(0,AC.look(type,skin).b.color+'66');gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(0,0,120,120);g.globalCompositeOperation='source-over';
}
/* Gesperrte Figuren sind dunkler. Ohne g.filter: Der rechnet jeden Strich einzeln um, auf schwachen Handys stand die Brawler-Seite damit viele Sekunden */
function dunkler(g){g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(0,0,0,.38)';g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore();}
/* Würfel für „Zufall“: groß als eigenes Zeichen (mode 'mix') oder klein in der Ecke eines Modus-Zeichens */
function dice(g,x,y,r,tilt){
  g.save();g.translate(x,y);g.rotate(tilt);g.fillStyle='#fff';g.strokeStyle='#120a33';g.lineWidth=Math.max(3,r*.2);g.beginPath();g.roundRect(-r,-r,r*2,r*2,r*.42);g.stroke();g.fill();
  g.fillStyle='#120a33';for(const[a,b]of[[0,0],[-1,-1],[1,1],[-1,1],[1,-1]]){g.beginPath();g.arc(a*r*.52,b*r*.52,r*.2,0,7);g.fill();}g.restore();
}
const MAPCARD={name:'Karten',short:'Selbst bauen',color:'#e0662f'};   // kein Modus, teilt sich auf der Modus-Seite ein Feld mit dem Trainingsplatz
function modeIcon(cv,mode,mix,rule){
  const g=cv.getContext('2d'),w=cv.width;g.clearRect(0,0,w,w);g.save();g.translate(w/2,w/2);const s=w/80;g.scale(s,s);
  g.fillStyle=(mode==='mix'?AC.MIX:mode==='maps'?MAPCARD:MODES[mode]).color;g.beginPath();g.arc(0,0,36,0,7);g.fill();g.strokeStyle='#120a33';g.lineWidth=4;g.stroke();
  if(mode==='showdown'){g.fillStyle='#fff';g.beginPath();g.arc(0,-4,18,0,7);g.fill();g.fillRect(-10,8,20,10);g.fillStyle='#1a0f3a';g.beginPath();g.arc(-7,-4,5,0,7);g.arc(7,-4,5,0,7);g.fill();g.fillRect(-6,12,3,6);g.fillRect(3,12,3,6);}
  else if(mode==='gems'){g.fillStyle='#fff';g.beginPath();g.moveTo(0,-22);g.lineTo(16,-6);g.lineTo(0,22);g.lineTo(-16,-6);g.closePath();g.fill();g.fillStyle='#e2c4ff';g.beginPath();g.moveTo(0,-22);g.lineTo(16,-6);g.lineTo(0,-6);g.closePath();g.fill();}
  else if(mode==='bounty'){g.fillStyle='#fff';AC.star(g,0,0,22);g.fill();}
  else if(mode==='zone'){g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.ellipse(0,13,23,10,0,0,7);g.stroke();g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(-3,14);g.lineTo(-3,-24);g.stroke();
    g.fillStyle='#fff';g.beginPath();g.moveTo(-1,-26);g.lineTo(21,-18);g.lineTo(-1,-7);g.closePath();g.fill();}
  else if(mode==='training'){for(const[r,c]of[[24,'#fff'],[17.5,'#e8402f'],[11,'#fff'],[5,'#e8402f']]){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill();}g.strokeStyle='#120a33';g.lineWidth=3;g.beginPath();g.arc(0,0,24,0,7);g.stroke();}
  else if(mode==='boss'){g.save();g.translate(0,5);g.scale(.43,.43);AC.drawBrawler(g,'groll',1.45,0,{t:1,mv:0});g.restore();}
  else if(mode==='mix')dice(g,0,0,17,-.22);
  else if(mode==='maps'){g.fillStyle='#fff';g.strokeStyle='#120a33';g.lineWidth=3;g.beginPath();g.roundRect(-21,-21,42,42,6);g.fill();g.stroke();for(const[a,b,c]of['102','023','310'].flatMap((r,y)=>[...r].map((v,x)=>[x,y,+v]))){if(!c)continue;g.fillStyle=['','#8d6bd8','#3fae4a','#46b4ff'][c];g.fillRect(-18+a*12.4,-18+b*12.4,11.2,11.2);}}
  else{g.save();g.scale(1.9,1.9);AC.drawBall(g,{x:0,y:1,vx:0,vy:0},0,true);g.restore();}
  if(mix)dice(g,26,26,11,.2);if(rule)AC.drawRule(g,rule,-25,25,15);
  g.restore();
}
let showT=0,menuT=0,resultAnim=null;
/* Animierte Figur für Menüs: atmet, blinzelt, schaut sich um und hüpft ab und zu.
   win = jubelt (springt), sad = lässt den Kopf hängen, ring = goldener Ring am Boden (Startbildschirm), left = schaut nach links (Team Rot in der Lobby)
   Die Zeichenfläche ist per CSS (.fig) 1,55-mal so groß wie ihr Platz im Menü, damit Hüte und Waffen auch beim Springen nicht abgeschnitten werden.
   Maße in Figuren-Einheiten: Fläche 121 breit, Boden bei 73 % der Höhe. */
function animPortrait(cv,type,t,o={}){
  const g=cv.getContext('2d'),W=cv.width,s=W/121;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,W);
  const glow=()=>{const gr=g.createRadialGradient(W/2,W*.58,4*s,W/2,W*.58,38*s);gr.addColorStop(0,AC.look(type,o.skin|0).b.color+(o.locked?'33':'88'));gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(0,0,W,W);};
  const schatten=k=>{g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,19.6*k,5.2*k,0,0,7);g.fill();};if(!o.locked)glow();
  let jump=0,sq=0;
  if(o.win){const p=t%1.1;jump=p<.55?Math.sin(p/.55*Math.PI):0;sq=p>=.55&&p<.75?Math.sin((p-.55)/.2*Math.PI):0;}
  else if(!o.sad&&!o.locked){const p=t%5;jump=p<.45?Math.sin(p/.45*Math.PI)*.55:0;sq=p>=.45&&p<.6?Math.sin((p-.45)/.15*Math.PI)*.6:0;}
  g.translate(W/2,W*.73);g.scale(s,s);if(!o.locked)schatten(1-jump*.35);
  if(o.ring){g.strokeStyle='#ffd23f88';g.lineWidth=.9;g.beginPath();g.ellipse(0,0,22.4,6.3,0,0,7);g.stroke();}
  g.save();g.scale(1+sq*.12,1-sq*.12);g.translate(0,-15-jump*18);
  const neu=AC.koerper(type,o.skin);let ang=neu?Math.PI/2-(o.sad?.2:.34)+Math.sin(t*(o.sad?.8:.7))*(o.sad?.14:.42):o.sad?1+Math.sin(t*.8)*.14:.25+Math.sin(t*.7)*.75;if(o.left)ang=Math.PI-ang;
  if(neu)g.scale(.92,.92),g.translate(0,1.3);   // die neuen Körper sind höher als die runden Figuren
  AC.drawBrawler(g,type,ang,0,{t,skin:o.skin,mv:0,atk:!neu&&jump>.25&&!o.sad?1:0,cheer:neu?o.win?Math.min(1,t*3):jump:0,sad:o.sad,noBlink:o.locked});
  g.restore();if(o.locked){dunkler(g);g.globalCompositeOperation='destination-over';schatten(1);g.setTransform(1,0,0,1,0,0);glow();g.globalCompositeOperation='source-over';}   // Schatten und Schein liegen darunter und bleiben, wie sie sind
}
function drawShowcase(dt){   // dt = echte Zeit bis zu 0,25 s: Menüs laufen auf langsamen Handys mit weniger Bildern, aber nicht in Zeitlupe (die Truhe brauchte dort 10 statt 4 s)
  showT+=dt;menuT+=dt;if(demoOn()){demoTick(Math.min(.05,dt));return;}   // hinter einem Fenster mit Vorschau steht alles still
  if(screen==='home'){const cv=$('show');if(cv)animPortrait(cv,P.sel,showT,{ring:1,skin:mySkin(P.sel),win:menuT<nyCheer});if(SEASON==='xmas')drawSky(dt);}
  else if(screen==='brawlers'&&detailSel){const cv=$('bdetail').querySelector('canvas');if(cv){animPortrait(cv,detailSel,menuT,{locked:!isUnlocked(detailSel)&&!skinView,skin:shownSkin(detailSel),win:menuT<cheerEnd});if(menuT<cheerEnd)drawSparks(cv,1-(cheerEnd-menuT)/CHEER);}}
  else if(screen==='maps')mapStep();
  else if(screen==='lobby'){mapStep();lobbyStep(dt);}
  else if(screen==='build')bdTick(dt);
  else if(screen==='result'&&resultAnim){animPortrait($('rCv'),resultAnim.type,menuT,resultAnim);if(resultAnim.win)winSky(dt);}
  if(isOn('gift'))drawGift($('giftCv'),menuT-giftT);
  if(op&&isOn('open')&&!(op.done&&isOn('hero')))drawOpen(dt);   // hinter dem Fenster „Neuer Brawler“ steht das Bild still, das spart auf schwachen Handys viel
  if(heroNow&&isOn('hero')){const c=$('heCv'),t=menuT-heroT;animPortrait(c,heroNow,t,{win:1,ring:1});if(!calm)drawSparks(c,(t%1.6)/1.6);}
  if(isOn('move')&&$('move').dataset.v==='done')animPortrait($('moCv'),P.sel,menuT-moT,{win:1,ring:1,skin:mySkin(P.sel)});
  drawInvited();
  if(mate&&isOn('mate'))animPortrait($('maCv'),mate.b,menuT-mate.t,{ring:1,skin:mate.s});
  if(pd&&isOn('podium'))drawPod(dt);
  if(ruFig&&isOn('rankUp')){const c=$('ruCv'),t=menuT-ruT;animPortrait(c,ruFig.type,t,{skin:ruFig.skin,win:1});if(!calm)drawSparks(c,(t%1.6)/1.6);}
}

/* ================= Startbildschirm ================= */
function renderHome(){
  $('pName').textContent=P.name;$('pTro').textContent=P.trophies;$('pCoins').textContent=num(P.coins);renderTasks();chestBtn();eventBtn();friendTag();
  {const k=giftKind(),b=$('giftBtn');b.hidden=!k;b.classList.toggle('party',k==='party');b.classList.toggle('ur',k==='ur');b.setAttribute('aria-label',(k==='ur'?'Geschenk für die ersten Spieler':k==='party'?'Silvestergeschenk':'Weihnachtsgeschenk')+' öffnen');}newsBar();
  const up=AC.owned(P).some(k=>AC.levelInfo(P,k).can);$('upTag').hidden=!up;$('skinTag').hidden=up||!!P.seen.skins;
  $('bName').replaceChildren(BR[P.sel].name,lvCv(AC.levelOf(P,P.sel),28));$('bRole').textContent=BR[P.sel].role+(P.bt[P.sel]?' · '+plural(P.bt[P.sel],'Trophäe','Trophäen'):'');
  $('rankHome').replaceChildren(rankRow(P.sel));$('rankHome').setAttribute('aria-label',rankText(P.sel)+'. Statistik öffnen');$('statTag').hidden=!!P.seen.stats;
  $('modeName').textContent=MODES[P.mode].name;const ru=soloRule();$('modeShort').textContent=[P.mix?AC.MIX.name:'',ru?ruleName(ru):'',MODES[P.mode].coop?'Stufe '+bossLvl():'',MODES[P.mode].short,P.world?worldName(P.world):''].filter(Boolean).join(' · ');modeIcon($('modeIcon'),P.mode,P.mix,ru);
  // Trophäenweg: der nächste Brawler oder die nächste Truhe
  const n=AC.roadNext(P),bar=elm('div','bar'),i=elm('i');i.style.width=clamp((P.trophies-n.from)/(n.at-n.from),0,1)*100+'%';bar.append(i);
  $('road').replaceChildren((n.k?BR[n.k].name+(n.chest?' und eine Truhe':''):'Nächste Truhe')+' bei '+n.at+' Trophäen',bar);
}
$('toBrawlers').onclick=()=>{   // wer auf den Hinweis LEVEL UP! tippt, landet bei dem Brawler, bei SKINS bei den Looks
  brawlerReturn=null;detailTab='a';skinView=null;const up=AC.owned(P).filter(k=>AC.levelInfo(P,k).can);if(up.length)detailSel=up.includes(P.sel)?P.sel:up[0];else if(!P.seen.skins){P.seen.skins=1;detailTab='l';save();}show('brawlers');};
$('chestBtn').onclick=()=>show('chests');
$('toModes').onclick=()=>show('modes');
$('statBtn').onclick=$('rankHome').onclick=()=>show('stats');
$('toFriends').onclick=()=>show('friends');
/* Eine Runde allein (o wie bei startOffline). Beim allerersten Mal kommt zuerst die kurze Einführung, danach geht es genau dort weiter */
const playSolo=(o={})=>{tryFullscreen();if(P.games||P.trophies||P.seen.tut)startOffline(o);else startTraining({tut:1,next:o});};
$('playBtn').onclick=()=>playSolo();
$('profBtn').onclick=()=>openSettings();
$('setBtn').onclick=()=>openSettings();

/* ================= Tagesaufgaben ================= */
const isOn=id=>$(id).classList.contains('on');
/* Eine Aufgabe als Zeile: Text, Stand und Balken. pick: antippbar, stellt gleich Modus bzw. Brawler ein */
function taskRow(t,pick){
  const el=n=>document.createElement(n),d=el(pick?'button':'span'),a=el('span'),v=el('span');d.className='task'+(t.done?' done':'')+(t.fresh?' fresh':'');
  a.textContent=t.text;v.className='tv';v.innerHTML=t.fresh?'geschafft! +'+AC.COINS.task+' '+COIN:t.done?'geschafft ✓':num(t.have)+' / '+num(t.n)+(pick?' · <span class="go">WÄHLEN ›</span>':'');d.append(a,v);
  if(!t.done){const b=el('span'),i=el('i');b.className='bar';i.style.width=t.have/t.n*100+'%';b.append(i);d.append(b);}
  if(pick)d.onclick=pick;return d;
}
function renderTasks(){
  const l=AC.tasksToday(P),n=l.filter(t=>t.done).length,b=$('taskBadge'),h=$('tasksHome');
  b.textContent=n===3?'✓':3-n;b.classList.toggle('ok',n===3);$('taskBtn').setAttribute('aria-label','Tagesaufgaben, '+n+' von 3 geschafft');
  h.innerHTML='<span class="th"><span>Tagesaufgaben</span><span>'+n+' / 3</span></span>';h.append(...l.map(t=>taskRow(t)));
}
function openTasks(){
  const box=$('taskList');box.textContent='';
  for(const t of AC.tasksToday(P)){const set=t.mode?P.mode===t.mode:t.type?P.sel===t.type:true;
    box.append(taskRow(t,t.done||set?null:()=>{if(t.mode){P.mode=t.mode;P.mix=0;}else P.sel=t.type;save();renderHome();$('tasks').classList.remove('on');toast((t.mode?'Modus: '+MODES[t.mode].name:'Brawler: '+BR[t.type].name)+'. Los geht es mit SPIELEN.');}));}
  $('taskSub').innerHTML='Jede Aufgabe bringt <b>'+AC.COINS.task+'</b> '+COIN+', alle drei zusammen noch einmal <b>'+AC.COINS.allTasks+'</b> '+COIN+' und eine <b>Truhe</b>, mindestens aus Silber. Um Mitternacht kommen neue. Deine Freunde haben heute dieselben.';
  $('tasks').classList.add('on');
}
$('taskBtn').onclick=$('tasksHome').onclick=openTasks;$('taskClose').onclick=()=>$('tasks').classList.remove('on');

/* ================= Tages-Event und Spaßregeln =================
   Regeln: AC.RULES (data.js). Event des Tages: AC.eventOf, der erste Sieg am Tag bringt eine Truhe (AC.eventWin in rewards.js).
   Das Event startet sofort und ändert den eingestellten Modus nicht. Eine Regel für die eigenen Runden steht in P.rule, im Raum in L.rule */
const okRule=k=>AC.isRule(k)||k==='*'?k:'',ruleName=k=>k==='*'?'Zufallsregel':AC.isRule(k)?AC.RULES[k].name:'Keine',soloRule=()=>AC.ruleFits(P.mode)?P.rule:'';
/* '*' = Zufall: jede Runde eine andere Regel, nie zweimal dieselbe hintereinander */
let lastRule='';
function pullRule(k,mode){if(!AC.ruleFits(mode))return'';if(k==='*'){const l=AC.RULE_KEYS.filter(x=>x!==lastRule);k=l[Math.floor(Math.random()*l.length)];}lastRule=k;return k;}
const today=()=>AC.eventOf(AC.dayOf()),evDone=()=>AC.eventDone(P);
/* Bis Mitternacht: dann kommt das nächste Event */
function evLeft(){const n=new Date(),m=Math.max(1,Math.ceil((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n)/60000)),h=Math.floor(m/60);return h?h+' Std. '+(m%60?m%60+' Min.':''):plural(m,'Minute','Minuten');}
/* Knopf rechts neben der Figur auf dem Startbildschirm */
function eventBtn(){
  const e=today(),b=$('evBtn'),c=b.querySelector('canvas'),g=c.getContext('2d'),x=evDone(),w=c.width;g.clearRect(0,0,w,w);AC.drawRule(g,e.rule,w*.5,w*.47,w*.4);
  const m=elm('canvas');m.width=m.height=160;modeIcon(m,e.mode);g.drawImage(m,w*.58,w*.56,w*.42,w*.42);
  b.classList.toggle('neu',!x);$('evLab').textContent=x?'EVENT ✓':'EVENT';b.setAttribute('aria-label','Event des Tages: '+e.name+(x?', geschafft':', noch offen'));
}
function openEvent(){
  const e=today(),r=AC.RULES[e.rule],x=evDone();$('evTtl').textContent=e.name;$('evTxt').innerHTML='<b>'+MODES[e.mode].name+'</b> mit einer Spaßregel. <b>'+r.name+':</b> '+r.txt;
  const g=$('evGoal');g.replaceChildren(elm('span','',AC.eventGoal(e.mode)),elm('span','tv',x?'heute geschafft ✓':'1 Truhe'));g.classList.toggle('done',x);if(!x){const c=elm('canvas');c.width=98;c.height=86;AC.chestPic(c,'silber');g.append(c);}
  $('evPlay').textContent=x?'NOCHMAL SPIELEN':'SPIELEN';evNext();
  ruleSigns($('evIc'),e.rule,e.mode);$('event').style.setProperty('--ec',r.color);$('event').classList.add('on');demoSet($('evCv'),e.mode,e.rule,e.theme);
}
function evNext(){const n=P.ev?P.ev.n|0:0,t='Noch '+evLeft()+' · Morgen: '+AC.eventOf(AC.dayOf()+1).name+(n>1?' · Schon '+n+' geschafft':'');if($('evNext').textContent!==t)$('evNext').textContent=t;}
/* Um Mitternacht gibt es ein neues Event und neue Aufgaben. Wer gerade davor sitzt, sieht sie sofort (gerufen von newYearTick, fünfmal je Sekunde) */
let dayNow=AC.dayOf();
function dayTick(){
  const d=AC.dayOf();if(S)return;if(d===dayNow){if(isOn('event'))evNext();return;}
  dayNow=d;if(screen==='home')renderHome();if(isOn('event'))openEvent();if(isOn('tasks'))openTasks();
}
/* Zeichen von Regel und Modus nebeneinander */
function ruleSigns(c,rule,mode){c.width=248;c.height=136;const g=c.getContext('2d');if(mode){const m=elm('canvas');m.width=m.height=160;modeIcon(m,mode);g.drawImage(m,118,10,118,118);}AC.drawRule(g,rule,mode?68:124,68,62);}
$('evBtn').onclick=()=>openEvent();$('evOk').onclick=()=>{$('event').classList.remove('on');if(screen==='home')renderHome();};
$('evPlay').onclick=()=>{$('event').classList.remove('on');playSolo({ev:today()});};
$('evRoom').onclick=()=>{$('event').classList.remove('on');roomEv=today();show('friends');$('fStatus').textContent='Mach einen Raum auf, dann ist „'+roomEv.name+'“ schon eingestellt.';};
$('evRules').onclick=()=>{$('event').classList.remove('on');openRules();};
let roomEv=null;   // „Mit Freunden“ im Event- oder Kartenfenster: Der nächste eigene Raum startet mit diesem Modus, dieser Regel und dieser Karte

/* ----- Spaßregel aussuchen: für die eigenen Runden oder im Raum für alle ----- */
function openRules(){
  const host=!!(L&&L.net.isHost),cur=()=>host?L.rule:P.rule,e=today();
  const set=k=>{if(host){L.rule=k;broadcastLobby();}else{P.rule=k;save();}tell();};
  const mode=()=>host?L.mode:P.mode;
  const tell=()=>{const k=cur(),r=AC.RULES[k],no=k&&!AC.ruleFits(mode());
    $('ruTell').innerHTML='<b>'+(k?ruleName(k):'Keine Regel')+':</b> '+(r?r.txt:k==='*'?'Jede Runde gilt eine andere Regel. Welche, siehst du erst beim Start.':'Alles ist wie immer.');
    $('ruWhere').textContent=no?'Beim Boss gilt sie nicht, sonst schon.':host?'Gilt für alle in deinem Raum.':k?'Gilt, bis du wieder „Keine“ wählst.':'Tipp an, was du ausprobieren willst.';
    $('rules').classList.toggle('no',!!no);$('ruEv').hidden=!host||L.mode===e.mode&&L.rule===e.rule;demoSet($('ruCvs'),AC.ruleFits(mode())?mode():'bounty',k,k==='dunkel'?'night':P.world||'meadow');};
  chooser($('ruGrid'),['',...AC.RULE_KEYS,'*'].map(k=>[k,k==='*'?'Zufall':ruleName(k),c=>{c.width=c.height=104;AC.drawRule(c.getContext('2d'),k,52,52,46);}]),cur,set);
  $('ruEv').textContent='EVENT DES TAGES: '+e.name;$('ruEv').onclick=()=>{L.mix=0;L.mode=e.mode;L.rule=e.rule;reteam();broadcastLobby();closeRules();toast('Eingestellt: '+e.name+'. Der erste Sieg heute bringt jedem eine Truhe.');};
  $('ruTtl').textContent=host?'Spaßregel für alle':'Spaßregel';$('rules').classList.toggle('raum',host);$('rules').classList.add('on');tell();
}
function closeRules(){$('rules').classList.remove('on');if(isOn('setup'))ruleRow();if(screen==='home')renderHome();if(screen==='modes')worldBtn();if(screen==='lobby')renderLobby();}
$('ruFin').onclick=closeRules;
/* Knopf im Fenster „Runde einstellen“, neben Zufall */
function ruleRow(){
  const b=$('suRule'),c=b.firstChild,no=L&&!AC.ruleFits(L.mode)&&!L.mix,k=no?'':L?L.rule:P.rule;c.width=c.height=72;AC.drawRule(c.getContext('2d'),k,36,36,32);b.lastChild.textContent=no?'Nicht beim Boss':k?ruleName(k):'Keine Spaßregel';b.classList.toggle('an',!!k);b.disabled=!!no;b.setAttribute('aria-label','Spaßregel aussuchen, gerade: '+ruleName(k));
}
$('ruleBtn').onclick=openRules;

/* ----- Vorschau: ein kleiner echter Kampf, an dem man sofort sieht, was eine Regel macht. Dieselbe Welt, dieselben Bots und dasselbe Bild wie im Spiel, nur ohne Ton ----- */
let demo=null;
const QUIET={play(){}},demoOn=()=>isOn('event')||isOn('rules');
function demoSet(cv,mode,rule,theme){
  if(mode==='showdown')mode='bounty';   // die große Karte dauert zu lange, und auf die Regel kommt es an
  const key=[mode,rule,theme].join();if(demo&&demo.cv===cv&&demo.key===key)return;
  if(rule==='*'){const l=AC.RULE_KEYS;rule=l[Math.floor(Math.random()*l.length)];}
  const used=[P.sel],bot=t=>{const l=AC.BRAWLER_KEYS.filter(k=>!used.includes(k)),k=l[Math.floor(Math.random()*l.length)];used.push(k);return{name:'',brawler:k,team:t,isBot:true};};
  const w=new AC.World(mode,[{name:'',brawler:P.sel,skin:mySkin(P.sel),team:0,isBot:true},bot(0),bot(1),bot(1),bot(1)].slice(0,mode==='bounty'?4:5),{lvl:6,theme,rule,special:false});
  if(w.ball){   // Torjagd: ein kurzes Feld mit beiden Toren (15 statt 33 Reihen), und wie in der Verlängerung ohne Torwarte. So drängeln sich alle um den Ball
    const l=[0,1,2,3,13,14,15,16,17,18,19,29,30,31,32],m=new Uint8Array(l.length*w.MW);l.forEach((y,j)=>m.set(w.map.slice(y*w.MW,(y+1)*w.MW),j*w.MW));w.map=m;w.MH=l.length;w.mapVer++;w.ball.y=w.MH*T/2;w.healSpots.length=0;w.extra=true;}
  const r=demo&&demo.cv===cv?demo.r:new AC.Renderer(cv),cx=w.MW*T/2,cy=w.MH*T/2,X=w.MW>>1,Y=w.MH>>1,box=!w.ball;
  // Kleine Kampfarena: 11 × 5 Felder, ringsum eine Mauer, zwei Blöcke darin. So sind immer alle im Bild. Bei der Torjagd folgt es dem Ball
  for(let y=-3;y<=3;y++)for(let x=-6;x<=6;x++)w.setTile((Y+y)*w.MW+X+x,box&&(Math.abs(y)===3||Math.abs(x)===6||x*y===-2&&Math.abs(x)===2)?1:w.bare);w.tileChanges.length=0;if(box)w.healSpots.length=0;if(w.hold)w.hold.left=1e6;if(box&&w.ru.dark)w.ru=Object.assign({},w.ru,{dark:120});   // die Arena ist klein, der Lichtkreis also auch
  demo={cv,key,w,r,box,fx:new AC.FX(),me:w.units[0],cam:{x:cx,y:cy,scale:1},cx,cy,wahl:rule,next:7,aus:0};w.units.forEach(demoPut);r.setMap(w);demoSize();demoTick(0);
}
/* Alle kämpfen in der Mitte: Team 0 links, Team 1 rechts (bei der Torjagd unten und oben) */
function demoPut(u){const d=demo,l=d.w.units.filter(o=>o.team===u.team);u.spawn=d.box?{x:d.cx+(u.team?1:-1)*(150+Math.random()*60),y:d.cy+(l.indexOf(u)-(l.length-1)/2)*76}:{x:d.cx+(l.indexOf(u)-(l.length-1)/2)*96,y:d.cy+(u.team?-1:1)*(80+Math.random()*50)};d.w.respawn(u);u.shieldUntil=0;if(d.box)u.ang=u.team?Math.PI:0;u._spawnT=performance.now()/1000;u.dT=0;}
function demoSize(){const d=demo,b=d.cv.getBoundingClientRect(),k=AC.lowFx?1:Math.min(2,window.devicePixelRatio||1),w=Math.round(b.width*k),h=Math.round(b.height*k);if(w<9)return;d.cam.scale=d.box?Math.min(b.width/572,b.height/286):Math.max(b.width/620,b.height/290);if(d.cv.width===w&&d.cv.height===h&&d.r.dpr===k)return;d.cv.width=w;d.cv.height=h;d.r.dpr=k;d.r.setMap(d.w);}
function demoTick(dt){
  const d=demo;if(!d||d.cv.clientWidth<9)return;const w=d.w,me=d.me;demoSize();
  if(dt&&d.box&&w.ru.dark)for(const u of w.units){   // Im Dunkeln liefen sie sonst oft lange aneinander vorbei: Wer niemanden sieht, sucht den nächsten Gegner
    if(!u.alive||u.ai.tgt||u.ai.seen)continue;const o=w.units.filter(o=>o.alive&&o.team!==u.team).sort((a,b)=>dist(a.x,a.y,u.x,u.y)-dist(b.x,b.y,u.x,u.y))[0];if(o)u.ai.seen={x:o.x,y:o.y,vx:0,vy:0,t:w.time,u:o};}
  if(dt){w.timeLeft=90;w.score[0]=w.score[1]=0;w.countdown=null;w.update(dt);const ev=w.events.splice(0);d.fx.process(ev,w,null,QUIET);d.fx.trauma=d.fx.hitstop=0;d.fx.update(dt);if(w.tileChanges.length){w.tileChanges.length=0;d.r.buildMini();}}
  w.units.forEach(u=>{if(!u.alive&&w.time>(u.dT||(u.dT=w.time+1.3)))demoPut(u);u.gems=Math.min(u.gems||0,2);});
  if(d.box)for(const u of w.units)if(u.alive&&!u.dash&&!u.air&&(Math.abs(u.x-d.cx)>5.5*T||Math.abs(u.y-d.cy)>2.5*T))demoPut(u);   // durch die Mauer gegraben oder gesprungen: zurück in die Arena
  if(w.over)d.aus+=dt;   // Tor! Kurz jubeln, dann geht es von vorn los
  if(d.aus>1.2||d.key.includes('*')&&w.time>d.next){const[m,k,th]=d.key.split(',');d.key='';demoSet(d.cv,m,k,th);return;}
  if(w.ball){   // auf den Ball, aber wer ihm am nächsten ist, bleibt immer im Bild. Nicht über den Spielfeldrand hinaus
    const B=w.ball,n=w.units.filter(u=>u.alive).sort((a,b)=>dist(a.x,a.y,B.x,B.y)-dist(b.x,b.y,B.x,B.y))[0]||B,to=(k,max,view)=>{const v=clamp(B[k],n[k]-view/2+45,n[k]+view/2-45);return max>view?clamp(v,view/2,max-view/2):max/2;},q=Math.min(1,dt*6),c=d.cam;
    c.x+=(to('x',w.MW*T,d.cv.clientWidth/c.scale)-c.x)*q;c.y+=(to('y',w.MH*T,d.cv.clientHeight/c.scale)-c.y)*q;}
  d.r.draw(w,me,d.fx,d.cam,null,w.time);
}

/* ================= Ränge und Statistik ================= */
const RANKS=AC.RANKS,elm=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;};
function rankCv(r,px){const c=elm('canvas','rb');c.width=c.height=px*2;c.style.width=c.style.height=px+'px';c.setAttribute('aria-hidden','true');AC.drawRank(c.getContext('2d'),px,px,px*.78,r);return c;}
/* Level als Abzeichen (sechseckig, lila, auf dem höchsten Level golden) */
function lvCv(lv,px){const c=elm('canvas','lvb');c.width=c.height=px*2;c.style.width=c.style.height=px+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Level '+lv);AC.drawLevel(c.getContext('2d'),px,px,px*.86,lv);return c;}
const rankText=k=>{const p=AC.rankPts(P,k),r=AC.rankAt(p),n=RANKS[r+1];return'Rang von '+BR[k].name+': '+RANKS[r].name+(n?', '+p+' von '+n.at+' Punkten bis '+n.name:', höchster Rang');};
/* Rang als Zeile: Abzeichen, Name, Punkte und Balken bis zum nächsten Rang. m = Rückgabe von AC.recordRound: zeigt den Zuwachs, der Balken läuft vom alten Stand los */
function rankRow(k,m){
  const p=AC.rankPts(P,k),r=AC.rankAt(p),a=RANKS[r],n=RANKS[r+1],pos=x=>n?clamp((x-a.at)/(n.at-a.at),0,1)*100+'%':'100%',d=elm('span','rk'),b=elm('span','bar'),i=elm('i');
  const up=m&&m.to>m.from,nm=elm('span','rn',up?'Rang '+a.name+'!':m?'+'+m.pts:a.name),v=elm('span','rv',up?'+'+m.pts:n?num(p)+' / '+num(n.at):num(p));b.append(i);d.append(rankCv(r,38),nm,v,b);
  if(m&&!up)nm.append(elm('small','',m.pts===1?'Rangpunkt':'Rangpunkte'));
  if(m&&m.to===m.from){i.style.width=pos(m.old);setTimeout(()=>i.style.width=pos(p),500);}else{i.style.width=pos(p);if(m)d.classList.add('up');}
  d.setAttribute('role','img');d.setAttribute('aria-label',rankText(k)+(m?', diese Runde plus '+m.pts:''));return d;
}
const listOf=l=>l.length>1?l.slice(0,-1).join(', ')+' und '+l[l.length-1]:l[0]||'';
const rankPrize=(r,art='')=>listOf([RANKS[r].coins?num(RANKS[r].coins)+' Münzen':'',RANKS[r].look?RANKS[r].look===AC.SKIN_CROWN?'Krone':'Sternen-Look':'',art+AC.CHESTS[RANKS[r].chest].name].filter(Boolean));
/* Neuer Rang: Fenster mit der jubelnden Figur, der Belohnung und dem nächsten Ziel */
let rankNews=null,rankT=0,rankThen=null,ruFig=null,ruT=0;
function openRankUp(then){
  const m=rankNews;rankNews=null;clearTimeout(rankT);rankThen=then||null;if(!m){if(then)then();return;}
  const n=RANKS[m.to+1],b=BR[m.type].name;ruFig={type:m.type,skin:m.look||mySkin(m.type)};ruT=menuT;$('ruBadge').replaceChildren(rankCv(m.to,84));
  $('ruTitle').textContent='Rang '+RANKS[m.to].name+'!';$('ruTxt').innerHTML='<b>'+b+'</b> ist aufgestiegen. '+(m.look?'Neuer Look: <b>'+AC.skinName(m.type,m.look)+'</b>. ':'')+(m.coins?'<b>+'+m.coins+'</b> '+COIN+' ':'')+'und eine <b>'+AC.CHESTS[RANKS[m.to].chest].name+'</b>.';
  $('ruNext').textContent=n?'Als Nächstes: '+n.name+' bei '+num(n.at)+' Punkten, dafür gibt es '+rankPrize(m.to+1,'eine ')+'.':'Höher geht es nicht. Du bist mit '+b+' ganz oben!';
  $('ruWear').hidden=!m.look;$('ruWear').onclick=()=>{wearSkin(m.type,m.look);closeRankUp();toast(AC.skinName(m.type,m.look)+' sitzt!');};
  $('rankUp').classList.add('on');Audio.play('rankup');AC.vibrate([60,60,120]);
}
function closeRankUp(){$('rankUp').classList.remove('on');ruFig=null;const f=rankThen;rankThen=null;if(f)f();}
$('ruOk').onclick=closeRankUp;
const afterRank=f=>{const g=()=>rankNews?openRankUp(()=>heroes(f)):heroes(f);if(cupNews)openPod(g);else g();};   // Nach dem Ergebnis: Siegerpodest, Rangaufstieg, neue Brawler, dann f

/* ================= Siegerpodest =================
   Ende eines Turniers (Raum, cupRound): Alle, die mitgespielt haben, stehen auf ihrer Stufe, der Sieger bekommt den Pokal.
   cupNews = Endstand, den man noch nicht gesehen hat ({…, me: der eigene Platz in l, r: was es dafür gab}), pd = der gerade gezeigte mit seiner Uhr t */
let cupNews=null,pd=null,podT=0,podThen=null;
const pfw=new AC.Fireworks(),POD={rise:.42,cup:1.35,land:1.7,hoch:[0,112,80,56]};pfw.onPop=()=>{if(pfw.loud-->0)Audio.play('pop',.35);};   // Zeiten in Sekunden, hoch: Höhe der Stufen für Platz 1 bis 3
/* Die Belohnung ist sofort gutgeschrieben, das Fenster zeigt sie nur noch */
function podGot(o,i){const x=o.l[i],r=x&&AC.cupDone(P,o.id,x.p===1);if(!r)return;save();cupNews={...o,me:i,r};podSoon();}
/* Meistens geht es nach dem Ergebnis auf (showResult). Kam die Nachricht später oder steht man schon in der Lobby, dann von hier aus, sobald nichts anderes offen ist */
function podSoon(){clearTimeout(podT);podT=setTimeout(()=>{if(!cupNews||S)return;if(['result','lobby','home'].includes(screen)&&!document.querySelector('.modal.on'))afterRank();else podSoon();},1400);}
/* Rangliste eines Turniers: Platz, Gesicht, Name, Siege. me = die eigene Zeile */
const cupList=(box,l,me)=>box.replaceChildren(...l.map((x,i)=>{const d=elm('li',i===me?'me':''),c=elm('canvas');c.width=c.height=96;portrait(c,x.b,.6,false,x.s);d.append(elm('b',x.p===1?'eins':'',x.p+'.'),c,elm('span','n',x.n),elm('span','w',plural(x.c,'Sieg','Siege')));return d;}));
function openPod(then){
  const o=cupNews;cupNews=null;clearTimeout(podT);podThen=then||null;if(!o){if(then)then();return;}
  const w=o.l.filter(x=>x.p===1),win=o.l[o.me].p===1,r=o.r,k=o.l.map((_,i)=>i%2?-(i+1)/2:i/2),mid=(Math.min(...k)+Math.max(...k))/2;   // k: der Beste in der Mitte, die anderen abwechselnd links und rechts
  pd={...o,win,t:calm?9:0,dots:[],x:k.map(v=>v-mid)};pfw.up=[];pfw.dots=[];pfw.next=.2;pfw.loud=6;
  $('pdTtl').textContent=win?w.length>1?'Ihr habt gewonnen!':'Du hast gewonnen!':listOf(w.map(x=>x.n))+(w.length>1?' gewinnen!':' gewinnt!');$('pdSub').textContent='Turnier bis '+o.g+' Siege · '+plural(o.n,'Runde','Runden');
  cupList($('pdList'),o.l,o.me);
  $('pdGot').innerHTML=(win?'Dafür gibt es ':'Fürs Mitspielen: ')+(r.keys?'<b>+'+r.keys+'</b> '+KEYS+(r.chests.length?' und eine <b>'+AC.CHESTS[r.chests[0]].name+'</b>':''):'eine <b>'+AC.CHESTS[r.chests[0]].name+'</b>')+(win?'!':'');
  $('podium').classList.add('on');if(calm)Audio.play('pokal');
}
function closePod(){$('podium').classList.remove('on');pd=null;const f=podThen;podThen=null;if(f)f();else if(screen==='home')renderHome();}
$('pdOk').onclick=closePod;
function drawPod(dt){
  const o=pd,cv=$('pdCv'),w=760,h=Math.max(400,Math.round(w*cv.clientHeight/(cv.clientWidth||w)));if(cv.height!==h)cv.height=h;   // so hoch, wie Platz ist: Es sollen immer alle ganz im Bild sein
  const g=cv.getContext('2d'),t0=o.t,t=o.t+=dt,n=o.l.length,at=x=>t0<x&&t>=x,E=h-30,Z=n<4?2.5:2.15,B=Math.min(n<4?205:176,(w-40)/n),auf=p=>p>3?.05:p===3?.05:p===2?.4:.78;
  for(const p of new Set(o.l.map(x=>x.p)))if(p<4&&at(auf(p)))Audio.play('cardin',.7);
  if(at(POD.land)){Audio.play('pokal');AC.vibrate(o.win?[60,50,60,50,160]:60);if(!calm)for(let i=0;i<(AC.lowFx?26:54);i++){const a=-Math.PI/2+(Math.random()-.5)*2.4,v=220+Math.random()*460;o.dots.push({x:w/2+(Math.random()-.5)*w*.5,y:E-210,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.4+Math.random()*1.6,m:0,r:Math.random()*6,c:['#ffd23f','#ff5f9e','#5fd8ff','#8dff8a','#c08bff'][i%5]});}}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);const an=Math.max(0,Math.min(1,(t-POD.land)/.4)),k=AC.soft?.55:1;
  const q=g.createRadialGradient(w/2,E-200,20,w/2,E-200,w*.5);q.addColorStop(0,'#ffd23f55');q.addColorStop(1,'#ffd23f00');g.globalAlpha=(.35+.65*an)*k;g.fillStyle=q;g.fillRect(0,0,w,h);g.globalAlpha=1;
  if(!calm&&t>POD.land){pfw.step(dt,w,h,.7);pfw.draw(g,.9);}
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(w/2,E+8,Math.min(w*.49,B*n*.56),20,0,0,7);g.fill();
  // von hinten nach vorn: erst alle Stufen, dann die Figuren
  const l=o.l.map((x,i)=>{const f=Math.max(0,Math.min(1,(t-auf(x.p))/POD.rise)),H=(POD.hoch[x.p]||0)*(1-(1-f)*(1-f)),X=w/2+o.x[i]*B;return{x,i,f,H,X};}),C=[0,['#ffd23f','#b97a10','#fff0ab'],['#d3dcef','#7c88ab','#ffffff'],['#e09a5c','#8c4f1d','#ffd3a6']];
  for(const{x,H,X}of l)if(H>1){const c=C[x.p],b=B-6,L=X-b/2,Y=E+4-H,r=g.createLinearGradient(0,Y,0,E+4);r.addColorStop(0,c[0]);r.addColorStop(1,c[1]);
    g.fillStyle='#120a33';g.beginPath();g.roundRect(L-4,Y-13,b+8,H+17,[13,13,6,6]);g.fill();g.fillStyle=r;g.fillRect(L,Y,b,H);g.fillStyle=c[2];g.beginPath();g.roundRect(L,Y-9,b,13,[10,10,3,3]);g.fill();
    if(H>30){g.fillStyle='#120a33';g.font=Math.min(H*.68,66)+'px "Lilita One",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(x.p,X,Y+4+(H-4)/2);}}
  for(const{x,i,f,H,X}of l.slice().reverse()){   // der Sieger zuletzt, sein Pokal liegt über allem
    const sieg=x.p===1&&t>POD.land,ph=(t*.9+i*.37)%1.1,j=calm||!an?0:ph<.5?Math.sin(ph/.5*Math.PI)*(sieg?.55:.28):0,pop=calm?1:Math.min(1,.4+f);
    g.save();g.translate(X,E-1-H);g.scale(Z,Z);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,19*(1-j*.3),5,0,0,7);g.fill();
    if(i===o.me){g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.ellipse(0,0,23,6.6,0,0,7);g.stroke();}
    g.scale(pop,pop);g.translate(0,-13-j*12);if(x.s!==AC.SKIN_UR)g.scale(.92,.92);AC.drawBrawler(g,x.b,Math.PI/2+(X<w/2-9?-.3:X>w/2+9?.3:0)+(calm?0:Math.sin(t*.8+i)*.12),0,{t:t+i,skin:x.s,mv:0,cheer:sieg?1:an*(.35+.35*Math.sin(t*5+i*2)),noWeapon:1});g.restore();
    if(x.p===1&&t>POD.cup){const z=Math.min(1,(t-POD.cup)/(POD.land-POD.cup)),y=E-1-H-Z*(74+j*12);g.save();g.translate(X,y-(1-z*z)*260);g.rotate(calm?0:Math.sin(t*2.2)*.06);AC.drawCup(g,Z*.49,t);g.restore();}}
  for(const d of o.dots){d.l-=dt;d.vx*=1-1.1*dt;d.vy+=(260-d.vy*1.6)*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.r+=dt*7;if(d.l<=0)continue;g.globalAlpha=Math.min(1,d.l*2);g.fillStyle=d.c;g.save();g.translate(d.x,d.y);g.rotate(d.r*.4);g.fillRect(-5,-3.4*Math.abs(Math.cos(d.r)),10,6.8*Math.abs(Math.cos(d.r))+1);g.restore();}g.globalAlpha=1;
}

/* ================= Neue Brawler ================= */
/* heroQ: frisch freigeschaltet (Trophäen, Aufgabe oder Truhe), noch nicht gefeiert */
const heroQ=[];let heroNow=null,heroT=0,heroThen=null;
function heroes(f){
  const k=heroQ.shift();heroThen=f||null;if(!k){if(f)f();return;}
  const b=BR[k],w=b.way==='box'?AC.RARITY[b.rar]:null;heroNow=k;heroT=menuT;$('hero').style.setProperty('--rc',w?w.color:'#ffd23f');
  $('heTag').textContent=w?w.name:b.way==='task'?'Aufgabe geschafft':'Neuer Brawler';$('heName').textContent=b.name;$('heTxt').innerHTML='<b>'+b.role+'</b> gehört jetzt dir!<br>'+b.atk+'.';
  $('hero').classList.add('on');Audio.play('newhero');AC.vibrate([50,40,50,40,140]);
}
function closeHero(){$('hero').classList.remove('on');heroNow=null;const f=heroThen;heroThen=null;heroes(f);if(screen==='chests')renderChests();else if(screen==='home')renderHome();}
$('heOk').onclick=closeHero;
$('heWear').onclick=()=>{const k=heroNow;P.sel=k;save();if(L)lobbyPick(k);closeHero();toast('Du spielst jetzt '+BR[k].name+'.');};
/* Einmal nach dem Update auf v4.0: Was ist neu, was bleibt? (AC.moveProfile) */
function tellMoved(){
  if(S||screen!=='home')return;if(!P.moved){heroes();return;}
  const m=P.moved;delete P.moved;save();$('mvTxt').innerHTML=['Jeder Brawler hat jetzt ein <b>Level</b> von 1 bis 10. Jedes bringt 5 % mehr Leben und Schaden.'+(m.lv?' Wegen deiner Ränge '+(m.lv>1?'starten '+m.lv+' Brawler':'startet einer')+' gleich höher.':''),
    'In <b>Truhen</b> stecken Münzen, XP zum Leveln und mit Glück neue Brawler. Schlüssel gibt es in jeder Runde.',
    (m.all?'„Alle Brawler frei“ gibt es nicht mehr. ':'')+'Was du <b>erspielt oder schon gespielt</b> hast, bleibt deins. Den Rest holst du dir mit Trophäen, Aufgaben oder Truhen.'].map(t=>'<li>'+t+'</li>').join('');
  $('mvPics').replaceChildren(...AC.WELCOME.map(k=>{const c=elm('canvas');c.width=196;c.height=172;AC.chestPic(c,k);return c;}));$('moved').classList.add('on');Audio.play('gift');
}
$('mvOk').onclick=()=>{$('moved').classList.remove('on');renderHome();heroes();};$('mvGo').onclick=()=>{$('moved').classList.remove('on');heroes(()=>{show('chests');openBox();});};

/* ================= Truhen ================= */
/* Was drinsteckt, woher sie kommen und die Chancen: AC.CHESTS, AC.KEYS, AC.ROAD in progress.js */
const bestChest=()=>AC.CHEST_KEYS.filter(k=>P.chests.includes(k)).pop()||'';
const chestCv=k=>{const c=elm('canvas');c.width=196;c.height=172;AC.chestPic(c,k);return c;};
const svgIcon=n=>{const d=elm('div');d.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-'+n+'"/></svg>';return d.firstChild;};
/* Knopf neben der Figur auf dem Startbildschirm: die beste wartende Truhe und die Schlüssel für die nächste */
function chestBtn(){
  const b=$('chestBtn'),n=P.chests.length,x=P.keys|0,g=$('chestBadge');AC.chestPic(b.querySelector('canvas'),bestChest()||'holz');b.classList.toggle('da',n>0);g.textContent=n;g.hidden=!n;
  $('chestKeys').innerHTML='<i style="width:'+x/AC.KEYS.chest*100+'%"></i><b>'+KEYS+x+' / '+AC.KEYS.chest+'</b>';
  b.setAttribute('aria-label','Truhen: '+(n?plural(n,'wartet','warten'):'keine da')+', '+x+' von '+AC.KEYS.chest+' Schlüsseln für die nächste');
}
const pct=x=>String(Math.round(x*1000)/10).replace('.',',')+' %';
function renderChests(){
  const n=P.chests.length,K=AC.KEYS,R=AC.ROAD;$('cCoins').textContent=num(P.coins);$('cTitle').textContent=n?n===1?'Eine Truhe wartet auf dich!':n+' Truhen warten auf dich!':'Gerade wartet keine Truhe';
  $('cGrid').replaceChildren(...AC.CHEST_KEYS.map(k=>{const c=AC.CHESTS[k],x=P.chests.filter(a=>a===k).length,d=elm('button','cc'+(x?' da':' nil'));d.dataset.k=k;d.append(chestCv(k),elm('b','',c.name.replace('truhe','')),elm('span','go',x?'ÖFFNEN':'keine'));
    if(x>1)d.append(elm('span','badge',x));d.disabled=!x;d.setAttribute('aria-label',c.name+(x?': '+x+' da, öffnen':': keine da'));d.onclick=()=>openBox(k);return d;}));
  // Was bringt die nächste? Schlüssel, Trophäenweg, Tagesaufgaben
  const w=AC.roadNext(P),day=AC.tasksToday(P).filter(t=>t.done).length,to=P.trophies|0;
  $('cNext').replaceChildren(meter(svgIcon('key'),'Schlüssel',(P.keys|0)+' / '+K.chest,(P.keys|0)/K.chest,'für jede Runde'),
    meter(svgIcon('tro'),'Trophäenweg',to+' / '+w.at,clamp((to-w.from)/(w.at-w.from),0,1),[w.k?BR[w.k].name:'',w.chest?AC.CHESTS[w.chest].name:''].filter(Boolean).join(' + ')),
    meter(svgIcon('task'),'Tagesaufgaben',day+' / 3',day/3,day===3?'morgen gibt es neue':'alle drei: Truhe'));
  // Diese Brawler gibt es nur hier
  const l=AC.boxBrawlers(),miss=l.filter(k=>!AC.owns(P,k)),left=AC.CHEST.pity-(P.pity|0);
  $('cNew').replaceChildren(...l.sort((a,b)=>AC.RARE_KEYS.indexOf(BR[a].rar)-AC.RARE_KEYS.indexOf(BR[b].rar)).map(k=>{const q=AC.RARITY[BR[k].rar],own=AC.owns(P,k),d=elm('button',own?'hab':''),c=elm('canvas','pic');c.width=c.height=132;portrait(c,k,.6,!own);d.style.setProperty('--rc',q.color);
    d.append(c,elm('span','',BR[k].name),elm('small','',own?'✓ deiner':q.name));d.setAttribute('aria-label',BR[k].name+', '+q.name+(own?', gehört dir':'')+'. Ansehen');d.onclick=()=>{detailSel=k;skinView=null;brawlerReturn=null;show('brawlers');};return d;}));
  $('cPity').textContent=!miss.length?'Du hast sie alle! In den Truhen warten weiter Münzen und XP.':left<2?'In deiner nächsten Truhe ist sicher einer dabei!':'Spätestens in '+left+' Truhen ist sicher einer dabei.';
  $('cOdds').replaceChildren(...AC.CHEST_KEYS.map(k=>{const c=AC.CHESTS[k],d=elm('div','cr'),t=elm('span','w'),z=elm('span','z');t.innerHTML='<b>'+num(c.coins[0])+'–'+num(c.coins[1])+'</b> '+COIN+' und je <b>'+c.xp[0]+'–'+c.xp[1]+'</b> XP für '+plural(c.packs,'Brawler','Brawler');
    c.neu.forEach((p,i)=>{const r=AC.RARITY[AC.RARE_KEYS[i]],s=elm('span',AC.boxBrawlers(AC.RARE_KEYS[i]).some(b=>!AC.owns(P,b))?'':'weg',r.name+' '+pct(p));s.style.color=r.color;z.append(s);});d.append(chestCv(k),elm('b','',c.name),elm('span','p',pct(c.p)),t,z);return d;}));
  const how=(pic,t)=>{const p=elm('span');p.innerHTML=t;return[pic,p];},bs=elm('canvas'),rk=rankCv(2,28);bs.width=bs.height=80;modeIcon(bs,'boss');
  $('cHow').replaceChildren(...how(svgIcon('key'),K.chest+' Schlüssel sind eine Truhe. Ein Sieg bringt '+K.win+', Unentschieden '+K.draw+', eine Niederlage '+K.loss+'. Im Showdown je nach Platz '+K.place[0]+' bis '+K.place[5]+'. Mit Freunden gibt es '+K.friends+' mehr. Welche Truhe kommt, entscheidet das Glück (Zahl neben dem Namen).'),
    ...how(svgIcon('tro'),'Alle '+R.step+' Trophäen mindestens eine Silbertruhe, alle '+R.big+' mindestens eine Goldtruhe.'),...how(svgIcon('task'),'Alle drei Tagesaufgaben geschafft: mindestens eine Silbertruhe.'),
    ...how(rk,'Jeder neue Rang eines Brawlers bringt eine Truhe, bis zur Kristalltruhe beim Meister.'),...how(bs,'Jede Boss-Stufe, die du zum ersten Mal besiegst.'));
}
/* Truhe öffnen. Der Inhalt ist sofort gutgeschrieben (AC.openChest), alles Weitere ist Schau.
   op = {r = Inhalt, t = Uhr, n = so viele Karten sind aufgedeckt, cards, auf = offen, done, dots = Funken}. OP = Zeiten in Sekunden: Aufkommen, Rütteln, Aufspringen, erste Karte, Abstand der Karten */
let op=null;const OP=calm?{land:0,rock:0,open:.2,card:.2,gap:0}:{land:.32,rock:.5,open:1.2,card:1.55,gap:.34};
function openBox(kind){
  if(!P.chests.includes(kind))kind=bestChest();if(!kind)return;
  const xp0=Object.assign({},P.xp),r=AC.openChest(P,P.chests.indexOf(kind)),box=$('opCards');if(r.neu)heroQ.push(r.neu);heroQ.push(...AC.claimBrawlers(P));save();
  const card=(c,pic,big,small)=>{const d=elm('div','oc '+c);d.append(pic,elm('span','',big),elm('small','',small));box.append(d);return d;};
  box.textContent='';card('geld',svgIcon('coin'),'+'+num(r.coins),'Münzen');
  for(const p of r.packs){
    if(!p.n){card('geld',svgIcon('coin'),'+'+num(p.coins),p.k?BR[p.k].name+' ist voll':'statt XP');continue;}
    const i=AC.levelInfo(P,p.k),c=elm('canvas','pic'),d=card('xp',c,'+'+p.n+' XP',BR[p.k].name),b=elm('span','bar'),f=elm('i'),at=x=>i.max?100:clamp(x/i.need,0,1)*100+'%';c.width=c.height=132;portrait(c,p.k,.6,false,mySkin(p.k));
    f.style.width=at(xp0[p.k]|0);d.to=()=>{f.style.width=at(i.have);if(i.can){d.classList.add('can');d.querySelector('small').textContent='LEVEL UP!';}};b.append(f);d.append(b);}
  if(r.neu){const c=elm('canvas','pic'),q=AC.RARITY[BR[r.neu].rar],d=card('neu',c,BR[r.neu].name,'NEU!');c.width=c.height=132;portrait(c,r.neu,.6);d.style.borderColor=q.color;}
  box.classList.toggle('viel',box.children.length>4);$('opTtl').textContent=AC.CHESTS[kind].name;$('opCv').style.setProperty('--oc',AC.CHESTS[kind].color+'66');
  op={r,t:0,n:0,cards:[...box.children],auf:false,done:false,dots:[],big:kind==='gold'||kind==='kristall'||!!r.neu};opBtns();$('open').classList.add('on');if(calm)drawOpen(0);
}
function opBtns(){
  const n=P.chests.length,o=op,up=o.done&&o.r.packs.map(p=>p.k).find(k=>k&&AC.levelInfo(P,k).can);$('opMain').textContent=!o.done?'ÜBERSPRINGEN':n?'NÄCHSTE TRUHE ('+n+')':'FERTIG';$('opMain').className='btn'+(o.done?'':' gray');
  $('opDone').classList.toggle('weg',!o.done||!n);$('opUp').classList.toggle('weg',!up);
  if(up){$('opUp').textContent=BR[up].name.toUpperCase()+' LEVELN';$('opUp').onclick=()=>{closeOpen();detailSel=up;detailTab='v';skinView=null;brawlerReturn=null;show('brawlers');};}
}
function closeOpen(){$('open').classList.remove('on');op=null;if(screen==='chests')renderChests();else if(screen==='home')renderHome();else if(screen==='result')resChest();}
const opEnd=()=>OP.card+(op.cards.length-1)*OP.gap+.35,opSkip=()=>{op.t=Math.max(op.t,opEnd());};
$('opMain').onclick=()=>{if(!op)return;if(!op.done)opSkip();else if(P.chests.length)openBox(op.r.kind);else closeOpen();};
$('opDone').onclick=()=>{if(op&&!op.done)opSkip();else closeOpen();};$('opCv').onclick=()=>{if(op&&!op.done)opSkip();};
function drawOpen(dt){
  const o=op,cv=$('opCv'),g=cv.getContext('2d'),w=cv.width,h=cv.height,t0=o.t,t=o.t+=dt,at=x=>t0<x&&t>=x&&!o.auf,kind=o.r.kind,col=AC.CHESTS[kind].color,X=w/2,Y=h-38,Z=2.1;
  if(at(OP.land)&&!calm)Audio.play('cardin',.5);if(!calm&&(at(OP.rock)||at(OP.rock+.38)))Audio.play('crattle',.8);
  if(!o.auf&&t>=OP.open){
    o.auf=true;o.at=t;Audio.play(o.big?'copenbig':'copen');AC.vibrate(o.big?[40,30,90]:40);
    if(!calm)for(let i=0,n=(AC.lowFx?.5:1)*(o.big?44:20);i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*2,v=260+Math.random()*520;o.dots.push({x:X+(Math.random()-.5)*150,y:Y-110,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.8+Math.random()*.9,r:7+Math.random()*9,c:[col,'#fff6c8','#ffd23f'][i%3]});}
  }
  while(o.n<o.cards.length&&t>=OP.card+o.n*OP.gap){const c=o.cards[o.n++],geld=c.classList.contains('geld');c.classList.add('da');if(c.to)setTimeout(c.to,calm?0:120);Audio.play(geld?'coin':'cardin',.8);}
  if(!o.done&&t>=opEnd()){o.done=true;opBtns();if(o.r.packs.some(p=>p.n))Audio.play('xp',.8);if(heroQ.length)setTimeout(()=>{if(op===o&&isOn('open')&&!heroNow)heroes();},calm?0:500);}
  // Bild: Lichtschein, Strahlen, Truhe, Funken
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);const s=o.auf?t-o.at:0,auf=o.auf?Math.min(1,s/.26):0,k=AC.soft?.55:1;
  if(auf){
    const q=g.createRadialGradient(X,Y-150,10,X,Y-150,330);q.addColorStop(0,col+'cc');q.addColorStop(.4,col+'44');q.addColorStop(1,col+'00');g.globalAlpha=auf*k*.8;g.fillStyle=q;g.fillRect(0,0,w,h);
    g.save();g.translate(X,Y-150);g.rotate(calm?0:s*.16);g.fillStyle=col;g.globalAlpha=auf*k*.13;for(let i=0;i<10;i++){g.rotate(Math.PI/5);g.beginPath();g.moveTo(0,0);g.lineTo(-46,-460);g.lineTo(46,-460);g.closePath();g.fill();}g.restore();g.globalAlpha=1;}
  let y=0,sq=0,rot=0;
  if(!calm&&!o.auf){const f=Math.min(1,t/OP.land),d=t-OP.land;y=-(1-f*f)*330;if(d>0&&d<.17)sq=Math.sin(d/.17*Math.PI);
    if(t>OP.rock){const z=(t-OP.rock)/(OP.open-OP.rock),a=Math.abs(Math.sin(t*13));rot=Math.sin(t*39)*.055*z;y=-a*13*z;sq=(1-a)*.28*z;}}
  else if(o.auf&&!calm&&s<.32)sq=-Math.sin(s/.32*Math.PI)*.55;
  g.save();g.translate(X,Y+y);g.rotate(rot);g.scale(Z,Z);AC.drawChest(g,kind,{open:auf<1?auf*(2-auf):1,t,sq});g.restore();
  for(const d of o.dots){d.l-=dt;d.vy+=900*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.l<=0)continue;g.globalAlpha=Math.min(1,d.l*2.4);g.fillStyle=d.c;AC.star4(g,d.x,d.y,d.r);g.fill();}g.globalAlpha=1;
}
/* Einmal nach dem Update: Punkte für die Runden von früher */
function tellRanks(){
  const s=P.st;if(!s.news||S||screen!=='home')return;const l=s.news.l.filter(([k])=>BR[k]),box=$('rnList');box.textContent='';if(!l.length)return;
  for(const[k,r]of l.slice(0,4)){const d=elm('div','rnr'),c=elm('canvas');c.width=c.height=132;portrait(c,k,.6,false,mySkin(k));d.append(c,elm('span','',BR[k].name),rankCv(r,34),elm('span','rn',RANKS[r].name));box.append(d);}
  $('rnTxt').innerHTML='Jeder Brawler hat jetzt einen Rang, von Bronze bis Meister. Für deine bisherigen Runden '+(l.length>1?'sind '+l.length+' Brawler':'ist '+BR[l[0][0]].name)+' schon aufgestiegen'+(s.news.coins?': <b>+'+num(s.news.coins)+'</b> '+COIN:'')+'.';
  delete s.news;save();$('rankNew').classList.add('on');return true;
}
$('rnOk').onclick=()=>{$('rankNew').classList.remove('on');tellMoved();};$('rnStats').onclick=()=>{$('rankNew').classList.remove('on');show('stats');};
/* Balken-Zeile: Bild, Name, Wert, Balken (f = 0 bis 1) */
function meter(pic,name,val,f,sub){const d=elm('div','mt'),b=elm('span','bar'),i=elm('i');i.style.width=f*100+'%';b.append(i);const n=elm('span','mn',name);if(sub)n.append(elm('small','',sub));d.append(pic,n,elm('span','mv',val),b);return d;}
function renderStats(){
  const s=P.st,G=P.games,min=Math.round(s.sec/60);if(!P.seen.stats){P.seen.stats=1;save();}
  $('stTiles').replaceChildren(...[['Runden',num(G),'gespielt'],['Siege',num(P.wins),G?Math.round(P.wins/G*100)+' %':''],['Besiegt',num(s.k),s.kMax?'Rekord: '+s.kMax:'Gegner'],
    ['Siegesserie',num(s.runMax),s.run>1?'gerade: '+s.run:'längste'],['Bester Spieler',num(s.best)+' ×','der Runde'],['Spielzeit',min<60?min+' min':Math.floor(min/60)+' h',min<60?'':min%60+' min'],...P.cu?[['Turniere',num(P.cu.n),'gewonnen'],['Mitgespielt',num(P.cu.g),P.cu.g===1?'Turnier':'Turniere'],['Truhen',num(P.box|0),'geöffnet']]:[]].map(([a,v,x])=>{const d=elm('div','tile');d.append(elm('span','tl',a),elm('b','',v),elm('small','',x));return d;}));
  $('stOld').hidden=!s.old;
  $('stModes').replaceChildren(...AC.MODE_KEYS.map(k=>{const o=s.m[k]||{n:0,w:0},c=elm('canvas');c.width=c.height=80;modeIcon(c,k);const d=meter(c,MODES[k].name,o.n?Math.round(o.w/o.n*100)+' %':'–',o.n?o.w/o.n:0,o.n?num(o.w)+' von '+num(o.n):'noch nicht gespielt');if(!o.n)d.classList.add('nil');return d;}));
  $('stBoss').replaceChildren(...Array.from({length:10},(_,i)=>{const t=(P.boss||{})[i+1],d=elm('div','bl'+(t?' ok':''));d.append(elm('b','',i+1),elm('small','',t?mmss(t):'offen'));d.setAttribute('aria-label','Stufe '+(i+1)+(t?' besiegt in '+mmss(t)+' Minuten':' noch offen'));return d;}));
  const l=AC.BRAWLER_KEYS.filter(k=>isUnlocked(k)||AC.rankPts(P,k)).sort((a,b)=>AC.rankPts(P,b)-AC.rankPts(P,a));
  $('stRanks').replaceChildren(...l.map(k=>{const c=elm('canvas','pic'),b=s.b[k]||{n:0,w:0},d=elm('button','rrow'),r=rankRow(k),row=elm('span','mn',BR[k].name),un=isUnlocked(k);c.width=c.height=132;portrait(c,k,.6,false,mySkin(k));
    if(un)row.append(lvCv(AC.levelOf(P,k),20));row.append(elm('small','',b.n?plural(b.n,'Runde','Runden')+', '+plural(b.w,'Sieg','Siege'):''));d.append(c,row,r);d.setAttribute('aria-label',rankText(k)+'. Brawler ansehen');d.onclick=()=>{detailSel=k;skinView=null;brawlerReturn=null;show('brawlers');};return d;}));
  $('stLadder').replaceChildren(...RANKS.slice(1).map((x,i)=>{const d=elm('div','ld');d.append(rankCv(i+1,34),elm('span','rn',x.name),elm('span','sub',num(x.at)+' Punkte'),elm('span','lp',rankPrize(i+1)));return d;}));
}

/* ================= Skins ================= */
const mySkin=k=>AC.wornSkin(P,k),CHEER=1.65;
let skinView=null,cheerEnd=0;   // skinView = {k,i}: gerade angesehener Skin, der einem noch nicht gehört
const shownSkin=k=>skinView&&skinView.k===k?skinView.i:mySkin(k);
function wearSkin(k,i){P.skin[k]=i;skinView=null;save();if(L&&k===P.sel)lobbyPick(k);
  const c=cardOf(k);if(c)portrait(c.querySelector('canvas'),k,.6,!isUnlocked(k),i);}
const cardOf=k=>$('bgrid').querySelector('[data-k="'+k+'"]');
/* Bilder zum Antippen: eigene Skins sitzen sofort, fremde kann man anprobieren und dann kaufen (oder mit dem Rang freispielen) */
function skinRow(k,un){
  const el=n=>document.createElement(n),row=el('div'),nm=el('div'),cur=shownSkin(k),worn=mySkin(k);row.className='skins';row.setAttribute('role','group');row.setAttribute('aria-label','Skins');
  nm.className='sname';nm.textContent=cur?AC.skinName(k,cur)+(AC.ownsSkin(P,k,cur)||!AC.SKINS[k][cur-1].rank?'':' · noch '+num(AC.RANKS[AC.SKINS[k][cur-1].rank].at-AC.rankPts(P,k))+' Punkte'):'Standard-Look';
  row.style.setProperty('--n',P.ur?AC.SKINS[k].length+1:AC.SKINS[k].length);
  for(const i of[0,...(P.ur?[AC.SKIN_UR]:[]),...AC.SKINS[k].map((_,j)=>j+1).filter(j=>j!==AC.SKIN_UR)]){   // Ur-Look gleich vorn. Wer ihn nicht hat, kann ihn nicht mehr bekommen und sieht ihn deshalb gar nicht erst
    const s=i?AC.SKINS[k][i-1]:null,own=AC.ownsSkin(P,k,i),b=el('button'),c=el('canvas'),t=el('span');c.width=c.height=132;c.className='pic';portrait(c,k,.6,false,i);
    t.className='pr'+(own?' own':'');t.innerHTML=own?(i===worn&&un?'AN':'✓'):s.rank?AC.RANKS[s.rank].name:s.season?GIFT:num(s.price)+' '+COIN;if(!own&&s.rank)t.prepend(rankCv(s.rank,14));b.className=i===cur?'on':'';b.dataset.i=i;b.setAttribute('aria-pressed',i===cur);
    b.setAttribute('aria-label','Skin '+AC.skinName(k,i)+(own?i===worn?', angezogen':', gehört dir':s.rank?', gibt es ab Rang '+AC.RANKS[s.rank].name:s.season?', aus dem '+(s.season==='party'?'Silvester':'Weihnachts')+'geschenk':', kostet '+s.price+' Münzen'));b.append(c,t);
    b.onclick=()=>{cheerEnd=0;if(own&&un)wearSkin(k,i);else skinView={k,i};const y=$('bdetail').firstChild.scrollTop;renderDetail();$('bdetail').firstChild.scrollTop=y;$('bdetail').querySelector('.skins [data-i="'+i+'"]').focus({preventScroll:true});};
    row.append(b);}
  return[nm,row];
}
function buySkin(k,i){
  const s=AC.SKINS[k][i-1];if(!s||AC.ownsSkin(P,k,i)||s.price>P.coins)return;
  P.coins-=s.price;(P.skins[k]=P.skins[k]||[]).push(i);wearSkin(k,i);$('bCoins').textContent=num(P.coins);
  cheer();Audio.play('buy');AC.vibrate(50);toast('„'+s.name+'“ gehört jetzt dir!');renderDetail();
}
/* Die Figur in der Brawler-Ansicht springt und funkelt kurz */
function cheer(){menuT-=menuT%1.1;cheerEnd=menuT+CHEER;}
/* Funken um die Figur (p = 0 bis 1) */
function drawSparks(cv,p){
  const g=cv.getContext('2d'),W=cv.width;g.setTransform(1,0,0,1,0,0);g.globalAlpha=Math.max(0,1-p);
  for(let i=0;i<18;i++){const a=i*2.4+.3,r=W*(.12+p*(.2+(i%5)*.045));g.fillStyle=['#ffd23f','#fff3b0','#7fe8ff','#ff9ac0'][i%4];AC.star(g,W/2+Math.cos(a)*r,W*.55+Math.sin(a)*r*.9,W*.022*(1+i%3*.35));g.fill();}
  g.globalAlpha=1;
}

/* ================= Geschenke: Ur-Look, Weihnachten, Silvester ================= */
/* Ein Weihnachtsgeschenk je Winter (Dezember bis Dreikönig zählt als ein Jahr). Den Ur-Look hat man schon (P.ur), das Geschenk erzählt nur einmal davon (P.seen.ur) */
const winter=(d=new Date())=>d.getMonth()<6?d.getFullYear()-1:d.getFullYear();
const giftWaits=k=>k==='ur'?!!P.ur&&!P.seen.ur:k==='party'?YEAR>0&&P.partyY!==YEAR:SEASON==='xmas'&&P.giftY!==winter();
const giftKind=()=>['ur','xmas','party'].find(giftWaits)||'';   // liegen mehrere da, kommen sie in dieser Reihenfolge
let giftT=0,giftNow='xmas';
function openGift(k){
  if(!giftWaits(k))return;const party=k==='party',n=party?AC.COINS.party:AC.COINS.gift;giftNow=k;$('gift').classList.toggle('ur',k==='ur');
  if(k==='ur'){P.seen.ur=1;P.seen.skins=1;save();giftT=menuT;$('giftTtl').textContent='Du bist von Anfang an dabei!';$('giftWear').textContent='BEI '+BR[P.sel].name.toUpperCase()+' ANZIEHEN';
    $('giftTxt').innerHTML='Dafür gehören dir die <b>Ur-Looks für alle '+AC.BRAWLER_KEYS.length+' Brawler</b>: Sie sehen genau so aus wie die runden Figuren von früher. Nur wer bis zum <b>3.&nbsp;Januar&nbsp;2027</b> spielt, bekommt sie. Du behältst sie für immer.';
    $('gift').classList.add('on');Audio.play('gift');AC.vibrate(60);return;}
  if(party)P.partyY=YEAR;else P.giftY=winter();
  if(!P.gifts.includes(k))P.gifts.push(k);P.coins+=n;P.seen.skins=1;save();giftT=menuT;
  $('giftTtl').textContent=party?AC.newYearText(YEAR).startsWith('Noch')?'Guten Rutsch ins Jahr '+YEAR+'!':'Frohes neues Jahr '+YEAR+'!':'Frohe Weihnachten!';$('giftWear').textContent=party?'PARTYHÜTE AUFSETZEN':'MÜTZEN AUFSETZEN';
  $('giftTxt').innerHTML='In deinem Geschenk stecken <b>'+(party?'Partyhüte':'Weihnachtsmützen')+' für alle '+AC.BRAWLER_KEYS.length+' Brawler</b> und <b>'+n+'</b> '+COIN+'. Du behältst sie für immer und kannst sie bei jedem Brawler an- und ausziehen.';
  $('gift').classList.add('on');Audio.play('gift');AC.vibrate(60);
}
$('giftBtn').onclick=()=>openGift(giftKind());
const giftDone=()=>{$('gift').classList.remove('on');skinView=null;if(screen==='home')renderHome();else if(screen==='brawlers')renderBrawlers();};
$('giftWear').onclick=()=>{if(giftNow==='ur'){wearSkin(P.sel,AC.SKIN_UR);giftDone();toast(BR[P.sel].name+' trägt jetzt den Ur-Look. Bei den anderen findest du ihn unter LOOKS.',4200);return;}
  const party=giftNow==='party';if(party&&!P.party)P.party=Object.assign({},P.skin);for(const k of AC.BRAWLER_KEYS)P.skin[k]=party?AC.SKIN_PARTY:AC.SKIN_XMAS;if(!party)P.hats=1;save();if(L)lobbyPick(P.sel);giftDone();toast(party?'Alle Brawler haben ihren Partyhut auf.':'Alle Brawler haben ihre Mütze auf.');};
$('giftLater').onclick=giftDone;
/* Nach Silvester kommt wieder auf den Kopf, was vorher dort war, und nach der Weihnachtszeit kommen die Mützen in den Schrank (sie gehören einem weiter) */
function hatsOff(){
  if(!YEAR&&P.party){for(const k in P.skin)if(P.skin[k]===AC.SKIN_PARTY)P.skin[k]=P.party[k]|0;delete P.party;save();}
  if(SEASON!=='xmas'&&P.hats){for(const k in P.skin)if(P.skin[k]===AC.SKIN_XMAS)P.skin[k]=0;delete P.hats;save();}
}
hatsOff();
const flakes=Array.from({length:70},(_,i)=>({x:Math.random(),y:Math.random(),r:1.2+Math.random()*2.6,v:.035+Math.random()*.05,p:i*1.7}));
function snowOn(g,w,h,dt,n){
  g.fillStyle='rgba(255,255,255,.75)';g.beginPath();
  for(let i=0;i<n;i++){const f=flakes[i];f.y+=f.v*dt;if(f.y>1.02){f.y=-.02;f.x=Math.random();}const x=f.x*w+Math.sin(menuT*.8+f.p)*14,y=f.y*h;g.moveTo(x+f.r,y);g.arc(x,y,f.r,0,7);}
  g.fill();
}
/* Hintergrundfläche so groß wie der Bildschirm, frisch gewischt */
function skyOn(id){const c=$(id),w=innerWidth,h=innerHeight;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const g=c.getContext('2d');g.clearRect(0,0,w,h);return[g,w,h];}
function drawSky(dt){if(calm)return;const[g,w,h]=skyOn('snow');if(YEAR){fw.txt=String(YEAR);fw.step(dt,w,h,menuT<nyShow?.32:1.5);fw.draw(g);}snowOn(g,w,h,dt,YEAR?28:70);}

/* ================= Silvester ================= */
/* fw = Feuerwerk auf dem Startbildschirm, gfw im Geschenk-Fenster, wfw nach einem Sieg. nyShow: bis dahin (menuT) steigen viele Raketen, nyCheer: so lange jubelt die Figur */
const fw=new AC.Fireworks(),gfw=new AC.Fireworks(),wfw=new AC.Fireworks();
let nyT=0,nyShow=0,nyCheer=0,nyLast='';
const popAt=v=>{Audio.play('pop',v);};
fw.onPop=r=>{if(menuT<nyShow||r.mine)popAt(r.mine?.55:.4);if(r.k==='text')nyCheer=menuT-menuT%1.1+1.65;};
gfw.onPop=()=>{if(isOn('gift')&&menuT-giftT<9)popAt(.3);};wfw.onPop=()=>{if(wfw.loud-->0)popAt(.4);};
/* Band über der Figur: Am 31. Dezember läuft die Zeit bis Mitternacht, danach steht dort der Gruß. Ungelesene Neuigkeiten gehen vor, nur nicht in der Stunde vor und nach Mitternacht (prost) */
const prost=()=>{const d=new Date(),h=d.getHours();return !!YEAR&&(d.getMonth()===11?h===23:d.getDate()===1&&h===0);};
function newYearBar(){const t=YEAR?AC.newYearText(YEAR):'',b=$('nyBar');if(t&&P.news&&!$('newsBar').hidden&&prost()&&!UP.ready&&!UP.apk&&!altApp())$('newsBar').hidden=true;b.hidden=!t||!$('newsBar').hidden;if(b.textContent!==t)b.textContent=t;return t;}
/* Läuft überall mit: Im Raum, in den anderen Menüs und mitten in der Runde zählen die letzten zehn Sekunden als Meldung herunter, um Mitternacht steigt darüber ein durchscheinendes Feuerwerk auf (mfw) */
const mfw=new AC.Fireworks();let mfwT=0;mfw.onPop=()=>popAt(S?.2:.4);
function newYearTick(dt){
  if(mfwT>0){mfwT-=dt;const[g,w,h]=skyOn('nyCv');if(mfwT<=0)$('nyCv').hidden=true;else{if(S){g.fillStyle=`rgba(14,8,52,${.34*Math.min(1,(14-mfwT)/.9,mfwT/1.6)})`;g.fillRect(0,0,w,h);}mfw.step(dt,w,h,mfwT<2.5?9:AC.lowFx?1.1:.55);mfw.draw(g,S?.8:.85);}}   // in der Runde dämmert es leicht, sonst sähe man die Funken auf hellen Karten nicht
  if((nyT-=dt)>0)return;nyT=.2;dayTick();const home=!S&&screen==='home',y=AC.newYear();if(y!==YEAR){YEAR=y;if(home)renderHome();}
  const t=newYearBar(),was=nyLast;nyLast=t;if(!t||t===was)return;
  if(t.startsWith('Noch')){if(!home&&/^Noch (10|\d) Sek/.test(t)){toast(t,1400);Audio.play('tick',.6);}return;}
  if(!was.startsWith('Noch'))return;
  Audio.play('rankup');AC.vibrate([60,60,60,60,120]);   // Mitternacht!
  if(home){nyShow=menuT+16;nyCheer=menuT-menuT%1.1+4.95;fw.n=2;fw.next=0;return;}
  if(S){$('toast').style.display='none';ui.banner={text:'FROHES NEUES JAHR!',sub:String(YEAR),color:'#ffd23f',life:3.2};}else toast(t,5000);
  if(!calm){mfw.txt=String(YEAR);mfw.up=[];mfw.dots=[];mfw.n=2;mfw.next=0;mfwT=14;$('nyCv').hidden=false;}
}
/* Auf den freien Himmel tippen: Eine Rakete fliegt dorthin */
$('home').addEventListener('pointerdown',e=>{if(!YEAR||calm||e.target.closest('button,a,input,.pill,.road,.modal'))return;fw.launch(innerWidth,innerHeight,e.clientX,e.clientY,['ball','ring','star','heart'][fw.n++%4]);const r=fw.up[fw.up.length-1];if(r)r.mine=1;Audio.play('rocket',.5);});
/* Nach einem Sieg: Feuerwerk an Silvester, sonst Konfetti */
const bits=Array.from({length:46},(_,i)=>({x:Math.random(),d:Math.random()*1.1,v:.2+Math.random()*.16,r:3+Math.random()*3.4,p:i*1.3,c:['#ffd23f','#ff5f9e','#5fd8ff','#8dff8a','#c08bff'][i%5]}));
function winSky(dt){
  if(calm)return;const[g,w,h]=skyOn('winCv');
  if(YEAR){wfw.txt=String(YEAR);wfw.step(dt,w,h,menuT<.8?0:menuT<7?.55:1.6);wfw.draw(g,.7);return;}
  if(menuT>7)return;for(const b of bits){const t=menuT-b.d;if(t<0)continue;const y=(t*b.v-.04)*h,x=b.x*w+Math.sin(t*2.2+b.p)*16,q=Math.cos(t*5+b.p);g.globalAlpha=Math.min(1,Math.max(0,(7-menuT)/1.5));g.fillStyle=b.c;g.save();g.translate(x,y);g.rotate(b.p+t*1.4);g.fillRect(-b.r,-b.r*.6*q,b.r*2,b.r*1.2*q);g.restore();}
  g.globalAlpha=1;
}
/* Bild im Geschenk-Fenster: der eigene Brawler und vier andere hüpfen mit Mütze im Schnee, an Silvester mit Partyhut unter dem Feuerwerk, im Ur-Look unter goldenen Strahlen */
function drawGift(cv,t){
  const g=cv.getContext('2d'),w=cv.width,h=cv.height,party=giftNow==='party',ur=giftNow==='ur',skin=ur?AC.SKIN_UR:party?AC.SKIN_PARTY:AC.SKIN_XMAS;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
  if(ur){g.save();g.translate(w/2,h*.62);g.rotate(calm?0:t*.12);g.fillStyle='rgba(255,224,120,.16)';for(let i=0;i<14;i++){g.rotate(Math.PI/7);g.beginPath();g.moveTo(0,0);g.lineTo(w*.7,-w*.075);g.lineTo(w*.7,w*.075);g.closePath();g.fill();}g.restore();}
  if(party&&!calm){gfw.txt=String(YEAR);gfw.step(.016,w,h,.75);gfw.draw(g);}
  g.fillStyle=ur?'#ffd65a':'#eaf3ff';g.beginPath();g.ellipse(w/2,h+70,w*.66,140,0,0,7);g.fill();g.fillStyle=ur?'#f0b429':'#cfe0f5';g.beginPath();g.ellipse(w/2,h+96,w*.66,140,0,0,7);g.fill();
  const l=AC.BRAWLER_KEYS.filter(k=>k!==P.sel),who=[l[1],l[3],l[5],l[8],P.sel];
  [[.11,.80,2.7],[.89,.80,2.7],[.28,.84,3.1],[.72,.84,3.1],[.5,.86,4]].forEach(([x,y,s],i)=>{if(AC.koerper(who[i],skin))s*=.76,y+=.05;   // die neuen Körper sind größer
    const p=(t*.9+i*.37)%1.3,j=calm?0:p<.5?Math.sin(p/.5*Math.PI):0,k=Math.min(1,Math.max(0,(t-i*.08)*4)),pop=k<1?1-Math.pow(1-k,2)*(1-k*1.6):1;
    g.save();g.translate(w*x,h*y);g.scale(s*pop,s*pop);g.fillStyle=ur?'rgba(140,80,0,.3)':'rgba(60,90,140,.3)';g.beginPath();g.ellipse(0,1,19*(1-j*.3),5,0,0,7);g.fill();g.translate(0,-15-j*9);
    AC.drawBrawler(g,who[i],x<.5?.6:x>.5?2.5:1.1+Math.sin(t)*.5,0,{t:t+i,mv:0,atk:j>.4?1:0,noWeapon:1,cheer:j,skin});g.restore();});
  if(!ur)snowOn(g,w,h,.016,party?14:45);
}

/* ================= Brawler-Auswahl ================= */
let brawlerReturn=null,detailSel=null,detailTab='a';   // detailTab: welcher Reiter auf kleinen Bildschirmen offen ist (a = Können, v = Werte, l = Looks), große zeigen alles auf einmal
/* Eigene zuerst, dann die anderen in der Reihenfolge, in der man sie bekommen kann: Trophäen, Aufgaben, Truhen */
const lockRank=k=>{const b=BR[k];return b.way==='box'?1e5+AC.RARE_KEYS.indexOf(b.rar):b.way==='task'?1e4:b.unlock;};
const UPSVG='<svg class="upm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 22 12.5h-5.6V21H7.6v-8.5H2z"/></svg>';
/* So bekommt man ihn, ganz kurz (für Karten) */
function wayShort(k){
  const w=AC.wayOf(P,k);return w.t==='tro'?w.n+' '+CUP:w.t==='task'?num(w.have)+' / '+num(w.n):'<span style="color:'+AC.RARITY[w.rar].color+'">'+AC.RARITY[w.rar].name+'</span>';
}
const waySays=k=>{const w=AC.wayOf(P,k);return w.t==='tro'?'gibt es ab '+w.n+' Trophäen':w.t==='task'?'Aufgabe: '+w.text+', '+w.have+' von '+w.n:'gibt es nur in Truhen, '+AC.RARITY[w.rar].name;};
function renderBrawlers(){
  const grid=$('bgrid'),own=AC.owned(P),zu=AC.BRAWLER_KEYS.filter(k=>!own.includes(k)).sort((a,b)=>lockRank(a)-lockRank(b)),nx=zu.find(k=>!BR[k].way);grid.textContent='';detailSel=detailSel&&BR[detailSel]?detailSel:P.sel;
  $('bCoins').textContent=num(P.coins);$('unlockInfo').textContent=nx?'Nächster: '+BR[nx].name+' bei '+BR[nx].unlock+' Trophäen':'';
  const head=(t,n)=>{const h=elm('div','gh');h.append(elm('span','',t),elm('span','',n));grid.append(h);};
  for(const l of[own,zu]){if(!l.length)continue;head(l===own?'Deine Brawler':'Noch zu holen',l===own?own.length+' / '+AC.BRAWLER_KEYS.length:zu.length);
  for(const k of l){const b=BR[k],un=l===own,i=AC.levelInfo(P,k),rk=AC.rankOf(P,k),d=elm('div','bc'+(k===detailSel?' sel':'')+(un?i.can?' up':'':' zu')),cv=elm('canvas','pic'),nm=elm('div','n',b.name),r=elm('div','r');
    d.tabIndex=0;d.dataset.k=k;cv.width=cv.height=256;nm.style.color=b.light;if(un)r.innerHTML=CUP+num(P.bt[k]|0);d.append(cv,nm,r);   // Die Rolle steht in den Details, hier wäre sie auf Handys abgeschnitten
    if(un)d.append(lvCv(i.lv,26));else{const x=elm('div','lock');x.innerHTML=LOCK+'<span style="color:'+b.light+'">'+b.name+'</span><small>'+wayShort(k)+'</small>';d.append(x);}
    if(un&&i.can)d.insertAdjacentHTML('beforeend',UPSVG);if(rk){const c=rankCv(rk,26);c.classList.add('crk');d.append(c);}
    d.setAttribute('role','button');d.setAttribute('aria-label',b.name+', '+b.role+(un?', '+plural(P.bt[k]|0,'Trophäe','Trophäen')+', Level '+i.lv+(rk?', Rang '+AC.RANKS[rk].name:'')+(i.can?', kann aufsteigen':''):', gesperrt, '+waySays(k)));
    d.onclick=()=>{detailSel=k;skinView=null;cheerEnd=0;for(const c of grid.querySelectorAll('.bc'))c.classList.toggle('sel',c===d);renderDetail();};   // nur die Auswahl wandert: 22 Bilder jedes Mal neu zu malen dauerte auf schwachen Handys zu lange
    grid.append(d);portrait(cv,k,.6,!un,mySkin(k));
  }}
  renderDetail();
}
function detailTabs(el){
  const t=elm('div','dtabs'),mark=()=>{el.dataset.tab=detailTab;for(const c of t.children){const on=c.dataset.v===detailTab;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);}};
  for(const[v,n]of[['a','KÖNNEN'],['v','WERTE'],['l','LOOKS']]){const c=elm('button','',n);c.dataset.v=v;c.onclick=()=>{detailTab=v;mark();more();};t.append(c);}
  const more=()=>el.classList.toggle('more',el.scrollHeight-el.scrollTop-el.clientHeight>10);el.onscroll=more;new ResizeObserver(more).observe(el);mark();return t;   // more: Unten kommt noch etwas, der Rand läuft dann weich aus
}
function renderDetail(){
  const k=detailSel,b=BR[k],un=isUnlocked(k),lv=AC.levelOf(P,k),pw=AC.power(lv),box=$('bdetail'),el=document.createElement('div');box.textContent='';el.className='dbody';box.append(el);
  const cv=document.createElement('canvas');cv.width=420;cv.height=420;cv.className='fig';el.append(cv);animPortrait(cv,k,menuT,{locked:!un&&!skinView,skin:shownSkin(k)});
  const h=document.createElement('h2');h.textContent=b.name;h.style.color=b.light;if(un)h.append(lvCv(lv,28));el.append(h);
  const sub=document.createElement('div');sub.className='sub';sub.textContent=b.role;sub.append(elm('span',un?'bt':'',un?P.bt[k]?' · '+plural(P.bt[k],'Trophäe','Trophäen'):'':' · noch gesperrt'));el.append(sub);if(un||AC.rankPts(P,k))el.append(rankRow(k));el.append(detailTabs(el),...skinRow(k,un));
  {const r=el.querySelector('.skins'),on=r&&r.querySelector('.on');if(on)r.scrollLeft=Math.max(0,on.offsetLeft-(r.clientWidth-on.offsetWidth)/2);}   // kleine Handys: Die Reihe rollt zum gewählten Skin
  const stats=[['Leben',num(Math.round(b.hp*pw)),b.hp*pw/8600],['Tempo',b.speed>=200?'sehr schnell':b.speed>=180?'schnell':b.speed>=165?'normal':'langsam',b.speed/215],
    ['Reichweite',b.range>=600?'sehr weit':b.range>=450?'weit':b.range>=350?'mittel':'kurz',b.range/650],['Nachladen',String(b.reload).replace('.',',')+' s',clamp((2.2-b.reload)/1.1,.1,1)]];
  const sb=document.createElement('div');sb.className='stats';el.append(sb);
  for(const[n,v,f]of stats){const r=document.createElement('div');r.className='stat';const a=document.createElement('span');a.textContent=n+': '+v;
    const bar=document.createElement('div');bar.className='b';const i=document.createElement('i');i.style.width=Math.round(f*100)+'%';bar.append(i);r.append(a,bar);sb.append(r);}
  if(un)sb.append(elm('div','lvt',lv>=AC.LEVEL.max?'Höchstes Level: '+pct(pw-1)+' mehr Leben und Schaden als auf Level 1':'Level '+lv+' von '+AC.LEVEL.max+(lv>1?': '+pct(pw-1)+' mehr Leben und Schaden':': Jedes Level bringt '+pct(AC.LEVEL.up)+' mehr Leben und Schaden')));
  {const s=AC.statsOf(P).b[k];if(s&&s.n)sb.append(elm('div','mine','Deine Bilanz: '+plural(s.n,'Runde','Runden')+', '+plural(s.w,'Sieg','Siege')));}
  for(const[t,txt]of[['Angriff',b.atk],['Super',b.sup]]){const a=document.createElement('div');a.className='ab';const bb=document.createElement('b');bb.textContent=t;const p=document.createElement('p');p.textContent=AC.textAt(txt,lv);a.append(bb,p);el.append(a);}
  {const K=AC.TRICKS[k],a=elm('div','ab trk'),c=document.createElement('canvas'),x=elm('div'),up=s=>s[0].toUpperCase()+s.slice(1);c.width=c.height=104;const g=c.getContext('2d');g.fillStyle=AC.TRICKC;g.beginPath();g.arc(52,52,50,0,7);g.fill();AC.drawTrick(g,k,52,52,38,.6);
    x.append(elm('b','','Trick: '+K.name),elm('p','',up(AC.textAt(K.txt,lv))+'. Alle '+K.cd+' Sekunden.'));a.append(c,x);el.append(a);}
  const btn=document.createElement('button'),foot=document.createElement('div');btn.className='btn';foot.className='brow';foot.append(un?btn:wayBtn(k));box.append(foot);if(un&&AC.ownsSkin(P,k,shownSkin(k)))foot.append(levelBtn(k));
  if(!L){const t=document.createElement('button');t.className='btn blue';t.textContent='TESTEN';t.setAttribute('aria-label',b.name+' auf dem Trainingsplatz testen');t.onclick=()=>{tryFullscreen();startTraining({k,skin:shownSkin(k)});};foot.append(t);}
  const si=shownSkin(k),sk=si?AC.SKINS[k][si-1]:null;
  if(!un)return;
  if(!AC.ownsSkin(P,k,si)){   // angesehener Skin gehört noch nicht dir
    if(sk.rank){btn.disabled=true;btn.textContent='AB RANG '+AC.RANKS[sk.rank].name.toUpperCase();}
    else if(sk.season){btn.disabled=!giftWaits(sk.season);btn.textContent=!btn.disabled?'GESCHENK ÖFFNEN':sk.season==='party'?'GIBT ES AN SILVESTER':'GIBT ES AN WEIHNACHTEN';btn.className='btn green';btn.onclick=()=>openGift(sk.season);}
    else{const miss=sk.price-P.coins;btn.disabled=miss>0;btn.innerHTML=miss>0?'NOCH '+num(miss)+' '+COIN+' SAMMELN':'KAUFEN · '+num(sk.price)+' '+COIN;btn.className='btn green';btn.onclick=()=>buySkin(k,si);}
    return;}
  if(k===P.sel){btn.innerHTML='<i>AUS</i>GEWÄHLT';btn.className='btn green';}else btn.innerHTML='<i>AUS</i>WÄHLEN';btn.setAttribute('aria-label',b.name+(k===P.sel?' ist ausgewählt':' auswählen'));
  btn.onclick=()=>{P.sel=k;skinView=null;save();if(L)lobbyPick(k);if(brawlerReturn==='lobby'){show('lobby',false);navStack.length=0;navStack.push('home');}else renderDetail();};
}
/* Level-Knopf: gefüllt so weit wie die XP. Geht es noch nicht, erklärt ein Tipp, was fehlt */
function levelBtn(k){
  const i=AC.levelInfo(P,k),b=elm('button','btn lvl'+(i.max?' max':i.can?' can':'')),name=BR[k].name;b.style.setProperty('--f',i.max?'100%':clamp(i.have/i.need,0,1)*100+'%');
  if(i.max)b.append('LEVEL '+i.lv,elm('small','','höchstes Level'));else{const s=elm('small');s.innerHTML=i.can?num(i.coins)+' '+COIN:i.full?'noch '+num(i.coins-P.coins)+' '+COIN:i.have+' / '+i.need+' XP';b.innerHTML='<span><i>AUF </i>LEVEL '+(i.lv+1)+'</span>';b.append(s);}
  b.setAttribute('aria-label',i.max?name+' ist auf dem höchsten Level':name+' auf Level '+(i.lv+1)+' bringen: '+i.have+' von '+i.need+' XP, kostet '+num(i.coins)+' Münzen');
  b.onclick=()=>{
    if(i.max){toast(name+' ist auf dem höchsten Level. Stärker geht es nicht!');return;}
    if(!AC.levelUp(P,k)){toast(i.full?'Für Level '+(i.lv+1)+' fehlen noch '+num(i.coins-P.coins)+' Münzen.':'Für Level '+(i.lv+1)+' braucht '+name+' '+i.need+' XP und '+num(i.coins)+' Münzen. XP stecken in Truhen. Hier tippen!',4200,i.full?null:()=>show('chests'));Audio.play('empty',.5);return;}
    save();if(L&&k===P.sel)lobbyPick(k);cheer();Audio.play('lvlup');AC.vibrate([40,30,90]);toast(name+' ist jetzt Level '+(i.lv+1)+': mehr Leben und Schaden!');
    const kb=document.activeElement===b,y=$('bdetail').firstChild.scrollTop;renderBrawlers();$('bdetail').firstChild.scrollTop=y;if(kb)$('bdetail').querySelector('.lvl').focus({preventScroll:true});};
  return b;
}
/* Gesperrt: derselbe Platz zeigt den Weg zum Brawler */
function wayBtn(k){
  const w=AC.wayOf(P,k),b=elm('button','btn lvl weg'+(w.t==='box'?' box':'')),s=elm('small'),t=elm('span'),box=w.t==='box'||k==='buddel';b.style.setProperty('--f',w.have/w.n*100+'%');
  if(w.t==='box'){b.style.setProperty('--rc',AC.RARITY[w.rar].color);t.textContent='ZU DEN TRUHEN';s.textContent=AC.RARITY[w.rar].name+', gibt es nur dort';}
  else if(w.t==='task'){t.textContent=w.text;s.textContent=num(w.have)+' von '+num(w.n)+' geschafft';}
  else{t.innerHTML='NOCH '+num(w.n-w.have)+' '+CUP;s.textContent=num(w.have)+' von '+num(w.n)+' Trophäen';}
  b.append(t,s);b.setAttribute('aria-label',BR[k].name+' '+waySays(k));
  b.onclick=()=>{if(box)show('chests');else toast(w.t==='tro'?BR[k].name+' kommt bei '+w.n+' Trophäen von selbst dazu. Jeder Sieg bringt '+AC.TEAM_TROPHIES.win+'.':'Aufgabe für '+BR[k].name+': '+w.text+'. Es zählt alles, was du schon geschafft hast.',4200);};
  return b;
}

/* ================= Modi ================= */
/* Zufall: den nächsten Modus ziehen. P.mode und L.mode sind immer ein echter Modus, P.mix und L.mix sagen nur, dass er gezogen wurde */
const nextMode=last=>{let k=AC.drawMode(P.bag,last);if(L&&L.cup&&MODES[k].coop)k=AC.drawMode(P.bag,k);save();return k;};   // im Turnier kommt der Bosskampf nicht dran
function renderModes(){
  const g=$('mgrid');g.textContent='';worldBtn();
  const two=elm('div','mc2');
  for(const k of[...AC.MODE_KEYS,'mix','training','maps']){const m=k==='mix'?AC.MIX:k==='maps'?MAPCARD:MODES[k],half=k==='training'||k==='maps',d=document.createElement('div');d.className='mc'+(k===(P.mix?'mix':P.mode)?' sel':'');d.tabIndex=0;
    d.style.background=`linear-gradient(${m.color},${m.color}aa 60%,#2a1d63)`;
    const cv=document.createElement('canvas');cv.width=180;cv.height=180;d.append(cv);modeIcon(cv,k);
    const n=document.createElement('div');n.className='n';n.textContent=k==='training'?'Training':m.name;const s=document.createElement('div');s.className='s';s.textContent=k==='training'?'In Ruhe üben':m.short;
    if((k==='boss'||half||k==='mix')&&!P.seen['m_'+k]){const w=document.createElement('span');w.className='new';w.textContent='NEU';d.classList.add('neu');d.append(w);}
    const p=document.createElement('p'),top=k==='boss'?Math.max(0,...Object.keys(P.boss||{}).map(Number)):0;p.textContent=m.desc+(top?' Geschafft bis Stufe '+top+'.':'');d.append(n,s);if(!half)d.append(p);
    d.setAttribute('role','button');d.setAttribute('aria-label',m.name+': '+m.short);
    d.onclick=()=>{if(k==='training'){tryFullscreen();startTraining();return;}if(k==='maps'){openMaps();return;}
      if(k==='mix'){P.mode=nextMode(P.mode);P.mix=P.seen.m_mix=1;}else{P.mode=k;P.mix=0;}
      save();back();};(half?two:g).append(d);}
  g.append(two);
}

/* ================= Welt aussuchen, im Raum auch Modus, Bot-Stufe und freie Plätze ================= */
const worldName=k=>AC.MAP_THEMES[k]?AC.MAP_THEMES[k].name:'Zufall';
const drawWorld=(c,k)=>{const p=AC.worldPic(k);c.width=p.width;c.height=p.height;c.getContext('2d').drawImage(p,0,0);};
function worldBtn(){{const k=P.rule,c=$('ruleCv');c.width=c.height=72;AC.drawRule(c.getContext('2d'),k,36,36,32);$('ruleNm').textContent=k==='*'?'Zufall':ruleName(k);$('ruleBtn').setAttribute('aria-label','Spaßregel aussuchen, gerade: '+ruleName(k));}drawWorld($('worldCv'),P.world);$('worldNm').textContent=worldName(P.world);$('worldBtn').setAttribute('aria-label','Welt aussuchen, gerade: '+worldName(P.world));}
/* Bilder zum Antippen: l = [[Wert, Name, zeichnen(canvas)]], cur() = gewählter Wert */
function chooser(box,l,cur,pick){
  const mark=()=>{for(const b of box.children){if(b.dataset.v===undefined)continue;const on=b.dataset.v===cur();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);}};
  box.replaceChildren(...l.map(([v,name,draw])=>{const b=elm('button'),c=elm('canvas');draw(c);b.append(c,elm('span','',name));b.dataset.v=v;b.onclick=()=>{pick(v);mark();};return b;}));mark();
}
function openSetup(){
  const host=!!(L&&L.net.isHost);$('setup').classList.toggle('room',host);$('suTitle').textContent=host?'Runde einstellen':'Welt aussuchen';
  chooser($('suModes'),[...AC.MODE_KEYS,'mix'].map(k=>[k,k==='mix'?'':MODES[k].name,c=>{c.width=c.height=96;modeIcon(c,k);}]),()=>L&&L.mix?'mix':L?L.mode:'',k=>{L.mix=k==='mix'?1:0;L.mode=L.mix?nextMode(L.mode):k;reteam();broadcastLobby();setupBots();setupWorlds();mixText();ruleRow();});
  const ru=elm('button','rul');ru.id='suRule';ru.append(elm('canvas'),elm('span'));ru.onclick=openRules;$('suModes').append(ru);mixText();
  setupWorlds();setupBots();ruleRow();$('setup').classList.add('on');
}
/* Welten und Extras. Ist im Raum eine Karte ausgesucht, gilt deren Welt. Eine Welt antippen heißt dann: wieder Zufallskarten */
function setupWorlds(){
  chooser($('suWorlds'),['',...AC.THEME_KEYS].map(k=>[k,worldName(k),c=>drawWorld(c,k)]),()=>roomMap()?'-':P.world,k=>{const o=roomMap();P.world=k;save();if(o){L.map=null;toast('Wieder Zufallskarten statt „'+o.n+'“.');}setupSpec();if(L)broadcastLobby();});
  const x=elm('button','ext'),c=elm('canvas');c.width=T*5;c.height=T*3;x.append(c,elm('span'));x.id='suSpBtn';x.onclick=()=>{P.special=P.special?0:1;save();setupSpec();if(L)broadcastLobby();};$('suWorlds').append(x);
  setupSpec();
}
/* Die breite Zeile „Zufall“ unter den sechs Modi sagt auch, welcher als Nächstes dran ist */
function mixText(){$('suModes').querySelector('[data-v=mix] span').innerHTML=AC.MIX.name+(L&&L.mix?'<i class="kurz"> · jetzt</i> '+MODES[L.mode].name:'<i class="lang">: jede Runde ein anderer Modus</i>');}
/* Extras der Welten (Sprungpilze, Mondtore …): Schalter neben den Welten und ein Satz, was es in der gewählten gibt */
function setupSpec(){
  const on=!!P.special,x=$('suSpBtn'),s=AC.SPECIALS[P.world];AC.drawExtras(x.firstChild,on);x.lastChild.textContent=on?'Extras an':'Extras aus';x.classList.toggle('off',!on);x.setAttribute('aria-pressed',on);
  $('suSpec').textContent=roomMap()?'Ihr spielt auf der Karte „'+L.map.n+'“. Eine Welt antippen heißt: wieder Zufallskarten.':L&&MODES[L.mode].coop?'Im Bosskampf gibt es keine Extras.':!on?'Ohne Extras spielen sich alle Welten gleich.':s?s.tip:'Jede Welt hat etwas Eigenes, zum Beispiel Sprungpilze oder Mondtore.';
}
/* Bot-Stufe und „Freie Plätze: Bots / leer“ (nur im Raum) */
function setupBots(){
  renderLevels();if(!L)return;$('suBoss').textContent=MODES[L.mode].coop?'Boss':'Bots';
  for(const b of $('suLv').children){const on=+b.dataset.v===(L.eq|0);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.onclick=()=>{L.eq=+b.dataset.v;broadcastLobby();setupBots();};}
  for(const b of $('suFill').children){const on=+b.dataset.v===L.fill;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.onclick=()=>{L.fill=+b.dataset.v;reteam();broadcastLobby();setupBots();};}
  $('suNote').textContent=L.fill?'':MODES[L.mode].coop?'Nur ihr gegen den Boss.':'Nur echte Spieler, zum Beispiel für ein Duell 1 gegen 1.';
}
$('worldBtn').onclick=openSetup;$('suOk').onclick=()=>{$('setup').classList.remove('on');if(screen==='modes')worldBtn();if(screen==='lobby')renderLobby();};

/* ================= Karten =================
   Eigene Karten bauen, ansehen, teilen und spielen. Woraus eine Karte besteht, wie ihr Code aussieht und was das Spiel daraus macht: maps.js.
   P.maps = [{c: Code, n: Name}], die neueste zuerst. Es gibt sie in den vier Team-Modi (AC.mapFits), im Raum liegt die ausgesuchte in L.map */
const MAP=AC.MAP,MAP_MODES=AC.MODE_KEYS.filter(AC.mapFits),NOBODY={id:-1,team:0,alive:false,x:-999,y:-999,type:'funke'};
let mapMode='',mapsRoom=false;   // mapMode: in diesem Modus wurde zuletzt eine Karte angesehen, mapsRoom: Die Liste ist offen, um eine Karte für den Raum auszusuchen
const mapModeNow=()=>mapMode||(MAP_MODES.includes(P.mode)?P.mode:'gems'),fixMap=c=>AC.MAPS.find(o=>o.c===c),ownMap=c=>P.maps.find(o=>o.c===c);
/* Karte des Raums: {c,n} oder null. roomMap: die, auf der die nächste Runde wirklich läuft (nicht jeder Modus kennt eigene Karten) */
const okMap=o=>{const m=o&&typeof o.c==='string'&&AC.mapFrom(o.c);return m?{c:o.c,n:AC.mapName(o.n)||'Karte'}:null;},roomMap=()=>L&&L.map&&AC.mapFits(L.mode)?L.map:null;
/* Jede vierte zufällige Runde läuft auf einer der fertigen Karten (passend zur ausgesuchten Welt), damit jeder sie kennenlernt */
const luckMap=mode=>{if(!AC.mapFits(mode)||!P.special||Math.random()>=.25)return null;const l=AC.MAPS.filter(o=>!P.world||AC.mapFrom(o.c).w===P.world);return l[Math.floor(Math.random()*l.length)]||null;};
const mapFull=()=>{if(P.maps.length<MAP.keep)return false;toast('Du hast schon '+MAP.keep+' Karten. Lösch erst eine.',3200);return true;};
/* Freier Name: „Karte 3“, oder für eine Kopie „Pilzburg 2“ */
function mapNewName(n){const b=n?n.replace(/ \d+$/,''):'Karte',used=P.maps.map(o=>o.n);for(let i=n?2:1;;i++){const x=[...b].slice(0,MAP.nameLen-1-String(i).length).join('').trim()+' '+i;if(!used.includes(x))return x;}}

/* ----- Bilder der Karten: vom Zeichner des Spiels, damit eine Karte im Menü genauso aussieht wie in der Runde ----- */
let mapR=null,mapWait=[];const mapPics=new Map();
/* px = Bildpunkte je Feld. Die Zeichenfläche gehört allen: sofort weitermalen */
function mapShot(m,mode,px){
  if(!mapR){mapR=new AC.Renderer(elm('canvas'));mapR.dpr=1;mapR.raw=1;}
  const w=new AC.World(mode,[],{map:m}),c=mapR.cv;c.width=MAP.MW*px;c.height=MAP.MH*px;
  if(mapR.key!==w.theme){mapR.key=w.theme;mapR.setMap(w);}else{mapR.v=w;mapR.floor();}   // dieselbe Welt: Boden und Mauern sind schon gemalt
  mapR.draw(w,NOBODY,new AC.FX(),{x:w.MW*T/2,y:w.MH*T/2,scale:px/T},null,1);return c;
}
/* Kleines Bild in der Liste. Neue entstehen nacheinander, höchstens eins je Bild (mapStep), damit das Blättern nicht hängt */
function mapThumb(cv,c){
  cv.width=MAP.MW*9;cv.height=MAP.MH*9;const p=mapPics.get(c);if(p)cv.getContext('2d').drawImage(p,0,0);else mapWait.push([cv,c]);
}
function mapStep(){
  const n=mapWait.shift();if(!n)return;const[cv,c]=n,m=AC.mapFrom(c);if(!m||!cv.isConnected)return;
  if(!mapPics.has(c)){const p=elm('canvas'),g=p.getContext('2d');p.width=cv.width;p.height=cv.height;g.imageSmoothingQuality='high';g.drawImage(mapShot(m,'bounty',18),0,0,p.width,p.height);if(mapPics.size>70)mapPics.delete(mapPics.keys().next().value);mapPics.set(c,p);}
  cv.getContext('2d').drawImage(mapPics.get(c),0,0);
}

/* ----- Liste ----- */
function openMaps(room){mapsRoom=!!room;if(!P.seen.m_maps){P.seen.m_maps=1;save();}show('maps');$('mpLists').scrollTop=0;}
function renderMaps(){
  const own=$('mpOwn'),fix=$('mpFix'),room=mapsRoom&&!!L,cur=room&&L.map?L.map.c:'';mapWait=[];
  const tile=(o,kind)=>{const b=elm('button','mapc'+(cur===o.c?' on':'')),c=elm('canvas');b.append(c,elm('span','',o.n));b.setAttribute('aria-label','Karte '+o.n+(cur===o.c?', ausgesucht':''));b.onclick=()=>openMap(o,kind);mapThumb(c,o.c);return b;};
  const sign=(cls,name,say,draw,tap)=>{const b=elm('button','mapc '+cls),c=elm('canvas');c.width=MAP.MW*9;c.height=MAP.MH*9;draw(c.getContext('2d'),c.width/2,c.height/2);b.append(c,elm('span','',name));b.setAttribute('aria-label',say);b.onclick=tap;return b;};
  const plus=sign('plus','Neue Karte','Neue Karte bauen',(g,x,y)=>{g.lineCap='round';for(const[c,w]of[['#120a33',26],['#5bea52',15]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x-34,y);g.lineTo(x+34,y);g.moveTo(x,y-34);g.lineTo(x,y+34);g.stroke();}},()=>openBuild());
  const luck=sign(cur?'':'on','Zufall','Jede Runde eine andere Karte',(g,x,y)=>dice(g,x,y,38,-.2),()=>{L.map=null;broadcastLobby();back();toast('Ab jetzt wieder jede Runde eine andere Karte.');});
  own.replaceChildren(room?luck:plus,...P.maps.map(o=>tile(o,'own')));if(!P.maps.length)own.append(elm('div','mpno',room?'Du hast noch keine eigene Karte. Bauen kannst du außerhalb des Raums: Modus, dann Karten.':'Hier liegen deine eigenen Karten. Bau eine, spiel sie und schick sie deinen Freunden.'));
  fix.replaceChildren(...AC.MAPS.map(o=>tile(o,'fix')));
  $('mpTtl').textContent=room?'Karte für alle':'Karten';$('mpN').textContent=P.maps.length>MAP.keep-6?P.maps.length+' von '+MAP.keep:'';$('mpGet').hidden=room;
}
/* Karte aus einer Nachricht einfügen (in der App der einzige Weg, dort öffnet ein Link immer den Browser) */
$('mpGet').onclick=()=>{$('mgIn').value='';$('mgSay').textContent='';$('mapGet').classList.add('on');$('mgIn').focus();};
$('mgBack').onclick=()=>$('mapGet').classList.remove('on');
$('mgGo').onclick=()=>{const k=AC.mapLink($('mgIn').value);if(!k){$('mgSay').textContent=$('mgIn').value.trim()?'Darin steckt keine Karte. Ist der Link vollständig kopiert?':'Füg erst den Link ein.';return;}$('mapGet').classList.remove('on');gotMap(k);};
$('mgIn').onkeydown=e=>{if(e.key==='Enter'&&!e.repeat){e.preventDefault();$('mgGo').click();}};   // preventDefault: Sonst drückt dieselbe Taste gleich SPIELEN im Kartenfenster, das hier aufgeht
$('mgIn').oninput=()=>{$('mgSay').textContent='';};
/* Eine Karte ist angekommen (Link oder eingefügt). Gibt es sie hier schon, ist es die eigene */
function gotMap(k){const o=ownMap(k.c),f=fixMap(k.c);openMap(o||f||{c:k.c,n:k.n||'Karte'},o?'own':f?'fix':'got');}

/* ----- Fenster einer Karte -----
   own = eigene, fix = fertige, got = von jemandem bekommen, noch nicht behalten. Dazu im Raum: Der Gastgeber nimmt sie, die Gäste sehen sie nur an */
let mw=null;
function openMap(o,kind){
  mw={o,kind,m:AC.mapFrom(o.c)};if(!mw.m)return;const host=!!(L&&L.net.isHost),guest=!!L&&!host,own=kind==='own',s=AC.SPECIALS[mw.m.w],has=s.k==='fire'?mw.m.f:mw.m.c.some(v=>v>3);
  $('mwTtl').textContent=o.n;$('mwTtl').hidden=own&&!L;$('mwName').hidden=!own||!!L;$('mwName').value=o.n;
  $('mwTxt').innerHTML='Welt: <b>'+worldName(mw.m.w)+'</b>'+(has?' · '+s.name:'')+'<br>'+(kind==='got'&&!guest?'Behalte die Karte, dann kannst du sie auch weiterbauen.'+(/android/i.test(navigator.userAgent)&&!window.Capacitor&&!standalone()?' In der App holst du sie über <b>Karten</b>, dann <b>Link einfügen</b>.':''):guest?'Darauf spielt ihr. '+(kind==='own'?'Du hast sie schon.':kind==='fix'?'Du findest sie bei den fertigen Karten.':'Behalte sie, dann kannst du sie auch weiterbauen.'):'');
  const vis=(id,on,txt)=>{const b=$(id);b.hidden=!on;if(txt)b.textContent=txt;return on;};
  vis('mwPlay',!guest,host?'KARTE NEHMEN':'SPIELEN');vis('mwRoom',!L);$('mwPlay').classList.toggle('wide',host);
  const n=vis('mwKeep',kind==='got'||guest&&kind!=='own'&&kind!=='fix')+vis('mwEdit',!L&&kind!=='got',own?'BEARBEITEN':'KOPIE BAUEN')+vis('mwShare',!L&&kind!=='got')+vis('mwDel',!L&&own);
  $('mwBack').classList.toggle('wide',n%2===0);
  chooser($('mwModes'),MAP_MODES.map(k=>[k,MODES[k].name,c=>{c.width=c.height=96;modeIcon(c,k);}]),mapModeNow,k=>{mapMode=mw.mode=k;mwDraw();});
  if(L&&MAP_MODES.includes(L.mode))mapMode=L.mode;for(const b of $('mwModes').children){const on=b.dataset.v===mapModeNow();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);}
  mwDraw();$('mapWin').classList.add('on');
}
function mwDraw(){const c=$('mwCv'),p=mapShot(mw.m,mapModeNow(),24);c.width=p.width;c.height=p.height;c.getContext('2d').drawImage(p,0,0);}
function closeMap(){if(!mw)return;$('mapWin').classList.remove('on');mwName();mw=null;if(screen==='maps')renderMaps();}
function mwName(){if(!mw||mw.kind!=='own'||$('mwName').hidden)return;const n=AC.mapName($('mwName').value);if(n&&n!==mw.o.n&&P.maps.includes(mw.o)){mw.o.n=n;save();}$('mwName').value=mw.o.n;}
$('mwName').onchange=mwName;$('mwName').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};$('mwBack').onclick=closeMap;
$('mwPlay').onclick=()=>{if(L&&!L.net.isHost)return closeMap();const o=mw.o,mode=mapModeNow(),m={c:o.c,n:o.n};mwName();m.n=o.n;
  if(L){L.map=m;if(!AC.mapFits(L.mode)||mw.mode&&mw.mode!==L.mode){L.mix=0;L.mode=mode;reteam();}broadcastLobby();closeMap();if(screen==='maps')back();else renderLobby();toast('Ihr spielt jetzt auf „'+m.n+'“.');return;}
  closeMap();playSolo({map:m,mode});};
$('mwRoom').onclick=()=>{mwName();const o=mw.o;roomEv={mode:mapModeNow(),rule:P.rule,map:{c:o.c,n:o.n}};closeMap();show('friends');$('fStatus').textContent='Mach einen Raum auf, dann spielt ihr auf „'+o.n+'“.';};
$('mwKeep').onclick=()=>{if(mapFull())return;const o={c:mw.o.c,n:mw.o.n};P.maps.unshift(o);save();if(screen==='maps')renderMaps();if(L){closeMap();toast('„'+o.n+'“ liegt jetzt bei deinen Karten.');return;}openMap(o,'own');toast('Behalten! Du findest sie unter Modus, dann Karten.',3200);};
$('mwEdit').onclick=()=>{const o=mw.o,own=mw.kind==='own';if(!own&&mapFull())return;mwName();closeMap();openBuild(own?{e:o,c:o.c,n:o.n}:{c:o.c,n:mapNewName(o.n)});};
const mapUrl=o=>APP_URL+'?name='+encodeURIComponent(o.n).replace(/[!'()*~]/g,c=>'%'+c.charCodeAt(0).toString(16))+'&karte='+o.c+(localTest?'&local=1':'');   // der Code steht hinten: Er besteht nur aus Buchstaben und Ziffern, daran schneidet kein Programm etwas ab
$('mwShare').onclick=()=>{mwName();const o=mw.o;shareOrCopy('Arena Clash: '+o.n,(mw.kind==='own'?'Spiel auf meiner Karte „':'Spiel auf der Karte „')+o.n+'“ in Arena Clash!',mapUrl(o));};
$('mwDel').onclick=async()=>{const o=mw.o;if(!await confirmBox('Karte „'+o.n+'“ löschen?\nDas lässt sich nicht rückgängig machen.'))return;P.maps=P.maps.filter(x=>x!==o);save();mw.kind='';closeMap();toast('Karte gelöscht.');};

/* ----- Bauen -----
   bd = die Karte, die gerade gebaut wird: m Karte (maps.js), e ihr Eintrag in P.maps (null = noch nichts geändert), n Name, tool Werkzeug (0 Radierer, 1 Mauer, 2 Busch, 3 Wasser, 4 das Besondere),
   dir letzte Richtung, mode Modus zum Ansehen und Testen, hist Stand vor jedem Strich, st laufender Strich, w die fertige Arena daraus (AC.World ohne Spieler).
   Gebaut werden kann überall: Jedes Feld gehört zu einem im linken oberen Viertel (bdQ), Richtungen spiegeln sich mit */
const bdCv=$('bdCv'),bdR=new AC.Renderer(bdCv),BT=[1,2,3,4,0];let bd=null;
const bdQ=(x,y)=>[Math.min(x,MAP.MW-1-x),Math.min(y,MAP.MH-1-y),x>MAP.W,y>MAP.H],bdFlip=(d,fx,fy)=>(d<2?fx:fy)?d^1:d,bdKind=()=>MAP.kind(bd.m.w);
const bdName=t=>t===4?AC.SPECIALS[bd.m.w].one:['Radierer','Mauer','Busch',bd.m.w==='volcano'?'Lava':'Wasser'][t];
const BD_TIP={1:'<b>Mauer:</b> Da kommt niemand durch, auch kein Schuss.',2:'<b>Busch:</b> Wer darin steht, ist für Gegner unsichtbar.',3:'<b>Wasser:</b> Laufen geht hier nicht, schießen schon.',0:'<b>Radierer:</b> Zieh über alles, was weg soll.',
  keg:'<b>Pulverfass:</b> Ein Treffer, und es explodiert.',ice:'<b>Glatteis:</b> Darauf rutscht man.',wind:'<b>Wind</b> schiebt alle an. Zieh dahin, wohin er wehen soll, antippen dreht ihn.',jump:'<b>Sprungpilz:</b> schleudert über Mauern. Antippen dreht ihn.',gate:'<b>Mondtor:</b> bringt dich auf die andere Seite der Karte.'};
function openBuild(o={}){
  if(!o.e&&mapFull())return;const m=AC.mapFrom(o.c)||AC.mapNew(P.world||'meadow');
  bd={m,e:o.e||null,n:o.n||mapNewName(),tool:1,dir:0,mode:mapModeNow(),hist:[],st:null,w:null,out:[],no:9,hot:null,key:'',z:1,x:0,y:0,cam:{x:0,y:0,scale:1},ptr:new Map(),pan:null,say:'',sayT:0,t:0,dirty:2,neu:!o.e,all:false};
  show('build');
}
/* Beim Öffnen und nach einer Testrunde */
function bdShow(){bd.dirty=2;bd.st=bd.pan=null;bd.ptr.clear();bdTools();bdHead();bdTell();}
/* Der Bildschirm geht zu. Eine leere neue Karte hebt niemand auf, und zweimal dieselbe auch nicht */
function bdEnd(){
  const b=bd;if(!b)return;bdUp();bd=null;bdR.ground=bdR.raw=null;bdR.key='';if(!b.e)return;
  const twin=P.maps.find(o=>o!==b.e&&o.c===b.e.c);if(twin||b.neu&&AC.mapEmpty(b.m)){P.maps=P.maps.filter(o=>o!==b.e);save();if(twin)toast('Diese Karte hast du schon: „'+twin.n+'“.');}
}
function bdHead(){$('bdNm').textContent=bd.n;drawWorld($('bdWcv'),bd.m.w);$('bdSetB').setAttribute('aria-label','Karte einstellen: '+bd.n+', Welt '+worldName(bd.m.w));$('bdUndo').disabled=!bd.hist.length;$('bdZoom').classList.toggle('on',bd.z>1.05);$('bdZoom').setAttribute('aria-label',bd.z>1.05?'Wieder ganz zeigen':'Näher heran');}
function bdTools(){
  const fire=bdKind()==='fire';
  $('bdTools').replaceChildren(...BT.map((t,i)=>{const b=elm('button',t===bd.tool?'on':''),c=elm('canvas'),f=t===4&&fire;AC.toolPic(c,bd.m.w,t,bd.dir,f&&!bd.m.f);b.append(c,elm('span','',f?bd.m.f?'Feuer an':'Feuer aus':bdName(t)));
    b.setAttribute('aria-pressed',f?!!bd.m.f:t===bd.tool);b.setAttribute('aria-label',(f?'Feuerregen '+(bd.m.f?'an':'aus'):bdName(t))+', Taste '+(i+1));b.onclick=()=>bdTool(t);return b;}));
  chooser($('bdModes'),MAP_MODES.map(k=>[k,'',c=>{c.width=c.height=96;modeIcon(c,k);}]),()=>bd.mode,k=>{mapMode=bd.mode=k;bd.dirty=2;bdNote(MODES[k].name+': So sieht die Karte dort aus.',2600);});
  for(const b of $('bdModes').children)b.setAttribute('aria-label',MODES[b.dataset.v].name);
}
function bdTool(t){
  if(t===4&&bdKind()==='fire'){bdHist();bd.m.f=bd.m.f?0:1;bdSave();bdTools();bdNote(bd.m.f?'Feuerregen an: Ab und zu fallen glühende Brocken auf die Karte.':'Feuerregen aus: Hier fällt nichts vom Himmel.',3000);return;}
  bd.tool=t;bd.sayT=0;bdTools();bdTell();
}
/* Hinweis für ein paar Sekunden, sonst steht da, was gerade weggelassen wird oder was das Werkzeug macht */
function bdNote(t,ms=2600,no){bd.say=t;bd.sayT=performance.now()+ms;bd.sayNo=!!no;bdTell();}
function bdTell(){
  const b=bd,n=b.sayT>performance.now(),o=n?null:b.why,t=n?b.say:o==='zone'?'<b>Gestrichelt:</b> Hier liegt eine Zone, deshalb bleibt es in diesem Modus frei.':o==='path'?'<b>Gestrichelt:</b> Da macht das Spiel einen Weg auf, sonst wäre etwas zugemauert.':o==='pad'?'<b>Gestrichelt:</b> Dieser Pilz findet keinen freien Platz zum Landen.'
    :!b.hist.length&&b.neu&&AC.mapEmpty(b.m)?'Zieh über die Karte und leg los. Du baust ein Viertel, der Rest <b>spiegelt sich</b> von selbst.':BD_TIP[b.tool===4?bdKind():b.tool],el=$('bdSay');
  if(b.told!==t){b.told=t;el.innerHTML=t;el.className='bdsay'+(n&&b.sayNo?' no':'');}
}
/* Vor jeder Änderung: So sah es davor aus */
function bdHist(m){bd.hist.push(m||AC.mapCopy(bd.m));if(bd.hist.length>80)bd.hist.shift();}
function bdSave(){
  const b=bd,c=AC.mapCode(b.m);if(!b.e||!P.maps.includes(b.e)){b.e=b.e&&ownMap(b.e.c)||{c,n:b.n};if(!P.maps.includes(b.e))P.maps.unshift(b.e);}   // nicht mehr da: Ein anderer Tab hat den Spielstand geändert
  b.e.c=c;b.e.n=b.n;b.dirty=Math.max(b.dirty,1);save();bdHead();
}
function bdUndo(){if(!bd.hist.length||bd.st)return;const w=bd.m.w;bd.m=bd.hist.pop();if(bd.m.w!==w)bd.dirty=2;bdSave();bdTools();bd.sayT=0;bdTell();Audio.play('rub',.7);}

/* ----- Ein Strich ----- */
/* Feld x,y der ganzen Karte setzen (v ab 4: Richtung, wie man sie dort sieht) */
function bdPut(x,y,v){
  const b=bd,s=b.st,[qx,qy,fx,fy]=bdQ(x,y),k=bdKind();if(!MAP.inQ(qx,qy))return 0;if(v>3)v=4+bdFlip(v-4,fx,fy);
  if(s.only){const o=b.m.c[MAP.at(qx,qy)];if(s.only===4?o<4:o!==s.only)return 0;}
  const r=AC.mapPut(b.m,qx,qy,v);if(r===1){s.n++;b.dirty=Math.max(b.dirty,1);Audio.play(v?'place':'rub',.8);}
  else if(r===-1&&v){if(MAP.lock(qx,qy)){b.no=0;bdNote(qy<5?'Hier starten die Teams, da bleibt alles frei.':'Die Mitte der Karte bleibt frei.',2600,1);}else if(v>3)bdNote('Genau auf der Spiegellinie geht das nicht.',2600,1);}
  else if(r===-2)bdNote('Mehr als '+4*MAP.max[k]+' '+AC.SPECIALS[b.m.w].name+' passen nicht auf eine Karte.',3200,1);
  return r;
}
const bdWas=(x,y)=>{const[a,b]=bdQ(x,y);return MAP.inQ(a,b)?bd.m.c[MAP.at(a,b)]:0;};
function bdDown(x,y){
  const b=bd,t=b.tool,k=bdKind(),was=bdWas(x,y);b.st={from:AC.mapCopy(b.m),v:t,only:0,x,y,n:0,at:null,t:performance.now()};const s=b.st;
  if(t===4&&(MAP.turns(k)||k==='gate')){s.at=[x,y];s.old=was>3;if(!s.old&&bdPut(x,y,4+b.dir)<1)s.at=null;}   // Pilz, Wind und Tor: Antippen dreht (das Tor verschwindet), Ziehen richtet aus
  else{if(t&&(t===4?was>3:was===t)){s.v=0;s.only=t;}bdPut(x,y,s.v);}   // auf dasselbe getippt: wegnehmen
}
function bdMove(x,y){
  const b=bd,s=b.st,k=bdKind();if(!s||x===s.x&&y===s.y)return;
  const way=(dx,dy)=>Math.abs(dx)>=Math.abs(dy)?dx>0?0:1:dy>0?2:3;
  if(b.tool===4&&k==='jump'){if(s.at){b.dir=way(x-s.at[0],y-s.at[1]);s.mv=1;bdPut(...s.at,4+b.dir);bdAim();}s.x=x;s.y=y;return;}
  const n=Math.max(Math.abs(x-s.x),Math.abs(y-s.y)),ox=s.x,oy=s.y;s.mv=1;
  for(let i=1;i<=n;i++){const a=Math.round(ox+(x-ox)*i/n),c=Math.round(oy+(y-oy)*i/n),d=way(a-s.x,c-s.y);
    if(b.tool===4&&k==='wind'){if(s.at){bdPut(...s.at,4+d);s.at=null;}b.dir=d;bdPut(a,c,4+d);}else bdPut(a,c,b.tool===4&&k==='gate'?4:s.v);s.x=a;s.y=c;}
  if(k==='wind'&&b.tool===4)bdAim();
}
/* Das Werkzeug zeigt die Richtung, die man zuletzt gezogen hat */
function bdAim(){const c=$('bdTools').children[3];if(c)AC.toolPic(c.firstChild,bd.m.w,4,bd.dir);}
function bdUp(){
  const b=bd,s=b&&b.st;if(!s)return;
  if(s.at&&s.old&&!s.mv){const[x,y]=s.at,[,,fx,fy]=bdQ(x,y);
    if(bdKind()==='gate')bdPut(x,y,0);else{const r=[0,2,1,3];let d=bdFlip(bdWas(x,y)-4,fx,fy);for(let i=0;i<3&&!s.n;i++){d=r[(r.indexOf(d)+1)%4];bdPut(x,y,4+d);}b.dir=d;bdAim();}}   // im Uhrzeigersinn, bis es eine Richtung ist, die dort geht
  b.st=null;if(s.n){bdHist(s.from);bdSave();}bdTell();
}
/* Doch kein Strich (ein zweiter Finger kam dazu): zurück zum Stand davor */
function bdDrop(){const s=bd.st;if(!s)return;bd.st=null;if(performance.now()-s.t>450&&s.n>3){bdHist(s.from);bdSave();}else if(s.n){bd.m=s.from;bd.dirty=Math.max(bd.dirty,1);}}

/* ----- Ausschnitt ----- */
/* Passt die ganze Karte mit mindestens 16,5 Punkten je Feld hinein, ist sie ganz zu sehen, sonst ihre obere Hälfte (fehlt nur wenig, in voller Breite). z = Vergrößerung, x und y = Bildmitte in Feldern */
function bdFit(){
  const b=bd,w=bdCv.clientWidth,h=bdCv.clientHeight;if(w<9||h<9)return false;const k=AC.lowFx?1:Math.min(2,window.devicePixelRatio||1),W=Math.round(w*k),H=Math.round(h*k);
  if(bdCv.width!==W||bdCv.height!==H||bdR.dpr!==k){bdCv.width=W;bdCv.height=H;bdR.dpr=k;b.dirty=2;}
  const all=Math.min(w/21.4,h/33.4);b.all=all>=16.5;const hb=h/17.7,br=w/21.4,s=(b.all?all:br>hb*.84?Math.min(hb,br):Math.min(hb,w/11.6))*b.z,vw=w/s,vh=h/s,lim=(v,n,q)=>q>=n+.4?n/2:clamp(v,q/2-.4,n+.4-q/2);
  $('build').classList.toggle('halb',!b.all);b.x=lim(b.x,MAP.MW,vw);b.y=lim(b.y,MAP.MH,vh);b.cam.x=b.x*T;b.cam.y=b.y*T;b.cam.scale=s/T;return true;
}
const bdAt=(X,Y)=>{const r=bdCv.getBoundingClientRect(),s=bd.cam.scale*T;return[(X-r.left-r.width/2)/s+bd.x,(Y-r.top-r.height/2)/s+bd.y];},bdTile=(X,Y)=>bdAt(X,Y).map(Math.floor),bdIn=([x,y])=>x>0&&y>0&&x<MAP.MW-1&&y<MAP.MH-1;
/* Vergrößern, der Punkt X,Y bleibt stehen */
function bdZoom(z,X,Y){const b=bd,[u,v]=bdAt(X,Y),q=b.z;b.z=clamp(z,1,3.2);if(b.z===q)return;const f=q/b.z;b.x=u-(u-b.x)*f;b.y=v-(v-b.y)*f;bdFit();bdHead();}
$('bdZoom').onclick=()=>{const b=bd,r=bdCv.getBoundingClientRect();if(b.z>1.05){b.z=1;b.x=b.y=0;bdFit();bdHead();}else{if(b.all)b.x=5.5,b.y=8.5;bdFit();bdZoom(1.9,r.left+r.width*(b.all?.5:.3),r.top+r.height*.55);}};
bdCv.addEventListener('wheel',e=>{if(!bd)return;e.preventDefault();bdZoom(bd.z*Math.exp(-e.deltaY*(e.deltaMode?.05:.0016)),e.clientX,e.clientY);},{passive:false});
bdCv.oncontextmenu=e=>e.preventDefault();
/* Ein Finger oder die linke Maustaste malt. Zwei Finger, die rechte oder die mittlere Taste schieben, zwei Finger vergrößern auch */
const bdGrip=()=>{const l=[...bd.ptr.values()],x=l.reduce((a,p)=>a+p[0],0)/l.length,y=l.reduce((a,p)=>a+p[1],0)/l.length;return{x,y,d:l.length>1?Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]):0};};
bdCv.onpointerdown=e=>{
  if(!bd)return;e.preventDefault();bdCv.focus({preventScroll:true});try{bdCv.setPointerCapture(e.pointerId);}catch(x){}
  bd.ptr.set(e.pointerId,[e.clientX,e.clientY]);bd.key='';
  if(bd.ptr.size>1||e.button>0){bdDrop();bd.hot=null;bd.pan=bdGrip();bdCv.classList.add('zieh');return;}
  if(bd.pan)return;const f=bdTile(e.clientX,e.clientY);bd.hot=bdIn(f)?f:null;if(bd.hot)bdDown(...f);
};
bdCv.onpointermove=e=>{
  if(!bd)return;const f=bdTile(e.clientX,e.clientY);if(!bd.ptr.has(e.pointerId)){if(e.pointerType==='mouse'){bd.hot=bdIn(f)?f:null;bd.key='';}return;}
  bd.ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(bd.pan){const a=bd.pan,n=bdGrip(),s=bd.cam.scale*T;bd.x-=(n.x-a.x)/s;bd.y-=(n.y-a.y)/s;bdFit();if(a.d>20&&n.d>20)bdZoom(bd.z*n.d/a.d,n.x,n.y);bd.pan=n;return;}
  bd.hot=bdIn(f)?f:null;if(bd.st)bdMove(...f);
};
const bdLift=e=>{if(!bd||!bd.ptr.delete(e.pointerId))return;if(e.pointerType!=='mouse')bd.hot=null;if(bd.pan){if(bd.ptr.size)bd.pan=bdGrip();else{bd.pan=null;bdCv.classList.remove('zieh');}return;}if(e.type==='pointercancel')bdDrop();else bdUp();};
bdCv.onpointerup=bdCv.onpointercancel=bdLift;bdCv.onpointerleave=()=>{if(bd&&!bd.ptr.size&&!bd.key)bd.hot=null;};
/* Tastatur: Pfeile bewegen, Leertaste setzt, 1 bis 5 wählt das Werkzeug, Entf löscht, Strg+Z macht rückgängig */
addEventListener('keydown',e=>{
  if(screen!=='build'||!bd||document.querySelector('.modal.on'))return;const n=/^(?:Digit|Numpad)([1-5])$/.exec(e.code),a={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.code];
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();bdUndo();return;}if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(n){if(!e.repeat)bdTool(BT[n[1]-1]);return;}if(document.activeElement!==bdCv)return;
  const put=t=>{const o=bd.tool,k=bd.hot;if(!k||e.repeat)return;bd.tool=t;bdDown(...k);bdUp();bd.tool=o;};
  if(a){e.preventDefault();const h=bd.hot||[3,6];bd.hot=bd.hot?[clamp(h[0]+a[0],1,MAP.MW-2),clamp(h[1]+a[1],1,MAP.MH-2)]:h;bd.key='1';const r=bdCv.clientWidth/bd.cam.scale/T/2-1.5,q=bdCv.clientHeight/bd.cam.scale/T/2-1.5;bd.x=clamp(bd.x,bd.hot[0]+.5-r,bd.hot[0]+.5+r);bd.y=clamp(bd.y,bd.hot[1]+.5-q,bd.hot[1]+.5+q);bdFit();}
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();put(bd.tool);}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();put(0);}
});
/* Jedes Bild: Arena neu bauen, wenn sich etwas geändert hat, und zeichnen. Steht alles still, reichen 20 Bilder je Sekunde (Tore, Pilze und Wind bewegen sich) */
function bdTick(dt){
  const b=bd;if(!b||!bdFit())return;b.no+=dt;b.t+=dt;if(!b.dirty&&b.t<.05&&!b.ptr.size)return;b.t=0;
  if(b.dirty){
    const w=b.w=new AC.World(b.mode,[],{map:b.m,mn:b.n}),neu=bdR.key!==w.theme,k=bdKind();if(neu){bdR.key=w.theme;bdR.raw=1;bdR.setMap(w);}else{bdR.v=w;if(b.dirty>1||k==='ice'||k==='wind')bdR.floor();}
    const a=AC.mapPic(b.m),z=AC.mapPic(b.m,b.mode);b.out=[];b.why='';b.dirty=0;
    for(let y=1;y<w.MH-1;y++)for(let x=1;x<w.MW-1;x++){const i=y*w.MW+x,t=a[i];if(!t||(t<4?w.map[i]===t:w.map[i]>5))continue;b.out.push([x,y,t]);const g=!z[i]?'zone':t>3?'pad':'path';if(!b.why||g!=='zone')b.why=g;}
    if(!b.st)bdTell();
  }
  bdR.draw(b.w,NOBODY,bdFx,b.cam,null,showT);bdR.drawBuild(b,b.cam,showT);if(!b.all)bdSmall();if(b.sayT&&b.sayT<performance.now()){b.sayT=0;bdTell();}
}
const bdFx=new AC.FX();
/* Kleine Übersicht neben dem Hinweis, wenn nicht die ganze Karte zu sehen ist: Antippen springt dorthin */
function bdSmall(){
  const c=$('bdMini'),g=c.getContext('2d'),b=bd,s=b.cam.scale*T/3,w=bdCv.clientWidth/s,h=bdCv.clientHeight/s;if(!c.offsetParent)return;if(b.mini!==b.w){b.mini=b.w;bdR.buildMini();}
  g.drawImage(bdR.mini,0,0);const x=Math.max(.5,b.x*3-w/2),y=Math.max(.5,b.y*3-h/2);g.strokeStyle='#fff';g.lineWidth=1.5;g.strokeRect(x,y,Math.min(62.5,b.x*3+w/2)-x,Math.min(98.5,b.y*3+h/2)-y);
}
$('bdMini').onclick=e=>{const r=$('bdMini').getBoundingClientRect();bd.x=(e.clientX-r.left)/r.width*MAP.MW;bd.y=(e.clientY-r.top)/r.height*MAP.MH;bdFit();};
$('bdUndo').onclick=bdUndo;
$('bdTest').onclick=()=>{bdUp();tryFullscreen();startOffline({map:{c:AC.mapCode(bd.m),n:bd.n},mode:bd.mode,test:1});};
/* ----- Karte einstellen: Name, Welt, auswürfeln, leeren ----- */
$('bdSetB').onclick=()=>{const b=bd;$('bdName').value=b.n;
  const tip=(t)=>{const s=AC.SPECIALS[b.m.w];$('bdTip').textContent=t||s.tip;};tip();
  chooser($('bdWorlds'),AC.THEME_KEYS.map(k=>[k,worldName(k),c=>drawWorld(c,k)]),()=>b.m.w,k=>{if(k===b.m.w)return;const old=AC.SPECIALS[b.m.w].name;bdHist();const n=AC.mapWorld(b.m,k);b.tool=b.tool===4&&k==='volcano'?1:b.tool;bdSave();b.dirty=2;bdTools();bdTell();tip(n?old+' gibt es hier nicht, sie sind weg. Dafür: '+AC.SPECIALS[k].name+'.':'');});
  $('bdSet').classList.add('on');};
const bdNameSet=()=>{const n=AC.mapName($('bdName').value);if(n&&bd&&n!==bd.n){bd.n=n;if(bd.e)bdSave();bdHead();}if(bd)$('bdName').value=bd.n;};
$('bdName').onchange=bdNameSet;$('bdName').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
$('bdOk').onclick=()=>{bdNameSet();$('bdSet').classList.remove('on');};
$('bdDice').onclick=()=>{const b=bd;bdHist();b.m=AC.mapOf(new AC.World(b.mode,[],{theme:b.m.w,special:false}),b.m.w);bdSave();b.dirty=2;$('bdOk').click();bdNote('Ausgewürfelt! Bau sie um, wie du willst. Der Pfeil oben holt die alte zurück.',4200);};
$('bdClear').onclick=()=>{const b=bd;if(!AC.mapEmpty(b.m)){bdHist();b.m.c.fill(0);bdSave();b.dirty=2;}$('bdOk').click();bdNote('Alles leer. Der Pfeil oben holt es zurück.',3200);};
/* Ende einer Testrunde (Sieg, Niederlage oder über die Pause): zurück zum Bauen, ohne Belohnung und ohne Verlust */
function endTest(txt){S=null;releaseWake();while(navStack.length&&navStack[navStack.length-1]==='build')navStack.pop();show('build',false);if(txt)toast(txt,3200);}

/* ================= Einstellungen ================= */
function openSettings(){
  $('sName').value=P.name;
  document.querySelectorAll('#settings .seg').forEach(seg=>{const key=seg.dataset.key;
    seg.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',String(P.settings[key])===b.dataset.v);
      b.onclick=()=>{P.settings[key]=+b.dataset.v;applySettings();save();if(key==='fr'){friendRun();friendNews();}openSettings();};});});
  $('gfxRow').hidden=gfx.no;seekUpdate(30000);verInfo();$('setMove').hidden=!!(S||L);
  $('settings').classList.add('on');
}
/* ----- Stärke der Bots -----
   Allein immer von selbst: nach Trophäen und Rang (AC.autoLevel). Im Bosskampf die nächste Stufe, die noch nicht besiegt ist, nach je zwei Niederlagen in Folge eine leichter (P.bf).
   Nur im eigenen Raum von Hand (Fenster #setup): P.settings.lvl = Stufe der Bots, 0 = Automatisch, dann zählt der Schnitt aller Mitspieler. P.bl = Stufe des Bosses, 0 = die nächste. Weiter als eine über der höchsten besiegten geht es nicht */
let testLvl=0;   // nur für Tests (__ac.lvl): eine feste Stufe
const lvlText=l=>'Stufe '+l+' · '+AC.BOT_LEVEL_NAMES[l],lvlCol=l=>'hsl('+(125-(l-1)*13.5)+',62%,40%)';
const autoLvl=()=>{const l=L?L.players.map(p=>p.al|0).filter(Boolean):[];return l.length?Math.round(l.reduce((a,b)=>a+b,0)/l.length):AC.autoLevel(P);};
const bossMax=()=>Math.min(10,AC.bossTop(P)+1),bossLvl=()=>L?Math.min(P.bl||10,bossMax()):Math.max(1,bossMax()-(P.bf>>1)),botLvl=mode=>testLvl||(MODES[mode].coop?bossLvl():L&&P.settings.lvl||autoLvl());
function pickLevel(l,coop){
  if(coop){const m=bossMax();if(l>m){toast('Besiege zuerst Stufe '+m+'. Dann geht es weiter.');return;}P.bl=l===m?0:l;}else P.settings.lvl=l;
  save();renderLevels();if(L&&L.net.isHost)broadcastLobby();
}
/* Knöpfe 1 bis 10 im Fenster „Runde einstellen“, für die Bots davor noch „Auto“ */
function renderLevels(){
  const box=$('suLvls'),coop=!!L&&MODES[L.mode].coop,foc=[...box.children].indexOf(document.activeElement),s=P.settings.lvl,cur=coop?bossLvl():s,a=coop?0:autoLvl(),max=bossMax();box.textContent='';box.classList.toggle('au',!coop);box.classList.toggle('bo',coop);
  const add=(t,l,on,say)=>{const b=elm('button',on?'on':'',t);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',say);b.onclick=()=>pickLevel(l,coop);box.append(b);return b;};
  if(!coop)add('Auto',0,!cur,'Automatisch, gerade Stufe '+a).classList.add('auto');
  for(let i=1;i<=10;i++){const zu=coop&&i>max,b=add(i,i,i===cur,coop?'Boss-Stufe '+i+(zu?', noch gesperrt':(P.boss||{})[i]?', besiegt':''):'Bot-Stufe '+i+': '+AC.BOT_LEVEL_NAMES[i]);b.style.setProperty('--c',lvlCol(i));if(!coop&&!cur&&i===a)b.classList.add('now');if(zu)b.classList.add('zu');if((P.boss||{})[i]&&coop)b.append(elm('small','','✓'));}
  if(foc>=0&&box.children[foc])box.children[foc].focus({preventScroll:true});
  $('suLvl').textContent=!L?'':coop?'Stufe '+bossLvl():(s?'':'Automatisch: ')+lvlText(s||a);
}
$('setClose').onclick=()=>{myName('sName');$('settings').classList.remove('on');if(screen==='home')renderHome();};

/* ================= Eingabe ================= */
const cv=$('game'),renderer=new AC.Renderer(cv);
let W=0,H=0,DPR=1,inset={t:0,r:0,b:0,l:0};
function resize(){DPR=AC.lowFx?1:Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';renderer.dpr=DPR;
  const s=getComputedStyle($('safe'));inset={t:parseFloat(s.paddingTop)||0,r:parseFloat(s.paddingRight)||0,b:parseFloat(s.paddingBottom)||0,l:parseFloat(s.paddingLeft)||0};checkRotate();}
addEventListener('resize',resize);resize();
/* ----- 3D-Grafik (gl.js) -----
   P.settings.gfx: 0 = Automatisch, 1 = Hoch, 2 = Einfach (gezeichnet wie vor v5.0). Automatisch fängt passend zum Gerät an, misst die Bilder je Sekunde (perfWatch) und vereinfacht Schritt für Schritt, bis es flüssig läuft.
   Was dabei herauskommt, merkt sich das Gerät (nicht der Spielstand) bis zur nächsten Fassung. gfx = {i: Platz in STEPS, no: Gerät kann kein 3D, t: Sekunden seit Beginn der Runde}. Ausprobieren: ?gfx=0 bis 3 */
const GFX='arenaclash2_gfx',GFXT=GFX+'_t',STEPS=[[3,1],[3,.8],[2,1],[2,.8],[1,1],[1,.75],[0,1]],gfxQ=/[?&]gfx=([0-3])/.exec(location.search),gfxKeep=i=>{try{localStorage.setItem(GFX,JSON.stringify([i,AC.VERSION]));}catch(e){}};
gfx={i:0,no:false,t:0,von:-1,ft:0,n:0};
{const sc=window.screen||{},small=Math.min(sc.width||innerWidth,sc.height||innerHeight)<700;let m=null,t=0;try{m=JSON.parse(localStorage.getItem(GFX));t=JSON.parse(localStorage.getItem(GFXT));}catch(e){}
  gfx.kennt=!!(m&&m[1]===AC.VERSION&&STEPS[m[0]]);gfx.auto=gfx.kennt?m[0]:small?2:0;
  if(t&&t[1]===AC.VERSION){gfx.n=t[0];if(gfx.n>0){gfx.kennt=true;gfx.auto=gfx.n>1?6:Math.max(4,gfx.auto);gfxKeep(gfx.auto);}}}   // Beim letzten Mal ist das Spiel mitten in den ersten 3D-Bildern abgestürzt: einfacher anfangen, beim zweiten Mal ohne 3D
/* Merker für genau diesen Fall: steht, solange die ersten Bilder entstehen. Wer das Spiel normal verlässt, räumt ihn weg */
function gfxTest(an){try{if(an)localStorage.setItem(GFXT,JSON.stringify([gfx.n+1,AC.VERSION]));else localStorage.removeItem(GFXT);}catch(e){}gfx.test=an;}
addEventListener('pagehide',()=>{if(gfx.test)gfxTest(false);});document.addEventListener('visibilitychange',()=>{if(document.hidden&&gfx.test)gfxTest(false);});
/* Gewünschte Stufe einstellen. Baut die 3D-Fläche beim ersten Mal auf */
function gfxSet(){
  const s=P.settings.gfx;gfx.i=gfxQ?STEPS.findIndex(x=>x[0]===+gfxQ[1]):s===2?6:s===1?(gfx.n>1?6:0):gfx.auto;let[lev,res]=STEPS[gfx.i];
  if(lev&&!renderer.gl&&!gfx.no){gfxTest(true);renderer.gl=AC.GL.make($('gl'),!!gfxQ);gfxTest(false);gfx.warm=40;if(!renderer.gl)gfx.no=true;
    else if(!gfx.kennt&&!s&&!gfxQ&&/Mali-[4T]|PowerVR|Adreno\D*(3|4|50|51)\d|Vivante|VideoCore|Intel\(R\) HD/i.test(AC.GL.karte)&&gfx.auto<4){gfx.i=gfx.auto=4;[lev,res]=STEPS[4];}}   // bekannt schwache Grafikkarten fangen gleich einfach an
  const g=renderer.gl;if(!g)return;g.res=res;if(lev===g.lev&&g.on===!!lev)return;
  g.on=!!lev;if(lev)g.lev=lev;if(S&&renderer.v===S.view)renderer.setMap(S.view);   // mitten in der Runde: Welt neu aufbauen
}
setTimeout(gfxSet,700);   // im Menü schon vorbereiten, sonst stockt der Anfang der ersten Runde
const keys=new Set(),mouse={x:0,y:0,down:false,seen:false};
const sticks={move:null,aim:null};let superTouch=null,trickTouch=null;
const superBtn={x:0,y:0,r:40},trickBtn={x:0,y:0,r:30};
addEventListener('keydown',e=>{const act=e.key==='Enter'||e.key===' ',el=e.target;
  if(act&&e.repeat&&el.closest&&el.closest('button,a,.bc,.mc')){e.preventDefault();return;}  // gehaltene Taste = nur ein Klick
  if(act&&!S&&el.classList&&(el.classList.contains('bc')||el.classList.contains('mc'))){e.preventDefault();el.click();}},true);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys.add(e.code);
  if(e.code==='Space'&&S){e.preventDefault();doSuper(mouseAim());}
  if(L&&screen==='lobby'&&!e.repeat&&!document.querySelector('.modal.on')){const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);if(n)doEmote(n[1]-1);else if(e.code==='KeyE')emoPanel(!emoOpen());}
  if(S&&screen==='game'&&!e.repeat){const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);   // 1–8 = Emote sofort, E = Auswahl
    if(n)doEmote(n[1]-1);else if(e.code==='KeyQ')doTrick();else if(e.code==='KeyE'&&!S.paused)emoPanel(!emoOpen());else if(e.code==='KeyB'){if(isOn('swap'))closeSwap();else openSwap();}}
  if(e.code==='Escape'&&!e.repeat)goBack();});
/* Eins zurück: Escape, Zurück-Taste und Zurück-Wischen am Handy. Meldet false, wenn es nicht weiter zurück geht (Startbildschirm) */
const CLOSE={podium:'pdOk',cup:'cuOk',invited:'idNo',mate:'maOk',invite:'ivOk',bdSet:'bdOk',mapWin:'mwBack',mapGet:'mgBack',rules:'ruFin',event:'evOk',hero:'heOk',open:'opDone',news:'newsOk',settings:'setClose',tasks:'taskClose',gift:'giftLater',rankUp:'ruOk',rankNew:'rnOk',moved:'mvOk',move:'moBack',setup:'suOk',done:'doneStay'};   // Fenster und der Knopf, der es schließt. Was über einem anderen Fenster liegen kann, steht vorn
function goBack(){
  const on=id=>$(id).classList.contains('on'),tap=id=>{$(id).click();return true;};
  if(on('confirm'))return tap($('cNo').style.display==='none'?'cYes':'cNo');   // Frage: Nein bzw. OK
  for(const id in CLOSE)if(on(id))return tap(CLOSE[id]);
  if(on('swap')){closeSwap();return true;}
  if(S){if(emoOpen())emoPanel(false);else if(on('pause'))$('resume').click();else openPause();return true;}   // im Spiel: Pause an und aus
  if(screen==='result')return tap('rNext');
  if(screen==='lobby'){if(emoOpen())emoPanel(false);else if(L&&L.net.isHost)leaveRoom();else confirmBox('Raum verlassen?').then(y=>{if(y)closeRoom();});return true;}
  if(screen==='home')return false;
  back();return true;
}
/* Im Browser und in der Web-App verließe die Zurück-Taste (oder ein Wischen vom Rand, das beim Steuern leicht passiert) mitten in der Runde das ganze Spiel.
   Außerhalb des Startbildschirms liegt deshalb ein Eintrag mehr im Verlauf, und Zurück wirkt wie Escape. Die Android-App fragt selbst nach (acBack).
   Web-App auf dem iPhone: Dort gibt es kein Zurück-Wischen, der Eintrag würde es erst einschalten. */
function guard(){
  if(window.Capacitor||window.top!==window.self||navigator.standalone===true||!S&&screen==='home'&&!document.querySelector('.modal.on'))return;
  try{if(!(history.state&&history.state.ac))history.pushState({ac:1},'');}catch(e){}
}
addEventListener('popstate',()=>{if(history.state&&history.state.ac)return;if(goBack())guard();else history.back();});
for(const ev of['pointerup','keyup'])addEventListener(ev,guard,true);
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();mouse.down=false;});
// App im Hintergrund (z. B. Anruf oder andere App): Musik aus und ein Offline-Spiel anhalten
let gone=false;
function setGone(h){
  if(h===gone)return;gone=h;Music.setHidden(h);if(!h&&Audio.ctx)Audio.resume();
  if(h){keys.clear();mouse.down=false;sticks.move=sticks.aim=null;superTouch=trickTouch=null;if(S&&S.kind==='offline'&&!S.paused&&!S.view.over)openPause();}
}
document.addEventListener('visibilitychange',()=>setGone(document.hidden));
window.acWeg=h=>setGone(!!h||document.hidden);   // ruft die Android-App auf, sobald man sie verlässt. visibilitychange kommt dort erst, wenn der andere Bildschirm fertig ist, auf langsamen Handys Sekunden später
cv.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.seen=true;touchMode=false;});
cv.addEventListener('mousedown',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.seen=true;touchMode=false;emoPanel(false);if(!S)return;
  // Klick = ein Schuss; erst wer die Taste hält, bekommt nach 340 ms das Dauerfeuer (vorher feuerte ein Klick oft doppelt)
  if(e.button===2)doSuper(mouseAim());else if(e.button===1){e.preventDefault();doTrick();}else{mouse.down=true;S.lastAuto=performance.now();doFire(mouseAim());}});
addEventListener('mouseup',e=>{if(e.button===0)mouse.down=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function toWorld(sx,sy){return{x:(sx-W/2)/cam.scale+cam.x,y:(sy-H/2)/cam.scale+cam.y};}
function mouseAim(){const me=S&&S.me;if(!me)return null;const w=toWorld(mouse.x,mouse.y);return{a:Math.atan2(w.y-me.y,w.x-me.x),d:dist(me.x,me.y,w.x,w.y)};}
function stickAim(s,range){const dx=s.x-s.ox,dy=s.y-s.oy,l=Math.hypot(dx,dy);return{a:Math.atan2(dy,dx),d:clamp(l/70,.12,1)*range,l};}
function autoAim(sup){
  const me=S.me,v=S.view,range=BR[me.type].range*(sup?1.15:1.05);let best=null,bd=range;
  if(carrying()){const gx=v.MW*T/2,gy=me.team===0?T*.4:v.MH*T-T*.4;return{a:Math.atan2(gy-me.y,gx-me.x),d:dist(me.x,me.y,gx,gy)};}
  for(const u of v.units){if(!u.alive||u.id===me.id||(v.teams&&u.team===me.team)||!v.visibleTo(u,me))continue;const d=dist(me.x,me.y,u.x,u.y)-((u.r||20)-20);if(d<bd){bd=d;best=u;}}   // bis zum Rand gerechnet: der Boss ist groß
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
    const ds=dist(x,y,superBtn.x,superBtn.y)-superBtn.r,dt=ui.noTrick?1e9:dist(x,y,trickBtn.x,trickBtn.y)-trickBtn.r;   // Abstand zum Rand der beiden Knöpfe, der nähere gilt
    if(dt<14&&dt<ds&&!trickTouch)trickTouch=o;
    else if(ds<16&&!superTouch){
      // Super noch nicht geladen: Ziehen vom Stern aus ist ein normaler Schuss (sonst ginge er verloren), Antippen zeigt den Ladestand
      if(S.me&&S.me.sup<1&&!sticks.aim){o.star=true;sticks.aim=o;}else superTouch=o;}
    else if(x<W*.45){if(!sticks.move)sticks.move=o;}
    else if(!sticks.aim)sticks.aim=o;}
},{passive:false});
cv.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();
  for(const t of e.changedTouches)for(const s of[sticks.move,sticks.aim,superTouch,trickTouch])if(s&&s.id===t.identifier){s.x=t.clientX;s.y=t.clientY;}
  if(trickTouch&&dist(trickTouch.x,trickTouch.y,trickTouch.ox,trickTouch.oy)>20){const k=trickTouch.ox<W*.5&&!sticks.move?'move':'aim';if(!sticks[k])sticks[k]=trickTouch;trickTouch=null;}   // vom Trick-Knopf weggezogen: Das ist normales Zielen oder Laufen
},{passive:false});
function touchEnd(e){if(e.cancelable)e.preventDefault();
  for(const t of e.changedTouches){const id=t.identifier;
    if(sticks.move&&sticks.move.id===id)sticks.move=null;
    if(sticks.aim&&sticks.aim.id===id){const s=sticks.aim;sticks.aim=null;if(S&&S.me){const a=stickAim(s,BR[S.me.type].range);if(a.l>20)doFire(a);else if(s.star)noSuper();else doFire(autoAim(false));}}
    if(superTouch&&superTouch.id===id){const s=superTouch;superTouch=null;if(S&&S.me){const a=stickAim(s,AC.AIM[S.me.type].s.r||100);doSuper(a.l>20?a:autoAim(true));}}
    if(trickTouch&&trickTouch.id===id){trickTouch=null;if(e.type==='touchend')doTrick();}
  }}
cv.addEventListener('touchend',touchEnd,{passive:false});cv.addEventListener('touchcancel',touchEnd,{passive:false});
function currentAim(){
  if(!S||!S.me)return null;
  if(sticks.aim){const a=stickAim(sticks.aim,BR[S.me.type].range);if(a.l>20)return{a:a.a,d:a.d,sup:false};}
  if(superTouch){const a=stickAim(superTouch,AC.AIM[S.me.type].s.r||100);if(a.l>20)return{a:a.a,d:a.d,sup:true};}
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
function doFire(aim){if(!S||!S.me||!aim||!S.me.alive||S.paused||cantAct())return;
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
    c.width=128;c.height=116;k.textContent=i+1;b.setAttribute('aria-label',e.name);b.title=e.name+' (Taste '+(i+1)+')';b.append(c,k);onTap(b,()=>doEmote(i));p.append(b);});
  p.style.top=p.style.left=p.style.bottom='';if(S)return;   // im Spiel unter dem Knopf oben links, in der Lobby genau über dem Knopf in der Leiste
  const r=$('lEmo').getBoundingClientRect(),w=p.offsetWidth;p.style.top='auto';p.style.bottom=innerHeight-r.top+9+'px';p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';}
addEventListener('resize',()=>{if(!S)emoPanel(false);});
function drawEmoPanel(t){if(!emoOpen())return;if(performance.now()-emoT>7000||S&&(!S.me.alive||S.paused)){emoPanel(false);return;}const me=S?S.me:{type:P.sel,skin:mySkin(P.sel)};
  [...$('emoPanel').children].forEach((b,i)=>{const g=b.firstChild.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,116);g.setTransform(2,0,0,2,64,58);AC.drawEmote(g,i,me.type,t,52,me.skin);});}
function doEmote(i){emoPanel(false);if(!S&&L&&screen==='lobby'){lobbyEmote(i);return;}if(!S||!S.me||!S.me.alive||S.paused||!AC.EMOTES[i])return;
  const t=performance.now();if(t-(S.emoT||-1e9)<AC.EMOTE.cool*1000+60)return;S.emoT=t;S.emote(i);}
onTap($('emoBtn'),()=>{if(S&&S.me.alive)emoPanel(!emoOpen());});
document.addEventListener('pointerdown',e=>{if(!S&&emoOpen()&&!e.target.closest('#emoPanel,#lEmo'))emoPanel(false);});   // Lobby: daneben tippen schließt die Auswahl
// Super noch nicht bereit: kurz zeigen, wie weit er geladen ist
function noSuper(){const me=S&&S.me;if(!me||!me.alive||S.paused||S.view.over)return;Audio.play('empty',.5);fx.text(me.x,me.y-62-AC.hoch(me),'Super '+Math.floor(me.sup*100)+' %','#ffe9a0',false,'st'+me.id);}
/* Trick (Taste Q, mittlere Maustaste oder der türkise Knopf): ein Tipp genügt. Geht er gerade nicht, steht über dem Kopf, warum */
function doTrick(){
  const me=S&&S.me;if(!me||!me.alive||S.paused||S.view.over||ui.noTrick||me.air||me.dash||me.stun||cantAct())return;
  const w=(me.trT||0)-S.view.time,no=t=>{Audio.play('empty',.5);fx.text(me.x,me.y-62-AC.hoch(me),t,'#c9fff6',false,'st'+me.id);};
  if(w>0)no('Trick in '+Math.ceil(w)+' s');else if(S.trick()===false)no(me.type==='volt'?'Lauf erst ein Stück!':'Kein Platz zum Landen!');
  else{const n=P.seen.trick=(P.seen.trick||0)+1;if(ui.glow==='trick'&&!S.tut)ui.glow=null;if(n<4)save();}
}
/* Als Huhn oder Gespenst geht gerade nichts: Das steht dann über dem Kopf */
function cantAct(){const me=S.me,t=me.hen?'Gack, gack!':me.ghost?'Als Gespenst geht das nicht':'';if(t)fx.text(me.x,me.y-62-AC.hoch(me),t,'#ffe9a0',false,'st'+me.id);return!!t;}
function doSuper(aim){if(!S||!S.me||!aim||!S.me.alive||S.paused||cantAct())return;if(S.me.sup<1){noSuper();return;}const t=aimTarget(aim);S.sup(t.a,t.x,t.y);}

/* ================= Spielsitzung ================= */
let S=null,fx=new AC.FX(),cam={x:0,y:0,scale:1};
const ui={touch:false,sticks,superTouch:null,superBtn,trickBtn,noTrick:false,trickT:-9,pauseH:56,banner:null,net:'',spectating:false,moveHome:{x:110,y:0},aimHome:{x:0,y:0}};
function beginGame(view,me,kind,extra={}){
  S=Object.assign({view,me,kind,paused:false,endAt:null,sendT:0,snapT:0,pingT:0,rtt:0,evDay:AC.dayOf()},extra);const ru=AC.RULES[view.rule];   // evDay: Für das Tages-Event zählt der Tag, an dem die Runde begann
  mapR=null;mapWait=[];fx=new AC.FX();renderer._fx=fx;gfxSet();gfx.t=0;if(gfx.warm&&renderer.gl&&renderer.gl.on)gfxTest(true);try{renderer.setMap(view);}catch(e){melde(e);}   // mapR: Der Zeichner der Kartenbilder gibt für die Runde seinen Speicher frei
  if(view.mode==='ball'){fx.ballHintOk=(P.seen.ball||0)<3;P.seen.ball=(P.seen.ball||0)+1;}
  if(view.boss)fx.bossTips=(P.seen.m_boss||0)<3;
  if(view.sp){const w=AC.THEME_KEYS.find(t=>AC.SPECIALS[t].k===view.sp.k),k='w_'+w,n=P.seen[k]||0,t=AC.SPECIALS[w].tip;P.seen[k]=n+1;if(n<3)fx.tips.push({text:t,life:5,max:5});}   // die ersten drei Runden je Welt: was es hier Besonderes gibt
  if(ru){const k='r_'+view.rule,n=P.seen[k]||0;P.seen[k]=n+1;if(n<3)fx.tips.unshift({text:ru.tip,life:5,max:5});}
  const cu=kind!=='offline'&&cupOn()&&!view.boss?cupLine():'';if(cu)fx.tips.unshift({text:cu,life:4,max:4});
  trickTip(me.type,view.mode==='training');
  ui.tut=ui.noTrick=false;ui.glow=null;S.trickReady=true;$('tut').hidden=true;document.body.classList.toggle('training',view.mode==='training');
  cam.x=me.x;cam.y=me.y;sticks.move=sticks.aim=null;superTouch=trickTouch=null;keys.clear();mouse.down=false;
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  const sm='m_'+view.mode,first=(P.seen[sm]||0)<2||view.mode!=='training'&&!!(L?L.mix:P.mix);P.seen[sm]=(P.seen[sm]||0)+1;   // Die ersten zwei Runden je Modus und immer bei Zufall steht beim Start die Aufgabe statt des Kartennamens
  ui.banner=ru?{text:ru.name.toUpperCase()+'!',sub:first?MODES[view.mode].goal:ru.short,color:ru.color,life:3.2,max:3.2,rule:view.rule}:{text:'LOS!',sub:first?MODES[view.mode].goal:view.mapName||'',color:'#ffd23f',life:first?3:2.2};ui.hint=!P.seen.controls;P.seen.controls=1;save();
  show('game');Audio.play('start');Music.setIntensity(0);Music.play('battle',{theme:view.theme});requestWake();
}
/* In den ersten drei Runden mit einem Brawler steht unten, was sein Trick macht. Kommen mehrere Tipps zusammen, stehen sie nacheinander da */
function trickTip(k,always){
  const id='t_'+k,n=P.seen[id]||0;if(!always)P.seen[id]=n+1;
  if(always||n<3)fx.tips.unshift({text:(touchMode?'Türkiser Knopf: ':'Taste Q: ')+AC.TRICKS[k].tip,life:5,max:5});
  fx.tip=fx.tips.shift()||null;
}
const small=()=>Math.min(W,H)<500;
const endWait=r=>r.boss&&r.winTeam===0?2900:1600;   // den Zusammenbruch des Bosses darf man auskosten
/* Freier Platz im Bild (in Bildpunkten): Hier soll die eigene Figur bleiben, damit sie am Kartenrand nicht unter der Anzeige oben, den Daumen oder dem Super-Knopf verschwindet */
function freeBox(){
  const s=cam.scale,t=inset.t+60+66*s,u=34*s+(S.tipH||0);   // 66: so hoch reichen Name und Leben über die Figur. tipH: Steht unten ein Tipp, bleibt sie darüber, auch über zwei Zeilen
  if(!touchMode)return{l:130,r:W-150,t,b:H-u-20};
  return W>H?{l:inset.l+(W-inset.l-inset.r)*.25,r:W-inset.r-(W-inset.l-inset.r)*.27,t,b:H-inset.b-u-8}:{l:W*.17,r:W*.83,t,b:H-inset.b-195};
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
      const evs=v.events.splice(0);fx.process(evs,v,me,Audio);if(S.tut)tutStep(dt);
      const tc=v.tileChanges.splice(0);if(tc.length)renderer.tiles();
      if(S.kind==='host'){S.pendEv.push(...evs.filter(e=>e.k!=='over'));S.pendTC.push(...tc);hostNet(dt);}
      me.respawnIn=me.respawnAt?me.respawnAt-v.time:0;
      if(v.over&&!S.endAt){S.endAt=performance.now()+endWait(v.result);S.result=v.result;
        if(S.kind==='host'){hostNet(0,true);L.net.broadcast({t:'end',result:v.result});}}
    }
  }else{fx.hitstop=0;clientStep(dt);}
  fx.update(dt);
  if(!S)return;
  if(ui.hint&&fx.tip)fx.tip.life=fx.tip.max;   // Tipps warten, bis die Hilfe zur Steuerung weg ist (beides steht unten)
  if(fx.banner){ui.banner=fx.banner;fx.banner=null;}
  // Super bereit: einmal deutlich melden
  const rdy=me.alive&&me.sup>=1;
  if(rdy&&!S.supReady){fx.text(me.x,me.y-84-AC.hoch(me),'SUPER BEREIT!','#ffd23f',true,'st'+me.id);Audio.play('ready',.8);AC.vibrate(40);}
  S.supReady=rdy;
  // Trick wieder bereit: der Knopf hüpft kurz. Wer noch nie einen benutzt hat, sieht ihn leuchten
  const trk=me.alive&&!(me.trT>v.time);if(trk&&!S.trickReady&&!ui.noTrick){ui.trickT=performance.now()/1000;Audio.play('tready',.6);}S.trickReady=trk;
  if(!S.tut)ui.glow=!P.seen.trick&&trk&&v.time>3&&!v.over?'trick':null;
  if(trickTouch&&performance.now()-trickTouch.t0>130){trickTouch=null;doTrick();}   // Finger liegt still auf dem Knopf: nicht erst aufs Loslassen warten
  if(!S)return;
  // Schlussphase: Musik wird schneller (letzte 30 s, Edelstein-Countdown, letztes Duell im Showdown)
  Music.setIntensity(!v.over&&((v.teams&&v.timeLeft<30)||v.extra||v.countdown||(v.boss&&v.boss.ph>1)||(v.hold&&Math.max(...v.score)>=80)||(!v.teams&&v.units.filter(u=>u.alive).length<=2))?1:0);
  // Herzschlag bei wenig Leben
  if(me.alive&&me.hp<me.maxHp*.35&&!v.over){S.beatT=(S.beatT||0)-dt;if(S.beatT<=0){S.beatT=.85;Audio.play('beat',.7);}}else S.beatT=0;
  if(ui.banner){ui.banner.life-=dt;if(ui.banner.life<=0)ui.banner=null;}
  if(v.mode==='gems'&&v.countdown&&!S.cdShown){S.cdShown=true;const mine=v.countdown.team===me.team;ui.banner={text:mine?'Haltet durch!':'Achtung!',color:mine?'#5bd0ff':'#ff6b6b',life:1.5};}
  if(!v.countdown)S.cdShown=false;
  // Kamera blickt etwas in Zielrichtung voraus (Maus: Richtung Mauszeiger; Handy: nur bei längerem Zielen)
  const t=camTarget(),k=Math.min(1,dt*7);let lx=0,ly=0,bossFrei=false;S.tipH=(S.tipH||0)+((ui.hint||fx.tip?ui.tipH||28:0)-(S.tipH||0))*Math.min(1,dt*5);
  if(t===me&&me.alive&&!S.paused){
    if(!touchMode&&mouse.seen){lx=clamp((mouse.x-W/2)/cam.scale*.22,-170,170);ly=clamp((mouse.y-H/2)/cam.scale*.22,-120,120);}
    else if(sticks.aim&&performance.now()-sticks.aim.t0>250){const a=stickAim(sticks.aim,1);if(a.l>20){const r=Math.min(BR[me.type].range,650)*.28;lx=Math.cos(a.a)*r;ly=Math.sin(a.a)*r;}}}
  // Bosskampf: Die Kamera schaut zum Boss hin, damit man ihn und seine Warnflächen kommen sieht. Die eigene Figur bleibt dabei gut im Bild. Am Anfang zeigt sie, wie er aufwacht
  if(v.boss&&t===me){const B=v.boss,b=B.u,q=Math.min(1,dt*(B.st==='intro'?9:2.6)),wake=B.st==='intro'&&B.t<1.8,hh=H/2/cam.scale;if(b.alive||S.bx===undefined){S.bx=(S.bx??b.x)+(b.x-(S.bx??b.x))*q;S.by=(S.by??b.y)+(b.y-(S.by??b.y))*q;}
    // Platz bis zum Bildrand: oben liegt die Leiste mit seinem Leben, am Handy liegen an den Seiten die Daumen
    const mx=Math.max(0,touchMode?W*.2/cam.scale:W/2/cam.scale-190),up=Math.max(0,hh-(66+inset.t)/cam.scale-78),dn=Math.max(0,hh-(wake||small()?105:140)),f=wake?.8:.45;
    lx=clamp(lx*.5+(S.bx-me.x)*f,-mx,mx);ly=clamp(ly*.5+(S.by-me.y)*f,-dn,up);
    if(!wake)ly=Math.max(44-hh,Math.min(ly,S.by-me.y-84-(64+inset.t)/cam.scale+hh));   // steht er weiter oben, rückt sie nach, bis seine Krone unter der Leiste zu sehen ist. Die eigene Figur bleibt trotzdem im Bild (freeBox)
    // Höhe der Kamera: Beim Aufwachen passt er unter der Leiste ganz ins Bild, danach geht sie näher heran. Ist er weit weg, geht sie wieder höher, und zwar so hoch, dass beide zwischen die Leiste oben und den Tipp unten passen
    const dy=Math.abs(S.by-me.y),dx=Math.abs(S.bx-me.x),vh=wake?clamp((dy+205)/(1-(66+inset.t)/H)*Math.min(1,W/H),600,960):clamp(Math.max(Math.min(dy*1.05+250,720),(dy+128)/(1-(72+inset.t+inset.b+S.tipH)/H)*Math.min(1,W/H),(dx+64)/(touchMode?W>H?.74:.82:1-140/W)*Math.min(1,H/W)),540,860);
    S.vh??=vh;S.vh+=(vh-S.vh)*Math.min(1,dt*(wake?8:S.vh>705||vh>S.vh+40?2.4:1.2));bossFrei=b.alive&&!wake;}
  if(S.tut)ly=ly*.4-ui.tutH/2/cam.scale;   // Einführung: der Kasten oben verdeckt sonst die Puppen
  if(fx.gateJump){if(t===me){cam.x+=fx.gateJump[0];cam.y+=fx.gateJump[1];}fx.gateJump=null;}   // Mondtor: Die Kamera springt mit, statt über die ganze Karte zu sausen
  cam.x+=(t.x+lx-cam.x)*k;cam.y+=(t.y+ly-cam.y)*k;
  // Zoom: die lange Seite zeigt etwa 1000 (Team) bzw. 1150 (Showdown) Pixel der Welt. Auf sehr breiten Handys quer
  // wäre der Blick nach oben/unten sonst zu kurz, deshalb zeigt die kurze Seite immer mindestens 480 bzw. 520 Pixel (10–11 Kacheln)
  const wide=!v.teams||!!v.boss;   // Boss: weiter weg, damit man seine Warnflächen ganz sieht
  cam.scale=Math.min(Math.max(W,H)/(wide?1150:1000),Math.min(W,H)/(v.boss?S.vh||600:wide?520:480));
  // In der Torjagd darf die Kamera weiter über den Rand, damit die Tore nicht unter der Anzeige oben verschwinden
  const hw=W/2/cam.scale,hh=H/2/cam.scale,mw=v.MW*T,mh=v.MH*T,pad=T*.5,padY=v.mode==='ball'?T*2.2:pad;
  cam.x=mw+2*pad<=2*hw?mw/2:clamp(cam.x,hw-pad,mw-hw+pad);cam.y=mh+2*padY<=2*hh?mh/2:clamp(cam.y,hh-padY,mh-hh+padY);
  // Bosskampf: Auch König Groll bleibt ganz im Bild: unter der Leiste mit seinem Leben und neben Super- und Trick-Knopf, am Handy hochkant darüber. Passt nicht beides, geht die eigene Figur vor
  S.bf=(S.bf||0)+((bossFrei?1:0)-(S.bf||0))*Math.min(1,dt*4);
  if(S.bf>.02&&v.boss){const s=cam.scale,b=56*s+4,hoch=touchMode&&W<=H,put=(o,a,z)=>o+(clamp(o,a,z)-o)*S.bf,px=()=>(S.bx-cam.x)*s+W/2,py=()=>(S.by-cam.y)*s+H/2,B=superBtn,auf=q=>clamp(q/50+1,0,1);
    const quer=r=>{cam.x=put(cam.x,S.bx-(r-W/2)/s,S.bx-(inset.l+b-W/2)/s);},hoehe=u=>{cam.y=put(cam.y,S.by-(u-46*s-H/2)/s,S.by-(inset.t+64+84*s-H/2)/s);},rand=W-inset.r-b;
    if(hoch){quer(rand);const u=H-inset.b-180;hoehe(u+(B.y-B.r-4-u)*auf(px()+b-B.x+B.r));}
    else{hoehe(H-inset.b);quer(touchMode?rand+(B.x-B.r-b-rand)*auf(py()+40*s-B.y+B.r):W-150);}}
  // Am Rand der Karte schaut die Kamera so weit darüber hinaus, dass die Figur im freien Bereich bleibt. Im Hochformat macht sie auch einen Bogen um den Super-Knopf
  {const f=freeBox(),s=cam.scale;cam.y=clamp(cam.y,t.y-(f.b-H/2)/s,t.y-(f.t-H/2)/s);
    if(touchMode&&W<=H){const y=(t.y-cam.y)*s+H/2;f.r+=(superBtn.x-superBtn.r-26*s-6-f.r)*clamp((y-superBtn.y+140)/80,0,1);f.l+=(inset.l+68+30*s-f.l)*clamp((inset.t+175-y)/60,0,1);}   // oben links stehen Pause und Emotes
    cam.x=clamp(cam.x,t.x-(f.r-W/2)/s,t.x-(f.l-W/2)/s);}
  if(S.endAt&&performance.now()>=S.endAt){const r=S.result;S.endAt=null;showResult(r);}
}
function drawGame(time){
  const v=S.view;
  ui.touch=touchMode;ui.superTouch=superTouch;ui.cam=cam;ui.pauseH=56+inset.t+(W<=560?56:0);ui.insetB=inset.b;ui.insetT=inset.t;ui.insetL=inset.l;ui.insetR=inset.r;ui.leftW=inset.l+(W<=560?56:112);
  superBtn.x=W-inset.r-(touchMode?84:72);superBtn.y=H-inset.b-(touchMode?Math.min(205,H*.47):72);
  const nar=W<520;   // Hochformat: Kreise an den Rand, sonst liegen sie übereinander
  ui.moveHome={x:inset.l+(nar?80:110),y:H-inset.b-110};ui.aimHome={x:W-inset.r-(nar?80:210),y:H-inset.b-(nar?110:100)};
  if(nar&&touchMode){superBtn.x=W-inset.r-66;superBtn.y=H-inset.b-228;}
  // Trick-Knopf: Handy quer unten rechts, hochkant zwischen den Steuerkreisen (dort verdeckt er nichts Neues), am PC über dem Stern
  trickBtn.x=touchMode?nar?(W+inset.l-inset.r)/2:W-inset.r-60:superBtn.x;trickBtn.y=touchMode?H-inset.b-(nar?110:62):superBtn.y-110;trickBtn.r=touchMode&&nar?Math.min(30,W*.084):30;ui.textW=touchMode&&!nar?2*(trickBtn.x-trickBtn.r-10-W/2):W-24;
  if(S.kind!=='client')ui.wait='';
  ui.net=ui.hint?'':S.kind==='client'?(S.rtt?'Ping '+Math.round(S.rtt)+' ms':''):S.kind==='host'?'Gastgeber · Raum '+L.code:'';
  // Mehrspieler: kleine Positions-Korrekturen weich anzeigen (ox/oy klingen ab), ohne die Spielwelt zu verändern
  const soft=v.units.filter(u=>u.ox||u.oy).map(u=>[u,u.x,u.y]);for(const[u]of soft){u.x+=u.ox;u.y+=u.oy;}
  renderer.draw(v,S.me,fx,cam,currentAim(),time);
  renderer.drawHUD(v,S.me,fx,ui);drawEmoPanel(time);
  for(const[u,x,y]of soft){u.x=x;u.y=y;}
  if(ui.hint&&!(fx.ballHint>0)){const msg=touchMode?'Links: laufen · Rechts: zielen und loslassen · Stern: Super · Türkiser Knopf: Trick':'WASD: laufen · Maus: zielen · Klick: schießen · Leertaste: Super · Q: Trick · 1–8: Emotes';
    const life=Math.max(0,6-v.time),y=H-inset.b-(touchMode?24:30);if(life<=0)ui.hint=false;else{renderer.g.globalAlpha=Math.min(1,life);ui.tipH=28+y-renderer.hudFit(msg,W/2,y,touchMode?15:18,'#fff',4,ui.textW);renderer.g.globalAlpha=1;}}
}

/* ----- Offline ----- */
// Bots für eine Runde: Namen und Brawler kommen pro Runde nur einmal vor (taken/usedB werden zwischen den Teams geteilt)
function botPlayers(n,team,taken=[],usedB=[]){const out=[];const names=[...AC.BOT_NAMES].sort(()=>Math.random()-.5).filter(x=>!taken.includes(x));
  for(let i=0;i<n;i++){const name=names[i]||'Bot'+(taken.length+1);taken.push(name);
    let pool=AC.BRAWLER_KEYS.filter(k=>!usedB.includes(k));if(!pool.length)pool=AC.BRAWLER_KEYS;
    const brawler=pool[Math.floor(Math.random()*pool.length)];usedB.push(brawler);
    out.push({name,brawler,team,isBot:true,skin:AC.botSkin(brawler)});}return out;}
/* Ausgesuchte Welt oder Zufall (undefined), zur Weihnachtszeit öfter im Schnee */
const pickTheme=()=>P.world||(SEASON==='xmas'&&Math.random()<.4?'snow':undefined);
/* ev = Event des Tages, map = eigene Karte {c,n} mit mode = Modus dafür, test = Testrunde aus dem Baukasten (zählt nicht) */
function startOffline(opt={}){
  if(!isUnlocked(P.sel))P.sel='funke';
  const ev=opt.ev||null,map=opt.map||null,mode=ev?ev.mode:opt.mode||P.mode,rule=ev?ev.rule:opt.test?'':pullRule(P.rule,mode),lvl=botLvl(mode),me={name:P.name,brawler:P.sel,skin:mySkin(P.sel),rk:AC.rankOf(P,P.sel),lv:AC.levelOf(P,P.sel),team:0,pid:'me'};let players;
  const taken=[P.name],usedB=[P.sel];
  if(MODES[mode].coop)players=[me,...botPlayers(2,0,taken,usedB)];   // Bosskampf: alle in einem Team
  else if(MODES[mode].teams)players=[me,...botPlayers(2,0,taken,usedB),...botPlayers(3,1,taken,usedB)];
  else{players=[me,...botPlayers(5,0,taken,usedB)];players.forEach((p,i)=>p.team=i);}
  for(const p of players)if(p.isBot)p.lv=AC.botLevel(lvl,me.lv);
  const on=map||(ev||opt.theme?null:luckMap(mode)),w=new AC.World(mode,players,{lvl,theme:opt.theme||(ev?ev.theme:pickTheme()),special:!!P.special,rule,map:on&&on.c,mn:on&&on.n});
  beginGame(w,w.units.find(u=>u.pid==='me'),'offline',{ev,map:on,own:!!map,test:opt.test?1:0,...localActs(w)});
}
const localActs=w=>({fire(a,x,y){w.attack(this.me,a,x,y);},sup(a,x,y){w.superAtk(this.me,a,x,y);},trick(){return w.trick(this.me,w.trickDir(this.me));},emote(i){w.emote(this.me,i);}});

/* ----- Trainingsplatz ----- */
/* k = Brawler (auch gesperrte), skin = Skin-Nummer, tut = mit Einführung, next = kam über SPIELEN: Danach geht es gleich in diese Runde (wie bei startOffline) */
function startTraining(o={}){
  const k=o.k||P.sel,w=new AC.World('training',[{name:P.name,brawler:k,skin:o.skin??mySkin(k),rk:AC.rankOf(P,k),lv:AC.levelOf(P,k),team:0,pid:'me'}],{lvl:5,theme:o.theme||pickTheme()||'meadow'});
  beginGame(w,w.units[0],'offline',localActs(w));
  if(o.tut)tutStart(o.next);else{ui.banner={text:'TRAINING',sub:'Du testest '+BR[k].name,color:'#ffd23f',life:2};ui.hint=true;}
}
/* Zurück dorthin, wo man herkam. In der Brawler-Auswahl ist dann der zuletzt getestete Brawler offen */
function endTraining(){
  const k=S.me.type;if(S.tut){P.seen.tut=1;save();}S=null;tutHide();releaseWake();
  const t=navStack.pop()||'home';if(t==='brawlers'&&detailSel!==k){detailSel=k;skinView=null;}show(t,false);
}
function openSwap(){
  if(!S||S.view.mode!=='training'||S.tut||S.paused)return;S.paused=true;emoPanel(false);
  const box=$('swapGrid'),el=n=>document.createElement(n);box.textContent='';
  for(const k of AC.BRAWLER_KEYS){const b=el('button'),c=el('canvas'),n=el('span'),un=isUnlocked(k);c.width=c.height=132;c.className='pic';n.textContent=BR[k].name;b.append(c,n);
    if(!un){const l=el('small');l.innerHTML=LOCK;b.append(l);}
    b.className=k===S.me.type?'on':'';b.setAttribute('aria-label',BR[k].name+', '+BR[k].role+(un?'':', noch gesperrt, hier zum Testen frei'));
    b.onclick=()=>{S.view.swap(S.me,k,mySkin(k),AC.levelOf(P,k));S.me.rk=AC.rankOf(P,k);closeSwap();fx.tips=[];trickTip(k,true);ui.banner={text:BR[k].name.toUpperCase(),sub:BR[k].role,color:BR[k].light,life:1.6};};
    box.append(b);portrait(c,k,.6,false,mySkin(k));}
  $('swap').classList.add('on');
}
function closeSwap(){$('swap').classList.remove('on');if(S)S.paused=false;}
onTap($('swapBtn'),openSwap);$('swapClose').onclick=closeSwap;

/* ----- Einführung: vier Schritte auf dem Trainingsplatz ----- */
/* go = Schritt vorbereiten, at = Fortschritt 0 bis 1, glow = leuchtender Steuerkreis bzw. Stern */
const kb=(...k)=>k.map(x=>'<kbd>'+x+'</kbd>').join('');
const TUT=[
  {n:'Laufen',ok:'GUT!',glow:'move',pc:'Lauf mit '+kb('W','A','S','D')+' in den gelben Kreis.',hand:'Zieh mit dem <b>linken Daumen</b> und lauf in den gelben Kreis.',
    go(v){v.guide={x:9.5*T,y:13.5*T,r:56};},at:(v,me)=>me.alive&&dist(me.x,me.y,v.guide.x,v.guide.y)<50?1:0},
  {n:'Schießen',ok:'VOLLTREFFER!',glow:'aim',pc:'Ziel mit der <b>Maus</b> und <b>klick</b>. Besieg die Puppe!',hand:'<b>Tipp rechts</b>, dann schießt du auf den Nächsten. Oder zieh zum Zielen und lass los. Besieg die Puppe!',
    go(v,me,s){const d=v.units[1];d.hp=d.maxHp;v.guide={u:d};s.n=d.deaths;},at:(v,me,s)=>{const d=v.units[1];return d.deaths>s.n?1:(1-d.hp/d.maxHp)*.95;}},
  {n:'Super',ok:'STARK!',glow:'super',pc:'Treffer laden deinen Super auf. Jetzt ist er voll: Drück die '+kb('Leertaste')+'!',hand:'Treffer laden deinen Super auf. Jetzt ist er voll: <b>Tipp auf den Stern!</b>',
    go(v,me,s){me.sup=1;s.n=me.supN;},at:(v,me,s)=>me.supN>s.n?1:0},
  {n:'Trick',ok:'KLASSE!',glow:'trick',pc:k=>trickSays(k)+' Drück '+kb('Q')+'!',hand:k=>trickSays(k)+' <b>Tipp auf den türkisen Knopf!</b>',
    go(v,me,s){me.trT=0;s.n=me.trN;this.at(v,me,s);},at(v,me,s){if(me.trN>s.n)return 1;if(me.type==='funke')me.ammo=0;return 0;}}
];
/* Funke hat in der Einführung keine Schüsse mehr, damit man sieht, was der Trick bringt */
const trickSays=k=>(k==='funke'?'Keine Schüsse mehr? ':'')+'Jeder Brawler hat einen Trick: '+BR[k].name+' '+AC.TRICKS[k].txt+'.';
function tutStart(next){
  fx.tip=null;fx.tips=[];S.next=next;S.tut={i:-1,wait:1.5,n:0};ui.tut=true;ui.tutH=0;ui.hint=false;document.body.classList.add('tutor');
  ui.banner={text:'WILLKOMMEN!',sub:'Vier kurze Schritte, dann geht es los',color:'#ffd23f',life:1.9};
}
function tutText(){
  const s=S.tut,d=TUT[s.i],b=$('tut');s.hand=touchMode;$('tutN').textContent=(s.i+1)+' von '+TUT.length+' · '+d.n;const x=touchMode?d.hand:d.pc;$('tutTxt').innerHTML=typeof x==='function'?x(S.me.type):x;b.hidden=false;b.classList.remove('ok');ui.tutH=b.offsetHeight+8;
}
function tutStep(dt){
  const s=S.tut,v=S.view,me=S.me;if(s.i<2)me.sup=0;ui.noTrick=s.i<3;   // Super erst im dritten Schritt, der Trick im vierten
  if(s.wait>0){s.wait-=dt;if(s.wait>0)return;
    if(++s.i>=TUT.length){tutDone();return;}
    TUT[s.i].go(v,me,s);ui.glow=TUT[s.i].glow;$('tutBar').style.width='0';tutText();return;}
  if(s.hand!==touchMode)tutText();
  const d=TUT[s.i],p=d.at(v,me,s);$('tutBar').style.width=p*100+'%';if(p<1)return;
  s.wait=s.i>1?1.7:1.1;v.guide=null;ui.glow=null;$('tut').classList.add('ok');Audio.play('task');AC.vibrate(40);ui.banner={text:d.ok,color:'#8dffa0',life:1};
}
function tutHide(){ui.tut=ui.noTrick=false;ui.glow=null;$('tut').hidden=true;document.body.classList.remove('tutor');if(S){S.view.guide=null;S.tut=null;}}
function tutDone(){
  const got=!P.seen.tutWin;tutHide();P.seen.tut=P.seen.controls=P.seen.tutWin=1;if(got){P.coins+=AC.COINS.tut;AC.addChest(P,'silber');}save();S.paused=true;
  $('doneTxt').innerHTML=(got?'Dafür bekommst du <b>'+AC.COINS.tut+'</b> '+COIN+' und eine <b>Silbertruhe</b>, sie wartet im Menü. ':'')+'Noch zwei Tipps: Im <b>Busch</b> sehen dich die Gegner nicht. Rote <b>Pilze</b> heilen dich.';
  $('doneGo').textContent=P.games?'RUNDE SPIELEN':'ERSTE RUNDE SPIELEN';$('done').classList.add('on');Audio.play(got?'gift':'win');
}
$('doneGo').onclick=()=>{$('done').classList.remove('on');const o=S&&S.next||{};S=null;startOffline(o);};
$('doneStay').onclick=()=>{$('done').classList.remove('on');if(S)S.paused=false;};
onTap($('tutSkip'),()=>{if(!S||!S.tut)return;const o=S.next;P.seen.tut=1;save();tutHide();if(o){S=null;startOffline(o);}else ui.hint=true;});

/* ----- Pause ----- */
$('pauseBtn').onclick=()=>openPause();
function openPause(){if(!S)return;
  $('pauseInfo').textContent=S.kind==='offline'?'Das Spiel ist angehalten.'+(S.view.mode==='training'?'':S.view.boss?' König Groll kämpft auf Stufe '+S.view.lvl+'.':' Die Bots spielen auf Stufe '+S.view.lvl+', passend zu deinen Trophäen.'):'Im Mehrspielermodus läuft das Spiel weiter.';
  const ru=AC.RULES[S.view.rule];$('pauseRule').hidden=!ru;if(ru)$('pauseRule').innerHTML='<b>'+ru.name+':</b> '+ru.txt;
  const tr=S.view.mode==='training';$('pauseTut').hidden=!tr||!!S.tut;
  $('quit').textContent=tr?'TRAINING BEENDEN':S.test?'ZURÜCK ZUM BAUEN':S.kind==='offline'?'AUFGEBEN':S.kind==='host'&&!heir()?'RAUM SCHLIESSEN':'RAUM VERLASSEN';
  if(S.kind==='offline')S.paused=true;$('pause').classList.add('on');Music.duck(true);}
$('resume').onclick=()=>{$('pause').classList.remove('on');if(S)S.paused=false;Music.duck(false);};
$('pauseTut').onclick=()=>{$('pause').classList.remove('on');Music.duck(false);if(S)startTraining({k:S.me.type,skin:S.me.skin,tut:1});};
$('quit').onclick=async()=>{$('pause').classList.remove('on');if(!S)return;const s0=S;
  if(S.view.mode==='training'){endTraining();return;}
  if(S.test){endTest();return;}
  if(S.kind==='offline'){const v=S.view,me=S.me;let d;
    if(v.mode==='showdown'){const rank=me.alive?v.units.filter(u=>u.alive).length:me.rank||6;d=AC.SD_TROPHIES[clamp(rank,1,6)-1];}else d=v.boss?AC.bossTrophies(false):AC.TEAM_TROPHIES.loss;
    // Sicherheitsfrage, weil Aufgeben Trophäen kostet (das Spiel bleibt solange angehalten)
    if(d<0&&P.trophies>0&&!(await confirmBox('Wirklich aufgeben?\nDu verlierst dann '+Math.min(-d,P.trophies)+' Trophäen.'))){if(S===s0)openPause();return;}
    if(S!==s0)return;
    P.st.run=0;   // Aufgeben beendet die Siegesserie
    if(d<0){const t0=P.trophies;applyTrophies(me.type,d);toast(P.trophies<t0?'Aufgegeben: '+(P.trophies-t0)+' Trophäen':'Aufgegeben');}
    S=null;releaseWake();show('home',false);navStack.length=0;}
  else if(S.kind==='host'){const h=heir();if(await confirmBox(h?'Raum verlassen?\nDie Runde endet dann für alle. Als Gastgeber macht '+h.name+' weiter.':'Raum schließen?\nDas Spiel endet dann für alle.'))exitRoom();else if(S===s0)openPause();}
  else leaveRoom();};

/* ================= Ergebnis ================= */
const mmss=s=>Math.floor(s/60)+':'+String(Math.round(s)%60).padStart(2,'0');
function applyTrophies(type,d){P.trophies=Math.max(0,P.trophies+d);P.bt[type]=Math.max(0,(P.bt[type]||0)+d);save();}
let evAgain=null,mapAgain=null;   // Die letzte Runde war das Tages-Event oder auf einer eigenen Karte: NOCHMAL spielt dasselbe noch einmal
function showResult(res){
  if(S.test){const w=res.winTeam;endTest(w===-1?'Testrunde vorbei: unentschieden.':w===S.me.team?'Testrunde gewonnen! Sie zählt nicht, macht aber Spaß.':'Testrunde verloren. Macht nichts, sie zählt nicht.');return;}
  const meId=S.me.id,kind=S.kind,me=res.units.find(u=>u.id===meId)||{team:0,rank:6,type:S.me.type},lvl=res.boss?res.boss.lvl:kind==='client'?L&&L.lvl||1:S.view.lvl;
  // Leichtere Bots als die eigene Stufe: weniger Trophäen und Schlüssel. Ohne Bots und gegen den Boss zählt alles voll
  const easy=res.boss||!res.units.some(u=>u.isBot)?1:AC.easyK(lvl,autoLvl());
  let title,d,win=false,sub=MODES[res.mode].name;
  if(res.mode==='showdown'){const rank=clamp(me.rank||1,1,6);d=AC.SD_TROPHIES[rank-1];win=rank===1;title=win?'SIEG!':'PLATZ #'+rank;sub+=' · '+res.units.length+' Brawler';}
  else if(res.boss){const b=res.boss;win=res.winTeam===0;title=win?'BOSS BESIEGT!':'NIEDERLAGE';d=AC.bossTrophies(win,b.lvl);sub+=' · Stufe\u00a0'+b.lvl+' · '+(win?'in\u00a0'+mmss(b.sec):'Groll hatte noch '+b.hp+'\u00a0%');}
  else{if(res.winTeam===-1){title='UNENTSCHIEDEN';d=AC.TEAM_TROPHIES.draw;}else if(res.winTeam===me.team){title='SIEG!';win=true;d=AC.TEAM_TROPHIES.win;}else{title='NIEDERLAGE';d=AC.TEAM_TROPHIES.loss;}}
  if(AC.isRule(res.rule))sub+=' · '+ruleName(res.rule);else if(S.map)sub+=' · '+S.map.n;
  P.games++;if(win)P.wins++;P.news=0;if(d>0)d=Math.max(1,Math.round(d*easy));
  const t0=P.trophies;applyTrophies(me.type,d);d=P.trophies-t0;   // echte Änderung (unter 0 kann man nicht fallen)
  $('rSub').textContent=sub;$('rTitle').textContent=title;$('rTitle').style.setProperty('--n',title.length);$('rTitle').style.color=win?'#ffd23f':title==='UNENTSCHIEDEN'?'#fff':'#ff8a8a';
  const mvp=AC.mvpOf(res);
  // Münzen für die Runde und Fortschritt bei den Tagesaufgaben
  const friends=kind!=='offline'&&res.units.some(u=>u.id!==meId&&!u.isBot),coins=AC.coinsFor(res,me,lvl,friends);
  const day=AC.playedRound(P,{res,me,win,best:!!mvp&&mvp.id===meId,keys:AC.keysFor(res,me,friends,easy)});P.coins+=coins+day.coins;const rank=AC.recordRound(P,{res,me,win,best:!!mvp&&mvp.id===meId,lvl}),rec=res.boss&&win?AC.bossWin(P,res.boss):null,leichter=res.boss&&kind==='offline'&&!win&&P.bf<4&&P.bf%2===1&&bossLvl()>1;if(res.boss&&kind==='offline')P.bf=win?0:Math.min(4,P.bf+1);
  // Schlüssel, Truhen und neue Brawler
  const evDay=S.evDay,isEv=AC.isEvent(res.mode,res.rule,evDay),evNew=AC.eventWin(P,res,me,evDay);evAgain=S.ev||null;mapAgain=S.own&&kind==='offline'?{map:S.map,mode:res.mode}:null;
  const got=AC.roundGifts(P,{res,me,friends,easy,all:day.all,rank,boss:rec,ev:evNew}),nc=got.chests.length;heroQ.push(...got.neu);save();
  keepSafe();if(friends)roundTogether(res,me);
  $('rDelta').innerHTML='<span style="color:'+(d>0?'#8dffa0':d<0?'#ff8a8a':'#fff')+'">'+(d>0?'+':'')+d+' '+CUP+'</span> · <span class="co">+'+coins+' '+COIN+'</span>'+(got.keys?' · <span class="ke">+'+got.keys+' '+KEYS+'</span>':'')+'<small><i>gesamt </i>'+P.trophies+' '+CUP+' · '+num(P.coins)+' '+COIN+' · '+(P.keys|0)+' / '+AC.KEYS.chest+' '+KEYS+(easy<1?' · leichte Bots: '+pct(easy):'')+'</small>';
  const rt=$('rTasks');rt.textContent='';rt.append(rankRow(me.type,rank));for(const t of day.list)if(t.moved)rt.append(taskRow(t));
  if(day.all){const a=document.createElement('span');a.className='task done fresh';a.innerHTML='<span>Alle drei Tagesaufgaben geschafft!</span><span class="tv">+'+AC.COINS.allTasks+' '+COIN+' und Truhe</span>';rt.append(a);}
  setTimeout(()=>Audio.play(day.coins?'task':'coin'),win?1150:900);
  $('rUnlock').textContent=(evNew?'Event geschafft! ':isEv&&!AC.eventDone(P,evDay)?'Event noch offen! ':'')+(rec&&rec.first?'Stufe '+res.boss.lvl+' zum ersten Mal besiegt: +'+rec.coins+' Münzen! ':rec&&rec.fast?'Neue Bestzeit auf Stufe '+res.boss.lvl+' (vorher '+mmss(rec.old)+')! ':'')+(nc?nc>1?nc+' neue Truhen! ':'Neu: '+AC.CHESTS[got.chests[0].kind].name+'! ':'')+(leichter?'Groll wird für dich eine Stufe leichter. ':'')+(mvp&&mvp.id===meId?'⭐ Bester Spieler!':'');
  const tb=$('rTable');tb.textContent='';
  const isBall=res.mode==='ball',isZone=res.mode==='zone';
  const hr=document.createElement('tr');for(const h of res.boss?['Name','Brawler','Schaden','Gerettet','Tode']:[res.mode==='showdown'?'Platz':'Team','Name','Brawler',...(isBall?['Tore']:isZone?['Zone']:[]),'Besiegt','Tode',...(isBall||isZone?[]:['Schaden'])])hr.append(Object.assign(document.createElement('th'),{textContent:h,className:h==='Team'?'tm':''}));tb.append(hr);
  const rows=res.units.slice().sort(res.boss?(a,b)=>b.dmg-a.dmg:res.mode==='showdown'?(a,b)=>(a.rank||1)-(b.rank||1):(a,b)=>(a.team!==me.team)-(b.team!==me.team)||(b.goals||0)-(a.goals||0)||b.kills-a.kills);   // eigenes Team zuerst
  for(const u of rows){const tr=document.createElement('tr');if(u.id===meId)tr.className='me';
    const c0=document.createElement('td');if(res.mode==='showdown')c0.textContent=u.live?'lebt':'#'+(u.rank||1);else{c0.textContent=u.team===me.team?'Dein Team':'Gegner';c0.className=u.team===me.team?'t0':'t1';}
    if(!res.boss)tr.append(c0);const nm=u.name.replace(/ \(Bot\)$/,'')+(u.isBot?' (Bot)':'')+(u===mvp?' ⭐':'');
    for(const v of res.boss?[nm,BR[u.type].name,num(u.dmg),u.rev||0,u.deaths]:[nm,BR[u.type].name,...(isBall?[u.goals||0]:isZone?[(u.hold||0)+' s']:[]),u.kills,u.deaths,...(isBall||isZone?[]:[num(u.dmg)])])tr.append(Object.assign(document.createElement('td'),{textContent:v}));tb.append(tr);}
  // Zufall: Der nächste Modus steht gleich fest und auf dem Knopf
  const mix=kind==='offline'?P.mix&&!evAgain&&!mapAgain:kind==='host'&&L.mix;if(mix){const k=nextMode(res.mode);if(kind==='host'){L.mode=k;reteam();}else P.mode=k;save();}
  $('rAgain').replaceChildren(...mix?['WEITER',elm('small','',MODES[kind==='host'?L.mode:P.mode].name)]:['NOCHMAL']);
  $('rAgain').style.display=kind==='client'?'none':'';   // im Raum startet der Gastgeber gleich die nächste Runde
  $('rNext').textContent=kind==='offline'?'MENÜ':kind==='host'?'LOBBY':'ZUR LOBBY';
  if(kind==='host')tallyRound(res);renderRoomScore();
  // Fanfare frei stehen lassen, danach wieder die Menü-Musik
  Music.stop(.4);Audio.play(win?'win':'lose');setTimeout(()=>{if(!S&&screen==='result')Music.play('menu');},2800);
  resultAnim={type:me.type,skin:S.me.skin,win,sad:!win&&d<0};menuT=nyShow=nyCheer=cheerEnd=giftT=0;wfw.up=[];wfw.dots=[];wfw.loud=7;skyOn('winCv');
  S=null;if(!L)releaseWake();show('result',false);resChest();if(kind==='host')broadcastLobby();
  clearTimeout(rankT);rankNews=rank.to>rank.from?rank:null;if(rankNews||heroQ.length||cupNews)rankT=setTimeout(()=>{if(screen==='result'&&!document.querySelector('.modal.on'))afterRank();},1500);
  if(L)setTimeout(()=>{if(L&&!S)lobbyPick(P.sel);},800);   // den neuen Rang sehen auch die Freunde im Raum, und die Bots richten sich nach allen
}
/* Den Browser bitten, den Spielstand nicht zu löschen, wenn auf dem Gerät der Platz knapp wird. Firefox würde dafür nachfragen, dort also nicht */
let keepAsked=false;
function keepSafe(){if(keepAsked||window.Capacitor||/firefox/i.test(navigator.userAgent))return;keepAsked=true;try{navigator.storage.persist().catch(()=>{});}catch(e){}}
/* Warten Truhen, steht die beste neben den Knöpfen und lässt sich gleich hier öffnen */
function resChest(){const b=$('rChest'),k=bestChest();b.hidden=!k;if(!k)return;AC.chestPic(b.firstChild,k);b.lastChild.textContent=P.chests.length;b.setAttribute('aria-label',plural(P.chests.length,'Truhe','Truhen')+' öffnen');}
$('rChest').onclick=()=>afterRank(()=>openBox());
const leaveResult=()=>{if(L){if(L.net.isHost)broadcastLobby();show('lobby',false);renderLobby();}else{show('home',false);navStack.length=0;}};
$('rAgain').onclick=()=>afterRank(()=>{if(!L)startOffline(mapAgain||{ev:evAgain});else if(L.net.isHost&&!startBlock())hostStart();else leaveResult();});
$('rNext').onclick=()=>afterRank(leaveResult);

/* ================= Multiplayer ================= */
let L=null;
/* Siege im Raum zählen (nur der Gastgeber). tally merkt sich je Gerät (tok) Siege w und Runden n, damit nach einem Verbindungsabbruch nichts weg ist.
   L.weg = wer während dieser Runde gegangen ist. Riss die Leitung erst nach dem Abpfiff, zählt die Runde noch ganz normal. Vorher spielt ein Bot für ihn zu Ende: kein Punkt, aber im Turnier trotzdem ein Platz auf dem Podest */
const tallyKey=p=>p.host?'host':'t'+p.tok;
function tallyRound(res){
  const wer={},da=new Map(L.players.map(p=>[tallyKey(p),p]));for(const u of S.view.units)wer[u.id]=u.pid==='host'?'host':'t'+u.tok;
  for(const p of L.weg)if(!da.has(tallyKey(p))&&!L.ban.has(p.tok))da.set(tallyKey(p),p);
  const alle=res.units.filter(u=>u.pid&&da.has(wer[u.id])),cup=L.cup&&!res.boss,pts=cup?AC.cupPoints(res,alle.map(u=>u.pid)):[];
  for(const u of alle){if(u.isBot)continue;const k=wer[u.id],p=da.get(k),t=L.tally[k]=L.tally[k]||{w:0,n:0};t.n++;if(AC.wonRound(res,u))t.w++;
    if(cup){t.cn=(t.cn|0)+1;t.c=(t.c|0)+(pts.includes(u.pid)?1:0);}p.w=t.w;p.n=t.n;p.c=t.c|0;p.cn=t.cn|0;}
  if(cup)cupRound([...da.values()]);
}
/* ----- Turnier im Raum -----
   Wer zuerst L.cup Siege hat, gewinnt (Regeln: AC.CUP in rewards.js). Im Buch des Gastgebers (L.tally) stehen dafür c = Siege und cn = Runden im laufenden Turnier, L.cupId ist seine Kennung.
   L.cupF: Die Teams bleiben fest, sonst werden sie nach jeder Runde neu gemischt. L.pod = Endstand des letzten Turniers, bis die nächste Runde beginnt: Er geht mit der Lobby-Nachricht an alle, so sieht ihn auch, wer kurz weg war.
   Im Bosskampf spielen alle zusammen, dort ruht das Turnier */
const cupOn=()=>!!L&&!!L.cup&&!MODES[L.mode].coop;
const newCup=()=>{L.cupId=AC.newId();for(const t of[...Object.values(L.tally),...L.players])t.c=t.cn=0;};
/* Ziel ändern oder ausschalten. Aus und wieder an heißt: von vorn. Sonst bleibt der Stand, außer einer hätte das neue Ziel schon erreicht */
function setCup(v){const war=L.cup;L.cup=AC.cupGoal(v);L.pod=null;if(!war||!L.cup||L.players.some(p=>(p.c|0)>=L.cup))newCup();reteam();}
/* Fenster „Turnier“: Der Gastgeber stellt es ein, alle anderen sehen darin, wie es steht und worum es geht */
function openCup(){if(!L||!L.myPid)return;P.seen.cup=1;save();$('cup').classList.add('on');renderCup();if(screen==='lobby')renderLobby();}
function renderCup(){
  if(!L||!L.myPid){$('cup').classList.remove('on');return;}const host=L.net.isHost,M=MODES[L.mode],seg=(id,v,f)=>{for(const b of $(id).children){const on=+b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.onclick=()=>{f(+b.dataset.v);broadcastLobby();renderCup();};}};
  $('cuG').hidden=!host;$('cuT').hidden=!host||!L.cup||!M.teams||!!M.coop;seg('cuGoal',L.cup,setCup);seg('cuTm',L.cupF,v=>{L.cupF=v;});
  $('cuTxt').textContent=!L.cup?'Spielt um den Pokal: Wer zuerst genug Runden gewonnen hat, steht oben auf dem Podest.':'Wer zuerst '+L.cup+' Siege hat, bekommt den Pokal. '+(M.coop?'Im Bosskampf spielt ihr zusammen, dort ruht das Turnier.':!M.teams?'Im Showdown zählt, wer von euch am weitesten kommt.':L.cupF?'Die Teams bleiben, das Siegerteam steht gemeinsam oben.':'Die Teams werden nach jeder Runde neu gemischt.');
  const l=AC.cupPlaces(L.players.map(p=>({n:p.name,b:BR[p.brawler]?p.brawler:'funke',s:AC.validSkin(p.brawler,p.skin),c:p.c|0,me:p.pid===L.myPid})));$('cuList').hidden=!L.cup;if(L.cup)cupList($('cuList'),l,l.findIndex(x=>x.me));
}
$('lCup').onclick=openCup;$('cuOk').onclick=()=>$('cup').classList.remove('on');
function cupMix(){if(!L.cup||L.cupF||L.players.length<2)return;const t=AC.cupTeams(L.players.map(p=>p.c|0));L.players.forEach((p,i)=>p.team=t[i]);}
function cupRound(alle){
  const l=alle.filter(p=>p.cn);
  if(l.length>1&&l.some(p=>p.c>=L.cup)){const o=L.pod={id:L.cupId,g:L.cup,n:Math.max(...l.map(p=>p.cn)),l:AC.cupPlaces(l.map(p=>({k:tallyKey(p),n:p.name,b:p.brawler,s:p.skin|0,c:p.c})))};newCup();podGot(o,o.l.findIndex(x=>x.k==='host'));}
  cupMix();
}
/* Was der Gastgeber über das Ende eines Turniers schickt, ordentlich gemacht */
const okPod=o=>{if(!o||typeof o!=='object'||!/^\w{1,24}$/.test(o.id)||!AC.cupGoal(o.g)||!Array.isArray(o.l)||!o.l.length)return null;
  return{id:o.id,g:o.g,n:Math.max(1,o.n|0),l:AC.cupPlaces(o.l.slice(0,6).map((x,i)=>{const b=BR[x&&x.b]?x.b:'funke';return{i,n:cleanName(x&&x.n),b,s:AC.validSkin(b,x&&x.s),c:Math.min(o.g,Math.max(0,x&&x.c|0)||0)};}))};};
/* Wie steht es im Turnier? Ein Satz für die Lobby und den Anfang der Runde */
function cupLine(){
  const l=L.players.filter(p=>p.c>0).sort((a,b)=>b.c-a.c),wer=l=>listOf(l.map(p=>p.pid===L.myPid?'dir':p.name)),nah=l.filter(p=>p.c===L.cup-1);
  if(nah.length)return'Turnier: '+wer(nah).replace(/^dir/,'Dir')+(nah.length>1?' fehlt je':' fehlt')+' noch ein Sieg.';
  return l.length?'Turnier bis '+L.cup+' Siege: '+(l.length>1&&l[1].c===l[0].c?'Vorn ist es knapp.':l[0].pid===L.myPid?'Du liegst vorn.':l[0].name+' liegt vorn.'):'Turnier: Wer zuerst '+L.cup+' Siege hat, bekommt den Pokal.';
}
const roomPlayed=()=>!!L&&L.players.length>1&&L.players.some(p=>p.n>0);
const trophy=()=>{const s=elm('span','rw');s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-tro"/></svg>';return s;};
/* Ergebnis: Stand im Raum, die besten drei und man selbst */
function renderRoomScore(){
  const box=$('rRoom');box.textContent='';box.hidden=!roomPlayed();if(box.hidden)return;
  if(L.pod){const w=L.pod.l.filter(x=>x.p===1).map(x=>x.n);box.append(trophy(),elm('b','me',listOf(w)),elm('span','',(w.length>1?' gewinnen':' gewinnt')+' das Turnier!'));return;}
  if(L.cup&&L.players.some(p=>p.cn>0)){const l=L.players.slice().sort((a,b)=>(b.c|0)-(a.c|0)),top=l.filter((p,i)=>i<3||p.pid===L.myPid);box.append(trophy(),elm('span','','Turnier bis '+L.cup+': '));
    top.forEach((p,i)=>box.append(elm('b',p.pid===L.myPid?'me':'',p.name+' '+(p.c|0)),i<top.length-1?' · ':''));return;}
  const l=L.players.slice().sort((a,b)=>(b.w|0)-(a.w|0)),top=l.filter((p,i)=>i<3||p.pid===L.myPid);box.append(trophy(),elm('span','','Siege im Raum: '));
  top.forEach((p,i)=>box.append(elm('b',p.pid===L.myPid?'me':'',p.name+' '+(p.w|0)),i<top.length-1?' · ':''));
}
/* Was macht jemand gerade? 'b' = sucht einen Brawler aus, 'r' = sieht sich noch das Ergebnis an. Steht bei den anderen in der Lobby, damit niemand zu früh startet */
function sayAt(){const a=screen==='brawlers'?'b':screen==='result'?'r':'';if(a===(L.at||''))return;L.at=a;if(L.net.isHost){L.players[0].at=a;broadcastLobby();}else if(L.myPid)L.net.send('host',{t:'at',a});}
/* Warum kann es gerade nicht losgehen? (Ohne Bots braucht es genug echte Spieler) */
function startBlock(){
  const M=MODES[L.mode];if(L.fill&&!L.cup||M.coop)return'';if(L.players.length<2)return L.cup?'Für ein Turnier braucht ihr mindestens zwei Spieler.':'Ohne Bots braucht ihr mindestens zwei Spieler.';
  return M.teams&&[0,1].some(t=>!L.players.some(p=>p.team===t))?(L.cup?'Im Turnier':'Ohne Bots')+' braucht jedes Team mindestens einen von euch.':'';
}
/* ----- Lobby: die Bühne -----
   Sechs feste Plätze (#plist): Blau gegen Rot, im Showdown und gegen den Boss alle nebeneinander. Jeder Platz behält sein Feld, neu gesetzt wird nur, was sich geändert hat.
   lobbyStep bewegt die Figuren. Je Bild sind nur so viele an der Reihe, wie das Gerät in ein paar Millisekunden schafft */
const seats=[],bubs=new Map(),CHEERS=2.2;let seatN=0,lobEmo=0;   // bubs: pid -> {i, t} = letzte Sprechblase · CHEERS so lange jubelt, wer gerade gekommen ist (zwei Sprünge)
const CROWN='<svg class="kro" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5l4.6 3.6L12 4l4.4 7.1L21 7.5 19.2 18H4.8z" fill="#ffd23f" stroke="#120a33" stroke-width="2" stroke-linejoin="round"/></svg>';   // der Gastgeber
function seatEl(i){
  const el=elm('button','pl'),px=innerWidth>700&&innerHeight>500?420:300;el.type='button';   // px: so fein (und höchstens so groß) wird die Figur gezeichnet
  el.innerHTML='<span class="fw"><canvas class="lf" width="'+px+'" height="'+px+'" aria-hidden="true"></canvas><b class="plus" aria-hidden="true">+</b></span><span class="n"></span><span class="s"></span><span class="pe"></span><span class="pw"></span><span class="lb" aria-hidden="true" hidden><canvas width="136" height="112"></canvas></span>';
  const q=c=>el.querySelector(c),s={el,cv:q('.lf'),n:q('.n'),s:q('.s'),pe:q('.pe'),pw:q('.pw'),lb:q('.lb'),p:null,sig:'',t:i*1.7,cheer:0,dirty:true};
  el.onclick=()=>{const p=s.p;if(!L||!L.myPid)return;if(!p)openInvite();else if(p.pid===L.myPid)$('lBrawler').click();else openMate({pid:p.pid});};
  if(i<3)$('plist').insertBefore(el,$('lVs'));else $('plist').append(el);return seats[i]=s;
}
/* p = Spieler auf diesem Platz oder null · o: t Team (0 blau, 1 rot, 2 keins), bot = hier spielt sonst ein Bot, won = Siege anzeigen, best = meiste Siege */
function setSeat(i,p,o){
  const s=seats[i]||seatEl(i),me=!!p&&p.pid===L.myPid,sig=JSON.stringify([p,o,me,L.eq]),neu=!s.p||!p||s.p.pid!==p.pid;s.p=p;if(sig===s.sig)return;
  s.sig=sig;s.dirty=true;s.el.className='pl'+(p?'':' empty')+(o.t===1?' t1':o.t?' sd':'')+(me?' me':'');s.pe.textContent=s.pw.textContent='';if(neu)s.lb.hidden=true;
  if(!p){s.n.textContent='Freier Platz';s.s.textContent=o.bot?'Bot spielt mit':'';s.el.setAttribute('aria-label','Freier Platz'+(o.bot?', hier spielt ein Bot mit':'')+'. Freunde einladen');return;}
  const lv=AC.validLevel(p.lv),rk=AC.validRank(p.rk),w=p.w|0,busy=p.at&&!me?p.at==='b'?'wählt gerade':'beim Ergebnis':'',b=BR[p.brawler]||BR.funke;
  s.n.replaceChildren(elm('i','',p.name));if(!L.eq)s.n.append(lvCv(lv,20));s.s.textContent=busy||b.name;s.s.classList.toggle('busy',!!busy);
  if(p.host)s.pe.innerHTML=CROWN;if(rk&&!o.cup)s.pe.append(rankCv(rk,26));if(o.cup){const e=elm('span','cups');for(let i=0;i<o.cup;i++){const c=trophy();c.classList.toggle('top',i<(p.c|0));e.append(c);}s.pw.append(e);}else if(o.won){const e=trophy();e.append(String(w));e.classList.toggle('top',w===o.best);s.pw.append(e);}
  s.el.setAttribute('aria-label',[p.name+(me?' (du)':''),o.t===0?'Team Blau':o.t===1?'Team Rot':'',p.host?'Gastgeber':'',b.name,L.eq?'':'Level '+lv,rk?AC.RANKS[rk].name:'',o.cup?(p.c|0)+' von '+o.cup+' Siegen im Turnier':o.won?plural(w,'Sieg','Siege')+' in diesem Raum':'',busy].filter(Boolean).join(', ')+(me?'. Brawler wechseln':'. Mehr anzeigen'));
}
function renderLobby(){
  if(!L)return;const host=L.net.isHost,m=L.mode;
  $('lCode').textContent=L.code;$('lModeName').textContent=MODES[m].name;const lr=AC.ruleFits(m)?L.rule:'';modeIcon($('lModeIcon'),m,L.mix,lr);
  $('lStart').style.display=host?'':'none';$('lTeam').style.display=MODES[m].teams&&!MODES[m].coop?'':'none';$('lMix').hidden=!(host&&MODES[m].teams&&!MODES[m].coop&&L.players.length>2);
  const ps=L.players.slice(),coop=MODES[m].coop,teams=MODES[m].teams&&!coop;   // coop (Bosskampf): ein Team mit bis zu sechs Freunden, Bots füllen nur auf drei auf
  const fill=L.fill!==0,th=host?P.world:L.th,cnt=t=>ps.filter(p=>p.team===t).length,played=roomPlayed(),best=Math.max(1,...ps.map(p=>p.w|0));
  {const b=$('lCup'),n=L.cup;b.hidden=!host&&!n;b.classList.toggle('on',!!n);$('lCupT').textContent=!n?'Turnier':coop?'Turnier ruht':'Bis '+n+' Siege';b.setAttribute('aria-label',n?'Turnier bis '+n+' Siege'+(coop?', ruht im Bosskampf':'')+'. Stand ansehen':'Turnier einstellen');$('lCupNew').hidden=!!P.seen.cup||!host||ps.length<2;}if(isOn('cup'))renderCup();
  $('lModeShort').textContent=[L.mix?AC.MIX.name:'',lr?ruleName(lr):'',teams&&!fill?cnt(0)+' gegen '+cnt(1):MODES[m].short,(coop?'Stufe ':fill?'Bots Stufe ':'ohne Bots')+(coop||fill?host?botLvl(m):L.lvl||'?':''),L.eq?'alle gleich stark':'',...roomMap()?[]:[th?worldName(th):'',coop||(host?P.special:L.sp!==0)?'':'ohne Extras']].filter(Boolean).join(' · ');lobbyMap(host);$('lChg').hidden=!host;$('lMode').disabled=!host;
  const free=t=>({empty:1,team:t}),ordered=coop?[...ps,...Array.from({length:Math.max(0,6-ps.length)},(_,i)=>({empty:1,free:ps.length+i>2}))]:teams?[0,1].flatMap(t=>{const a=ps.filter(p=>p.team===t);while(a.length<3)a.push(free(t));return a;}):[...ps,...Array(Math.max(0,6-ps.length)).fill(free(2))];
  $('plist').className='plist'+(coop?' boss':teams?' teams':'');
  const da=L.da;L.da=new Set(ps.map(p=>p.pid));let neu=0;
  for(let i=0;i<6;i++){const o=ordered[i],p=o.empty?null:o;setSeat(i,p,{t:teams?(p?p.team===1?1:0:o.team):coop?0:2,bot:!p&&fill&&!o.free,won:!!p&&played,best,cup:p&&cupOn()?L.cup:0});
    if(p&&(da?!da.has(p.pid):p.pid===L.myPid)){seats[i].cheer=CHEERS;seats[i].t=0;if(da)neu++;}}   // wer dazukommt, jubelt kurz
  if(neu&&screen==='lobby')Audio.play('emote',.9);
  const humans=L.players.length,why=host?startBlock():'';$('lStart').disabled=!!why;$('inviteBtn').classList.toggle('lone',humans<2);
  $('lStatus').textContent=why||(host?(humans<2?'Lade Freunde ein, oder fang mit Bots an.':coop?'Je mehr ihr seid, desto stärker wird der Boss.':cupOn()?cupLine():humans+' Spieler im Raum.'+(humans>5?'':fill?' Freie Plätze bekommen Bots.':' Es spielen nur echte Spieler.')):L.run?'Die Runde läuft gerade noch. Beim nächsten Spiel bist du dabei.':cupOn()?cupLine()+' Gleich geht es los.':'Warte, bis der Gastgeber startet …');
  if(isOn('invite'))renderInvite();if(mate&&isOn('mate'))renderMate();
}
let grollT=0,grollN=0;
function drawBoss(){const c=$('lBoss'),g=c.getContext('2d'),w=c.width;grollN++;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,w);g.setTransform(w/210,0,0,w/210,w/2,w*.6);AC.drawBrawler(g,'groll',Math.PI/2+Math.sin(grollT*.6)*.3,0,{t:grollT,mv:0});}
function lobbyStep(dt){
  if(!L||!L.myPid||!seats.length)return;drawEmoPanel(menuT);const t0=performance.now(),show=[];
  seats.forEach((s,i)=>{
    const b=s.p&&bubs.get(s.p.pid),age=b?(t0-b.t)/1000:99,on=age<AC.EMOTE.show;if(s.lb.hidden===on)s.lb.hidden=!on;
    if(on){const g=s.lb.firstChild.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,136,112);g.setTransform(2,0,0,2,68,56);AC.drawEmote(g,b.i,s.p.brawler,age+1,60,AC.validSkin(s.p.brawler,s.p.skin));}
    s.wait=(s.wait||0)+dt;s.cheer=Math.max(0,s.cheer-dt);if(s.p&&(!AC.lowFx||s.dirty||s.cheer>0))show.push(s);});
  grollT+=dt;if(MODES[L.mode].coop&&(!AC.lowFx||!grollN))show.push(null);
  for(let k=0;k<show.length&&(!k||performance.now()-t0<5);k++){const s=show[seatN++%show.length];if(!s){drawBoss();continue;}   // einfache Grafik: Die Figuren stehen still, solange nichts passiert
    s.t+=s.wait;s.wait=0;s.dirty=false;animPortrait(s.cv,s.p.brawler,s.t,{skin:AC.validSkin(s.p.brawler,s.p.skin),win:s.cheer>0,ring:s.p.pid===L.myPid,left:s.el.classList.contains('t1')});}
}
/* Sprechblasen in der Lobby: der Knopf neben BRAWLER oder die Tasten 1 bis 8 */
function lobbyEmote(i){const t=performance.now();if(!L||!L.myPid||!AC.EMOTES[i]||t-lobEmo<AC.EMOTE.cool*1000)return;lobEmo=t;lobbySay(L.myPid,i);if(!L.net.isHost)L.net.send('host',{t:'le',i});}
/* Jemand im Raum sagt etwas. Der Gastgeber reicht es an alle weiter */
function lobbySay(pid,i){
  const t=performance.now(),o=bubs.get(pid);if(!L||!AC.EMOTES[i]||!L.players.some(p=>p.pid===pid)||L.net.isHost&&o&&t-o.t<AC.EMOTE.cool*800)return;
  if(L.net.isHost)L.net.broadcast({t:'le',p:pid,i});bubs.set(pid,{i,t});if(screen==='lobby')Audio.play('emote',.9);
}
$('lEmo').onclick=()=>{if(L&&L.myPid)emoPanel(!emoOpen());};
/* Zeile „Karte“: Der Gastgeber sucht hier eine aus, die anderen sehen sie sich an und können sie behalten */
function lobbyMap(host){
  const b=$('lMap'),o=roomMap(),c=$('lMapCv');b.hidden=!(o||host&&AC.mapFits(L.mode));if(b.hidden)return;
  $('lMapName').textContent=o?o.n:'Zufallskarte';$('lMapSub').textContent=o?'Karte · '+worldName(AC.mapFrom(o.c).w):'Jede Runde neu';$('lMapGo').textContent=host?'ÄNDERN':'ANSEHEN';$('lMapGo').classList.toggle('see',!host);b.setAttribute('aria-label',(o?'Karte '+o.n:'Zufallskarte')+(host?', ändern':', ansehen'));
  if(o)mapThumb(c,o.c);else{c.width=c.height=80;dice(c.getContext('2d'),40,40,25,-.2);}
}
$('lMap').onclick=()=>{if(!L)return;const o=roomMap();if(L.net.isHost)openMaps(true);else if(o)openMap(o,ownMap(o.c)?'own':fixMap(o.c)?'fix':'got');};
function broadcastLobby(){if(!L||!L.net.isHost)return;hostNote();
  const msg={t:'lobby',n:AC.NET,code:L.code,mode:L.mode,players:L.players.map(({tok,erbt,...p})=>p),v:AC.VERSION,lvl:botLvl(L.mode),eq:L.eq?1:0,th:P.world,sp:P.special?1:0,fill:L.fill,mx:L.mix?1:0,rl:L.rule,mp:L.map,cu:L.cup,cf:L.cupF?1:0,run:S?1:0};   // cu, cf und pod: Turnier. tok (Wiedererkennung) bleibt geheim. fi ist die Freundes-Kennung, erbt: Dessen Fassung kann den Raum übernehmen
  if(L.pod)msg.pod={...L.pod,l:L.pod.l.map(({k,...x})=>x)};   // Endstand des Turniers. pm = wer man selbst darin ist
  for(const p of L.players)if(p.pid!=='host')L.net.send(p.pid,Object.assign({you:p.pid},msg,L.pod&&{pm:L.pod.l.findIndex(x=>x.k===tallyKey(p))}));if(!S)renderLobby();}
function autoTeam(){const c=[0,0];for(const p of L.players)c[p.team===1?1:0]++;return c[0]<=c[1]?0:1;}
/* Teams nur in Modi mit zwei Teams prüfen. In Showdown und Bosskampf bleiben sie gemerkt, damit danach wieder dieselben zusammenspielen */
function reteam(){if(!MODES[L.mode].teams||MODES[L.mode].coop)return;const c=[0,0];for(const p of L.players){if(!(c[p.team]<3))p.team=c[0]<=c[1]?0:1;c[p.team]++;}
  if((!L.fill||L.cup)&&L.players.length>1&&(!c[0]||!c[1]))L.players.forEach((p,i)=>p.team=i%2);}   // ohne Bots und im Turnier darf kein Team leer sein

let creating=false;
/* again={code,mode,mix,rule,map,fill,eq,cup,cupF,cupId,tally}: Das Handy hat die Seite des Gastgebers neu geladen. Er öffnet denselben Raum mit demselben Code wieder, die Gäste kommen von selbst zurück.
   Mit heir:1 (und seat = wer in welchem Team war) hat ihn der alte Gastgeber gerade übergeben (handOver) */
async function createRoom(again){
  if(creating||L)return;creating=true;joining=null;if(screen==='friends')myName('fName');else save();
  const st=t=>{$('fStatus').textContent=t;};let net=null,code=null,err='Kein freier Code gefunden. Versuch es nochmal.';
  st(again?'Dein Raum '+again.code+' wird wieder geöffnet …':'Raum wird erstellt …');
  for(let i=0;i<(again?8:4)&&!code;i++){
    net=AC.makeNet();if(!net){err='Dieses Gerät unterstützt keine Direktverbindung.';break;}
    try{code=await net.host(again?again.code:AC.newCode());}
    catch(e){net.close();if(e.message==='taken'){if(again)await sleep(again.heir?800:1500);continue;}err=friendlyErr(e);if(!again)break;await sleep(1500);}   // die alte Anmeldung des Raums kann noch ein paar Sekunden bestehen
  }
  creating=false;if(!code){st(err);roomNote(null);return;}
  const tally=again&&again.tally||{},t0=tally.host||{w:0,n:0};
  const from=again||roomEv||P;roomEv=null;
  L={net,code,mode:from.mode,mix:from.mix?1:0,rule:okRule(from.rule),map:okMap(from.map),fill:again&&again.fill===0?0:1,eq:again&&again.eq?1:0,cup:AC.cupGoal(again&&again.cup),cupF:again&&again.cupF?1:0,cupId:again&&again.cupId||AC.newId(),pod:null,weg:[],tally,seat:again&&again.seat||{},ban:new Set(again&&again.ban||[]),players:[{...t0,pid:'host',name:P.name,...myCard(P.sel),fi:myFid(),team:again&&again.seat&&again.seat['t'+TOK]===1?1:0,host:true}],myPid:'host'};
  net.onMsg=hostMsg;net.onJoin=()=>{};net.onLeave=hostLeave;net.onError=e=>toast(friendlyErr(e));hostNote();
  navStack.length=0;navStack.push('home');show('lobby',false);renderLobby();requestWake();
  if(again)toast(again.heir?'Du bist jetzt der Gastgeber.':'Dein Raum ist wieder offen.');
}
const seatMap=()=>{const m={...L.seat};for(const p of L.players)m['t'+(p.host?TOK:p.tok)]=p.team;return m;};   // wer in welchem Team ist (auch wer kurz weg ist)
const hostNote=()=>{if(L&&L.net.isHost)roomNote({code:L.code,mode:L.mode,mix:L.mix,rule:L.rule,map:L.map,fill:L.fill,eq:L.eq,cup:L.cup,cupF:L.cupF,cupId:L.cupId,tally:L.tally,seat:seatMap(),ban:[...L.ban],host:1,t:Date.now()});};
function friendlyErr(e){const m=String(e&&e.message||e);if(/browser-incompatible|webrtc/i.test(m))return'Dein Browser unterstützt keine Direktverbindung.';
  if(/network|server/i.test(m))return'Keine Verbindung zum Vermittlungsserver. Bist du online?';return m;}
/* Kennung dieses Geräts für die laufende Sitzung: Damit erkennt der Gastgeber jemanden wieder, der kurz rausgeflogen ist */
const TOK=(()=>{try{let t=sessionStorage.getItem('ac_tok');if(!t){t=Math.random().toString(36).slice(2,12)+Math.random().toString(36).slice(2,12);sessionStorage.setItem('ac_tok',t);}return t;}catch(e){return Math.random().toString(36).slice(2,14);}})();
const roomNote=o=>{try{if(o)sessionStorage.setItem('ac_room',JSON.stringify(o));else sessionStorage.removeItem('ac_room');}catch(e){}};   // für den Fall, dass das Handy die Seite neu lädt
function guestNet(){
  const net=AC.makeNet();if(!net)return null;
  net.onMsg=clientMsg;net.onLeave=()=>{if(L&&L.net===net)reconnect();};return net;
}
/* Was die anderen im Raum über meinen Brawler wissen: Skin, Rang (rk), Level (lv) und die Bot-Stufe, die zu mir passt (al). readCard prüft dasselbe aus einer Nachricht */
const myCard=k=>({brawler:k,skin:mySkin(k),rk:AC.rankOf(P,k),lv:AC.levelOf(P,k),al:AC.autoLevel(P,k)});
const readCard=m=>{const k=AC.BRAWLER_KEYS.includes(m.brawler)?m.brawler:'funke';return{brawler:k,skin:AC.validSkin(k,m.skin),rk:AC.validRank(m.rk),lv:AC.validLevel(m.lv),al:clamp(m.al|0,1,AC.BOT_AUTO.max)};};
const myFid=()=>P.settings.fr?P.fid:undefined;   // Freundes-Kennung: Damit stehen wir danach gegenseitig in der Freundesliste
const sayHello=net=>net.send('host',{t:'hello',n:AC.NET,tok:TOK,name:P.name,...myCard(P.sel),fi:myFid(),v:AC.VERSION});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let joining=null;   // laufender Versuch {code}. Ein anderer Bildschirm oder ein neuer Versuch bricht ihn ab
/* link: über einen Einladungslink gekommen. Verschickt der Gastgeber gerade noch Einladungen, schläft das Spiel auf seinem Handy: dann 2 Minuten lang weiter anklopfen */
async function joinRoom(link){
  link=link===true;myName('fName');
  const code=$('joinCode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==5||code[0]==='0'){$('fStatus').textContent='Ein Raum-Code hat 5 Zeichen.'+(code.length===4||code[0]==='0'?' Einen Spielstand holst du in den Einstellungen.':'');return;}
  if(L&&L.myPid||joining&&joining.code===code)return;if(L){L.net.close();L=null;}
  const me=joining={code},end=performance.now()+(link?120000:14000);
  $('fStatus').textContent='Verbinde mit Raum '+code+' …';
  for(;;){
    const net=guestNet();if(!net){joining=null;$('fStatus').textContent='Dieses Gerät unterstützt keine Direktverbindung.';return;}
    let err=null;try{await net.join(code,link?12000:20000);}catch(e){err=friendlyErr(e);}
    if(joining!==me){net.close();return;}
    if(!err){joining=null;L={net,code,mode:'showdown',players:[],myPid:null};sayHello(net);$('fStatus').textContent='Verbunden, warte auf Lobby …';return;}
    net.close();
    if(performance.now()>end||!/nicht gefunden|Zeitüberschreitung|Vermittlungsserver/.test(err)){joining=null;roomNote(null);
      $('fStatus').textContent=link&&/nicht gefunden/.test(err)?'Den Raum '+code+' gibt es nicht mehr. Lass dir einen neuen Link schicken.':UP.wlan&&/Zeitüberschreitung/.test(err)?(appSpaeter=false,newsBar(),0)||'Keine Verbindung. Android 17 lässt deine ältere App nicht ins eigene WLAN. Auf dem Startbildschirm kannst du die neue laden.':err;return;}
    $('fStatus').textContent=link?'Der Gastgeber antwortet noch nicht. Vielleicht verschickt er gerade noch Einladungen. Ich klopfe weiter an …':err+' Ich versuche es noch einmal …';
    await sleep(link?2000:1200);if(joining!==me)return;
  }
}
/* Gast: Verbindung weg (Funkloch, WLAN-Wechsel, Handy gesperrt). Ein paar Mal versuchen, wieder in denselben Raum zu kommen */
async function reconnect(){
  if(!L||L.net.isHost||L.retry)return;const me=L;me.retry=true;const old=me.net;old.onMsg=old.onLeave=()=>{};try{old.close();}catch(e){}
  const neu=me.heir;if(!neu)toast('Verbindung verloren. Ich verbinde neu …',4000);
  if(!S)$('lStatus').textContent=neu?neu+' öffnet den Raum neu. Einen Moment …':'Verbindung weg. Ich verbinde neu …';
  const end=performance.now()+45000;let gone=0;if(neu)await sleep(1200);   // gone: Der Raum ist wirklich nicht mehr da
  while(L===me&&gone<(neu?20:8)&&performance.now()<end){
    const net=guestNet();
    try{await net.join(me.code,7000);if(L!==me){net.close();return;}
      me.net=net;me.retry=false;me.heir='';if(S&&S.kind==='client')S.view.lastAt=performance.now();sayHello(net);return;}
    catch(e){net.close();if(/nicht gefunden/.test(e&&e.message))gone++;await sleep(1300);}
  }
  if(L===me){toast('Verbindung zum Gastgeber verloren.',3500);closeRoom();}
}
$('createRoom').onclick=()=>createRoom();$('joinRoom').onclick=()=>joinRoom();
$('joinCode').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom();});
$('copyCode').onclick=async()=>{const c=L.code;toast(await copyText(c)?'Code kopiert':'Code: '+c);};
$('lMode').onclick=()=>{if(L&&L.net.isHost)openSetup();};
$('lBrawler').onclick=()=>{brawlerReturn='lobby';detailSel=P.sel;show('brawlers');};
/* Teams auslosen (Gastgeber, ab drei Spielern): gleich große Teams, und es ändert sich immer etwas */
$('lMix').onclick=()=>{
  if(!L||!L.net.isHost)return;const l=L.players,mates=()=>l.map(p=>p.team===l[0].team?1:0).join(''),old=mates();
  for(let k=0;k<20&&(!k||mates()===old);k++){const r=Math.random()<.5?0:1;l.slice().sort(()=>Math.random()-.5).forEach((p,i)=>p.team=(i+r)%2);}
  broadcastLobby();toast('Teams neu gemischt');
};
$('lTeam').onclick=()=>{if(!L)return;if(L.net.isHost){const p=L.players[0],o=1-p.team;if(L.players.filter(x=>x.team===o).length<3){p.team=o;broadcastLobby();}else toast('Das andere Team ist voll.');}
  else L.net.send('host',{t:'team'});};
$('lLeave').onclick=()=>leaveRoom();
$('lStart').onclick=()=>hostStart();
function lobbyPick(k){if(!L)return;if(L.net.isHost){Object.assign(L.players[0],myCard(k));broadcastLobby();}else L.net.send('host',{t:'pick',...myCard(k)});}
async function leaveRoom(){
  if(!L)return;const h=heir();if(L.net.isHost&&!(await confirmBox(h?'Raum verlassen?\nAls Gastgeber macht dann '+h.name+' weiter.':L.players.length>1?'Raum schließen? Alle Spieler fliegen raus.':'Raum schließen?\nDer Code '+L.code+' gilt dann nicht mehr.')))return;
  exitRoom();
}
/* still: ohne den Gästen „geschlossen“ zu sagen, weil ein anderer den Raum übernimmt */
function closeRoom(still){if(!L)return;if(!still)try{if(L.net.isHost)L.net.broadcast({t:'closed'});else L.net.send('host',{t:'bye'});}catch(e){}const n=L.net;L=null;roomNote(null);setTimeout(()=>n.close(),still?500:150);emoPanel(false);for(const id of['invite','mate','setup','cup'])$(id).classList.remove('on');
  if(S&&S.kind!=='offline')S=null;releaseWake();$('pause').classList.remove('on');navStack.length=0;show('home',false);}

/* ================= Freunde (friends.js) =================
   Wer mit einem im Raum war, steht danach in der Freundesliste (P.fr). FR weiß, wer gerade da ist, und bringt Einladungen hin und her. Ausschalten: settings.fr */
const OUT='Der Gastgeber hat dich aus dem Raum genommen.';
let inv=null,invT=0,invLate=null,mate=null;   // inv = Einladung, die gerade im Fenster steht {id, n, b, s, c Code, m Modus, z Spieler, t} · invLate = wartet, bis die Runde vorbei ist · mate = wessen Karte offen ist
const inRoom=()=>!!(L&&L.myPid&&!L.retry),training=()=>!!S&&S.view.mode==='training';
const FR=new AC.Friends({P:()=>P,ring:invited,back:friendBack,news:friendNews,
  me(){if(document.hidden)return null;const r=inRoom();return{s:S&&!training()?'g':r?'r':'m',...r?{c:L.code,m:L.mode,z:L.players.length,h:L.net.isHost}:{}};}});
const friendRun=()=>FR.run(!!P.settings.fr&&!localTest,TOK);
setInterval(()=>{if(document.hidden)return;friendRun();FR.tick(screen==='friends'||isOn('invite'));if(invLate){if(performance.now()-invLate.t>AC.FRIENDS.inv*1000)invLate=null;else if(quiet())openInvited(invLate);}
  if(screen==='friends'&&$('frSay').textContent!==friendHint())renderFriends();if(isOn('invite')&&L&&$('ivSay').textContent!==friendHint(true))renderInvite();},1000);

/* ----- Die Liste ----- */
const agoText=t=>{const d=AC.dayOf()-AC.dayOf(new Date(t*6e4));return d<=0?'heute':d===1?'gestern':d<14?'vor '+d+' Tagen':d<60?'vor '+Math.round(d/7)+' Wochen':'vor '+Math.round(d/30)+' Monaten';};
const hereNow=f=>!!L&&L.players.some(p=>p.fi===f.id),canJoin=a=>!!a&&!!a.c&&a.z<6&&!(L&&L.code===a.c);
function friendSay(f){
  const a=FR.state(f.id),s=FR.sent.get(f.id);if(hereNow(f))return'ist hier im Raum';
  if(s&&L)return{y:'hat deine Einladung bekommen …',g:'spielt noch eine Runde, sieht es danach',n:'kann gerade nicht',x:'ist gerade nicht erreichbar'}[s.k]||'Einladung ist unterwegs …';
  return!a?'zuletzt zusammen '+agoText(f.t):a.s==='g'?'spielt gerade':a.c?MODES[a.m].name+' · '+a.z+'\u00a0von\u00a06':a.s==='r'?'ist in einem Raum':'ist gerade da';
}
/* Freunde in einen Kasten schreiben. Jede Zeile bleibt bestehen, nur Text und Knopf ändern sich. Wer da ist, steht oben, aber nach den ersten zwei Sekunden rutscht niemand mehr unter dem Finger weg. room = im Fenster „Einladen“ */
function friendList(box,room){
  const rows=box._r=box._r||new Map(),fest=performance.now()-(box._t||0)>2000,l=P.fr.slice().sort((a,b)=>!!FR.state(b.id)-!!FR.state(a.id)||b.t-a.t);
  for(const[id,r]of rows)if(!l.some(f=>f.id===id)){r.el.remove();rows.delete(id);}
  const neu=l.filter(f=>!rows.has(f.id));for(const f of neu)rows.set(f.id,friendRow(room));
  if(!fest){if(l.some((f,i)=>box.children[i]!==rows.get(f.id).el))box.append(...l.map(f=>rows.get(f.id).el));}else if(neu.length)box.prepend(...neu.map(f=>rows.get(f.id).el));
  for(const f of l){const r=rows.get(f.id),a=FR.state(f.id),pic=f.b+f.s+'/'+AC.GEN,join=!room&&canJoin(a),s=FR.sent.get(f.id);r.f=f;if(r.pic!==pic){r.pic=pic;portrait(r.c,f.b,.6,false,f.s);}
    r.n.textContent=f.n;r.s.textContent=friendSay(f);r.el.classList.toggle('da',!!a||hereNow(f));r.go.hidden=!a||hereNow(f);r.go.textContent=join?'BEITRETEN':'EINLADEN';r.go.classList.toggle('blue',join);r.go.classList.toggle('green',!join);r.go.disabled=!join&&!!s&&(!s.k||s.k==='y')&&!!L||!!room&&!!L&&L.players.length>5;}
}
function friendRow(room){
  const el=elm('div','frd'),b=elm('button','fb'),c=elm('canvas','pic'),t=elm('span','ft'),n=elm('b'),s=elm('small'),go=elm('button','btn sm'),r={el,c,n,s,go,f:null,pic:''};
  c.width=c.height=112;c.setAttribute('aria-hidden','true');b.type=go.type='button';t.append(n,s);b.append(c,t);el.append(b,go);b.onclick=()=>openMate({id:r.f.id});go.onclick=()=>friendGo(r.f,room);return r;
}
/* Der Knopf neben einem Freund: in seinen Raum gehen oder ihn einladen. Gibt es noch keinen eigenen Raum, macht das Spiel gleich einen auf */
async function friendGo(f,room){
  const a=FR.state(f.id);if(!a)return;if(!room&&canJoin(a)){enterRoom(a.c);return;}
  if(!L){if(screen!=='friends')show('friends');await createRoom();}
  if(!L)return;if(L.players.length>5)toast('Der Raum ist voll.');else if(FR.invite(f.id)&&!isOn('invite'))toast('Die Einladung an '+f.n+' ist unterwegs.');friendNews();
}
/* Unter der Liste steht, was los ist, wenn man niemanden einladen kann */
const friendHint=room=>!P.settings.fr?'Du hast ausgestellt, dass Freunde dich sehen. Deshalb siehst du sie hier auch nicht.':!P.fr.length?'Wer einmal mit dir in einem Raum war, steht beim nächsten Mal hier. Dann reicht ein Tipp zum Einladen.':
  !FR.on&&!localTest&&performance.now()>9000?'Wer gerade da ist, lässt sich im Moment nicht abfragen.'+(room?' Schick einfach den Link.':''):room&&L&&L.players.length>5?'Der Raum ist voll.':!FR.count?'Gerade ist niemand da.'+(room?' Mit dem Link erreichst du trotzdem alle.':''):'';
function renderFriends(auf){
  if(auf)$('frList')._t=performance.now();const n=FR.count,h=friendHint();friendList($('frList'));document.querySelector('.fcol').classList.toggle('hat',!!P.fr.length);
  $('frN').textContent=n?n+' online':P.fr.length?String(P.fr.length):'';$('frN').classList.toggle('da',!!n);$('frSay').textContent=h;$('frSay').hidden=!h;$('frOn').hidden=!!P.settings.fr;
}
$('frOn').onclick=()=>{P.settings.fr=1;save();friendRun();renderFriends(true);};
function friendTag(){const n=FR.count;$('frTag').hidden=!n;$('frTag').textContent=n+' online';}
/* Es hat sich etwas geändert. f = dieser Freund ist gerade gekommen: In den Menüs sagt es eine kurze Meldung, höchstens alle zehn Minuten und nicht für alle, die beim Start schon da waren */
const came=new Map();
function friendNews(f){
  if(screen==='home')friendTag();if(screen==='friends')renderFriends();if(isOn('invite'))renderInvite();if(mate&&isOn('mate'))renderMate();if(!f)return;
  const t=performance.now(),o=came.get(f.id);came.set(f.id,t);if(t<15000||o!==undefined&&t-o<6e5||S||L||mo||!['home','brawlers','modes','stats','chests','maps'].includes(screen)||document.querySelector('.modal.on'))return;
  toast(f.n+' ist gerade online.',3500,()=>show('friends'));
}
/* Alle im Raum kennen sich danach */
function meetRoom(){
  if(!L||!L.myPid||!P.settings.fr)return;const neu=[];let neues=false;
  for(const p of L.players){if(p.pid===L.myPid)continue;const r=AC.meet(P,{id:p.fi,n:p.name,b:p.brawler,s:p.skin});if(r)neues=true;if(r==='neu')neu.push(p.name);}
  if(!neues)return;save();friendRun();if(neu.length)FR.ask(true);friendNews();if(!neu.length||P.seen.fr)return;P.seen.fr=1;save();
  const n=neu.length>1?neu.slice(0,-1).join(', ')+' und '+neu[neu.length-1]:neu[0];setTimeout(()=>{if(!S)toast(n+(neu.length>1?' stehen':' steht')+' jetzt in deiner Freundesliste. Nächstes Mal reicht ein Tipp zum Einladen.',6000);},1800);
}
/* Eine Runde im Raum ist vorbei: mitzählen, wer mit wem gespielt und als Team gewonnen hat */
function roundTogether(res,me){
  if(!L)return;const won=MODES[res.mode].teams&&AC.wonRound(res,me),l=[];for(const p of L.players){const u=p.fi&&p.pid!==L.myPid&&res.units.find(u=>u.pid===p.pid);if(u)l.push({id:p.fi,win:won&&u.team===me.team});}
  if(l.length){AC.together(P,l);save();}
}

/* ----- Einladen ----- */
function openInvite(){
  if(!L||!L.myPid)return;emoPanel(false);const c=$('ivQr'),q=AC.qr(inviteLink(L.code));$('ivQrB').hidden=!q;
  if(q){const n=q.length+8,k=Math.max(4,Math.floor(300/n)),g=c.getContext('2d');c.width=c.height=n*k;g.fillStyle='#fff';g.fillRect(0,0,n*k,n*k);g.fillStyle='#120a33';q.forEach((r,y)=>r.forEach((v,x)=>{if(v)g.fillRect((x+4)*k,(y+4)*k,k,k);}));}   // heller Rand von vier Feldern, den brauchen die Kameras
  $('ivCode').textContent=L.code;$('ivList')._t=performance.now();renderInvite();$('invite').classList.add('on');$('ivList').scrollTop=0;FR.ask(true);
}
function renderInvite(){if(!L)return;const h=friendHint(true);friendList($('ivList'),true);$('ivSay').textContent=h;$('ivSay').hidden=!h;}
$('inviteBtn').onclick=openInvite;$('ivOk').onclick=()=>$('invite').classList.remove('on');
$('ivLink').onclick=()=>{if(L)shareOrCopy('Arena Clash','Komm in meinen Arena-Clash-Raum! Code: '+L.code+' – einfach den Link öffnen:',inviteLink(L.code));};
/* Antwort auf eine eigene Einladung: y ist angekommen, g spielt noch, n lehnt ab, x nicht erreichbar. Im Fenster „Einladen“ steht sie neben dem Namen */
function friendBack(f,k){if(isOn('invite')||!f.n)return;const t={g:' spielt gerade noch und sieht deine Einladung danach.',n:' kann gerade nicht.',x:' ist gerade nicht erreichbar.'}[k];if(t)toast(f.n+t,4000);}

/* ----- Eingeladen werden ----- */
/* Kann das Fenster aufgehen, ohne zu stören? Nicht mitten in einer Runde, beim Ergebnis, beim Bauen, über einem anderen Fenster oder während man schon mit anderen in einem Raum ist */
const quiet=()=>(S?training():!['result','build'].includes(screen))&&!document.querySelector('.modal.on')&&!(L&&L.players.length>1)&&!creating;
function invited(f,a){
  const o={id:f.id,n:f.n,b:f.b,s:f.s,c:a.c,m:a.m,z:a.z,t:performance.now()},spielt=!!S&&!training();if(L&&L.code===o.c)return'y';
  if(isOn('invited')&&inv.id===o.id){openInvited(o);return'y';}if(quiet()){openInvited(o);return'y';}
  invLate=o;Audio.play('emote',1);AC.vibrate(40);toast(o.n+' lädt dich in einen Raum ein. '+(spielt?'Nach der Runde kannst du beitreten.':'Hier tippen.'),5000,spielt?null:()=>openInvited(o));return spielt?'g':'y';
}
function openInvited(o){
  invLate=null;if(performance.now()-o.t>AC.FRIENDS.inv*1000){toast('Diese Einladung ist abgelaufen.');return;}
  inv=o;invT=performance.now()/1000;if(S&&S.kind==='offline')S.paused=true;$('idTtl').textContent=o.n+' lädt dich ein!';$('idTxt').textContent=MODES[o.m].name+' · '+(o.z>1?o.z+' sind schon im Raum':'Raum '+o.c);
  if(!isOn('invited')){Audio.play('zone',1);AC.vibrate([60,60,60]);}$('invited').classList.add('on');drawInvited();   // gleich zeichnen, sonst stünde ein Bild lang die Figur der letzten Einladung da
}
const drawInvited=()=>{if(inv&&isOn('invited'))animPortrait($('idCv'),inv.b,performance.now()/1000-invT,{win:1,ring:1,skin:inv.s});};
const invitedOff=()=>{$('invited').classList.remove('on');if(S&&S.kind==='offline')S.paused=false;const o=inv;inv=null;return o;};
$('idGo').onclick=()=>{const o=invitedOff();if(o)enterRoom(o.c);};$('idNo').onclick=()=>{const o=invitedOff();if(o)FR.say(o.id,'n');};

/* ----- Spielerkarte: auf einen Mitspieler in der Lobby oder einen Freund in der Liste tippen ----- */
function openMate(o){mate={...o,t:menuT,f:null};renderMate();if(mate)$('mate').classList.add('on');}
const mateOff=()=>{mate=null;$('mate').classList.remove('on');};
function renderMate(){
  const m=mate,p=m.pid&&L?L.players.find(x=>x.pid===m.pid):null;if(m.pid&&!p){mateOff();return;}   // hat den Raum gerade verlassen
  const id=m.id=p?p.fi:m.id,f=id&&P.fr.find(x=>x.id===id);if(f)m.f={...f};const o=f||m.f,a=f&&!p?FR.state(id):null,host=!!p&&L.net.isHost,M=L&&MODES[L.mode],join=canJoin(a);
  m.n=p?p.name:o.n;m.b=p?p.brawler:o.b;m.s=p?AC.validSkin(p.brawler,p.skin):o.s;$('maName').textContent=m.n;
  $('maSub').replaceChildren(BR[m.b].name,...p?[...L.eq?[]:[lvCv(AC.validLevel(p.lv),26)],...AC.validRank(p.rk)?[rankCv(AC.validRank(p.rk),30),AC.RANKS[AC.validRank(p.rk)].name]:[]]:[]);
  $('maTxt').textContent=!id?'':!f?m.n+' steht nicht in deiner Freundesliste.':(f.r?plural(f.r,'Runde','Runden')+' zusammen gespielt'+(f.w?', '+f.w+' davon als Team gewonnen':'')+'.':'Ihr habt noch keine Runde zusammen gespielt.')+(p?'':a?a.s==='g'?' Spielt gerade.':a.c?' Ist gerade im Raum: '+MODES[a.m].name+', '+a.z+' von 6.':' Ist gerade da.':' Zuletzt zusammen '+agoText(f.t)+'.');
  $('maGo').hidden=!a;$('maGo').textContent=join?'BEITRETEN':'EINLADEN';$('maTeam').hidden=!(host&&M.teams&&!M.coop);$('maOut').hidden=!host;$('maFr').hidden=!id||!P.settings.fr&&!f;$('maFr').textContent=f?'AUS DER LISTE NEHMEN':'IN DIE FREUNDESLISTE';
}
$('maOk').onclick=mateOff;$('maGo').onclick=()=>{const f=mate&&P.fr.find(x=>x.id===mate.id);mateOff();if(f)friendGo(f);};
$('maTeam').onclick=()=>{const p=mate&&L&&L.players.find(x=>x.pid===mate.pid);if(!p)return;const o=1-p.team;if(L.players.filter(x=>x.team===o).length<3){p.team=o;mateOff();broadcastLobby();}else toast('Das andere Team ist voll.');};
/* Aus der Liste nehmen: Er sieht dann nicht mehr, ob man da ist, und kommt auch nicht von selbst zurück in die Liste. Mit demselben Knopf geht es rückgängig */
$('maFr').onclick=()=>{const m=mate;if(!m||!m.id)return;if(P.fr.some(f=>f.id===m.id))AC.unfriend(P,m.id);else{AC.refriend(P,m.id);if(m.f)P.fr=AC.cleanFriends([m.f,...P.fr],P.fid);else AC.meet(P,{id:m.id,n:m.n,b:m.b,s:m.s});}save();friendRun();friendNews();renderMate();FR.ask(true);};
$('maOut').onclick=async()=>{
  const pid=mate&&mate.pid,p=L&&L.players.find(x=>x.pid===pid);if(!p)return;mateOff();
  if(!(await confirmBox(p.name+' aus dem Raum nehmen?\nDieser Raum bleibt dann für '+p.name+' zu.'))||!L||!L.players.includes(p))return;
  L.ban.add(p.tok);if(p.fi)L.ban.add(p.fi);L.net.send(pid,{t:'closed',msg:OUT});hostLeave(pid);setTimeout(()=>L&&L.net.kick(pid),300);
};

/* ----- Der Gastgeber geht, der Raum bleibt -----
   Sind noch Freunde darin, übernimmt einer den Raum: Er öffnet ihn mit demselben Code neu, mit allen Einstellungen und Siegen. Die anderen verbinden sich von selbst dorthin.
   Fassungen vor 5.2 verstehen die Nachricht nicht. Sie merken nur, dass die Leitung weg ist, und finden den Raum danach trotzdem wieder */
const heir=()=>L&&L.net.isHost?L.players.find(p=>p.erbt&&p.pid!=='host'):undefined;
function exitRoom(){
  const h=heir();if(!h){closeRoom();return;}
  const tally={},seat=seatMap();for(const[k,v]of Object.entries(L.tally))tally[k==='t'+h.tok?'host':k==='host'?'t'+TOK:k]=v;
  for(const p of L.players)if(p.pid!=='host')L.net.send(p.pid,p===h?{t:'heir',r:{code:L.code,mode:L.mode,mix:L.mix,rule:L.rule,map:L.map,fill:L.fill,eq:L.eq,cup:L.cup,cupF:L.cupF,cupId:L.cupId,tally,seat,ban:[...L.ban]}}:{t:'heir',w:h.name});
  closeRoom(true);
}
function heirNow(m){
  if(!L||L.net.isHost||L.retry)return;const old=(L.players.find(p=>p.host)||{}).name||'Der Gastgeber';
  if(S&&S.kind==='client'){$('pause').classList.remove('on');$('settings').classList.remove('on');if(S.result)showResult(S.result);else{S=null;navStack.length=0;navStack.push('home');show('lobby',false);}}   // mitten in der Runde: Sie ist vorbei. Stand das Ergebnis schon fest, zählt es noch
  if(!m.r||typeof m.r!=='object'){L.heir=cleanName(m.w);toast(old+' ist gegangen. '+L.heir+' macht als Gastgeber weiter.',4000);reconnect();return;}
  const r=m.r,n=L.net;if(r.code!==L.code||!MODES[r.mode]){reconnect();return;}n.onMsg=n.onLeave=()=>{};L=null;setTimeout(()=>n.close(),100);
  navStack.length=0;navStack.push('home');show('friends',false);toast(old+' ist gegangen. Du machst als Gastgeber weiter.',4000);createRoom({...r,heir:1});
}

/* ----- Host ----- */
const OLD_VER='Ihr habt verschiedene Spielversionen. Schließt beide das Spiel und öffnet es neu.';
/* Fassungen vor 3.11 erneuern sich nicht selbst, und die Android-App bleibt dann für immer stehen. Klopft so eine an, sagt ihr der Gastgeber, was zu tun ist (sie zeigt seinen Text an), und er kann seinem Freund den Link gleich schicken */
const FROZEN='Deine Version ist zu alt. Im Browser: Schließ das Spiel ganz und öffne es neu. In der Android-App: Installier einmal die neue App, den Link kann dir dein Freund schicken.';
const APK_URL='https://github.com/meissnerb3427-hash/arena-clash/releases/download/android/ArenaClash.apk';
async function oldFriend(){
  const o=L&&L.old;if(!o||S||screen!=='lobby'||document.querySelector('.modal.on'))return;L.old=null;
  if(AC.LADEN)return;   // in den Läden keine App-Dateien von woanders anbieten
  if(await confirmBox(o.n+' spielt noch mit der alten Version'+(o.v==='0'?'':' '+shortV(o.v))+'. Die erneuert sich nicht von selbst.\nWillst du den Link zur neuen App schicken?',false,true))
    shareOrCopy('Arena Clash','Für unseren Raum brauchst du die neue Version von Arena Clash. Im Browser: Spiel ganz schließen und neu öffnen. Android-App: hier einmal neu installieren (über die alte, dein Fortschritt bleibt):',APK_URL);
}
/* Gast und Gastgeber haben verschiedene Fassungen (AC.NET). Wer die ältere hat, holt sich die neue von selbst und landet danach wieder im selben Raum. Je Fassung nur ein Versuch, sonst drehte es sich im Kreis */
const catchUp=async()=>{const v=await AC.Update.check();if(!v)return false;try{if(sessionStorage.getItem('ac_up')===v)return false;sessionStorage.setItem('ac_up',v);}catch(e){return false;}return true;};
let knocks=0,offerApp=0;
async function otherVersion(n,code){
  const say=t=>{toast(t,6000);$('fStatus').textContent=t;};show('friends',false);navStack.length=0;navStack.push('home');$('joinCode').value=code;
  if(n>AC.NET){say('Dein Freund hat schon eine neuere Version. Ich hole sie …');if(await catchUp()){roomNote({code,t:Date.now()});location.reload();}else say(AC.LADEN==='ios'?'Für diesen Raum brauchst du die neue Version. Sieh im App Store nach, ob es ein Update gibt.':AC.Update.apk?'Für diesen Raum brauchst du die neue Android-App. Du findest sie auf dem Startbildschirm unter „Version laden“.':OLD_VER);}
  else if(knocks++<4){say('Dein Freund hat noch eine ältere Version. Sein Spiel holt sich die neue, ich klopfe gleich wieder an …');await sleep(6000);if(screen==='friends'&&!L&&!joining&&$('joinCode').value===code)joinRoom(true);}
  else say('Dein Freund hat noch eine ältere Version. Er soll das Spiel schließen und neu öffnen.');
}
/* Ein Freund mit neuerer Fassung klopft beim Gastgeber an: Sein Raum geht nach dem Neuladen mit demselben Code wieder auf. Läuft gerade eine Runde, erst danach */
async function hostCatchUp(){
  if(!L||!L.net.isHost)return;if(S||screen==='result'){L.late=1;toast('Ein Freund hat schon eine neuere Version. Nach der Runde hole ich sie.',5000);return;}
  L.late=0;toast('Ein Freund hat schon eine neuere Version. Ich hole sie …',5000);if(await catchUp()&&L&&!S){hostNote();location.reload();}
}
function hostMsg(pid,m){
  if(!L||!m||typeof m!=='object')return;
  const p=L.players.find(x=>x.pid===pid);
  switch(m.t){
    case 'hello':{
      if(p)return;
      const no=msg=>{L.net.send(pid,{t:'reject',msg,n:AC.NET});setTimeout(()=>L&&L.net.kick(pid),300);};
      if(m.n!==AC.NET){
        const v=/^\d+(\.\d+){1,2}$/.test(m.v)?m.v:'0',alt=m.n<AC.NET&&AC.Update.newer('3.11.0',v);no(alt?FROZEN:OLD_VER);
        if(m.n>AC.NET)hostCatchUp();else if(alt&&!L.asked){L.asked=1;L.old={n:cleanName(m.name),v};if(S)toast(L.old.n+' hat noch eine alte Version und kann nicht beitreten.',5000);else oldFriend();}
        return;}
      const tok=String(m.tok||'').slice(0,24),old=tok&&L.players.find(x=>x.tok===tok);
      const fi=AC.isFriendId(m.fi)?m.fi:undefined;if(tok&&L.ban.has(tok)||fi&&L.ban.has(fi)){L.net.send(pid,{t:'closed',msg:OUT});setTimeout(()=>L&&L.net.kick(pid),300);return;}
      if(old){hostLeave(old.pid,true);L.net.kick(old.pid);}   // dasselbe Gerät mit neuer Verbindung: die alte, hängende wegräumen
      if(L.players.length>=6){no('Der Raum ist voll.');return;}
      const st=L.seat['t'+tok],q={pid,tok,name:cleanName(m.name),...readCard(m),fi,erbt:AC.Update.newer(m.v,'5.1.99'),team:st!==undefined&&L.players.filter(x=>x.team===st).length<3?st:autoTeam()},won=tok&&L.tally['t'+tok];if(won)Object.assign(q,won);L.players.push(q);
      const back=!!(S&&S.kind==='host'&&tok&&S.view.units.some(u=>u.tok===tok));
      toast(q.name+(back||old?' ist wieder da':' ist beigetreten'));
      if(S&&S.kind==='host'&&!S.view.over)seatGuest(q);
      broadcastLobby();meetRoom();return;}
    case 'pick':if(p&&!S){Object.assign(p,readCard(m));broadcastLobby();meetRoom();}return;
    case 'team':if(p&&!S&&MODES[L.mode].teams&&!MODES[L.mode].coop){const o=1-p.team;if(L.players.filter(x=>x.team===o).length<3){p.team=o;broadcastLobby();}}return;
    case 'le':if(p&&!S)lobbySay(pid,m.i|0);return;
    case 'at':if(p){p.at=m.a==='b'||m.a==='r'?m.a:'';broadcastLobby();}return;
    case 'p':L.net.fast(pid,{t:'P',c:m.c});return;
    case 'bye':hostLeave(pid);return;
  }
  if(!S||S.kind!=='host')return;
  const u=S.uOf[pid];if(!u)return;const w=S.view;
  if(m.t==='i')w.remoteMove(u,m);
  else if(m.t==='f'||m.t==='S'||m.t==='K'||m.t==='J')w.remoteAct(u,m);   // Schuss, Super, Trick, Sprungpilz oder Mondtor
  else if(m.t==='e')w.emote(u,m.i|0);
}
function hostLeave(pid,silent){
  if(!L)return;const p=L.players.find(x=>x.pid===pid);if(!p)return;L.seat['t'+p.tok]=p.team;   // kommt er wieder, dann in sein Team
  L.players=L.players.filter(x=>x!==p);if(S&&S.kind==='host')L.weg.push(p);if(!silent)toast(p.name+' hat den Raum verlassen');
  if(S&&S.kind==='host'&&S.uOf[pid]){const u=S.uOf[pid];delete S.uOf[pid];
    u.isBot=true;u.remote=u.away=false;u.tok=p.tok;u.name=p.name+' (Bot)';u.ai.tgt=u.ai.goal=null;u.ai.think=0;tellWho(u);}
  if(!silent)broadcastLobby();
}
const tellWho=u=>{if(L)L.net.broadcast({t:'who',id:u.id,name:u.name,isBot:u.isBot,rk:u.rk});};   // Namensschild bei allen ändern
function startMsg(w,u,how){
  return{t:'start',how,you:u.id,mode:w.mode,ru:w.rule,MW:w.MW,MH:w.MH,theme:w.theme,mn:w.mapName,mc:w.own?AC.mapCode(w.own):undefined,map:Array.from(w.map),sp:w.spNet(),gs:w.gasStart,gd:w.gasDur,tm:+w.time.toFixed(2),
    roster:w.units.map(x=>({id:x.id,name:x.name,type:x.type,skin:x.skin,rk:x.rk,lv:x.lv,team:x.team,pid:x.pid,isBot:x.isBot,x:Math.round(x.x),y:Math.round(x.y)}))};
}
/* Jemand kommt mitten in der Runde: Er bekommt seine Figur zurück oder übernimmt einen Bot (im Team mit weniger echten Spielern) */
function seatGuest(p){
  const w=S.view;let u=p.tok&&w.units.find(x=>x.isBot&&x.tok===p.tok);const back=!!u;
  if(!u){const hum=t=>w.units.filter(x=>x.team===t&&!x.isBot).length;
    u=w.units.filter(x=>x.isBot&&!x.npc&&(w.teams||x.alive)).sort((a,b)=>(a.tok?1:0)-(b.tok?1:0)||(w.teams?hum(a.team)-hum(b.team):0)||b.hp-a.hp)[0];}
  if(!u)return;   // Showdown ohne lebende Bots oder Bosskampf ohne Bots: in der Lobby auf die nächste Runde warten
  u.tok=p.tok;u.pid=p.pid;u.name=p.name;u.rk=u.type===p.brawler?p.rk:0;u.isBot=false;u.remote=true;u.away=false;u.sq=u.lq=0;u.wait=null;u.maxAmmo=3;u.lastRemote=w.time+4;u.ctrl.mx=u.ctrl.my=0;w.pushed(u);
  if(w.teams&&!w.boss)p.team=u.team;
  S.uOf[p.pid]=u;tellWho(u);L.net.send(p.pid,startMsg(w,u,back?'back':'join'));
}
function hostStart(){
  if(!L||!L.net.isHost)return;tryFullscreen();
  const mode=L.mode,lvl=botLvl(mode),teams=MODES[mode].teams,bots=L.fill?botPlayers:()=>[];reteam();if(startBlock()){toast(startBlock());return;}L.pod=null;L.weg=[];
  const mid=Math.round(L.players.reduce((s,p)=>s+p.lv,0)/L.players.length);   // so stark sind die Spieler im Schnitt, danach richten sich die Level der Bots
  const humans=L.players.map(p=>({name:p.name,brawler:p.brawler,skin:p.skin,rk:p.rk,lv:L.eq?1:p.lv,team:MODES[mode].coop?0:p.team,pid:p.pid,remote:p.pid!=='host'}));
  let players;
  const taken=humans.map(h=>h.name),usedB=humans.map(h=>h.brawler);
  if(MODES[mode].coop)players=[...humans,...bots(Math.max(0,3-humans.length),0,taken,usedB)];
  else if(teams){const c=[0,0];humans.forEach(h=>c[h.team]++);
    players=[...humans,...bots(3-c[0],0,taken,usedB),...bots(3-c[1],1,taken,usedB)];}
  else{players=[...humans,...bots(6-humans.length,0,taken,usedB)];players.forEach((p,i)=>p.team=i);}
  for(const p of players)if(p.isBot)p.lv=L.eq?1:AC.botLevel(lvl,mid);
  const map=roomMap()||luckMap(mode),w=new AC.World(mode,players,{lvl,theme:pickTheme(),special:!!P.special,rule:pullRule(L.rule,mode),map:map&&map.c,mn:map&&map.n});
  const uOf={};for(const u of w.units)if(u.pid&&u.pid!=='host'){uOf[u.pid]=u;u.tok=(L.players.find(p=>p.pid===u.pid)||{}).tok;u.lastRemote=4;}
  for(const pid in uOf)L.net.send(pid,startMsg(w,uOf[pid]));
  beginGame(w,w.units.find(u=>u.pid==='host'),'host',{uOf,map,pendEv:[],pendTC:[],
    ...localActs(w)});
}
let frameT=performance.now();   // Zeitpunkt des aktuellen Bildes: Zeitstempel der Schnappschüsse
function hostNet(dt,force){
  S.snapT-=dt;if(S.snapT>.004&&!force)return;const n=L.players.length-1;S.snapT=Math.max(-.02,S.snapT)+(n>3?.05:1/30);
  const ev=S.pendEv.splice(0).filter(e=>e.k!=='heal'||e.v>=40),tc=S.pendTC.splice(0);if(n<1)return;
  if(ev.length||tc.length)L.net.broadcast({t:'v',ev,tc});   // Ereignisse müssen ankommen, Schnappschüsse dürfen verloren gehen
  const s=S.view.snap();s.t='s';s.rt=Math.round(frameT);L.net.broadcastFast(s);
}
/* Ist das Fenster des Gastgebers verdeckt, hält der Browser die Bildschleife an und das Spiel würde bei allen einfrieren.
   Ein kleiner Worker tickt dann weiter, und der Bot vertritt so lange die Figur des Gastgebers. */
let bgTick=null;
function bgRun(on){
  if(!on){if(bgTick){bgTick.terminate();bgTick=null;}return;}
  if(bgTick)return;
  try{bgTick=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));
    bgTick.onmessage=()=>{if(!document.hidden||!S||S.kind!=='host'){bgRun(false);return;}
      const t=performance.now();let d=Math.min(.4,(t-last)/1000);last=frameT=t;while(d>0&&S){stepGame(Math.min(.05,d));d-=.05;}};}
  catch(e){bgTick=null;}
}
let hidAt=0;
document.addEventListener('visibilitychange',()=>{const hid=document.hidden,now=Date.now();if(S&&S.kind==='host')S.me.away=hid;bgRun(!!(S&&S.kind==='host'&&hid));
  if(hid)FR.bye();else{if(FR.wire)FR.wire.wake(hidAt?now-hidAt:0);FR.ask(true);}   // Freunde sehen, wer gerade wirklich da ist
  if(hid){hidAt=now;hostNote();if(L&&!L.net.isHost&&L.myPid)roomNote({code:L.code,t:now});}
  else if(mo&&mo.role==='send'&&mo.net)mo.net.wake(hidAt?now-hidAt:0);
  else if(L){L.net.wake(hidAt?now-hidAt:0);if(!S)requestWake();}});   // nach dem Verschicken der Einladung wieder da: beim Vermittlungsserver neu melden, Bildschirm anlassen
addEventListener('online',()=>{if(L)L.net.wake(0);if(FR.wire)FR.wire.wake(1/0);});addEventListener('pagehide',()=>FR.bye());

/* ================= Spielstand umziehen =================
   Neues Handy, oder vom Browser in die App: Das Gerät mit dem Spielstand zeigt einen Code, das andere holt ihn damit ab (Direktverbindung wie bei einem Raum).
   mv1 das neue Gerät fragt · mv2 das alte schickt den Stand in Stücken · das neue legt ihn dazu, speichert und prüft · mv3 angekommen · das alte fängt neu an · mv4 erledigt · mv0 geht nicht.
   Bricht es irgendwo ab, gibt es den Stand höchstens zweimal, aber nie gar nicht mehr. Dazu bleibt eine Sicherheitskopie im Speicher: KEY_weg auf dem alten, KEY_vor auf dem neuen Gerät.
   Die Codes beginnen mit 0, das kommt in Raum-Codes nie vor. Zu sehen sind nur die vier Zeichen danach. So erkennt sie die App auch in einem Link arenaclash://raum/0ABCD */
let mo=null,moT=0;   // mo = laufender Umzug: {role:'send'|'recv', code (mit der 0), net · beim Abgeben: pid und who = wer ihn gerade holt, k = Merkzettel im Speicher, over = Kennung des abgegebenen Stands · beim Holen: B = Stand vom anderen Gerät, me = wer hier fragt, took = übernommen, lost = Leitung weg, ok = das andere weiß Bescheid}
const moSay=(t,bad)=>{$('moSay').textContent=t||'';$('moSay').classList.toggle('bad',!!bad);};
const moSum=s=>plural(s.trophies,'Trophäe','Trophäen')+', '+s.own+' Brawler, '+plural(s.coins,'Münze','Münzen')+(s.chests?' und '+plural(s.chests,'Truhe','Truhen'):'');
function moView(v,ttl,txt){
  const w=$('move');w.dataset.v=v;for(const e of w.querySelectorAll('[data-in]'))e.hidden=!e.dataset.in.split(' ').includes(v);
  if(window.Capacitor||!/android/i.test(navigator.userAgent))$('moApp').hidden=true;
  $('moTtl').textContent=ttl;$('moTxt').textContent=txt||'';$('moTxt').hidden=!txt;moSay('');$('moBack').textContent=v==='done'?'LOS GEHT’S':v==='gone'?'ALLES KLAR':'ABBRECHEN';$('moBack').classList.toggle('gray',v!=='done'&&v!=='gone');
  if(!moOn())w.classList.add('on');w.firstElementChild.scrollTop=0;
}
const moOn=()=>isOn('move');
function moStop(){const m=mo;mo=null;if(!m)return;clearTimeout(m.to);releaseWake();if(m.net&&!m.took)setTimeout(()=>m.net.close(),m.over?20000:150);}   // nach der Übergabe noch kurz erreichbar bleiben, falls die Bestätigung ein zweites Mal gebraucht wird. Das neue Gerät legt in moTell selbst auf
function moOpen(v){
  moStop();if(v==='recv'){moView('recv','Spielstand holen','Dein altes Gerät zeigt dir einen Code: Einstellungen, SPIELSTAND UMZIEHEN, SPIELSTAND MITNEHMEN.');$('moIn').value='';$('moIn').disabled=$('moGo').disabled=false;if(!touchMode)$('moIn').focus();return;}
  const leer=AC.isFresh(P);moView('start','Spielstand umziehen','Neues Handy? Oder vom Browser in die App? Nimm alles mit: Brawler, Level, Münzen und Truhen.');$('moSend').disabled=leer;if(leer)moSay('Hier hast du noch nicht gespielt, also gibt es nichts mitzunehmen.');
}
const moFail=(t,m=mo)=>{if(!m||mo!==m)return;const send=m.role==='send';moStop();if(send){moOpen();moSay(t,1);}else{const c=$('moIn').value;moOpen('recv');$('moIn').value=c;moSay(t,1);}};

/* ----- altes Gerät: Code zeigen und den Stand abgeben ----- */
async function moSend(){
  moStop();const m=mo={role:'send'};moView('send','Dein Code','Gib ihn auf dem anderen Gerät ein: Einstellungen, SPIELSTAND UMZIEHEN, SPIELSTAND HOLEN. Lass das Spiel hier so lange offen.');$('moCode').replaceChildren(...'····'.split('').map(c=>elm('b','',c)));$('moApp').disabled=true;moSay('Einen Moment …');requestWake();
  let err='Das hat nicht geklappt. Versuch es noch einmal.',net=null,code='';
  for(let i=0;i<4&&!code&&mo===m;i++){net=AC.makeNet();if(!net){err='Dieses Gerät unterstützt keine Direktverbindung.';break;}
    try{code=await net.host('0'+AC.newCode().slice(1));}catch(e){net.close();if(e.message==='taken')continue;err=friendlyErr(e);await sleep(1200);}}
  if(mo!==m){if(net)net.close();return;}if(!code){moFail(err,m);return;}
  m.net=net;m.code=code;m.k=AC.newId();try{localStorage.setItem('ac_mv',m.k);}catch(e){}   // Zwei Tabs teilen sich den Speicher: Findet das andere Gerät diesen Zettel bei sich, gibt es nichts umzuziehen
  net.onMsg=(pid,d)=>moHost(m,pid,d);net.onLeave=pid=>{if(m.pid===pid){m.pid=null;if(mo===m&&!m.over)moSay('Das andere Gerät ist wieder weg. Der Code gilt noch.');}};
  $('moCode').replaceChildren(...code.slice(1).split('').map(c=>elm('b','',c)));$('moCode').setAttribute('aria-label','Code '+code.slice(1).split('').join(' '));$('moApp').disabled=false;moSay('Ich warte auf das andere Gerät. Danach geht es dort weiter, und hier fängst du neu an.');
  m.to=setTimeout(()=>{if(!m.pid&&!m.over)moFail('Der Code ist abgelaufen.',m);},900000);
}
function moHost(m,pid,d){
  if(mo!==m&&!m.over||!d||typeof d!=='object')return;const net=m.net,no=(msg,o)=>net.send(pid,Object.assign({t:'mv0',msg},o));
  // Eine App vor 4.1 hält den Code für einen Raum. Diese Antwort bringt sie dazu, sich die neue Fassung zu holen, danach kommt sie von selbst wieder
  if(d.t==='hello'){net.send(pid,{t:'reject',n:99,msg:'Dafür brauchst du die neue Version. Schließ das Spiel ganz und öffne es neu.'});setTimeout(()=>net.kick(pid),400);return;}
  if(d.t==='mv1'){
    if(UP.newer(AC.VERSION,String(d.v||'0'))){no('Hier läuft eine ältere Version.',{up:1});return;}
    if(m.over){no('Der Spielstand ist schon umgezogen.');return;}
    const vor=m.pid;m.pid=pid;m.who=d.id;if(vor&&vor!==pid)net.kick(vor);   // Es gilt immer, wer zuletzt gefragt hat: So hält kein Gerät den Platz besetzt, das längst weg ist, und nie bekommen ihn zwei
    const s=JSON.stringify(P),C=9000,n=Math.ceil(s.length/C);for(let i=0;i<n;i++)net.send(pid,{t:'mv2',i,n,k:m.k,d:s.slice(i*C,i*C+C)});
    moSay('Das andere Gerät ist da. Fragt es dort nach, tippe auf ZUSAMMENLEGEN.');return;
  }
  if(d.t==='mv3'){
    if(d.who!==m.who)return;if(!m.over&&d.id===P.id){
      try{localStorage.setItem(KEY+'_weg',JSON.stringify(P));}catch(e){}
      const s=AC.sumUp(P);m.over=P.id;clearTimeout(m.to);adopt(AC.afterMove(P));save();applySettings();heroQ.length=0;if(screen==='home')renderHome();Audio.play('gate');
      if(mo===m)moView('gone','Umgezogen!','Dein Spielstand ist jetzt auf dem anderen Gerät: '+moSum(s)+'. Spiel dort weiter, hier fängst du neu an. Willst du ihn zurück, geht das genauso.');
    }
    if(d.id===m.over)net.send(pid,{t:'mv4'});
  }
}

/* ----- neues Gerät: Code eingeben, Stand holen und dazulegen ----- */
/* link: über einen Link gekommen, das Spiel im Browser schläft dann vielleicht gerade. Also länger anklopfen */
async function moGet(c,link){
  c=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length===5&&c[0]==='0')c=c.slice(1);if(c.length!==4){moSay('Der Code hat 4 Zeichen.',1);return;}
  moStop();roomNote(null);const m=mo={role:'recv',code:'0'+c,me:P.id},end=performance.now()+(link?75000:7000);$('moIn').value=c;$('moIn').disabled=$('moGo').disabled=true;moSay('Ich suche das andere Gerät …');requestWake();
  for(;;){
    let err=await moJoin(m);if(mo!==m)return;
    if(!err){m.net.send('host',{t:'mv1',v:AC.VERSION,id:m.me});moSay('Gefunden! Der Spielstand kommt …');m.to=setTimeout(()=>moFail('Das andere Gerät antwortet nicht. Versuch es noch einmal.',m),12000);return;}
    if(performance.now()>end||navigator.onLine===false||/unterstützt/.test(err)){moFail(/nicht gefunden/.test(err)?'Unter diesem Code meldet sich niemand. Steht er auf dem anderen Gerät noch da?':err,m);return;}
    await sleep(1200);if(mo!==m)return;
  }
}
async function moJoin(m){
  const net=AC.makeNet();if(!net)return'Dieses Gerät unterstützt keine Direktverbindung.';
  net.onMsg=(_,d)=>{if(m.net===net)moGuest(m,d);};net.onLeave=()=>{if(m.net===net){m.lost=true;if(!m.B)moFail('Die Verbindung ist abgebrochen. Versuch es noch einmal.',m);}};
  try{await net.join(m.code,12000);}catch(e){net.close();return friendlyErr(e);}
  if(m.net)m.net.close();m.net=net;m.lost=false;return'';
}
async function moGuest(m,d){
  if(!d||typeof d!=='object')return;
  if(d.t==='mv4'){m.ok=true;return;}if(mo!==m||m.B)return;
  if(d.t==='mv0'){
    if(!d.up){moFail(String(d.msg||'').slice(0,120),m);return;}
    moSay('Hier läuft eine ältere Version. Ich hole die neue …');clearTimeout(m.to);if(await catchUp()){roomNote({code:m.code,t:Date.now()});location.reload();}else moFail('Auf dem anderen Gerät läuft eine neuere Version. Schließ das Spiel hier ganz, öffne es neu und versuch es noch einmal.',m);return;
  }
  if(d.t!=='mv2'||typeof d.d!=='string'||!(d.n>0&&d.n<100&&d.i>=0&&d.i<d.n))return;
  m.part=m.part||[];m.part[d.i|0]=d.d.slice(0,20000);for(let i=0;i<d.n;i++)if(m.part[i]===undefined)return;
  clearTimeout(m.to);let B=null;try{B=AC.cleanProfile(JSON.parse(m.part.join('')));}catch(e){}
  if(!B){moFail('Der Spielstand kam beschädigt an. Versuch es noch einmal.',m);return;}
  let da=null;try{da=localStorage.getItem('ac_mv');}catch(e){}
  if(d.k&&d.k===da){moFail('Das ist derselbe Browser, dein Spielstand ist schon hier.',m);return;}
  if(AC.isFresh(B)){moFail('Auf dem anderen Gerät wurde noch nicht gespielt.',m);return;}
  m.B=B;if(AC.isFresh(P)){moTake();return;}
  // Hier gibt es auch schon einen: zeigen, was herauskommt
  const a=AC.sumUp(B),b=AC.sumUp(P),z=AC.sumUp(AC.mergeProfile(P,B)),t=$('moCmp');moView('ask','Zusammenlegen?','Auf beiden Geräten hast du schon gespielt. Daraus wird jetzt ein Spielstand, und nichts geht verloren. Auf dem anderen Gerät fängst du danach neu an.');
  t.replaceChildren(...['','DORT','HIER','DANACH'].map(x=>elm('span','mh',x)),...[['Trophäen','trophies'],['Brawler','own'],['Bestes Level','lv'],['Münzen','coins'],['Truhen','chests']].flatMap(([n,k])=>[elm('span','ml',n),elm('span','',num(a[k])),elm('span','',num(b[k])),elm('span','mz',num(z[k]))]));
}
function moTake(){
  const m=mo;if(!m||!m.B)return;if(m.lost){moFail('Das andere Gerät ist nicht mehr da. Lass das Spiel dort offen und versuch es noch einmal.',m);return;}
  const vor=JSON.stringify(P),da=new Set([...AC.owned(P),...AC.owned(m.B)]);
  adopt(AC.mergeProfile(P,m.B));hatsOff();save();let ok=false;try{ok=localStorage.getItem(KEY)===JSON.stringify(P);if(ok)localStorage.setItem(KEY+'_vor',vor);}catch(e){}
  if(!ok){adopt(JSON.parse(vor));save();moFail('Dieses Gerät kann gerade nichts speichern. Ist es ein privates Fenster, oder ist der Speicher voll?',m);return;}   // erst wenn hier wirklich alles liegt, gibt das andere Gerät seinen ab
  m.took=true;keepSafe();heroQ.push(...AC.owned(P).filter(k=>!da.has(k)&&!heroQ.includes(k)));applySettings();if(screen==='home')renderHome();
  moT=menuT;moView('done','Geschafft!','Dein Spielstand ist jetzt hier: '+moSum(AC.sumUp(P))+'.');Audio.play('rankup');AC.vibrate([40,40,80]);moTell(m);
}
/* Dem alten Gerät sagen, dass alles da ist. Ist die Leitung weg, ein paarmal neu anklopfen */
async function moTell(m){
  for(let i=0;i<4&&!m.ok;i++){
    if(m.lost&&await moJoin(m)){await sleep(1500);continue;}
    m.net.send('host',{t:'mv3',id:m.B.id,who:m.me});for(let j=0;j<20&&!m.ok&&!m.lost;j++)await sleep(150);
  }
  if(mo===m&&!m.ok)moSay('Das andere Gerät hat sich nicht mehr gemeldet. Vielleicht liegt er dort noch einmal.');setTimeout(()=>m.net.close(),400);
}
/* Mit einem Link gekommen (arenaclash://raum/0ABCD), auch mitten in einer Runde */
function moHere(code){
  if(mo&&mo.code===code)return;if(L)exitRoom();document.querySelectorAll('.modal.on').forEach(e=>e.classList.remove('on'));if(S){S=null;releaseWake();}
  navStack.length=0;show('home',false);moOpen('recv');moGet(code,true);
}
$('setMove').onclick=()=>{$('settings').classList.remove('on');moOpen();};$('moSend').onclick=()=>{Audio.play('click');moSend();};$('moRecv').onclick=()=>{Audio.play('click');moOpen('recv');};$('moYes').onclick=moTake;
$('moGo').onclick=()=>moGet($('moIn').value);$('moIn').onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)moGet($('moIn').value);};
$('moBack').onclick=()=>{const v=$('move').dataset.v;moStop();$('move').classList.remove('on');if(v==='done'||v==='gone'){if(screen==='home')renderHome();tellMoved();}};
/* Android: Die App auf demselben Handy öffnen. Fehlt sie, kommt man mit ?app=fehlt hierher zurück */
$('moApp').onclick=()=>{if(mo&&mo.code)window.open('intent://raum/'+mo.code+'#Intent;scheme=arenaclash;S.browser_fallback_url='+encodeURIComponent(APP_URL+'?app=fehlt')+';end','_self');};

/* ----- Client ----- */
function clientMsg(_,m){
  if(!L||!m||typeof m!=='object')return;
  switch(m.t){
    case 'lobby':
      if(m.n!==AC.NET){const c=L.code;closeRoom();otherVersion(m.n,c);return;}
      L.code=m.code;L.mode=m.mode;L.players=nett(m.players);L.myPid=m.you;L.lvl=m.lvl;L.th=AC.THEME_KEYS.includes(m.th)?m.th:'';L.sp=m.sp===0?0:1;L.fill=m.fill===0?0:1;L.eq=m.eq?1:0;L.mix=m.mx?1:0;L.rule=okRule(m.rl);L.map=okMap(m.mp);L.run=!!m.run;L.cup=AC.cupGoal(m.cu);L.cupF=m.cf?1:0;L.pod=okPod(m.pod);if(L.pod)podGot(L.pod,L.pod.l.findIndex(x=>x.i===m.pm));roomNote({code:L.code,t:Date.now()});
      if(S&&S.kind==='client'&&!m.run&&!S.endAt){S=null;$('pause').classList.remove('on');$('settings').classList.remove('on');toast('Diese Runde ist vorbei.',3000);navStack.length=0;navStack.push('home');show('lobby',false);}
      if(screen==='friends'){navStack.length=0;navStack.push('home');show('lobby',false);requestWake();if(offerApp){offerApp=0;const c=L.code;toast('Hast du die App? Hier tippen und dort mitspielen.',9000,()=>openApp(c));}}
      if(screen==='lobby')renderLobby();if(screen==='result')renderRoomScore();meetRoom();
      return;
    case 'reject':{const n=L.net,c=L.code;roomNote(null);L=null;releaseWake();setTimeout(()=>n.close(),200);if(S&&S.kind==='client'){S=null;navStack.length=0;show('home',false);}
      if(m.n&&m.n!==AC.NET)otherVersion(m.n,c);else{toast(m.msg,4000);$('fStatus').textContent=m.msg;}return;}
    case 'closed':toast(m.msg?String(m.msg).slice(0,90):'Der Gastgeber hat den Raum geschlossen.',m.msg?5000:3500);closeRoom();return;
    case 'heir':heirNow(m);return;
    case 'le':if(m.p!==L.myPid&&!S)lobbySay(m.p,m.i|0);return;
    case 'P':if(S&&S.kind==='client'){const a=S.pings=S.pings||[];a.push(performance.now()-m.c);if(a.length>9)a.shift();S.rtt=a.slice().sort((x,y)=>x-y)[a.length>>1];S.view.rtt=S.rtt;}return;
    case 'who':if(S&&S.kind==='client'){const u=S.view.unitById(m.id);if(u&&u!==S.me){u.name=nett([{name:String(m.name)}])[0].name;u.isBot=!!m.isBot;u.rk=AC.validRank(m.rk);}}return;
    case 'start':nett(m.roster);clientStart(m);return;
    case 's':if(S&&S.kind==='client')S.view.apply(m);return;
    case 'v':if(S&&S.kind==='client'){const v=S.view;v.tiles(m.tc);if(v.dirty){v.dirty=false;renderer.tiles();}
      if(m.ev)fx.process(m.ev.filter(e=>e.o!==S.me.id),v,S.me,Audio);}return;   // o: Effekte eigener Aktionen hat der Gast schon gezeigt
    case 'end':if(S&&S.kind==='client'&&!S.endAt){nett((m.result||{}).units);S.result=m.result;S.endAt=performance.now()+endWait(m.result);S.view.over=true;}return;
  }
}
/* „mit Anna und Ben“ (echte Mitspieler im Team), sonst „gegen Anna“ */
function withWhom(v,me){
  const hum=v.units.filter(u=>!u.isBot&&u!==me),own=v.teams?hum.filter(u=>u.team===me.team):[],l=(own.length?own:hum).map(u=>u.name);
  return l.length?(own.length?' mit ':' gegen ')+(l.length>1?l.slice(0,-1).join(', ')+' und '+l[l.length-1]:l[0]):'';
}
function clientStart(m){
  if(S&&S.kind==='client'&&S.result)showResult(S.result);   // der Gastgeber startet schon neu, bevor hier das Ergebnis zu sehen war: Münzen und Punkte trotzdem gutschreiben
  const v=new AC.ClientView(m),me=v.me;
  for(const id of['settings','pause','rankUp','rankNew','tasks','gift','setup','open','hero','moved','move','event','rules','mapWin','mapGet','bdSet','invite','invited','mate','podium','cup'])$(id).classList.remove('on');emoPanel(false);clearTimeout(rankT);clearTimeout(podT);cupNews=pd=null;rankNews=rankThen=ruFig=op=heroNow=heroThen=null;
  const send=(t,n,a,x,y)=>L.net.send('host',{t,n,a,x:Math.round(x),y:Math.round(y),px:Math.round(me.x),py:Math.round(me.y),d:v.delay});
  beginGame(v,me,'client',{q:0,map:okMap({c:m.mc,n:m.mn}),
    fire(a,x,y){const carry=v.ballCarrierId()===me.id;if(!me.alive||v.busy(me)||(!carry&&me.ammo<1))return;
      a=+a.toFixed(3);me.ang=a;me._kickT=performance.now()/1000;const n=v.act(carry?{kick:1}:{ammo:1});send('f',n,a,x,y);
      if(carry){v.predictKick(a,false);Audio.play('kick',1);return;}
      me.ammo-=1;Audio.play('shot_'+me.type,1);if(!AC.NOFLASH.has(me.type))fx.flashes.push({x:me.x+Math.cos(a)*30,y:me.y+Math.sin(a)*30,life:.07,r:12});
      fx.process(v.predict(n,a,Math.round(x),Math.round(y),false),v,me,Audio);},
    sup(a,x,y){if(me.sup<1||!me.alive||v.busy(me))return;const carry=v.ballCarrierId()===me.id;
      a=+a.toFixed(3);me.ang=a;fx.process([{k:'super',id:me.id,t:me.type,x:me.x,y:me.y,own:1}],v,me,Audio);
      const{m,ev}=v.castSuper(a,x,y,carry,S.q);L.net.send('host',m);if(carry)Audio.play('kick',1.2);fx.process(ev,v,me,Audio);},
    trick(){const r=v.castTrick(v.ballCarrierId()===me.id,S.q);if(!r)return false;L.net.send('host',r.m);fx.process(r.ev,v,me,Audio);},
    emote(i){L.net.send('host',{t:'e',i});fx.emote(this.me,i,this.view,this.me,Audio);}
  });
  if(m.how)ui.banner={text:m.how==='back'?'WIEDER DA!':'DU BIST DABEI!',sub:'Du spielst '+BR[me.type].name+withWhom(v,me),color:'#ffd23f',life:2.6};
}
function clientStep(dt){
  const v=S.view,me=S.me,now=performance.now();v.tick(dt);
  const[mx,my]=moveInput();
  if(v.stepMe(mx,my,dt)){
    const aim=currentAim();if(aim)me.ang=aim.a;else if(Math.hypot(mx,my)>.1)me.ang=Math.atan2(my,mx);
    if(mouse.down&&!touchMode&&me.ammo>=1&&!carrying()&&now-(S.lastAuto||0)>340){S.lastAuto=now;doFire(mouseAim());}}
  else if(!me.dash)me.ctrl.mx=me.ctrl.my=0;
  const spot=v.spotOf(me);if(spot>=0)L.net.send('host',v.spotMsg(spot,S.q));   // auf einen Sprungpilz oder in ein Mondtor gelaufen
  if(v.out.length)fx.process(v.out.splice(0),v,me,Audio);
  S.sendT-=dt;if(S.sendT<=.004){S.sendT=Math.max(-.02,S.sendT)+1/30;L.net.fast('host',v.moveMsg(++S.q));}
  S.pingT-=dt;if(S.pingT<=0){S.pingT=.6;L.net.fast('host',{t:'p',c:now});}
  S.noteT=(S.noteT||0)-dt;if(S.noteT<=0){S.noteT=5;roomNote({code:L.code,t:Date.now()});}
  // Nichts mehr vom Gastgeber gehört: erst anzeigen, dann neu verbinden
  const gap=v.over?0:now-v.lastAt;ui.wait=L.retry?'Verbindung weg – ich verbinde neu …':gap>1500?'Warte auf den Gastgeber …':'';if(gap>7000&&!L.retry)reconnect();
}

/* ================= Gerät ================= */
let wake=null;
function requestWake(){try{if(navigator.wakeLock&&!(wake&&!wake.released))navigator.wakeLock.request('screen').then(w=>{releaseWake();wake=w;}).catch(()=>{});}catch(e){}}
function releaseWake(){try{if(wake)wake.release();}catch(e){}wake=null;}
function tryFullscreen(){if(!touchMode||isIOS||document.fullscreenElement)return;   // auf dem iPad beendet jedes Wischen nach unten das Vollbild, mitten im Kampf. Die App füllt den Bildschirm ohnehin
  try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen({navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{});
  const so=window.screen&&window.screen.orientation;if(so&&so.lock)so.lock('landscape').catch(()=>{});}catch(e){}}
function checkRotate(){const show=touchMode&&H>W*1.1&&!rotDismissed&&(screen==='game'||screen==='home');$('rotate').style.display=show?'flex':'none';}
$('rotOk').onclick=()=>{rotDismissed=true;checkRotate();};
if('serviceWorker' in navigator&&location.protocol==='https:'&&window.top===window.self&&!window.Capacitor){navigator.serviceWorker.register('sw.js').catch(()=>{});}

/* ================= Hauptschleife ================= */
let last=performance.now(),clock=0;
/* ----- Pannen beim Zeichnen -----
   Ist der Speicher knapp oder war das Spiel lange im Hintergrund, startet das Handy manchmal den Teil des Browsers neu, der zeichnet (vor allem das iPhone). Danach sind alle fertigen Bilder leer: Mauern, Büsche, Figuren, die Bilder in den Menüs. Eine Weile schlagen auch Zeichenbefehle fehl.
   Verraten wird es durch eine eigene weiße Fläche (probe): Ist sie leer, sind es die anderen auch. Sobald das Malen wieder klappt, malt frisch() alles neu. Was nur einmal beim Start entsteht, bringt ein Neuladen zurück, wenn es niemanden stört */
const melde=e=>setTimeout(()=>{throw e;});   // weiterspielen, aber der Fehler taucht trotzdem auf (Konsole, Tests)
let probe=null,probeT=5000,probeOk=false,weg=false,altT=0,kaputt=0,kaputtT=0;
/* Jede Fläche wird nur ein einziges Mal gelesen. Wer dieselbe öfter liest, bekommt vom Browser dafür eine Sorte, die so einen Neustart übersteht, und merkt nichts mehr */
function probeNeu(){if(probe)probe.width=0;probe=elm('canvas');try{probe.width=probe.height=300;const g=probe.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,300,300);}catch(e){}}
function probeLeer(){try{return!probe.getContext('2d').getImageData(9,9,1,1).data[3];}catch(e){return true;}}
function pruefen(t){
  weg=weg||probeOk&&probeLeer();probeNeu();
  if(weg||!probeOk){probeOk=!probeLeer();probeNeu();if(probeOk&&weg){weg=false;frisch();}}   // klappt das Malen (wieder)?
  probeT=t+(weg?300:5000);
}
function frisch(){
  AC.vergiss();mapPics.clear();mapR=null;altT=last;for(const s of seats){s.sig='';s.dirty=true;}
  if(S){renderer.frisch();return;}
  if(demo)demo.r.frisch();if(bd){bdR.key='';bd.dirty=2;}
  if(L)renderLobby();if(isOn('invite'))openInvite();if(isOn('setup'))openSetup();if(screen!=='result')show(screen,false);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)probeT=0;});   // aus dem Hintergrund zurück: gleich nachsehen
$('gl').addEventListener('webglcontextlost',()=>{probeT=0;
  if(document.hidden||!S||gfxQ)return;gfx.weg=(gfx.weg||0)+1;if(gfx.weg>1){gfx.auto=gfx.weg>2?6:Math.max(4,gfx.auto);if(gfx.weg>2)gfx.n=2;gfxKeep(gfx.auto);gfxSet();}});   // mitten im Spiel, und das nicht zum ersten Mal: Die 3D-Welt ist für dieses Gerät zu groß
cv.addEventListener('contextrestored',()=>{weg=true;probeOk=false;probeT=0;});   // Chrome sagt es selbst
/* Mehrere Bilder hintereinander sind schiefgegangen: ohne 3D weiter und alles neu malen. Hilft auch das nicht, nach sechs Sekunden neu laden, höchstens alle zehn Minuten */
function retten(t){
  if(kaputt===4){kaputtT=t;if(renderer.gl){renderer.gl.err=renderer.gl.err||'Spiel';renderer.gl.ok=false;}weg=true;probeT=0;}
  else if(t-kaputtT>6000&&neuLaden(600000))kaputtT=t;
}
function neuLaden(ms){try{const k='ac_pt',n=Date.now();if(n-(+sessionStorage.getItem(k)||0)<ms)return false;sessionStorage.setItem(k,n);}catch(e){return false;}location.reload();return true;}
let ftAvg=1/60,slowT=0;
function perfWatch(ft){
  if(S&&gfx.warm&&renderer.is3d&&--gfx.warm===0)gfxTest(false);   // die ersten 40 Bilder sind geschafft
  if(!S||AC.lowFx||ft>.25)return;ftAvg=ftAvg*.95+ft*.05;
  if(renderer.is3d&&!gfx.fest){   // erst die 3D-Welt vereinfachen. Der Anfang der Runde zählt nicht, da wird noch geladen
    gfx.t+=ft;if(gfx.t<1.5||gfxQ||P.settings.gfx===1||document.hidden){slowT=0;ftAvg=1/60;return;}
    if(ftAvg<1/48){slowT=Math.max(0,slowT-ft);return;}slowT+=ft;if(slowT<1.6)return;
    if(gfx.von<0){gfx.von=gfx.i;gfx.ft=ftAvg;}else if(gfx.i-gfx.von>1&&ftAvg>gfx.ft*.9){gfx.auto=gfx.von;gfx.i=gfx.von;gfx.fest=true;}   // Zwei Stufen einfacher und kein bisschen schneller: Dann liegt es nicht an der 3D-Welt (Stromsparmodus mit 30 Bildern, langsamer Prozessor). Also zurück
    if(!gfx.fest)gfx.auto=Math.min(STEPS.length-1,gfx.i+(ftAvg>1/27?2:1));slowT=gfx.t=0;ftAvg=1/60;gfxKeep(gfx.auto);gfxSet();return;}
  if(ftAvg>1/38){slowT+=ft;if(slowT>3){AC.lowFx=true;
    try{Object.defineProperty(renderer.g,'shadowBlur',{configurable:true,get(){return 0;},set(){}});}catch(e){}
    resize();toast('Grafik etwas vereinfacht, damit es flüssiger läuft');}}
  else slowT=Math.max(0,slowT-ft);
}
function loop(t){
  requestAnimationFrame(loop);   // zuerst: Geht in diesem Bild etwas schief, kommt trotzdem ein nächstes. Sonst stünde das Spiel für immer
  if(kaputt++>2)retten(t);if(t>probeT)pruefen(t);if(altT&&t-altT>1500&&resting(1500)){altT=0;neuLaden(60000);}
  const ft=Math.max(0,(t-last)/1000),dt=Math.min(.05,ft);last=frameT=t;clock+=dt;perfWatch(ft);
  if(S){stepGame(dt);if(S)drawGame(clock);if(S&&isOn('done'))animPortrait($('doneCv'),S.me.type,clock,{win:1,skin:S.me.skin});drawInvited();}
  else{if(renderer.gl)renderer.gl.cv.style.display='none';const g=renderer.g;g.setTransform(1,0,0,1,0,0);g.fillStyle='#120a33';g.fillRect(0,0,cv.width,cv.height);drawShowcase(Math.min(.25,ft));}
  newYearTick(dt);kaputt=0;
}
/* ================= Teilen, Einladen, Installieren ================= */
const APP_URL=window.Capacitor?AC.Update.HOME:location.origin+location.pathname.replace(/index\.html$/,''),localTest=/[?&]local=1/.test(location.search);
const inviteLink=code=>APP_URL+'?raum='+code+(localTest?'&local=1':'');
/* Eingebaute Teile der App (tools/android/SpielPlugin.java, tools/ios/CapacitorView.swift): Teilen-Menü, Einladungslinks arenaclash://raum/CODE, auf dem iPhone auch Vibration und Sicherung des Spielstands */
const nativ=(name,opt)=>Capacitor.nativePromise('Spiel',name,opt||{});
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true;}catch(e){}
  const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy');}catch(e){}a.remove();return ok;
}
async function shareOrCopy(title,text,url){
  if(window.Capacitor)try{await nativ('teilen',{text:text+' '+url});return;}catch(e){}
  if(navigator.share){try{await navigator.share({title,text,url});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  if(await copyText(text+' '+url))toast('Link kopiert! Schick ihn deinen Freunden (z. B. per WhatsApp).',3500);else toast(url,7000);
}
const shareGame=()=>shareOrCopy('Arena Clash','Spiel mit mir Arena Clash! Kostenlos im Browser oder als App auf dem Handy:',APP_URL);
$('shareBtn').onclick=shareGame;$('setShare').onclick=shareGame;if(window.Capacitor)$('setDs').href=APP_URL+'datenschutz.html';
// App installieren: Android/PC über die Browser-Abfrage, iPhone mit kurzer Anleitung
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function updateInstall(){const can=!standalone()&&!window.Capacitor&&!!(installEvt||isIOS);$('installBtn').hidden=!can;$('setInstall').style.display=can?'':'none';
  verInfo();}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;updateInstall();});
addEventListener('appinstalled',()=>{installEvt=null;updateInstall();toast('Installiert! Arena Clash liegt jetzt auf deinem Startbildschirm.',3500);});
async function doInstall(){
  if(installEvt){const e=installEvt;installEvt=null;e.prompt();try{await e.userChoice;}catch(_){}updateInstall();return;}
  if(isIOS)await infoBox('So kommt Arena Clash auf dein iPhone:\n1. Unten in Safari auf „Teilen“ tippen (Quadrat mit Pfeil nach oben).\n2. „Zum Home-Bildschirm“ wählen.\n3. Oben rechts auf „Hinzufügen“ tippen.'+(AC.isFresh(P)?'':'\nDort fängst du neu an. Deinen Spielstand kannst du über ein zweites Gerät mitnehmen: Einstellungen, SPIELSTAND UMZIEHEN.'));
}
// Fertige Android-App (wird von GitHub automatisch gebaut), nur auf der GitHub-Seite und nicht auf dem iPhone
(function(){const m=/^([\w-]+)\.github\.io$/.exec(location.hostname),repo=location.pathname.split('/')[1];
  if(!m||!repo||isIOS||window.Capacitor)return;const a=$('setApk');a.href='https://github.com/'+m[1]+'/'+repo+'/releases/download/android/ArenaClash.apk';a.hidden=false;})();
$('installBtn').onclick=doInstall;$('setInstall').onclick=()=>{$('settings').classList.remove('on');doInstall();};

/* ================= Neue Fassungen (update.js) ================= */
const UP=AC.Update,shortV=v=>v.replace(/\.0$/,'');let hand=-1e9;
for(const ev of['pointerdown','keydown'])addEventListener(ev,()=>{hand=performance.now();},true);
function verInfo(){$('homeVer').textContent='Version '+shortV(AC.VERSION);$('verInfo').textContent='Version '+AC.VERSION+(standalone()||window.Capacitor?' · App':' · Browser')+(UP.ready||UP.apk?' · Version '+shortV(UP.ready||UP.apk)+' ist da':UP.same?' · Das ist die neueste':'');}
/* Band über der Figur: Eine neue Fassung liegt bereit (antippen lädt sie), sonst nach einem Update bis zur ersten Runde: Was ist neu? Wer hier noch nie gespielt hat, kann seinen Spielstand von einem anderen Gerät holen */
const otherDev=()=>!prost()&&AC.isFresh(P);let appSpaeter=false;const altApp=()=>UP.wlan&&!appSpaeter;   // alte App-Datei auf Android 17: Das eigene WLAN ist gesperrt (update.js)
function newsBar(){const b=$('newsBar'),v=UP.ready||UP.apk,w=!v&&altApp(),n=!v&&!w&&P.news&&!prost(),o=!v&&!w&&!n&&otherDev();b.hidden=!v&&!w&&!n&&!o;b.classList.toggle('upd',!!v||w);b.textContent=v?'Version '+shortV(v)+' laden':w?'Neue App laden':n?'Neu in '+shortV(AC.VERSION):o?'Schon woanders gespielt?':'';newYearBar();verInfo();}
if(P.ver!==AC.VERSION){P.news=P.ver||P.games>0?1:0;P.ver=AC.VERSION;save();}
function openNews(){
  $('newsList').innerHTML=AC.NEWS.map(n=>({v:n.v,t:n.t.filter(x=>AC.LADEN!=='ios'||!/Android|Browser/.test(x))})).filter(n=>n.t.length).slice(0,5).map(n=>'<h3>Version '+n.v+'</h3><ul>'+n.t.map(x=>'<li>'+x+'</li>').join('')+'</ul>').join('');
  P.news=0;save();newsBar();$('news').classList.add('on');$('news').firstElementChild.scrollTop=0;
}
$('newsOk').onclick=()=>$('news').classList.remove('on');$('homeVer').onclick=openNews;$('newsBtn').onclick=()=>{$('settings').classList.remove('on');openNews();};
$('newsBar').onclick=()=>{if(UP.ready)location.reload();else if(UP.apk)window.open(AC.LADEN?'https://play.google.com/store/apps/details?id=de.meiss.arenaclash':APK_URL,'_blank');
  else if(altApp())confirmBox('Android 17 lässt deine ältere App nicht ins eigene WLAN. Mit Freunden im selben WLAN klappt es dann oft nicht.\nDie neue App jetzt laden? Installier sie einfach über die alte, dein Fortschritt bleibt.',false,true).then(y=>{if(y)window.open(APK_URL,'_blank');else{appSpaeter=true;newsBar();}});
  else if(!P.news&&otherDev())moOpen('recv');else openNews();};
/* Von selbst neu laden nur, wenn es niemanden stört: auf dem Startbildschirm, ohne Fenster, und seit ms Millisekunden hat niemand getippt. Je Fassung höchstens einmal, sonst drehte es sich im Kreis */
const resting=ms=>!S&&!L&&!joining&&screen==='home'&&!document.hidden&&!document.querySelector('.modal.on')&&performance.now()-hand>ms;
function freshen(v){try{if(sessionStorage.getItem('ac_rl')===v)return;sessionStorage.setItem('ac_rl',v);}catch(e){return;}location.reload();}
async function seekUpdate(every){
  if(localTest||location.protocol==='file:'||Date.now()-UP.at<every)return;
  const v=await UP.check();newsBar();if(v&&resting(2500))freshen(v);
}
setTimeout(()=>seekUpdate(0),1200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)seekUpdate(60000);});   // aus dem Hintergrund zurück
setInterval(()=>{if(document.hidden)return;if(UP.ready){if(resting(40000))freshen(UP.ready);}else seekUpdate(1200000);},20000);
if(window.Capacitor)setTimeout(()=>{try{localStorage.removeItem('ac_start');}catch(e){}},900);   // die geladene Fassung läuft (siehe Kopf von index.html)
updateInstall();

show('home',false);
document.fonts&&document.fonts.ready.then(()=>{if(screen==='home')renderHome();});
/* Einladung annehmen, auch mitten in einer Runde gegen Bots (die App läuft oft schon, wenn man auf einen Link tippt) */
function enterRoom(code){
  if(code[0]==='0'){moHere(code);return;}   // Spielstand holen
  if(L&&L.code===code)return;if(L)exitRoom();
  document.querySelectorAll('.modal.on').forEach(e=>e.classList.remove('on'));if(S){S=null;releaseWake();}
  navStack.length=0;navStack.push('home');show('friends',false);$('joinCode').value=code;$('fStatus').textContent='Verbinde mit Raum '+code+' …';setTimeout(()=>{if(!L)joinRoom(true);},400);
}
window.acLink=()=>nativ('link').then(r=>{if(r&&/^[A-Z0-9]{5}$/.test(r.code))enterRoom(r.code);}).catch(()=>{});   // ruft die App auch selbst auf, wenn ein Link kommt, während das Spiel läuft
/* Einladungslink auf Android im Browser geöffnet: Wer die App hat, kann mit seinem eigenen Spielstand dort weitermachen. Ohne App landet man wieder hier */
function openApp(code){closeRoom();setTimeout(()=>window.open('intent://raum/'+code+'#Intent;scheme=arenaclash;S.browser_fallback_url='+encodeURIComponent(APP_URL+'?raum='+code)+';end','_self'),200);}
// Einladungslink (…?raum=CODE): direkt dem Raum beitreten
(function(){if(/[?&]go=friends/.test(location.search))show('friends');   // Kurzbefehl der installierten App
  if(/[?&]karte=/.test(location.search)){const k=AC.mapLink(location.search);   // Link zu einer Karte (…?name=NAME&karte=CODE)
    try{history.replaceState(null,'',location.pathname+(localTest?'?local=1':''));}catch(e){}
    setTimeout(()=>{if(S||L)return;if(k)gotMap(k);else toast('In diesem Link steckt keine ganze Karte. Lass ihn dir noch einmal schicken.',5000);},60);return;}
  const m=/[?&](?:raum|room)=([A-Za-z0-9]{5})/.exec(location.search);let code=m&&m[1].toUpperCase();
  // Handys laden die Seite nach dem Wechseln der App manchmal neu: dann zurück in den Raum, in dem man eben noch war
  if(!code)try{const r=JSON.parse(sessionStorage.getItem('ac_room')||'null');if(r&&/^[A-Z0-9]{5}$/.test(r.code)&&Date.now()-r.t<(r.host?600000:180000)){if(r.host&&MODES[r.mode]){show('friends');createRoom(r);return;}code=r.code;}}catch(e){}
  if(!code)return;
  if(m)try{history.replaceState(null,'',location.pathname+(localTest?location.search.replace(/[?&](?:raum|room)=[^&]*/,'').replace(/^&/,'?'):''));}catch(e){}
  if(m&&/android/i.test(navigator.userAgent)&&!window.Capacitor&&!standalone())try{if(!sessionStorage.getItem('ac_app')){sessionStorage.setItem('ac_app','1');offerApp=1;}}catch(e){}
  enterRoom(code);})();
if(/[?&]app=fehlt/.test(location.search)){try{history.replaceState(null,'',location.pathname);}catch(e){}
  confirmBox('Auf diesem Handy fehlt die App noch, oder sie ist zu alt. Willst du sie jetzt laden?\nInstallier sie und starte sie einmal. Danach machst du hier weiter: Einstellungen, SPIELSTAND UMZIEHEN.',false,true).then(y=>{if(y)location.href=APK_URL;});}
if(window.Capacitor){window.acBack=goBack;acLink();const wach=()=>{if(!document.hidden)acLink();};addEventListener('focus',wach);document.addEventListener('visibilitychange',wach);}   // beim Zurückkommen noch einmal nachfragen: Ein sehr langsames Handy verschluckt sonst den Ruf der App
friendRun();
{const l=AC.claimBrawlers(P);if(l.length){heroQ.push(...l);save();}}   // wer die Bedingung schon vor diesem Start erfüllt hat, zum Beispiel nach dem Update
setTimeout(()=>{if(!isOn('mapWin')&&!tellRanks())tellMoved();},700);
requestAnimationFrame(loop);

/* Test-Zugriff */
window.__ac={renderer,gfx,openSettings,FR,get bd(){return bd;},get S(){return S;},get L(){return L;},get P(){return P;},get cam(){return cam;},get ui(){return ui;},get fx(){return fx;},startOffline,startTraining,show,set lvl(l){testLvl=l;},portrait:animPortrait,podGot,get pd(){return pd;},get demo(){return demo;},demoStep(n){for(let i=0;i<n&&demo;i++)demoTick(1/60);},
  step(n,dt=1/60){for(let i=0;i<n&&S;i++){stepGame(dt);}if(S)drawGame(clock);},
  setP(o){Object.assign(P,o);save();}};
})();
