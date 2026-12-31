#!/usr/bin/env python3
# Setzt unsere eigenen Teile in das iPhone-Projekt ein, das Capacitor aus seiner Vorlage erzeugt hat. Ruft bauen.sh auf.
# Aufruf: projekt.py <Ordner App/ mit App.xcodeproj> <Version> [test]     test = Prüf-Fassung für tests/iphone.mjs, nie für den Store
import plistlib, re, shutil, sys
from pathlib import Path
hier, app, v, test = Path(__file__).parent, Path(sys.argv[1]), sys.argv[2], 'test' in sys.argv[3:]
teil = [int(x) for x in v.split('.')]; nummer = teil[0] * 10000 + teil[1] * 100 + teil[2]   # dieselbe Zählung wie bei Android

for n in ('App.swift', 'CapacitorView.swift', 'PrivacyInfo.xcprivacy'):
    shutil.copy(hier / n, app / 'App' / n)
shutil.copy(hier / 'LaunchScreen.storyboard', app / 'App/Base.lproj/LaunchScreen.storyboard')
bilder = app / 'App/Assets.xcassets'
shutil.copy(hier / 'icon-1024.png', bilder / 'AppIcon.appiconset/AppIcon-512@2x.png')
for p in (bilder / 'Splash.imageset').glob('*.png'):
    shutil.copy(hier / 'start.png', p)

p = app / 'App/Info.plist'; i = plistlib.loads(p.read_bytes()); quer = ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight']
i.update({
    'CFBundleDevelopmentRegion': 'de', 'CFBundleLocalizations': ['de'], 'CFBundleDisplayName': 'Arena Clash',
    'CFBundleURLTypes': [{'CFBundleURLName': 'de.meiss.arenaclash', 'CFBundleURLSchemes': ['arenaclash']}],   # Einladung: arenaclash://raum/CODE
    'LSApplicationCategoryType': 'public.app-category.action-games',
    'UISupportedInterfaceOrientations': quer,   # iPhone quer wie die Android-App, iPad beliebig
    'UISupportedInterfaceOrientations~ipad': quer + ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown'],
    'UIRequiredDeviceCapabilities': ['arm64'], 'UIStatusBarHidden': True,
    'ITSAppUsesNonExemptEncryption': False,   # Verschlüsselt wird nur mit dem, was iOS selbst mitbringt
    'NSLocalNetworkUsageDescription': 'Damit du mit Freunden im selben WLAN spielen kannst.',
})
if test:
    i['NSAppTransportSecurity'] = {'NSAllowsLocalNetworking': True}   # Die Sonde (tests/iphone/sonde.js) redet mit dem Prüfer auf demselben Mac
p.write_bytes(plistlib.dumps(i))

p = app / 'App.xcodeproj/project.pbxproj'; s = p.read_text(encoding='utf8')
def ersetze(muster, neu, zahl):
    global s
    s, n = re.subn(muster, neu, s)
    if n != zahl: sys.exit(f'Die Vorlage von Capacitor hat sich geändert: {muster} {n}-mal gefunden statt {zahl}-mal')
ersetze(r'MARKETING_VERSION = [^;]+;', f'MARKETING_VERSION = {v};', 2)
ersetze(r'CURRENT_PROJECT_VERSION = [^;]+;', f'CURRENT_PROJECT_VERSION = {nummer};', 2)
ersetze(r'(/\* Begin PBXBuildFile section \*/\n)', r'\1' + '\t\tAC0000000000000000000001 /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = AC0000000000000000000002 /* PrivacyInfo.xcprivacy */; };\n', 1)
ersetze(r'(/\* Begin PBXFileReference section \*/\n)', r'\1' + '\t\tAC0000000000000000000002 /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n', 1)
ersetze(r'(\t\t\t\t504EC3131FED79650016851F /\* Info\.plist \*/,\n)', r'\1' + '\t\t\t\tAC0000000000000000000002 /* PrivacyInfo.xcprivacy */,\n', 1)
ersetze(r'(\t\t\t\t504EC3121FED79650016851F /\* LaunchScreen\.storyboard in Resources \*/,\n)', r'\1' + '\t\t\t\tAC0000000000000000000001 /* PrivacyInfo.xcprivacy in Resources */,\n', 1)
p.write_text(s, encoding='utf8')
print(f'iPhone-Projekt: Version {v} ({nummer})' + (', Prüf-Fassung' if test else ''))
