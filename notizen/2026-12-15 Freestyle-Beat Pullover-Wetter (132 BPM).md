# Freestyle-Beat „Pullover-Wetter“ (132 BPM)

Erstellt: 2026-12-15 · Thema: Musik, Beat zum Freestylen

## Idee
Ein Beat in der Stimmung von „Sweater Weather“ (The Neighbourhood): verträumt, Moll, gezupfte Gitarre mit Chorus und Hall. Das Original hat etwa 124 BPM, dieser Beat hat **132 BPM**, also etwas schneller zum Freestylen. Akkorde und Melodie sind eigene, nichts ist aus dem Song kopiert.

## Aufbau (64 Takte, etwa 2 Minuten)
| Teil | Takte | Was spielt |
|---|---|---|
| Intro | 4 | Nur Gitarre |
| Aufbau | 4 | Gitarre, Hi-Hats, Bass, Kick auf der 1 |
| Hauptteil A | 16 | Voller Beat: Kick, Snare auf 2 und 4, Hi-Hats, Bass |
| Pause | 4 | Gitarre und Fläche (Pad), nur ein leiser Klick |
| Hauptteil B | 16 | Voller Beat mit anderen Akkorden und Pad |
| Hauptteil A | 16 | Wie oben |
| Outro | 4 | Gitarre und Pad, ausblenden |

- Akkorde A: Am – Fmaj7 – C – G/B
- Akkorde B: Am – Fmaj7 – Dm7 – Esus4
- Am Ende jedes Hauptteils kommt ein kleiner Snare-Wirbel als Zeichen für den Wechsel.

## Wie er gemacht ist
Komplett im Code erzeugt mit Python und numpy (keine Samples):
- Gitarre: Karplus-Strong-Zupfklang, danach Chorus und Hall (Faltung mit künstlicher Raumantwort)
- Bass: Sinus mit leichter Sättigung
- Drums: Kick mit fallender Tonhöhe, Snare aus Rauschen plus Ton, Hi-Hats aus gefiltertem Rauschen
- Mischung: Gitarre laut, Drums zurückgenommen, sanfte Sättigung, Spitze bei -1 dB

## Ändern
- Tempo: `BPM = 132` oben im Skript
- Länge/Ablauf: Liste `SONG`
- Akkorde: `A1`, `A2`, Basstöne `BASS1`, `BASS2`
- Lautstärken: Zeile `mixL = 0.42 * dL + 3.4 * gL + 0.85 * dry_bass` (Drums, Gitarre, Bass)

Starten: `python beat.py beat.wav` (braucht numpy), danach z. B. `ffmpeg -i beat.wav -b:a 192k beat.mp3`.

## Ideen für später
- Version mit 140 BPM oder als Halftime (Snare nur auf der 3) für Trap-Flow
- Zweite Gitarrenmelodie über Hauptteil B
- Echte Drum-Samples statt Synthese

