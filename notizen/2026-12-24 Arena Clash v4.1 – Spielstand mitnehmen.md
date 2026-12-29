---
datum: 2026-12-24
projekt: Arena Clash
version: 4.1.0
tags: [arena-clash, spieleentwicklung, spielstand, handy-app, balance]
---

# Arena Clash v4.1 – Spielstand mitnehmen

Baut auf auf: [[2026-12-24 Arena Clash v4.0 – Level, Truhen, neue Brawler]], [[2026-12-23 Neue Version kommt nicht auf dem Handy an]]

## Warum
Der Fortschritt liegt nur auf dem Gerät. Seit v4.0 steckt viel darin (Level, Truhen, Brawler). Wer ein neues Handy bekommt oder vom Browser in die App wechselt, hätte alles verloren.

## So geht es für Spieler
1. Altes Gerät: *Einstellungen* › **Spielstand umziehen** › *Spielstand mitnehmen*. Es erscheint ein Code mit vier Zeichen, dazu ein Link.
2. Neues Gerät: derselbe Knopf, *Spielstand holen*, Code eintippen. Oder den Link öffnen.
3. Hat das neue Gerät schon einen eigenen Stand, zeigt eine kleine Tabelle „Dort / Hier / Danach“, was beim Zusammenlegen herauskommt.

Android-Browser: Ein Knopf bringt den Spielstand direkt in die App auf demselben Handy.

## Wichtige Entscheidungen
- **Umziehen statt kopieren.** Sonst könnte einer alle Brawler an alle Freunde verschenken. Das alte Gerät fängt danach neu an.
- **Kein eigener Server.** Die Übertragung läuft über dieselbe direkte Verbindung wie ein Raum mit Freunden.
- **Nichts geht verloren, nichts zählt doppelt.** Das neue Gerät speichert zuerst, liest nach und meldet sich dann. Erst danach fängt das alte neu an. Reißt die Leitung genau dazwischen, erkennt das Spiel beim zweiten Versuch, dass dieser Stand schon da ist.
- **Zusammenlegen:** Münzen, XP, Truhen und Statistik zählen zusammen, bei Trophäen und Leveln gilt der höhere Stand. Was das kleinere Level gekostet hat, kommt als XP und Münzen zurück.

## Außerdem neu
- **Karten der Brawler:** Pokal und Trophäen statt der Rolle. Die Rolle war auf Handys bei 7 bis 21 von 22 Karten abgeschnitten.
- **Tablets hochkant:** Liste oben, Details darunter. Vorher überlappten Knöpfe und Looks.
- **Zwei neue Tagesaufgaben:** *Besiege 5 Gegner in einer Runde* (zum ersten Mal am 4. Januar) und *Sammle 8 Schlüssel* (zum ersten Mal am 8. Januar). Neue Aufgaben beginnen immer erst ein paar Tage nach dem Update, damit sich die Aufgaben des laufenden Tages nicht mitten am Tag ändern und Freunde mit älterer Fassung dieselben haben.
- **Zwei Tabs:** Ist das Spiel zweimal offen, überschreibt der eine Tab nicht mehr den Fortschritt des anderen.
- **Android-App:** wird sofort still und macht Pause, wenn man sie verlässt (auf langsamen Handys dauerte das Sekunden).

## Balance: nachgemessen, nichts geändert
In v4.0 sah es so aus, als wäre Rex im Showdown zu stark und Volt zu schwach. Mit viel mehr Runden (1.200 im Showdown, 1.600 in den Team-Modi, Bots auf Stufe 7) bleibt davon wenig übrig:

| | Siege in Team-Modi | Platz im Showdown (3,5 ist die Mitte) |
|---|---|---|
| Bester | Volt 60 % | Flora 2,99 |
| Rex | 58 % | 3,06 |
| Schlechtester | Stachel 42 % | Volt 4,17 |

- Volt ist stark im Team und schwach allein. Mehr Leben oder ein stärkerer Blitz ändern daran fast nichts: Er stirbt oft in den ersten 35 Sekunden, wie alle mit wenig Leben (Brocken, Bumm, Nova). Das passt zu einem Assassinen, also bleibt er, wie er ist.
- Neu im Werkzeug: `WER=volt,rex node tools/balance.cjs 400` misst nur einzelne Brawler, mit einem Viertel der Runden genauso genau.
- **Zwei Lehren:** Unterschiede unter dem Messfehler nicht „reparieren“. Und beim Ausprobieren hatte ich eine Funktion so ersetzt, dass Rex' Geschützturm von der falschen Stelle schoss. Die Zahlen sahen glaubwürdig aus, waren aber falsch.

## Geprüft
- Alle 21 Testreihen ohne Fehler. `tests/umzug.mjs` (neu): hin und zurück, zusammenlegen, falscher Code, Leitung reißt im schlechtesten Moment, Speicher voll, zwei Tabs, alte Fassungen, Link, App-Knopf, zehn Bildschirme.
- `tests/progress.cjs`: 300 zufällige Paare zusammengelegt. Der Test findet auch jedes neue Feld im Spielstand, das beim Umzug vergessen würde.
- Nicht geprüft: zwei echte Handys.

## Gelernt: Warum die App-Prüfung tagelang rot war
Vor jeder Veröffentlichung spielt GitHub die Android-App auf einem nachgestellten Handy durch. Mit Android 14 blieb es bei v4.1 jedes Mal am Truhenfenster stehen.

- **Es sah aus wie ein Fehler im Spiel, war aber keiner.** Der Emulator selbst stürzte ab (sein Grafik-Thread schrieb gerade einen Speicherabzug, `do_coredump`).
- **So kam ich darauf:** fünf Versuchsreihen mit zusammen über 40 Varianten bei GitHub, immer nur eine Sache anders (Spiel 4.0 in App 4.1 und umgekehrt, andere Android-Versionen, andere Einstellungen). Alle brachen ab, auch das alte Spiel. Damit war das Spiel als Ursache raus.
- **Lösung:** Die Grafik rechnet jetzt „Mesa“ statt der eingebauten Software des Emulators. Zweimal neun Durchläufe ohne Absturz, und jeder ist auch noch schneller. Es fällt kein Prüfschritt weg.
- **Merksatz:** Wenn ein Test hängt, zuerst nachsehen, ob das Testgerät noch lebt, bevor man im Spiel sucht.

## Ideen für später
- Zweiter Boss, eigene Karten bauen, Spaßregeln für Runden mit Freunden, Liste der Freunde mit ihren Trophäen
