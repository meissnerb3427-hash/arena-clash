---
datum: 2026-12-23
projekt: Arena Clash
version: 3.11.0
tags: [arena-clash, spieleentwicklung, android, updates]
---

# Arena Clash v3.11 – Neue Versionen kommen von selbst

Live als Version 3.11.0 (Offline-Cache `ac2-v19`).

Baut auf: [[2026-12-23 Arena Clash v3.10 – Silvester, sanfte Lichtblitze]]

## Worum es ging
Der Wunsch war: jeden Morgen ein Update, und immer die neueste Version haben. Ein tägliches Update nützt aber nur, wenn es auch auf den Geräten ankommt. Das tat es nicht immer:
- Die Android-App hatte die Spieldateien fest eingebaut. Sie blieb für immer auf dem Stand, mit dem sie installiert wurde.
- Wer das Spiel nur aus dem Hintergrund zurückholte, spielte mit der alten Fassung weiter.

## Was neu ist

### Neue Versionen
- Die Android-App lädt neue Versionen selbst und startet sie beim nächsten Öffnen. Startet eine Version zweimal nicht, kommt von selbst die eingebaute zurück.
- Im Browser lädt sich das Spiel auf dem Startbildschirm neu, aber nie mitten in einer Runde. Sonst erscheint ein grünes Band „Version X laden“.
- Haben zwei Freunde verschiedene Versionen, holt sich die ältere Seite die neue und kommt von selbst in denselben Raum zurück.
- Nach jedem Update steht auf dem Startbildschirm, was neu ist. Nachlesen lässt es sich in den Einstellungen unter *Was ist neu?*.
- **Einmal noch von Hand:** Wer die App vor Version 3.11 installiert hat, muss die Datei `ArenaClash.apk` noch einmal herunterladen. Danach nie wieder, außer die App selbst ändert sich.

### Handy
- Die Zurück-Taste und das Zurück-Wischen machen jetzt Pause, schließen Fenster oder gehen im Menü zurück. Vorher war das ganze Spiel weg.
- Die App vibriert (die Erlaubnis dafür fehlte), öffnet das Teilen-Menü des Handys und nimmt Einladungslinks direkt an.
- Einladungen, die aus der App verschickt wurden, führten vorher ins Leere. Behoben.
- Beim Start erscheint die Spielfigur auf dunklem Violett statt einer weißen Vorlage. Das Spiel füllt den ganzen Bildschirm, auch neben dem Kameraloch, ohne dass etwas darunter verschwindet.
- Liegt das Spiel im Hintergrund, schläft auch die Tonausgabe. Das spart Akku.
- Beim allerersten Start zeigt Android einmal seinen eigenen Hinweis zum Vollbild. Einmal bestätigen, dann kommt er nicht wieder.

### Karten
- Auf jeder achten Karte war ein Bereich zugemauert, manchmal ein Sechstel der Fläche. Wer mit dem Blitzsprung hineingeriet, saß fest. Jetzt sind alle Bereiche verbunden.

### Sehr schlechtes Netz
- Hängt die Leitung, startet das Spiel nach vier Sekunden mit der gespeicherten Version. Vorher blieb der Bildschirm bis zu einer Minute leer.

## Jeden Morgen ein Update
- Eine geplante Aufgabe läuft jeden Tag um 5:34 Uhr deutscher Zeit, zum ersten Mal am 24. Dezember. Sie sucht etwas, das besser werden kann, prüft es und veröffentlicht es.
- Ablauf einer Veröffentlichung: Neuigkeiten in `AC.NEWS` eintragen → `python3 tools/release.py <Nummer>` → alle Tests (`npm run all`) → Arbeitszweig → `main`.

## Wie es geprüft wurde
- GitHub baut die App jetzt nicht nur, sondern startet sie danach auf zwei nachgestellten Handys (Android 14 und 17) und spielt sie durch: laufen mit dem Finger, Zurück-Taste, Teilen-Menü, Einladungslink, Selbst-Aktualisierung. Erst wenn alles klappt, wird sie veröffentlicht.
- Alle Testreihen laufen mit einem Befehl nebeneinander. Neu sind `update.mjs`, `version.cjs` und `app.mjs`.

## Was ich gelernt habe
- **„Aktualisiert“ heißt nicht „angekommen“.** Zwischen Server und Spieler liegen mehrere Zwischenspeicher. Sicher ist nur: jede Fassung bekommt eigene Adressen (`?v=3.11.0`), und eine Prüfsumme je Datei zeigt, ob wirklich alles zusammengehört.
- **Ein Selbst-Update braucht einen Rückweg.** Der Teil, der startet, muss winzig sein und darf sich nie auf den Rest verlassen.
- **Ein Test, der selten scheitert, hat meistens recht.** „Nachtwelt nicht erreichbar“ kam einmal in Hunderten Karten, und dahinter steckte ein echter Fehler, den es seit der ersten Version gab. Nicht noch einmal starten und hoffen, sondern zählen, wie oft es passiert.
- Umgekehrt war der zweite Fehlschlag ein Fehler im Test: Er verlangte einen Zustand, den es in der Runde zufällig gar nicht gab.
- **Auch das Messgerät verändert die Messung.** Solange das Testprogramm an der App hängt, gilt sie für Android als sichtbar. Dadurch sah es so aus, als merke das Spiel den Hintergrund nicht. Erst getrennt gemessen stimmt das Ergebnis.
- **Fünf Fehler, eine Ursache:** Der Hinweis „Vollbild“ von Android lag über dem Spiel und schluckte jede Berührung. Ein Foto vom Bildschirm hat das sofort gezeigt, die Meldungen allein nicht.

## Ideen für später
- Spielmodus „Zufall“ (jede Runde ein anderer, auch mit Freunden), zweite Fähigkeit je Brawler (Gadgets), zweiter Boss, Bestenliste
