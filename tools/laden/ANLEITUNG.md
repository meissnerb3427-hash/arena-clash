# Arena Clash in die Stores bringen

Stand: 2. Januar 2027. Menüs bei Google und Apple heißen ab und zu anders. Dann hilft die Suche oben auf der Seite.

## Kurz gesagt

- **Fertig ist:** die App für beide Stores, Bilder, Texte, Datenschutz-Seite und die Antworten für alle Fragebögen.
- **Das kannst nur du:** Konten eröffnen, bezahlen, Ausweis zeigen, Verträge bestätigen, auf „Einreichen“ klicken.
- **Unter 18?** Dann muss ein Elternteil das Konto eröffnen. Google verlangt 18 Jahre, Apple die Volljährigkeit.
- **Kosten:** Google 25 US-Dollar einmal, Apple 99 US-Dollar jedes Jahr.
- **Mein Rat:** Fang mit Google Play an. Das ist billiger, und du brauchst keinen Mac und kein iPhone.
- **Zeit:** bei Google etwa vier Wochen, weil vorher 12 Leute 14 Tage lang testen müssen. Bei Apple geht es ohne diesen Test.

## Wo die Dateien liegen

Auf GitHub im Repository rechts auf **Releases**, dann der Entwurf **„Für die Stores“**. Den siehst nur du.

- `ArenaClash.aab`: die App für Google Play
- `ArenaClash-Stores.zip`: Bilder, Symbol, Texte zum Kopieren und diese Anleitung

Lass den Entwurf ein Entwurf. Den zweiten Entwurf **„Signatur“** nie löschen: Darin liegt der Schlüssel, ohne den keine Updates mehr gehen.

## Google Play

### Das solltest du bereitlegen
- ein Google-Konto, am besten ein neues nur für das Spiel: Die E-Mail-Adresse für Nutzer steht später öffentlich im Store
- eine Karte zum Bezahlen: Visa, Mastercard oder American Express. **Prepaid-Karten nimmt Google nicht**
- Personalausweis, Reisepass oder Führerschein
- einen Nachweis der Adresse, höchstens 90 Tage alt: zum Beispiel Kontoauszug, Strom- oder Internetrechnung
- ein Android-Handy und eine Telefonnummer

Macht es ein Elternteil, gehören Name, Karte und Ausweis alle zu dieser Person.

