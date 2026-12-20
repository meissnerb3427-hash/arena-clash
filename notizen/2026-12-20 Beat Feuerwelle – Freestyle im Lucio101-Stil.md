# Beat „Feuerwelle“ – Freestyle im Lucio101-Stil

Datum: 2026-12-20

## Worum es geht
Eigener Freestyle-Beat, inspiriert vom verträumten, melancholischen Cloud-Rap-Sound von Lucio101 (Richtung „Feuermelder“). Eigene Komposition, keine Samples oder Melodien aus dem echten Song.

## Dateien
- `notizen/beats/feuerwelle.html`: Beat-Player im Browser (Play/Stop, Tempo 120–160, Drums/808/Melodie/Flächen einzeln aus). Läuft endlos.
- `notizen/beats/feuerwelle.mp3`: fertige Aufnahme, ca. 2:06 Minuten, 140 BPM.

## Musik
- Tonart Fis-Moll, 140 BPM im Halftime-Gefühl (Snare auf Schlag 3).
- Akkorde je 2 Takte: F#m9 – Dmaj9 – Bm9 – C#m7 (i – VI – iv – v).
- Klänge: Glocken-/Pluck-Melodie mit Lo-Fi-Wabern, Echo und Hall; weiche Saw-Flächen mit Sidechain; verzerrte 808, die zum nächsten Grundton gleitet; Kick, Clap mit Hall, Hi-Hats mit 1/32- und Triolen-Rolls; Vinyl-Knistern.
- Aufbau: 4 Takte Intro (Filter öffnet sich, Riser) → Strophe A (16) → Teil B (16, Gegenmelodie, mehr Hats) → … → 4 Takte Outro.
- Am Ende jedes 16er-Teils fallen die Drums einen halben Takt weg: Platz für die Punchline.

## Technik
- Alles synthetisch mit WebAudio erzeugt (wie `audio.js` in Arena Clash), keine Audiodateien nötig.
- MP3 entsteht, indem Playwright die Seite öffnet, `renderBeat(72, 140)` mit `OfflineAudioContext` aufruft und ffmpeg die WAV umwandelt.
- Mix-Messung: Lautheit ca. −12 LUFS. Erste Version war zu basslastig (808 übertönte Melodie), danach 808 leiser, Melodie und Flächen lauter.

## Ideen für später
- Tonart oder Melodie per Knopf wechseln, zweite Beat-Variante (z. B. schneller, düsterer).
- Aufnahme-Funktion für die eigene Stimme über den Beat.
