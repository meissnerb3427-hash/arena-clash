# Arena Clash – Hinweise für Claude

Arena Clash ist ein Top-Down-Arena-Brawler (im Stil von Brawl Stars, aber mit eigenen Figuren) für Browser und Handy. Er ist komplett in reinem JavaScript mit Canvas 2D geschrieben, ohne Build-Schritt und ohne Framework. Es gibt 16 Brawler (u. a. Junkie), 6 Modi (Showdown, Edelsteinjagd, Kopfgeldjagd, Torjagd, Zonenkampf und gemeinsam gegen den Boss im Bosskampf), einen Trainingsplatz mit kurzer Einführung, Ränge je Brawler mit Statistik, 6 Welten, Bots in 10 Stufen und Multiplayer per Raum-Code oder Einladungslink (PeerJS/WebRTC, kein eigener Server).

- **Live:** https://meissnerb3427-hash.github.io/arena-clash/ (GitHub Pages, Branch `main`, Hauptordner)
- **Sprache:** Antworten, UI-Texte und Kommentare auf Deutsch. Der Nutzer ist kein Profi-Entwickler: Erkläre Ergebnisse in einfachen Worten.

## Gedächtnis: Obsidian-Vault des Nutzers (immer befolgen)
- Alles, was zusammen erarbeitet oder gelernt wird (Skripte, Analysen, Ideen, Pläne, Erkenntnisse), kommt als **neue Notiz** in den Obsidian-Vault des Nutzers. Ort, Ordnerstruktur und Regeln stehen im Skill `obsidian-zweites-gehirn` und in `Claude Anleitung.md` im Vault. Keine privaten Daten (Pfade, Namen, PC-Name) in dieses öffentliche Repository schreiben.
- **Zu Beginn jeder Sitzung:** `list_computer_folders` aufrufen. Ist der Vault-Ordner dort und online, mit `request_computer_folder` anfordern (der Nutzer bestätigt) und dann über `_host` lesen und schreiben. Zuerst `Claude Anleitung.md` lesen.
- **Vor dem Antworten** passende Notizen im Vault suchen und darauf aufbauen. Bestehende Notizen nur nach Rückfrage ändern, nie löschen.
- **Ist der Vault nicht erreichbar:** Notiz in `notizen/` ablegen und in `notizen/README.md` unter „Noch nicht im Vault“ eintragen. Sobald der Vault wieder erreichbar ist, diese Notizen in den passenden Vault-Ordner übertragen und die Liste aktualisieren.

## Dateien (alles liegt flach im Hauptordner, weil GitHub Pages direkt von hier ausliefert)

