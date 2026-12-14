---
datum: 2026-12-14
projekt: Arena Clash
version: 2.1.0
tags: [arena-clash, spieleentwicklung, game-feel, bots]
---
# Arena Clash v2.1 – Spielgefühl, Bots, Anzeigen

Auftrag: „Mach alles besser, was du durch die Skills gelernt hast.“ Genutzt: Skill *game-feel* (Trauma-Wackeln, Treffer-Stopp, Stauchen), dazu Wissen aus *game-ai*, *mobile-games* und *game-ui-ux*.

## Was geändert wurde

### Spielgefühl (render.js, main.js)
- **Bildschirmwackeln mit „Trauma“**: statt zufälligem Zittern jedes Bild ein weiches Schwingen, das gleichmäßig abklingt. Stärke = Trauma². Kleine Treffer wackeln wenig, Megabombe und eigener Tod viel.
- **Treffer-Stopp**: Bei einem eigenen Sieg über einen Gegner (0,09 s) und beim eigenen Tod (0,14 s) hält das Spiel ganz kurz an. Nur offline, im Mehrspieler würde es für alle ruckeln.
- **Figuren federn**: Rückstoß beim Schießen, Stauchen und Wegdrücken beim Treffer. Nur Grafik, die Kollision bleibt gleich.
- **Schadenszahlen**: Treffer kurz hintereinander auf dasselbe Ziel werden zu einer Zahl zusammengefasst (5 Schrotkugeln = eine Zahl). Zahlen „ploppen“ beim Erscheinen.
- **Vibration** beim Besiegen eines Gegners.

### Anzeigen (HUD)
- Roter Bogen um die eigene Figur zeigt, **aus welcher Richtung Schaden kommt**.
- **Roter Bildschirmrand**: kurz bei Treffern, pulsierend unter 35 % Leben, dazu ein Herzschlag-Ton.
- **„SUPER BEREIT!“** mit Ton und Vibration, sobald der Super voll ist.
- **Leere Munition**: Munitionsbalken blinkt rot, Klick-Ton.
- **Pfeile am Bildrand** zu Mitspielern und sichtbaren Gegnern außerhalb des Bildes (mit Farbe des Brawlers).

### Bots (world.js)
- Weichen **gegnerischen Lava- und Sturmfeldern** und **einschlagenden Bomben** aus (Bomben erst ab Stufe „Normal“, bei „Schwer“ früher).
- **Rückzug bei wenig Leben** (unter 40 %, bis 85 % geheilt): im Team ein paar Felder Richtung Start, im Showdown in einen nahen Busch.
- Brocken (Werfer) **zielt jetzt richtig vor**, weil die Flugzeit der Bombe berücksichtigt wird.

### Sonstiges
- Neue Einstellung **„Bildschirmwackeln An/Aus“** (Barrierefreiheit).
- Gast bekommt einen Hinweis, wenn Gastgeber eine andere Spielversion hat.
- Neue Töne: `empty`, `ready`, `beat` (audio.js).
- Version 2.1.0, Offline-Cache `ac2-v3`.

## Getestet
- `node tests/sim.cjs`: Alle Simulationen ok.
- `npm run smoke`: Alle Browser-Tests ok (Menü, 3 Modi, Multiplayer).
- Screenshots am PC (1280×720) und iPhone quer angeschaut.

## Ideen für danach
- Neuer Modus „Brawl Ball“, Gadgets, Emotes.
- Bots, die Gegner im Busch suchen, wo sie zuletzt gesehen wurden.
- Android-ZIP (`www/`) auf v2.1 aktualisieren.
