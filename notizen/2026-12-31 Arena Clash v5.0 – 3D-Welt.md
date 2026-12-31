---
tags: [spiel, arena-clash, grafik, webgl]
erstellt: 2026-12-31
---
# Arena Clash 5.0: 3D-Welt

Wunsch vom 30.12.2026: detaillierte Geometrie, PBR-Texturen, Spiegelungen, Leuchten, Nebel und Farbstimmung. Dazu: Bot-Stufe von Hand nur noch im Raum mit Freunden.

## So ist es gebaut
- Eigene kleine 3D-Grafik in WebGL 2 (`gl.js`), Formen in `shapes.js`. Keine Bibliothek, keine Bild- oder Modell-Dateien, zusammen gut 80 KB.
- Die 3D-Fläche liegt unter dem Spielbild. Figuren, Geschosse und Texte bleiben Canvas 2D und dadurch scharf.
- **Oberflächen (PBR):** Farbe, Relief, Rauheit und Ritzen-Schatten malt die Grafikkarte beim Start selbst, je Welt andere.
- **Spiegelung:** Die Welt wird einmal gespiegelt gezeichnet und in Wasser und Eis eingeblendet.
- **Leuchten:** Was heller als weiß ist (Lava, Kristalle, Blitze), strahlt in mehreren Größen aus.
- **Nebel:** in Schichten durchleuchtet, Lichter und Schatten sind darin zu sehen.
- **Farbstimmung:** je Welt eigene Lichter, Mitten, Tiefen und Sättigung (`AC.GL.LOOK`).

## Was ich dabei gelernt habe
- Nicht jedes Handy schafft das. Deshalb misst das Spiel die Bildrate und geht in Schritten herunter, zum Schluss auf die alte 2D-Grafik.
- Gegen schwarze Bildschirme hilft nur Misstrauen: nach dem dritten Bild nachsehen, ob wirklich etwas zu sehen ist, und einen Merker setzen, der nach einem Absturz einfacher startet.
- Stromsparmodus (feste 30 Bilder) sieht aus wie eine langsame Grafikkarte. Erkennungszeichen: Einfacher machen bringt nichts. Dann wieder zurück zur schönen Grafik.
- Figuren hinter Mauern: In 2D lässt sich das lösen, indem man Zeile für Zeile die Umrisse der Mauern aus dem Figurenbild radiert.
- Tests vom 31.12. scheiterten nur wegen Silvester. Prüfungen, die vom Datum abhängen, brauchen ein festes Datum.

## Offen
- Auf echten Handys und Grafikkarten nie gemessen, nur ohne Grafikkarte geprüft. Rückmeldung vom Nutzer abwarten.
- Vorschau von Event, Kartenbilder und Baukasten sind noch 2D.

Siehe auch: [[2026-12-30 Arena Clash v4.3 – Karten-Baukasten]]
