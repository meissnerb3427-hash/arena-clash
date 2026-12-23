---
datum: 2026-12-23
projekt: Arena Clash
version: 3.12.0
tags: [arena-clash, spieleentwicklung, mehrspieler, testen]
---

# Arena Clash v3.12 – Zufalls-Modus, ruhiger mit Freunden

Live als Version 3.12.0 (Offline-Cache `ac2-v20`).

Baut auf: [[2026-12-23 Arena Clash v3.11 – Neue Versionen kommen von selbst]]

## Was neu ist

### Zufall
- Neue Karte bei den Spielmodi: *Zufall*. Nach jeder Runde kommt ein anderer Modus.
- Es ist kein reiner Würfel, sondern ein Beutel: Alle sechs Modi kommen einmal dran, bevor sich einer wiederholt, und nie zweimal derselbe hintereinander.
- Man sieht immer vorher, was kommt. Im Ergebnis heißt der Knopf dann *WEITER* und nennt den nächsten Modus.
- Geht auch im Raum mit Freunden. Die Teams bleiben zusammen, auch wenn zwischendurch Showdown (jeder für sich) oder der Bosskampf (alle zusammen) drankommt.

### Mit Freunden
- Wurde man genau beim Betreten eines Mondtors weggestoßen, sprang die eigene Figur danach mehrmals zwischen beiden Toren hin und her. Behoben.
- Funkes Sprint und Volts Blitzsprung enden jetzt bei allen genau an derselben Stelle.
- Wer gerade sprintet, lässt sich nicht mehr wegschieben. Schaden bekommt er weiterhin.

## Woran das Springen lag
Gast und Gastgeber zählen mit, wie oft eine Figur woandershin gesetzt wurde. Beide benutzten dafür **dieselbe Zahl**. Stieß der Gastgeber den Gast weg, während der Gast gerade durch ein Tor ging, hatten beide danach dieselbe Zahl und meinten etwas Verschiedenes. Jeder hielt seine Stelle für richtig und zog die Figur zu sich.

Jetzt gibt es zwei Zähler: einen für alles, was einem von außen passiert (Rückstoß, neu einsteigen), und einen für eigene Sprünge. Außerdem sagt jeder Sprung dazu, welche älteren Meldungen er überholt.

## Wie es geprüft wurde
- Vorher: in 180 nachgestellten Runden einmal ein langes Hin und Her (bis zu 500 Punkte). Nachher: keins in 360 Runden, dazu 170 Tage mit gezielten Prüfungen und 12 Tage mit dem ganzen Test.
- Neue Version gegen alte Version, in beide Richtungen: verstehen sich.

## Was ich gelernt habe
- **Eine Zahl darf nur eine Sache bedeuten.** Zählen zwei Seiten Verschiedenes in derselben Zahl, ist sie genau dann gleich, wenn es schiefgeht.
- **Ein Test mit Zufall muss wiederholbar sein.** Der Leitungstest würfelte bei jedem Lauf neu, ein Fehler war danach nicht mehr zu finden. Jetzt hängt der Zufall am Datum: jeden Tag andere Runden, am selben Tag immer dieselben. Mit `SAAT=20810` lässt sich jeder Tag wiederholen.
- **Viele Tage auf einmal laufen lassen.** Erst 24 Tage hintereinander zeigten drei weitere seltene Fälle, die ein einzelner Lauf nie gezeigt hätte.
- **„Keine Fehler gemeldet“ ist nicht „bestanden“.** Einmal war ein Lauf verdächtig schnell fertig: Er war abgestürzt. Seitdem zählt nur, was ausdrücklich „ok“ meldet.
- Zwei der Fehlschläge lagen am Test selbst: Er verlangte vom Gast, einen Angriff zu sehen, den ein Wutanfall schon nach 33 Tausendstelsekunden abbrach.

## Ideen für später
- Zweite Fähigkeit je Brawler (Gadgets), zweiter Boss, Bestenliste
