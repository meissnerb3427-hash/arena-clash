#!/usr/bin/env python3
"""Packt alles, was man in Google Play und App Store Connect von Hand eintragen muss, in eine ZIP: Bilder, Symbol, Texte zum Kopieren, Anleitung.

Vorher: node tools/laden/bilder.mjs   Aufruf im Hauptordner: python3 tools/laden/packen.py   Ergebnis: test-output/laden/ArenaClash-Stores.zip
GitHub macht das bei jeder Veröffentlichung selbst und legt die ZIP in den privaten Entwurf „Für die Stores“ (.github/workflows/android.yml).
"""
import glob
import json
import os
import zipfile

HIER = os.path.dirname(os.path.abspath(__file__))
AUS = os.path.join(HIER, '..', '..', 'test-output', 'laden')
t = json.load(open(os.path.join(HIER, 'texte.json'), encoding='utf-8'))
lang, pruefer, adr = '\n'.join(t['beschreibung']), '\n'.join(t['pruefer']), t['adressen']


def blatt(*teile):
    """Textdatei mit Überschriften, Zeilenenden für Windows"""
    return '\n\n\n'.join(f'===== {name} =====\n\n{text}' for name, text in teile).replace('\n', '\r\n').encode('utf-8-sig')


play = blatt(('App-Name', t['play']['titel']), ('Kurze Beschreibung', t['play']['kurz']), ('Vollständige Beschreibung', lang), ('Datenschutzerklärung', adr['datenschutz']), ('Webseite', adr['webseite']))
apple = blatt(('Name', t['apple']['name']), ('Name, falls der erste vergeben ist', t['apple']['ersatzname']), ('Untertitel', t['apple']['untertitel']), ('Werbetext', t['apple']['werbetext']), ('Beschreibung', lang), ('Stichwörter', t['apple']['stichworte']),
              ('Support-URL', adr['hilfe']), ('Marketing-URL', adr['webseite']), ('Datenschutz-URL', adr['datenschutz']), ('Hinweise für die Prüfer (englisch)', pruefer))

ziel = os.path.join(AUS, 'ArenaClash-Stores.zip')
with zipfile.ZipFile(ziel, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(os.path.join(HIER, 'ANLEITUNG.md'), 'Anleitung.md')
    z.writestr('Google Play/Texte.txt', play)
    z.writestr('App Store/Texte.txt', apple)
    z.write(os.path.join(HIER, 'symbol-512.png'), 'Google Play/Symbol 512x512.png')
    z.write(os.path.join(AUS, 'bilder', 'play-kopfbild.jpg'), 'Google Play/Kopfbild 1024x500.jpg')
    for art, ordner, zahl in (('play', 'Google Play/Bilder', 7), ('falt', 'Google Play/Bilder für Falt-Handys', 3), ('iphone', 'App Store/iPhone', 7), ('ipad', 'App Store/iPad', 7)):
        bilder = sorted(glob.glob(os.path.join(AUS, 'bilder', art + '-[0-9]*-*.jpg')))
        assert len(bilder) == zahl, f'{art}: {len(bilder)} statt {zahl} Bilder. Erst node tools/laden/bilder.mjs ausführen.'
        for b in bilder:
            z.write(b, ordner + '/' + os.path.basename(b)[len(art) + 1:], zipfile.ZIP_STORED)
print(f'ArenaClash-Stores.zip: {len(zipfile.ZipFile(ziel).namelist())} Dateien, {os.path.getsize(ziel) / 1048576:.1f} MB')