| Datei | Inhalt |
|---|---|
| `index.html` | Alle Menüs als HTML/CSS (Start, Brawler, Modi, Freunde, Lobby, Ergebnis, Statistik, Einstellungen, Pause) und Script-Reihenfolge |
| `data.js` | `AC.BRAWLERS` (Werte, Farben, Freischalt-Trophäen, Texte; Reihenfolge = Freischalt-Reihenfolge), `AC.MODES`, Trophäen-Tabellen, Bot-Stufen (`AC.BOT_ANCHORS`, `AC.botSkill`), Welten (`AC.MAP_THEMES`), Heilpilz (`AC.HEAL_ITEM`). **Hier wird gebalanct.** |
| `rewards.js` | Belohnungen: Münzen (`AC.COINS`, `AC.coinsFor`), Tagesaufgaben (`AC.dailyTasks`, `AC.playedRound`), Ränge und Statistik (`AC.RANKS`, `AC.recordRound`), Skins (`AC.SKINS`, `AC.look`), Weihnachtszeit (`AC.season`). Kein DOM, läuft auch in Node. |
| `world.js` | `AC.World`: komplette Simulation (Kartengenerator, Bewegung/Kollision, Angriffe und Supers, Zonen, Bots mit Flow-Field-Wegfindung, Moduslogik, Netz-Schnappschuss `snap()`). Kein DOM, läuft auch in Node. |
| `boss.js` | Bosskampf: ergänzt `AC.World` um König Groll (Zustände, Angriffe, Wege), seine Kiesel und das Retten von Mitspielern. Werte in `AC.BOSS` und `AC.BOSS_ANCHORS` (`data.js`). Kein DOM, läuft auch in Node. |
| `render.js` | `AC.drawBrawler` (alle Figuren prozedural gezeichnet und animiert), `AC.FX` (Partikel, Texte, Killfeed, Sounds aus Events), `THEMES` (Aussehen der 6 Welten), `AC.Renderer` (Karte, Items, Figuren, Geschosse, HUD, Touch-Sticks), `AC.AIM` (Zielhilfen) |
| `client.js` | Ansicht eines Gastes im Mehrspieler: `AC.ClientView` und `AC.NetClock`. Kein DOM, läuft auch in Node. |
| `main.js` | Profil/Speicherstand (localStorage `arenaclash2_profile`), Menülogik, Eingabe (Tastatur, Maus, Twin-Stick-Touch), Spielsitzung offline/Host/Gast, Lobby, Ergebnis/Trophäen, Hauptschleife |
| `net.js` | `PeerNet` (PeerJS, Peer-ID `arenaclash2-CODE`) und `LocalNet` (BroadcastChannel für Tests mit `?local=1`, schlechte Leitung mit `&lag=60&jit=50&loss=2`) |
| `audio.js` | Synthetische Soundeffekte per WebAudio (`AC.Audio.play(name, vol)`) und selbst erzeugte Hintergrundmusik (`AC.Music`) |
| `peerjs.min.js`, `lilita-one.woff2` | Lokale Kopien (PeerJS 1.5.5, Schrift Lilita One), damit die App offline startet |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | PWA: installierbar, Offline-Cache |
| `tests/` | `sim.cjs` (Logik-Simulation in Node), `rewards.cjs` (Münzen, Aufgaben, Ränge, Skin-Tabelle), `skins.mjs` (Skins kaufen und tragen, Geschenk, im Raum sichtbar), `stats.mjs` (Ränge und Statistik: alter Speicherstand, Aufstieg, Tastatur-Fokus in Fenstern, im Raum, zehn Bildschirmgrößen), `lag.cjs` (Gastgeber und Gast in Node bei vier Leitungsqualitäten), `net.mjs` (echte WebRTC-Verbindung: Abbruch, Neuladen, spät einsteigen), `rooms.mjs` (Raum mit Freunden: Runde einstellen, ohne Bots, Teams mischen, Siege zählen, Nochmal, zehn Bildschirmgrößen), `smoke.mjs` (Playwright-Browsertest), `keyboard.mjs` (Tastatur/Maus), `touch.mjs` (Fingerbedienung), `training.mjs` (Einführung und Trainingsplatz mit echten Eingaben), `audio.mjs` (Töne und Musik messen), `playtest.mjs` und `playtest-touch.mjs` (ganze Runde selbst spielen, PC bzw. Handy; das gemeinsame „Gehirn“ steht in `brain.mjs`), `serve.cjs` (Mini-Webserver) |
| `arena-clash-android.zip` | Capacitor-Projekt für eine Android-APK (Anleitung in der ZIP). Die Spieldateien liegen seit v3.0 flach in `app/www/` (gleiche Dateien wie im Hauptordner, keine Pfade anpassen). |
| `tools/balance.cjs` | Misst die Balance: viele Bot-Runden auf allen Kernen, dann Siegquote, Schaden und Supers je Brawler (`node tools/balance.cjs 800 7`, Werte ausprobieren mit `SET="AC.BRAWLERS.volt.hp=3000"`) |
| `tools/boss.cjs` | Misst, wie oft ein durchschnittlicher Mensch den Boss je Stufe besiegt (`node tools/boss.cjs 60`, Optionen `HUM`, `SK`, `B`, `WER`, `SET` stehen im Kopf der Datei) |
| `tools/vorschau.mjs` | Zeichnet `vorschau.jpg` (1200×630), das Bild, das WhatsApp & Co. bei einem geteilten Link zeigen. Nach größeren Änderungen am Aussehen neu erzeugen. |
| `tools/android-zip.py` | Bringt die Android-ZIP auf den aktuellen Spielstand (Dateien, Versionsnummer) |
| `.github/workflows/android.yml` | Baut bei jedem Push auf `main` (Spieldateien geändert) aus der ZIP und den aktuellen Dateien eine APK und veröffentlicht sie als Release `android` (`…/releases/download/android/ArenaClash.apk`). Die Signatur liegt im privaten Entwurfs-Release „Signatur“: nicht löschen, sonst lassen sich Updates nicht über die alte App installieren. |

## Architektur in Kürze
- Alles hängt am globalen Objekt `window.AC`. Die Reihenfolge der Scripts in `index.html` ist wichtig: data → rewards → world → boss → audio → render → client → net → main. Eine neue Datei muss auch in `sw.js` (`FILES`) und `tools/android-zip.py` (`GAME`) stehen.
- **Simulation und Grafik sind getrennt.** `World` erzeugt Events (`world.events`, z. B. `shot`, `dmg`, `die`, `boom`), `FX.process` macht daraus Partikel und Sounds. Neue Effekte also als Event in `world.js` auslösen und in `render.js` (`FX.process`) darstellen.
- **Multiplayer (seit v3.3 neu):** Der Host simuliert alles (`World`), Gäste zeigen nur an (`ClientView` in `client.js`).
  - **Zwei Wege** in `net.js`: `send`/`broadcast` kommt sicher und in Reihenfolge an (Schüsse `f`, Supers `S`, Ereignisse und Kacheln `v`, Lobby). `fast`/`broadcastFast` geht über einen zweiten Datenkanal ohne Wiederholung (Schnappschüsse `s`, Bewegung `i`, Ping `p`).
  - Der Host sendet 30-mal je Sekunde `snap()` (20-mal ab 4 Gästen) mit seinem Zeitstempel `rt`. Verspätete Schnappschüsse verwirft der Gast.
  - **Eigene Figur:** läuft sofort (Client-autoritativ, der Host begrenzt die Sprungweite). Bei erzwungenen Bewegungen (Dash, Rückstoß, Teleport, Respawn) zählt der Host `unit.ep` hoch, und der Gast übernimmt dessen Position.
  - **Eigene Schüsse und Supers** erscheinen sofort: `ClientView.predict` ruft denselben Code auf wie der Host (`fireShot`, `superShot`), mit demselben Zufall (`World.withShot`, Aktionsnummer `n`, Kugel-Kennung `tag=n*32+k`). Im Angriffscode deshalb `this.rnd()` statt `Math.random()` und `this.later()` statt eigener Timer benutzen. Der Host bestätigt mit `unit.sq`. Supers aus `HOST_SUPER` (Flächen, Turm, Schutz) warten auf den Host.
  - **Andere Figuren** zeigt der Gast einen Puffer (`NetClock.buf`, 40 bis 280 ms, passt sich an) in der Vergangenheit, dafür gleichmäßig. **Gegnerische Kugeln** rechnet er um die Leitungszeit voraus, damit Ausweichen fair ist. **Kugeln des Gastes** bekommen beim Host Vorsprung (`ff`, höchstens 160 ms), damit er dort trifft, wo er hinzielt.
  - `AC.NET` (`data.js`) ist die Version des Netz-Formats. **Hochzählen, wenn sich `snap()` oder eine Nachricht ändert**, sonst verstehen sich alte und neue Fassungen falsch (so werden sie mit Erklärung abgewiesen).
  - Wer neue Einheiten-Felder braucht, ergänzt sie in `World.snap()` **und** in `ClientView.apply()`. Neue Geschoss-Stile brauchen einen Eintrag in `AC.STYLE_SPEED` und, falls sie abprallen, durchschlagen oder größer sind, in `AC.STYLE_SIM` (`tests/sim.cjs` prüft das).
  - **Verbindung weg:** Der Gast verbindet sich selbst neu (`reconnect`), auch nach dem Neuladen der Seite (sessionStorage `ac_room`, `ac_tok`). Der Host erkennt ihn am `tok` und gibt ihm seine Figur zurück (`seatGuest`); so lange spielt der Bot sie. Wer mitten in der Runde kommt, übernimmt einen Bot. Hört der Host 3,5 s nichts, spielt der Bot (`unit.away`, 💤 am Namen).
  - **Host im Hintergrund:** Ein Worker (`bgRun`) lässt das Spiel weiterlaufen. Lädt das Handy seine Seite neu, öffnet er denselben Raum mit demselben Code (`createRoom(again)`). Beim Einladungslink klopft der Gast bis zu 2 Minuten an (`joinRoom(true)`), weil das Spiel des Hosts beim Verschicken oft schläft.
