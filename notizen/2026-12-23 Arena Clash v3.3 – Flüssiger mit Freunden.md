---
datum: 2026-12-23
projekt: Arena Clash
version: 3.3.0
tags: [arena-clash, spieleentwicklung, mehrspieler, netzwerk, handy]
---

# Arena Clash v3.3 – Flüssiger mit Freunden

Live als Version 3.3.0 (Offline-Cache `ac2-v11`). Die Android-App (APK) baut GitHub automatisch neu.

**Wichtig:** Alle müssen die neue Version haben. Wer noch die alte offen hat, bekommt beim Beitreten einen Hinweis und lädt die Seite einmal neu.

Baut auf: [[2026-12-22 Arena Clash v3.2 – Musik, Emotes, Zonenkampf]]

## Was besser ist

### Es fühlt sich direkter an
- **Eigene Schüsse und Supers** erscheinen sofort. Vorher sah man sie als Gast erst nach der Antwort des Gastgebers.
- **Mitspieler und Bots** bewegen sich gleichmäßig statt zu zucken.
- **Treffen klappt auch über das Handynetz.** Der Gastgeber gibt den Kugeln der Gäste so viel Vorsprung, wie die Leitung verschluckt.
- **Ausweichen ist fair:** Was auf dem Bildschirm an dir vorbeifliegt, trifft dich auch beim Gastgeber nicht.

### Es bricht nicht mehr so leicht ab
- Verbindung kurz weg oder Seite neu geladen? Das Spiel verbindet sich selbst und du bekommst **deine Figur zurück**. So lange spielt ein Bot für dich (💤 am Namen).
- Freunde können **mitten in der Runde** dazukommen. Sie übernehmen einen Bot.
- Wechselt der Gastgeber kurz die App oder den Tab, läuft das Spiel für die anderen weiter.
- **Einladung verschickt:** Während du in WhatsApp bist, schläft das Spiel auf dem Handy. Dein Freund bekam dann „Raum nicht gefunden“. Jetzt klopft sein Spiel bis zu 2 Minuten weiter an.
- Lädt das Handy des Gastgebers die Seite neu, bleibt der Raum mit demselben Code bestehen.

### Kleine Fehler, beim Testen gefunden
- Auf dem Handy quer war der Hinweistext der Freunde-Seite nicht zu sehen (er lag unter dem Bildschirmrand). Er steht jetzt oben.
- Auf kleinen Handys war das Feld für den Raum-Code zu schmal.
- Im Ergebnis verdeckte die Figur den Namen des Modus.

## Gemessen

Trefferquote eines Gastes, der auf einen laufenden Gegner zielt (Nova: eine schnelle Kugel über weite Strecke, Frost: langsamere Kugel):

| Leitung | Nova ohne Ausgleich | Nova jetzt | Frost ohne Ausgleich | Frost jetzt |
|---|---|---|---|---|
| perfekt | 77 % | 77 % | 80 % | 83 % |
| WLAN | 77 % | 82 % | 80 % | 83 % |
| Handynetz | 17 % | 81 % | 77 % | 84 % |
| sehr schlecht | 14 % | 19 % | 25 % | 64 % |

Zucken der anderen Figuren im echten Browser (kleiner ist besser): WLAN 213 → 59, Handynetz 595 → 56. Der Preis dafür ist, dass man die anderen etwa 25 bis 45 ms später sieht.

Eine sehr schlechte Leitung (über 250 ms) bleibt schwierig. Da hilft nur besseres Netz.

## Grenzen
- Getestet ist die echte Verbindungstechnik (WebRTC), aber auf einem Rechner mit nachgestellter schlechter Leitung. Zwischen zwei echten Handys konnte Claude nicht testen.
- In manchen Netzen (Firma, Schule, einzelne Mobilfunknetze) klappt die Direktverbindung nicht. Dafür bräuchte es einen eigenen Vermittlungsserver.

## Neue Testwerkzeuge
- `npm run net`: 25 Prüfungen mit echter Verbindung, ohne Internet.
- `node tests/lag.cjs`: vergleicht Gast und Gastgeber bei vier Leitungsqualitäten.
- `GAST=60,50,2 node tests/playtest.mjs …`: Claude spielt eine ganze Runde als Gast mit schlechter Leitung.

## Als Nächstes
- Trainingsplatz und kurzer Einstieg für neue Spieler
- Tagesaufgaben, Münzen und Skins
- Balance aller 16 Brawler nachmessen
