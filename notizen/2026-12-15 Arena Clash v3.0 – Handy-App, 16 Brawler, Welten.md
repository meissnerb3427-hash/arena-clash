---
datum: 2026-12-15
projekt: Arena Clash
version: 3.0.0
tags: [arena-clash, spieleentwicklung, handy-app, bots, balance]
---

# Arena Clash v3.0 – Handy-App, 16 Brawler, Welten

Aufgabe: „Bestmögliche Handy-App, die ich mit Freunden teilen kann. Animierte Charaktere, schöne Maps mit deutlichen Items, viele Brawler (einer heißt Junkie, mit Joint im Mund, verrückt), Bots in Stufen 1 bis 10.“

Baut auf: [[2026-12-14 Arena Clash v2.2 – Torjagd, klügere Bots, live]] und [[2026-12-14 Arena Clash – Stand und offene Punkte]].

## Was neu ist

### Handy-App und Teilen
- **Einladungslink:** In der Lobby gibt es *Freunde einladen*. Auf dem Handy geht das Teilen-Menü auf (WhatsApp usw.), am PC wird der Link kopiert. Wer den Link (`…/arena-clash/?raum=CODE`) öffnet, ist sofort im Raum.
- **App installieren:** Knopf *APP* oben auf dem Startbildschirm (Android, PC). Auf dem iPhone zeigt er eine kurze Anleitung (Safari › Teilen › Zum Home-Bildschirm).
- **Spiel teilen:** Teilen-Knopf auf dem Startbildschirm und in den Einstellungen.
- **Android-App als Datei (APK):** GitHub baut sie bei jeder Änderung automatisch (Workflow `.github/workflows/android.yml`). Download: `https://github.com/meissnerb3427-hash/arena-clash/releases/download/android/ArenaClash.apk`. In den Einstellungen gibt es dafür einen Knopf. Beim Installieren muss man „Aus dieser Quelle installieren“ erlauben.
- Die Signatur der APK liegt in einem privaten Entwurfs-Release „Signatur“. Nicht löschen, sonst lassen sich Updates nicht über die alte App installieren.

### 8 neue Brawler (jetzt 16)

| Brawler | Rolle | Angriff | Super |
|---|---|---|---|
| **Junkie** (frei ab Start) | Chaot | 3 wabernde Rauchkringel | Nebelbank: versteckt das eigene Team, Gegner werden langsamer |
| Gummi | Abpraller | Kaugummi prallt von Wänden ab | Riesen-Kaugummi mit 4 Abprallern |
| Mira | Hexe | zielsuchende Irrlichter | 10 Fledermäuse im Kreis |
| Wirbel | Nahkämpfer | Rundumschlag | Tornado, der Gegner anzieht |
| Schatten | Assassine | 3 Wurfsterne | 3,5 s unsichtbar und schneller |
| Bumm | Artillerie | Rakete mit Explosion | Raketenhagel |
| Bollwerk | Beschützer | Schildwelle mit Rückstoß | Team bekommt Schutz (halber Schaden) und Heilung |
| Stachel | Fallensteller | Kugel platzt in Stacheln | Kaktuswand als Deckung (7 s) |

Junkie: Rasta-Mütze, Dreadlocks, Batik-Shirt, Joint mit Glut und Rauch im Mundwinkel, verdrehte blutunterlaufene Augen, schiefes Grinsen mit Zahnlücke.

### Animierte Figuren
Alle Figuren atmen, blinzeln, watscheln beim Laufen, machen beim Schießen ein Angriffsgesicht und bei Treffern ein Schmerzgesicht. Beim Tod steigt ein kleiner Geist auf, beim Erscheinen federn sie aus dem Boden. Im Menü bewegen sich die Bilder auch (im Ergebnis jubeln oder schmollen sie).

### Karten und Items
- 6 Welten, jede Runde zufällig: Wiese, Wüste, Winter, Herbst, Nacht, Vulkan (Lava statt Wasser). Jede Karte hat einen Namen (z. B. „Herbstwald“), der beim Start angezeigt wird.
- Neues Item **Heilpilz**: wächst an festen, fairen Stellen alle 18 s nach und heilt 35 % der Lebenspunkte. Bots holen ihn sich, wenn sie verletzt sind.
- Kraftwürfel, Edelsteine und Pilze sind größer, leuchten und stehen auf der Minikarte. Kisten zeigen einen Kraftwürfel.

### Bots in 10 Stufen
Auf dem Startbildschirm mit − und + oder in den Einstellungen. Stufe 1 ist sehr leicht, 10 ist Profi. Technisch: `AC.botSkill(stufe)` rechnet aus Ankerwerten (Stufe 1, 2, 4, 7, 10) alles aus: Schaden gegen Menschen, Nachladen, Zielen, Ausweichen, Munition, Busch-Suche.

## Tests und Balance
- `node tests/sim.cjs`: Bot-Matches in allen Modi auf Stufe 1, 5 und 10. Prüft, dass Bots echte Spieler angreifen (Stufe 1 deutlich weniger Schaden als Stufe 10), und testet Angriff und Super jedes Brawlers.
- `npm run smoke`: Browsertest inklusive Multiplayer mit zwei Tabs. Zusätzlich getestet: Einladungslink, neue Zustände im Multiplayer (unsichtbar, schnell, Schutz), Heilpilze beim Gast, Handy quer.
- Balance aus jeweils 210 Bot-Matches (3 gegen 3, Stufe 7): Die neuen Brawler gewinnen 35–63 %. Wirbel, Stachel und Schatten wurden danach gestärkt, Volts Kettenblitz etwas geschwächt. Volt und Nova sind unter Bots noch sehr stark, Brocken und Flora schwach. Das liegt eher an den Bots als an den Werten.

## Offene Ideen
- Volt/Nova für Bot-Spiele weiter beobachten, eventuell Bot-Verhalten für Werfer (Brocken) verbessern.
- Eigene Welt in der Lobby auswählbar machen.
- Emotes, Brawler-Level, Bestenliste.
- Echte Deep-Links, damit Einladungslinks direkt in der installierten Android-App aufgehen.
