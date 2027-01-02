/* Arena Clash – Grunddaten */
(function(){
'use strict';
const AC = (typeof window!=='undefined'?window:globalThis).AC = {};
AC.NET = 7;   // Version der Netz-Nachrichten: erhöhen, wenn sich snap() oder die Nachrichten ändern (Gast und Gastgeber müssen gleich sein)
AC.VERSION = '5.4.3';
AC.T = 48;
/* Woher kommt die App? '' = Webseite oder unsere eigene APK, 'play' = Google Play, 'ios' = App Store. Die Store-Fassungen tragen dafür ein Kennwort im Browsernamen (tools/ios/capacitor.config.json, android.yml). Im Browser ansehen: ?laden=ios
   Die Läden verlangen: keine fremden App-Dateien anbieten, auf dem iPhone keine neue Fassung am Laden vorbei holen und nichts zeigen, was nach Drogen aussieht. Deshalb heißt Junkie dort Zottel und lutscht statt des Joints einen Lolli */
AC.LADEN = (()=>{const n=typeof navigator==='undefined'?'':navigator.userAgent||'',q=typeof location==='undefined'?null:/[?&]laden=(play|ios)/.exec(location.search);return q?q[1]:!/ArenaClashStore/.test(n)?'':/android/i.test(n)?'play':'ios';})();
/* Grobe Wörter in Namen, nur in den Läden: Wo Spieler sich selbst Namen geben, verlangt Apple einen Filter. Die Liste ist verpackt, damit sie hier niemand lesen muss. Getrickste Schreibweisen (4 = a, 1 = i, doppelte Buchstaben, Punkte dazwischen) zählen mit */
AC.grob = (()=>{if(!AC.LADEN)return()=>false;const L=atob('YXJzY2hsfGFyc2NoZ3xodXJlbnN8aHVyZW5rfGZvdHplfHdpY2hzfG51dHRlfHNjaGxhbXBlfHNjaHd1Y2h0ZWx8bWlzc2dlYnVydHxrYW5ha2V8aGl0bGVyfHNpZWdoZWlsfG5pZ2dlcnxuaWdnYXxmaWNrfHNwYXN0aXxwaW1tZWx8dGl0dGVufHBlbmlzfHZhZ2luYXxwb3JufHNjaGVpc3N8anVkZW5zfGZ1Y2t8YnVsbHNoaXR8Yml0Y2h8Y3VudHxmYWdnb3R8d2hvcmV8c2x1dHxwdXNzeXxkaWxkb3xyYXBpc3R8Ymxvd2pvYnxhc3Nob2xlfGRpY2toZWFkfG5hemk=').split('|'),Z={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t','$':'s','@':'a','!':'i','ä':'a','ö':'o','ü':'u','ß':'ss'};
  return s=>{const a=String(s||'').toLowerCase().replace(/[013457$@!äöüß]/g,c=>Z[c]).replace(/[^a-z]/g,'').replace(/ignaz/g,''),b=a.replace(/(.)\1+/g,'$1');return/^(shit|arsch|sex|kkk|mongo|hure|huren)$/.test(a)||L.some(w=>a.includes(w)||!/(.)\1/.test(w)&&b.includes(w));};})();
/* Was ist neu? Neueste Fassung zuerst, je zwei bis vier kurze Sätze für Spieler. Steht nach jedem Update auf dem Startbildschirm und in den Einstellungen (die letzten fünf reichen) */
AC.NEWS = [
  {v:'5.4', t:['König Groll hat einen neuen Körper: ein Riese aus Felsbrocken mit Goldkrone. Seine Haltung verrät, was er vorhat.','Auch seine Kiesel, die Übungspuppen und das verzauberte Huhn sind neu gezeichnet und bewegen sich richtig.','Im Bosskampf rückt die Kamera nach: Groll steckt nicht mehr hinter seiner Lebensleiste oder unter deinen Knöpfen.','Die Pfeile am Bildrand liegen nicht mehr auf deiner Figur, auf Knöpfen oder auf der Anzeige.','Ohne 3D-Grafik fehlte im Showdown die grüne Farbe vom Giftgas. Jetzt ist sie wieder da.']},
  {v:'5.3', t:['Turnier im Raum: Wer zuerst zwei, drei oder fünf Siege hat, bekommt den Pokal. Der Gastgeber stellt es in der Lobby ein.','Nach jeder Runde werden die Teams neu gemischt, jeder sammelt seine Siege selbst. Feste Teams gehen auch.','Am Ende stehen alle auf dem Siegerpodest. Der erste Pokal am Tag bringt dir eine Truhe.','Startet dein Handy die Grafik neu, läuft die Runde jetzt weiter. Knöpfe reagieren auch, wenn du länger drückst.','Mit Freunden stehen Figuren und Geschosse jetzt bei allen an derselben Stelle, auch nach Sprüngen und bei schlechtem Netz.']},
  {v:'5.2', t:['Freundesliste: Wer mit dir in einem Raum war, steht danach darin. Du siehst, wer gerade da ist.','Ein Tipp lädt ein. Hat dein Freund das Spiel offen, erscheint die Einladung sofort auf seinem Bildschirm.','Sitzt ihr nebeneinander? Handykamera auf den QR-Code halten, schon ist dein Freund im Raum.','Neue Lobby: Alle stehen mit ihrer Figur auf der Bühne. Tipp eine an und sieh, wie oft ihr zusammen gewonnen habt.','Geht der Gastgeber, bleibt der Raum offen: Ein anderer macht weiter, mit allen Siegen und Teams.']},
  {v:'5.1', t:['Alle 22 Brawler haben jetzt einen eigenen Körper. Sie laufen, zielen, werfen und jubeln, jeder auf seine Art.','Dazu haben sie neue Namen: Aus Funke ist Zunder geworden, aus Brocken Mampfred und aus Kiwi Kiwilma.','Geschenk für die ersten Spieler: der Ur-Look. Damit sieht ein Brawler wieder genau so rund aus wie früher.','Den Ur-Look bekommt nur, wer bis zum 3. Januar 2027 spielt. Du behältst ihn für immer und für alle 22.']},
  {v:'5.0', t:['Die Arena ist jetzt eine echte 3D-Welt: Mauern aus Stein, Büsche aus Blättern, Licht und Schatten.','Wasser und Eis spiegeln, Lava und Kristalle leuchten, und durch die Arena zieht Nebel.','Ist dein Handy dafür zu langsam, wird die Grafik von selbst einfacher. Umstellen geht in den Einstellungen.','Die Bots richten sich jetzt immer nach deinen Trophäen. Von Hand einstellen geht nur noch mit Freunden.','Zweimal gegen König Groll verloren? Dann wird er für dich eine Stufe leichter.']},
  {v:'4.3', t:['Bau deine eigenen Karten! Tipp bei Spielmodus auf Karten und setz Mauern, Büsche, Wasser und Sprungpilze.','Mit TESTEN spielst du sofort auf deiner Karte. Testrunden kosten keine Trophäen.','Schick deine Karte als Link an Freunde, oder spielt im Raum gemeinsam darauf.','Hast du einen Link bekommen? In der App holst du die Karte mit LINK EINFÜGEN.','Sechs fertige Karten sind schon dabei. Du triffst sie ab und zu auch in normalen Runden.']},
  {v:'4.2', t:['Neu: das Event des Tages. Jeden Tag gibt es eine andere verrückte Runde, und der erste Sieg bringt dir eine Truhe.','Zehn Spaßregeln: Riesen, Winzlinge, Turbo, Flummi, Vampire, Im Dunkeln und mehr.','Die Regeln gibt es auch für deine eigenen Runden: auf der Seite Spielmodus oben rechts.','Mit Freunden suchst du sie bei Runde einstellen aus, oder ihr spielt zusammen das Event.','Der Startbildschirm ist auf Handys und Tablets aufgeräumter, und deine Figur ist größer.']},
  {v:'4.1', t:['Neues Handy? Mit Einstellungen, Spielstand umziehen nimmst du deinen ganzen Fortschritt mit.','Das geht auch vom Browser in die Android-App. Du brauchst nur einen Code mit vier Zeichen.','Bei den Brawlern siehst du jetzt auf jeder Karte, wie viele Trophäen du mit ihm hast.','Auf Tablets und kleinen Handys ist bei den Brawlern nichts mehr abgeschnitten.','Ab Januar gibt es zwei neue Tagesaufgaben: Sammle Schlüssel und besiege fünf Gegner in einer Runde.']},
  {v:'4.0', t:['Truhen! Jede Runde bringt Schlüssel, zehn sind eine Truhe mit Münzen, XP und mit Glück einem neuen Brawler.','Jeder Brawler hat jetzt ein Level von 1 bis 10. Mit XP und Münzen machst du ihn stärker.','Sechs neue Brawler. Damit sind es 22.','Neue Brawler gibt es für Trophäen, für Aufgaben oder aus Truhen. Was du erspielt hast, bleibt deins.','Die Bots werden mit deinen Trophäen stärker. Von Hand einstellen geht weiter.']},
  {v:'3.13', t:['Neu: Jeder Brawler hat jetzt einen Trick. Am Handy ist das der türkise Knopf, am PC die Taste Q.','Ein Tipp genügt, danach braucht der Trick eine kurze Pause. Du musst nichts freischalten.','Was jeder Trick macht, steht bei den Brawlern. Mit TESTEN probierst du ihn gleich aus.','Die Brawler-Seite ist am Handy übersichtlicher: Können, Werte und Looks haben eigene Reiter.','In kleinen Showdown-Runden startet niemand mehr in einer Mauer.']},
  {v:'3.12', t:['Neu bei den Spielmodi: Zufall. Nach jeder Runde kommt ein anderer Modus, und du siehst vorher, welcher.','Zufall geht auch mit Freunden im Raum. Eure Teams bleiben dabei zusammen.','Mit Freunden: Nach einem Treffer am Mondtor springt deine Figur nicht mehr hin und her.','Wer gerade sprintet, lässt sich nicht mehr wegschieben. Das hilft vor allem Zunder.']},
  {v:'3.11', t:['Das Spiel holt sich neue Versionen jetzt selbst, auch die Android-App. Hier steht danach, was neu ist.','Zurück am Handy macht jetzt Pause oder schließt ein Fenster, statt das ganze Spiel zu verlassen.','Android-App: Sie vibriert, und Einladungen deiner Freunde öffnen sich direkt in der App.','Auf den Karten gibt es keine zugemauerten Ecken mehr, in denen man festsitzen konnte.']},
  {v:'3.10', t:['Silvester: Countdown bis Mitternacht, Feuerwerk und Partyhüte für alle Brawler.','Nach einem Sieg fällt Konfetti.','Lichtblitze lassen sich in den Einstellungen auf Sanft stellen.']},
  {v:'3.9', t:['Jede Welt spielt sich anders: Sprungpilze, Pulverfässer, Glatteis, Windbahnen, Mondtore und Feuerregen.','Am Kartenrand steht deine Figur nicht mehr unter den Knöpfen.']},
  {v:'3.8', t:['Mit Freunden: Welt aussuchen, ohne Bots spielen, Teams mischen, und die Siege im Raum zählen mit.']}
];

/* want = bevorzugter Abstand (Anteil der Reichweite) für Bots, over = schießt über oder durch Mauern.
   Freischalten (progress.js): unlock = ab so vielen Trophäen (0 = von Anfang an), way:'task' = mit einer Aufgabe (AC.QUESTS), way:'box' = nur aus Truhen, rar = wie selten.
   Alle Werte gelten für Level 1, jedes Level bringt AC.LEVEL.up mehr Leben und Schaden. Die Zahlen in den Texten rechnet AC.textAt um */
AC.BRAWLERS = {
  funke:  {name:'Zunder',  role:'Kämpfer',      color:'#ff7a2f', dark:'#8f3210', light:'#ffc08a', hp:5050, speed:196, reload:1.22, range:300, superCost:2400, unlock:0,   want:.5,
           atk:'Schrotflinte: 5 Kugeln mit je 320 Schaden', sup:'Sturmangriff: stürmt nach vorn, 1500 Schaden und Rückstoß', bulletSpeed:820},
  nova:   {name:'Novalie',   role:'Schützin', color:'#9a7bff', dark:'#40258f', light:'#cdbdff', hp:3200, speed:176, reload:1.5, range:650, superCost:2200, unlock:0,   want:.78,
           atk:'Präzisionsschuss mit 1150 Schaden, sehr weit', sup:'Durchschlag-Salve: 3 Strahlen durch Wände und Gegner, je 1300', bulletSpeed:1250},
  brocken:{name:'Mampfred',role:'Werfer',       color:'#8fdc4f', dark:'#3c7418', light:'#c9f59f', hp:4200, speed:168, reload:1.52, range:420, superCost:2550, unlock:0,   want:.72, over:1,
           atk:'Bombe über Wände, 1150 Flächenschaden', sup:'Megabombe: 2000 Schaden, sprengt Wände und Büsche', bulletSpeed:900},
  junkie: {name:'Junkie', role:'Chaot',        color:'#3fcf9a', dark:'#1b6b4c', light:'#b5f5da', hp:4200, speed:188, reload:1.3,  range:460, superCost:2300, unlock:0,   want:.66,
           atk:'Rauchkringel: 3 wabernde Rauchwolken mit je 420 Schaden, werden im Flug größer', sup:'Nebelbank: versteckt dein Team im Rauch, Gegner darin husten und werden langsamer', bulletSpeed:760},
  flora:  {name:'Florabell',  role:'Heilerin',     color:'#ff8fd0', dark:'#a0306e', light:'#ffd0ec', hp:3900, speed:182, reload:1.35, range:520, superCost:2100, unlock:30,  want:.7,
           atk:'Dornensalve: 3 Dornen mit je 450 Schaden', sup:'Heilblüte: Feld heilt dich und dein Team 4,5 s lang', bulletSpeed:950},
  volt:   {name:'Zacko',   role:'Assassine',    color:'#ffd93a', dark:'#9a7400', light:'#fff1a6', hp:3350, speed:221, reload:1.2, range:470, superCost:2300, unlock:80,  want:.6,
           atk:'Kettenblitz: 850 Schaden, springt auf 2 weitere Gegner (je 340)', sup:'Blitzsprung: teleportiert sich, 1000 Schaden und betäubt', bulletSpeed:1500},
  gummi:  {name:'Bubblina',  role:'Abprallerin',    color:'#ff4fae', dark:'#9c1563', light:'#ffb3dc', hp:4100, speed:184, reload:1.25, range:620, superCost:2200, unlock:150, want:.62,
           atk:'Flummis: 2 Kaugummikugeln mit je 540 Schaden, prallen zweimal von Wänden ab', sup:'Riesenflummi: riesige Kugel durchschlägt Gegner und springt viermal von Wänden', bulletSpeed:1000},
  glut:   {name:'Brandolf',   role:'Flammenwerfer', color:'#ff4a3d', dark:'#7a1410', light:'#ffab8f', hp:5200, speed:188, reload:1, range:255, superCost:2700, unlock:240, want:.55,
           atk:'Feuerstoß: durchdringt Gegner und setzt sie in Brand', sup:'Lavafeld: brennender Boden, 750 Schaden pro Sekunde', bulletSpeed:650},
  mira:   {name:'Hexlinde',   role:'Hexe',         color:'#5468f0', dark:'#222c8a', light:'#b3beff', hp:3400, speed:180, reload:1.4,  range:520, superCost:2250, way:'task', want:.72,
           atk:'Irrlichter: 2 Geisterkugeln suchen sich ihr Ziel, je 540 Schaden', sup:'Fledermausschwarm: 10 Fledermäuse schwärmen aus und jagen Gegner, je 390 Schaden', bulletSpeed:620},
  frost:  {name:'Bibbernd',  role:'Kontrolle',    color:'#8ad8ff', dark:'#2d6e96', light:'#dff4ff', hp:3800, speed:178, reload:1.35, range:560, superCost:2300, unlock:350, want:.72,
           atk:'Eissplitter: 850 Schaden und verlangsamt', sup:'Eissturm: Zone mit Schaden, verlangsamt stark', bulletSpeed:1000},
  wirbel: {name:'Kreiselda', role:'Nahkämpferin',   color:'#e6edf7', dark:'#6a7a96', light:'#ffffff', hp:5800, speed:210, reload:1.05, range:118, superCost:2300, way:'task', want:.3,
           atk:'Wirbelschlag: dreht sich und trifft alle Gegner ringsum mit 1200 Schaden', sup:'Tornado: wandert nach vorn, zieht Gegner an, verlangsamt und schadet', bulletSpeed:99999},
  rex:    {name:'Rostbert',    role:'Panzer',       color:'#aab4c6', dark:'#454e60', light:'#e1e7f2', hp:5250, speed:158, reload:1.78, range:500, superCost:3300, unlock:480, want:.68,
           atk:'Minigun: 8 Kugeln mit je 200 Schaden', sup:'Geschützturm: schießt 14 s lang selbst auf Gegner', bulletSpeed:1100},
  schatten:{name:'Munkel',role:'Assassine',   color:'#57506e', dark:'#211d2e', light:'#b9aee0', hp:4200, speed:212, reload:1.1,  range:430, superCost:2000, way:'box', rar:'episch', want:.55,
           atk:'Wurfsterne: 3 Shuriken im Fächer, je 520 Schaden', sup:'Schattenschritt: 3,5 s unsichtbar und schneller (ein Angriff beendet die Tarnung)', bulletSpeed:1150},
  bumm:   {name:'Knallfred',   role:'Artillerie',   color:'#c98a52', dark:'#6b3d18', light:'#f2cfa6', hp:4050, speed:170, reload:1.5, range:540, superCost:2500, unlock:620, want:.75,
           atk:'Rakete: explodiert beim Aufprall, 950 Flächenschaden', sup:'Raketenhagel: 6 Raketen regnen aufs Zielgebiet, je 650 Schaden', bulletSpeed:900},
  bollwerk:{name:'Burghart',role:'Beschützer',  color:'#d9a441', dark:'#7a5210', light:'#ffe3a3', hp:5950, speed:165, reload:1.45,  range:300, superCost:3000, way:'task', want:.5,
           atk:'Schildstoß: breite Welle mit 780 Schaden, durchdringt Gegner und stößt sie zurück', sup:'Schutzwall: du und dein Team in der Nähe nehmt 3 s nur halben Schaden und heilt 600', bulletSpeed:800},
  stachel:{name:'Kaktor',role:'Fallensteller', color:'#4fb84a', dark:'#1f5e1d', light:'#c4f5a8', hp:4700, speed:184, reload:1.24, range:500, superCost:2350, unlock:780, want:.7,
           atk:'Stachelkugel: 860 Schaden, platzt in 6 Stacheln', sup:'Kaktuswand: wächst 7 s lang als Deckung, Stacheln treffen Gegner ringsum', bulletSpeed:950},
  /* seit v4.0 */
  hein:   {name:'Hinnerk',   role:'Fischer',      color:'#2f93c8', dark:'#123f66', light:'#a9def8', hp:4800, speed:180, reload:1.25, range:470, superCost:2300, unlock:950, want:.8,
           atk:'Kugelfisch: bläst sich im Flug auf, aus der Nähe 700, aus der Ferne 1400 Schaden', sup:'Angelhaken: zieht den ersten Gegner, den er trifft, zu sich heran, 700 Schaden', bulletSpeed:760},
  buddel: {name:'Maulwin', role:'Tunnelgräber', color:'#7d6b63', dark:'#33282a', light:'#bfaea4', hp:5600, speed:200, reload:1.15, range:128, superCost:2400, way:'task', want:.35,
           atk:'Schaufelschlag: trifft alle Gegner vor ihm, 1300 Schaden und ein Schubs', sup:'Untertunneln: gräbt sich unter Mauern durch und bricht am Ziel hervor, 1400 Schaden', bulletSpeed:99999},
  kiwi:   {name:'Kiwilma',   role:'Wurfvogel', color:'#a0713f', dark:'#4a2c12', light:'#e2c096', hp:4300, speed:200, reload:1.25, range:430, superCost:2300, way:'box', rar:'selten', want:.7,
           atk:'Bumerang: trifft auf dem Hinweg und auf dem Rückweg, je 700 Schaden', sup:'Bumerang-Kreis: 4 s lang kreisen Bumerangs um sie, 1000 Schaden pro Sekunde', bulletSpeed:820},
  buh:    {name:'Buhnifaz',    role:'Gespenst',     color:'#d9ccff', dark:'#5d4a9c', light:'#ffffff', hp:3700, speed:186, reload:1.35, range:430, superCost:2300, way:'box', rar:'selten', want:.75, over:1,
           atk:'Spukgeister: 2 Geister schweben durch Mauern, je 580 Schaden', sup:'Buh!: Gegner ringsum rennen 1,5 s lang erschrocken davon, 500 Schaden', bulletSpeed:640},
  kasimir:{name:'Kartomir',role:'Zauberer',     color:'#c23a5c', dark:'#5a1228', light:'#f7b2c1', hp:4000, speed:182, reload:1.35, range:500, superCost:2400, way:'box', rar:'episch', want:.7,
           atk:'Zauberkarten: 3 Karten treffen sich im Bogen am Ziel, je 520 Schaden', sup:'Simsalabim: verwandelt Gegner im Kreis 2 s lang in Hühner, 600 Schaden', bulletSpeed:900},
  plopp:  {name:'Blubbert',  role:'Professor',    color:'#b452e6', dark:'#4e1470', light:'#ecc7ff', hp:4000, speed:180, reload:1.3,  range:440, superCost:2500, way:'box', rar:'legendaer', want:.62,
           atk:'Blubberblasen: 3 Blasen, die in der Luft hängen bleiben, je 480 Schaden', sup:'Riesentrank: 6 s lang riesig, mehr Schaden, hält mehr aus, heilt 800', bulletSpeed:560}
};
if(AC.LADEN)Object.assign(AC.BRAWLERS.junkie,{name:'Zottel',atk:'Nebelkringel: 3 wabernde Nebelwolken mit je 420 Schaden, werden im Flug größer',sup:'Nebelbank: versteckt dein Team im Nebel, Gegner darin husten und werden langsamer'});
AC.BRAWLER_KEYS = Object.keys(AC.BRAWLERS);
/* ================= Tricks =================
   Die zweite Fähigkeit jedes Brawlers: ein Tipp (am PC Taste Q), kein Zielen, danach cd Sekunden Pause. Von Anfang an für alle da. Simulation in trick.js, Symbol und Effekte in render.js.
   name und txt stehen beim Brawler, die Zahlen im Text müssen zu den Werten passen (tests/tricks.cjs). tip steht in den ersten Runden mit diesem Brawler unten im Bild. go = bringt die Figur woandershin, drop = lässt den Ball fallen, att = Angriff (verrät einen im Busch).
   r = Umkreis, sec/keep = Sekunden, dmg = Schaden, dps = Schaden pro Sekunde. **Hier wird gebalanct** (node tools/balance.cjs) */
AC.TRICKS = {
  funke:   {cd:15, name:'Volle Ladung',  tip:'Alle Schüsse sofort nachladen', txt:'lädt sofort alle Schüsse nach'},
  nova:    {cd:9, name:'Sternschnuppe', tip:'Blitzschnell wegsausen', txt:'saust blitzschnell ein Stück in Laufrichtung', go:1, v:950, t:.2},
  brocken: {cd:12, name:'Erdstoß',       tip:'Gegner ringsum wegschleudern', txt:'stampft auf, Gegner ringsum fliegen weg und nehmen 600 Schaden', att:1, r:165, dmg:600, push:120},
  junkie:  {cd:13, name:'Rappel',        tip:'3 Sekunden lang viel schneller rennen', txt:'dreht durch und rennt 3 Sekunden lang viel schneller', sec:3},
  flora:   {cd:16, name:'Frischer Pilz', tip:'Einen Heilpilz pflanzen', txt:'pflanzt einen Heilpilz, aber auch Gegner dürfen ihn essen', keep:20, max:2},
  volt:    {cd:12, name:'Zurückspulen',  tip:'Dorthin zurück, wo du vor 2 Sekunden warst', txt:'springt dorthin zurück, wo er vor 2 Sekunden war', go:1, sec:2, min:40},
  gummi:   {cd:17, name:'Gummihaut',     tip:'Schüsse prallen an dir ab', txt:'lässt 2 Sekunden lang Schüsse abprallen, sie fliegen mit halber Kraft zurück', sec:2, back:.5},
  glut:    {cd:12, name:'Feuerspur',     tip:'Eine Spur aus Feuer ziehen', txt:'zieht 3 Sekunden lang eine Spur aus Feuer, 600 Schaden pro Sekunde', att:1, sec:3, keep:2.4, r:40, step:34, dps:600},
  mira:    {cd:12, name:'Besenritt',     tip:'Über Mauern und Wasser fliegen', txt:'fliegt ein Stück über alles hinweg, auch über Mauern und Wasser', go:1, min:110, max:270},
  frost:   {cd:16, name:'Eisblock',      tip:'Im Eis bist du unverwundbar und heilst', txt:'friert sich 2 Sekunden lang ein, ist so lange unverwundbar und heilt 1200', sec:2, heal:1200},
  wirbel:  {cd:17, name:'Strudel',       tip:'Gegner zu dir heranziehen', txt:'zieht alle Gegner in der Nähe zu sich heran', att:1, r:270, pull:130, slow:.4},
  rex:     {cd:20, name:'Reparatur',     tip:'Dich und deinen Geschützturm reparieren', txt:'heilt 1200 Leben und macht seinen Geschützturm wieder ganz', heal:1200},
  schatten:{cd:10, name:'Sternenkreis',  tip:'Wurfsterne rundherum werfen', txt:'wirft 8 Wurfsterne rundherum, je 450 Schaden', att:1, n:8, dmg:450, range:300},
  bumm:    {cd:9, name:'Knallfrosch',   tip:'Einen Knallfrosch als Falle legen', txt:'legt einen Knallfrosch, 1200 Schaden für den Gegner, der darauf tritt', r:34, blast:110, dmg:1200, arm:.6, keep:30, max:3},
  bollwerk:{cd:18, name:'Vorwärts!',     tip:'Dein ganzes Team rennt schneller', txt:'macht sich und sein Team in der Nähe 3 Sekunden lang schneller', r:320, sec:3},
  stachel: {cd:11, name:'Dornenteppich', tip:'Dornen streuen, die Gegner bremsen', txt:'streut Dornen, 500 Schaden pro Sekunde, Gegner werden darin langsamer', att:1, r:130, keep:5, dps:500},
  hein:    {cd:15, name:'Fischernetz',   tip:'Gegner ringsum kurz festhalten', txt:'wirft ein Netz um sich, Gegner darin hängen kurz fest und nehmen 300 Schaden', att:1, r:170, dmg:300, hold:.8},
  buddel:  {cd:12, name:'Fallgrube',     tip:'Eine Grube als Falle graben', txt:'gräbt eine Grube, wer hineinfällt, nimmt 600 Schaden und steckt kurz fest', r:32, dmg:600, hold:1.1, arm:.6, keep:30, max:2},
  kiwi:    {cd:12, name:'Federwirbel',   tip:'Schüsse und Gegner wegfegen', txt:'fegt gegnerische Schüsse in der Nähe weg und schiebt Gegner zurück', r:230, push:80},
  buh:     {cd:16, name:'Geisterform',   tip:'Kurz geht alles durch dich hindurch', txt:'ist 2 Sekunden lang unverwundbar, kann dabei aber nicht angreifen', drop:1, sec:2},
  kasimir: {cd:14, name:'Glückskarte',   tip:'Eine Karte ziehen: Was ist es wohl?', txt:'zieht eine Glückskarte: 1000 Heilung, volle Ladung, Tempo oder Schutz', heal:1000, fast:3, guard:2.5},
  plopp:   {cd:16, name:'Schrumpfpulver', tip:'Gegner ringsum winzig machen', txt:'schrumpft Gegner ringsum 4 Sekunden lang, sie machen nur halben Schaden', att:1, r:200, sec:4}
};
/* Verwandlungen: big = Riesentrank von Plopp (dmg = macht so viel mehr, take = nimmt nur so viel), tiny = geschrumpft, hen = Huhn (speed = Tempo). size = so groß wird die Figur gezeichnet und getroffen */
AC.MORPH = { big:{size:1.45, dmg:1.35, take:.6}, tiny:{size:.62, dmg:.5}, hen:{speed:.8} };
/* Bot-Stärke in 10 Stufen. Ankerpunkte: Stufe 1, 2 (= früher „Leicht“), 4 (= „Normal“), 7 (= „Schwer“), 10 (Profi).
   Dazwischen wird gleichmäßig verteilt (AC.botSkill). Hier wird die Bot-Stärke gebalanct. */
AC.BOT_LEVEL_NAMES = ['','Sehr leicht','Leicht','Leicht','Mittel','Mittel','Schwer','Schwer','Sehr schwer','Sehr schwer','Profi'];
AC.BOT_ANCHOR_LV = [1,2,4,7,10];
AC.BOT_ANCHORS = {           //  1     2     4     7     10
  dmg:       [.25, .35, .5,  .75, 1],    // Schaden gegen echte Spieler (Anteil)
  reload:    [1.9, 1.7, 1.4, 1.15,1],    // so viel langsamer laden Bots nach
  lead:      [0,   .1,  .45, .9,  1],    // wie gut sie vorhalten (Laufweg vorhersehen)
  spread:    [1,   .8,  .5,  .22, .08],  // Zielfehler beim Schießen
  react:     [2.1, 1.7, 1,   .45, .22],  // Pause zwischen zwei Schüssen …
  reactR:    [1.2, 1,   .7,  .35, .2],   // … plus zufällig bis zu so viel
  react0:    [2.6, 2,   2,   2,   1],    // Schrecksekunde am Rundenanfang
  dodge:     [0,   0,   .15, .55, .8],   // Chance, einer Kugel auszuweichen
  lobDodge:  [0,   .15, .4,  .65, .85],  // Chance, einer Bombe auszuweichen …
  lobSee:    [1,   .6,  .45, .35, .25],  // … und so viele Sekunden nach dem Wurf bemerken sie sie
  hunt:      [0,   0,   2.5, 4,   5],    // Sekunden, die sie verschwundene Gegner im Busch suchen
  boxMax:    [1,   2,   3,   5,   12],   // Showdown: so viele Kraftwürfel holen sie sich aus Kisten
  farm:      [32,  30,  27,  24,  18],   // Showdown: so viele Sekunden sammeln sie erst, bevor sie Gegner suchen
  humanAvoid:[1.45,1.3, 1.3, 1,   1],    // über 1: greifen lieber andere Bots an als echte Spieler
  superUse:  [.5,  1,   1,   1,   1.4],  // wie gern sie den Super einsetzen
  speed:     [.88, 1,   1,   1,   1],    // Lauftempo
  ballAim:   [.35, .3,  .18, .1,  .05],  // Torjagd: Ungenauigkeit beim Schuss
  ballShot:  [260, 300, 380, 440, 480],  // Torjagd: ab dieser Entfernung schießen sie aufs Tor
  corner:    [0,   .3,  .6,  .85, 1],    // Torjagd: wie gezielt sie am Torwart vorbei in die Ecke schießen
  keep:      [.12, .25, .5,  .75, .95],  // Torjagd: wie schnell der Torwart auf einen Schuss reagiert
  trick:     [0,   .1,  .35, .7,  1],    // Köpfchen: Wüste: auf ein Pulverfass neben dem Gegner schießen, nicht auf Gummis Gummihaut schießen, Knallfrösche sehen
  pass:      [.1,  .15, .25, .4,  .5],   // Torjagd: wie gern sie abspielen
  useTrick:  [0,   .3,  1,   2.5, 6]     // so oft je Sekunde überlegen sie, ob sich ihr Trick gerade lohnt (trick.js)
};
/* Werte einer Tabelle für eine Stufe 1–10 ausrechnen (zwischen den Ankerpunkten gleichmäßig) */
AC.atLevel = function(table,lvl){
  lvl=Math.min(10,Math.max(1,Math.round(+lvl)||4));
  const LV=AC.BOT_ANCHOR_LV,o={lvl};let i=0;while(i<LV.length-2&&lvl>LV[i+1])i++;
  const f=(lvl-LV[i])/(LV[i+1]-LV[i]);
  for(const k in table){const a=table[k];o[k]=a[i]+(a[i+1]-a[i])*f;}
  return o;
};
AC.botSkill = function(lvl){
  const o=AC.atLevel(AC.BOT_ANCHORS,lvl);lvl=o.lvl;
  o.ammo=lvl<=3?1:lvl<=8?2:3;                         // Schuss auf einmal (Spieler haben 3)
  o.focus=lvl>=4;                                     // gemeinsam ein Ziel angreifen
  o.bushShot=lvl>=7;                                  // auf Verdacht in Büsche schießen
  return o;
};
AC.levelOfDiff = d=>[2,4,7][d]||4;                    // alte Einstellung (0/1/2) in eine Stufe umrechnen

// Karten-Welten: Jede Runde wird eine zufällige Welt mit Namen gewählt (Aussehen in render.js, THEMES)
AC.MAP_THEMES = {
  meadow:  { name:'Wiese',  maps:['Blumenwiese','Sonnige Lichtung','Hasenhügel','Grüne Schlucht'] },
  desert:  { name:'Wüste',  maps:['Kaktus-Canyon','Heiße Dünen','Skorpiontal','Staubige Arena'] },
  snow:    { name:'Winter', maps:['Frostgipfel','Eisige Schlucht','Schneeballfeld','Polarlager'] },
  autumn:  { name:'Herbst', maps:['Herbstwald','Pilzlichtung','Laubhügel','Kürbisfeld'] },
  night:   { name:'Nacht',  maps:['Mondscheinpark','Glühwürmchen-Hain','Geisterplatz','Sternenhof'] },
  volcano: { name:'Vulkan', maps:['Lavagrube','Feuerberg','Glutkessel','Aschefeld'] }
};
AC.THEME_KEYS = Object.keys(AC.MAP_THEMES);

/* ================= Besonderheiten der Welten =================
   In jeder Welt gibt es etwas, das es in den anderen nicht gibt. Simulation in special.js, Aussehen in render.js. Nicht im Bosskampf (dort würden die
   Ausweichzeiten nicht mehr stimmen) und nicht auf dem Trainingsplatz. In den Rundeneinstellungen abschaltbar (new World(…,{special:false})).
   name steht bei der Weltauswahl, tip kommt beim Start der ersten Runden in dieser Welt. */
AC.SPECIALS = {
  meadow:  { k:'jump', name:'Sprungpilze', one:'Pilz',  tip:'Blaue Sprungpilze tragen dich über Mauern!' },
  desert:  { k:'keg',  name:'Pulverfässer', one:'Fass', tip:'Triff ein Pulverfass, wenn ein Gegner daneben steht!' },
  snow:    { k:'ice',  name:'Glatteis', one:'Eis',     tip:'Auf dem Eis rutschst du: Lenk früh genug!' },
  autumn:  { k:'wind', name:'Windbahnen', one:'Wind',   tip:'Lauf mit dem Wind, dann bist du viel schneller!' },
  night:   { k:'gate', name:'Mondtore', one:'Mondtor',     tip:'Mondtore bringen dich auf die andere Seite!' },
  volcano: { k:'fire', name:'Feuerregen', one:'Feuer',   tip:'Feuerregen: Raus aus den roten Kreisen!' }
};
/* Werte dazu. Zeiten in Sekunden, Strecken in Punkten (eine Kachel = 48) */
AC.SPX = {
  jump:{ dur:.7, h:72, reach:27, cool:1, min:4.4, max:7.3 },                    // dur = Flugzeit, h = Flughöhe, reach = so nah muss man heran, min/max = Sprungweite in Kacheln
  keg: { fuse:.5, chain:.22, r:112, dmg:1400, back:20 },                         // fuse = Zündschnur, chain = Zündschnur, wenn ein anderes Fass es ansteckt, back = so lange, bis ein neues dasteht
  ice: { grip:2.4, boost:1.12, ball:.3 },                                        // grip = wie schnell man Tempo und Richtung ändert, boost = Höchsttempo, ball = Reibung des Balls (Anteil)
  wind:{ v:95, ball:260 },                                                       // v = Schub für Figuren, ball = Beschleunigung für den Ball
  gate:{ reach:25, cool:2, shield:.5 },                                          // cool = so lange kann dieselbe Figur kein Tor benutzen, shield = Schutz bei der Ankunft
  fire:{ first:14, every:15, more:3, warn:2, fall:1.5, gap:.07, r:80, dmg:1000, burn:1.6, n:10, sd:16 }   // every+more = Pause, warn = Grollen vorher, fall = Warnzeit am Boden, n/sd = Brocken (Arena/Showdown)
};
/* Kacheln der Besonderheiten. wind + 0 rechts, 1 links, 2 runter, 3 hoch */
AC.TILE = { ice:6, keg:7, pad:8, gate:9, wind:10 };
// Treffer aus einem Super laden den nächsten Super nur zu diesem Anteil auf (sonst hätte man nach jedem Super gleich wieder einen)
AC.SUPER_BACK = .25;
// Showdown: So viel Schaden machen Bots gegeneinander (gegen echte Spieler gilt „dmg“ aus den Bot-Stufen)
AC.DUEL = .5;
// Heilpilz: wächst an festen Stellen der Karte nach und heilt einen Teil der Lebenspunkte
AC.HEAL_ITEM = { amount:.35, every:18, first:10 };
/* Showdown-Gas: Der letzte Kreis bleibt wait Sekunden offen, dann schließt er sich in close Sekunden ganz. So endet jede Runde, auch wenn sich die Letzten verstecken */
AC.GAS = { wait:15, close:20 };

// time = Spielzeit in Sekunden (0 = ohne Zeitlimit), goal = kurze Aufgabe beim Start (die ersten Male statt des Kartennamens)
AC.MODES = {
  showdown:{name:'Showdown',      short:'Jeder gegen jeden', desc:'6 Brawler, Giftgas, Power-Würfel. Der Letzte gewinnt.', teams:false, color:'#7ee05a', time:0, goal:'Überlebe als Letzter!'},
  gems:    {name:'Edelsteinjagd', short:'3 gegen 3',         desc:'Sammelt 10 Edelsteine aus der Mine und haltet sie 15 Sekunden.', teams:true, color:'#b56cff', time:150, goal:'Sammelt 10 Edelsteine!'},
  bounty:  {name:'Kopfgeldjagd',  short:'3 gegen 3',         desc:'Besiegte bringen Sterne. Wer nach 2 Minuten mehr Sterne hat, gewinnt.', teams:true, color:'#ffc93a', time:120, goal:'Besiegt Gegner für Sterne!'},
  ball:    {name:'Torjagd',       short:'3 gegen 3',         desc:'Schießt den Ball ins gegnerische Tor. Wer 2 Tore hat, gewinnt.', teams:true, color:'#3fd6c0', time:120, goal:'Schießt 2 Tore!'},
  zone:    {name:'Zonenkampf',    short:'3 gegen 3',         desc:'Haltet die wandernde Zone. Wer zuerst 100 % hat, gewinnt.', teams:true, color:'#ff7f50', time:150, goal:'Haltet den Kreis!'},
  boss:    {name:'Bosskampf',     short:'Alle gegen einen',  desc:'Besiegt zusammen König Groll. Für bis zu 6 Freunde in einem Team.', teams:true, coop:true, color:'#e8455f', time:180, goal:'Besiegt König Groll!'}
};
/* Torjagd: Ball und Tore (Tor = Lücke in der Randmauer, Kacheln GOAL_X0..GOAL_X1) */
AC.BALL = {r:13, kick:980, power:1450, friction:1.7, goalsToWin:2, extra:45, goalX0:8, goalX1:12};   // extra: Sekunden Verlängerung bei Gleichstand (nächstes Tor gewinnt)
/* Zonenkampf: Kreis auf der Mittellinie (für beide Teams gleich weit), der zwischen drei Stellen wandert.
   rate = Prozent pro Sekunde, extra = Zuschlag je weiterem Mitspieler Vorsprung, contested = Faktor, wenn auch Gegner drinstehen (die Mehrheit zählt)
   first/move = Sekunden bis zum (ersten/nächsten) Wechsel, warn = so lange vorher wird die nächste Stelle gezeigt, spots = Spalten der Karte */
AC.ZONE = {r:122, rate:2.3, extra:.2, contested:.4, first:34, move:26, warn:5, spots:[4,10,16]};
AC.MODE_KEYS = Object.keys(AC.MODES);
/* Zufall: kein eigener Modus, sondern „nach jeder Runde ein anderer“. Der nächste steht immer schon fest (P.mode, im Raum L.mode), damit man sich den passenden Brawler aussuchen kann. */
AC.MIX = {name:'Zufall', short:'Jede Runde anders', desc:'Nach jeder Runde ein anderer Modus. Du siehst vorher, welcher.', color:'#c14fe0'};
/* ================= Spaßregeln (seit v4.2) =================
   Eine Regel gilt die ganze Runde für alle gleich, auch für die Bots. Es sind einfache Faktoren, die World überall über this.ru liest (und client.js beim Gast genauso):
   speed Tempo · reload Nachladezeit · hp Leben · size so groß wird die Figur gezeichnet, hit so groß ist ihre Trefferfläche (an Mauern bleibt sie gleich breit, sonst käme sie nicht durch die Lücken) ·
   dmg Schaden · sup so viel schneller lädt der Super, full = am Anfang schon voll · trick Pause des Tricks · bounce so oft prallen Kugeln ab, range so viel weiter fliegen sie ·
   leech dieser Teil des Schadens heilt den Schützen · dark so weit sieht man (0 = alles) · ice der ganze Boden ist Eis (theme = dafür immer diese Welt).
   Nicht im Bosskampf (dort würden die Ausweichzeiten nicht mehr stimmen) und nicht auf dem Trainingsplatz (AC.ruleFits). short steht auf Karten und im Raum, txt im Fenster */
AC.NO_RULE = {speed:1, reload:1, hp:1, size:1, hit:1, dmg:1, sup:1, full:0, trick:1, bounce:0, range:1, leech:0, dark:0, ice:0};
AC.RULES = {
  riesen: {name:'Riesen',        short:'Alle sind riesig',              txt:'Alle sind riesig und halten fast doppelt so viel aus. Dafür trifft man sie auch leichter.', tip:'Riesen sind leicht zu treffen: Bleib in Bewegung!', color:'#ff9a3d', hp:1.8, size:1.5, hit:1.4, speed:.94},
  winzig: {name:'Winzlinge',     short:'Alle sind winzig und flink',    txt:'Alle sind winzig, flink und schwer zu treffen. Dafür halten sie weniger aus.', tip:'Winzlinge halten wenig aus: Weich gut aus!', color:'#7ee05a', hp:.62, size:.62, hit:.7, speed:1.2},
  turbo:  {name:'Turbo',         short:'Alles geht viel schneller',     txt:'Alle rennen viel schneller und laden doppelt so schnell nach.', tip:'Du lädst doppelt so schnell nach: Schieß viel!', color:'#4fb7ff', speed:1.3, reload:.5},
  super:  {name:'Super-Party',   short:'Dein Super ist fast immer voll',txt:'Dein Super ist von Anfang an voll und lädt dreimal so schnell wieder auf.', tip:'Dein Super ist schon voll: Benutz ihn gleich!', color:'#ffd23f', sup:3, full:1},
  trick:  {name:'Trick-Fieber',  short:'Tricks fast ohne Pause',        txt:'Dein Trick ist nach ein paar Sekunden schon wieder bereit. Benutz ihn, so oft du kannst!', tip:'Dein Trick ist gleich wieder bereit: Nutz ihn oft!', color:'#35d6c8', trick:.25},
  flummi: {name:'Flummi',        short:'Kugeln prallen von Mauern ab',  txt:'Alle Kugeln prallen von Mauern ab und fliegen viel weiter. Schieß um die Ecke!', tip:'Kugeln prallen ab: Schieß um die Ecke!', color:'#ff6fbe', bounce:3, range:1.6},
  vampir: {name:'Vampire',       short:'Wer trifft, heilt sich',        txt:'Wer trifft, heilt sich selbst: Fast die Hälfte vom Schaden bekommst du als Leben zurück.', tip:'Treffer heilen dich: Greif an!', color:'#ff5a78', leech:.4},
  wucht:  {name:'Volle Wucht',   short:'Jeder Treffer tut doppelt weh', txt:'Jeder Treffer macht doppelten Schaden. Nutz die Deckung, sonst ist es schnell vorbei!', tip:'Jeder Treffer tut doppelt weh: Nutz die Deckung!', color:'#ff6a35', dmg:2},
  dunkel: {name:'Im Dunkeln',    short:'Du siehst nur, was nah ist',    txt:'Es ist stockfinster. Du siehst nur, was in der Nähe ist. Aber wer schießt, verrät sich!', tip:'Im Dunkeln verrät sich, wer schießt!', color:'#8f7bff', dark:250},
  eis:    {name:'Eisbahn',       short:'Der ganze Boden ist aus Eis',   txt:'Der ganze Boden ist aus Eis. Alle rutschen, und der Ball rollt ewig.', tip:'Du rutschst weiter: Lenk früh genug!', color:'#9fe4ff', ice:1, theme:'snow'}
};
AC.RULE_KEYS = Object.keys(AC.RULES);
AC.isRule = k=>AC.RULE_KEYS.includes(k);
AC.ruleFits = mode=>mode!=='boss'&&mode!=='training';
AC.ruleOf = k=>Object.assign({},AC.NO_RULE,AC.isRule(k)?AC.RULES[k]:null);
/* Tages-Event: jeden Tag eine andere verrückte Runde, für alle dieselbe (hängt wie die Tagesaufgaben nur vom Datum ab). Der erste Sieg am Tag bringt eine Truhe (AC.eventWin in rewards.js).
   Zwanzig Paare aus Modus und Regel mit eigenem Namen, danach geht es von vorn los. Dieselbe Regel kommt frühestens nach acht Tagen wieder, derselbe Modus nach drei (tests/regeln.cjs prüft das) */
AC.EVENTS = [
  ['bounty','vampir','Vampirjagd'],['gems','flummi','Flummi-Mine'],['ball','riesen','Riesen-Kicker'],['bounty','wucht','Volltreffer'],['zone','eis','Eistanz'],
  ['gems','trick','Trickkiste'],['showdown','winzig','Aufstand der Winzlinge'],['zone','dunkel','Nachtschicht'],['gems','super','Super-Mine'],['bounty','flummi','Querschläger'],
  ['showdown','vampir','Nacht der Vampire'],['gems','turbo','Edelstein-Rausch'],['ball','eis','Eishockey'],['showdown','wucht','Harte Nüsse'],['zone','riesen','Platz da, Riesen!'],
  ['ball','winzig','Mini-Kicker'],['showdown','dunkel','Stockfinster'],['bounty','trick','Meister der Tricks'],['zone','super','Super-Party'],['ball','turbo','Turbo-Torjagd']
];
AC.eventOf = day=>{const[mode,rule,name]=AC.EVENTS[((day%AC.EVENTS.length)+AC.EVENTS.length)%AC.EVENTS.length];return{day,mode,rule,name,theme:AC.RULES[rule].theme||(rule==='dunkel'?'night':AC.THEME_KEYS[day*5%AC.THEME_KEYS.length])};};

/* Ziehen wie aus einem Beutel: Alle sechs Modi kommen einmal dran, bevor sich einer wiederholt, und nie derselbe zweimal hintereinander. bag (steht im Profil) wird dabei verändert. */
AC.drawMode = (bag, last, rnd=Math.random) => {
  const ok=AC.MODE_KEYS.filter(k=>bag.includes(k)).sort((a,b)=>bag.indexOf(a)-bag.indexOf(b));
  if(!ok.some(k=>k!==last)){ok.length=0;ok.push(...AC.MODE_KEYS.map(k=>[rnd(),k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]));}
  const k=ok.splice(ok.findIndex(x=>x!==last),1)[0];
  bag.splice(0,bag.length,...ok);return k;
};

/* ================= Bosskampf =================
   Alle Spieler zusammen (Team 0) gegen König Groll, einen wandelnden Felsen mit Kristallkrone (Team 1). Simulation in boss.js, Aussehen in render.js.
   Grundsätze: Jeder Angriff wird vorher auf dem Boden angezeigt, und die Zeit reicht zum Ausweichen. Stufe 1–10 macht ihn stärker, nicht unfair.
   coop:true im Modus heißt: ein einziges Team, in der Lobby keine Teamwahl. */
AC.BOSS = {
  states:['intro','walk','stomp','charge','dash','rain','ring','call','rage','stun','rest'],   // Reihenfolge = Nummer im Netz
  phases:[.66,.33],                              // ab diesem Anteil Leben wird er wütend: neue Angriffe, schneller, ruft Kiesel
  intro:2.4, rage:1.5, stun:1.7, stunBonus:1.35, // betäubt (gegen eine Mauer gerannt) nimmt er mehr Schaden
  superCharge:.3,                                // Treffer auf den Boss laden den Super nur so stark auf (er ist kaum zu verfehlen)
  keep:105,                                      // so nah geht er heran
  stomp: {wind:.95, r:150, dmg:1300, push:60, rest:.6},          // Stampfer: Kreis um ihn herum
  charge:{wind:.95, min:.75, len:640, v:860, w:128, dmg:1500, push:80},   // Ansturm: Streifen am Boden, gegen eine Mauer = betäubt. min: So lange ist er mindestens angekündigt, damit auch langsame Brawler herauskommen
  rain:  {gap:.17, fall:1.15, rad:74, dmg:900},                  // Steinhagel: rote Kreise, zuerst bei den Spielern
  ring:  {wind:.85, v:330, len:640, dmg:430},                    // Kristallring: Splitter in alle Richtungen, Strahlen zeigen vorher, wohin
  callEvery:17, kids:4,                          // so oft ruft er Kiesel, so viele gibt es höchstens gleichzeitig
  kid:{dmg:300, wind:.4, cool:1.3},
  down:10, revive:2, revR:70, revHp:.5,          // Besiegte kommen nach down Sekunden selbst zurück oder früher, wenn ein Mitspieler revive Sekunden bei ihnen steht
  team:2.2, botW:.6, solo:.35,                   // Leben je nach Team: ein Mensch zählt 1, ein Bot botW; team = Mensch mit zwei Bots
  more:{dmg:.05, pause:.06, rocks:1, kids:.34, revive:.5, down:2},   // Zuschlag für jeden Spieler ab dem vierten
  start:[12,5], spawns:[[12,16],[9,16],[15,16],[10,18],[14,18],[12,18]], heal:[[2,10],[22,10]],
  /* Karten: # Mauer (zerbricht, wenn er dagegen rennt), b Busch, w Wasser. Durchgänge mindestens 3 Kacheln breit, sonst passt er nicht durch */
  maps:[['#########################',
         '#.......................#',
         '#.......................#',
         '#..bb...............bb..#',
         '#..bb...............bb..#',
         '#.......................#',
         '#.......................#',
         '#......##.......##......#',
         '#......##.......##......#',
         '#.......................#',
         '#.......................#',
         '#.......................#',
         '#......##.......##......#',
         '#......##.......##......#',
         '#.......................#',
         '#.......................#',
         '#..bb...............bb..#',
         '#..bb...............bb..#',
         '#.......................#',
         '#.......................#',
         '#########################'],
        ['#########################',
         '#.......................#',
         '#.bb.................bb.#',
         '#.bb.................bb.#',
         '#.....##.........##.....#',
         '#.....#...........#.....#',
         '#.......................#',
         '#.......................#',
         '#.......................#',
         '#.......www...www.......#',
         '#.......www...www.......#',
         '#.......................#',
         '#.......................#',
         '#.......................#',
         '#.....#...........#.....#',
         '#.....##.........##.....#',
         '#.......................#',
         '#.bb.................bb.#',
         '#.bb.................bb.#',
         '#.......................#',
         '#########################'],
        ['#########################',
         '#.......................#',
         '#.......................#',
         '#...bb.............bb...#',
         '#...bb.............bb...#',
         '#.......................#',
         '#....###.........###....#',
         '#.......................#',
         '#.......................#',
         '#...........b...........#',
         '#..........b#b..........#',
         '#...........b...........#',
         '#.......................#',
         '#.......................#',
         '#....###.........###....#',
         '#.......................#',
         '#...bb.............bb...#',
         '#...bb.............bb...#',
         '#.......................#',
         '#.......................#',
         '#########################']]
};
/* Stärke des Bosses je Stufe (Ankerpunkte wie bei den Bots: 1, 2, 4, 7, 10). Hier wird der Bosskampf gebalanct. */
AC.BOSS_ANCHORS = {
  hp:    [60e3,80e3,132e3,196e3,235e3],  // Leben gegen einen Menschen mit zwei Bots
  dmg:   [.45, .65, 1.02,1.38,1.62],    // Schaden (Anteil der Werte oben)
  wind:  [1.35,1.25,1.05,.9,  .8],      // Vorwarnzeit (Vielfaches der Werte oben)
  pause: [2.3, 2,   1.5, 1.1, .8],      // Sekunden zwischen zwei Angriffen
  speed: [78,  84,  96,  112, 126],     // Lauftempo
  rocks: [3,   3,   5,   6,   8],       // Steine je Steinhagel (je Phase 2 mehr)
  shards:[10,  11,  13,  15,  17],      // Splitter je Kristallring
  kids:  [1,   2,   2,   3,   4],       // Kiesel je Ruf
  kidHp: [900, 1100,1500,2000,2500]
};
AC.bossSkill = lvl=>AC.atLevel(AC.BOSS_ANCHORS,lvl);
/* Boss und Helfer sind Einheiten wie die Brawler, stehen aber in keiner Brawler-Liste. npc: 1 = Kiesel, 2 = Boss, r = Größe (Brawler: 20) */
Object.defineProperty(AC.BRAWLERS,'groll',{value:{name:'König Groll', role:'Boss', npc:2, r:60, color:'#7f8aa6', dark:'#353b52', light:'#c3ccdf', hp:1e5, speed:100, reload:1, range:600, superCost:1e9, unlock:1e9, want:.2, bulletSpeed:330}});
Object.defineProperty(AC.BRAWLERS,'kiesel',{value:{name:'Kiesel', role:'Helfer', npc:1, r:15, color:'#939db5', dark:'#3d4359', light:'#d3daea', hp:1500, speed:172, reload:1, range:60, superCost:1e9, unlock:1e9, want:.2, bulletSpeed:600}});

/* Trainingsplatz: zum Üben und Ausprobieren, ohne Zeit und ohne Trophäen. Steht absichtlich nicht in MODE_KEYS (keine Lobby, keine Aufgaben, kein Zufall). */
AC.MODES.training = {name:'Trainingsplatz', short:'Üben und testen', desc:'Probier in Ruhe jeden Brawler aus, auch gesperrte.', teams:true, color:'#4fa8ff', time:1e9, goal:'Probier alles aus!'};
/* Übungspuppe: nicht aufzählbar, damit sie in keiner Brawler-Liste auftaucht */
Object.defineProperty(AC.BRAWLERS,'puppe',{value:{name:'Puppe', role:'Übungspuppe', color:'#e6b877', dark:'#7a4a1c', light:'#fff0cf', hp:4000, speed:240, reload:1, range:430, superCost:1e9, unlock:1e9, want:.5, bulletSpeed:430}});
/* Karte: # Wand, b Busch, w Wasser. Puppen: stand = steht, move = fährt zur Stelle to und zurück (v = Tempo), shoot = wirft langsame Bälle auf jeden, der näher als range kommt */
AC.TRAIN = {
  map:['#########################',
       '#.......................#',
       '#.......................#',
       '#.......................#',
       '#......##.......##......#',
       '#......#.........#...bb.#',
       '#....................bb.#',
       '#.......................#',
       '#....#..................#',
       '#....#..................#',
       '#..................bbb..#',
       '#..................bbb..#',
       '#.bb...............bbb..#',
       '#.bb..ww.........ww.....#',
       '#.bb..ww.........ww.....#',
       '#.......................#',
       '#.......................#',
       '#.......................#',
       '#########################'],
  start:[12,15], heal:[22,16], sup:6, trick:4,   // sup, trick = Sekunden, bis Super und Trick von selbst wieder bereit sind
  dummies:[{k:'stand',n:'Puppe',x:12,y:12},{k:'stand',n:'Puppe',x:8,y:9},{k:'stand',n:'Puppe',x:12,y:5},{k:'stand',n:'Versteckt',x:20,y:11},
    {k:'move',n:'Läufer',x:7,y:7,to:[18,7],v:115},{k:'move',n:'Flitzer',x:4,y:2,to:[20,2],v:200},{k:'shoot',n:'Werfer',x:2,y:5,dmg:300,every:1.5}]
};

/* Geschoss-Stile (Index wird übers Netz geschickt) */
AC.STYLES = ['pellet','snipe','bolt','thorn','volt','flame','ice','mini','turret','smoke','shuriken','rocket','wisp','bat','gum','megagum','shieldwave','cball','needle','shard','puffer','hook','card','spook','boomer','bubble'];
/* Besonderheiten der Geschosse (muss zu World.fireShot/superShot passen, tests/sim.cjs prüft das). Gäste rechnen damit fremde Kugeln zwischen zwei Datenpaketen weiter */
AC.STYLE_SIM = {pellet:{r:6},mini:{r:6},turret:{r:6},needle:{r:5},volt:{r:8},ice:{r:8},shuriken:{r:8},rocket:{r:9},cball:{r:9},smoke:{r:12},
  bolt:{r:11,pierce:true,wall:true},flame:{r:13,pierce:true},shieldwave:{r:24,pierce:true},gum:{r:8,bounce:2},megagum:{r:22,bounce:4,pierce:true},wisp:{r:10,home:3.4},bat:{r:9,home:4.6},shard:{r:9},
  puffer:{r:9,grow:13},hook:{r:11},card:{r:9},spook:{r:12,wall:true},boomer:{r:13,pierce:true,back:430},bubble:{r:14,brake:560}};
AC.STYLE_SPEED = {pellet:820,snipe:1250,bolt:1350,thorn:950,volt:1500,flame:650,ice:1000,mini:1100,turret:1000,
  smoke:760,shuriken:1150,rocket:900,wisp:620,bat:700,gum:1000,megagum:800,shieldwave:800,cball:950,needle:900,shard:AC.BOSS.ring.v,
  puffer:760,hook:1150,card:900,spook:640,boomer:820,bubble:560};
AC.LOB_KINDS = ['bomb','mega','seed','lava','smokebomb','rocket','cactus','rock','ember','hat'];
AC.ZONE_KINDS = ['heal','storm','lava','smoke','tornado','trail','thorns','frog','pit','orbit'];   // trail, thorns, frog, pit: Tricks von Glut, Stachel, Bumm und Buddel; orbit: Kiwis Bumerang-Kreis

/* Emotes: Sprechblase über dem Kopf (Tasten 1–8 oder Blasen-Knopf). face = Gesicht des eigenen Brawlers, txt = Kurztext.
   call = Ruf, den auch die Bots im eigenen Team verstehen: attack = mitstürmen, help = zu Hilfe kommen */
AC.EMOTES = [
  {name:'Lachen',       face:'laugh'},
  {name:'Verliebt',     face:'love'},
  {name:'Wütend',       face:'angry'},
  {name:'Weinen',       face:'cry'},
  {name:'Daumen hoch',  icon:'thumb'},
  {name:'Gut gespielt', txt:'GG!',      color:'#8a3cff'},
  {name:'Angriff',      txt:'ANGRIFF!', color:'#e8402f', call:'attack'},
  {name:'Hilfe',        txt:'HILFE!',   color:'#1f7fe0', call:'help'}
];
AC.EMOTE = { cool:1.2, show:2.2, call:7 };   // Sekunden: Mindestabstand, Anzeigedauer, so lange folgen Bots einem Ruf

AC.BOT_NAMES = ['Blitzkopf','Kralle','Zora','Rumpel','Pixel','Bolzen','Kiki','Wumms','Fuchs','Nebel','Tornado','Keks','Raketa','Brummi','Zack','Luna'];

/* Trophäen pro Ergebnis */
AC.SD_TROPHIES = [10,8,6,3,-2,-5];
AC.TEAM_TROPHIES = {win:8, draw:0, loss:-4};
AC.bossTrophies = (win,lvl)=>win?5+Math.floor((lvl||1)/2):-2;   // Bosskampf: höhere Stufen bringen mehr, verlieren kostet wenig

AC.clamp = (v,a,b)=>v<a?a:v>b?b:v;
AC.dist = (a,b,c,d)=>Math.hypot(c-a,d-b);
})();
