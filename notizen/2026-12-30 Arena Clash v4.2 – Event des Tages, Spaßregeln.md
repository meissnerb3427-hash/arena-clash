---
datum: 2026-12-30
projekt: Arena Clash
version: 4.2.0
tags: [arena-clash, spieleentwicklung, spieldesign, event, mehrspieler]
---

# Arena Clash v4.2 – Event des Tages, Spaßregeln

Baut auf auf: [[2026-12-24 Arena Clash v4.0 – Level, Truhen, neue Brawler]], [[2026-12-24 Arena Clash v4.1 – Spielstand mitnehmen]]

## Warum
Nach vielen Runden kennt man alle Modi. Ein Event, das jeden Tag anders ist, gibt einen Grund, morgen wieder hineinzuschauen. Und mit Freunden sorgen verrückte Regeln für Lacher.

## Event des Tages
- Knopf rechts neben der Figur auf dem Startbildschirm. Zwanzig Events mit eigenem Namen, jeden Tag das nächste, für alle dasselbe. Zum Beispiel: *Stockfinster*, *Turbo-Torjagd*, *Nacht der Vampire*, *Riesen-Kicker*.
- Der erste Sieg am Tag bringt eine Truhe, mindestens Silber. Im Showdown reicht Platz 2.
- Nichts läuft ab, nichts wird weggenommen: Wer einen Tag auslässt, verpasst nur eine Truhe.
- Ein kleiner echter Kampf im Fenster zeigt vorher, was einen erwartet.

## Zehn Spaßregeln
Riesen, Winzlinge, Turbo, Super-Party, Trick-Fieber, Flummi (Kugeln prallen ab), Vampire (Treffer heilen), Volle Wucht (doppelter Schaden), Im Dunkeln, Eisbahn.
- Allein: Seite *Spielmodus*, oben rechts. Im Raum: *Runde einstellen* › *Spaßregel*. Mit *Zufall* gilt jede Runde eine andere.
- Eine Regel gilt immer für alle gleich, auch für die Bots. Im Bosskampf gibt es keine, weil dort die Zeiten zum Ausweichen nicht mehr stimmen würden.

## Wichtige Entscheidungen
- **Eine Regel ist nur eine Liste von Faktoren** (Tempo, Leben, Schaden …). Die Simulation liest sie an wenigen Stellen. Eine elfte Regel ist damit schnell gemacht.
- **Riesen passen überall durch.** Nur ihre Trefferfläche wächst, an Mauern bleiben sie so breit wie immer. Sonst blieben sie in den Lücken stecken.
- **Im Dunkeln gilt dieselbe Sicht für alle.** Auch die Bots, die Pfeile am Rand und die kleine Karte wissen nur, was nah ist oder gerade schießt.
- **Flummi braucht eine neue Zielhilfe.** Ohne sie war es Glück. Jetzt zeigt die Linie den Weg um die Ecke.

## Gemessen
- Ein durchschnittlicher Mensch gewinnt die Events in 43 % (Turbo-Torjagd) bis 78 % (Nacht der Vampire) der Runden gegen Bots der Stufe 6. Also schafft man es meist in ein bis zwei Versuchen.
- Der Fortschritt wird dadurch nur etwas schneller: Nach 100 Runden 73 statt 66 Truhen, 18,5 statt 18,1 Brawler. An den Preisen für Level musste sich nichts ändern.

## Außerdem neu
- Der Startbildschirm ist auf Tablets hochkant aufgeräumt: Figur oben, darunter links Trophäenweg und Aufgaben, rechts die Knöpfe.
- Auf sehr kleinen Handys ist nach der Runde nichts mehr abgeschnitten.

## Geprüft
- Alle 23 Testreihen ohne Fehler. Neu: `tests/regeln.cjs` (tut jede Regel genau, was ihr Text sagt?) und `tests/event.mjs` (spielen, gewinnen, Mitternacht mit gestellter Uhr, im Raum, zehn Bildschirme).
- Runden mit echten Eingaben gespielt, am PC und mit Handy-Gesten, allein und als Gast.
- Nicht geprüft: echte Handys.

## Gelernt
- **Ein Test darf nicht vom Tempo des Rechners abhängen.** Der Umzugs-Test war allein grün und unter Last rot: Das Spiel hatte sich mitten im Test selbst erneuert, genau wie es soll. Mit absichtlichen Pausen ließ sich das in einer Minute nachstellen. Erst dann war klar, dass der Test schuld war und nicht das Spiel.
- **Strenger prüfen findet mehr.** Bisher sah der Test beim Ergebnis nur nach den Knöpfen. Seit er jede Zeile prüft, fielen zwei angeschnittene Stellen auf.

## Ideen für später
- Eigene Karten bauen und mit Freunden spielen
- Zweiter Boss
- Turnier im Raum

## Nachtrag 4.2.1 (gleicher Tag)
- **Kopfzeile auf dem Handy:** Vorher brach sie je nach Name und Breite anders um, das Zahnrad stand mal allein in einer zweiten oder dritten Reihe. Jetzt sind es hochkant immer zwei feste Reihen: oben Name, Aufgaben, Einstellungen, darunter Trophäen, Münzen und Bots. Ein langer Name wird gekürzt.
- **Figur auf hohen Handys größer**, der leere Platz darüber ist weg.
- **Vorschau der Spaßregeln:** Auf der großen Karte liefen die Kämpfer oft aus dem Bild. Jetzt kämpfen sie in einer kleinen Arena mit Mauern, bei der Torjagd auf einem kurzen Feld mit beiden Toren.
  - Gemessen (je Regel 20 Sekunden): In der Arena sind 0 bis 1 % der Figuren außerhalb des Bilds. Bei der Torjagd war vorher in 17 bis 34 % der Bilder gar niemand zu sehen, jetzt praktisch nie.
- **Gelernt:** Eine Vorschau braucht ihren eigenen kleinen Schauplatz. Nur die Kamera nachzuführen reicht nicht.
- **Gelernt (Kamera):** Wer auf die Mitte zwischen Ball und Spieler zielt, zeigt bei weiten Schüssen keinen von beiden. Besser: Der nächste Spieler bleibt immer im Bild, und die Kamera schaut von ihm aus zum Ball.
- **Gelernt (Tests):** Der Torwart-Test verglich zwei Stufen mit nur 40 Schüssen und lag jedes zwanzigste Mal daneben. Mit 600 Schüssen nachgemessen hält er 75 % (Stufe 1) und 89 % (Stufe 10), der Test nimmt jetzt 160.
