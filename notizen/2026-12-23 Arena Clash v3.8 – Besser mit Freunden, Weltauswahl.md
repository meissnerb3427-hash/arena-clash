---
datum: 2026-12-23
projekt: Arena Clash
version: 3.8.0
tags: [arena-clash, spieleentwicklung, mehrspieler, spieldesign, menüs]
---

# Arena Clash v3.8 – Besser mit Freunden, Weltauswahl

Live als Version 3.8.0 (Offline-Cache `ac2-v16`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.7 – Ränge und Statistik]]

> Mit Freunden: 3.7 und 3.8 vertragen sich im selben Raum (getestet, beide Richtungen). Die neuen Einstellungen hat, wer den Raum öffnet und schon 3.8 hat.

## Was neu ist

### Runde einstellen
- Im Raum tippt der Gastgeber auf den Spielmodus. Ein Fenster zeigt Modus, Welt, Bot-Stufe und freie Plätze auf einmal. Vorher musste man sich durch alle Modi durchtippen.
- **Ohne Bots spielen:** Freie Plätze bleiben leer. Damit gehen ein Duell 1 gegen 1, 2 gegen 2 oder „nur wir gegen den Boss“.
- **Teams mischen:** Ab drei Spielern lost ein Knopf die Teams neu aus, immer gerecht verteilt.
- **Welt aussuchen:** auch allein, oben auf der Seite *Spielmodus*. Die Vorschaubilder sind aus den echten Kacheln gezeichnet.

### Der Raum merkt sich, wer gewinnt
- „Siege im Raum: Anna 3 · Ben 2“ steht nach jeder Runde im Ergebnis und in der Lobby. Der Stand bleibt auch, wenn jemand kurz die Verbindung verliert oder das Handy die Seite neu lädt.
- **NOCHMAL** gibt es jetzt auch für den Gastgeber: ein Tipp, und die nächste Runde läuft.
- In der Lobby steht, was die anderen gerade tun („wählt Brawler …“, „noch beim Ergebnis …“). So startet niemand zu früh.
- Die Lobby ist neu angeordnet: START ist auf jedem Handy ohne Scrollen zu sehen, Blau und Rot stehen nebeneinander.

### Showdown
- Mit zwei bis fünf Spielern ist die Karte kleiner und das Gas schneller. So muss man sich nicht erst suchen: Ein Duell zwischen zwei Bots dauert im Mittel etwa 45 Sekunden.
- Zwei Fehler behoben, die ein neuer Test gefunden hat:
  - Mit drei oder fünf Spielern konnte eine Kiste genau auf einem Startplatz stehen.
  - Selten endete eine Runde nie: Zwei Bots standen an den Kisten in der Mitte über Eck und warteten aufeinander. Jetzt schießen sie die Kiste auf, und das Gas schließt sich am Ende ganz.

## Wie es geprüft wurde
- Zwölf Testreihen, neu dabei `tests/rooms.mjs` (Raum mit drei Freunden, Duell, Boss ohne Bots, zehn Bildschirmgrößen mit voller Lobby).
- 1.500 ausgeloste Karten je Spielerzahl: kein Startplatz in einer Mauer, alle Plätze verbunden.
- Selbst gespielt: fünf Runden Showdown (PC und nachgestelltes Handy) und eine Runde Zonenkampf als Gast mit schlechter Leitung.

## Gelernt
- Fehler, die nur in einer von 80 Runden auftreten, findet man nicht durch Zuschauen. Es hilft, die Lage gezielt nachzubauen und zu messen, wie oft sie endet.
- Eine Runde braucht immer einen Grund, zu Ende zu gehen. Ein letzter Kreis, der offen bleibt, reicht nicht.
- Für Freunde zählt weniger eine neue Fähigkeit als der kurze Weg zur nächsten Runde und ein Punktestand, über den man reden kann.
- Lange Namen und volle Räume sind der Normalfall, den man auf dem kleinsten Handy prüfen muss.

## Noch offen
- Auf echten Handys und mit echten Freunden ausprobieren.
- Ideen: Welten mit eigener Besonderheit (zum Beispiel Sprungpilze oder Fässer), Gadgets (zweite Fähigkeit), zweiter Boss, „weniger Blitzen“ als Einstellung.
