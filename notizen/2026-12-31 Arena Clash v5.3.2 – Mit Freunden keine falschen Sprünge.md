---
tags: [spiel, arena-clash, mehrspieler, fehler, technik]
erstellt: 2026-12-31
---
# Arena Clash 5.3.2: Mit Freunden keine falschen Sprünge

Sechs seltene Fehler im Spiel mit Freunden. Gefunden habe ich sie, weil ich die Prüfungen der nächsten Wochen schon heute laufen ließ: Jeden Tag kommen dort andere Runden dran. Der Gastgeber rechnet das Spiel, die anderen sehen es über die Leitung ein paar Hundertstel später. Alle sechs Fehler kamen aus dieser kleinen Verzögerung.

## Die Fehler
1. **Erschreckt, während man selbst springt.** Buhnifaz erschreckt eine Figur, und im selben Moment drückt der Spieler seinen Trick. Der Gastgeber hob den Trick auf und machte ihn erst nach dem Schreck, an einer ganz anderen Stelle. Danach wurde man bis zu neun Felder zurückgesetzt. Jetzt geht der Trick in diesem Moment einfach nicht und kostet nichts. Dasselbe gilt am Angelhaken von Hinnerk.
2. **Zackos Zurückspulen gleich nach einem Sprung.** Der Trick bringt ihn dorthin, wo er vor zwei Sekunden war. Lag genau dort ein Sprung, kannte der Gast schon die Stelle dahinter, der Gastgeber noch die davor. Zacko landete bis zu achtzehn Felder daneben. Jetzt nimmt der Gastgeber die Stelle, die der Spieler gesehen hat.
3. **Der Freund steht plötzlich still.** Kamen direkt nach einem Sprung zwei Aktionen an (Schuss und Trick), überholte die zweite die erste. Danach nahm der Gastgeber keine Bewegung mehr an, bis zur nächsten Aktion. Für alle anderen stand die Figur einige Sekunden lang herum. Jetzt stellt sich hinten an, wer später kommt.
4. **Zucken nach der Landung.** Meldungen aus der Luft kamen erst an, als die Figur beim Gastgeber schon gelandet war, und zogen sie für einen Augenblick wieder zurück. Jetzt gelten sie nicht mehr.
5. **Kurvige Geschosse waren woanders zu sehen.** Damit Ausweichen fair ist, zeigt der Gast jedes Geschoss dort, wo es beim Gastgeber gleich sein wird. Kiwilmas Bumerang, Kartomirs Karten, Buhnifaz’ Gespenster und Junkies Rauch rechnete er als gerade Linie, bis zu drei Felder daneben. Der Bumerang ruckelte dabei. Jetzt stimmt jede Geschoss-Art auf einen halben Punkt genau.
6. **Der Ansturm von König Groll flackerte.** Der Gast begann ihn ein paar Tausendstel zu früh, und der nächste Stand vom Gastgeber stellte ihn wieder zurück.

## Womit es bewiesen ist
- Jeder Fall ist jetzt Schritt für Schritt nachgestellt. Dieselben Prüfungen fallen bei der alten Fassung durch:

| Prüfung | 5.3.1 | 5.3.2 |
|---|---|---|
| Erschreckt oder am Haken | 130 von 260 falsch | alles richtig |
| Zurückspulen nach einem Sprung | 43 von 321 falsch | alles richtig |
| Zwei Aktionen gleich nach der Landung | 66 von 198 falsch | alles richtig |
| Landen, ohne zu zucken | 21 von 128 falsch | alles richtig |
| Geschosse am richtigen Ort | 4 von 24 Arten falsch | alles richtig |

- Dazu 23 verschiedene Zufallstage mit ganzen Runden bei vier Leitungsqualitäten.
- Hat ein Freund noch 5.3.1, spielt ihr trotzdem zusammen. Dann bleibt ein Teil der alten Fehler, neue kommen keine dazu (`tests/misch.cjs`).

## Was ich dabei gelernt habe
- **Wenn zwei Geräte sich uneinig sind, darf keins davon etwas aufheben und später nachholen.** Bis dahin passt es nicht mehr. Besser gleich ablehnen und nichts dafür berechnen.
- **Eine Warteschlange muss eine bleiben.** Sobald etwas wartet, wartet auch alles, was danach kommt.
- **„Vor zwei Sekunden“ ist auf zwei Geräten nicht derselbe Moment.** Wer in die Vergangenheit schaut, braucht etwas Spielraum.
- **Wer vorausrechnet, muss genauso rechnen wie das Original**, in denselben kleinen Schritten und mit denselben Formeln.
- **Prüfungen mit Zufall vorspulen.** Wer jeden Tag andere Runden prüft, sollte ab und zu die nächsten Wochen vorweg laufen lassen. Sonst fällt eines Morgens das tägliche Update durch, und niemand weiß, warum.
- **Eine Prüfung, die nur selten durchfällt, hat trotzdem einen Grund.** Die Turnier-Prüfung drückte manchmal auf einen Knopf, über dem schon das Fenster „Rang aufgestiegen“ lag. Im Spiel ist das richtig so. Erst als ich genau das absichtlich herbeigeführt habe, war sicher, dass die Prüfung schuld war und nicht das Spiel.
- **Eine neue Prüfung immer erst an der alten Fassung ausprobieren.** Zwei meiner Prüfungen haben zuerst das Falsche gemessen. Aufgefallen ist es nur, weil sie dort hätten durchfallen müssen.

## Offen
- Zwischen zwei echten Handys über zwei echte Netze habe ich das nie ausprobiert.

Siehe auch: [[2026-12-31 Arena Clash v5.2 – Freundesliste, Einladungen, Lobby]], [[2026-12-31 Arena Clash v5.3 – Turnier im Raum]]
