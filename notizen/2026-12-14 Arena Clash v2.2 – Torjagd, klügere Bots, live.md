---
datum: 2026-12-14
projekt: Arena Clash
version: 2.2.0
tags: [arena-clash, spieleentwicklung, release]
---
# Arena Clash v2.2 – Torjagd, klügere Bots, live

Auftrag: „Verbessere das Spiel so gut es geht und stell es live.“ Baut auf [[2026-12-14 Arena Clash v2.1 – Spielgefühl, Bots, Anzeigen]] und der Liste in [[2026-12-14 Arena Clash – Stand und offene Punkte]] auf.

**Live:** https://meissnerb3427-hash.github.io/arena-clash/ (Version 2.2.0, Offline-Cache `ac2-v4`). Wer die App installiert hat: einmal öffnen, schließen und wieder öffnen, dann ist die neue Version da.

## Neu in v2.2
### Vierter Modus: Torjagd (3 gegen 3)
- Ball schnappen und ins gegnerische Tor schießen. 2 Tore gewinnen, sonst entscheidet nach 2:30 der Spielstand.
- Mit Ball ist der normale Angriff ein Pass oder Torschuss (ohne Munition), der Super ein Powerschuss.
- Wer getroffen wird und stirbt oder betäubt ist, verliert den Ball. Funkes Sprung schlägt ihn dem Träger weg.
- Nach einem Tor starten alle neu, der Ball liegt wieder in der Mitte.
- Anzeigen: Tore mit Netz, Spielfeldlinien, Pfeil zum Ball am Bildrand, Ball auf der Minikarte, „TOR!“ und „GEGENTOR!“, Tipp beim ersten Ballbesitz (in den ersten 3 Runden).
- Multiplayer: Gäste sehen den Ball flüssig rollen und ihren eigenen Schuss sofort.

### Klügere Bots
- Sie merken sich, wo ein Gegner zuletzt zu sehen war, und suchen ihn im Busch (Schwer: schießt auch hinein).
- Ab Normal greifen sie gemeinsam dasselbe Ziel an.
- In der Torjagd: die zwei nächsten holen den Ball, die anderen verteidigen oder laufen mit. Den Ballträger greifen sie bevorzugt an.

### Anzeige und Bedienung
- Kamera schaut ein Stück in die Zielrichtung, so sieht man weiter nach vorn.
- Einstellung „Farben: Farbenblind“ (Gegner orange, eigenes Team blau, man selbst gelb).
- Läuft das Spiel auf einem schwachen Handy langsam (unter 38 Bilder pro Sekunde), vereinfacht es die Grafik von selbst.
- Ergebnis: Der beste Spieler der Runde bekommt einen ⭐.
- Kleinigkeiten: Modus-Bilder im Menü mittig, Ball-Tipp unten statt mitten im Bild, Tipp verschwindet, sobald man den Ball verliert.

### Android-ZIP
- Die Spieldateien in `arena-clash-android.zip` sind jetzt Version 2.2 (Ordner `www/` und die Kopie im Android-Projekt).
- In der Anleitung steht jetzt ein allgemeiner Beispielpfad (`C:\arena-clash-app`) statt eines Pfads mit Benutzername.

## Tests
- Logik: 12 Bot-Matches in allen 4 Modi ok. Torjagd fair: Blau und Rot gewinnen gleich oft, etwa 2 Tore in 40–80 Sekunden.
- Browser: alle 4 Modi, Multiplayer mit zwei Fenstern in der Torjagd ok, keine Fehler.
- Echter Spieltest mit echten Eingaben: Menü, mit WASD zum Ball, mit Maus zielen und schießen, Tor, Pause, Aufgeben, Neustart; am Handy mit zwei Daumen laufen und schießen.
- Android-Ordner im Browser geprüft: alle Dateien gefunden, Schrift geladen.

## Erkenntnisse
- **Edelsteinjagd endet meist durch die Zeit**, weil nur alle 7 Sekunden ein Edelstein kommt. Das war schon vor den Änderungen so. Falls Runden spannender enden sollen: Edelsteine schneller erscheinen lassen.
- **Ballträger sind verletzlich:** Ein einfacher Testspieler, der nur geradeaus läuft, verliert den Ball schnell. Echte Spieler müssen passen und ausweichen. Rückmeldung von echten Runden abwarten, bevor man das ändert.
- **Handy-Tests:** Beim Simulieren von zwei Fingern lässt `touchEnd` genau die genannten Finger los. Zuerst ließ der Test den falschen Daumen los. Das war ein Fehler im Test, nicht im Spiel.
- Das Ergebnis erscheint 2 Sekunden nach Rundenende, nicht sofort.

## Noch offen
1. **Multiplayer flüssiger:** andere Figuren mit kleinem Zeitpuffer anzeigen (Interpolation). Verlässt der Gastgeber das Spiel, endet die Runde für alle.
2. **Neue Inhalte:** Gadgets, Emotes, Brawler-Level, Bestenliste, weiterer Modus (z. B. Hügel halten).
3. **Barrierefreiheit:** Option „weniger Blitzen“.
4. **Einstieg:** kurzes Tutorial statt nur Hinweistext.
5. **Vault verbinden:** Claude-Desktop-App › Einstellungen › Claude Code › Remote Control, Ordner „gedächnis“ hinzufügen. Dann können die Notizen aus `notizen/` umziehen.
