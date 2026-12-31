/* Arena Clash – Fortschritt: Level je Brawler, Truhen, Freischalten und die Stärke der Bots nach Trophäen. Kein DOM, läuft auch in Node (tests/progress.cjs, tools/wirtschaft.cjs).
   Grundsätze: Alles kommt durchs Spielen, nichts kostet echtes Geld, und nichts wird wieder weggenommen. Glück gibt es nur in den Truhen. Dort stehen die Chancen dabei,
   und spätestens in der AC.CHEST.pity. Truhe ohne neuen Brawler ist sicher einer drin.
   Im Profil P: own = {funke:1} freigeschaltete Brawler · lv = {funke:3} Level · xp = {funke:12} Punkte für das nächste Level · keys = Schlüssel für die nächste Truhe ·
   chests = ['holz','gold'] wartende Truhen · pity = Truhen seit dem letzten neuen Brawler · top = höchster Trophäenstand · box = geöffnete Truhen */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC,BR=AC.BRAWLERS,clamp=AC.clamp;

/* ================= Level =================
   Jedes Level bringt up mehr Leben und Schaden (auch Heilung, Super und Trick). xp und coins: [i] = Kosten von Level i auf Level i+1. **Hier wird gebalanct** (node tools/wirtschaft.cjs) */
AC.LEVEL={max:10,up:.05,
  xp:   [0,10,20,35,55,80,110,150,200,260],
  coins:[0,40,100,200,350,550,800,1100,1500,2000],
  spare:2};                                          // XP, die ein Brawler auf dem höchsten Level nicht mehr braucht, werden zu so vielen Münzen
const LV=AC.LEVEL;
AC.validLevel=l=>clamp(l|0,1,LV.max);                // Netz-Nachrichten und alte Speicherstände
AC.power=l=>1+LV.up*(AC.validLevel(l)-1);
AC.levelOf=(P,k)=>AC.validLevel((P.lv||{})[k]||1);
/* Wie weit ist ein Brawler? need, coins = Kosten für das nächste Level, full = genug XP, can = geht jetzt sofort */
AC.levelInfo=function(P,k){
  const lv=AC.levelOf(P,k),max=lv>=LV.max,have=max?0:(P.xp||{})[k]|0,need=max?0:LV.xp[lv],coins=max?0:LV.coins[lv],full=!max&&have>=need&&AC.owns(P,k);
  return{lv,max,have,need,coins,full,can:full&&(P.coins||0)>=coins};
};
AC.levelUp=function(P,k){
  const i=AC.levelInfo(P,k);if(!i.can)return false;
  P.coins-=i.coins;P.xp[k]=i.have-i.need;(P.lv=P.lv||{})[k]=i.lv+1;return true;
};
/* So viele XP kann ein Brawler noch brauchen */
AC.xpRoom=function(P,k){let s=-((P.xp||{})[k]|0);for(let l=AC.levelOf(P,k);l<LV.max;l++)s+=LV.xp[l];return Math.max(0,s);};
/* Zahlen in den Texten (atk, sup, Trick) auf ein Level umrechnen: Alles ab 100 ist Schaden oder Heilung */
AC.textAt=(t,lv)=>t.replace(/\d{3,}/g,n=>String(Math.round(n*AC.power(lv))));

/* ================= Freischalten =================
   Drei Wege: Trophäen (unlock in data.js), eine Aufgabe (way:'task') oder Glück in den Truhen (way:'box' mit Seltenheit rar). Wer frei ist, bleibt frei (P.own), auch wenn man Trophäen verliert.
   Aufgaben zählen alles mit, was man schon gemacht hat. have(P) = Stand */