- **Spielgefühl (seit v2.1):** `FX.addTrauma(0..1)` für Bildschirmwackeln (abschaltbar über `settings.shake`), `FX.stop(s)` für den Treffer-Stopp (nur offline), `unit._kickT`/`_hitT` für Rückstoß und Stauchen (nur Grafik). Schadenszahlen mit gleichem Schlüssel werden in `FX.text` zusammengefasst.
- **Torjagd (seit v2.2):** Werte in `AC.BALL` (`data.js`). Die Tore sind Lücken in der oberen und unteren Randwand (Spalten `goalX0..goalX1`); Team 0 greift oben an. In `world.js`: `ballUpdate` (rollen, aufheben, Tor), `kick`, `dropBall`, `goal`; Bots über `ballGoal`/`ballBotCarry` (die zwei nächsten jagen den Ball, die anderen verteidigen oder begleiten). Der Ballträger schießt mit dem normalen Angriff ohne Munition, der Super ist ein Powerschuss. Im Netz: `snap().bl=[x,y,trägerId,vx,vy]`; `ClientView` rollt den Ball zwischen den Schnappschüssen selbst weiter und zeigt den eigenen Schuss sofort (`predictKick`).
- **Bots (seit v2.2):** Sie merken sich, wo sie einen Gegner zuletzt gesehen haben (`ai.seen`), und suchen ihn im Busch (Normal 2,5 s, Schwer 4 s, Schwer schießt auch hinein). Sie bevorzugen gemeinsam ein Ziel und weichen Gift, Feuer und Geschossen aus. Seit v2.3/v2.4 sind Bots schwächer (weniger Schaden gegen echte Spieler, weniger Munition in `unit.maxAmmo`, langsameres Nachladen, ungenaueres Zielen); seit v3.0 steckt das alles in den Bot-Stufen 1–10 (siehe unten). Alle Brawler bekamen +10 % Leben, 10 % schnelleres Nachladen, 15 % schnelleren Super und +6 Tempo.
- **Anzeige (seit v2.2):** Farbpaletten in `AC.PALETTES`, umschalten mit `AC.setPalette(i)` (`settings.cb`, Farbenblind: Blau gegen Orange, man selbst Gelb). `AC.lowFx` schaltet sich bei unter 38 FPS selbst ein (kein `shadowBlur`, Auflösung 1, weniger Partikel). Die Kamera schaut etwas in Zielrichtung. Im Ergebnis bekommt der beste Spieler einen ⭐.
- **Bot-Stufen 1–10 (seit v3.0):** `P.settings.lvl`, an die Welt als `{lvl}`. `AC.botSkill(lvl)` rechnet aus den Ankerpunkten in `AC.BOT_ANCHORS` (Stufe 1/2/4/7/10) alle Werte aus (Schaden gegen Menschen, Nachladen, Zielen, Ausweichen, Munition, Busch-Suche …). Die Welt speichert sie in `this.bs`.
- **Animation (seit v3.0):** `drawBrawler(g,type,ang,walk,{t,mv,hurt,atk,flash,dead,sad,noBlink})`. Gesichter über `FACE`, `eyes()`, `mouth()`, Hände über `hands()`. Atmen im Stand, Watscheln beim Laufen, Blinzeln, Treffer- und Angriffs-Gesicht, Geist beim Tod (`FX.ghosts`), Auftauchen beim Spawn (`u._spawnT`). Menübilder animiert `animPortrait()` in `main.js`.
- **Neue Brawler (seit v3.0):** Junkie (Rauch, Nebelbank-Zone `smoke` = Busch für sein Team), Gummi (abprallende Kugeln, `reflect`), Mira (zielsuchend, `homing`), Wirbel (Rundumschlag, Tornado-Zone `tornado`), Schatten (unsichtbar + schnell), Bumm (Raketen mit `splash`, Raketenhagel), Bollwerk (Schildwelle mit `knock`, Schutz halbiert Schaden), Stachel (Kugel mit `split`, Kaktuswand). Hilfsfunktionen in `world.js`: `blast`, `knock`, `homing`, `reflect`, `bulletEnd`, `growCactus`/`tempWalls`, `inSmoke`. Neue Zustände im Netz als Bits in `snap()`: 512 unsichtbar, 1024 schnell, 2048 Schutz.
- **Welten und Items (seit v3.0):** Jede Runde lost `World` eine Welt (`theme`) und einen Kartennamen (`mapName`) aus, mit `opts.theme` lässt sie sich festlegen; beides geht in der `start`-Nachricht an die Gäste. Heilpilze wachsen an spiegelgleichen Stellen (`findHealSpots`, `healSpots`) alle `AC.HEAL_ITEM.every` Sekunden nach (Pickup `kind:'heal'`, im Netz Typ 2, Event `sprout`). Items haben Leuchtringe und stehen auf der Minikarte, Kisten zeigen einen Kraftwürfel.
- **Link-Vorschau (seit v3.6):** Open-Graph-Angaben im Kopf von `index.html`. Kein `og:url` eintragen, sonst verlieren manche Apps den Raum-Code aus dem Einladungslink.
- **Teilen und App (seit v3.0):** Einladungslink `?raum=CODE` tritt automatisch bei (Knopf *Freunde einladen* in der Lobby, `navigator.share` oder Zwischenablage). *APP*-Knopf über `beforeinstallprompt` (iPhone: Anleitung), Teilen-Knopf auf dem Startbildschirm, APK-Link in den Einstellungen (nur auf github.io). `?go=friends` öffnet direkt *Mit Freunden*.
- **Bedienung und Anzeige (seit v3.1):**
  - PC: Ein Mausklick ist genau ein Schuss. Beim `mousedown` wird `S.lastAuto` gesetzt, das Dauerfeuer beim Halten setzt erst nach 340 ms ein.
  - Escape schließt Dialoge und Einstellungen, geht in Menüs zurück und schaltet im Spiel die Pause an und aus.
  - Brawler- und Modus-Karten sind `role=button` und reagieren auf Enter und Leertaste. Eine gehaltene Taste löst nur einmal aus (Capture-Listener mit `e.repeat`).
  - *AUFGEBEN* fragt nach, wenn es Trophäen kostet, und *RAUM SCHLIESSEN* fragt beim Gastgeber nach. Das Ergebnis zeigt die echte Trophäen-Änderung (nie unter 0).
  - Statustexte über dem Kopf (SUPER BEREIT!, SUPER!, BALL!) laufen über `FX.text(..., key)` mit Text-Schlüssel `'st'+id` und ersetzen sich gegenseitig, statt sich zu überlagern.
  - Das große Banner (`ui.banner`, z. B. LOS!, TOR!) steht bei `H*.32`. `drawHUD` berechnet seine Oberkante `bTop`: Die Giftgas-Zeile erscheint nur, wenn darüber Platz ist, und über dem Edelstein-Countdown entfällt das Banner.
  - Bot-Namen und Bot-Brawler sind pro Runde eindeutig (gemeinsame Listen `taken` und `usedB` in `botPlayers`, auch beim Gastgeber). Nur echte Spieler dürfen denselben Brawler wählen.
  - Kamera: `cam.scale=min(lange Seite/1000|1150, kurze Seite/480|520)`, damit man auf breiten Handys quer genug nach oben und unten sieht.
  - Die Abschussliste rutscht bei Breite unter 760 unter die Punkteanzeige. Steuerkreise skalieren mit der Bildschirmgröße und werden nach 8 s im Ruhezustand blasser.
  - Startzonen und Minenbereich haben einen gestrichelten Rand in Team- bzw. Lila-Farbe.
  - CSS für kleine Bildschirme (`index.html`):
    - Startbildschirm kompakt bei max-height 400px.
    - Brawler-Liste und Freunde zweispaltig im Querformat (max-height 500px).
    - Einstellungen mit fester Fußleiste `.mfoot` (FERTIG immer sichtbar).
    - Ergebnis kompakt bei max-height 700/430/340px und schmal bei max-width 420px.
