---
datum: 2026-12-23
projekt: Arena Clash
version: 3.5.0
tags: [arena-clash, spieleentwicklung, spieldesign, balance, bots, torjagd]
---

# Arena Clash v3.5 – Trainingsplatz, Balance, Torwart

Live als Version 3.5.0 (Offline-Cache `ac2-v13`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.4 – Skins, Münzen, Tagesaufgaben, Weihnachten]]

## Was neu ist

### Trainingsplatz
- Unter *Spielmodus* › *Trainingsplatz* oder mit *TESTEN* bei jedem Brawler, auch bei gesperrten und mit Skins, die man noch nicht hat.
- Puppen, die stillstehen, laufen, sich im Busch verstecken oder zurückwerfen. Oben steht der Schaden pro Sekunde und der Bestwert.
- Figur wechseln mit dem Knopf *BRAWLER* oder Taste B. Keine Zeit, keine Trophäen.

### Einführung für neue Spieler
- Wer das erste Mal auf SPIELEN tippt, lernt in drei Schritten laufen, schießen und den Super. Am Handy zeigt eine Hand die Bewegung.
- Lässt sich überspringen. Einmalig 50 Münzen.
- Praktisch für Freunde, denen man den Link schickt.

### Torjagd: Torwart, Pässe, Verlängerung
- Ein Bot je Team hütet das Tor. Bots passen sich den Ball zu, gern auch dem Spieler, und schießen in die freie Ecke.
- Gleichstand nach 2 Minuten: Verlängerung ohne Torwarte, das nächste Tor gewinnt.

### Showdown: Bots sammeln jetzt wirklich
- Alter Fehler seit der ersten Version: Bots standen vor den Kisten, ohne zu schießen, weil ihre Sichtprüfung die Kiste selbst als Hindernis zählte.
- Jetzt sammeln sie erst, kämpfen dann und gehen Stärkeren aus dem Weg.

## Was die Messungen gezeigt haben

Methode: viele Runden nur mit Bots auf allen Rechenkernen (`node tools/balance.cjs`), 800 Runden dauern etwa 26 Sekunden.

| Frage | Vorher | Nachher |
|---|---|---|
| Siegquote bester und schlechtester Brawler (Stufe 7) | 84 % (Volt) und 25 % (Brocken) | 58 % und 37 % |
| Supers, die sich sofort selbst wieder aufladen (Volt) | 66 % | 6 % |
| Geöffnete Kisten je Showdown-Runde (von 18) | 2,7 | etwa 13 |
| Torjagd-Runden unter 35 Sekunden (Stufe 1) | 83 % | 40 % |

- **Super-Kette:** Schaden aus einem Super lud den nächsten voll mit auf. Wer zwei Gegner traf, hatte sofort wieder einen. Jetzt zählt er nur zu einem Viertel.
- **Brocken** wirkte schwach, weil Bots ab Stufe 7 jeder Bombe perfekt auswichen. Das Problem lag bei den Bots, nicht bei der Figur.
- **Durchschnittlicher Mensch gegen Bots** (simuliert): Im Showdown gewinnt er auf Stufe 3 etwa 97 %, auf Stufe 5 68 % und auf Stufe 10 11 % der Runden.
- Oben und unten auf der Karte starten ist gleich gut (48 zu 47 %).

## Gelernt
- Erst messen, dann drehen: Zwei der drei „Balance-Probleme“ waren in Wahrheit Fehler im Bot-Verhalten.
- Bot-Siegquoten zeigen Ausreißer, ersetzen aber kein Urteil von echten Spielern. Deshalb nur grob angleichen und nicht auf 50 % trimmen.
- Eine Regel, die für alle gilt (Super lädt sich kaum selbst auf), ist besser als viele Einzelwerte.

## Noch offen
- Mit echten Freunden über das Internet ausprobieren.
- Ideen: gemeinsamer Boss-Kampf für Freunde, eigene Statistik, Weltauswahl im Raum, „weniger Blitzen“ als Einstellung.