## Skript `beat.py`
```python
# Freestyle-Beat "Pullover-Wetter" – verträumter Indie-Beat in a-Moll, 132 BPM
# Nur numpy nötig. Ausgabe: beat.wav (danach mit ffmpeg zu MP3)
import numpy as np, wave, sys

SR = 44100
BPM = 132
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)

def hz(m):  # MIDI-Note -> Frequenz
    return 440 * 2 ** ((m - 69) / 12)

# Akkorde (eigene Folge): Am – Fmaj7 – C – G/B, im zweiten Teil Am – Fmaj7 – Dm7 – Esus4
A1 = [[57, 64, 69, 72, 76], [53, 60, 64, 69, 72], [48, 55, 64, 67, 72], [47, 55, 62, 67, 71]]
A2 = [[57, 64, 69, 72, 76], [53, 60, 64, 69, 72], [50, 57, 62, 65, 69], [52, 59, 64, 69, 71]]
BASS1 = [33, 29, 36, 35]
BASS2 = [33, 29, 38, 40]
PATTERN = [0, 2, 3, 4, 2, 3, 1, 3]  # Zupfmuster pro Takt (Achtel)

# Ablauf: (Abschnitt, Takte)
SONG = [("intro", 4), ("build", 4), ("main", 16), ("break", 4), ("main2", 16), ("main", 16), ("outro", 4)]
total_bars = sum(n for _, n in SONG)
N = int((total_bars * BAR + 4) * SR)
L = np.zeros(N); R = np.zeros(N)

def add(buf, sig, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf): return
    sig = sig[: len(buf) - i]
    buf[i:i + len(sig)] += sig * gain

# --- Gitarre (Karplus-Strong, pro Periode vektorisiert, mit Cache) ---
_cache = {}
def pluck(m, dur=2.2):
    if m in _cache: return _cache[m]
    f = hz(m); p = int(SR / f); n = int(dur * SR)
    out = np.zeros(n + p)
    buf = rng.uniform(-1, 1, p)
    buf = np.convolve(buf, [0.5, 0.5], "same")  # weicherer Anschlag
    k = 0
    while k < n:
        out[k:k + p] = buf
        buf = 0.996 * 0.5 * (buf + np.roll(buf, -1))
        k += p
    out = out[:n] * np.exp(-np.arange(n) / SR * 1.2)
    _cache[m] = out
    return out

# --- Bass (Sinus + etwas Sättigung) ---
def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * hz(m) * t) + 0.25 * np.sin(4 * np.pi * hz(m) * t)
    env = np.minimum(1, t / 0.01) * np.exp(-t * 1.3) * np.minimum(1, (dur - t) / 0.03)
    return np.tanh(1.6 * s * env) * 0.8

# --- Pad (weiche Sägezähne, tiefpassgefiltert) ---
def pad(notes, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in notes[1:4]:
        for det in (-0.12, 0.12):
            ph = (hz(m + 12) * (1 + det / 100) * t) % 1
            s += 2 * ph - 1
    k = np.ones(40) / 40
    s = np.convolve(s, k, "same")
    env = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
    return s * env * 0.05

# --- Drums ---
def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.tanh(2.2 * np.sin(ph) * np.exp(-t * 7)) * 0.9

def snare():
    n = int(0.35 * SR); t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    noise = noise - np.convolve(noise, np.ones(6) / 6, "same")  # Hochpass grob
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
    return (noise * np.exp(-t * 18) * 0.45 + tone * 0.6) * 0.7

def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR
    s = rng.uniform(-1, 1, n)
    s = s - np.convolve(s, np.ones(3) / 3, "same")
    return s * np.exp(-t * (12 if open_ else 70)) * 0.22

def rim():
    n = int(0.08 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60) * 0.3

KICK, SNARE, HAT, OHAT, RIM = kick(), snare(), hat(), hat(True), rim()

# Gitarre und Pad landen in eigenen Spuren (bekommen Chorus + Hall)
gL = np.zeros(N); gR = np.zeros(N)
dry_bass = np.zeros(N)

bar = 0
for sec, nb in SONG:
    for b in range(nb):
        t0 = 1.0 + bar * BAR  # 1 s Vorlauf
        second_half = sec == "main2"
        chords = A2 if second_half else A1
        bl = BASS2 if second_half else BASS1
        ci = b % 4
        ch = chords[ci]
        last = (b == nb - 1)

        # Gitarre: in allen Teilen
        for e, idx in enumerate(PATTERN):
            if sec == "outro" and b == nb - 1 and e > 0: break
            tt = t0 + e * BEAT / 2 + rng.normal(0, 0.004)
            g = 0.32 if e % 2 == 0 else 0.24
            s = pluck(ch[idx])
            pan = 0.35 + 0.3 * (idx / 4)
            add(gL, s, tt, g * (1 - pan) * 2); add(gR, s, tt, g * pan * 2)

        # Pad im Break, im zweiten Hauptteil und im Outro
        if sec in ("break", "main2", "outro"):
            p = pad(ch, BAR)
            add(gL, p, t0); add(gR, p, t0)

        # Bass
        if sec in ("build", "main", "main2"):
            add(dry_bass, bass(bl[ci], BEAT * 1.4), t0)
            add(dry_bass, bass(bl[ci], BEAT * 0.9), t0 + BEAT * 1.5, 0.8)
            add(dry_bass, bass(bl[ci] + (7 if ci % 2 else 12), BEAT * 0.9), t0 + BEAT * 3, 0.6)

        # Drums
        if sec in ("main", "main2"):
            fill = last
            # Kick: 1, "und" von 2, 3 (leicht), Variation in jedem 2. Takt
            for kt, kg in [(0, 1), (1.5, 0.8), (2.5 if b % 2 else 2.0, 0.75)]:
                add(L, KICK, t0 + kt * BEAT, kg); add(R, KICK, t0 + kt * BEAT, kg)
            for st in (1, 3):
                add(L, SNARE, t0 + st * BEAT, 0.9); add(R, SNARE, t0 + st * BEAT, 0.9)
            for h in range(8):
                hg = 0.55 if h % 2 else 0.8
                if h == 7 and b % 4 == 3:
                    add(L, OHAT, t0 + h * BEAT / 2, 0.5); add(R, OHAT, t0 + h * BEAT / 2, 0.6)
                else:
                    add(L, HAT, t0 + h * BEAT / 2, hg * 0.8); add(R, HAT, t0 + h * BEAT / 2, hg)
            if fill:
                for k in range(4):
                    add(L, SNARE, t0 + (3 + k / 4) * BEAT, 0.35 + k * 0.12)
                    add(R, SNARE, t0 + (3 + k / 4) * BEAT, 0.35 + k * 0.12)
        elif sec == "build":
            for h in range(8):
                add(L, HAT, t0 + h * BEAT / 2, 0.4 + 0.1 * b); add(R, HAT, t0 + h * BEAT / 2, 0.4 + 0.1 * b)
            add(L, KICK, t0, 0.7); add(R, KICK, t0, 0.7)
            if b >= 2:
                add(L, RIM, t0 + 3 * BEAT); add(R, RIM, t0 + 3 * BEAT)
        elif sec == "break":
            add(L, RIM, t0 + 3 * BEAT, 0.8); add(R, RIM, t0 + 3 * BEAT, 0.8)
        bar += 1

# --- Chorus auf der Gitarre ---
def chorus(x, rate, depth_ms, base_ms):
    n = np.arange(len(x))
    d = (base_ms + depth_ms * np.sin(2 * np.pi * rate * n / SR)) * SR / 1000
    return 0.6 * x + 0.5 * np.interp(n - d, n, x)
gL, gR = chorus(gL, 0.8, 2.5, 8), chorus(gR, 0.9, 2.5, 10)

# --- Hall per FFT-Faltung mit künstlicher Impulsantwort ---
def reverb(x, secs=2.6, seed=1):
    r = np.random.default_rng(seed)
    n = int(secs * SR); t = np.arange(n) / SR
    ir = r.uniform(-1, 1, n) * np.exp(-t * 3.2)
    ir = np.convolve(ir, np.ones(8) / 8, "same")  # dunkler Hall
    ir[: int(0.02 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    m = len(x) + n
    F = 1 << int(np.ceil(np.log2(m)))
    y = np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(ir, F), F)[: len(x)]
    return y

gL = gL + 0.55 * reverb(gL, seed=1)
gR = gR + 0.55 * reverb(gR, seed=2)
dL = L + 0.12 * reverb(L, 1.2, 3)
dR = R + 0.12 * reverb(R, 1.2, 4)

# Sidechain-Pumpen: Gitarre leicht weg bei jedem Kick (nur in Hauptteilen grob)
mixL = 0.42 * dL + 3.4 * gL + 0.85 * dry_bass
mixR = 0.42 * dR + 3.4 * gR + 0.85 * dry_bass

# Lo-Fi-Wärme: leichter Tiefpass + sanfte Sättigung
k = np.ones(3) / 3
mixL = np.convolve(mixL, k, "same"); mixR = np.convolve(mixR, k, "same")
peak = max(np.abs(mixL).max(), np.abs(mixR).max())
mixL, mixR = np.tanh(1.3 * mixL / peak) / np.tanh(1.3), np.tanh(1.3 * mixR / peak) / np.tanh(1.3)

# Ausblenden am Ende, Länge kürzen
end = int((1.0 + total_bars * BAR + 2.5) * SR)
mixL, mixR = mixL[:end], mixR[:end]
fade = int(3 * SR)
mixL[-fade:] *= np.linspace(1, 0, fade); mixR[-fade:] *= np.linspace(1, 0, fade)

out = np.stack([mixL, mixR], 1) * 0.89
pcm = (out * 32767).astype(np.int16)
fn = sys.argv[1] if len(sys.argv) > 1 else "beat.wav"
with wave.open(fn, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"{fn}: {len(pcm)/SR:.1f} s, {total_bars} Takte, {BPM} BPM")
```
