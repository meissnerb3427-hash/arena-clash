#!/usr/bin/env python3
"""Bringt arena-clash-android.zip auf den aktuellen Spielstand (Spieldateien, Versionsnummer).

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
GAME = ['index.html', 'data.js', 'rewards.js', 'world.js', 'boss.js', 'special.js', 'audio.js', 'render.js', 'client.js', 'net.js', 'main.js', 'peerjs.min.js', 'sw.js',
        'lilita-one.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']
FOLDERS = ['app/www/', 'app/android/app/src/main/assets/public/']   # dieselben Spieldateien liegen in beiden Ordnern
KEEP = {'cordova.js', 'cordova_plugins.js'}                         # gehört zu Capacitor

version = re.search(r"AC\.VERSION = '([^']+)'", open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()).group(1)
tmp = ZIP + '.neu'
with zipfile.ZipFile(ZIP) as old, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as new:
    for it in old.infolist():
        n = it.filename
        folder = next((f for f in FOLDERS if n.startswith(f) and n != f), None)
        if folder and n[len(folder):] not in KEEP:
            continue                                                # alte Spieldateien weglassen, neue kommen unten dazu
        data = old.read(n)
        if n == 'app/ANLEITUNG-ANDROID.md':
            text, k = re.subn(r'Spielstand in dieser ZIP: Version [^\n]*', f'Spielstand in dieser ZIP: Version {version}.', data.decode('utf-8'), count=1)
            assert k == 1, 'Versionszeile in der Anleitung nicht gefunden'
            data = text.encode('utf-8')
        if n == 'app/package.json':
            j = json.loads(data)
            j['version'] = version
            data = (json.dumps(j, indent=2, ensure_ascii=False) + '\n').encode('utf-8')
        new.writestr(it, data)
    for f in GAME:
        with open(os.path.join(ROOT, f), 'rb') as h:
            body = h.read()
        for folder in FOLDERS:
            zi = zipfile.ZipInfo(folder + f, date_time=time.localtime()[:6])
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            new.writestr(zi, body)
os.replace(tmp, ZIP)
with zipfile.ZipFile(ZIP) as z:
    assert z.testzip() is None
    print(f'{os.path.basename(ZIP)}: Version {version}, {len(z.namelist())} Einträge, {os.path.getsize(ZIP) // 1024} KB')