### 1. Konto eröffnen
1. [play.google.com/console](https://play.google.com/console) öffnen und anmelden, Kontotyp **Privat** wählen.
2. **Entwicklername** ausdenken, er steht im Store unter dem Spiel. Er muss nicht dein richtiger Name sein. Den richtigen Namen und das Land zeigt Google trotzdem an.
3. Beim **Zahlungsprofil** Name und Adresse genau so eintragen, wie sie im Ausweis und auf dem Nachweis stehen. Sonst lehnt Google sie ab, und die Gebühr gibt es nicht zurück.
4. E-Mail-Adressen und Telefonnummer mit dem Code bestätigen, 25 US-Dollar bezahlen.
5. Ausweis und Adressnachweis hochladen. Die Prüfung dauert ein paar Tage.
6. Die App **Google Play Console** auf dem Android-Handy installieren und damit zeigen, dass du ein echtes Gerät hast.

Irgendwann fragt Google nach dem **Gewerbetreibendenstatus**. Jedes Konto muss das beantworten, sonst kann Google Updates sperren. Für ein kostenloses Hobby-Spiel ohne Werbung und Käufe passt normalerweise „nicht gewerblich“. Entscheiden musst du das selbst, ich darf keine Rechtsberatung geben. Du kannst es später ändern.

### 2. Testpersonen sammeln, am besten sofort
Google schaltet das Spiel erst frei, wenn **mindestens 12 Leute 14 Tage am Stück** als Tester angemeldet waren. Das dauert am längsten, also fang gleich damit an. Nimm lieber 15, falls jemand aussteigt. Jeder braucht ein Android-Handy und ein Google-Konto. Nimm echte Freunde und Familie, keine bezahlten Testdienste.

Diese Nachricht kannst du verschicken:

> Hey! Ich bringe mein Spiel Arena Clash in den Play Store. Bevor Google es freischaltet, müssen mindestens 12 Leute es 14 Tage lang testen. Machst du mit? Es kostet nichts.
>
> Du brauchst nur ein Android-Handy. Schick mir bitte die E-Mail-Adresse, mit der du im Play Store angemeldet bist. Ich trage sie ein und schicke dir dann einen Link: antippen, „Tester werden“, Spiel installieren. Bitte 14 Tage lang nicht löschen und immer mal wieder eine Runde spielen. Wenn dich etwas stört, schreib es mir.

### 3. App anlegen
**App erstellen**, dann:

| Feld | Eintrag |
|---|---|
| Name | Arena Clash: Brawler-Arena |
| Sprache | Deutsch |
| App oder Spiel | Spiel |
| Preis | Kostenlos |

Fragt Google nach dem Paketnamen: `de.meiss.arenaclash`. Dass es die App schon außerhalb von Google Play gibt, stört normalerweise nicht. Will Google trotzdem einen Nachweis, dass der Paketname dir gehört: Gefragt ist dann eine kleine App, unterschrieben mit demselben Schlüssel wie die APK für deine Freunde. Sag mir, was dort steht, ich bereite sie vor.

### 4. Fragen beantworten
Unter **App-Inhalte**. Die Antworten stehen unten bei „Antworten für Google Play“.

### 5. Seite im Store füllen
Unter **Store-Eintrag**: Texte aus `Google Play/Texte.txt`, Bilder aus dem Ordner `Google Play`. Die sieben Bilder passen für Handy und Tablet. Die drei für Falt-Handys verlangt Google ab April 2027, du kannst sie gleich mit hochladen.

### 6. Erst selbst ausprobieren
1. **Testen und veröffentlichen › Tests › Interner Test**: eine E-Mail-Liste mit deiner eigenen Adresse anlegen, neue Version erstellen, `ArenaClash.aab` hochladen.
2. Den Link öffnen, **Tester werden**, das Spiel aus dem Play Store installieren und ein paar Runden spielen, auch mit einem Freund zusammen.

Bei **Versionshinweise** passt zum Beispiel (die beiden Zeilen mit `de-DE` gehören dazu, höchstens 500 Zeichen):

```
<de-DE>
Erste Testversion: 22 Brawler, sechs Modi und sechs Welten, allein mit Bots oder mit Freunden. Danke fürs Ausprobieren! Wenn dich etwas stört, schreib es mir.
</de-DE>
```

Das dauert meist nur ein paar Stunden. So merkst du Fehler, bevor die 14 Tage laufen.

### 7. Test mit 12 Leuten
1. **Testen und veröffentlichen › Tests › Geschlossener Test**: Länder auswählen, im Reiter **Tester** die E-Mail-Adressen deiner Testpersonen eintragen (mit Komma getrennt) und deine E-Mail-Adresse für Rückmeldungen.
2. Dieselbe Version aus dem internen Test übernehmen und zur Prüfung schicken.
3. Nach der Freigabe den Link an alle schicken. Über die Suche im Play Store findet man das Spiel noch nicht. Installieren müssen es alle über diesen Link, nicht mit der Datei, die du sonst verschickst.
4. Schreib mit Datum auf, was die Leute sagen. Das will Google am Ende wissen. Sag es auch mir, dann bessere ich nach.

Wer aussteigt und später wiederkommt, fängt mit den 14 Tagen von vorn an. Und Google achtet darauf, ob die Leute wirklich spielen: Das Event des Tages ist ein guter Grund, jeden Tag kurz hineinzusehen.

### 8. Freischalten lassen
Im **Dashboard** den **Produktionszugriff beantragen**. Google fragt nach dem Test, nach der App und was du verbessert hast. Zum Test schreibst du ehrlich auf, wie es war: Wie leicht hast du Leute gefunden, was haben sie ausprobiert, was haben sie gesagt, was wurde danach geändert. Zur App passt zum Beispiel:

| Frage | Antwort |
|---|---|
| Für wen ist das Spiel? | Für Jugendliche ab 13 und Erwachsene, die kurze Actionspiele mögen und gern mit Freunden spielen |
| Was ist das Besondere? | 22 eigene Figuren mit je drei Fähigkeiten, sechs Modi, ein Baukasten für eigene Karten und Räume für Freunde ganz ohne Konto. Keine Werbung, keine Käufe |

Die Antwort kommt meist in einer Woche. Danach unter **Produktion** dieselbe Datei veröffentlichen.

### Freunde, die das Spiel schon haben
Die App aus dem Play Store hat einen anderen Schlüssel als die Datei, die du bisher verschickt hast. Beide zusammen gehen nicht. So bleibt der Spielstand erhalten:

1. Im alten Spiel **Einstellungen › Spielstand umziehen** und den Stand auf ein anderes Gerät holen, zum Beispiel in den Browser am PC.
2. Alte App löschen, Spiel aus dem Play Store installieren.
3. Den Spielstand genauso zurückholen.

## App Store von Apple

### 1. Konto eröffnen
Auf [developer.apple.com/programs/enroll](https://developer.apple.com/programs/enroll/) als **Einzelperson** anmelden. Das Apple-Konto braucht die Anmeldung mit zwei Faktoren. Im Store steht später dein richtiger Name (oder der des Elternteils) als Anbieter.

Danach in App Store Connect unter **Business** die Verträge bestätigen. Dort fragt Apple auch, ob du **Händler** bist (Gesetz über digitale Dienste). Für ein kostenloses Hobby-Spiel ohne Werbung und Käufe passt normalerweise „kein Händler“. Entscheiden musst du das selbst, ich darf keine Rechtsberatung geben.

### 2. App anlegen
1. Auf [developer.apple.com/account](https://developer.apple.com/account) unter **Kennungen** (Identifiers) auf **+**, dann **App-IDs**, **App**. Beschreibung `Arena Clash`, eindeutige Bundle-ID `de.meiss.arenaclash`, bei den Funktionen nichts ankreuzen, **Registrieren**.
2. Auf [appstoreconnect.apple.com](https://appstoreconnect.apple.com) unter **Apps** auf **+**, **Neue App**:

| Feld | Eintrag |
|---|---|
| Plattform | iOS |
| Name | Arena Clash: Brawler-Arena |
| Primäre Sprache | Deutsch |
| Bundle-ID | de.meiss.arenaclash |
| SKU | arenaclash1 |
| Benutzerzugriff | Vollzugriff |

Ist der Name schon vergeben, geht auch `Arena Clash: Brawler & Bosse`.

### 3. GitHub darf hochladen
Einen Mac brauchst du nicht, GitHub baut die App und lädt sie hoch. Dafür braucht es einmal einen Schlüssel:

1. App Store Connect, **Benutzer und Zugriff › Integrationen › App Store Connect API**. Beim ersten Mal den Zugriff anfordern.
2. Bei **Team-Schlüssel** einen neuen anlegen: Name `GitHub`, Zugriff **Admin** (mit weniger Rechten klappt das Signieren meistens nicht).
3. Die `.p8`-Datei herunterladen. Das geht nur einmal, also gut aufheben. **Schick sie niemandem, auch nicht mir.**
4. Auf GitHub im Repository **Settings › Secrets and variables › Actions › New repository secret**, viermal:

| Name | Inhalt |
|---|---|
| `APPLE_TEAM` | Team-ID, steht auf developer.apple.com/account bei den Mitgliedsdaten |
| `APPLE_KEY_ID` | Schlüssel-ID, steht in der Zeile des neuen Schlüssels |
| `APPLE_ISSUER` | Aussteller-ID (Issuer ID), steht über der Liste der Schlüssel |
| `APPLE_KEY` | der ganze Text aus der `.p8`-Datei (mit dem Editor öffnen und alles kopieren) |

### 4. Hochladen
Auf GitHub: **Actions › iPhone-App bauen › Run workflow**, Häkchen bei **hochladen**, dann der grüne Knopf. Nach etwa einer Stunde steht die App in App Store Connect unter **TestFlight**. Damit kannst du sie auch schon mit Freunden testen.

Dieser Schritt ist der einzige, den ich ohne dein Konto nicht ausprobieren konnte. Klappt er beim ersten Mal nicht, sag mir Bescheid: Im Protokoll steht, woran es liegt.

### 5. Seite füllen und einreichen
1. Als Version genau die Nummer eintragen, die im Spiel unten rechts auf dem Startbildschirm steht (zum Beispiel `5.2.1`).
2. Texte aus `App Store/Texte.txt`, Bilder aus `App Store/iPhone` und `App Store/iPad`.
3. Unter **App-Informationen** Kategorie **Spiele**, Unterkategorie **Action**. Dazu Altersfreigabe und App-Datenschutz, Antworten unten.
4. Preis: kostenlos. Für den Anfang reichen Deutschland, Österreich und die Schweiz.
5. Bei der App-Prüfung deinen Namen, deine Telefonnummer und E-Mail eintragen, „Anmeldung erforderlich“ ausschalten und den englischen Text für die Prüfer einfügen.
6. Build auswählen, **Zur Prüfung hinzufügen**, dann **Einreichen**.

## Antworten für Google Play

| Frage | Antwort |
|---|---|
| Datenschutzerklärung | https://meissnerb3427-hash.github.io/arena-clash/datenschutz.html |
| App-Zugriff | Alle Funktionen sind ohne besonderen Zugriff verfügbar |
| Enthält die App Werbung? | Nein |
| Werbe-ID | Nein |
| Zielgruppe | 13 bis 15, 16 bis 17, ab 18 |
| Spricht der Eintrag ungewollt Kinder an? | Ja, die Figuren sind bunt. Den Hinweis „nicht für Kinder“ annehmen |
| Behörden, Finanzen, Gesundheit, Nachrichten | Nein |

Kinder unter 13 bitte nicht ankreuzen: Dann gelten die strengen Familien-Regeln, zum Beispiel für alles, was man mit anderen Spielern macht.

**Einstufung des Inhalts** (Kategorie Spiel):

| Frage | Antwort |
|---|---|
| Gewalt | Ja: Comic-Figuren gegen Comic-Figuren, kein Blut, Besiegte verschwinden und kommen wieder |
| Echt aussehende Gewalt, Angst, Sex, Schimpfwörter, Drogen, Alkohol, Tabak | Nein |
| Glücksspiel, auch nachgemacht | Nein |
| Zufällige Gegenstände für echtes Geld | Nein, Truhen gibt es nur durchs Spielen |
| Können Nutzer miteinander umgehen oder Inhalte teilen? | Ja: Spielername, acht feste Sprechblasen, eigene Karten per Link. Kein freier Chat |
| Teilt die App den Standort? | Nein |
| Käufe in der App | Nein |
| Tägliche Belohnungen, Druck weiterzuspielen | Es gibt drei Tagesaufgaben und ein Event. Wer einen Tag auslässt, verliert nichts |

**Datensicherheit:**

| Frage | Antwort |
|---|---|
| Erhebt oder teilt die App Nutzerdaten? | Ja |
| Welche? | nur „Geräte-ID oder andere IDs“, erhoben und geteilt: Mit einer zufälligen Kennung findet der Vermittler PeerJS die Geräte deiner Freunde |
| Wird sie gespeichert? | Nein, nur kurzzeitig verarbeitet |
| Pflicht oder freiwillig? | Freiwillig, lässt sich in den Einstellungen abschalten |
| Wofür? | App-Funktionen |
| Verschlüsselt übertragen? | Ja |
| Können Nutzer das Löschen verlangen? | Es wird nichts gespeichert. Der Spielstand verschwindet mit der App |

## Antworten für Apple

**Altersfreigabe** (heraus kommt 13+):

| Frage | Antwort |
|---|---|
| Comic- oder Fantasy-Gewalt | Häufig |
| Schusswaffen oder andere Waffen | Häufig (alles Fantasie: Kanonen, Bumerang, Zauberstab) |
| Wettbewerbe | Häufig (man spielt gegeneinander) |
| Nachrichten und Chat | Ja (feste Sprechblasen und Spielernamen) |
| Inhalte von Nutzern | Nein: Eigene Karten gehen nur per Link an Freunde, es gibt keine öffentliche Sammlung |
| Loot-Boxen | Nein: Damit meint Apple gekaufte. Hier gibt es Truhen nur durchs Spielen |
| Werbung, Glücksspiel, freies Internet, Kindersicherung, Altersprüfung | Nein |
| Alles andere | Keine |

**App-Datenschutz:** „Nein, wir erfassen keine Daten“. Apple zählt nur, was länger gespeichert wird, als es für die Anfrage nötig ist.

Passt eine Frage nicht genau, nimm die vorsichtigere Antwort.

## Danach: Updates

- **Google Play:** Neue Runden, Figuren und Fehlerbehebungen holt sich das Spiel weiter von selbst. Eine neue `ArenaClash.aab` brauchst du nur, wenn sich an der Android-Hülle etwas ändert. Sie liegt dann von allein im Entwurf.
- **Apple:** Nachladen ist dort verboten. Jede neue Fassung musst du wieder über **Run workflow** hochladen und einreichen.

## In den Stores heißt Junkie „Zottel“

Apple lehnt Spiele ab, die zum Rauchen oder zu Drogen ermuntern, und Google hat ähnliche Regeln, vor allem wenn Jüngere mitspielen. Deshalb heißt Junkie dort „Zottel“ und hat einen Lolli im Mund. Er spielt sich genauso. Im Browser und in der App, die du selbst verschickst, bleibt Junkie, wie er ist.

## Ab 2027: auch für die App, die du selbst verschickst

Google will 2027 weltweit nur noch Apps von angemeldeten Entwicklern ohne Umwege installieren lassen. In Brasilien, Indonesien, Singapur und Thailand gilt das schon, für Deutschland gibt es noch kein Datum. Das betrifft auch die APK, die du deinen Freunden schickst. Mit dem Konto bei Google Play kannst du das gleich mit erledigen und die App dort eintragen. Wer nicht in den Play Store will, bekommt auch ein kostenloses Konto, dann aber nur für höchstens 50 Geräte.

## Quellen

- Google: [Konto, Alter und Karten](https://support.google.com/googleplay/android-developer/answer/6112435?hl=de), [Angaben für das Konto](https://support.google.com/googleplay/android-developer/answer/13628312?hl=de), [Ausweis und Adressnachweis in Deutschland](https://support.google.com/googleplay/android-developer/answer/15633622?hl=de&co=GENIE.CountryCode%3DDE), [Gewerblich oder nicht](https://support.google.com/googleplay/android-developer/answer/17594752?hl=de), [12 Testpersonen, 14 Tage, Produktionszugriff](https://support.google.com/googleplay/android-developer/answer/14151465?hl=de), [Tests einrichten](https://support.google.com/googleplay/android-developer/answer/9845334?hl=de), [Bilder für Falt-Handys](https://developer.android.com/google/play/requirements/screenshots-android-cli), [Was öffentlich zu sehen ist](https://support.google.com/googleplay/android-developer/answer/13634081?hl=de), [Datensicherheit](https://support.google.com/googleplay/android-developer/answer/10787469?hl=de), [Zielgruppe](https://support.google.com/googleplay/android-developer/answer/9867159?hl=de), [Anmeldung von Entwicklern ab 2027](https://developer.android.com/developer-verification)
- Apple: [Anmelden](https://developer.apple.com/programs/enroll/), [Regeln für die Prüfung](https://developer.apple.com/app-store/review/guidelines/), [App anlegen](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/), [Schlüssel](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api/), [Altersfreigabe](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/), [Händler oder nicht](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/), [App-Datenschutz](https://developer.apple.com/app-store/app-privacy-details/), [Einreichen](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)
