---
datum: 2026-12-22
projekt: Arena Clash
version: 3.2.0
tags: [arena-clash, spieleentwicklung, musik, emotes, spielmodus, handy]
---

# Arena Clash v3.2 – Musik, Emotes, Zonenkampf

Live als Version 3.2.0 (Offline-Cache `ac2-v10`). Die Android-App (APK) baut GitHub automatisch neu.

Aufgabe: „Arbeite an diesem Spiel weiter, bis ich sage, dass du stoppen kannst. Verbessere alles, was dir auffällt, spiele das Spiel selber und überlege, was das Spiel noch gebrauchen kann.“

Baut auf: [[2026-12-15 Arena Clash v3.1 – Selbst gespielt und verbessert]]

## Neu im Spiel

### Hintergrundmusik
- Eigene, vom Programm erzeugte Musik (keine Dateien, keine fremden Stücke): ein ruhiges Menü-Stück und ein Kampf-Stück, das in jeder der 6 Welten anders klingt.
- In der Schlussphase (letzte 30 s, Edelstein-Countdown, Zone ab 80 %) kommen Instrumente dazu. In der Pause wird sie leiser.
- Eigener Schalter *Musik* in den Einstellungen, getrennt vom Ton.
- Alle Töne laufen jetzt über einen gemeinsamen Begrenzer, damit es bei vielen Explosionen nicht kratzt.

### Emotes
- 8 Sprechblasen: Lachen, Verliebt, Wütend, Weinen, Daumen hoch, GG!, **Angriff!** und **Hilfe!** Die Gesichter zeigen immer den eigenen Brawler.
- Handy: Knopf neben der Pause. PC: Tasten 1 bis 8 oder E.
- „Angriff!“ und „Hilfe!“ verstehen auch die Bots im eigenen Team. Gemessen: Mit „Hilfe!“ kommen sie auf etwa 150 Pixel heran, ohne Ruf bleiben sie bei etwa 580.
- Funktioniert auch mit Freunden in beide Richtungen.

### Neuer Modus: Zonenkampf (3 gegen 3)
- Wer im Kreis steht, sammelt Prozente. Bei 100 % ist die Runde gewonnen, sonst zählt nach 2:30 Minuten, wer mehr hat.
- Besonderheit: **Die Zone wandert** zwischen drei Stellen. 5 Sekunden vorher zeigt ein gelb gestrichelter Kreis, wohin.
- Stehen gleich viele aus beiden Teams im Kreis, bekommt niemand etwas. Mehr Mitspieler im Kreis bringen etwas mehr Tempo.
- Bots: Zwei halten den Kreis, der Dritte sichert davor. Ab Stufe 4 läuft einer schon früh zur nächsten Stelle.
- Gemessen mit Bots: 900 Runden, beide Seiten gewinnen gleich oft (445 zu 455). Eine Runde dauert im Schnitt 73 bis 95 Sekunden, etwa jede dritte ist knapp (Verlierer über 60 %).

## Beim Spielen gefunden und behoben
- **Verlorene Schüsse auf dem Handy:** Wer beim Zielen aus Versehen den Stern (Super-Knopf) berührte, schoss gar nicht. Solange der Super nicht geladen ist, zählt das Ziehen jetzt als normaler Schuss. Antippen zeigt, wie weit er geladen ist.
- **Abgeschnittene Figuren in den Menüs:** Bei fast allen Brawlern fehlten Hut- oder Waffenspitzen (z. B. Miras Hut, Novas Gewehr). Jetzt ist jede Figur ganz zu sehen, auch beim Jubeln.
- **Startbildschirm im Hochformat:** Die Schrift ragte aus den Knöpfen. Jetzt steht die Figur oben und die Knöpfe darunter in voller Breite.
- **Brawler-Ansicht auf kleinen Handys:** Der Knopf *AUSWÄHLEN* verdeckte die Werte. Jetzt stehen Bild und Werte nebeneinander, und der Knopf hat seinen eigenen Platz.
- **Steuerkreise im Hochformat** überlappten sich, der Pause-Knopf lag über der Punkteanzeige.
- **Modus-Auswahl:** Alle fünf Modi passen ohne Scrollen auf jedes geprüfte Handy.
- In den ersten zwei Runden eines Modus steht beim Start die Aufgabe („Haltet den Kreis!“).

## Selbst gespielte Runden

| Gerät | Modus / Brawler | Ergebnis | Bilder/s |
|---|---|---|---|
| PC 1280×720 | Zonenkampf / Junkie (Stufe 5) | Sieg 100:23 | 53 |
| iPhone 13 quer | Zonenkampf / Mira (Stufe 5) | Niederlage 77:100, bei 100 s noch 77:77 | 52 |
| Laptop 1024×600 | Showdown / Stachel (Stufe 5) | Sieg (Platz 1) | 59 |
| Pixel 7 quer | Torjagd / Wirbel (Stufe 4) | Niederlage 1:2 | 56 |
| iPhone 13 hoch | Edelsteinjagd / Flora (Stufe 5) | Sieg, dabei den Schuss-Fehler gefunden | 57 |
| PC 1366×768, Dauerfeuer, Super per Rechtsklick | Kopfgeldjagd / Bumm (Stufe 6) | Sieg 44:33 | 43 |
| iPhone 13 hoch, nach der Korrektur | Edelsteinjagd / Flora (Stufe 5) | Niederlage 4:8 | 51 |
| iPhone SE hoch | Zonenkampf / Frost (Stufe 4) | Sieg 100:10 | 56 |

Die Runden liefen teils zu viert gleichzeitig auf einem Rechner. Die Bilder pro Sekunde sind deshalb eher zu niedrig. Keine Runde hatte eine Fehlermeldung.

## Plugins
- Genutzt: `game-design`, `game-ai`, `game-feel`, `game-ui-ux`, `mobile-games`, `multiplayer`, `web-game-playtest`.
- Nicht nutzbar: Die Plugins mit eigenem Online-Dienst (Audial, AudioPod, GameGene, Midify, Playgama, Ruflo) erreichen aus dieser Cloud-Umgebung ihren Server nicht. Das Netzwerk der Umgebung lässt diese Adressen nicht zu. Die Musik ist deshalb selbst programmiert.

## Neue Testwerkzeuge
- `npm run touch`: echte Fingerbedienung auf drei Handys (hoch und quer).
- `npm run audio`: misst Lautstärke und Ablauf von Tönen und Musik. Anhören kann Claude sie nicht, das musst du beurteilen.
- `python3 tools/android-zip.py`: bringt das Android-Paket auf den aktuellen Stand.

## Offene Ideen
- Tagesaufgaben und Belohnungen, eigene Statistik, Brawler-Level, Trainingsplatz, Bestenliste.
- Flüssigere Bewegung der Mitspieler, wenn man als Gast spielt.
- Volt und Nova sind unter Bots weiter sehr stark.