AC.RARITY={selten:{name:'Selten',color:'#4fa8ff'},episch:{name:'Episch',color:'#b56cff'},legendaer:{name:'Legendär',color:'#ffb020'}};
AC.RARE_KEYS=Object.keys(AC.RARITY);
const wins=(P,m)=>{const o=P.st&&P.st.m&&P.st.m[m];return o?o.w:0;};
AC.QUESTS={
  mira:    {n:150,text:'Besiege 150 Gegner',                          have:P=>P.st?P.st.k:0},
  wirbel:  {n:6,  text:'Gewinne in jedem der 6 Modi einmal',          have:P=>AC.MODE_KEYS.filter(m=>wins(P,m)>0).length},
  bollwerk:{n:5,  text:'Besiege den Boss bis Stufe 5',             have:P=>AC.bossTop(P)},
  buddel:  {n:25, text:'Öffne 25 Truhen',                             have:P=>P.box|0}
};
/* Bosskampf: höchste besiegte Stufe. Spielen kann man alle bis eins darüber */
AC.bossTop=P=>Math.max(0,...Object.keys(P.boss||{}).map(Number));
AC.starter=k=>BR[k].unlock===0;
AC.owns=(P,k)=>!!BR[k]&&(AC.starter(k)||!!(P.own||{})[k]);
AC.owned=P=>AC.BRAWLER_KEYS.filter(k=>AC.owns(P,k));
AC.boxBrawlers=r=>AC.BRAWLER_KEYS.filter(k=>BR[k].way==='box'&&(!r||BR[k].rar===r));
/* Wie bekommt man ihn? {t:'start'|'tro'|'task'|'box', n = Ziel, have = Stand, text} */
AC.wayOf=function(P,k){
  const b=BR[k];if(AC.starter(k))return{t:'start',n:1,have:1,text:'Von Anfang an dabei'};
  if(b.way==='task'){const q=AC.QUESTS[k];return{t:'task',n:q.n,have:Math.min(q.n,Math.floor(q.have(P))),text:q.text};}
  if(b.way==='box')return{t:'box',n:1,have:0,rar:b.rar,text:AC.RARITY[b.rar].name+' in Truhen'};
  return{t:'tro',n:b.unlock,have:Math.min(b.unlock,P.trophies||0),text:'Ab '+b.unlock+' Trophäen'};
};
/* Nachsehen, wer inzwischen erspielt ist (Trophäen, Aufgaben). Zurück kommen die Neuen */
AC.claimBrawlers=function(P){
  const l=AC.BRAWLER_KEYS.filter(k=>{if(AC.owns(P,k)||BR[k].way==='box')return false;const w=AC.wayOf(P,k);return w.have>=w.n;});
  for(const k of l)(P.own=P.own||{})[k]=1;return l;
};

/* ================= Truhen =================
   Schlüssel gibt es für jede Runde, mit AC.KEYS.chest Schlüsseln kommt eine Truhe. Welche, entscheidet das Glück (p). Dazu kommen Truhen für den Trophäenweg, alle drei Tagesaufgaben, Ränge und neue Boss-Stufen.
   coins = Münzen von bis, packs = für so viele Brawler sind XP drin, xp = je Brawler von bis, neu = Chance auf einen neuen Brawler je Seltenheit (RARE_KEYS) */
