---
tags: [spiel, arena-clash, google-play, veröffentlichen, plan, technik]
erstellt: 2027-01-02
---
# Arena Clash: Start bei Google Play

Der Startschuss ist gefallen. Hier steht, wer was macht, in welcher Reihenfolge, und was ich dabei gefunden habe.

**Stand 2. Januar 2027:** Das Entwicklerkonto ist eröffnet. Als Nächstes: Ausweis, Adresse und Handy von Google bestätigen lassen, App anlegen, Testpersonen sammeln.

## Der Weg in einem Bild
1. **Konto eröffnen** (ein paar Tage, weil Google Ausweis und Adresse prüft)
2. **gleichzeitig Testpersonen sammeln** (mindestens 12, besser 15)
3. App anlegen, Fragen beantworten, Seite im Store füllen (gut eine Stunde, alles zum Kopieren vorbereitet)
4. interner Test auf dem eigenen Handy (ein paar Stunden)
5. geschlossener Test mit 12 Leuten, **14 Tage am Stück**
6. Produktionszugriff beantragen (meist bis zu einer Woche), dann veröffentlichen

Zusammen etwa vier Wochen. Die 14 Tage sind der längste Teil, deshalb sammelt man die Leute am besten schon am ersten Tag.

## Wer macht was
| Nur der Nutzer (unter 18: ein Elternteil) | Claude |
|---|---|
| Konto eröffnen, 25 US-Dollar bezahlen, Ausweis und Adressnachweis | App-Datei, Bilder, Texte, Antworten für alle Fragebögen |
| Entscheiden: gewerblich oder nicht | Anleitung und Checkliste mit fertigen Texten |
| Auf „Einreichen“ klicken | Was die Testpersonen stört, nachbessern |

## Was ich über das Konto gelernt habe
- **Prepaid-Karten nimmt Google nicht.** Visa, Mastercard und American Express gehen.
- Name und Adresse im Zahlungsprofil müssen genau zu Ausweis und Adressnachweis passen (höchstens 90 Tage alt), sonst lehnt Google ab, und die Gebühr ist weg.
- Öffentlich zu sehen sind später: richtiger Name, Land und eine E-Mail-Adresse. Deshalb lohnt sich ein eigenes Google-Konto nur für das Spiel.
- Google will ein echtes Android-Handy sehen (App „Google Play Console“).
- Jedes Konto muss sagen, ob es gewerblich ist.

## Was ich über den Test gelernt habe
- Nur der **geschlossene** Test zählt, nicht der interne und nicht der offene.
- Die Leute müssen über den Testlink aus dem Play Store installieren. Die Datei, die man sonst verschickt, zählt nicht.
- Wer aussteigt und wiederkommt, fängt mit den 14 Tagen von vorn an.
- Am Ende fragt Google, was die Leute gesagt haben und was danach besser wurde. Also mit Datum mitschreiben.

## Was ich über den Paketnamen gelernt habe
Jede Android-App hat einen Namen für den Computer, unsere heißt `de.meiss.arenaclash`. Google merkt sich seit 2026, wem welcher Name gehört.
- Unser Name ist schon durch die APK in Gebrauch, die an Freunde ging. Laut Google darf man ihn trotzdem bei Google Play benutzen.
- Es kann sein, dass Google einen Nachweis sehen will. Dann braucht es eine kleine App, die mit demselben Schlüssel unterschrieben ist wie die APK für die Freunde. Der Schlüssel liegt im privaten Entwurf „Signatur“, die App dafür kann GitHub bauen.
- Mit dem Konto bei Google Play kann man auch die APK für die Freunde anmelden. Ohne Anmeldung lässt sie sich ab der weltweiten Einführung (2027) nur noch über Umwege installieren.

**Versionshinweise** dürfen höchstens 500 Zeichen lang sein und stehen zwischen zwei Zeilen `<de-DE>` und `</de-DE>`. Ein fertiger Text steht in der Anleitung (`tools/laden/ANLEITUNG.md`, Schritt 6).

## Gefunden beim Vorbereiten: Android 17 sperrt das eigene WLAN (behoben in 5.4.2)
**Problem:** Seit Android 17 darf eine App nicht mehr einfach so mit anderen Geräten im eigenen WLAN reden. Das gilt für Apps, die für Android 17 gemacht sind und keine Erlaubnis dafür haben. Unsere App war aus Versehen für Android 17 gemacht. Zwei Freunde auf demselben Sofa hätten sich also oft nicht gefunden.

**Gemessen** mit einem nachgestellten Android-17-Handy, das sich mit einem zweiten Gerät im selben WLAN verbinden soll:

| App | gemacht für | Ergebnis |
|---|---|---|
| bisherige 5.4.1 | Android 17 | 25 Sekunden lang keine Verbindung |
| neue 5.4.2 | Android 16 | verbunden nach 0,05 Sekunden |

**Lösung:**
- Die App ist jetzt für Android 16 gemacht. Google Play nimmt das bis August 2027 an, auf Android 17 läuft sie trotzdem.
- Diese Einstellung steckt fest in der App-Datei, sie kommt nicht mit den täglichen Updates. Freunde mit Android 17 und der alten App sehen deshalb auf dem Startbildschirm **„Neue App laden“**. Einfach über die alte installieren, der Spielstand bleibt (im Emulator nachgeprüft).

**Gelernt:**
- Die Stufe stand zwar in der Datei mit den Einstellungen, aber niemand hat sie dort gelesen. Immer an der **fertigen** App nachsehen, nicht an der Einstellung.
- Meine erste Prüfung war grün und hat trotzdem nichts bewiesen: Das zweite Gerät lag für das nachgestellte Handy gar nicht im eigenen WLAN. Eine Prüfung zählt erst, wenn sie beim alten, kaputten Stand auch wirklich durchfällt.

**Und im Browser?** Chrome plant dieselbe Sperre für Internetseiten. Nachgemessen: In der aktuellen Fassung (158) ist sie eingebaut, aber ausgeschaltet. Schaltet Chrome sie ein, muss jeder einmal auf „Zulassen“ tippen, sonst klappt das Spielen mit Freunden im selben WLAN nicht. Dann soll das Spiel das erklären.

## Was 2027 dazukommt
- **April 2027:** Spiele brauchen mindestens drei Bilder für Falt-Handys (1:1, 4:3 und 10:16). Sie liegen schon in der ZIP.
- **August 2027:** Neue Fassungen müssen für Android 17 gemacht sein. Dann braucht das Spiel die Erlaubnis für das eigene WLAN, fragt beim Öffnen von *Mit Freunden* danach, und sie muss bei Google begründet werden. Außerdem müssen Spiele auf Falt-Handys beim Auf- und Zuklappen sauber weiterlaufen.

Quellen: [Paketnamen bei Google Play](https://developer.android.com/developer-verification/guides/google-play-console), [Fragen zur Anmeldung von Entwicklern](https://developer.android.com/developer-verification/guides/faq), [Version vorbereiten und Versionshinweise](https://support.google.com/googleplay/android-developer/answer/9859348?hl=de)

Siehe auch: [[2026-12-31 Arena Clash in die Stores – Google Play und App Store]]
