---
tags: [spiel, arena-clash, figuren, animation]
erstellt: 2026-12-31
---
# Arena Clash 5.1: Eigene Körper, eigene Namen, Ur-Look

Wunsch vom 31.12.2026: Statt der Kreise soll jeder Charakter einen einzigartigen, animierten Körper und einen eigenen Namen haben. Dazu ein Skin, den nur die ersten Spieler bis zum 3.1.2027 bekommen und der genau so aussieht wie die bisherigen Figuren.

## Die 22 Figuren
| Früher | Heute | Gestalt |
|---|---|---|
| Funke | Zunder | Kobold mit Flammenhaar |
| Nova | Novalie | Raumfahrerin mit Helm |
| Brocken | Mampfred | dicker grüner Kobold mit Bomben |
| Junkie | Junkie | Rauchwolken, Trompete, wackelt beim Stehen |
| Flora | Florabell | Blüte als Haar |
| Volt | Zacko | Blitzhaar und Fliegerbrille |
| Gummi | Bubblina | Kaugummi-Tropfen ohne Beine |
| Glut | Brandolf | Hörner und Flamme |
| Mira | Hexlinde | Hexe mit Zauberstab |
| Frost | Bibbernd | Eiswesen, das zittert |
| Wirbel | Kreiselda | Kreisel mit Boxhandschuhen |
| Rex | Rostbert | Roboter auf Ketten |
| Schatten | Munkel | Ninja-Katze |
| Bumm | Knallfred | Bär mit Fliegermütze |
| Bollwerk | Burghart | Ritter mit Schild |
| Stachel | Kaktor | Kaktus mit Hut |
| Hein | Hinnerk | alter Fischer mit Angel |
| Buddel | Maulwin | Maulwurf mit Grubenlampe |
| Kiwi | Kiwilma | Vogel mit Kiwi-Hut |
| Buh | Buhnifaz | Gespenst mit Laterne |
| Kasimir | Kartomir | Zauberer mit Karten |
| Plopp | Blubbert | verrückter Chemiker |

## So ist es gebaut
- Eine Figur ist eine Liste einfacher Formen im Raum (Kugeln, Röhren, Glocken, Kästen). Sie wird schräg von oben gesehen, nach Tiefe sortiert und in 2D gezeichnet. Keine Bilder, keine Modell-Dateien (`figures.js`, gut 100 KB).
- Beine laufen dorthin, wohin die Figur geht, der Oberkörper zielt. Dazu: Angriff, Treffer, Jubel, Trauer, besiegt.
- Trefferfläche und Werte sind gleich geblieben. Es ist nur das Aussehen neu, niemand ist stärker geworden.
- Im Code heißen die Figuren wie früher, sonst passten alte Spielstände nicht mehr.

## Ur-Look
- Skin Nummer 7, für alle 22 auf einmal, auch für später freigeschaltete. Er wird vom alten Code gezeichnet, Prüfsummen passen auf, dass er so bleibt.
- Verschenkt beim Start bis einschließlich 3.1.2027, danach nie wieder. Wer vorher gespielt und nur nicht aktualisiert hat, bekommt ihn trotzdem.

## Was ich dabei gelernt habe
- **Erst messen, dann veröffentlichen.** Die erste Fassung sah gut aus, war auf langsamen Geräten aber nur halb so schnell. Schuld war das Malen, nicht das Rechnen.
- Was geholfen hat: jede Figur auf ein kleines Zwischenbild malen und nur 12- bis 30-mal je Sekunde erneuern, Ränder durch Füllen statt Nachziehen, Licht und Schatten in einem Zug, was nicht im Bild ist gar nicht zeichnen.
- **Teufelskreis vermeiden:** Regeln wie „nach 50 ms neu malen“ machen ein langsames Gerät noch langsamer. Besser ein festes Zeitbudget: höchstens ein Fünftel der Zeit eines Bildes.
- Halb durchsichtige Figuren (im Busch) erst ganz malen und dann auf einmal durchscheinen lassen, sonst sieht man die Teile übereinander.

## Offen
- Auf echten Handys nie gemessen.
- Boss, Kiesel, Übungspuppe und Huhn haben noch die alte Zeichnung.

Siehe auch: [[2026-12-31 Arena Clash v5.0 – 3D-Welt]]
