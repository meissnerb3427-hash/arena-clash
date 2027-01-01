#!/usr/bin/env python3
"""Bringt arena-clash-android.zip auf den aktuellen Spielstand (Spieldateien, Versionsnummer, eigene Teile der App aus tools/android/).

Aufruf im Hauptordner:  python3 tools/android-zip.py
Die App selbst baut GitHub (.github/workflows/android.yml); die ZIP ist für alle, die sie selbst bauen wollen.
"""
import json
import os
import re
import time
import zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ZIP = os.path.join(ROOT, 'arena-clash-android.zip')
GAME = ['index.html', 'data.js', 'rewards.js', 'progress.js', 'world.js', 'boss.js', 'special.js', 'trick.js', 'maps.js', 'audio.js', 'shapes.js', 'gl.js', 'figures.js', 'render.js', 'client.js', 'net.js', 'friends.js', 'update.js', 'main.js', 'peerjs.min.js', 'sw.js',
        'lilita-one.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']
FOLDERS = ['app/www/', 'app/android/app/src/main/assets/public/']   # dieselben Spieldateien liegen in beiden Ordnern
MAIN = 'app/android/app/src/main/'
APP = {'MainActivity.java': [MAIN + 'java/de/meiss/arenaclash/'], 'SpielPlugin.java': [MAIN + 'java/de/meiss/arenaclash/'], 'AndroidManifest.xml': [MAIN], 'styles.xml': [MAIN + 'res/values/'],
       'capacitor.config.json': ['app/', MAIN + 'assets/']}        # tools/android/: hier ändern, nicht in der ZIP
RES = os.path.join(ROOT, 'tools', 'android', 'res')                  # App-Symbole aus tools/symbole.mjs
SYMBOLE = {MAIN + 'res/' + os.path.relpath(os.path.join(o, f), RES).replace(os.sep, '/'): os.path.join(o, f) for o, _, fs in sorted(os.walk(RES)) for f in sorted(fs)}
ZIEL = 36                                                            # Android-Stufe, für die die App gemacht ist (targetSdk). Erst ab 37 sperrt Android 17 ihr das eigene WLAN, dann fänden sich zwei Freunde zu Hause nicht mehr.
                                                                     # Google Play verlangt 36, ab August 2027 dann 37: Bis dahin muss die App die Erlaubnis ACCESS_LOCAL_NETWORK haben und danach fragen
KEEP = {'cordova.js', 'cordova_plugins.js'}                         # gehört zu Capacitor
PLAY = '''## Für den Play Store
Die Datei für Google Play (`ArenaClash.aab`, schon signiert) baut GitHub bei jeder Veröffentlichung. Sie liegt im Repository unter *Releases* im Entwurf „Für die Stores“, den nur die Besitzer des Repositorys sehen. Daneben liegt `ArenaClash-Stores.zip` mit Bildern, Texten und einer Schritt-für-Schritt-Anleitung.

Nur diese Datei hochladen, keine selbst gebaute: Google Play nimmt nur Fassungen mit demselben Schlüssel an.
'''



def dazu(z, name, body):
    zi = zipfile.ZipInfo(name, date_time=time.localtime()[:6])
    zi.compress_type = zipfile.ZIP_DEFLATED
    zi.external_attr = 0o644 << 16
    z.writestr(zi, body)


version_code = lambda v: sum(int(x) * k for x, k in zip(v.split('.'), (10000, 100, 1)))
version = re.search(r"AC\.VERSION = '([^']+)'", open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()).group(1)
tmp = ZIP + '.neu'
with zipfile.ZipFile(ZIP) as old, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as new:
    for it in old.infolist():
        n = it.filename
        folder = next((f for f in FOLDERS if n.startswith(f) and n != f), None)
        if folder and n[len(folder):] not in KEEP:
            continue                                                # alte Spieldateien weglassen, neue kommen unten dazu
        if n in SYMBOLE or n in {folder + f for f, folders in APP.items() for folder in folders}:
            continue
        if re.search(r'/res/drawable[^/]*/(splash\.png)?$', n) and not n.endswith(('/drawable/', '/drawable-v24/')):
            continue                                                # weißes Startbild aus der Vorlage, siehe styles.xml
        data = old.read(n)
        if n == 'app/android/app/build.gradle':                     # steht am Handy unter „App-Info“, und Android erkennt daran, was neuer ist
            text, k = re.subn(r'versionCode \d+\n(\s*)versionName "[^"]*"', rf'versionCode {version_code(version)}\n\1versionName "{version}"', data.decode('utf-8'), count=1)
            assert k == 1, 'Versionsnummer in build.gradle nicht gefunden'
            text, k = re.subn(r'( *)minSdkVersion rootProject\.ext\.minSdkVersion\n(?: *targetSdk[^\n]*\n)?', r'\g<0>' if 'targetSdk' in text else r'\g<0>\1targetSdk = rootProject.ext.targetSdkVersion\n', text, count=1)
            assert k == 1 and text.count('targetSdk = rootProject.ext.targetSdkVersion') == 1, 'targetSdk fehlt in build.gradle: Ohne diese Zeile nimmt Gradle die neueste Stufe (compileSdk), egal was in variables.gradle steht'
            data = text.encode('utf-8')
        if n == 'app/android/variables.gradle':
            text, k = re.subn(r'targetSdkVersion = \d+', f'targetSdkVersion = {ZIEL}', data.decode('utf-8'), count=1)
            assert k == 1, 'targetSdkVersion in variables.gradle nicht gefunden'
            data = text.encode('utf-8')
        if n == 'app/ANLEITUNG-ANDROID.md':
            text, k = re.subn(r'Spielstand in dieser ZIP: Version [^\n]*', f'Spielstand in dieser ZIP: Version {version}.', data.decode('utf-8'), count=1)
            assert k == 1, 'Versionszeile in der Anleitung nicht gefunden'
            data = (text[:text.index('## Für den Play Store')] + PLAY).encode('utf-8')
        if n == 'app/package.json':
            j = json.loads(data)
            j['version'] = version
            data = (json.dumps(j, indent=2, ensure_ascii=False) + '\n').encode('utf-8')
        new.writestr(it, data)
    for f, ziele in [(f, FOLDERS) for f in GAME] + [('tools/android/' + f, z) for f, z in APP.items()]:
        with open(os.path.join(ROOT, f), 'rb') as h:
            body = h.read()
        for folder in ziele:
            dazu(new, folder + os.path.basename(f), body)
    for ziel, f in SYMBOLE.items():
        with open(f, 'rb') as h:
            dazu(new, ziel, h.read())
os.replace(tmp, ZIP)
with zipfile.ZipFile(ZIP) as z:
    assert z.testzip() is None
    print(f'{os.path.basename(ZIP)}: Version {version}, {len(z.namelist())} Einträge, {os.path.getsize(ZIP) // 1024} KB')