AC.CHESTS={
  holz:    {name:'Holztruhe',    p:.62, coins:[20,40],  packs:1,xp:[8,12], neu:[.02,.008,.002],color:'#c98a4a'},
  silber:  {name:'Silbertruhe',  p:.26, coins:[40,80],  packs:2,xp:[10,16],neu:[.04,.016,.004],color:'#c3d0e4'},
  gold:    {name:'Goldtruhe',    p:.095,coins:[100,180],packs:3,xp:[16,26],neu:[.1,.05,.015],  color:'#ffcf3a'},
  kristall:{name:'Kristalltruhe',p:.025,coins:[250,400],packs:4,xp:[28,44],neu:[.3,.2,.1],     color:'#7fe8ff'}
};
AC.CHEST_KEYS=Object.keys(AC.CHESTS);
AC.CHEST={pity:30,own:.5,max:80};                    // pity = Garantie, own = so oft gehen die ersten XP an den gerade gewählten Brawler, max = so viele Truhen warten höchstens
AC.KEYS={chest:10,win:3,draw:2,loss:1,place:[4,3,2,2,1,1],friends:1,sec:20};   // friends = mit Freunden so viele mehr, sec = kürzere Runden bringen keine
const between=([a,b],rnd)=>a+Math.floor(rnd()*(b-a+1));
/* Welche Truhe? min = mindestens diese */
AC.rollChest=function(min='holz',rnd=Math.random){
  const l=AC.CHEST_KEYS.slice(Math.max(0,AC.CHEST_KEYS.indexOf(min)));let r=rnd()*l.reduce((s,k)=>s+AC.CHESTS[k].p,0);
  for(const k of l){r-=AC.CHESTS[k].p;if(r<0)return k;}return l[0];
};
/* Truhe dazulegen (liegen schon zu viele da, wird die schlechteste ersetzt) */
AC.addChest=function(P,kind){
  P.chests=P.chests||[];P.chests.push(kind);const i=k=>AC.CHEST_KEYS.indexOf(k);
  if(P.chests.length>AC.CHEST.max)P.chests.splice(P.chests.reduce((b,k,j)=>i(k)<i(P.chests[b])?j:b,0),1);
  return kind;
};
/* Leichtere Bots als die eigene Stufe (von Hand einstellbar) bringen weniger Trophäen und Schlüssel */
AC.easyK=(lvl,auto)=>lvl>=auto-1?1:Math.max(.25,1-.2*(auto-1-lvl));
AC.keysFor=function(res,me,friends,k=1){
  const K=AC.KEYS;if((res.sec||0)<K.sec)return 0;
  const n=res.mode==='showdown'?K.place[clamp((me.rank||1)-1,0,5)]:res.winTeam===-1?K.draw:res.winTeam===me.team?K.win:K.loss;return Math.max(1,Math.round((n+(friends?K.friends:0))*k));
};
/* Schlüssel gutschreiben. Zurück kommen die Truhen, die dafür dazugekommen sind */
AC.addKeys=function(P,n,rnd=Math.random){
  const l=[];P.keys=(P.keys|0)+n;while(P.keys>=AC.KEYS.chest){P.keys-=AC.KEYS.chest;l.push(AC.addChest(P,AC.rollChest('holz',rnd)));}return l;
};
/* XP für einen Brawler. Was er nicht mehr brauchen kann, wird zu Münzen */
AC.addXp=function(P,k,n){
  const e=Math.min(n,AC.xpRoom(P,k)),coins=(n-e)*LV.spare;P.xp=P.xp||{};if(e)P.xp[k]=(P.xp[k]|0)+e;P.coins=(P.coins||0)+coins;return{k,n:e,coins};
};
/* Einen neuen Brawler aus den Truhen ziehen, null = keiner. neu = Chancen je Seltenheit; ist in einer Seltenheit schon alles da, bringt sie nichts mehr. sure = Garantie: irgendeiner, seltene seltener */
function pickNew(P,neu,sure,rnd){
  const frei=AC.RARE_KEYS.map(r=>AC.boxBrawlers(r).filter(k=>!AC.owns(P,k)));let r=rnd();
  if(sure)r*=neu.reduce((s,p,i)=>s+(frei[i].length?p:0),0);
  for(let i=0;i<neu.length;i++){if(sure&&!frei[i].length)continue;r-=neu[i];if(r<0)return frei[i].length?frei[i][Math.floor(rnd()*frei[i].length)]:null;}
  return sure?frei.flat().pop()||null:null;
}
/* Truhe i öffnen. Alles ist sofort gutgeschrieben, die Animation zeigt es nur noch. {kind, coins, packs:[{k,n,coins}], neu:'schatten'|null, sure = war die Garantie} */
AC.openChest=function(P,i=0,rnd=Math.random){
  const kind=(P.chests||[])[i],c=AC.CHESTS[kind];if(!c)return null;P.chests.splice(i,1);P.box=(P.box|0)+1;
  const coins=between(c.coins,rnd),packs=[],sure=(P.pity|0)+1>=AC.CHEST.pity,neu=pickNew(P,c.neu,sure,rnd);P.coins=(P.coins||0)+coins;
  // XP: gern für den Brawler, der gerade gewählt ist, sonst für irgendeinen, der noch welche braucht
  const pool=AC.owned(P).filter(k=>AC.xpRoom(P,k)>0);
  for(let j=0;j<c.packs;j++){
    const l=pool.filter(k=>!packs.some(p=>p.k===k)),k=!l.length?null:!j&&l.includes(P.sel)&&rnd()<AC.CHEST.own?P.sel:l[Math.floor(rnd()*l.length)],n=between(c.xp,rnd);
    if(k)packs.push(AC.addXp(P,k,n));else{P.coins+=n*LV.spare;packs.push({k:null,n:0,coins:n*LV.spare});}
  }
  if(neu){(P.own=P.own||{})[neu]=1;P.pity=0;}else P.pity=AC.boxBrawlers().some(k=>!AC.owns(P,k))?(P.pity|0)+1:0;
  return{kind,coins,packs,neu,sure:sure&&!!neu};
};

