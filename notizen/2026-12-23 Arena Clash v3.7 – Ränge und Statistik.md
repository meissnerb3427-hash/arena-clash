---
datum: 2026-12-23
projekt: Arena Clash
version: 3.7.0
tags: [arena-clash, spieleentwicklung, spieldesign, fortschritt, statistik, menüs]
---

# Arena Clash v3.7 – Ränge und Statistik

Live als Version 3.7.0 (Offline-Cache `ac2-v15`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.6 – Bosskampf, Link-Vorschau]]

> Mit Freunden: 3.6 und 3.7 vertragen sich im selben Raum (getestet). Nur die Abzeichen sieht man erst mit 3.7.

## Was neu ist

### Ränge für jeden Brawler
- Jede Runde bringt dem gespielten Brawler Rangpunkte, auch eine Niederlage. Punkte gehen nie verloren, und ein Rang macht nicht stärker.
- Siege, besiegte Gegner, „Bester Spieler“ und schwerere Bots bringen mehr.

| Rang | ab Punkten | Belohnung | nach etwa so vielen Runden (Stufe 4) |
|---|---|---|---|
| Bronze | 30 | 20 Münzen | 3 |
| Silber | 100 | 40 Münzen | 8 |
| Gold | 250 | Sternen-Look | 19 |
| Platin | 500 | 100 Münzen | 37 |
| Diamant | 900 | 150 Münzen | 66 |
| Meister | 1.500 | 300 Münzen und Krone | 107 bis 113 |

- **Zwei neue Looks je Brawler** (32 Stück): Sternen-Look (Nachthimmel auf dem Körper) und Krone.
- Das Abzeichen steht vor dem eigenen Namen im Spiel und im Raum, Freunde sehen es auch.
- Wer schon gespielt hat, bekommt Punkte nach seinen bisherigen Trophäen und die Münzen dazu, mit einer Meldung beim ersten Start.

### Statistik
- Tippen auf die Trophäen oder den Rang auf dem Startbildschirm öffnet sie: Runden, Siege, Besiegte, Siegesserie, bester Spieler, Spielzeit, Siege je Modus, besiegte Boss-Stufen und alle Ränge.

### Kleinere Verbesserungen
- Die Ergebnis-Seite ist auf Handys neu angeordnet: quer steht links das Ergebnis mit den Knöpfen, rechts Tabelle und Fortschritt. Nichts ragt mehr heraus.
- Fenster lassen sich ganz mit der Tastatur bedienen. Bei Sicherheitsfragen ist NEIN vorgewählt.

## Wie es geprüft wurde
- Elf Testreihen, neu dabei `tests/stats.mjs` (51 Prüfungen, zehn Bildschirmgrößen von 320×568 bis 1280×720).
- Drei ganze Runden selbst gespielt: Showdown und Zonenkampf am PC, Torjagd auf einem nachgestellten Handy.
- Alte und neue Fassung zusammen in einem Raum, in beide Richtungen.

## Gelernt
- Fortschritt macht Spaß, wenn die ersten Stufen schnell kommen (Bronze nach drei Runden) und jede spätere spürbar mehr kostet.
- Feste Belohnungen statt Glück: Man sieht immer, was als Nächstes kommt und wie viel noch fehlt.
- Neue Zeilen auf vollen Bildschirmen immer mit dem schlimmsten Fall prüfen (Rang plus drei Aufgaben auf dem kleinsten Handy), nicht mit dem Normalfall.
- Abzeichen brauchen eine eigene Form und nicht nur eine eigene Farbe, sonst sind sie klein und für Farbenblinde nicht zu unterscheiden.

## Noch offen
- Auf echten Handys und mit echten Freunden ausprobieren.
- Ideen: Gadgets (zweite Fähigkeit), Weltauswahl im Raum, zweiter Boss, „weniger Blitzen“ als Einstellung.