- **Musik (seit v3.2):** `AC.Music` in `audio.js` spielt per Web Audio selbst erzeugte Stücke (Menü und Kampf, je Welt eine eigene Klangfarbe). `play('menu'|'battle')`, `setIntensity(0..1)` (mehr Instrumente in der Schlussphase), `duck()` (leiser in der Pause), `kick()`. Alle Töne laufen über einen gemeinsamen Begrenzer (`Audio.out`), damit nichts übersteuert. Schalter *Musik* in den Einstellungen (`settings.music`).
- **Emotes (seit v3.2):** 8 Sprechblasen in `AC.EMOTES` (`data.js`), gezeichnet mit `AC.drawEmote` und `Renderer.drawBubble`. Auslösen über `S.emote(i)` (offline, Gastgeber und Gast), in der Welt `World.emote(u,i)` mit Mindestabstand und Event `emo`. „Angriff!“ und „Hilfe!“ (`call`) setzen `ai.call` bei den Bots im eigenen Team (7 s). Bots nutzen Emotes selbst über `botSay`. Knopf `#emoBtn`, Tafel `#emoPanel`, Tasten 1–8 und E. Knöpfe über dem Spielfeld mit `onTap()` anbinden, sonst reagieren sie nicht, solange ein anderer Finger auf dem Steuerkreis liegt.
- **Zonenkampf (seit v3.2):** Modus `zone`, Werte in `AC.ZONE`. `World.hold` = `{x,y,r,own,cont,p:[%,%],left,next,nx,ny}` (nicht `zones`, das sind die Flächen der Fähigkeiten). Die Zone wandert zwischen drei Stellen auf der Mittellinie (`spots`), die `genArena` frei hält. `zoneUpdate` zählt Prozente, `zoneGoal` steuert die Bots (zwei halten, einer sichert davor, ab Stufe 4 läuft einer früh zur nächsten Stelle). Im Netz: `snap().hd`. Spielzeit und Startaufgabe je Modus stehen in `AC.MODES` (`time`, `goal`).
- **Menüfiguren (seit v3.2):** `animPortrait` und `portrait` zeichnen auf eine Fläche, die per CSS größer ist als ihr Platz (`.fig` 1,55-fach, `.pic` 1,35-fach), damit Hüte und Waffen nicht abgeschnitten werden. Brawler-Details: Text in `.dbody` scrollt, der Knopf darunter bleibt stehen.
- **Super-Knopf am Handy (seit v3.2):** Solange der Super nicht geladen ist, zählt Ziehen vom Stern aus als normaler Schuss. Antippen zeigt den Ladestand.
- **Münzen, Tagesaufgaben, Skins (seit v3.4):**
  - Grundsätze: feste Belohnungen, keine Glücksboxen, kein echtes Geld, nichts wird weggenommen, Skins ändern keine Werte.
  - Profil: `coins`, `skins` (gekauft, `{funke:[1,2]}`), `skin` (getragen), `day` (Stand der Aufgaben), `gifts`, `giftY`, `hats`. Alte Profile ohne `coins` bekommen Münzen nachträglich.
  - `showResult` ruft `AC.coinsFor` und `AC.playedRound` auf. Die Welt zählt dafür `supN`, `healN`, `gemN` je Figur (im Ergebnis `sup`, `heal`, `gem`). Die Aufgaben hängen nur vom Datum ab, alle Spieler haben dieselben.
  - Skins: Nummer 0 Standard, 1 und 2 Farb-Skins, 3 Weihnachten, 4 Sternen-Look (Rang Gold), 5 Krone (Rang Meister). `AC.look(type,i)` liefert Körperfarben, Farbtausch und Hut. **Alle festen Farben in `weaponOf`, `hands` und `drawBrawler` stehen als `C('#…')`**, damit ein Skin sie austauschen kann (`tests/rewards.cjs` prüft, dass jede getauschte Farbe vorkommt). Eigene Kopfbedeckungen nur zeichnen, wenn `own` gilt.
  - Im Netz: `skin` in `hello`, `pick`, der Lobby-Liste und der Startaufstellung. Ältere Fassungen überlesen das Feld, deshalb blieb `AC.NET` gleich.
  - Weihnachten: `AC.season()` ist vom 1. Dezember bis 6. Januar `'xmas'` (Geschenk, Bots mit Mützen, Geschenk-Kisten, öfter Schneewelt, Schnee im Menü, Glöckchen). Ausprobieren mit `?season=xmas` und `?season=none`.
