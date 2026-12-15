---
datum: 2026-12-15
projekt: Arena Clash
version: 3.1.1
tags: [arena-clash, spieleentwicklung, playtest, bedienung, handy]
---

# Arena Clash v3.1 – Selbst gespielt und verbessert

Live als Version 3.1.1 (Offline-Cache `ac2-v9`). Die Android-App (APK) baut GitHub dabei automatisch neu.

Aufgabe: „Spiel das Spiel selber und verbessere alles, was nicht perfekt ist, und programmiere es, wenn nötig. Mache alles auf dem Laptop.“

Baut auf: [[2026-12-15 Arena Clash v3.0 – Handy-App, 16 Brawler, Welten]]

## So wurde gespielt
Claude hat das Spiel in einem echten Browser (Chromium, gesteuert mit Playwright) selbst gespielt, mit echten Eingaben wie ein Mensch:
- **PC:** Tastatur (WASD), Maus zielen, Klick schießen, Rechtsklick oder Leertaste für den Super. Bildschirme 1280×720 und 1024×600 (kleiner Laptop).
- **Handy:** echte Touch-Gesten mit zwei Daumen (links laufen, rechts zielen, Super-Knopf) auf iPhone SE, iPhone 13, Pixel 7 und Galaxy S9+, quer und hochkant.
- Alle 4 Modi, 9 verschiedene Brawler (Junkie, Mira, Brocken, Wirbel, Gummi, Bumm, Schatten, Volt, Stachel), verschiedene Bot-Stufen. Einmal mit 4-fach gebremstem Prozessor (wie ein schwaches Handy).
- Alle Menüs auf 6 Handy-Größen und 2 PC-Größen durchgeklickt.
- Jede Runde wurde mitgeschrieben: Bilder vom Spiel, Bilder pro Sekunde, Fehlermeldungen im Browser.

## Gefundene Probleme und Lösungen

### Echter Fehler
- **Ein Mausklick hat zwei Schüsse abgefeuert.** Das Dauerfeuer beim Gedrückthalten hat sofort einen zweiten Schuss hinterhergeschickt. Gemessen: Die alte Version verbrauchte pro Klick fast 2 Munition, die neue genau einen Schuss. Jetzt gilt: 1 Klick = 1 Schuss, Dauerfeuer erst nach 0,34 s Halten.

### Bedienung am PC
- **Escape** schließt Dialoge und Einstellungen, geht in Menüs zurück und schaltet im Spiel die Pause an und aus.
- Brawler- und Modus-Karten lassen sich mit Tab, Enter und Leertaste wählen. Eine gehaltene Taste löst nur einmal aus (vorher klickte sie mehrfach).
- *AUFGEBEN* fragt nach, wenn es Trophäen kostet, und nennt die Zahl. *RAUM SCHLIESSEN* fragt beim Gastgeber nach.

### Anzeige im Spiel
- Bot-Namen kamen doppelt vor (z. B. „Luna ✖ Luna“ in der Abschussliste). Jetzt hat jeder Bot in einer Runde einen eigenen Namen.
- Bots wählten ihre Brawler rein zufällig. Dadurch kam in etwa 2 von 3 Runden ein Brawler doppelt vor, einmal sogar dreimal Glut, zwei davon im selben Team. Jetzt kommt jeder Brawler pro Runde höchstens einmal vor. Nur echte Spieler (mit Freunden) dürfen denselben wählen.
- „SUPER BEREIT!“ und „SUPER!“ lagen übereinander und verdeckten den Namen. Jetzt ersetzt ein Statustext den anderen und steht über dem Namen.
- Die Startzonen waren auf Sand nur ein grauer Fleck. Jetzt sind sie in Teamfarbe mit gestricheltem Rand. Der Minenbereich in der Edelsteinjagd ist hell-lila statt dunkel.
- Die Abschussliste lag auf schmalen Bildschirmen über der Punkteanzeige. Sie rutscht jetzt darunter.
- Die Steuerkreise auf dem Handy waren auf kleinen Geräten zu groß. Sie passen sich jetzt der Bildschirmgröße an und werden nach 8 s blasser.
- Auf breiten Handys sah man nach oben und unten nur etwa 208 Pixel der Karte. Die Kamera zoomt jetzt so, dass es etwa 240 sind.
- Auf kleinen Handys lag beim Start „LOS!“ halb über „Giftgas in 23 s“, und in der Edelsteinjagd lag „Haltet durch!“ über dem großen Countdown. Jetzt erscheint die Giftgas-Zeile erst nach dem Banner, und über dem Countdown liegt kein zweiter Text (auf großen Bildschirmen bleibt beides sichtbar).

