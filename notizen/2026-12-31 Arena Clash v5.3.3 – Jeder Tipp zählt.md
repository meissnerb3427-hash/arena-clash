---
tags: [spiel, arena-clash, bedienung, handy, fehler, technik]
erstellt: 2026-12-31
---
# Arena Clash 5.3.3: Jeder Tipp zählt

Eine kleine Fassung mit zwei Verbesserungen. Beide sind mir aufgefallen, weil etwas anderes nicht so lief wie erwartet.

## Was neu ist
1. **Knöpfe reagieren auch auf einen langen Druck.** Die Prüfung der Android-App blieb einmal hängen: Der Finger tippte auf „Neue Karte“, und nichts passierte. Das nachgestellte Handy war dabei besonders langsam, aus dem kurzen Tipp wurde sehr wahrscheinlich ein langer. (In jenem Lauf schrieb die Prüfung noch nicht mit, ganz sicher weiß ich es deshalb nicht.) Jetzt holt das Spiel den Klick nach, wenn das Handy keinen schickt, und zwar genau einmal.
2. **Hinter dem Punktestand steht nichts mehr, das stört.** War eine Figur weit oben, lagen Texte wie „SUPER!“, ihr Name und ihr Lebensbalken hinter der Anzeige oben in der Mitte. Beides war dann schlecht zu lesen. Jetzt verblassen sie vorher, und Sprechblasen rutschen darunter. Gesehen habe ich das erst auf einem Bild für den App Store.
3. **Weniger Geflacker, wenn sehr viel auf einmal kracht.** Mündungsfeuer und Blitzlinien beleuchten seit 5.0 auch den Boden der 3D-Welt. Einzelne tun das weiter mit voller Kraft. Kommen mehr als zehn in einer Sekunde, wird jedes schwächer. Das schützt Menschen, die auf Lichtblitze empfindlich reagieren. In normalen Runden sieht man keinen Unterschied, dort sind es höchstens neun.

## Wann nichts nachgeholt wird
- Der Finger ist vom Knopf gerutscht.
- Eine Liste rollt noch, und der Tipp soll sie nur anhalten.
- Inzwischen liegt ein Fenster über dem Knopf, oder er ist gesperrt.
- Links und Eingabefelder: Dort bedeutet ein langer Druck etwas anderes, zum Beispiel Einfügen.
- Knöpfe über dem Spielfeld lösen schon beim Berühren aus.

## Womit es bewiesen ist
Der Finger des nachgestellten Handys drückt eine Sekunde lang auf „Einstellungen“, und das Spiel schreibt mit, was ankommt:

| Handy | Was Android schickt | Was danach passiert |
|---|---|---|
| Android 14 | berührt, Menü gewünscht, losgelassen, **kein Klick** | Das Spiel holt ihn nach 91 ms nach |
| Android 17 | berührt, Menü gewünscht, losgelassen, **kein Klick** | nach 94 ms |
| Android 17, Fassung für Google Play | berührt, Menü gewünscht, losgelassen, **kein Klick** | nach 91 ms |
| iPhone (iOS 26.5) | berührt, losgelassen, Klick | nichts nötig, der Knopf löst trotzdem nur einmal aus |

- Auch von den kurzen Tipps in dieser Prüfung ging etwas verloren: Auf zwei der drei nachgestellten Handys blieb je einer ganz ohne Klick, und bei zwei bis vier kam er zu spät. Ohne die Änderung wäre es also bald wieder passiert. Kommt der Klick doch noch, schluckt ihn das Spiel, damit der Knopf nicht zweimal auslöst.
- Neun Fälle im Browser, jeder mit genau der richtigen Zahl an Auslösungen (`tests/touch.mjs`).
- Lichtblitze in einer absichtlich übertriebenen Szene in der Nachtwelt, acht Zufallsfolgen (erlaubt sind höchstens 25 % eines Felds):

| | vorher | jetzt |
|---|---|---|
| Nacht in 3D | 22 bis 26 % | 16 bis 20 % |
| Vulkan in 3D | bis 22 % | 15 bis 17 % |

- Alle sechs Modi auf drei Bildschirmen: Hinter der Anzeige ändert sich kein einziger Bildpunkt mehr, vorher waren es mehrere Tausend (`tests/smoke.mjs`).

## Was ich dabei gelernt habe
- **Eine Prüfung, die nur einmal durchfällt, zeigt manchmal ein echtes Problem.** Fünf von sechs Läufen waren in Ordnung. Einfach noch einmal starten hätte den Fehler verdeckt, und auf einem alten, langsamen Handy wäre er geblieben.
- **Prüfungen sollen mitschreiben, was wirklich ankam.** Ohne Mitschrift bleibt nur Raten. Jetzt steht nach jedem verfehlten Tipp im Protokoll, was der Finger ausgelöst hat.
- **Erst auf das Ziel warten, dann urteilen.** Die iPhone-Prüfung sah genau einmal nach, ob das Teilen-Menü offen ist. Es war offen, nur ein paar Sekunden später.
- **Nach einer Korrektur noch einmal hinsehen.** Meine erste Regel war zu streng: Sie ließ auch Lebensbalken verschwinden, die neben der kleinen Zeile unter dem Punktestand gut zu lesen waren. Die Prüfung war zufrieden, erst das Bild zeigte es. Jetzt prüft sie beides: Hinter der Anzeige steht nichts, daneben schon.
- **Eine Messung mit nur einer Zufallsfolge kann Glück haben.** Die Blitz-Prüfung lag seit 5.0 meistens knapp unter der Grenze, mit anderen Zufallszahlen aber darüber. Aufgefallen ist es erst, als der Rechner nebenbei viel zu tun hatte. Jetzt ist die Uhr in der Prüfung gestellt, und jede Szene läuft mit zwei Zufallsfolgen.
- **Die eigenen Werbebilder genau ansehen.** Beim Spielen fällt ein halb verdeckter Text kaum auf, auf einem ruhigen Bild sofort.

## Offen
- Auf echten Handys habe ich das nicht ausprobiert, nur auf nachgestellten.

Siehe auch: [[2026-12-31 Arena Clash v5.3.2 – Mit Freunden keine falschen Sprünge]], [[2026-12-31 Arena Clash v5.3.1 – Nie mehr ein stehendes Bild]]
