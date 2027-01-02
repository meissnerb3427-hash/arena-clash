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
Wie lange Grolls Gesicht hinter seiner Leiste steckte, je Bildschirm über vier Runden mit denselben Startwerten:

| Bildschirm | 5.3.3 | 5.4.0 | 5.4.1 |
|---|---|---|---|
| kleines Handy quer (568 × 320) | 20,8 % | 6,7 % | 3,1 % |
| Handy quer (750 × 342) | 15,8 % | 5,5 % | 3,8 % |
| kleiner PC (1000 × 560) | 5,7 % | 2,5 % | 0,5 % |

Der Rest sind Momente, in denen er sehr weit weg ist, dann ist er auch nicht gefährlich.

- Der neue Boss kostet beim Malen mehr: im Testbrowser 4,2 statt 1,2 Tausendstelsekunden je Bild. Es gibt ihn nur einmal, und er wird höchstens 30-mal je Sekunde neu gemalt. In zwei ganzen Runden blieb das Spiel bei 50 bis 52 Bildern je Sekunde.
- Der Ur-Look ist unverändert, auch das Huhn dazu: Bild für Bild gleich wie in Version 5.0 (Prüfsumme).

## Was ich dabei gelernt habe
- **Ein Kommentar am Zeilenende verschluckt alles dahinter.** Beim Umbau für 5.0 rutschten zwei Zeilen zusammen, und der Befehl für die grüne Farbe stand plötzlich im Kommentar. Kein Fehler, keine Meldung, es fehlte einfach.
- **Die einfache Grafik mitprüfen.** Seit 5.0 habe ich fast nur die 3D-Welt angesehen. Viele Handys spielen aber mit der einfachen. Jetzt gibt es dafür eine feste Prüfung.
- **Eine Prüfung muss auch durchfallen können.** Die neue Kamera-Prüfung habe ich mit der alten Kamera gegengerechnet: Dort fällt sie auf allen Handys im Querformat durch. Beim ersten Versuch prüfte sie aus Versehen an der falschen Stelle vorbei.
- **Maße messen statt schätzen.** Die Fäuste des Bosses ragen weiter hinaus, als ich dachte. Gemessen an den echten Bildpunkten passte es dann.

- **Nach dem Veröffentlichen die echte Seite öffnen und spielen.** So fiel auf, was die Prüfungen nicht gesehen hatten (siehe Nachtrag).

## Nachtrag 5.4.1
- Ganz am Anfang der Runde, wenn Groll noch am weitesten weg ist, stand er auf Handys im Querformat doch wieder hinter der Leiste. Die Prüfung hatte nur mittlere Abstände nachgestellt. Die Kamera geht jetzt höher, wenn er weit weg ist, und die Prüfung misst auch den Anfang.
- Tipps mit zwei Zeilen verdeckten auf kleinen Handys die eigene Figur. Die Kamera kennt jetzt die echte Höhe des Textes.
- Die Hilfe zur Steuerung in der allerersten Runde ist kürzer und passt auf den meisten Handys in eine Zeile.
- Eine Prüfung schlug dabei einmal falschen Alarm: Sie verglich zwei Bilder, und dazwischen bewegte sich die Karte selbst. Jetzt steht für den Vergleich die Uhr still, seitdem ist die Abweichung überall genau null.

## Nachtrag 5.4.3 (Morgen-Update vom 2. Januar)
**König Groll bleibt jetzt ganz im Bild.** Stand er am rechten Kartenrand, lag er auf kleinen Handys unter dem Super- oder Trick-Knopf, und hochkant war er oft am Rand abgeschnitten. Die Kamera rückt jetzt auch zur Seite nach und geht höher, wenn er weit weg ist. Gemessen über ganze Runden:

| | 5.4.2 | 5.4.3 |
|---|---|---|
| kleines Handy quer: unter den Knöpfen | 5,5 % der Zeit | höchstens 0,5 % |
| Handy hochkant: am Rand abgeschnitten | 35 bis 37 % | 9 bis 12 % |

Der Rest hochkant sind Momente, in denen er sehr weit weg ist. Passt nicht beides ins Bild, geht die eigene Figur vor.

**Die Abschussliste oben rechts tritt zurück.** Auf Handys kommen Gegner oft genau dort ins Bild, wo steht, wer wen besiegt hat. Beides übereinander konnte man nicht lesen. Steht jetzt jemand hinter einer Zeile, wird sie durchsichtig. Wer sich im Busch versteckt, wird dadurch nicht verraten.

**Kleinigkeiten:**
- Große Zahlen im Ergebnis haben überall einen Tausenderpunkt (94.100), vorher nur beim Boss.
- „in 1:17“ wird nicht mehr mitten durchgebrochen.
- Kann sich die alte App auf Android 17 nicht verbinden, kommt das Band „Neue App laden“ wieder, auch wenn man es vorher weggedrückt hat.

**Selbst gespielt** (alle drei ohne Fehler): Bosskampf mit Blubbert auf einem kleinen Handy quer, Kopfgeldjagd mit Kartomir hochkant, Zonenkampf mit Kiwilma am PC.

**iPhone-Prüfung:** Die Macs bei GitHub waren in dieser Nacht völlig überlastet, und dabei fiel dreimal etwas aus, das nichts mit dem Spiel zu tun hat:
- Das nachgestellte iPhone brach eine Berührung selbst ab, eine Tausendstelsekunde nach dem Aufsetzen.
- Eine Berührung kam in der App gar nicht erst an.
- Apples Werkzeug zum Tippen stürzte beim Drehen des iPads ab.

Die Prüfung erkennt diese drei Fälle jetzt und versucht es noch einmal. Kommt die Berührung an und das Spiel macht nichts daraus, fällt sie weiterhin durch.

## iPhone: Einladungslink
Am 31. Dezember kam ein Einladungslink auf dem nachgestellten iPhone einmal nicht an, obwohl die App lief. Seit heute schreibt die Prüfung mit, welchen Weg der Link nimmt, und das erklärt es ziemlich sicher:
- iOS übergab den Link auf dem überlasteten Rechner erst nach 25,6 Sekunden an die App. Danach war er nach 0,1 Sekunden im Spiel. Die Prüfung wartete nur 30 Sekunden. Jetzt wartet sie zwei Minuten.
- Zur Sicherheit fragt das Spiel beim Zurückkommen zusätzlich selbst nach dem Code.
- Mit 5.4.0 waren die Teile Start, Teilen und 3D-Grafik auf dem nachgestellten iPhone grün.

## Offen
- **Als Nächstes:** Am PC liegen Name und Leben einer Figur ganz rechts oben hinter der kleinen Karte.
- Auf echten Handys und echten Grafikkarten habe ich das nicht ausprobiert, nur auf nachgestellten.
- Ideen für später: ein zweiter Boss, Gamepad, Karten-Links direkt in der App öffnen.
- Google Play und App Store warten auf die Konten, siehe [[2026-12-31 Arena Clash in die Stores – Google Play und App Store]].

Siehe auch: [[2026-12-31 Arena Clash v5.1 – Eigene Körper, Namen, Ur-Look]], [[2026-12-23 Arena Clash v3.6 – Bosskampf, Link-Vorschau]], [[2026-12-31 Arena Clash v5.3.3 – Jeder Tipp zählt]]
