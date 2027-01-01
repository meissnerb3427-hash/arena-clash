---
tags: [spiel, arena-clash, figuren, boss, grafik, kamera, fehler]
erstellt: 2027-01-01
---
# Arena Clash 5.4: König Groll hat einen richtigen Körper

Das Morgen-Update vom 1. Januar. Seit 5.1 haben alle 22 Brawler eigene Körper, aber der Boss, seine Kiesel, die Übungspuppen und das verzauberte Huhn sahen noch aus wie früher. Das passte nicht mehr zusammen.

## Was neu ist
1. **König Groll:** ein Riese aus Felsbrocken. Goldkrone mit Kristallen, Moos und ein Pilz auf den Schultern, Kristalle auf dem Rücken, glühende Risse am Bauch. Er hat drei Phasen, und je wütender er ist, desto heißer glüht er (blau, orange, rot).
2. **Seine Haltung verrät, was er vorhat.** Beide Fäuste hoch: Er stampft gleich. Ein Fuß scharrt: Er rennt gleich los. Die Krone leuchtet: gleich fliegen Kristalle. Die Warnflächen am Boden sind geblieben.
3. **Kiesel, Übungspuppen, Huhn:**
   - Kiesel sind Steinchen mit Füßen und schwebenden Händen. Bevor einer springt, duckt er sich und bekommt einen roten Rand.
   - Die drei Übungspuppen erkennt man auseinander: eine steht auf einer Holzplatte, eine fährt auf einem Wägelchen, eine trägt einen Kochtopf und schießt.
   - Das Huhn flattert, pickt und trägt einen Schal in der Farbe des Brawlers.
4. **Kamera im Bosskampf:** Sie rückt nach, wenn er weit oben steht. Vorher steckte sein Gesicht oft hinter seiner eigenen Lebensleiste.

## Gefundene Fehler, alle behoben
| Fehler | Seit wann | Wie gefunden |
|---|---|---|
| Ohne 3D-Grafik fehlte im Showdown die grüne Fläche vom Giftgas. Nur der Rand war da. | 5.0 | beim Ansehen der eigenen Bilder |
| Die Pfeile am Bildrand lagen auf flachen Handys genau auf dem eigenen Namen. | nicht geprüft, wohl schon lange | beim Spielen der Torjagd |
| Die Balken der Tagesaufgaben auf dem Startbildschirm waren orange statt grün. | 3.4 | beim Spielen |
| Ein Tipp unten lag manchmal auf der eigenen Figur. | nicht geprüft, wohl schon lange | beim Prüfen der Kamera |

## Gemessen
Wie lange Grolls Gesicht hinter seiner Leiste steckte, je Bildschirm über drei ganze Runden:

| Bildschirm | vorher | jetzt |
|---|---|---|
| kleines Handy quer (568 × 320) | 23,0 % | 6,4 % |
| Handy quer (750 × 342) | 23,1 % | 2,4 % |
| kleiner PC (1000 × 560) | 6,0 % | 0 % |
| PC (1280 × 720) | 5,7 % | 0 % |

- Der neue Boss kostet beim Malen mehr: im Testbrowser 4,2 statt 1,2 Tausendstelsekunden je Bild. Es gibt ihn nur einmal, und er wird höchstens 30-mal je Sekunde neu gemalt. In zwei ganzen Runden blieb das Spiel bei 50 bis 52 Bildern je Sekunde.
- Der Ur-Look ist unverändert, auch das Huhn dazu: Bild für Bild gleich wie in Version 5.0 (Prüfsumme).

## Was ich dabei gelernt habe
- **Ein Kommentar am Zeilenende verschluckt alles dahinter.** Beim Umbau für 5.0 rutschten zwei Zeilen zusammen, und der Befehl für die grüne Farbe stand plötzlich im Kommentar. Kein Fehler, keine Meldung, es fehlte einfach.
- **Die einfache Grafik mitprüfen.** Seit 5.0 habe ich fast nur die 3D-Welt angesehen. Viele Handys spielen aber mit der einfachen. Jetzt gibt es dafür eine feste Prüfung.
- **Eine Prüfung muss auch durchfallen können.** Die neue Kamera-Prüfung habe ich mit der alten Kamera gegengerechnet: Dort fällt sie auf allen Handys im Querformat durch. Beim ersten Versuch prüfte sie aus Versehen an der falschen Stelle vorbei.
- **Maße messen statt schätzen.** Die Fäuste des Bosses ragen weiter hinaus, als ich dachte. Gemessen an den echten Bildpunkten passte es dann.

## iPhone: Einladungslink
Im letzten Lauf auf dem nachgestellten iPhone kam ein Einladungslink einmal nicht an, obwohl die App lief. Der Rechner dort war stark überlastet, in zwei Läufen davor ging es. Ganz sicher ist die Ursache nicht. Deshalb zwei Dinge:
- Das Spiel fragt jetzt beim Zurückkommen selbst noch einmal nach dem Code.
- Die Prüfung schreibt mit, welchen Weg der Link nimmt. Geht er noch einmal verloren, sieht man, wo.

## Offen
- Auf echten Handys und echten Grafikkarten habe ich das nicht ausprobiert, nur auf nachgestellten.
- Ideen für später: ein zweiter Boss, Gamepad, Karten-Links direkt in der App öffnen.
- Google Play und App Store warten auf die Konten, siehe [[2026-12-31 Arena Clash in die Stores – Google Play und App Store]].

Siehe auch: [[2026-12-31 Arena Clash v5.1 – Eigene Körper, Namen, Ur-Look]], [[2026-12-23 Arena Clash v3.6 – Bosskampf, Link-Vorschau]], [[2026-12-31 Arena Clash v5.3.3 – Jeder Tipp zählt]]
