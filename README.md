# Arena Clash

Arena-Brawler für Browser und Handy: 16 Brawler (z. B. Junkie, Wirbel, Schatten), 5 Spielmodi (Showdown, Edelsteinjagd, Kopfgeldjagd, Torjagd, Zonenkampf), 6 Welten, Bots in 10 Stufen und Multiplayer mit Freunden per Raum-Code oder Einladungslink.

**Spielen und installieren:** https://meissnerb3427-hash.github.io/arena-clash/
- Im Spiel oben auf **APP** tippen (Android/PC) oder in Safari: Teilen › *Zum Home-Bildschirm* (iPhone)
- Android-App als Datei: [ArenaClash.apk](https://github.com/meissnerb3427-hash/arena-clash/releases/download/android/ArenaClash.apk) (wird bei jeder Änderung automatisch gebaut)

## Mit Freunden spielen
*Mit Freunden* › *Raum erstellen* › **Freunde einladen**: Der Link geht per WhatsApp & Co. raus. Wer ihn öffnet, ist sofort im Raum, auch mitten in einer Runde. Freie Plätze füllen Bots. Reißt die Verbindung ab, verbindet sich das Spiel von selbst neu und du bekommst deine Figur zurück.

## Münzen, Skins und Tagesaufgaben
- Jede Runde bringt Münzen, ein Sieg mehr als eine Niederlage. Mit Freunden gibt es ein Viertel extra.
- Dazu kommen jeden Tag drei Aufgaben. Alle Spieler haben am selben Tag dieselben, ihr könnt sie also zusammen machen.
- Mit Münzen kaufst du in der Brawler-Auswahl neue Looks (zwei je Brawler). Antippen heißt anprobieren, bezahlt wird erst mit KAUFEN.
- Es gibt kein echtes Geld im Spiel und keine Glücksboxen, und kein Skin macht stärker.
- Vom 1. Dezember bis 6. Januar liegt auf dem Startbildschirm ein Geschenk.

## Steuerung
- PC: WASD laufen, Maus zielen, Klick schießen (gedrückt halten = Dauerfeuer), Leertaste oder Rechtsklick Super, Escape Pause
- Handy: linker Daumen laufen, rechter Daumen ziehen und loslassen zum Schießen (antippen = automatisch zielen), Stern-Knopf für den Super
- Emotes: Sprechblasen-Knopf neben der Pause (PC: Tasten 1 bis 8 oder E). „Angriff!“ und „Hilfe!“ verstehen auch die Bots in deinem Team.
- Torjagd: Wer den Ball hat, passt oder schießt mit dem normalen Angriff. Der Super ist ein Powerschuss.
- Zonenkampf: Im Kreis stehen bringt Prozente. Die Zone wandert, der gelb gestrichelte Kreis zeigt, wohin.
- Einstellungen: Bots Stufe 1 bis 10 (auch auf dem Startbildschirm mit − und +), Ton und Musik, Bildschirmwackeln, Farben für Farbenblinde

## Entwicklung
Reines JavaScript, kein Build. `npm start` startet einen lokalen Server, `npm test`, `npm run net`, `npm run smoke`, `npm run keys`, `npm run touch`, `npm run skins` und `npm run audio` testen. `tests/playtest.mjs` (PC) und `tests/playtest-touch.mjs` (Handy) spielen eine ganze Runde mit echten Eingaben. Details stehen in [CLAUDE.md](CLAUDE.md).
