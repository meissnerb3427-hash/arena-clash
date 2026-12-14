---
datum: 2026-12-14
projekt: Arena Clash
version: 2.1.0
tags: [arena-clash, spieleentwicklung, planung]
---
# Arena Clash – Stand und offene Punkte

Frage: „Ist jetzt alles verbessert?“ Antwort: Nein, nicht alles. Spielgefühl, Anzeigen und Bots sind deutlich besser (siehe [[2026-12-14 Arena Clash v2.1 – Spielgefühl, Bots, Anzeigen]]). Es bleibt einiges offen.

## Nachträglich behoben (beim Durchsehen gefunden)
- Gäste im Multiplayer sahen den Rückstoß ihrer eigenen Figur doppelt.
- Mit gedrückter Maustaste klickte es ohne Munition alle 0,34 s. Jetzt schießt Dauerfeuer, sobald wieder Munition da ist.
- Älterer Multiplayer-Fehler: Munition und Super wurden für Gäste aufgerundet. Dadurch gab es manchmal „Schüsse“ mit Ton, aber ohne Kugel, oder einen Super, der verpuffte. Jetzt wird abgerundet.

## Offen, grob nach Nutzen sortiert
1. **Live stellen:** Änderungen liegen auf dem Arbeitszweig, noch nicht auf `main` (GitHub Pages).
2. **Android-ZIP:** enthält noch die alten Spieldateien, `www/` muss ersetzt werden.
3. **Multiplayer flüssiger:** Gäste sehen andere Figuren nur einfach geglättet. Besser wäre ein kleiner Zeitpuffer (Interpolation). Verlässt der Gastgeber das Spiel, endet die Runde für alle.
4. **Bots:** suchen Gegner noch nicht im Busch, wo sie zuletzt gesehen wurden, und greifen nicht gemeinsam an.
5. **Neue Inhalte:** Modus „Brawl Ball“, Gadgets, Emotes, Brawler-Level, Bestenliste.
6. **Barrierefreiheit:** Farbenblind-Modus (Rot/Blau/Grün sind die Teamfarben), Option „weniger Blitzen“.
7. **Schwache Handys:** Leuchteffekte kosten Leistung, nicht gemessen.
8. **Einstieg:** kurzes Tutorial statt nur Hinweistext.
