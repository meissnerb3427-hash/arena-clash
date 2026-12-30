---
datum: 2026-12-30
projekt: Arena Clash
version: 4.3.0
tags: [arena-clash, spieleentwicklung, spieldesign, karten, mehrspieler]
---

# Arena Clash v4.3 – Karten-Baukasten

Baut auf auf: [[2026-12-30 Arena Clash v4.2 – Event des Tages, Spaßregeln]], [[2026-12-23 Arena Clash v3.9 – Jede Welt spielt sich anders]], [[2026-12-23 Arena Clash v3.8 – Besser mit Freunden, Weltauswahl]]

## Warum
Eigene Karten sind das, was man Freunden am liebsten zeigt: „Komm, spiel mal auf meiner.“ Und jede neue Karte macht das Spiel ein Stück neu, ohne dass jemand etwas programmieren muss.

## So geht es
- *Spielmodus* › *Karten* › *Neue Karte*. Mauer, Busch, Wasser, das Besondere der Welt (zum Beispiel Sprungpilze) und ein Radierer. Ziehen malt, Antippen nimmt wieder weg.
- **Die Karte spiegelt sich von selbst.** Man baut ein Viertel, der Rest entsteht mit. Deshalb ist jede Karte für beide Teams gleich.
- *TESTEN* startet sofort eine Runde darauf. Die kostet nichts und bringt nichts, danach geht es beim Bauen weiter.
- *AUSWÜRFELN* macht einen Vorschlag, den man weiterbauen kann.
- *TEILEN* schickt einen Link. Wer ihn öffnet, sieht die Karte, kann sie spielen, behalten und weiterbauen. In der App: *LINK EINFÜGEN*, da reicht die ganze kopierte Nachricht.
- *MIT FREUNDEN* macht einen Raum auf, in dem alle auf dieser Karte spielen.
- Sechs fertige Karten sind dabei: Pilzburg, Pulvermühle, Eissee, Laubsturm, Mondhof, Lavakessel. Jede vierte zufällige Runde läuft auf einer davon.

## Wichtige Entscheidungen
- **Spiegeln statt frei bauen.** Frei gebaute Karten wären fast immer unfair. So muss niemand darauf achten, und es ist nur ein Viertel der Arbeit.
- **Jede Karte ist spielbar, auch eine völlig verbaute.** Startplätze und Mitte bleiben frei. Tore und Zonen räumt sich der Modus frei, und eingemauerte Ecken bekommen eine Öffnung. Beim Bauen sieht man das gestrichelt.
- **Die ganze Karte steckt im Link.** Kein Server, keine Anmeldung. Ein Code hat meist 25 bis 80 Zeichen und merkt selbst, ob er abgeschnitten wurde.
- **Nur in den vier Team-Modi.** Showdown braucht eine viel größere Karte, der Bosskampf Platz für den Boss.
- **Neue Spieler bekommen zuerst die kurze Einführung.** Wer das Spiel über einen Karten-Link zum ersten Mal öffnet, lernt erst laufen und schießen und landet dann genau auf dieser Karte.

## Geprüft
- Alle 25 Testreihen ohne Fehler. Neu: `tests/maps.cjs` (1500 zufällige Karten hin und zurück als Code, 2400 absichtlich kaputte Codes erkannt, jede Karte fair und begehbar) und `tests/karten.mjs` (bauen mit Maus, Tastatur und Fingern, teilen, im Raum, zehn Bildschirme).
- Selbst gespielt mit echten Eingaben: Torjagd mit Bumm in der Pulvermühle (PC) und Zonenkampf mit Hein auf einer selbst gebauten Vulkan-Karte (Handy quer).
- Nicht geprüft: echte Handys.

## Gelernt
- **Eine Taste kann zwei Knöpfe drücken.** Mit Enter im Einfüge-Fenster ging das Kartenfenster auf, und dieselbe Taste drückte dort gleich SPIELEN. Nur der Test mit echter Tastatur hat das gefunden. Abhilfe: Wer mit Enter ein Fenster öffnet, muss der Taste sagen, dass sie fertig ist (`preventDefault`).
- **Unsichtbare Zeichen gehören aus Namen heraus.** Es gibt Zeichen, die Text rückwärts laufen lassen. In einem Kartennamen hätten sie die halbe Lobby durcheinandergebracht.
- **Einen seltenen Testfehler nie einfach wiederholen.** Kurz vor der Veröffentlichung schlugen zwei Tests fehl, die vorher immer gut waren. Einer hatte recht: In der Vorschau der Regel „Im Dunkeln“ liefen die Kämpfer in einem Viertel der Fälle aneinander vorbei, ohne sich je zu finden. Jetzt suchen sie sich, der erste Treffer fällt nach spätestens 4 Sekunden. Der andere Test zählte falsch: Rex war nach seiner Reparatur wieder ganz gesund, und das galt als „hat nichts gebracht“.
- **Fester Zufall muss vor dem Laden da sein.** Die Spieldateien merken sich die Zufallsfunktion beim Laden. Wer sie danach austauscht, bekommt jedes Mal andere Runden und merkt es nicht.
- **Sofort speichern statt „Speichern?“ fragen.** Jeder Strich ist gleich gesichert, und mit dem Pfeil lässt er sich zurücknehmen. So kann nichts verloren gehen, auch wenn das Handy das Spiel beendet.

## Ideen für später
- Karten-Links direkt in der App öffnen
- Zweiter Boss
- Turnier im Raum
