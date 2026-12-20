---
datum: 2026-12-20
projekt: Verkaufswebsite
tags: [website, verkauf, onlineshop, smart-ring, marktanalyse, prompt]
---

# Verkaufswebsite – Smart Ring „VELA One“

Aufgabe: „Baue und code mir eine Webseite, auf der du ein Produkt zum Verkauf anbietest, das zurzeit eine hohe Verkaufsrate und gute Handelsmärkte hat. Zeige mir danach, was du hast, und erstelle mir einen Prompt für den Code.“

## Ergebnis
- **Ansehen:** https://claude.ai/artifact/XUzJqnTG4pao81d3ckxZ99 (privat, nur für dich sichtbar; teilen kannst du sie auf der Seite selbst)
- **Code:** `verkaufswebsite-vela/index.html` – eine einzige Datei mit HTML, CSS und JavaScript, ohne Framework und ohne Build-Schritt. Doppelklick öffnet sie im Browser.
- **Vorschau:** ![Vorschau der Startseite](verkaufswebsite-vela/vorschau.png)

## Warum ein Smart Ring? (Marktanalyse, Stand Dezember 2026)
- **Schnellstes Wachstum bei Wearables:** 2025 stiegen die Auslieferungen von Smart Rings laut IDC um rund 49 % (Smartwatches nur rund 6 %). Counterpoint schätzt sogar rund 77 %.
- **2026 geht es weiter:** CCS Insight erwartet +53 % auf 6 Millionen verkaufte Ringe, während der gesamte Wearable-Markt um etwa 3 % schrumpft. Für 2026 bis 2030 rechnet CCS Insight mit rund 32 % Wachstum pro Jahr.
- **Marktgröße:** Die Schätzungen gehen weit auseinander (Grand View Research: rund 502 Mio. US-Dollar für 2026, Global Market Insights: rund 1 Mrd. US-Dollar). Sicher ist nur: klein, aber stark wachsend.
- **Gute Handelsmärkte:** hoher Preis (250 bis 350 €) bei einem kleinen, leichten Produkt (günstiger Versand). Verkauf über den eigenen Shop, Amazon und Elektronikmärkte. Gute Anlässe: Neujahrsvorsätze (Gesundheit, Schlaf) und Valentinstag.
- **Alternative für Deutschland:** Balkonkraftwerk mit Speicher. Ende Oktober 2026 waren laut Bundesnetzagentur rund 1,55 Mio. Steckersolargeräte registriert. Laut dem Händler tepto kamen im 2. Quartal 2026 57 % der Bestellungen gleich mit Speicher. Braucht aber mehr Beratung und Vorschriften.
- **Weitere Trends** (nur Händler-Blogs, weniger belastbar): Kreatin-Gummis, LED-Massagegeräte, Springseile für die Neujahrsfitness, Trinkflaschen-Sets.

Quellen (Auswahl):
- https://www.ccsinsight.com/company-news/global-wearables-market-to-decline-in-2026-as-demand-for-smartwatches-slows/
- https://insider.fitt.co/smart-ring-growth-signals-a-new-era-of-wearables/
- https://sqmagazine.co.uk/wearable-technology-statistics/
- https://www.grandviewresearch.com/industry-analysis/smart-rings-market-report
- https://www.gminsights.com/industry-analysis/smart-rings-market
- https://www.pv-magazine.de/unternehmensmeldungen/tepto-steckersolar-report-2026-speicheranteil-bei-bestellungen-steigt-auf-57-prozent/
- https://kleineskraftwerk.de/blogs/magazin/solarstromrekord-balkonkraftwerke-2026

## Was die Seite kann
- **Aufbau wie ein echter Produktshop:** Hinweisleiste, Kopfzeile mit Menü und Warenkorb, großer Einstieg mit gezeichnetem Ring, Kennzahlen, 6 Funktionen, App-Vorschau, Vergleich mit einer Smartwatch, Kaufbereich, technische Daten, häufige Fragen, Schlussband und Fußzeile.
- **Der Ring ist komplett selbst gezeichnet** (SVG): Metall mit Lichtkante, Innenseite mit leuchtenden Sensoren, schwebend über einem Sockel. Er wechselt im Kaufbereich die Farbe (Schwarz, Silber, Gold).
- **Kaufen:** Farbe, Größe (US 6–13 mit Umfang in mm, oder erst ein kostenloses Größen-Set), Anzahl. Ohne Größe kommt ein freundlicher Hinweis.
- **Warenkorb** als Seitenleiste: Menge ändern, entfernen, Summe. Er wird im Browser gemerkt.
- **Demo-Kasse:** „Zur Kasse“ erklärt, dass hier später ein Bezahldienst angebunden wird. Es werden keine Zahlungsdaten abgefragt.
- **Handy:** Kaufleiste unten, die nur erscheint, wenn gerade kein anderer Kaufknopf zu sehen ist.
- **Hell und dunkel** automatisch, bedienbar mit Tastatur, Animationen aus bei „weniger Bewegung“.
- **Für Google:** Titel, Beschreibung, Vorschau-Angaben für soziale Netzwerke und strukturierte Produktdaten.
- **Geprüft** in einem echten Browser: PC, Handy (iPhone-Größe), 360 bis 1280 Pixel breit, dunkles Design, ganzer Kaufablauf (3 × 279 € = 837 €). Keine Fehlermeldungen.

