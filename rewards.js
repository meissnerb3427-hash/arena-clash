/* Arena Clash – Belohnungen: Münzen, Tagesaufgaben, Ränge, Skins und Jahreszeiten. Kein DOM, läuft auch in Node (tests/rewards.cjs).
   Grundsätze: Alles hier ist fest und vorhersehbar. Glück gibt es nur in den Truhen (progress.js), mit sichtbaren Chancen und Garantie.
   Kein echtes Geld, nichts wird wieder weggenommen, und kein Skin macht stärker. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC,BR=AC.BRAWLERS;

/* ================= Münzen ================= */
AC.COINS={
  start:100,                       // Startguthaben
  win:30,draw:20,loss:12,          // Team-Modi
  place:[32,24,18,13,10,8],        // Showdown, Platz 1 bis 6
  kill:1,killMax:10,               // je besiegtem Gegner, höchstens so viele je Runde
  friends:1.25,                    // mit mindestens einem Freund in der Runde
  task:60,allTasks:70,             // je Tagesaufgabe, und zusätzlich für alle drei
  gift:200,party:100,              // liegt im Weihnachtsgeschenk bzw. im Silvestergeschenk
  tut:50,                          // einmal für die Einführung auf dem Trainingsplatz
  bossPart:14,bossFirst:40         // Bosskampf: bei einer Niederlage zusätzlich je nach Schaden am Boss; einmal für jede neu besiegte Stufe
};
/* Münzen für eine Runde. me = eigene Zeile aus result.units. Schwerere Bots bringen mehr: Stufe 1 0,78-fach, Stufe 4 einfach, Stufe 10 1,45-fach */
AC.coinsFor=function(res,me,lvl,friends){
  const C=AC.COINS;let n=res.mode==='showdown'?C.place[AC.clamp((me.rank||1)-1,0,5)]:res.winTeam===-1?C.draw:res.winTeam===me.team?C.win:C.loss+(res.boss?C.bossPart*(1-res.boss.hp/100):0);
  n+=Math.min(C.killMax,me.kills||0)*C.kill;n*=.7+.075*AC.clamp(lvl||4,1,10);if(friends)n*=C.friends;
  return Math.round(n);
};
/* Bosskampf gewonnen: Ist die Stufe zum ersten Mal geschafft (dafür gibt es einmal Münzen) oder schneller als bisher? P.boss = {Stufe: beste Zeit in Sekunden} */
AC.bossWin=function(P,b){
  const r=P.boss=P.boss||{},old=r[b.lvl],first=!old,fast=!first&&b.sec<old,coins=first?AC.COINS.bossFirst:0;
  if(first||fast)r[b.lvl]=b.sec;P.coins+=coins;return{first,fast,old,coins};
};
/* Bester Spieler der Runde: Besiegte, Schaden, Tore, Zeit im Kreis, Platzierung und Sieg zählen */
AC.mvpOf=function(res){
  const sc=res.boss?u=>(u.dmg||0)/1500+(u.rev||0)*5+u.kills*.7:u=>u.kills*3+(u.dmg||0)/600+(u.goals||0)*5+(res.mode==='zone'?(u.hold||0)/5:0)+(res.mode==='showdown'?(7-(u.rank||6))*2:(res.winTeam===u.team?3:0));
  return res.units.reduce((a,b)=>sc(b)>sc(a)?b:a,res.units[0]);
};

/* ================= Statistik und Ränge =================
   Jede Runde bringt dem gespielten Brawler Rangpunkte. Feste Stufen mit festen Belohnungen: at = ab so vielen Punkten, coins = einmal Münzen, look = besonderer Look (Nummer in AC.SKINS).
   Punkte gehen nie verloren, und ein Rang macht nicht stärker. Eine Runde bringt auf Stufe 4 im Schnitt etwa 14 Punkte: Bronze nach 2 bis 3 Runden, Gold nach etwa 18, Meister nach gut 100 */
AC.RANKS=[
  {name:'Neuling', at:0},
  {name:'Bronze',  at:30,  coins:20, chest:'holz'},
  {name:'Silber',  at:100, coins:40, chest:'silber'},
  {name:'Gold',    at:250, look:4,   chest:'silber'},
  {name:'Platin',  at:500, coins:100,chest:'gold'},
  {name:'Diamant', at:900, coins:150,chest:'gold'},
  {name:'Meister', at:1500,coins:300,look:5,chest:'kristall'}
];
AC.RANK_PTS={win:12,draw:8,loss:6,place:[12,10,8,6,5,4],boss:4,kill:1,killMax:8,best:3};   // boss: bei einer Niederlage zusätzlich je nach Schaden am Boss
AC.rankAt=p=>AC.RANKS.reduce((r,x,i)=>p>=x.at?i:r,0);
AC.rankPts=(P,k)=>{const b=P.st&&P.st.b&&P.st.b[k];return b?b.p:0;};
AC.rankOf=(P,k)=>AC.rankAt(AC.rankPts(P,k));
AC.validRank=r=>AC.clamp(r|0,0,AC.RANKS.length-1);   // Netz-Nachrichten
AC.rankPoints=function(res,me,lvl,best){
  const C=AC.RANK_PTS;let n=res.mode==='showdown'?C.place[AC.clamp((me.rank||1)-1,0,5)]:res.winTeam===-1?C.draw:res.winTeam===me.team?C.win:C.loss+(res.boss?C.boss*(1-res.boss.hp/100):0);
  n+=Math.min(C.killMax,me.kills||0)*C.kill+(best?C.best:0);return Math.round(n*(.7+.075*AC.clamp(lvl||4,1,10)));   // schwerere Bots bringen mehr, wie bei den Münzen
};
/* P.st = Statistik: k Besiegte, d Tode, dmg Schaden, sup Supers, best = Runden als bester Spieler, sec Spielzeit, run und runMax = Siege in Folge, kMax = meiste Besiegte in einer Runde,
   b = {funke:{p Rangpunkte, n Runden, w Siege}}, m = {gems:{n,w}}. Runden und Siege insgesamt stehen weiter in P.games und P.wins.
   Wer schon vor v3.7 gespielt hat (old), bekommt Punkte für seine bisherigen Runden, verteilt nach den Trophäen je Brawler, höchstens bis kurz vor Meister. news = einmal davon erzählen */
