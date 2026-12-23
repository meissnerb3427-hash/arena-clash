---
datum: 2026-12-23
projekt: Arena Clash
version: 3.13.0
tags: [arena-clash, spieleentwicklung, balance, mehrspieler, testen]
---

# Arena Clash v3.13 – Tricks, zweite Fähigkeit für jeden Brawler

Baut auf: [[2026-12-23 Arena Clash v3.12 – Zufalls-Modus, ruhiger mit Freunden]]

## Was neu ist

### Tricks
Jeder Brawler hat jetzt drei Dinge: Angriff, Super und **Trick**. Ein Trick geht mit einem Tipp, ohne zu zielen, und braucht danach eine feste Pause. Alle haben ihn von Anfang an.

- Handy: türkiser Knopf neben dem Stern (hochkant in der Mitte zwischen den Daumen). PC: Taste Q oder mittlere Maustaste.
- Auch die Bots benutzen ihre Tricks. Auf Stufe 1 nie, auf Stufe 10 oft und passend.
- Kann ein Trick gerade nichts bringen, kostet er auch nichts.
- Die Einführung hat dafür einen vierten Schritt bekommen.
- Neue Tagesaufgabe ab dem 26. Dezember: „Setz 12-mal deinen Trick ein“.

| Brawler | Trick | Was er macht | Pause |
|---|---|---|---|
| Funke | Volle Ladung | Lädt sofort alle Schüsse nach | 15 s |
| Nova | Sternschnuppe | Saust blitzschnell ein Stück in Laufrichtung | 9 s |
| Brocken | Erdstoß | Stampft auf, Gegner ringsum fliegen weg und nehmen 600 Schaden | 12 s |
| Junkie | Rappel | Dreht durch und rennt 3 Sekunden lang viel schneller | 13 s |
| Flora | Frischer Pilz | Pflanzt einen Heilpilz, aber auch Gegner dürfen ihn essen | 16 s |
| Volt | Zurückspulen | Springt dorthin zurück, wo er vor 2 Sekunden war | 12 s |
| Gummi | Gummihaut | Lässt 2 Sekunden lang Schüsse abprallen, sie fliegen mit halber Kraft zurück | 17 s |
| Glut | Feuerspur | Zieht 3 Sekunden lang eine Spur aus Feuer, 600 Schaden pro Sekunde | 12 s |
| Mira | Besenritt | Fliegt ein Stück über alles hinweg, auch über Mauern und Wasser | 12 s |
| Frost | Eisblock | Friert sich 2 Sekunden lang ein, ist so lange unverwundbar und heilt 1200 | 16 s |
| Wirbel | Strudel | Zieht alle Gegner in der Nähe zu sich heran | 17 s |
| Rex | Reparatur | Heilt 1200 Leben und macht seinen Geschützturm wieder ganz | 20 s |
| Schatten | Sternenkreis | Wirft 8 Wurfsterne rundherum, je 450 Schaden | 10 s |
| Bumm | Knallfrosch | Legt einen Knallfrosch, 1200 Schaden für den Gegner, der darauf tritt | 9 s |
| Bollwerk | Vorwärts! | Macht sich und sein Team in der Nähe 3 Sekunden lang schneller | 18 s |
| Stachel | Dornenteppich | Streut Dornen, 500 Schaden pro Sekunde, Gegner werden darin langsamer | 11 s |

### Brawler-Seite am Handy
Angriff, Super und Trick standen am Handy so weit unten, dass man sie ohne Scrollen gar nicht sah. Jetzt gibt es drei Reiter: **Können**, **Werte** (mit Rang und eigener Bilanz) und **Looks**. Auf Handys mit normaler Größe passt alles auf einen Blick. Am PC steht weiterhin alles untereinander.

### Kleinere Sachen
- Auf kleinen Showdown-Karten (3 oder 5 Spieler) startete ganz selten jemand in einer Mauer, ungefähr einmal in 200 Runden. Kommt nicht mehr vor.
- Auf dem Startbildschirm steht unten rechts, welche Version man hat. Antippen zeigt die Neuigkeiten.
- Klopft ein Freund mit einer uralten App an, sagt ihm das Spiel, was zu tun ist, und fragt mich, ob ich ihm den Link schicken will. Mehr dazu: [[2026-12-23 Neue Version kommt nicht auf dem Handy an]]

## Wie die Tricks entstanden sind
Jeder Trick sollte die **Schwäche** seines Brawlers ausgleichen oder eine Lücke füllen, statt einfach mehr Schaden zu machen:
- Fernkämpfer kommen weg (Nova saust davon, Mira fliegt über Mauern, Volt springt zurück).
- Nahkämpfer kommen heran (Wirbel zieht Gegner zu sich, Bollwerk wird schneller).
- Fallensteller sichern Plätze (Bumms Knallfrosch, Stachels Dornen).

Regeln, die für alle gelten: ein Tipp, kein Zielen, feste Pause, eigene Farbe (Türkis), und Treffer aus einem Trick laden den Super nur zu einem Viertel auf.

## Gemessen
Je 1200 Bot-Runden auf Stufe 7:

| | schwächster | stärkster |
|---|---|---|
| vorher | 40 % Siege | 61 % Siege |
| mit Tricks | 45 % Siege | 56 % Siege |

Die Tricks haben die Brawler also näher zusammengebracht. Der Bosskampf blieb gleich schwer (Siege mit einem durchschnittlichen Spieler: Stufe 4: 95 %, Stufe 5: 82 %, Stufe 7: 63 %, Stufe 10: 33 %).

## Was ich gelernt habe
- **Erst die Schwäche suchen, dann die Fähigkeit erfinden.** Tricks, die nur Schaden machen, hätten die Starken noch stärker gemacht.
- **Pausen sind der beste Regler.** Zwei Sekunden mehr oder weniger ändern die Siegquote, ohne dass sich der Trick anders anfühlt.
- **Etwas Neues findet alte Fehler.** Dass Leute in Mauern starten, gab es schon lange. Aufgefallen ist es erst, weil der neue Test auf vielen Karten freie Plätze suchte.
- **Eine Grenze nicht hochsetzen, nur weil ein Test knapp scheitert.** Der Blitz-Test lag mit 26 % über den erlaubten 25 %. Sieben weitere Messungen zeigten: Es war Zufall, alt und neu sind im Schnitt gleich. Trotzdem sind die Ringe jetzt etwas sanfter, die Grenze blieb.
- **Das Wichtigste gehört nach oben.** Wer einen Brawler aussucht, will zuerst wissen, was er kann. Und wenn man scrollen muss, soll man es sehen: Der Rand läuft jetzt weich aus.
- **Mehrspieler von Anfang an mitdenken.** Alle Tricks laufen beim Gast sofort und werden vom Gastgeber bestätigt. Frosts Eisblock zog einen anfangs ein Stück zurück, weil er vergessen hatte, wo der Gast auf seinem eigenen Bildschirm stand.

## Ideen für später
- Zweiter Boss, Bestenliste