/* ================= Trophäenweg =================
   Für jeden neuen Höchststand: alle step Trophäen eine Truhe (mindestens Silber), alle big eine bessere. Dazwischen warten die Brawler */
AC.ROAD={step:50,big:250};
AC.roadChests=function(P,rnd=Math.random){
  const l=[],old=P.top|0,now=P.trophies|0;if(now<=old)return l;P.top=now;
  for(let t=(Math.floor(old/AC.ROAD.step)+1)*AC.ROAD.step;t<=now;t+=AC.ROAD.step)l.push(AC.addChest(P,AC.rollChest(t%AC.ROAD.big?'silber':'gold',rnd)));
  return l;
};
/* Was kommt als Nächstes? {at, from, k = Brawler oder null, chest = Truhe oder null}. Truhen gibt es nur für einen neuen Höchststand */
AC.roadNext=function(P){
  const t=P.trophies|0,top=Math.max(t,P.top|0),S=AC.ROAD.step,at1=(Math.floor(top/S)+1)*S,k=AC.BRAWLER_KEYS.filter(k=>!AC.owns(P,k)&&!BR[k].way&&BR[k].unlock>t).sort((a,b)=>BR[a].unlock-BR[b].unlock)[0];
  const at=k&&BR[k].unlock<=at1?BR[k].unlock:at1,marks=AC.BRAWLER_KEYS.filter(k=>!BR[k].way).map(k=>BR[k].unlock);for(let s=0;s<at;s+=S)marks.push(s);
  return{at,from:Math.max(...marks.filter(m=>m<at&&m<=t)),k:k&&at===BR[k].unlock?k:null,chest:at===at1?(at%AC.ROAD.big?'silber':'gold'):null};
};
/* Alles, was eine Runde für Truhen und neue Brawler bringt. m = {res, me, friends, easy (AC.easyK), all = alle drei Tagesaufgaben gerade geschafft, ev = Tages-Event gerade geschafft, rank = Rückgabe von AC.recordRound, boss = von AC.bossWin}.
   {keys, chests:[{kind, why:'keys'|'road'|'task'|'event'|'rank'|'boss'}], neu:[…]} */
AC.roundGifts=function(P,m,rnd=Math.random){
  const l=[],add=(why,kinds)=>{for(const kind of kinds)l.push({kind,why});},keys=AC.keysFor(m.res,m.me,m.friends,m.easy);
  add('keys',AC.addKeys(P,keys,rnd));add('road',AC.roadChests(P,rnd));
  if(m.all)add('task',[AC.addChest(P,AC.rollChest('silber',rnd))]);
  if(m.ev)add('event',[AC.addChest(P,AC.rollChest('silber',rnd))]);
  if(m.rank)for(let i=m.rank.from+1;i<=m.rank.to;i++)add('rank',[AC.addChest(P,AC.RANKS[i].chest)]);
  if(m.boss&&m.boss.first)add('boss',[AC.addChest(P,AC.bossChest(m.res.boss.lvl))]);
  return{keys,chests:l,neu:AC.claimBrawlers(P)};
};
AC.bossChest=lvl=>lvl>=9?'gold':lvl>=5?'silber':'holz';