/* Hat diese Figur die Runde gewonnen? */
AC.wonRound=(res,u)=>res.mode==='showdown'?u.rank===1:res.winTeam===u.team;
AC.newStats=()=>({k:0,d:0,dmg:0,sup:0,best:0,sec:0,run:0,runMax:0,kMax:0,b:{},m:{}});
AC.statsOf=function(P){
  if(P.st)return P.st;
  const s=P.st=AC.newStats();
  if(P.games>0){s.old=1;const l=Object.keys(P.bt||{}).filter(k=>BR[k]&&P.bt[k]>0),sum=l.reduce((a,k)=>a+P.bt[k],0),news={coins:0,l:[]};
    for(const k of l){const p=Math.min(1400,Math.round(Math.max(P.bt[k]*1.5,P.games*14*P.bt[k]/sum))),r=AC.rankAt(p);s.b[k]={p,n:0,w:0};
      if(r){news.l.push([k,r]);for(let i=1;i<=r;i++)news.coins+=AC.RANKS[i].coins||0;}}
    if(news.l.length){news.l.sort((a,b)=>b[1]-a[1]);P.coins=(P.coins||0)+news.coins;s.news=news;}}
  return s;
};
/* Gespielte Runde eintragen, m = {res, me, win, best, lvl}. Zurück kommt, was sich beim Rang getan hat (coins sind schon gutgeschrieben) */
AC.recordRound=function(P,m){
  const s=AC.statsOf(P),{res,me,win}=m,b=s.b[me.type]=s.b[me.type]||{p:0,n:0,w:0},o=s.m[res.mode]=s.m[res.mode]||{n:0,w:0},from=AC.rankAt(b.p),pts=AC.rankPoints(res,me,m.lvl,m.best);
  s.k+=me.kills||0;s.d+=me.deaths||0;s.dmg+=me.dmg||0;s.sup+=me.sup||0;s.sec+=res.sec||0;s.kMax=Math.max(s.kMax,me.kills||0);if(m.best)s.best++;
  if(win)s.run++;else if(res.winTeam!==-1||res.mode==='showdown')s.run=0;s.runMax=Math.max(s.runMax,s.run);   // ein Unentschieden beendet die Serie nicht
  b.n++;o.n++;if(win){b.w++;o.w++;}
  const old=b.p;b.p+=pts;const to=AC.rankAt(b.p);let coins=0,look=0;for(let i=from+1;i<=to;i++){coins+=AC.RANKS[i].coins||0;look=AC.RANKS[i].look||look;}
  P.coins=(P.coins||0)+coins;return{type:me.type,pts,old,p:b.p,from,to,coins,look,run:s.run};
};

/* ================= Tagesaufgaben =================
   Jeden Tag drei Aufgaben, für alle Spieler dieselben (man kann sie mit Freunden zusammen machen): eine allgemeine, eine für einen Modus
   und abwechselnd eine mit einem Brawler oder noch eine allgemeine. got(m) = Fortschritt aus einer Runde, m = {res, me, win, best, keys}.
   Die Ziele sind so gewählt, dass eine Aufgabe ein bis drei Runden dauert (mittlere Werte je Runde: Schaden 4.000 im Showdown bis 39.000 in der Edelsteinjagd,
   Supers 1 bis 13, Heilpilze 1, Edelsteine 16, Zeit im Kreis 16 s) */