## Ehrlich geblieben (wichtig für echte Shops)
- Keine erfundenen Kundenbewertungen, keine falschen Rabatte, kein Fake-Countdown. Erfundene Bewertungen sind in Deutschland unlauterer Wettbewerb (UWG).
- Preis mit „inkl. MwSt.“ und Versandinfo.
- Die Seite sagt klar, dass Marke, Produkt und Preise ausgedacht sind.

## Was für einen echten Shop noch fehlt
1. **Echtes Produkt:** Hersteller oder Großhändler finden (z. B. „White Label“, also ein fertiger Ring mit eigenem Logo), Muster bestellen und testen.
2. **Pflichten für Elektronik in Deutschland:** CE-Kennzeichnung und Funkzulassung, Registrierung für Elektrogeräte und Batterien (stiftung ear) und für Verpackungen (LUCID).
3. **Echte Produktfotos** statt der Zeichnung.
4. **Bezahlung:** Shop-System anbinden, z. B. Shopify, Stripe Checkout oder PayPal.
5. **Rechtstexte:** Impressum (§ 5 DDG), Datenschutzerklärung, AGB, Widerrufsbelehrung. In der Demo sind das Platzhalter.
6. **Gesundheitsaussagen vorsichtig:** Der Ring ist kein Medizinprodukt, also keine Heilversprechen.
7. **Eigene Domain und Hosting**, z. B. GitHub Pages oder Netlify.

## Prompt für den Code
Diesen Text kannst du einer KI (z. B. Claude) geben, um die Seite neu bauen zu lassen. Marke, Produkt, Preise und Farben einfach anpassen.

