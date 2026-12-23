---
datum: 2026-12-23
projekt: Arena Clash
version: 3.10.0
tags: [arena-clash, spieleentwicklung, barrierefreiheit, silvester]
---

# Arena Clash v3.10 – Silvester, sanfte Lichtblitze

Live als Version 3.10.0 (Offline-Cache `ac2-v18`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.9 – Jede Welt spielt sich anders]]

## Was neu ist

### Silvester (31. Dezember bis 2. Januar)
- Auf dem Startbildschirm läuft die Zeit bis Mitternacht herunter. Dann steigt ein großes Feuerwerk auf, mit der neuen Jahreszahl am Himmel, und die Figur jubelt.
- Auch im Raum, in den anderen Menüs und mitten in der Runde zählen die letzten zehn Sekunden mit. Um Mitternacht steht dort „Frohes neues Jahr!“, und das Feuerwerk läuft 14 Sekunden über allem.
- Tippt man auf den freien Himmel, startet dort eine eigene Rakete (Kugel, Ring, Stern oder Herz).
- Ein zweites Geschenk: Partyhüte für alle 16 Brawler und 100 Münzen. Nach dem 2. Januar tragen alle wieder, was sie vorher aufhatten. Die Hüte gehören einem weiter.
- Nach einem Sieg gibt es Feuerwerk hinter dem Ergebnis. Den Rest des Jahres fällt dort Konfetti.

Vorher ansehen: `?season=silvester` an die Adresse hängen.

### Lichtblitze: Normal oder Sanft
- Neue Einstellung für alle, die Blitzen schlecht vertragen. *Sanft* dämpft Treffer, Blitze, Ringe, Funken und den roten Rand.
- Wer im Handy oder PC „Bewegung reduzieren“ eingeschaltet hat, bekommt *Sanft* von Anfang an, und das Feuerwerk bleibt aus.
- Auch *Normal* blitzt jetzt weniger. Eine anerkannte Regel (WCAG 2.3.1) sagt: Große helle Flächen dürfen höchstens dreimal je Sekunde blitzen.

Gemessen in einer absichtlich übertriebenen Szene, in der es ununterbrochen kracht. Die Zahl sagt, welcher Teil eines großen Bildausschnitts öfter als dreimal je Sekunde blitzt. Erlaubt sind 25 %:

| Welt | vorher | Normal | Sanft |
|---|---|---|---|
| Vulkan | 30 % | 22 % | 11 % |
| Nacht | 35 % | 24 % | 11 % |

### Fehler behoben
- Nach dem Kauf eines Skins konnte eine Figur endlos weiterjubeln.
- „Fortschritt löschen“ ließ die Farben für Farbenblinde und die Toneinstellung heimlich an, obwohl die Einstellungen etwas anderes zeigten.
- Auf kleinen Handys lag der getragene Skin außerhalb des sichtbaren Teils der Reihe. Jetzt rollt sie von selbst dorthin.
- Auf Handys im Querformat verdeckte das Geschenk den Text darunter.
- Meldungen verdecken in Fenstern nicht mehr den Knopf FERTIG und stehen auf Handys in einer Zeile.
- Bei 320 Pixeln Breite ragten in den Einstellungen Knöpfe über den Rand.

## Wie es geprüft wurde
- Vierzehn Testreihen, neu dabei `tests/flash.mjs` (misst die Lichtblitze). Der Skin-Test stellt die Uhr und erlebt Mitternacht im Menü, im Spiel und auf dem Startbildschirm.
- Alle neuen Seiten auf sieben bis neun Bildschirmgrößen angesehen.
- Das Feuerwerk über der Runde kostet etwa ein Sechstel der Rechenzeit des Spiels.

## Was ich gelernt habe
- **Blitzen lässt sich messen.** Beim Suchen half, einzelne Effekte abzuschalten: Kein einzelner war schuld, erst Zahlen, Ringe und Funken zusammen waren zu viel.
- **Zufall bei jedem Bild ist Flackern.** Die Blitzlinie von Volt sprang 60-mal je Sekunde. Zwei Sprünge reichen und sehen fast gleich aus.
- **Für den Moment entwerfen, in dem es passiert.** Um Mitternacht sitzen Freunde eher im Raum oder in einer Runde als auf dem Startbildschirm.
- **Uhren, die auf null springen,** ziehen alles mit, was sich eine Zeit davon gemerkt hat. Alles zusammen zurücksetzen.
- Tests, die Zeit vorspulen, werden schneller, wenn man das Zeichnen solange abschaltet.

## Ideen für später
- Spielmodus „Zufall“ (jede Runde ein anderer, auch mit Freunden), zweite Fähigkeit je Brawler (Gadgets), zweiter Boss, Bestenliste