const GEN=[
  {id:'win',  n:2,    text:'Gewinne 2 Runden',                       got:m=>m.win?1:0},
  {id:'kills',n:12,   text:'Besiege 12 Gegner',                      got:m=>m.me.kills},
  {id:'sup',  n:12,   text:'Setz 12-mal deinen Super ein',            got:m=>m.me.sup||0},
  {id:'play', n:4,    text:'Spiele 4 Runden',                        got:()=>1},
  {id:'dmg',  n:40000,text:'Mach 40.000 Schaden',                    got:m=>m.me.dmg||0},
  {id:'heal', n:3,    text:'Sammle 3 Heilpilze',                     got:m=>m.me.heal||0},
  {id:'best', n:1,    text:'Werde einmal bester Spieler der Runde',  got:m=>m.best?1:0},
  {id:'trick',n:12,   text:'Setz 12-mal deinen Trick ein',           got:m=>m.me.trk||0},
  {id:'keys', n:8,    text:'Sammle 8 Schlüssel',                     got:m=>m.keys||0},
  {id:'five', n:1,    text:'Besiege 5 Gegner in einer Runde',        got:m=>(m.me.kills||0)>=5?1:0}
];
const MOD=[
  {id:'m_gems',    mode:'gems',    n:20,text:'Edelsteinjagd: Sammle 20 Edelsteine',       got:m=>m.me.gem||0},
  {id:'m_ball',    mode:'ball',    n:2, text:'Torjagd: Schieß 2 Tore',                    got:m=>m.me.goals||0},
  {id:'m_showdown',mode:'showdown',n:1, text:'Showdown: Komm unter die besten 3',         got:m=>(m.me.rank||6)<=3?1:0},
  {id:'m_zone',    mode:'zone',    n:40,text:'Zonenkampf: Steh 40 Sekunden im Kreis',     got:m=>m.me.hold||0},
  {id:'m_boss',    mode:'boss',    n:1, text:'Bosskampf: Besiegt König Groll',           got:m=>m.win?1:0},
  {id:'m_bounty',  mode:'bounty',  n:10,text:'Kopfgeldjagd: Besiege 10 Gegner',           got:m=>m.me.kills}
];
const WHO=['junkie','brocken','funke','nova'].map(k=>({id:'b_'+k,type:k,n:2,text:'Spiele 2 Runden mit '+BR[k].name,got:()=>1}));   // nur Brawler, die von Anfang an frei sind
const NEW_TASK={trick:20813,keys:20819,five:20819};   // ab welchem Tag es neue allgemeine Aufgaben gibt
AC.TASK_POOL=[...GEN,...MOD,...WHO];
/* Laufende Nummer des Tages in der Zeitzone des Spielers */
AC.dayOf=(d=new Date())=>Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000);
AC.dailyTasks=function(day){
  // Neue Aufgaben gibt es erst ab einem späteren Tag, damit sich am Tag des Updates nichts ändert: den Bosskampf ab dem 25.12.2026, den Trick ab dem 26.12.2026, die Schlüssel und die fünf Gegner ab dem 1.1.2027
  const mod=day<20812?MOD.filter(t=>t.mode!=='boss'):MOD,gen=GEN.filter(t=>day>=(NEW_TASK[t.id]||0));
  const a=gen[day*3%gen.length],b=mod[day%mod.length],c=day%2?WHO[(day>>1)%WHO.length]:gen[(day*3+1+day%3)%gen.length];
  return[a,b,c];
};
/* Stand der heutigen Aufgaben. P.day = {d: Tag, p: Fortschritt je Aufgabe, all: Extra für alle drei schon bekommen} */
AC.tasksToday=function(P,day=AC.dayOf()){
  if(!P.day||P.day.d!==day||!Array.isArray(P.day.p))P.day={d:day,p:[0,0,0],all:0};
  return AC.dailyTasks(day).map((t,i)=>({id:t.id,text:t.text,n:t.n,mode:t.mode,type:t.type,have:Math.min(t.n,P.day.p[i]||0),done:(P.day.p[i]||0)>=t.n}));
};
/* Eine gespielte Runde eintragen. Zurück kommt der neue Stand (moved = in dieser Runde weitergekommen, fresh = gerade geschafft) und die Münzen dafür */
AC.playedRound=function(P,m,day=AC.dayOf()){
  const old=AC.tasksToday(P,day),def=AC.dailyTasks(day);let coins=0;
  def.forEach((t,i)=>{if(old[i].done||t.mode&&t.mode!==m.res.mode||t.type&&t.type!==m.me.type)return;P.day.p[i]=(P.day.p[i]||0)+Math.max(0,Math.round(t.got(m))||0);});
  const list=AC.tasksToday(P,day);list.forEach((t,i)=>{t.moved=t.have>old[i].have;t.fresh=t.done&&!old[i].done;if(t.fresh)coins+=AC.COINS.task;});
  const all=!P.day.all&&list.every(t=>t.done);if(all){P.day.all=1;coins+=AC.COINS.allTasks;}
  return{list,coins,all};
};

/* ================= Tages-Event =================
   Modus, Spaßregel und Welt des Tages stehen in AC.EVENTS (data.js). Wer die Runde schafft, bekommt einmal am Tag eine Truhe (AC.roundGifts), auch im Raum mit Freunden, wenn Modus und Regel passen.
   P.ev = {d: Tag, an dem man es zuletzt geschafft hat, n: so oft insgesamt}. day ist der Tag, an dem die Runde angefangen hat: Wer kurz vor Mitternacht startet, bekommt seine Truhe trotzdem */
AC.eventGoal=mode=>mode==='showdown'?'Werde Erster oder Zweiter':'Gewinne die Runde';
AC.eventWon=(res,u)=>res.mode==='showdown'?u.rank<=(res.units.length>3?2:1):AC.wonRound(res,u);
AC.isEvent=(mode,rule,day=AC.dayOf())=>{const e=AC.eventOf(day);return e.mode===mode&&e.rule===rule;};
AC.eventDone=(P,day=AC.dayOf())=>!!P.ev&&P.ev.d===day;
AC.eventWin=function(P,res,me,day=AC.dayOf()){
  if(AC.eventDone(P,day)||!AC.isEvent(res.mode,res.rule,day)||!AC.eventWon(res,me))return false;
  P.ev={d:day,n:(P.ev?P.ev.n|0:0)+1};return true;
};

/* ================= Turnier im Raum (seit v5.3) =================
   Wer zuerst zwei, drei oder fünf Siege hat, bekommt den Pokal. Gezählt wird je Spieler, der Gastgeber führt Buch (main.js), hier steht nur das Rechnen.
   Damit am Ende einer allein gewinnen kann, werden die Teams nach jeder Runde neu gemischt. Der Gastgeber kann sie auch fest lassen, dann gewinnt ein Team gemeinsam */
