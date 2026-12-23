#!/usr/bin/env python3
"""Neue Fassung vorbereiten: setzt die Versionsnummer an allen Stellen, schreibt version.json (Prüfsummen, mit denen sich die Android-App selbst aktualisiert) und packt die Android-ZIP.

python3 tools/release.py 3.12.0    neue Nummer
python3 tools/release.py           Nummer behalten, nur Prüfsummen und ZIP erneuern (nach jeder Änderung an den Spieldateien, immer als Letztes vor dem Commit)
"""
import hashlib, json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# Ältere Android-Apps können sich nicht selbst auf diese Fassung bringen, sie brauchen die neue App-Datei. Nur erhöhen, wenn eine Fassung etwas braucht, das fest in der App steckt
# (neue Bilder oder Schriften, Änderungen am Android-Teil). Neue JavaScript-Dateien kommen von selbst an.
APP_MIN = '3.11.0'


def lies(f):
    return open(os.path.join(ROOT, f), encoding='utf-8').read()


def setze(f, muster, neu):
    text, k = re.subn(muster, neu, lies(f), count=1)
    assert k == 1, f'{f}: Stelle für die Versionsnummer nicht gefunden'
    open(os.path.join(ROOT, f), 'w', encoding='utf-8').write(text)


alt = re.search(r"AC\.VERSION = '([^']+)'", lies('data.js')).group(1)
neu = sys.argv[1] if len(sys.argv) > 1 else alt
assert re.fullmatch(r'\d+\.\d+\.\d+', neu), 'Versionsnummer wie 3.12.0 angeben'
if neu != alt:
    setze('data.js', r"AC\.VERSION = '[^']+'", f"AC.VERSION = '{neu}'")
    setze('package.json', r'"version": "[^"]+"', f'"version": "{neu}"')
    cache = int(re.search(r"VERSION='ac2-v(\d+)'", lies('sw.js')).group(1)) + 1
    setze('sw.js', r"VERSION='ac2-v\d+'", f"VERSION='ac2-v{cache}'")   # sonst sehen installierte Web-Apps die Änderung ohne Internet nicht
    print(f'{alt} → {neu}, Offline-Cache ac2-v{cache}')
setze('index.html', r"\}\)\(window,'[^']+'\);", f"}})(window,'{neu}');")   # Startskript der Android-App
html = re.sub(r'<script src="([\w.-]+\.js)[^"]*"></script>', rf'<script src="\1?v={neu}"></script>', lies('index.html'))   # neue Adresse je Fassung: So bleibt in keinem Zwischenspeicher eine alte Datei hängen
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(html)

news = re.search(r"AC\.NEWS = \[\s*\{v:'([^']+)'", lies('data.js')).group(1)
assert news == '.'.join(neu.split('.')[:2]), f'In AC.NEWS (data.js) steht oben Version {news}. Dort fehlen die Neuigkeiten für {neu}.'

files = ['index.html'] + re.findall(r'<script src="([^"?]+)[^"]*"></script>', lies('index.html').split('</style>')[-1])
summe = lambda f: hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()
with open(os.path.join(ROOT, 'version.json'), 'w', encoding='utf-8') as h:
    h.write(json.dumps({'v': neu, 'apk': APP_MIN, 'files': {f: summe(f) for f in files}}, indent=1) + '\n')
print(f'version.json: Version {neu}, {len(files)} Dateien')
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'android-zip.py')], check=True)