/* ================= Stärke der Bots =================
   Von selbst passend: aus allen Trophäen (tro[i] = ab hier Stufe i+1) und dem Rang des gewählten Brawlers (rank), damit man neue Brawler in Ruhe ausprobieren kann.
   Beim Rang Meister mit vielen Trophäen ist Stufe max erreicht: anspruchsvoll, aber leichter als die 10. Stufe 9 und 10 gibt es nur im Raum mit Freunden, dort stellt der Gastgeber ein */
AC.BOT_AUTO={tro:[0,20,60,130,240,400,650,1000],rank:[1,2.5,3.5,4.5,5.5,6.5,8],mix:.4,max:8};
AC.autoLevel=function(P,k=P.sel){
  const A=AC.BOT_AUTO,t=P.trophies|0;let i=0;while(i<A.tro.length-1&&t>=A.tro[i+1])i++;
  const l=i+1+(i<A.tro.length-1?(t-A.tro[i])/(A.tro[i+1]-A.tro[i]):0);
  return clamp(Math.round(l*(1-A.mix)+A.rank[AC.rankOf(P,k)]*A.mix),1,A.max);
};
/* Level der Bots zu einer Bot-Stufe: Stufe 1 = Level 1, Stufe 8 = Level 6, Stufe 10 = Level 7 bis 8. Nie mehr als eins über dem eigenen (mine), sonst hätten neue Brawler keine Chance. Wer fleißig levelt, ist im Vorteil */
AC.botLevel=(lvl,mine,rnd=Math.random)=>AC.validLevel(Math.min(Math.round(1+(lvl-1)*.72+(rnd()-.5)*1.6),mine+1));

/* ================= Umzug alter Spielstände =================
   Bis v3.13 waren Brawler nur nach Trophäen gesperrt (OLD), und ein Schalter machte alle frei. Jetzt behält jeder, was er erspielt oder wirklich gespielt hat.
   Dafür gibt es ein Startlevel nach dem Rang und Truhen zum Ausprobieren. moved = einmal davon erzählen */
const OLD={flora:30,volt:60,gummi:80,glut:100,mira:125,frost:150,wirbel:185,rex:220,schatten:260,bumm:300,bollwerk:350,stachel:400};
AC.WELCOME=['gold','silber','silber'];
AC.moveProfile=function(P){
  if(P.own)return null;
  const s=P.st||{b:{}},played=k=>!!(s.b[k]&&(s.b[k].n||s.b[k].p))||(P.bt||{})[k]>0||((P.skins||{})[k]||[]).length>0,S=P.settings||{},all=!!S.all;
  P.own={};P.lv={};P.xp={};P.keys=0;P.chests=[];P.pity=0;P.box=0;P.top=P.trophies|0;delete S.all;
  if(!(P.games>0))return null;
  for(const k in OLD)if(P.trophies>=OLD[k]||played(k))P.own[k]=1;
  for(const k of AC.BRAWLER_KEYS){const r=AC.rankOf(P,k);if(r&&AC.owns(P,k))P.lv[k]=1+r;}
  for(const c of AC.WELCOME)AC.addChest(P,c);
  return P.moved={all:all?1:0,lv:Object.keys(P.lv).length};
};

/* ================= Umzug auf ein anderes Gerät =================
   Neues Handy, oder vom Browser in die App: Das neue Gerät legt den Spielstand mit seinem eigenen zusammen (mergeProfile), danach fängt das alte neu an (afterMove).
   Einfach kopieren geht nicht, sonst könnte man alle Brawler verschenken.
   id = Kennung eines Spielstands, had = Kennungen, die schon hineingezählt sind. Kommt derselbe noch einmal an (Leitung im falschen Moment weg), wird nichts doppelt gezählt */