AC.CUP={goals:[2,3,5],keys:3,rest:1};   // keys: Schlüssel für jeden weiteren Sieg am selben Tag (der erste bringt eine Truhe), rest: für alle, die mitgespielt haben
AC.cupGoal=v=>AC.CUP.goals.includes(v)?v:0;
/* Wer bekommt für diese Runde einen Punkt? pids = die echten Spieler, auch wer mittendrin gegangen ist (isBot: ein Bot hat für ihn zu Ende gespielt). Der zählt noch als Gegner, sonst könnte man anderen den Sieg wegnehmen, bekommt aber selbst nichts.
   In Team-Modi alle aus dem Siegerteam, im Showdown der Beste von ihnen, auch wenn ein Bot vor ihm lag. Bei Unentschieden, gegen den Boss und ohne Gegner niemand */
AC.cupPoints=function(res,pids){
  const l=res.units.filter(u=>u.pid&&pids.includes(u.pid)),da=l.filter(u=>!u.isBot);if(res.boss||l.length<2||!da.length)return[];
  if(res.mode==='showdown')return[da.reduce((a,b)=>(b.rank||1)<(a.rank||1)?b:a).pid];
  return l.every(u=>u.team===l[0].team)?[]:da.filter(u=>AC.wonRound(res,u)).map(u=>u.pid);
};
/* Teams für die nächste Runde. pts = Siege der Spieler, zurück kommt für jeden 0 oder 1. Der Erste spielt mit dem Vierten, der Zweite mit dem Dritten: So bleibt es bis zum Schluss spannend. Wer gleichauf liegt, wird ausgelost, ebenso die Farbe */
AC.cupTeams=function(pts,rnd=Math.random){
  const l=pts.map((c,i)=>({i,c,r:rnd()})).sort((a,b)=>b.c-a.c||a.r-b.r),blau=rnd()<.5?0:1,t=[];
  l.forEach((x,k)=>{t[x.i]=(k%4===0||k%4===3?0:1)^blau;});return t;
};
/* Endstand mit Platz p. Gleich viele Siege heißt gleicher Platz */
AC.cupPlaces=l=>l.map(x=>({...x,p:1+l.filter(y=>y.c>x.c).length})).sort((a,b)=>a.p-b.p);
/* Ein Turnier ist zu Ende. id ist seine Kennung: Die Nachricht davon kann zweimal kommen (Leitung kurz weg), gezählt wird einmal. Zurück kommt, was es dafür gibt, oder null.
   P.cu = {n: gewonnen, g: mitgespielt, d: Tag der letzten Truhe, id: das zuletzt gezählte} */
AC.cupDone=function(P,id,win,day=AC.dayOf(),rnd=Math.random){
  const c=P.cu||{n:0,g:0,d:0,id:''};if(!id||c.id===id)return null;P.cu={n:c.n+(win?1:0),g:c.g+1,d:c.d,id};
  if(win&&c.d!==day){P.cu.d=day;return{keys:0,chests:[AC.addChest(P,AC.rollChest('silber',rnd))]};}
  const keys=win?AC.CUP.keys:AC.CUP.rest;return{keys,chests:AC.addKeys(P,keys,rnd)};
};
AC.cleanCup=c=>c&&typeof c==='object'&&c.g>0?{n:Math.min(1e5,Math.max(0,Math.floor(+c.n)||0)),g:Math.min(1e5,Math.ceil(c.g)),d:Math.max(0,c.d|0),id:/^\w{1,24}$/.test(c.id)?c.id:''}:null;

/* ================= Jahreszeiten ================= */
/* 'xmas' vom 1. Dezember bis 6. Januar. AC.forceSeason (Tests, ?season=xmas oder ?season=none) hat Vorrang */
AC.forceSeason=null;
AC.season=function(d=new Date()){
  if(AC.forceSeason!==null)return AC.forceSeason||null;
  const m=d.getMonth()+1,t=d.getDate();return m===12||(m===1&&t<=6)?'xmas':null;
};
/* Silvester: vom 31. Dezember bis 2. Januar das Jahr, das gefeiert wird (z. B. 2027), sonst 0. Liegt mitten in der Weihnachtszeit und läuft zusätzlich zu ihr.
   AC.forceNewYear (Tests, ?season=silvester) hat Vorrang */
AC.forceNewYear=null;
AC.newYear=function(d=new Date()){
  const m=d.getMonth()+1,t=d.getDate(),y=d.getFullYear()+(m>6?1:0);
  return(AC.forceNewYear===null?m===12&&t===31||m===1&&t<=2:AC.forceNewYear)?y:0;
};
/* Text für das Band auf dem Startbildschirm: Countdown bis Mitternacht, danach der Gruß */
AC.newYearText=function(y,d=new Date()){
  const s=Math.ceil((new Date(y,0,1)-d)/1000),z=n=>String(n).padStart(2,'0');
  return s<=0?'Frohes neues Jahr '+y+'!':s>=172800?'Noch '+Math.floor(s/86400)+' Tage bis '+y:s>60?'Noch '+Math.floor(s/3600)+':'+z(Math.floor(s/60)%60)+':'+z(s%60)+' bis '+y:s>1?'Noch '+s+' Sekunden!':'Noch 1 Sekunde!';
};

