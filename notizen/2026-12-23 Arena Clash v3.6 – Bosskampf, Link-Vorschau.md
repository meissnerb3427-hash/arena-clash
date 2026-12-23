---
datum: 2026-12-23
projekt: Arena Clash
version: 3.6.0
tags: [arena-clash, spieleentwicklung, spieldesign, boss, mehrspieler, balance]
---

# Arena Clash v3.6 – Bosskampf, Link-Vorschau

Live als Version 3.6.0 (Offline-Cache `ac2-v14`). Die Android-App (APK) baut GitHub automatisch neu.

Baut auf: [[2026-12-23 Arena Clash v3.5 – Trainingsplatz, Balance, Torwart]]

> Wichtig beim Spielen mit Freunden: Alle brauchen Version 3.6. Mit einer älteren Fassung kommt man nicht in den Raum, das Spiel erklärt das dann. Im Browser hilft Neuladen, bei der Android-App die neue APK.

## Was neu ist

### Bosskampf: alle zusammen gegen König Groll
- Ein wandelnder Felsen mit Kristallkrone. Allein mit zwei Bots oder mit bis zu fünf Freunden.
- **Angriffe:** Stampfer (Kreis), Ansturm (Streifen), Steinhagel (viele Kreise), Kristallring (Splitter in alle Richtungen) und Kiesel, kleine Helfer. Jeder Angriff ist vorher am Boden zu sehen.
- **Schwachstelle:** Rennt er gegen eine Mauer, ist er betäubt und nimmt 35 % mehr Schaden. Die Mauer ist danach kaputt.
- **Drei Phasen:** Bei 66 % und 33 % Leben wird er wütend und bekommt neue Angriffe.
- **Retten:** Wer besiegt ist, kommt nach 2 Sekunden zurück, wenn sich ein Mitspieler in den grünen Kreis stellt, sonst nach 10 Sekunden.
- **Belohnung:** Trophäen je nach Stufe, einmal 40 Münzen für jede neu geschaffte Stufe, und auch bei einer Niederlage Münzen für den Schaden am Boss. Ab dem 25. Dezember ist er auch als Tagesaufgabe dabei.

### Kleinere Verbesserungen
- Wer den Einladungslink per WhatsApp & Co. verschickt, bekommt jetzt ein Vorschaubild mit den Figuren.
- Anzeigen am Rand halten in allen Modi Abstand zum Kameraloch.
- Die Modus-Auswahl passt auf allen getesteten Bildschirmen ohne Scrollen.

## Was die Messungen gezeigt haben

Ein durchschnittlicher Mensch (simuliert) mit zwei Bots, 60 Runden je Stufe (`node tools/boss.cjs 60`):

| Stufe | Siege | Dauer bis zum Sieg |
|---|---|---|
| 1 | 100 % | 48 s |
| 3 | 97 % | 69 s |
| 4 | 95 % | 75 s |
| 5 | 73 % | 87 s |
| 7 | 47 % | 104 s |
| 10 | 25 % | 115 s |

- Drei Menschen zusammen: 98 % auf Stufe 4, 75 % auf Stufe 5, 38 % auf Stufe 7, 5 % auf Stufe 10. Der Messfehler liegt bei bis zu ±6 %.
- Selbst gespielt am PC und auf drei nachgestellten Handys, auch als Gast mit schlechter Leitung und auf einem vierfach gebremsten Handy.
- **Fairness im Netz:** Ohne Vorausberechnung bekam der Gast Treffer, obwohl er auf seinem Bildschirm schon weg war. Mit ihr waren es 0 von etwa 50 Treffern, auch bei schlechter Leitung.

## Gelernt
- Einen Boss bauen heißt zuerst ankündigen, dann zuschlagen. Ein Test rechnet nach, ob auch der langsamste Brawler auf Stufe 10 aus jeder Fläche herauskommt. Er fand sofort einen Fehler: Der Ansturm ließ 0,64 s, nötig waren 0,71 s.
- Mit vielen Spielern hebt man sich ständig gegenseitig auf. Mehr Leben für den Boss allein reicht nicht, ab dem vierten Spieler dauert Retten deshalb länger, und er greift öfter an.
- Ein Test, der eine absichtlich kaputte Fassung nicht bemerkt, taugt nichts. Bei neuen Prüfungen immer die Gegenprobe machen.
- Was am Handy klein ist, muss man auf echten Bildgrößen ansehen: Die Boss-Leiste lag erst über dem Emote-Knopf.

## Noch offen
- Mit echten Freunden über das Internet ausprobieren. Hier getestet ist nur die Verbindung zwischen zwei Browserfenstern.
- Ideen: zweiter Boss, eigene Statistik und Ränge je Brawler, Weltauswahl im Raum, „weniger Blitzen“ als Einstellung.
