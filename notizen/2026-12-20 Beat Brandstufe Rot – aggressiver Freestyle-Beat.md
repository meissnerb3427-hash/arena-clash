# Beat „Brandstufe Rot“ – aggressiver Freestyle-Beat

Datum: 2026-12-20
Vorgänger: „Feuerwelle“ (siehe Notiz vom selben Tag). Wunsch des Nutzers: viel aggressiver.

## Dateien
- `notizen/beats/brandstufe-rot.html`: Beat-Player (Play/Stop, Tempo 130–170, Drums/808/Lead/Alarm einzeln aus), läuft endlos.
- `notizen/beats/brandstufe-rot.mp3`: Aufnahme, ca. 1:55 Minuten, 150 BPM.

## Was ihn aggressiver macht (im Vergleich zu Feuerwelle)
- Schneller: 150 statt 140 BPM.
- Düstere Harmonie: F-Moll mit Ges-Dur (bII, bedrohlicher Halbton) und C-Dur (Spannung): Fm – Gb – Fm – C, je 2 Takte.
- Verzerrte 808 (starke tanh-Sättigung) mit Oktavsprüngen und Slides, folgt springenden Kick-Mustern.
- Kick mit Clipping und Klick, knackige verzerrte Snare, Snare-Wirbel vor jeder Lücke.
- Lead: verzerrter, verstimmter Supersaw-Stab, kurz und abgehackt.
- Alarm-Synth (Rechteck, zwei Töne im Halbton-Abstand mit Vibrato) im Intro, in Teil B und zu Beginn jeder Strophe.
- Einschlag (Impact) zu Beginn jedes Teils, Riser vor jedem neuen Teil, weniger Hall, Sättigung auf der Summe.
- Teil B: Hi-Hats in Sechzehnteln statt Achteln.

## Aufbau
2 Takte Intro → Strophe (16) → Teil B (16) → … → 2 Takte Outro. Am Ende jedes 16er-Teils: Snare-Wirbel, dann ein halber Takt Pause für die Punchline.

## Technik-Erkenntnis
- `OfflineAudioContext` wird extrem langsam, wenn man alle Takte auf einmal plant (alle Knoten hängen im Graphen und werden mitgerechnet; 10 Minuten statt 1). Lösung: mit `oc.suspend(zeit)` jeden Takt erst kurz vorher planen. Danach etwa 1 Minute für 2 Minuten Audio.
- Mix-Messung: erste Fassung war viel zu basslastig (Bässe −4,7 dB, Mitten −25 dB). Nach Anpassung: Bässe −11, Mitten −18/−21, Höhen −25 dB, Lautheit ca. −9 LUFS (laut, wie bei harten Beats üblich).