/* ================= Skins =================
   Je Brawler: 0 = Standard, 1 und 2 = Farb-Skins (kosten Münzen), 3 = Weihnachten (aus dem Geschenk), 4 = Sternen-Look (Rang Gold), 5 = Krone (Rang Meister),
   6 = Partyhut (aus dem Silvestergeschenk), 7 = Ur-Look: die runde Figur von früher, nur für Spieler der ersten Stunde (P.ur).
   c = Körperfarben [Grundfarbe, dunkel, hell], m = weitere Farben austauschen (alt: neu, siehe C() in render.js), hat = andere Kopfbedeckung */
const P1=200,P2=400;
const S=(name,price,c,m)=>({name,price,c,m});
AC.SKINS={
  funke:[
    S('Blaue Flamme',P1,['#3fa9ff','#123f7a','#b5e2ff'],{'#d6261e':'#1a3fbf','#fff27a':'#e6ffff','#ff9b2f':'#27c4ff','#a8460f':'#0f5aa8','#5a1a05':'#0c2a52','#6b3b1c':'#28406f'}),
    S('Goldfunke',P2,['#ffc93a','#8a5a00','#fff3b0'],{'#d6261e':'#7a1fd6','#fff27a':'#ffffff','#ff9b2f':'#ffd23a','#a8460f':'#b37a00','#5a1a05':'#4a2f00','#6b3b1c':'#5a1f9a','#2c2c33':'#e0a92a','#55555f':'#fff0a8'})],
  nova:[
    S('Sonnen-Novalie',P1,['#ff8a3a','#8a2f10','#ffd0a0'],{'#40258f':'#a83412','#2a1660':'#6a1c05','#cdbdff':'#ffd0a0','#7fe8ff':'#ffe14d','#120c26':'#2a0f06','#1d1830':'#3a1a10','#9a7bff':'#ff8a3a','#2e2650':'#6a2f18'}),
    S('Gift-Novalie',P2,['#3ddc6a','#0f5a2a','#b6ffcb'],{'#40258f':'#1b2a3a','#2a1660':'#0c141e','#cdbdff':'#b6ffcb','#7fe8ff':'#9dff4a','#120c26':'#06120a','#1d1830':'#101a14','#9a7bff':'#3ddc6a','#2e2650':'#24402e'})],
  brocken:[
    S('Lava-Mampfred',P1,['#ff6a3a','#7a1f0a','#ffb08a'],{'#e08a1e':'#4a4650','#8a4f0a':'#1e1a22','#fff6b0':'#ffb02e','#1e4a0a':'#4a1005','#1e1e22':'#7a1410'}),
    S('Eis-Mampfred',P2,['#8adfff','#2a6a96','#e4f9ff'],{'#e08a1e':'#eef8ff','#8a4f0a':'#6aa8d0','#fff6b0':'#7fe8ff','#1e4a0a':'#1d4f75','#1e1e22':'#2a5ab0','#ffe04a':'#e6ffff','#ff7a2f':'#7fe8ff'})],
  junkie:[
    S('Weltraum-Junkie',P1,['#a86bff','#4a1f96','#e2ccff'],{'#2e9e44':'#1f3a9a','#ffd23a':'#3fd6ff','#e8402f':'#ff5fc8','#14501f':'#101f5c','#8a3fc2':'#2fc0b0','#8a5cff':'#14103a','#0f3d2b':'#2a0f5a'}),
    S('Zombie-Junkie',P2,['#a9bf6a','#465420','#e6f2b8'],{'#2e9e44':'#5a4a6a','#ffd23a':'#8a7a9a','#e8402f':'#3f3350','#14501f':'#2a2036','#8a3fc2':'#5e5e5e','#8a5cff':'#6a5a44','#ff5fc8':'#8a7a5a','#ffe14d':'#5a4a38','#3fd6c0':'#7a8a5a','#ff8a2f':'#a03a2a','#0f3d2b':'#2a3010'})],
  flora:[
    S('Sonnenblume',P1,['#c98436','#6b3b10','#f2c98a'],{'#ffc3e6':'#ffe14d','#d0559a':'#c98a00','#ffe066':'#6b3b1c','#ff5fb8':'#ffd23a','#a0306e':'#5a2f08'}),
    S('Nachtblüte',P2,['#7a6bff','#2a1f8a','#cfc8ff'],{'#ffc3e6':'#b9aeff','#d0559a':'#5a4ad0','#ffe066':'#8affe8','#4cc45a':'#2fbfa8','#2f8a3a':'#1a7a70','#ff5fb8':'#3fd6ff','#a0306e':'#1c1466'})],
  volt:[
    S('Neon-Zacko',P1,['#ff5fd0','#8a1270','#ffc4f0'],{'#fffbe0':'#ffe6fb','#c99a00':'#d02fa8','#33384a':'#2a1440','#7fe8ff':'#b6ff3a','#ffd93a':'#ff5fd0','#fff6b0':'#ffd0f4','#7a5a00':'#5a0a48','#004a7a':'#5a0a7a'}),
    S('Sturm-Zacko',P2,['#5a7cff','#1c2f8a','#c2d0ff'],{'#fffbe0':'#dff0ff','#c99a00':'#4a7cf0','#33384a':'#161b36','#7fe8ff':'#ffe14d','#ffd93a':'#7fb0ff','#fff6b0':'#e6f4ff','#7a5a00':'#101c5a'})],
  gummi:[
    S('Blaubeere',P1,['#5a7cff','#1f2f96','#c2ccff'],{'#7a0e45':'#141f6a','#ff4fae':'#5a7cff','#ff8cc8':'#9ab0ff'}),
    S('Minze',P2,['#4fe6b0','#117a58','#c4ffe8'],{'#7a0e45':'#0a4a36','#ff4fae':'#4fe6b0','#ff8cc8':'#9affda','#8a5a2b':'#e8f4f0'})],
  glut:[
    S('Geisterfeuer',P1,['#35cfae','#0f5a4a','#b8ffee'],{'#3a0c08':'#08302a','#ffb02e':'#3fffd0','#fff27a':'#eafff9','#ffe04a':'#d8fff6','#ff9b2f':'#3fffd0','#8a2a1a':'#1a5a4a','#ff5a2f':'#1fd6b0'}),
    S('Schwarzglut',P2,['#544a5e','#1a1420','#94899f'],{'#3a0c08':'#c9301a','#8a2a1a':'#2a2230','#ffb02e':'#ff5a2f','#fff27a':'#ffb84a','#ffe04a':'#ff6a3a','#ff9b2f':'#ff2f1a','#4a4a52':'#2a2430','#2b2b30':'#131018'})],
  mira:[
    S('Waldhexe',P1,['#5fbf5a','#1f5e2a','#c8f5c0'],{'#ddd0ff':'#ffb05a','#8f6fd0':'#b3601a','#1a1f5c':'#4a2f1a','#0c0f33':'#24150a','#8a3cff':'#2e9e44','#5a2ca0':'#1f5e2a','#7a1f6e':'#5a2a10','#7ffcff':'#a6ff6a','#1a1240':'#24150a'}),
    S('Blutmond',P2,['#e0486a','#6a0f28','#ffc2cf'],{'#ddd0ff':'#3a3042','#8f6fd0':'#15101a','#1a1f5c':'#3a0c1e','#0c0f33':'#160408','#8a3cff':'#ff3a5a','#5a2ca0':'#7a0f2a','#7a1f6e':'#5a0a1e','#7ffcff':'#ff7a92','#1a1240':'#2a0610'})],
  frost:[
    S('Rosa Kristall',P1,['#ffa8e0','#96407a','#ffe6f6'],{'#e8f8ff':'#fff0fa','#5cb8e6':'#e67ac0','#2d6e96':'#a02f7a','#1d4f75':'#6a1f52','#bdeaff':'#ffc4ea'}),
    S('Nordlicht',P2,['#55e6b0','#157a5a','#d8fff0'],{'#e8f8ff':'#e6fff6','#5cb8e6':'#7a5cf0','#2d6e96':'#5a3ad6','#1d4f75':'#0f5a40','#bdeaff':'#9affd8'})],
  wirbel:[
    S('Wüstensturm',P1,['#f0c878','#8a5a1a','#fff0cc'],{'#3a8cff':'#c9502a','#1a4f99':'#7a2a10','#ff4d4d':'#ffd23a','#3fd6c0':'#8a5a1a','#2a3550':'#5a3010'}),
    S('Gewitter',P2,['#6a7694','#20283c','#b4c0dc'],{'#3a8cff':'#ffd93a','#1a4f99':'#a87a00','#ff4d4d':'#7fe8ff','#3fd6c0':'#e6f4ff','#2a3550':'#10141f'})],
  rex:[
    S('Gold-Rostbert',P1,['#ffd23a','#8a5a00','#fff3b0'],{'#6b7488':'#b8860f','#454e60':'#8a5a00','#ff3b3b':'#3fe0ff','#1a1d24':'#2a1c00','#3a404d':'#7a5000','#22262e':'#4a3000'}),
    S('Tarn-Rostbert',P2,['#7f9150','#37421c','#c6d694'],{'#6b7488':'#4a5628','#454e60':'#37421c','#ff3b3b':'#ffb02e','#1a1d24':'#12160a','#3a404d':'#3f4a22','#22262e':'#1e2410'})],
  schatten:[
    S('Schneekatze',P1,['#f2f5fb','#8a96b0','#ffffff'],{'#d62a2a':'#2f7ad6','#ffe04a':'#7fdcff','#5a4a00':'#1a4a7a','#1d1a27':'#5a6a8a'}),
    S('Tigerkatze',P2,['#ff9a3a','#7a3a08','#ffd8a0'],{'#d62a2a':'#241a3a','#ffe04a':'#9dff5a','#5a4a00':'#1f5e1d','#1d1a27':'#4a2208'})],
  bumm:[
    S('Eisbär',P1,['#e6f2fa','#7a9ab8','#ffffff'],{'#6b4423':'#2a5a9a','#3a2410':'#12305a','#c9a24a':'#c8d6e4','#8fe3ff':'#ffe14d','#4f5d33':'#2f6aa0','#2c351b':'#163a5c','#6b7d45':'#5a9ad0','#ffb3b3':'#a8c8e6'}),
    S('Bonbon-Knallfred',P2,['#ff9ac0','#96305a','#ffe0ec'],{'#6b4423':'#7a2ad6','#3a2410':'#4a1290','#c9a24a':'#ffd23a','#8fe3ff':'#b6fff0','#4f5d33':'#c0408a','#2c351b':'#6a1a48','#6b7d45':'#ff7ab8','#ffb3b3':'#ffe6f0'})],
  bollwerk:[
    S('Schwarzer Ritter',P1,['#6a6a7c','#1c1c26','#a8a8bc'],{'#d62a2a':'#8a3ae6','#7a0e0e':'#3a0e7a','#eef2f8':'#6a7080','#8a94a8':'#24282f','#4a5266':'#0f1218','#5b6fa8':'#3a2a5a','#ffd23a':'#b06bff'}),
    S('Drachenritter',P2,['#3fae5a','#124a22','#b8f0c4'],{'#d62a2a':'#ff8a2f','#7a0e0e':'#a03a00','#eef2f8':'#ffe9a0','#8a94a8':'#c08a1a','#4a5266':'#6a4500','#5b6fa8':'#1f6b3a'})],
  stachel:[
    S('Rosa Kaktus',P1,['#ff8ab8','#96305a','#ffd8e8'],{'#a8763c':'#5a3a86','#5a3a14':'#2a1646','#ff6fae':'#ffe14d','#ffe066':'#ff8a2f','#3d9a3a':'#e05a94','#1f5e1d':'#7a1f4a','#1f3d10':'#5a1034'}),
    S('Kristallkaktus',P2,['#5ac8f0','#1a5a80','#c8f0ff'],{'#a8763c':'#eceef6','#5a3a14':'#7a86a8','#ff6fae':'#b98aff','#ffe066':'#ffffff','#3d9a3a':'#3a9ac8','#1f5e1d':'#1a5a80','#1f3d10':'#0f3a5a'})],
  hein:[
    S('Südsee-Hinnerk',P1,['#ff7f5c','#8a2a14','#ffd0bd'],{'#ffcf33':'#f0dca8','#8a5f00':'#8a6a3a','#d99a00':'#c9a86a','#c9d4e2':'#a86a2a','#fbfdff':'#e0a05a','#9fb0c4':'#8a5216','#e8402f':'#2fae9a'}),
    S('Kapitän Hinnerk',P2,['#33437a','#101a3a','#9aa9dc'],{'#ffcf33':'#f7f9ff','#8a5f00':'#22305e','#d99a00':'#c9a227','#c9d4e2':'#4a3020','#fbfdff':'#8a5a34','#9fb0c4':'#4a2a12','#b57a3c':'#c9a227','#4a2a12':'#4a3208'})],
  buddel:[
    S('Goldgräber',P1,['#dba53f','#6b4310','#ffe6a8'],{'#e5432f':'#7a5230','#7a1408':'#3a2410','#fff':'#ffd23a','#cfd8e6':'#ffd97a','#4a5266':'#8a5a00'}),
    S('Schneemaulwurf',P2,['#eaf1fa','#7f90b0','#ffffff'],{'#e5432f':'#2f7ad6','#7a1408':'#123a7a','#1f1a24':'#1a4a8a','#cfd8e6':'#bdeaff','#4a5266':'#3a8ac0'})],
  kiwi:[
    S('Goldkiwi',P1,['#e3b04a','#7a4a10','#fff0c2'],{'#6b4420':'#b07a20','#8fd63f':'#ffd83a','#f3f9d0':'#fffbe0','#8a6230':'#c98a2a','#ffb02e':'#ff6a3a','#3f86ff':'#fff3a0','#1c3f86':'#7a2410'}),
    S('Papagei',P2,['#ef4a3c','#7a1410','#ffc0b4'],{'#6b4420':'#2f6fe0','#f6e2ae':'#4a5266','#8a6428':'#1a1f2c','#8fd63f':'#3fc8e6','#f3f9d0':'#eafcff','#8a6230':'#ffd23a','#3f2a10':'#8a5a00','#ffb02e':'#4fe07a','#1c3f86':'#0f4a2a'})],
  buh:[
    S('Mondschein',P1,['#a6d8ff','#2f5f9a','#f2faff'],{'#6a45d8':'#1f4a9a','#a78bff':'#4a86e0','#2b1f55':'#0f2a55','#35c8ff':'#ffd23a','#eafcff':'#fffbe0','#4a3a63':'#2a3a5a'}),
    S('Kürbisgeist',P2,['#ff9d3d','#8a3f08','#ffe0b0'],{'#6a45d8':'#3d9a3a','#a78bff':'#7fd65a','#efe8ff':'#e6ffd0','#2b1f55':'#4a1a00','#35c8ff':'#8aff4a','#eafcff':'#f4ffd8','#4a3a63':'#3a2410'})],
  kasimir:[
    S('Smaragdzauber',P1,['#2fae6a','#0f4a2a','#c2f5d5'],{'#2a2038':'#12382a','#0d0814':'#061a10','#ff3b5c':'#ffd23a','#2a1836':'#12382a','#0f0816':'#061a10','#e0304f':'#3fdc8a','#ffd23a':'#fff6b0'}),
    S('Silberzauber',P2,['#b4bfd6','#414c6a','#f6f9ff'],{'#2a2038':'#f2f5fb','#0d0814':'#5a6684','#ff3b5c':'#7a5cf0','#2a1836':'#e2e8f4','#0f0816':'#5a6684','#e0304f':'#7a5cf0','#2a0d18':'#5a6684','#ffd23a':'#7a5cf0','#7a4a00':'#2a1a6a'})],
  plopp:[
    S('Schleim-Blubbert',P1,['#a4dd3c','#42610a','#eaffb8'],{'#f6f8ff':'#ff9ae0','#8a93c0':'#a03a86','#3a0f55':'#2a3f08','#4fe07a':'#ff5fc8','#7dffa0':'#ffd0f0','#ffb02e':'#8a5cff'}),
    S('Feuerforscher',P2,['#ff7a3c','#7a2608','#ffd2b0'],{'#f6f8ff':'#ffe14d','#8a93c0':'#c96a08','#3a0f55':'#4a1405','#4fe07a':'#3fc8ff','#7dffa0':'#c8f4ff','#ffb02e':'#4a4a52','#ffffff':'#3a3340'})]
};
AC.SKIN_XMAS=3;AC.SKIN_STAR=4;AC.SKIN_CROWN=5;AC.SKIN_PARTY=6;AC.SKIN_UR=7;
/* Ur-Look (v5.1): genau die runde Figur, wie sie bis v5.0 aussah, mit ihrem alten Namen. Gezeichnet wird sie mit dem alten Code in render.js, alle anderen Looks mit den Körpern aus figures.js */
const UR={funke:'Funke',nova:'Nova',brocken:'Brocken',junkie:'Junkie',flora:'Flora',volt:'Volt',gummi:'Gummi',glut:'Glut',mira:'Mira',frost:'Frost',wirbel:'Wirbel',rex:'Rex',schatten:'Schatten',bumm:'Bumm',bollwerk:'Bollwerk',stachel:'Stachel',hein:'Hein',buddel:'Buddel',kiwi:'Kiwi',buh:'Buh',kasimir:'Kasimir',plopp:'Plopp'};
/* Hinnerk und Kartomir zeigen fast nur Mantel und Umhang. Beim Sternen-Look wird deshalb auch der zum Nachthimmel */
const NACHT={hein:{'#ffcf33':'#3b2fc4','#8a5f00':'#100840','#d99a00':'#8fc4ff'},kasimir:{'#2a1836':'#3b2fc4','#0f0816':'#100840','#2a2038':'#3b2fc4','#0d0814':'#100840'}};
for(const k in AC.SKINS)AC.SKINS[k].push({name:'Weihnachts-'+BR[k].name,price:0,season:'xmas',hat:'santa',m:{}},
  {name:'Sternen-'+BR[k].name,price:0,rank:3,stars:1,c:['#3b2fc4','#100840','#8fc4ff'],m:NACHT[k]||{}},{name:'Meister-'+BR[k].name,price:0,rank:6,hat:'crown',m:{}},{name:'Party-'+BR[k].name,price:0,season:'party',hat:'party',m:{}},{name:'Ur-'+UR[k],price:0,ur:1,m:{}});