- **Trainingsplatz und Einführung (seit v3.5):**
  - Modus `training` (in `AC.MODES`, absichtlich nicht in `MODE_KEYS`), Karte und Puppen in `AC.TRAIN`. Die Puppen sind Einheiten vom Typ `puppe` (nicht aufzählbar in `AC.BRAWLERS`, taucht also in keiner Liste auf), `u.kind` = `stand|move|shoot`, Verhalten in `World.dummyBot`. Schaden je Sekunde: `dps()`, `bestDps`. Die Runde endet nie.
  - Start über die Modus-Karte, *TESTEN* bei jedem Brawler (auch gesperrte, auch noch nicht gekaufte Skins) oder beim allerersten *SPIELEN*. Taste B oder Knopf *BRAWLER* wechselt die Figur (`World.swap`).
  - Einführung: drei Schritte in `TUT` (`main.js`). `v.guide` = Zielmarkierung (`{x,y,r}` Kreis, `{u}` Pfeil über einer Figur; nicht `mark`, so heißt schon eine Methode), `ui.glow` = leuchtender Steuerkreis. 50 Münzen gibt es einmal (`P.seen.tutWin`). Tests mit neuem Profil setzen `seen.tut=1`, sonst landen sie in der Einführung.
- **Balance-Regeln (seit v3.5):**
  - Treffer aus einem Super laden den nächsten nur zu `AC.SUPER_BACK` (25 %) auf, der Geschützturm gar nicht. Technik: `World.ch` ist während `superShot` gesetzt, Geschosse, Würfe, Flächen, Dash und Brand merken sich `ch` und geben es an `damage(u,dmg,src,ch)` weiter. **Neue Supers müssen `ch` weiterreichen** (`tests/sim.cjs` prüft das).
  - Die Zahlen in den Texten (`atk`, `sup`) müssen zu den echten Werten passen (prüft `tests/sim.cjs`).
  - Bots weichen Bomben nicht mehr perfekt aus (`lobDodge`, `lobSee`).