AC.newId=()=>Array.from({length:12},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random()*31)]).join('');
const isO=o=>!!o&&typeof o==='object'&&!Array.isArray(o),nn=(v,max=1e8)=>{v=Math.round(+v);return v>0?Math.min(v,max):0;},isId=s=>typeof s==='string'&&/^[a-z0-9]{6,20}$/.test(s);
const perK=(o,f)=>{const r={};if(isO(o))for(const k of AC.BRAWLER_KEYS){const v=f(o[k],k);if(v)r[k]=v;}return r;};
/* Was über die Leitung kam, auf bekannte Felder und mögliche Werte bringen. null = das ist kein Spielstand */
AC.cleanProfile=function(o){
  if(!isO(o)||!isO(o.own)||!isO(o.st)||!isId(o.id))return null;
  const S=o.st,flag=(q,max)=>{const r={};if(isO(q))for(const k of Object.keys(q).slice(0,80))if(/^\w{1,24}$/.test(k)&&typeof q[k]==='number')r[k]=nn(q[k],max);return r;},st=AC.newStats();
  for(const k of Object.keys(st))if(typeof st[k]==='number')st[k]=nn(S[k],1e10);if(S.old)st.old=1;
  st.b=perK(S.b,b=>isO(b)&&{p:nn(b.p),n:nn(b.n),w:nn(b.w)});for(const m of AC.MODE_KEYS){const v=isO(S.m)&&S.m[m];if(isO(v))st.m[m]={n:nn(v.n),w:nn(v.w)};}
  const boss={};if(isO(o.boss))for(let l=1;l<=10;l++){const s=nn(o.boss[l],9999);if(s)boss[l]=s;}
  const D=o.day,day=isO(D)&&nn(D.d)&&Array.isArray(D.p)?{d:nn(D.d),p:[0,1,2].map(i=>nn(D.p[i])),all:D.all?1:0}:null,skin=q=>perK(q,(i,k)=>AC.validSkin(k,i));
  const P={id:o.id,had:(Array.isArray(o.had)?o.had:[]).filter(isId).slice(-40),name:String(o.name||'').replace(/[<>&"']/g,'').trim().slice(0,12),sel:AC.BRAWLER_KEYS.includes(o.sel)?o.sel:'funke',
    trophies:nn(o.trophies,1e5),top:nn(o.top,1e5),coins:nn(o.coins),games:nn(o.games),wins:nn(o.wins),bt:perK(o.bt,v=>nn(v,1e5)),st,
    own:perK(o.own,(v,k)=>v&&!AC.starter(k)?1:0),lv:perK(o.lv,v=>v?AC.validLevel(v):0),xp:perK(o.xp,v=>nn(v,1e4)),keys:nn(o.keys,AC.KEYS.chest-1),box:nn(o.box,1e6),pity:nn(o.pity,AC.CHEST.pity-1),
    chests:(Array.isArray(o.chests)?o.chests:[]).filter(c=>typeof c==='string'&&AC.CHEST_KEYS.includes(c)).slice(0,AC.CHEST.max),
    skins:perK(o.skins,(l,k)=>{l=Array.isArray(l)?[1,2].filter(i=>l.includes(i)):[];return l.length?l:null;}),skin:skin(o.skin),gifts:['xmas','party'].filter(g=>Array.isArray(o.gifts)&&o.gifts.includes(g)),giftY:nn(o.giftY,9999),partyY:nn(o.partyY,9999),
    boss,day,seen:flag(o.seen,1e6),settings:flag(o.settings,10),mode:AC.MODE_KEYS.includes(o.mode)?o.mode:'showdown',mix:o.mix?1:0,world:AC.THEME_KEYS.includes(o.world)?o.world:'',special:o.special===0?0:1,bl:nn(o.bl,10),bf:nn(o.bf,4),
    rule:o.rule==='*'||AC.isRule(o.rule)?o.rule:'',ev:isO(o.ev)&&nn(o.ev.d)?{d:nn(o.ev.d),n:nn(o.ev.n,1e5)}:null,cu:AC.cleanCup(o.cu),maps:AC.cleanMaps(o.maps),fid:AC.isFriendId(o.fid)?o.fid:'',fr:AC.cleanFriends(o.fr,o.fid),fx:AC.cleanGone(o.fx)};
  if(o.ur||typeof o.ver==='string'&&AC.warDabei(o))P.ur=1;if(o.hats)P.hats=1;if(isO(o.party))P.party=skin(o.party);if(isO(o.moved))P.moved={all:o.moved.all?1:0,lv:nn(o.moved.lv,99)};
  for(const k in P.skin)if(!AC.ownsSkin(P,k,P.skin[k]))delete P.skin[k];if(!AC.owns(P,P.sel))P.sel='funke';return P;
};
/* Wurde mit diesem Spielstand schon gespielt? */
AC.isFresh=P=>!(P.games>0||P.box>0||(P.chests||[]).length||P.trophies>0);
/* A = Spielstand dieses Geräts, B = der ankommende (aus cleanProfile). Zurück kommt ein neuer, A und B bleiben unberührt.
   Münzen, XP, Truhen und Statistik zählen zusammen, bei Trophäen und Leveln gilt der höhere Stand. Was der kleinere von zwei Leveln gekostet hat, gibt es als XP und Münzen zurück */
AC.mergeProfile=function(A,B){
  A=JSON.parse(JSON.stringify(A));B=JSON.parse(JSON.stringify(B));
  const neu=AC.isFresh(A),same=A.id===B.id||(A.had||[]).includes(B.id),hi=(a,b)=>Math.max(a||0,b||0),sum=same?hi:(a,b)=>(a||0)+(b||0),V=same&&B.games>A.games?B:A,R=neu?Object.assign({},A,B):Object.assign({},A),K=AC.BRAWLER_KEYS;
  // V: Ist es derselbe Spielstand, zählt bei Münzen, Schlüsseln und Truhen der, mit dem zuletzt mehr gespielt wurde. Sonst kämen schon ausgegebene zurück
  const each=(f,x,y)=>perK(Object.fromEntries(K.map(k=>[k,1])),(_,k)=>f((x||{})[k],(y||{})[k],k)),uni=(x,y)=>[...new Set([...(x||[]),...(y||[])])];
  if(neu){R.settings=Object.assign({},A.settings,B.settings);if(A.settings&&A.settings.flash===0)R.settings.flash=0;if(!R.name)R.name=A.name;}   // neues Gerät: Name und Einstellungen kommen mit. Sanfte Lichtblitze bleiben in jedem Fall sanft
  R.trophies=hi(A.trophies,B.trophies);R.top=Math.max(hi(A.top,B.top),R.trophies);R.bt=each(hi,A.bt,B.bt);R.games=sum(A.games,B.games);R.wins=sum(A.wins,B.wins);R.box=sum(A.box,B.box);R.pity=hi(A.pity,B.pity);
  R.coins=same?V.coins|0:(neu?Math.max(0,(A.coins|0)-AC.COINS.start):A.coins|0)+(B.coins|0);   // das Startguthaben des neuen Geräts zählt nicht mit
  R.own=each((a,b)=>a||b?1:0,A.own,B.own);R.boss={};for(let l=1;l<=10;l++){const t=[A,B].map(P=>(P.boss||{})[l]).filter(Boolean);if(t.length)R.boss[l]=Math.min(...t);}
  R.skins=each((a,b)=>{const l=uni(a,b);return l.length?l.sort():null;},A.skins,B.skins);R.skin=each((a,b)=>neu?b||a:a||b,A.skin,B.skin);if(A.ur||B.ur)R.ur=1;R.gifts=uni(A.gifts,B.gifts);R.giftY=hi(A.giftY,B.giftY);R.partyY=hi(A.partyY,B.partyY);
  R.maps=AC.cleanMaps([...(A.maps||[]),...(B.maps||[])]);   // eigene Karten (maps.js): alle, jede einmal
  Object.assign(R,AC.mergeFriends(A,B,same));   // Freunde (friends.js)
  R.seen={};for(const s of[A.seen||{},B.seen||{}])for(const k in s)R.seen[k]=hi(R.seen[k],s[k]);
  const a=A.day,b=B.day;R.day=a&&b&&a.d===b.d?{d:a.d,p:[0,1,2].map(i=>hi(a.p[i],b.p[i])),all:a.all||b.all?1:0}:b&&(!a||b.d>a.d)?b:a||null;
  const e=A.ev||{},f=B.ev||{};R.ev=e.d||f.d?{d:hi(e.d,f.d),n:sum(e.n,f.n)}:null;
  const g=A.cu,h=B.cu;R.cu=g||h?{n:sum(g&&g.n,h&&h.n),g:sum(g&&g.g,h&&h.g),d:hi(g&&g.d,h&&h.d),id:(g&&(!h||g.d>=h.d)?g:h).id}:null;   // Turniere
  // Statistik und Ränge. Steigt ein Brawler erst durch das Zusammenzählen auf, gibt es die Belohnung dafür
  const s=A.st||AC.newStats(),t=B.st||AC.newStats(),C=R.st=AC.newStats();for(const k of['k','d','dmg','sup','best','sec'])C[k]=sum(s[k],t[k]);C.runMax=hi(s.runMax,t.runMax);C.kMax=hi(s.kMax,t.kMax);C.run=hi(s.run,t.run);if(s.old||t.old)C.old=1;if(s.news)C.news=s.news;
  const add=(x,y,f)=>{const r={};for(const k of f)r[k]=sum((x||{})[k],(y||{})[k]);return r;};C.b=each((x,y)=>(x||y)&&add(x,y,['p','n','w']),s.b,t.b);for(const m of AC.MODE_KEYS)if((s.m||{})[m]||(t.m||{})[m])C.m[m]=add((s.m||{})[m],(t.m||{})[m],['n','w']);
  R.chests=same?(V.chests||[]).slice():[];if(!same)for(const c of[...(A.chests||[]),...(B.chests||[])])AC.addChest(R,c);
  for(const k of K)for(let i=AC.rankAt(hi(AC.rankPts(A,k),AC.rankPts(B,k)))+1;i<=AC.rankOf(R,k);i++){R.coins+=AC.RANKS[i].coins||0;AC.addChest(R,AC.RANKS[i].chest);}
  R.keys=0;AC.addKeys(R,same?V.keys|0:(A.keys|0)+(B.keys|0));
  // Level: Der höhere gilt. Beim Zusammenzählen kommt zurück, was der andere gekostet hat
  R.lv={};R.xp={};const cost=(l,t)=>t.slice(0,l).reduce((x,y)=>x+y,0);
  for(const k of K){const x=AC.levelOf(A,k),y=AC.levelOf(B,k),lo=Math.min(x,y),l=Math.max(x,y),xa=(A.xp||{})[k]|0,xb=(B.xp||{})[k]|0;if(l>1)R.lv[k]=l;
    const n=same?(x===y?V===A?xa:xb:x>y?xa:xb):xa+xb+cost(lo,LV.xp);if(!same)R.coins+=cost(lo,LV.coins);if(n)AC.addXp(R,k,n);}
  R.id=neu?B.id:A.id;R.had=uni([...(A.had||[]),A.id],[...(B.had||[]),B.id]).filter(i=>i&&i!==R.id).slice(-40);
  AC.claimBrawlers(R);if(!AC.owns(R,R.sel))R.sel='funke';if(B.moved&&!R.moved)R.moved=B.moved;return R;
};
/* Womit das alte Gerät danach weitermacht: Name und Einstellungen bleiben, das Spiel fängt von vorn an. Kein neues Startguthaben, und geöffnete Geschenke und Tagesaufgaben bleiben erledigt. Die Freunde ziehen mit um, hier gibt es dann eine neue Kennung */
AC.afterMove=P=>({id:AC.newId(),name:P.name,settings:P.settings,seen:P.seen,gifts:P.gifts,giftY:P.giftY,partyY:P.partyY,day:P.day,ev:P.ev?{d:P.ev.d,n:0}:null,cu:P.cu?{n:0,g:0,d:P.cu.d,id:P.cu.id}:null,ver:P.ver,world:P.world,special:P.special,rule:P.rule||'',maps:P.maps||[],coins:0,trophies:0,games:0,wins:0,own:{},st:AC.newStats()});
/* Kurz zusammengefasst, damit man vor dem Umzug sieht, was da kommt */
AC.sumUp=P=>({name:P.name||'',trophies:P.trophies|0,own:AC.owned(P).length,lv:AC.owned(P).reduce((m,k)=>Math.max(m,AC.levelOf(P,k)),1),coins:P.coins|0,chests:(P.chests||[]).length,games:P.games|0});
})();
