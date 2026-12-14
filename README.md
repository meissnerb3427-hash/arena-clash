# Arena Clash

Arena-Brawler für Browser und Handy: 8 Brawler, 4 Spielmodi (Showdown, Edelsteinjagd, Kopfgeldjagd, Torjagd), Bots und Multiplayer mit Freunden per Raum-Code.

**Spielen und installieren:** https://meissnerb3427-hash.github.io/arena-clash/
- Android (Chrome): Menü ⋮ › *App installieren*
- iPhone (Safari): Teilen › *Zum Home-Bildschirm*

## Steuerung
- PC: WASD laufen, Maus zielen, Klick schießen, Leertaste Super
- Handy: linker Daumen laufen, rechter Daumen ziehen und loslassen zum Schießen (antippen = automatisch zielen), Stern-Knopf für den Super
- Torjagd: Wer den Ball hat, passt oder schießt mit dem normalen Angriff. Der Super ist ein Powerschuss.
- Einstellungen: Bildschirmwackeln an/aus, Farben für Farbenblinde, Schwierigkeit der Bots

## Entwicklung
Reines JavaScript, kein Build. `npm start` startet einen lokalen Server, `node tests/sim.cjs` und `npm run smoke` testen. Details stehen in [CLAUDE.md](CLAUDE.md).
