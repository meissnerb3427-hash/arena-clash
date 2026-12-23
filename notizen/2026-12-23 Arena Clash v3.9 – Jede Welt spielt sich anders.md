---
datum: 2026-12-23
projekt: Arena Clash
version: 3.9.0
tags: [arena-clash, spieleentwicklung, spieldesign, balance, kamera]
---

# Arena Clash v3.9 – Jede Welt spielt sich anders

Live als Version 3.9.0 (Offline-Cache `ac2-v17`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.8 – Besser mit Freunden, Weltauswahl]]

> Mit Freunden: Alle im Raum brauchen 3.9. Mit einer älteren Fassung sagt das Spiel, dass man die Seite neu laden soll (`AC.NET` ist jetzt 4).

## Was neu ist

### Sechs Welten, sechs Besonderheiten
Bisher sahen die Welten nur verschieden aus. Jetzt spielt sich jede anders:

| Welt | Besonderheit | Was man damit macht |
|---|---|---|
| Wiese | Sprungpilze | Über Mauern springen. In der Luft trifft einen niemand. Ein gestrichelter Kreis zeigt, wo man landet. |
| Wüste | Pulverfässer | Anschießen, wenn ein Gegner daneben steht. Das eigene Team bekommt keinen Schaden. |
| Winter | Glatteis | Etwas schneller, aber man rutscht nach. Der Ball gleitet weiter. |
| Herbst | Windbahnen | Mit dem Wind viel schneller, dagegen langsamer |
| Nacht | Mondtore | Mit einem Schritt auf die andere Seite der Karte |
| Vulkan | Feuerregen | Es grollt, rote Kreise zeigen, wohin die Brocken fallen. Dann heißt es weg. |

- Alles liegt spiegelgleich, damit kein Team einen Vorteil hat. Startplätze, Heilpilze, Tore und die Mitte bleiben frei.
- In den ersten drei Runden je Welt erklärt ein kurzer Satz, was besonders ist.
- Wer lieber ohne spielt, schaltet die *Extras* im Weltfenster aus. Im Raum entscheidet der Gastgeber.
- Die Bots benutzen Pilze und Tore als Abkürzung und schießen auf Fässer neben Gegnern, je höher die Stufe, desto öfter.
- Im Bosskampf und auf dem Trainingsplatz gibt es keine Extras, dort soll nichts ablenken.

### Kamera
- Am Kartenrand stand die eigene Figur bisher oft unter dem Super-Knopf, den Daumen oder dem Punktestand. Jetzt schaut die Kamera dort über die Karte hinaus, und die Figur bleibt immer frei zu sehen. Aufgefallen beim Spielen auf dem iPhone SE im Querformat.

### Balance
Gemessen mit je 640 Bot-Runden auf Stufe 7, mit den neuen Welten:

| | vorher | nachher |
|---|---|---|
| Bester Brawler | Rex 67 % | Rex 60 % |
| Schwächster Brawler | Stachel 37 % | Glut 42 % |

- Rex: weniger Leben (5700 → 5400), lädt langsamer nach
- Stachel, Brocken, Bumm und Glut laden schneller nach. Stachel und Glut haben etwas mehr Leben.

### Fehler behoben
- Wuchs eine Kaktuswand (Super von Stachel) auf einem Startplatz oder einer Landestelle, wurde die Figur beim Ankommen durch die Mauer dahinter geschoben. Jetzt zertritt sie den Kaktus. Dasselbe gilt für Mitspieler, die im Bosskampf gerettet werden.
- „Wiederbelebung in 4“ war auf dem iPhone SE im Hochformat links und rechts abgeschnitten. Jetzt steht dort „Zurück in 4 s“, und große Texte werden auf schmalen Bildschirmen von selbst kleiner.

## Wie es geprüft wurde
- Dreizehn Testreihen, neu dabei `tests/worlds.cjs` (16 Prüfungen: Verteilung, Fairness, jede Besonderheit einzeln, jede Welt in jedem Modus).
- 432 ausgeloste Karten: alles spiegelgleich und zu Fuß erreichbar.
- 1.800 Runden mit 22 Millionen Stellungen: keine Figur in einer Mauer.
- Gast und Gastgeber bei vier Leitungsqualitäten: Sprünge und Tore starten beim Gast sofort und werden nicht zurückgenommen.
- Selbst gespielt: jede Welt einmal, dazu drei Runden mit der neuen Kamera (PC, Hochformat, Querformat).

## Gelernt
- **Eine Welt braucht eine Regel, kein neues Bild.** Ein Sprungpilz verändert, wie man läuft. Eine andere Farbe tut das nicht.
- **Zufallstests lohnen sich mehrfach.** Eine Prüfung schlug nur in einem von mehreren Läufen an. Sie einfach zu wiederholen hätte sie „grün“ gemacht. Die Suche nach der Ursache fand einen Fehler, den es seit Version 3.0 gab.
- **Ein Test ist erst fertig, wenn er ohne die Korrektur fehlschlägt.** Der erste Entwurf für den Gast war immer grün, auch mit dem Fehler. Er hat das Falsche gemessen.
- **Namen prüfen, bevor man sie vergibt.** Ein Merker `this.chain` hat die Methode `chain` (Volts Kettenblitz) überschrieben. Vor dem Kaktus-Helfer habe ich nachgesehen: `crush` gab es schon, also heißt er `tread`.
- **Eigene Bewegung zuerst zeigen.** Springt der Gast erst nach der Antwort des Gastgebers, fühlt sich der Pilz kaputt an.

## Noch offen
- Auf echten Handys und mit echten Freunden ausprobieren.
- Ideen: Feuerwerk zu Silvester, „weniger Blitzen“ als Einstellung, Gadgets (zweite Fähigkeit), zweiter Boss.
