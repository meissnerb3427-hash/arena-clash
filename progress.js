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
  bollwerk:{n:5,  text:'Besiege König Groll bis Stufe 5',             have:P=>AC.bossTop(P)},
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
/* Alles, was eine Runde für Truhen und neue Brawler bringt. m = {res, me, friends, easy (AC.easyK), all = alle drei Tagesaufgaben gerade geschafft, rank = Rückgabe von AC.recordRound, boss = von AC.bossWin}.
   {keys, chests:[{kind, why:'keys'|'road'|'task'|'rank'|'boss'}], neu:[…]} */
AC.roundGifts=function(P,m,rnd=Math.random){
  const l=[],add=(why,kinds)=>{for(const kind of kinds)l.push({kind,why});},keys=AC.keysFor(m.res,m.me,m.friends,m.easy);
  add('keys',AC.addKeys(P,keys,rnd));add('road',AC.roadChests(P,rnd));
  if(m.all)add('task',[AC.addChest(P,AC.rollChest('silber',rnd))]);
  if(m.rank)for(let i=m.rank.from+1;i<=m.rank.to;i++)add('rank',[AC.addChest(P,AC.RANKS[i].chest)]);
  if(m.boss&&m.boss.first)add('boss',[AC.addChest(P,AC.bossChest(m.res.boss.lvl))]);
  return{keys,chests:l,neu:AC.claimBrawlers(P)};
};
AC.bossChest=lvl=>lvl>=9?'gold':lvl>=5?'silber':'holz';

/* ================= Stärke der Bots =================
   Von selbst passend: aus allen Trophäen (tro[i] = ab hier Stufe i+1) und dem Rang des gewählten Brawlers (rank), damit man neue Brawler in Ruhe ausprobieren kann.
   Beim Rang Meister mit vielen Trophäen ist Stufe max erreicht: anspruchsvoll, aber leichter als die 10. Die gibt es nur von Hand */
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
})();