### Menüs auf kleinen Bildschirmen
- Startbildschirm auf kleinen Handys (568×320): *SPIELEN* war abgeschnitten, *MIT FREUNDEN* lag außerhalb. Jetzt passt alles.
- Im Querformat waren *AUSWÄHLEN* (Brawler), *FERTIG* (Einstellungen) und *BEITRETEN* (Freunde) nur mit Scrollen erreichbar oder ragten über den Rand. Brawler und Freunde sind jetzt zweispaltig, *FERTIG* steht immer sichtbar unten.
- Das Ergebnis war auf dem kleinen Laptop (1024×600) und auf Handys abgeschnitten. Jetzt sind auf allen 6 geprüften Größen alle Zeilen und Knöpfe sichtbar.
- Das Ergebnis zeigte „-4 Trophäen“, obwohl man 0 hatte. Jetzt steht dort die echte Änderung.
- Der Profil-Knopf oben links hatte auf kleinen Handys quer nur 30 Pixel Höhe zum Tippen. Jetzt sind es etwa 45, ein langer Name wird mit „…“ gekürzt.
- Warnungen des Browsers bei Touch hochkant abgefangen.

## Ergebnisse der Proberunden
Nach den Verbesserungen liefen alle Runden ohne Fehlermeldung.

| Gerät | Modus / Brawler | Ergebnis | Bilder/s |
|---|---|---|---|
| PC 1280×720 | Kopfgeldjagd / Junkie | Unentschieden | 57 |
| Laptop 1024×600 | Edelsteinjagd / Mira | Sieg | 60 |
| PC | Showdown / Brocken | Platz 3 | 58 |
| Laptop 1024×600 | Torjagd / Wirbel (Stufe 6) | Niederlage | 59 |
| Pixel 7 quer | Edelsteinjagd / Junkie | Niederlage | 50 (mit Videoaufnahme) |
| iPhone SE quer | Showdown / Gummi | Sieg | 60 |
| Handy, Prozessor 4× langsamer | Kopfgeldjagd / Bumm | lief normal, Sparmodus ging von selbst an | 41 |
| Pixel 7 hochkant | Torjagd / Schatten | Sieg | 58 |
| Laptop 1024×600, Maus gedrückt halten, Super per Rechtsklick | Edelsteinjagd / Mira | Sieg, 9 Gegner besiegt | 60 |
| iPhone 13 quer | Torjagd / Volt (Stufe 2) | Niederlage 1:2 | 57 |
| PC 1280×720 | Showdown / Stachel (Stufe 3) | Sieg (Platz 1) | 59 |
| iPhone SE quer | Edelsteinjagd / Junkie (Stufe 3) | Niederlage 9:10 nach Zeitablauf, 6 Gegner besiegt | 60 |

Automatische Tests vor dem Veröffentlichen: `node tests/sim.cjs` (Alle Simulationen ok), `npm run smoke` (4 Modi und Mehrspieler mit 2 Tabs ok), `npm run keys` (Alle Tastatur-Prüfungen ok).

## Neue Testwerkzeuge im Repository
- `npm run keys` (`tests/keyboard.mjs`): prüft Enter und Escape in Menüs, Pause, 1 Klick = 1 Schuss, Dauerfeuer und die Aufgeben-Frage.
- `node tests/playtest.mjs <modus> <brawler> <breite> <höhe> <stufe> <name>`: spielt eine ganze Runde am PC.
- `node tests/playtest-touch.mjs <modus> <brawler> "<Gerät>" <stufe> <name>`: spielt eine ganze Runde mit Touch, z. B. auf `"iPhone SE landscape"`.
- Ergebnisse (Log, Bilder, Bilder/s) landen in `test-output/playtest/`. Meldet das Testgehirn „hängt fest“, läuft es meist nur seitlich gegen eine Wand. Das ist kein Spielfehler.

## Laptop und Vault
- „Alles auf dem Laptop“ ging in dieser Sitzung nicht. Sie läuft in der Cloud, und auf dem Laptop waren weder der Arena-Clash-Ordner noch der Vault für Cloud-Sitzungen freigegeben. Der einzige angebotene Ordner (ein anderes Projekt) war aus der Cloud nicht nutzbar.
- Fürs nächste Mal: In der Claude-Desktop-App auf dem Laptop unter *Einstellungen → Claude Code → Remote Control* den Arena-Clash-Ordner und den Vault freigeben (vorher die App aktualisieren). Ob eine Cloud-Sitzung sie dann nutzen kann, ist nicht sicher. Sicher geht es, wenn die Sitzung direkt auf dem Laptop gestartet wird.
- Deshalb liegt diese Notiz zunächst im Repository unter `notizen/` und muss noch in den Vault.

## Offene Ideen
- Auf einem echten Handy spielen: Die Handy-Nachbildung im Browser misst nicht, wie schnell der Grafikchip wirklich ist.
- Die Einstellungen brauchen auf sehr kleinen Handys im Querformat noch etwas Scrollen (*FERTIG* bleibt sichtbar).
- Hochkant ist nur eine Notlösung (das Spiel bittet ums Drehen). Die Menüs lassen sich dort scrollen, sind aber eng.
- Aus v3.0 weiter offen: Volt und Nova sind unter Bots sehr stark, eigene Welt in der Lobby wählbar, Emotes, Bestenliste.