- **Bosskampf (seit v3.6):** Modus `boss`, alle Spieler in Team 0 gegen König Groll (Team 1).
  - `coop:true` am Modus heißt: ein einziges Team, keine Teamwahl in der Lobby, Bots füllen nur auf drei auf, bis zu sechs Freunde dürfen mitspielen.
  - Boss (`groll`, `npc:2`) und Helfer (`kiesel`, `npc:1`) sind Einheiten, stehen aber nicht aufzählbar in `AC.BRAWLERS` und damit in keiner Liste. Wer über `units` läuft und nur Spieler meint, prüft `u.npc` oder `u.team===0`. Die vier Kiesel sind von Anfang an besiegt in der Liste, weil Gäste nur die Figuren vom Start kennen.
  - Zustände (`World.boss.st`): `intro → walk → stomp | charge → dash | rain | ring | call → rest → walk`, dazu `rage` (bei 66 % und 33 % Leben, unverwundbar) und `stun` (gegen eine Mauer gerannt, 35 % mehr Schaden). Mit `world.boss.log=[]` schreibt er seine Zustandswechsel mit.
  - **Jeder Angriff wird am Boden angezeigt, bevor er trifft**, und auch der langsamste Brawler muss auf Stufe 10 herauskommen (`tests/sim.cjs` rechnet das nach). Neue Angriffe: Zustand in `AC.BOSS.states` **hinten anhängen** (Reihenfolge = Nummer im Netz), Vorwarnung in `render.js`, Ausweichen in `bossDodge`, Test ergänzen.
  - Gebalanct wird in `AC.BOSS_ANCHORS` (Stufe 1/2/4/7/10), gemessen mit `node tools/boss.cjs`. Ziel: Ein durchschnittlicher Mensch mit zwei Bots gewinnt Stufe 1 bis 4 fast immer, Stufe 5 meistens, Stufe 7 jedes zweite Mal, Stufe 10 selten. Das Leben richtet sich nach der Zahl der Spieler, ab dem vierten kommt `AC.BOSS.more` dazu.
  - Besiegte liegen mit grünem Kreis am Boden: Steht ein Mitspieler 2 s darin, sind sie wieder da, sonst nach 10 s. Sind alle gleichzeitig besiegt oder ist die Zeit um, ist die Runde verloren.
  - Im Netz: `snap().bo` (`bossSnap`), beim Gast `ClientView.setBoss` und `moveBoss`. Der Gast rechnet den Boss um die Leitungszeit **voraus** (wie gegnerische Kugeln): Wer auf dem eigenen Bildschirm ausgewichen ist, ist es auch beim Gastgeber (`tests/lag.cjs` zählt unfaire Treffer).
  - Belohnung: `AC.bossTrophies`, Münzen auch bei Niederlagen nach Schaden (`COINS.bossPart`), einmal 40 Münzen je neu besiegter Stufe (`AC.bossWin`, `P.boss={Stufe:Bestzeit}`). Die Tagesaufgabe `m_boss` gibt es erst ab Tag 20812 (25.12.2026), damit sich der laufende Tag beim Update nicht ändert. Neue Aufgaben ebenso erst ab einem späteren Tag einmischen.
  - Kamera im Bosskampf (`main.js`): Der Ausschnitt verschiebt sich zum Boss, `S.vh` ist die sichtbare Höhe (beim Aufwachen passt er ganz ins Bild, danach 540 bis 700).
- **Ränge und Statistik (seit v3.7):**
  - Jede Runde bringt dem gespielten Brawler Rangpunkte (`AC.rankPoints`, Werte in `AC.RANK_PTS`), auch bei Niederlagen. Ränge und Belohnungen stehen in `AC.RANKS` (Bronze, Silber, Gold, Platin, Diamant, Meister). Punkte gehen nie verloren, ein Rang macht nicht stärker. Meister nach gut 100 Runden mit einem Brawler (`tests/rewards.cjs` prüft das).
  - Gespeichert in `P.st` (Aufbau steht über `AC.newStats` in `rewards.js`). `showResult` ruft `AC.recordRound` auf, das schreibt auch die Münzen gut. Alte Profile ohne `st` bekommen einmal Punkte nach ihren Trophäen (`st.old`, `st.news` = einmal davon erzählen).
  - Looks 4 und 5 haben in `AC.SKINS` ein Feld `rank` und gehören einem, sobald der Rang erreicht ist (`AC.ownsSkin`), sie entstehen für jeden Brawler von selbst.
  - Anzeigen: `rankRow(k,m)` (Zeile mit Abzeichen und Balken: Start, Brawler, Statistik, Ergebnis), `AC.drawRank` (Abzeichen; Form und Zeichen unterscheiden sich, nicht nur die Farbe), Bildschirm `stats` (Tippen auf die Trophäen oder den Rang), Fenster `rankUp` und `rankNew`. Balkenfarben im ganzen Spiel: gelb-orange = Weg zu einer Belohnung, grün = Tagesaufgaben, blau = Werte.
  - Im Netz heißt der Rang `rk` (in `hello`, `pick`, Lobby-Liste, Startaufstellung, `who`), `u.rank` ist dagegen der Platz im Showdown. Ältere Fassungen überlesen `rk`, deshalb blieb `AC.NET` gleich.
