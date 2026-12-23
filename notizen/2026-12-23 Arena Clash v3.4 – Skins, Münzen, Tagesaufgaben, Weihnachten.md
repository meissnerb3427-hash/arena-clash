---
datum: 2026-12-23
projekt: Arena Clash
version: 3.4.0
tags: [arena-clash, spieleentwicklung, spieldesign, belohnungen, weihnachten]
---

# Arena Clash v3.4 – Skins, Münzen, Tagesaufgaben, Weihnachten

Live als Version 3.4.0 (Offline-Cache `ac2-v12`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.3 – Flüssiger mit Freunden]]

## Warum
Bisher gab es nach dem Freischalten aller Brawler nichts mehr zu sammeln. Jetzt lohnt sich jede Runde, auch eine verlorene, und es gibt jeden Tag einen Grund vorbeizuschauen.

## Was neu ist

### Münzen
- Jede Runde bringt Münzen: Sieg etwa 33, Unentschieden 23, Niederlage 15 (Bots Stufe 4, 3 Besiegte). Im Showdown zählt der Platz.
- Schwerere Bots bringen mehr. Mit Freunden gibt es ein Viertel extra.
- Wer schon länger spielt, bekommt für seine alten Runden einmalig bis zu 400 Münzen nachträglich.

### Tagesaufgaben
- Drei am Tag, je 60 Münzen, alle drei zusammen noch einmal 70.
- Alle Spieler haben am selben Tag dieselben Aufgaben. Freunde können sie also zusammen machen.
- *WÄHLEN* neben einer Aufgabe stellt gleich den passenden Modus oder Brawler ein.

### Skins
- Zwei Farb-Looks für jeden der 16 Brawler (200 und 400 Münzen), zum Beispiel Zombie-Junkie, Gold-Rex, Drachenritter oder Schneekatze.
- Antippen heißt anprobieren. Bezahlt wird erst mit *KAUFEN*.
- Freunde sehen den Skin in der Lobby und im Spiel. Auch Bots tragen manchmal welche.

### Weihnachten (1. Dezember bis 6. Januar)
- Ein Geschenk auf dem Startbildschirm: Weihnachtsmützen für alle Brawler und 200 Münzen.
- Kisten sehen aus wie Geschenke, viele Bots tragen Mützen, es wird öfter im Schnee gespielt, und die Menü-Musik hat Glöckchen.
- Danach kommen die Mützen von selbst in den Schrank. Sie gehören einem aber weiter.
- Zum Ausprobieren: Adresse mit `?season=xmas` oder `?season=none` öffnen.

## Regeln, an die ich mich gehalten habe
- Feste Belohnungen, die man vorher kennt. **Keine Glücksboxen, kein echtes Geld.**
- Nichts läuft ab und nichts wird weggenommen.
- Kein Skin macht stärker.

## Beim Testen gefunden und behoben
- „20.000 Schaden“ wäre schon nach einer Runde geschafft gewesen. Ich habe 120 Bot-Runden gemessen und die Ziele danach gesetzt (eine Aufgabe dauert jetzt ein bis drei Runden).
- Die Büsche hatten oben rechts eine harte, abgeschnittene Kante. Jetzt sind sie rund.
- Auf kleinen Handys und Laptops rutschten Knöpfe unter den Rand. Brawler-Fenster und Ergebnis sind jetzt kompakter.
- Meldungen verdeckten den Kaufen-Knopf. Sie stehen dort jetzt oben.
- Im Ergebnis stand für manche Mitspieler zuerst das gegnerische Team. Jetzt steht immer das eigene oben.

## Technik (kurz)
- Neue Datei `rewards.js` mit allen Regeln und Skins, ohne Grafik, deshalb einzeln testbar.
- Jede feste Farbe einer Figur läuft über eine kleine Austausch-Tabelle. Ein neuer Skin ist nur eine Zeile mit Farben.
- Neue Tests: `node tests/rewards.cjs` und `npm run skins`.

## Als Nächstes
- Trainingsplatz und kurzer Einstieg für neue Spieler
- Balance der 16 Brawler nachmessen
