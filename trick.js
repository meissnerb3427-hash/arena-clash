/* Arena Clash – Tricks: die zweite Fähigkeit jedes Brawlers. Ergänzt AC.World (world.js), Namen, Texte und Werte stehen in AC.TRICKS (data.js). Kein DOM, läuft auch in Node.

   Ein Tipp genügt, gezielt wird nicht. Danach ist cd Sekunden Pause, u.trT = Zeit, ab der er wieder bereit ist. Auf andere wirkt ein Trick nur beim Gastgeber. Ein Gast ruft
   denselben Code auf (ClientView.castTrick → trickShot in seiner kleinen Nebenwelt) und sieht den Effekt deshalb sofort.
   Zustände an der Figur: rub = Gummihaut, ice = Eisblock, trail = Feuerspur (jeweils mit …Until), hist = wo Volt in den letzten Sekunden war.
   Neuer Trick: Eintrag in AC.TRICKS, Fall in trickShot, Bedingung in botTrick, Symbol in TRICK_ICON und Effekt in FX.process (render.js), Ton (audio.js), Test in tests/tricks.cjs. */
(function(){
'use strict';
const G=(typeof window!=='undefined'?window:globalThis),AC=G.AC;
const TR=AC.TRICKS,BR=AC.BRAWLERS,dist=AC.dist,R=Math.random,rd=Math.round,TAU=Math.PI*2;
const SPIEL=.6;   // So viele Sekunden dürfen Gast und Gastgeber sich beim Zurückspulen uneinig sein (Leitung, einmal verloren gegangen und neu geschickt)

Object.assign(AC.World.prototype,{
  trickReady(u){return !!TR[u.type]&&u.alive&&!u.air&&!u.dash&&!u.stun&&!u.hen&&!u.ghost&&!(this.time<u.henUntil)&&!(this.time<u.stunUntil)&&!this.over&&this.time>=(u.trT||0);},
  /* Richtung für Tricks, die einen wegbringen: wohin man gerade läuft. Wer steht, saust nach hinten weg (Nova) oder fliegt nach vorn (Mira) */
  trickDir(u){const c=u.ctrl;return Math.hypot(c.mx,c.my)>.15?Math.atan2(c.my,c.mx):u.type==='nova'?u.ang+Math.PI:u.ang;},
  /* Wohin bringt er einen? Mira: der weiteste freie Platz in dieser Richtung, wenn es sein muss etwas schräg. Volt: wo er vor ein paar Sekunden stand. null = geht gerade nicht */
  trickGoal(u,a){
    const K=TR[u.type];
    if(u.type==='mira'){let best=null,bl=0;
      for(const q of[0,.22,-.22,.45,-.45]){for(let L=K.max;L>=K.min;L-=10){const x=u.x+Math.cos(a+q)*L,y=u.y+Math.sin(a+q)*L;if(this.freeSpot(x,y,u.r+2)){if(L>bl+(q?40:0)){bl=L;best={x,y};}break;}}if(bl>=K.max*.7)break;}
      return best;}
    if(u.type==='volt'){const o=this.trickBack(u);return o&&dist(o[1],o[2],u.x,u.y)>=K.min&&this.freeSpot(o[1],o[2],u.r-1)?{x:o[1],y:o[2]}:null;}
    return{x:u.x,y:u.y};
  },
  /* Trick auslösen. a = Richtung (trickDir), x,y = Ziel, das ein Gast schon ausgerechnet hat (sonst weglassen). false = ging nicht, dann kostet er auch nichts */
  trick(u,a,x,y,net){
    if(!this.trickReady(u))return false;
    const K=TR[u.type];let ok;this.ch=AC.SUPER_BACK;try{this.withShot(net,()=>{ok=this.trickShot(u,a,x,y);});}finally{this.ch=1;}
    if(ok===false)return false;
    u.trT=this.time+(this.mode==='training'?Math.min(K.cd,AC.TRAIN.trick):K.cd*this.ru.trick);u.trN++;
    if(K.att){u.lastAtk=this.time;u.shieldUntil=0;u.invisUntil=0;}   // Angriffe verraten einen im Busch und beenden den Schutz nach dem Einsteigen
    return true;
  },
  /* Die Wirkung. In der Nebenwelt eines Gastes sind damage, heal und knock leer. Treffer laden den Super nur zu einem Teil auf (this.ch) */
  trickShot(u,a,x,y){
    const K=TR[u.type],m=this.mult(u),t=this.time,ch=this.ch;let g=null;
    this.startAt(u);   // genau dort, wo der Gast auf seinem Bildschirm stand
    if(K.go){
      const frei=x!==undefined&&(u.type==='mira'?this.freeSpot(x,y,u.r)&&dist(u.x,u.y,x,y)<=K.max+50:u.type==='volt'&&!!u.hist&&this.freeSpot(x,y,u.r-1)&&u.hist.some(h=>t-h[0]>K.sec-SPIEL&&dist(h[1],h[2],x,y)<150));
      g=frei?{x,y}:this.trickGoal(u,a);if(!g)return false;   // Der Platz, den ein Gast ausgesucht hat, gilt, wenn er hier auch stimmt. Bei Volt: Er war ungefähr vor K.sec Sekunden dort (SPIEL)
    }
    if((K.go||K.drop)&&this.ball&&this.ball.carrier===u)this.dropBall(u,60);   // mit dem Ball geht das nicht, sonst käme man an jeder Abwehr vorbei
    const X=rd(u.x),Y=rd(u.y);this.ev('trick',{id:u.id,t:u.type,x:X,y:Y});
    const near=(r,fn)=>{for(const o of this.enemiesOf(u)){const d=dist(o.x,o.y,u.x,u.y);if(d<r+o.r)fn(o,d,(o.x-u.x)/(d||1),(o.y-u.y)/(d||1));}};
    const zone=(kind,r,dur,o)=>this.zones.push(Object.assign({id:this.bid++,kind,x:u.x,y:u.y,r,until:t+dur,dur,team:u.team,owner:u,ch,dps:0,tick:0,f:1},o));
    switch(u.type){
      case 'funke':u.ammo=u.maxAmmo||3;break;
      case 'nova':u.ang=a;u.dash={vx:Math.cos(a)*K.v,vy:Math.sin(a)*K.v,t:K.t,soft:1};u.ep++;break;   // soft: rempelt niemanden an
      case 'brocken':this.ev('slam',{id:u.id,x:X,y:Y,r:K.r});
        near(K.r,(o,d,dx,dy)=>{this.damage(o,K.dmg*m,u,ch);if(o.alive)this.knock(o,dx,dy,K.push*(1-.35*d/K.r));});
        this.hitTurretsIn(u.x,u.y,K.r,K.dmg*m,u);this.hitBoxesIn(u.x,u.y,K.r,K.dmg*m,u,ch);break;
      case 'junkie':u.hasteUntil=Math.max(u.hasteUntil||0,t+K.sec);u.haste=true;break;
      case 'flora':{const old=this.pickups.filter(p=>p.by===u.id&&!p.taken);if(old.length>=K.max)old[0].until=t;
        this.toss('heal',u.x,u.y,u.ang,150);Object.assign(this.pickups[this.pickups.length-1],{by:u.id,until:t+K.keep});break;}
      case 'volt':this.ev('rewind',{id:u.id,x1:X,y1:Y,x2:rd(g.x),y2:rd(g.y)});u.x=g.x;u.y=g.y;u.ep++;this.collide(u);u.hist=[[t,u.x,u.y]];break;
      case 'gummi':u.rubUntil=t+K.sec;u.rub=true;break;
      case 'glut':u.trailUntil=t+K.sec;u.trail=true;u.trX=null;break;
      case 'mira':u.ang=a;u.dash={fly:1,x0:u.x,y0:u.y,x1:g.x,y1:g.y,t:0};u.air=true;u.ep++;break;
      case 'frost':u.iceUntil=u.stunUntil=t+K.sec;u.shieldUntil=Math.max(u.shieldUntil||0,t+K.sec);u.ice=u.stun=u.shield=true;u.burn=null;u.vx=u.vy=0;this.heal(u,K.heal*m,null);break;
      case 'wirbel':this.ev('swirl',{id:u.id,x:X,y:Y,r:K.r});
        near(K.r,(o,d,dx,dy)=>{const k=Math.min(K.pull,d-u.r-o.r-8);if(k>0)this.knock(o,-dx,-dy,k,true);o.slowUntil=Math.max(o.slowUntil||0,t+K.slow);});break;
      case 'rex':this.heal(u,K.heal*m,null);for(const o of this.turrets)if(o.owner===u)o.hp=o.maxHp;break;
      case 'schatten':for(let i=0;i<K.n;i++)this.shoot(u,u.ang+i/K.n*TAU,'shuriken',1150,K.range,K.dmg*m,{r:8});break;
      case 'bumm':{const old=this.zones.filter(z=>z.kind==='frog'&&z.owner===u&&z.until>t);if(old.length>=K.max)old[0].until=t;
        zone('frog',K.r,K.keep,{dmg:K.dmg*m,arm:t+K.arm});break;}
      case 'bollwerk':this.ev('rally',{id:u.id,x:X,y:Y,r:K.r});
        for(const o of this.units)if(o.alive&&o.team===u.team&&(!this.self||o===u)&&dist(o.x,o.y,u.x,u.y)<K.r){o.hasteUntil=Math.max(o.hasteUntil||0,t+K.sec);o.haste=true;}break;
      case 'stachel':zone('thorns',K.r,K.keep,{dps:K.dps*m});break;
      case 'hein':this.ev('net',{id:u.id,x:X,y:Y,r:K.r});near(K.r,o=>{this.damage(o,K.dmg*m,u,ch);if(o.alive&&o.npc!==2&&t>=(o.shieldUntil||0)){this.loseBall(o);o.stunUntil=Math.max(o.stunUntil||0,t+K.hold);}});this.hitTurretsIn(u.x,u.y,K.r,K.dmg*m,u);break;
      case 'buddel':{const old=this.zones.filter(z=>z.kind==='pit'&&z.owner===u&&z.until>t);if(old.length>=K.max)old[0].until=t;
        zone('pit',K.r,K.keep,{dmg:K.dmg*m,arm:t+K.arm});break;}
      case 'kiwi':this.ev('gust',{id:u.id,x:X,y:Y,r:K.r});near(K.r,(o,d,dx,dy)=>this.knock(o,dx,dy,K.push*(1.2-.6*d/K.r)));
        if(!this.self)for(const b of this.bullets)if(b.team!==u.team&&dist(b.x,b.y,u.x,u.y)<K.r){b.dead=true;this.ev('spark',{x:rd(b.x),y:rd(b.y)});}break;
      case 'buh':u.ghostUntil=t+K.sec;u.ghost=true;u.burn=null;break;
      case 'kasimir':{   // gezogen wird nur, was er gerade brauchen kann
        const l=[];if(u.hp<u.maxHp*.93)l.push(0);if(u.ammo<(u.maxAmmo||3)-.9)l.push(1);l.push(2,3);const i=l[Math.floor(this.rnd()*l.length)];this.ev('luck',{id:u.id,x:X,y:Y,i});
        if(i===0)this.heal(u,K.heal*m,null);else if(i===1)u.ammo=u.maxAmmo||3;else if(i===2){u.hasteUntil=Math.max(u.hasteUntil||0,t+K.fast);u.haste=true;}else{u.guardUntil=Math.max(u.guardUntil||0,t+K.guard);u.guard=true;}break;}
      case 'plopp':this.ev('shrink',{id:u.id,x:X,y:Y,r:K.r});near(K.r,o=>{if(o.npc!==2&&t>=(o.shieldUntil||0)&&!this.self){o.tinyUntil=t+K.sec;o.tiny=true;o.bigUntil=0;o.big=false;}});break;
    }
  },
  /* Jedes Bild, bevor sich die Figuren bewegen */
  trickUpdate(){
    const t=this.time;
    for(const u of this.units){
      if(u.npc||!u.alive)continue;
      u.rub=t<u.rubUntil;u.trail=t<u.trailUntil;if(u.ice&&t>=u.iceUntil){u.ice=false;this.ev('thaw',{id:u.id,x:rd(u.x),y:rd(u.y)});}
      if(u.type==='volt')this.trickPath(u);
      if(u.trail&&!u.air&&(u.trX===null||dist(u.x,u.y,u.trX,u.trY)>=TR.glut.step)){const K=TR.glut;u.trX=u.x;u.trY=u.y;
        this.zones.push({id:this.bid++,kind:'trail',x:u.x,y:u.y+6,r:K.r,until:t+K.keep,dur:K.keep,team:u.team,owner:u,ch:AC.SUPER_BACK,dps:K.dps*this.mult(u),tick:0,f:1});}
    }
    for(const p of this.pickups)if(p.until&&t>=p.until&&!p.taken){p.taken=true;this.ev('wilt',{x:rd(p.x),y:rd(p.y)});}   // Pilze von Flora verwelken
  },
  /* Wo war er? Alle 0,1 s eine Stelle, die älteste ist TR.volt.sec Sekunden alt. Das macht auch der Gast für seine eigene Figur.
     Beim Gastgeber kommen die Sprünge eines Gastes etwas später an als seine Schritte. Damit beide trotzdem dieselbe Stelle finden, merkt er sich für ihn etwas mehr (SPIEL) */
  trickPath(u){
    const h=u.hist||(u.hist=[]),t=this.time;if(!h.length||t-h[h.length-1][0]>=.1)h.push([t,u.x,u.y]);
    while(h.length>1&&t-h[1][0]>=TR.volt.sec+(u.remote?SPIEL:0))h.shift();
  },
  /* Die Stelle von vor TR.volt.sec Sekunden: [Zeit, x, y] */
  trickBack(u){const h=u.hist||[];let i=0;while(i<h.length-1&&this.time-h[i+1][0]>=TR.volt.sec)i++;return h[i];},
  trickReset(u){u.rubUntil=u.iceUntil=u.trailUntil=u.ghostUntil=u.henUntil=u.bigUntil=u.tinyUntil=0;u.rub=u.ice=u.trail=u.ghost=u.hen=u.big=u.tiny=u.scared=u.dig=false;u.hist=null;},
  /* Gummihaut: Das Geschoss dreht um und gehört jetzt ihm. Ohne tag erkennt ein Gast seine eigene Kugel nicht wieder, er bekommt sie als fremde neu */
  turnBack(b,u){
    b.vx=-b.vx;b.vy=-b.vy;b.team=u.team;b.owner=u;b.ch=AC.SUPER_BACK;b.dmg*=TR.gummi.back;b.dist=0;b.skip=null;b.tag=undefined;b.back=0;b.ret=false;if(b.hit)b.hit.clear();if(b.wob){b.bx=b.x;b.by=b.y;}
    this.ev('boing',{id:u.id,x:rd(b.x),y:rd(b.y)});
  },
  /* Fallen, nach arm Sekunden scharf: Der Knallfrosch knallt, sobald ein Gegner darauf tritt, in Buddels Grube fällt er hinein */
  frogStep(z){
    if(this.time<z.arm)return;
    for(const u of this.units)if(u.alive&&!u.air&&!u.ghost&&(u.npc!==2||z.kind!=='pit')&&u.team!==z.team&&dist(u.x,u.y,z.x,z.y)<z.r+u.r*(z.kind==='pit'?.1:.6)){z.until=0;
      if(z.kind==='pit'){const K=TR.buddel;this.ev('snap',{id:u.id,x:rd(z.x),y:rd(z.y)});this.loseBall(u);this.damage(u,z.dmg,z.owner,z.ch);if(u.alive&&this.time>=u.shieldUntil&&!u.ice){this.knock(u,z.x-u.x,z.y-u.y,1);u.stunUntil=Math.max(u.stunUntil,this.time+K.hold);}return;}this.blast(z.x,z.y,TR.bumm.blast,z.dmg,z.owner,z.team,10,z.ch);return;}
  },
  /* Bots: Lohnt sich der Trick gerade? tg = Gegner oder null, mx,my = wohin der Bot läuft. Je nach Stufe wird das selten oder oft gefragt (useTrick in AC.BOT_ANCHORS) */
  botTrick(b,tg,mx,my){
    if(!this.trickReady(b))return;
    const K=TR[b.type],hp=b.hp/b.maxHp,rng=BR[b.type].range,ball=!!this.ball&&this.ball.carrier===b,hurt=this.time-b.lastHit<1.2,d=tg?dist(b.x,b.y,tg.x,tg.y)-((tg.r||20)-20):1e9;
    const near=r=>this.units.some(o=>o.alive&&!o.air&&o.team!==b.team&&dist(o.x,o.y,b.x,b.y)<r&&this.visibleTo(o,b)),mates=(r,fn)=>this.units.some(o=>o!==b&&o.alive&&o.team===b.team&&dist(o.x,o.y,b.x,b.y)<r&&fn(o));
    let ok=false,a=Math.hypot(mx,my)>.1?Math.atan2(my,mx):b.ang;const away=tg?Math.atan2(b.y-tg.y,b.x-tg.x)+(R()-.5)*.8:a;
    switch(b.type){
      case 'funke':ok=b.ammo<1&&d<rng*1.15;break;
      case 'nova':ok=!ball&&d<240;a=away;break;
      case 'brocken':ok=near(K.r*.85);break;
      case 'junkie':ok=ball||hp<.45&&d<rng*1.3||b.gems>=4&&d<600||d>rng&&d<rng*1.7;break;
      case 'flora':ok=hp<.62||mates(230,o=>o.hp<o.maxHp*.55);break;
      case 'volt':{const g=tg&&!ball&&hp<.5&&hurt&&this.trickGoal(b);ok=!!g&&dist(g.x,g.y,tg.x,tg.y)>d+110;break;}
      case 'gummi':ok=this.bullets.some(q=>{if(q.team===b.team)return false;const dx=b.x-q.x,dy=b.y-q.y,l=Math.hypot(dx,dy);return l<260&&(q.vx*dx+q.vy*dy)/(l*Math.hypot(q.vx,q.vy)+1e-6)>.93;});break;
      case 'glut':ok=d<210||hp<.35&&d<330;break;
      case 'mira':ok=!ball&&(d<190||hp<.35&&d<420);a=away;break;
      case 'frost':ok=hp<.42&&hurt;break;
      case 'wirbel':ok=d>90&&d<K.r*.92&&!!tg.alive&&tg.npc!==2;break;
      case 'rex':ok=b.maxHp-b.hp>=K.heal&&(hurt||hp<.6);break;
      case 'schatten':ok=d<190;break;
      case 'bumm':ok=d<340||!!this.hold&&dist(b.x,b.y,this.hold.x,this.hold.y)<this.hold.r*.7;break;
      case 'bollwerk':ok=d>rng&&d<rng*2.2||hp<.35&&d<rng*1.6||mates(K.r,o=>this.ball&&this.ball.carrier===o);break;
      case 'stachel':ok=near(200);break;
      case 'hein':ok=near(K.r*.85);break;
      case 'buddel':ok=d<300||!!this.hold&&dist(b.x,b.y,this.hold.x,this.hold.y)<this.hold.r*.7;break;
      case 'kiwi':ok=d<150||this.bullets.filter(q=>q.team!==b.team&&dist(q.x,q.y,b.x,b.y)<K.r*.9).length>=2;break;
      case 'buh':ok=!ball&&hp<.5&&hurt;break;
      case 'kasimir':ok=d<rng*1.2&&(hp<.7||b.ammo<1)||hp<.45;break;
      case 'plopp':ok=near(K.r*.9);break;
    }
    if(ok)this.trick(b,a);
  }
});
})();