- **Fenster (`.modal`, seit v3.7):** Ein Beobachter in `main.js` setzt beim Öffnen den Tastatur-Fokus auf den ersten nicht roten Knopf, macht alles dahinter unerreichbar (`inert`) und gibt den Fokus beim Schließen zurück. Neue Fenster brauchen nur die Klasse `modal` und einen Eintrag bei Escape.
- **Ergebnis-Seite (seit v3.7):** Hochformat: beide Knöpfe in einer Zeile. Handy quer: links Ergebnis und Knöpfe, rechts Tabelle, Rang und Aufgaben. Muss auch mit Rangzeile und drei bewegten Aufgaben auf 320×568 und 568×320 passen.
- **Mit Freunden (seit v3.8):**
  - Fenster `#setup` (*Runde einstellen*): Modus, Welt, Bot-Stufe und freie Plätze. Dasselbe Fenster zeigt außerhalb des Raums nur die Welten (Knopf oben auf der Modus-Seite). `P.world` = '' (Zufall) oder ein Schlüssel aus `AC.MAP_THEMES`, `AC.worldPic(key)` zeichnet das Vorschaubild aus den echten Kacheln.
  - `L.fill` (1 = Bots, 0 = leer): Ohne Bots spielen nur echte Spieler, zum Beispiel ein Duell. `startBlock()` liefert den Grund, warum START gesperrt ist (unter zwei Spielern oder ein leeres Team), `reteam()` verteilt dann neu. Nichts darf voraussetzen, dass sechs Figuren mitspielen.
  - `L.tally` = Siege je Gerät (`tok`), nur beim Gastgeber. Übersteht Verbindungsabbrüche und das Neuladen (in `roomNote`). Anzeige in der Lobby (`p.w`, `p.n`) und im Ergebnis (`#rRoom`). Wer gewonnen hat, entscheidet `AC.wonRound`.
  - Nachricht `{t:'at',a}`: was jemand gerade macht (`'b'` wählt Brawler, `'r'` noch beim Ergebnis), steht bei den anderen in der Lobby.
  - *NOCHMAL* startet beim Gastgeber sofort die nächste Runde. War beim Gast das letzte Ergebnis noch nicht zu sehen, schreibt `clientStart` es vorher gut.
  - Neue Felder der Lobby-Nachricht (`th`, `fill`, `w`, `n`, `at`) überlesen ältere Fassungen, deshalb blieb `AC.NET` gleich.
  - Meldungen (`toast`) erscheinen oben, wenn unten wichtige Knöpfe stehen (`toastUp`).
- **Showdown mit wenigen Spielern (seit v3.8):** `genShowdown(n)` macht die Karte bei zwei bis fünf Spielern kleiner (30 bis 42 Kacheln) und das Gas schneller. Der letzte Kreis bleibt `AC.GAS.wait` Sekunden offen und schließt sich dann ganz, damit keine Runde endlos dauert. Bots schießen eine Kiste auf, die zwischen ihnen und dem Gegner steht (`boxBetween`).
- **Kameraloch und runde Ecken (seit v3.6):** `ui.insetT`, `insetL`, `insetR` sind die Ränder, die das Handy selbst braucht. Punkteanzeige, Abschussliste, Minikarte und Richtungspfeile halten in allen Modi Abstand. Neue Anzeigen am Rand müssen sie auch beachten.
- **Showdown-Bots (seit v3.5):** schießen Kisten auf (`losBox`: die Kiste selbst verdeckt die Sicht nicht), sammeln erst (`farm` Sekunden, höchstens `boxMax` Würfel) und kämpfen dann, meiden Stärkere und Kisten, an denen schon jemand steht. Bots untereinander machen nur `AC.DUEL` (50 %) Schaden, damit die Runde nicht zu schnell vorbei ist.
- **Torjagd (seit v3.5):** Der letzte lebende Bot je Team ist Torwart (`keeperOf`, `keeperGoal`, Können `keep`). Bots spielen Pässe, gern zum Menschen (`passTo`, `pass`), und zielen am Torwart vorbei (`corner`). Gleichstand nach 2 Minuten: Verlängerung (`World.extra`, `AC.BALL.extra` Sekunden, Event `extra`), ohne Torwarte, das nächste Tor gewinnt.
- **Hinweistexte unten:** `Renderer.hudFit` bricht an „ · “ um, wenn der Bildschirm zu schmal ist.
- **Kacheln:** 0 Boden, 1 Wand, 2 Busch, 3 Wasser (im Vulkan als Lava gezeichnet), 4 Kiste (nur Showdown), 5 Kaktuswand (von Stachel, verschwindet nach 7 s). Kachelgröße `AC.T = 48`.
- **Neuer Brawler:** Eintrag in `AC.BRAWLERS` (`data.js`), Angriff in `World.attack` und Super in `World.superAtk` (`world.js`), Bot-Bedingung für den Super in `World.bot`, Aussehen in `drawBrawler` (Gesicht/Hut) und `weaponOf` plus Hände in `HANDS` (`render.js`), Zielhilfe in `AC.AIM`, Schuss-Sound `shot_<name>` (`audio.js`), zwei Farb-Skins in `AC.SKINS` (`rewards.js`) und die Mützen-Stelle in `HAT_AT` (`render.js`), Test-Eintrag läuft in `tests/sim.cjs` automatisch mit. Gibt es einen neuen Geschoss-Stil, kommt er auch in `AC.STYLES`/`AC.STYLE_SPEED` (`data.js`) und `drawBullet`.

