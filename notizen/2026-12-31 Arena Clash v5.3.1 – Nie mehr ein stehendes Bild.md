---
tags: [spiel, arena-clash, iphone, fehler, technik]
erstellt: 2026-12-31
---
# Arena Clash 5.3.1: Nie mehr ein stehendes Bild

Beim Prüfen der iPhone-App im Simulator blieb das Spiel mit leerem Bildschirm stehen. Nur zwei Knöpfe waren noch da. Der Fehler steckte im Spiel, nicht im Simulator.

## Was passiert ist
- Wird der Speicher knapp oder lag das Spiel lange im Hintergrund, startet das Handy manchmal den Teil des Browsers neu, der zeichnet. Vor allem das iPhone macht das.
- Danach sind alle fertig gemalten Bilder leer: Mauern, Büsche, Figuren, Minikarte, die Bilder in den Menüs. Einige Zeichenbefehle schlagen eine Weile fehl.
- Das Spiel bestellte sein nächstes Bild erst ganz am Ende des aktuellen. Ging mittendrin etwas schief, kam nie wieder eins.

## Was jetzt anders ist
- **Das nächste Bild wird zuerst bestellt.** Geht eins verloren, merkt man das kaum.
- **Leere Bilder fallen auf.** Das Spiel sieht alle fünf Sekunden auf einer eigenen weißen Fläche nach. Ist sie leer, malt es alles neu, auch mitten in der Runde.
- **Hören die Fehler nicht auf,** schaltet es die 3D-Welt ab. Hilft auch das nicht, lädt es sich nach sechs Sekunden neu, höchstens alle zehn Minuten.

## Was ich dabei gelernt habe
- **Ein einziger Fehler darf nie alles anhalten.** In einer Schleife, die sich selbst weiterträgt, gehört das Weitertragen an den Anfang.
- **Vorgemalte Bilder können verschwinden.** Wer sich etwas merkt, muss auch wissen, wie er es wieder vergisst. Dafür gibt es jetzt eine gemeinsame Stelle.
- Wer eine Fläche immer wieder ausliest, bekommt vom Browser dafür eine Sorte, die den Neustart übersteht. Die Probe hätte dann nie etwas gemerkt. Deshalb wird jede Probefläche nur einmal gelesen.
- Der Simulator bei GitHub ist langsam und wackelig, hat aber einen echten Fehler gefunden, den hier am Rechner niemand gesehen hätte.

## Offen
- Auf einem echten iPhone nie ausprobiert.

Siehe auch: [[2026-12-31 Arena Clash in die Stores – Google Play und App Store]], [[2026-12-31 Arena Clash v5.0 – 3D-Welt]]