```text
Du bist ein erfahrener Webentwickler und Designer für Onlineshops. Baue mir eine professionelle, verkaufsstarke Produktseite (Landingpage) als EINE einzige Datei index.html: HTML, CSS und JavaScript in der Datei, ohne Framework und ohne Build-Schritt. Alle Texte auf Deutsch, Du-Ansprache.

PRODUKT
- Marke „VELA“ (ausgedacht), Produkt „VELA One“: ein Smart Ring aus Titan.
- Preis 279 € inkl. MwSt., versandkostenfrei, Lieferung in 1–2 Werktagen, kein Abo.
- Farben: Titan Schwarz, Titan Silber, Titan Gold. Größen: US 6 bis 13 (jeweils mit Umfang in mm) plus Option „Erst das kostenlose Größen-Set“.
- Daten: 4 g, 2,6 mm dick, 7,9 mm breit, Akku bis 7 Tage (Laden ca. 80 Minuten), wasserdicht 10 ATM (100 m), Bluetooth LE 5.3, iOS 16+ und Android 10+.
- Sensoren: optischer Pulssensor (grün, rot, infrarot), Hauttemperatur, Bewegungssensor.
- Misst: Schlafphasen, Erholung (HRV und Ruhepuls, Wert 0–100), Puls rund um die Uhr, Hauttemperatur, Aktivität, Blutsauerstoff (SpO₂).

AUFBAU (von oben nach unten)
1. Schmale dunkle Leiste: „Versandkostenfrei · Lieferung in 1–2 Werktagen“.
2. Kopfzeile, die beim Scrollen oben bleibt: Logo (Ring-Symbol + „VELA“), Menü (Funktionen, App, Vergleich, Technik, FAQ), Knopf „Kaufen“, Warenkorb-Symbol mit Zähler. Auf dem Handy ohne Menü.
3. Einstieg: kleine Zeile „Smart Ring · ohne Abo“, Überschrift „Schlaf, Puls und Erholung – gemessen am Finger.“, kurzer Text, Preis mit „inkl. MwSt. · versandkostenfrei“, Knöpfe „Jetzt kaufen“ und „Funktionen ansehen“. Daneben eine große, selbst gezeichnete SVG-Illustration des Rings im 3D-Look (Metallverlauf, Lichtkante, dunkle Innenseite mit drei leuchtenden Sensoren), leicht schwebend über einem runden Sockel mit Schatten. Kleine Beschriftungen direkt an den Teilen: Titan-Gehäuse, Temperatursensor, Optischer Pulssensor. Auf dem Handy steht das Bild über dem Text, ohne Beschriftungen.
4. Vier Kennzahlen groß: 4 g, 2,6 mm, 7 Tage, 100 m, jeweils mit kurzer Erklärung.
5. Funktionen: 6 Punkte mit eigenen SVG-Symbolen (keine Emojis).
6. App-Bereich auf dunklem Grund: ein gezeichnetes Handy mit App-Ansicht (Erholungswert 84 als Kreisanzeige, Schlaf 7 h 42 min, Ruhepuls, HRV, Temperatur, Schlafphasen als Balken), klein als „Beispieldaten“ markiert. Daneben 4 Vorteile: Trends über Wochen, ohne Abo, Daten in der EU, für iPhone und Android.
7. Vergleich „Ring oder Smartwatch?“ als einfache Balken (Gewicht 4 g gegen ca. 45 g, Akku 7 Tage gegen ca. 2 Tage) plus drei Vorteile. Smartwatch-Werte als „typische Werte, ungefähr“ kennzeichnen.
8. Kaufbereich: Ringbild, das die gewählte Farbe zeigt. Farbwahl als runde Farbfelder, Größen als Knöpfe, Anzahl mit − und +, Knopf „In den Warenkorb“ mit Live-Preis. Ohne gewählte Größe eine freundliche Fehlermeldung. Darunter: Versand in 1–2 Werktagen, 30 Tage testen mit kostenloser Rücksendung, 2 Jahre Garantie, sichere Bezahlung.
9. Technische Daten als übersichtliche Liste.
10. Häufige Fragen zum Aufklappen: Abo, Größe finden, Akku, Duschen und Schwimmen, Medizinprodukt, Daten, Rückgabe.
11. Schlussband in der Akzentfarbe mit Preis und Kaufknopf.
12. Fußzeile: Shop, Hilfe, Rechtliches (Impressum, Datenschutz, AGB, Widerrufsbelehrung als Platzhalter-Hinweis), Satz „kein Medizinprodukt“.

FUNKTIONEN (JavaScript)
- Warenkorb als Seitenleiste mit <dialog>: Menge ändern, entfernen, Zwischensumme, Versand kostenlos, Gesamt, Knopf „Zur Kasse“.
- Gleiche Farbe und Größe werden im Warenkorb zusammengefasst, höchstens 5 Stück pro Position.
- Warenkorb im localStorage merken (mit try/catch, gespeicherte Daten vor dem Benutzen prüfen).
- Auf dem Handy eine Kaufleiste unten, die nur erscheint, wenn kein anderer Kaufknopf sichtbar ist (IntersectionObserver).
- Escape und ein Klick neben den Dialog schließen ihn.

DESIGN
- Grundfarbe heller, warmer Steinton (#f2eee8), dunkle Bänder (#16161b), Akzentfarbe Koralle (#c8441f) mit weißer Schrift.
- Schriften von Google Fonts: Sora für Überschriften, Inter für Text.
- Dunkles Design automatisch nach Systemeinstellung (prefers-color-scheme, light-dark()).
- Mobil zuerst: ab 360 px Breite ohne seitliches Scrollen, Tippflächen mindestens 44 px, sichtbarer Tastatur-Fokus, Animationen aus bei „weniger Bewegung“ (prefers-reduced-motion).

EHRLICHKEIT UND RECHT
- Keine erfundenen Kundenbewertungen, keine falschen Rabatte oder Streichpreise, keine Fake-Countdowns.
- Preise immer mit „inkl. MwSt.“ und Versandinfo.
- Keine Zahlungsdaten abfragen: „Zur Kasse“ zeigt einen Hinweis, dass hier später Shopify, Stripe Checkout oder PayPal angebunden wird.
- Klein und gut sichtbar kennzeichnen, dass es ein Beispiel-Shop ist.
- SEO: <title>, meta description, Open-Graph-Tags und strukturierte Produktdaten (JSON-LD, schema.org/Product).

Liefere die komplette, sofort lauffähige Datei index.html.
```

## Gelernt
- Für eine überzeugende Verkaufsseite reicht eine einzige HTML-Datei. Das Produktbild lässt sich als SVG zeichnen, solange es keine echten Fotos gibt.
- Wichtiger als Effekte: Preis mit MwSt., klare Kaufknöpfe, Größenhilfe, Rückgabe- und Garantie-Infos direkt am Kaufknopf.
- Marktdaten aus Händler-Blogs sind oft Werbung. Belastbarer sind Analysehäuser (IDC, CCS Insight, Counterpoint) und Behörden (Bundesnetzagentur).