## Testen (vor jedem Push)
```
node tests/sim.cjs            # Logik: Bot-Matches in allen 6 Modi, Emotes, Zonenkampf, Super-Aufladung, Trainingsplatz, Kisten, Torwart, Bosskampf (Ausweichzeiten, Retten, Sieg, Niederlage), Zahlen in den Texten; muss "Alle Simulationen ok" melden
node tests/rewards.cjs        # Münzen, Tagesaufgaben, Ränge, Skin-Tabelle
node tests/lag.cjs            # Gast gegen Gastgeber bei 4 Leitungen: ruckelt nichts, springt nichts zurück? (LOG=1 zeigt Einzelheiten)
npm install && npx playwright install chromium   # einmalig
npm run smoke                 # Browser: Menü, 6 Modi, Multiplayer (Torjagd, Zonenkampf, Bosskampf) mit je 2 Tabs; Screenshots in test-output/
npm run net                   # Echte WebRTC-Verbindung ohne Internet: Abbruch, Neuladen, spät einsteigen, Gastgeber schläft
npm run rooms                 # Raum mit Freunden: Modus, Welt, Bots an/aus, Teams mischen, Siege im Raum, Nochmal, Neuladen, volle Lobby auf 10 Bildschirmen
npm run keys                  # Tastatur/Maus: Enter/Escape in Menüs, Pause, 1 Klick = 1 Schuss, Dauerfeuer, Aufgeben-Frage, Emotes
npm run skins                 # Skins anprobieren, kaufen, tragen; Aufgaben; Geschenk; Freunde sehen den Skin
npm run stats                 # Ränge und Statistik, Fokus in Fenstern, passt alles auf 10 Bildschirme?
npm run training              # Einführung und Trainingsplatz mit echter Tastatur, Maus und Fingern auf 5 Bildschirmen
npm run touch                 # Finger: laufen, zielen, Super, Emotes auf 3 Handys (hoch und quer)
npm run audio                 # Töne und Musik: jeder benutzte Ton existiert, Lautstärke (LOG=1 zeigt alle), Wechsel, Schalter
npm start                     # Spiel lokal auf http://localhost:8080 öffnen
```
- Alle Tests nutzen eigene Ports und dürfen gleichzeitig laufen.
- **Selbst spielen (seit v3.1):** `node tests/playtest.mjs <modus> <brawler> <breite> <höhe> <stufe> <name>` spielt eine ganze Runde mit echter Tastatur und Maus, `node tests/playtest-touch.mjs <modus> <brawler> "<Playwright-Gerät>" <stufe> <name>` mit echten Touch-Gesten (z. B. `"iPhone SE landscape"`). Log, Bilder (auch `stuck-N.png`, wenn die Figur hängt) und Bilder/s in `test-output/playtest/`. Ein „hängt fest“ im Kampf ist meist nur das Testgehirn, das seitlich gegen eine Wand läuft. Optionen: `VIDEO=1`, `HOLD=1`, `SUPKEY=right`, `CPU=4`, `GAST=60,50,2` (als Gast in einem Raum spielen, mit Verzögerung, Schwankung und Verlust).
- Multiplayer lokal ausprobieren: zwei Tabs mit `http://localhost:8080/index.html?local=1`.
- Test-Zugriff im Browser: `window.__ac` (`startOffline()`, `step(n)`, `setP({...})`, `S`, `L`, `P`, `cam`, `ui`, `portrait`). In `ui` stehen die Plätze der Steuerkreise (`moveHome`, `aimHome`, `superBtn`). Mit `cam` lassen sich Weltpunkte in Bildschirmpunkte umrechnen: `(x-cam.x)*cam.scale+innerWidth/2`.
- Touch mit Playwright: `Input.dispatchTouchEvent` über eine CDP-Sitzung. Achtung: `touchEnd` lässt genau die angegebenen Finger los, also beim Loslassen des rechten Daumens nur dessen Punkt mitgeben.
- Wenn Skills wie `game-feel`, `game-ai`, `multiplayer`, `mobile-games`, `game-ui-ux`, `game-design` oder `web-game-playtest` verfügbar sind, bei passenden Aufgaben nutzen.

## Veröffentlichen
1. Tests laufen lassen.
2. In `sw.js` die Zeile `const VERSION='ac2-vN'` hochzählen, sonst sehen installierte Apps die Änderung nicht. Bei neuen Funktionen auch `AC.VERSION` (`data.js`) und `package.json`, danach `python3 tools/android-zip.py`.
3. Auf `main` committen und pushen. GitHub Pages ist nach etwa 1 Minute aktualisiert.

## Bekannte Grenzen und Ideen
- WebRTC-Verbindungen können in strengen Netzen scheitern. Die öffentlichen TURN-Server in `net.js` (openrelay) sind nicht garantiert.
- Keine Anti-Cheat-Prüfung (gedacht für Freunde).
- Ideen: Gadgets, Bestenliste, zweiter Boss, „weniger Blitzen“ als Einstellung.
- Das Repository ist öffentlich: Nie Schlüssel oder Passwörter einchecken.
