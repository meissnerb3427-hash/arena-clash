# Plugins für Beat-Erstellung

Datum: 2026-12-20

## Ausgewählte Plugins (aus dem Anthropic-Verzeichnis)
- **Midify**: Musik als MIDI komponieren, abspielen, Arrangements bearbeiten, Songs speichern. Am besten für eigene Beats.
- **Audiorective**: Web-Audio-Werkzeugkasten (Synthesizer, Sequencer, Effekte, Zeitsteuerung). Passt zu Arena Clash, weil dort alle Sounds per WebAudio in `audio.js` erzeugt werden, z. B. für Menü- oder Kampfmusik.
- **Audial**: BPM und Tonart finden, Songs in Spuren (Gesang, Drums, Bass) trennen, Audio in MIDI umwandeln, Sample-Packs bauen, Mastern, Vital/Serum-Presets.
- **AudioPod**: Spuren trennen, Rauschen entfernen, Formate umwandeln.

## Hinweise
- Claude kann Plugins nicht selbst installieren: Der Nutzer aktiviert sie über die Karte im Chat.
- Midify, Audial und AudioPod sind Online-Dienste. In Cloud-Sitzungen kann der Netzwerk-Filter sie blockieren, dann muss ihr Host in der Umgebung erlaubt werden.
- Ohne Plugin geht auch: Beats direkt als Code mit WebAudio (wie in `audio.js`).

## Idee
- Hintergrundmusik für Arena Clash als synthetischer Beat (keine Audiodateien nötig, bleibt offline-fähig).