if(AC.LADEN)for(const s of AC.SKINS.junkie)s.name=s.name.replace('Junkie',BR.junkie.name);
/* Aussehen eines Brawlers mit Skin i: b = Werte mit ausgetauschten Körperfarben, m = Farbtausch, hat = Kopfbedeckung, stars = Sternenhimmel auf dem Körper (wird gemerkt) */
const LOOK={};
AC.look=function(type,i){
  const s=i&&AC.SKINS[type]&&AC.SKINS[type][i-1]||null,key=type+(s?i:0);if(LOOK[key])return LOOK[key];
  const b=BR[type];return LOOK[key]={b:s&&s.c?Object.assign({},b,{color:s.c[0],dark:s.c[1],light:s.c[2]}):b,m:s&&s.m||null,hat:s&&s.hat||null,stars:!!(s&&s.stars)};
};
/* Den Ur-Look bekommt für alle Brawler auf einmal, wer bis zum 3. Januar 2027 dabei ist: Das Spiel wird bis dahin geöffnet, oder der Spielstand stammt noch aus der Zeit davor. Danach gibt es ihn nie wieder, wer ihn hat, behält ihn */
AC.urOffen=(d=new Date())=>d<new Date(2027,0,4);
AC.warDabei=P=>{const v=/^(\d+)\.(\d+)/.exec(P.ver||'');return v?+v[1]<5||+v[1]===5&&+v[2]<1:P.games>0;};   // zuletzt mit einer Fassung vor 5.1 gespielt
AC.giveUr=function(P,d){if(P.ur||!(AC.urOffen(d)||AC.warDabei(P)))return false;P.ur=1;return true;};
AC.skinName=(type,i)=>i&&AC.SKINS[type][i-1]?AC.SKINS[type][i-1].name:'Standard';
/* Gültige Skin-Nummer (Netz-Nachrichten und alte Speicherstände) */
AC.validSkin=(type,i)=>{i=i|0;return i>0&&AC.SKINS[type]&&i<=AC.SKINS[type].length?i:0;};
/* Gehört der Skin dem Spieler? P.skins = {funke:[1,2]}, P.gifts = ['xmas','party'], Rang-Looks nach P.st, Ur-Look mit P.ur */
AC.ownsSkin=(P,type,i)=>{if(!i)return true;const s=AC.SKINS[type][i-1];return !!s&&(s.ur?!!P.ur:s.rank?AC.rankOf(P,type)>=s.rank:s.season?(P.gifts||[]).includes(s.season):((P.skins||{})[type]||[]).includes(i));};
/* Was trägt der Spieler gerade? */
AC.wornSkin=(P,type)=>{const i=AC.validSkin(type,(P.skin||{})[type]);return AC.ownsSkin(P,type,i)?i:0;};
/* Bots tragen manchmal einen Skin, zur Weihnachtszeit gern die Mütze und an Silvester den Partyhut */
AC.botSkin=function(type,rnd=Math.random){
  if(AC.newYear()&&rnd()<.55)return AC.SKIN_PARTY;
  if(AC.season()==='xmas'&&rnd()<.55)return AC.SKIN_XMAS;
  return rnd()<.35?1+Math.floor(rnd()*2):0;
};
})();
