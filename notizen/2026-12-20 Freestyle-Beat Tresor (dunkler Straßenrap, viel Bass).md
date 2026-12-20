# Freestyle-Beat „Tresor“ (dunkler Straßenrap, viel Bass)

Tags: #musik #beat #skript

## Idee
Ein eigener Beat im Stil von dunklem deutschem Straßenrap (angelehnt an die Stimmung von Xatar, **ohne** Samples oder Melodien aus seinen Songs). Gedacht zum Freestylen.

## Eckdaten
- **Tempo:** 88 BPM (gut zum Rappen: ruhig, aber mit Druck)
- **Tonart:** A-Moll harmonisch (das Gis gibt die dunkle, orientalische Färbung)
- **Akkorde:** Am | F | Dm | E (läuft in 4-Takt-Schleifen)
- **Länge:** etwa 2:03 Minuten

## Aufbau
| Teil | Takte | Was passiert |
|---|---|---|
| Intro | 4 | Streicher-Teppich, Melodie gedämpft (wie aus dem Nebenraum) |
| Teil A | 16 | Alles rein: Kick, Snare auf 2 und 4, Hi-Hats, schwere 808 |
| Pause | 4 | Nur 808-Schläge und eine Snare: Platz für eine starke Zeile |
| Teil B | 16 | Wie A, plus Glocken und Triolen-Hi-Hat-Wirbel |
| Outro | 4 | Wieder gedämpft, Ausblenden |

## Klang
- **808-Bass:** Sinus mit kurzem Punch, gleitet bei manchen Noten (Slides), leicht verzerrt, damit man ihn auch auf Handy-Lautsprechern hört.
- **Melodie:** gezupftes Instrument (Karplus-Strong), klingt nach Saz/Harfe, mit Echo.
- **Drums:** Kick mit Click, Snare/Clap-Mix, Hi-Hats mit Wirbeln, Ghost-Snare.
- **Pumpen:** Streicher und Melodie werden bei jeder Kick kurz leiser (Sidechain).
- Leichtes Vinyl-Knistern.

## Ergebnis der Prüfung
Bass unter 120 Hz bei etwa −11 dB, Mitten (Melodie) bei etwa −24 dB: Der Bass dominiert deutlich, die Melodie bleibt hörbar. Beim ersten Versuch war die Melodie fast unhörbar (−40 dB), deshalb angehoben.

## Ideen für Version 2
- Tempo-Variante 140 BPM mit Half-Time-Gefühl (Drill-Stil)
- Tonart wechseln (z. B. Fis-Moll), damit es zur eigenen Stimme passt
- Hook-Teil mit Chor-Pad
- Stems (Bass, Drums, Melodie einzeln) exportieren

## Skript (Python 3 + numpy + ffmpeg)
Aufruf: `python3 beat.py <ausgabeordner>` → erzeugt `Tresor_88bpm_Am.wav` und `.mp3`. Dauert etwa 20 Sekunden.

```python
# Freestyle-Beat "Tresor" – dunkler Straßenrap-Beat mit viel 808-Bass
# Erzeugt alles selbst per Synthese (keine Samples). Nur numpy + ffmpeg nötig.
# Aufruf: python3 beat.py <ausgabeordner>
import sys, os, subprocess
import numpy as np

SR = 44100
BPM = 88
STEP = 60 / BPM / 4          # Länge einer 16tel-Note in Sekunden
BAR = STEP * 16
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def t_(d): return np.arange(int(d * SR)) / SR

def lowpass(x, cutoff):
    """Einfacher FFT-Tiefpass mit weicher Flanke."""
    n = len(x); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / np.sqrt(1 + (f / cutoff) ** 8)
    return np.fft.irfft(X, n)

def highpass(x, cutoff):
    n = len(x); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / np.sqrt(1 + (cutoff / np.maximum(f, 1)) ** 8)
    return np.fft.irfft(X, n)

def bandpass(x, lo, hi): return highpass(lowpass(x, hi), lo)

# ---------- Instrumente ----------
def kick():
    t = t_(0.45)
    f = 45 + 110 * np.exp(-t * 35)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7)
    click = highpass(rng.standard_normal(len(t)), 3000) * np.exp(-t * 300) * 0.3
    return np.tanh(2.2 * (body + click)) * 0.9

def snare():
    t = t_(0.35)
    noise = bandpass(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 16)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 28)
    # Clap-Anteil: drei kurze Rausch-Stöße
    clap = np.zeros(len(t))
    for d in (0, 0.011, 0.022):
        i = int(d * SR); seg = len(t) - i
        clap[i:] += bandpass(rng.standard_normal(seg), 900, 5000) * np.exp(-t[:seg] * 60)
    return np.tanh(1.5 * (0.6 * noise + 0.45 * tone + 0.35 * clap)) * 0.75

def hat(open_=False):
    t = t_(0.32 if open_ else 0.06)
    x = highpass(rng.standard_normal(len(t)), 7500)
    return x * np.exp(-t * (9 if open_ else 70)) * (0.22 if open_ else 0.2)

def bass808(m, dur, slide_from=None):
    """808 mit Gleiten, Sättigung (hörbar auch auf Handy-Lautsprechern)."""
    t = t_(dur + 0.25)
    f_end = hz(m)
    f = f_end * np.ones(len(t))
    if slide_from is not None:
        f = f_end + (hz(slide_from) - f_end) * np.exp(-t * 18)
    f = f * (1 + 0.6 * np.exp(-t * 60))            # kurzer Punch am Anfang
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, t / 0.004) * np.exp(-t * 0.9)
    rel = np.clip((dur + 0.25 - t) / 0.25, 0, 1)    # sanftes Ausklingen
    x = np.sin(ph) * env * rel
    return np.tanh(2.6 * x) * 0.85

KS_CACHE = {}
def pluck(m, dur=1.6):
    """Dunkles, gezupftes Instrument (Karplus-Strong), klingt nach Saz/Harfe."""
    key = (m, dur)
    if key in KS_CACHE: return KS_CACHE[key]
    n = int(dur * SR); N = int(SR / hz(m))
    y = np.zeros(n + N)
    y[:N + 1] = lowpass(rng.uniform(-1, 1, N * 4), 3500)[:N + 1]
    i = N + 1
    while i < n + N:
        k = min(N, n + N - i)
        y[i:i + k] = 0.996 * 0.5 * (y[i - N:i - N + k] + y[i - N - 1:i - N - 1 + k])
        i += k
    y = y[N:]
    y = lowpass(y, 2600) * 0.5
    KS_CACHE[key] = y
    return y

def pad(ms, dur):
    """Düsterer Streicher-Teppich (verstimmte Sägezähne, stark gefiltert), Stereo."""
    t = t_(dur)
    L = np.zeros(len(t)); R = np.zeros(len(t))
    for m in ms:
        for det, side in ((-0.12, 0), (0.12, 1), (0.0, 2)):
            f = hz(m) * 2 ** (det / 12)
            saw = 2 * ((t * f + rng.random()) % 1) - 1
            if side in (0, 2): L += saw
            if side in (1, 2): R += saw
    env = np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.4)
    return lowpass(L, 900) * env * 0.06, lowpass(R, 900) * env * 0.06

def bell(m, dur=1.2):
    t = t_(dur)
    x = (np.sin(2 * np.pi * hz(m) * t) + 0.4 * np.sin(2 * np.pi * hz(m) * 2.76 * t) * np.exp(-t * 6))
    return x * np.exp(-t * 3.5) * 0.3

# ---------- Musik (A-Moll harmonisch, dunkel/orientalisch) ----------
# Akkorde pro Takt: Am | F | Dm | E (E-Dur mit Gis = orientalische Färbung)
CHORDS = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]
ROOTS808 = [33, 29, 26, 28]            # A1, F1, D1, E1
# Melodie (Takt, 16tel, MIDI-Note, Länge in 16teln)
MELODY = [
    (0, 0, 76, 3), (0, 3, 77, 1), (0, 4, 76, 2), (0, 6, 74, 2), (0, 8, 72, 4), (0, 12, 71, 2), (0, 14, 72, 2),
    (1, 0, 69, 6), (1, 8, 72, 2), (1, 10, 71, 2), (1, 12, 69, 4),
    (2, 0, 74, 3), (2, 3, 76, 1), (2, 4, 74, 2), (2, 6, 72, 2), (2, 8, 71, 4), (2, 12, 69, 2), (2, 14, 71, 2),
    (3, 0, 68, 4), (3, 4, 71, 2), (3, 6, 74, 2), (3, 8, 77, 3), (3, 11, 76, 1), (3, 12, 74, 2), (3, 14, 71, 2),
]
BELLS = [(0, 0, 88), (0, 10, 84), (1, 8, 81), (2, 0, 86), (2, 10, 83), (3, 4, 80), (3, 12, 83)]
# 808-Muster: (16tel, Länge in 16teln, Halbton-Versatz, Gleiten-von-Versatz)
B808 = [
    [(0, 6, 0, None), (6, 4, 0, None), (10, 6, 0, None)],
    [(0, 6, 0, None), (7, 3, 0, None), (10, 3, 12, None), (13, 3, 0, 12)],
    [(0, 6, 0, None), (6, 4, 0, None), (10, 6, 0, None)],
    [(0, 8, 0, None), (8, 4, 0, None), (12, 2, 5, None), (14, 2, 7, 5)],
]
KICKS = [[0, 6, 10], [0, 7, 10, 13], [0, 6, 10], [0, 8, 12, 14]]

# Aufbau: (Name, Takte, Teile)
SECTIONS = [
    ("Intro", 4, {"pad", "melody_lp"}),
    ("Teil A", 16, {"pad", "melody", "kick", "snare", "hat", "808"}),
    ("Pause", 4, {"pad", "melody_lp", "808_sparse", "snare_half"}),
    ("Teil B", 16, {"pad", "melody", "bell", "kick", "snare", "hat", "hat_roll", "808"}),
    ("Outro", 4, {"pad", "melody_lp"}),
]

total_bars = sum(s[1] for s in SECTIONS)
N = int((total_bars * BAR + 3) * SR)
L = np.zeros(N); R = np.zeros(N)
side = np.ones(N)                       # Ducking-Kurve (Pumpen durch die Kick)

def put(sig, start, gain=1.0, pan=0.0):
    i = int(start * SR); e = min(N, i + len(sig)); s = sig[:e - i] * gain
    L[i:e] += s * np.sqrt((1 - pan) / 2) * 1.414
    R[i:e] += s * np.sqrt((1 + pan) / 2) * 1.414

melody_bus = [np.zeros(N), np.zeros(N)]
music_bus = [np.zeros(N), np.zeros(N)]   # Pad + Melodie (wird gedrückt)

K, S, H, HO = kick(), snare(), hat(), hat(True)
bar0 = 0
for name, bars, parts in SECTIONS:
    for b in range(bars):
        bi = (bar0 + b) % 4
        tb = (bar0 + b) * BAR
        last2 = (b % 4 == 3)
        if "pad" in parts:
            pl, pr = pad(CHORDS[bi], BAR + 0.3)
            i = int(tb * SR); e = min(N, i + len(pl))
            music_bus[0][i:e] += pl[:e - i]; music_bus[1][i:e] += pr[:e - i]
        if "melody" in parts or "melody_lp" in parts:
            for (mb, st, m, ln) in MELODY:
                if mb != bi: continue
                sig = pluck(m, ln * STEP + 0.9)
                i = int((tb + st * STEP) * SR); e = min(N, i + len(sig))
                melody_bus[0][i:e] += sig[:e - i] * 0.95
                melody_bus[1][i:e] += sig[:e - i] * 1.05
                # Echo (punktierte Achtel)
                d = int(3 * STEP * SR); i2 = i + d; e2 = min(N, i2 + len(sig))
                if i2 < N:
                    melody_bus[1][i2:e2] += sig[:e2 - i2] * 0.3
                    melody_bus[0][i2:e2] += sig[:e2 - i2] * 0.12
        if "bell" in parts and b % 2 == 0:
            for (mb, st, m) in BELLS:
                if mb == bi: put(bell(m), tb + st * STEP, 1.0, 0.4)
        if "kick" in parts:
            for st in KICKS[bi]:
                put(K, tb + st * STEP, 1.0)
                i = int((tb + st * STEP) * SR); d = t_(0.35)
                e = min(N, i + len(d))
                side[i:e] = np.minimum(side[i:e], 1 - 0.55 * np.exp(-d[:e - i] * 9))
        if "snare" in parts:
            for st in (4, 12): put(S, tb + st * STEP, 1.0, -0.05)
            if last2: put(S, tb + 15 * STEP, 0.35, 0.1)   # Ghost-Snare
        if "snare_half" in parts:
            put(S, tb + 12 * STEP, 0.8)
        if "hat" in parts:
            for st in range(0, 16, 2):
                put(H, tb + st * STEP + rng.normal(0, 0.003), 0.8 + 0.3 * (st % 4 == 0), 0.3)
            if b % 2 == 1:   # 16tel-Wirbel am Ende jedes 2. Takts
                for k in range(4): put(H, tb + (12 + k) * STEP, 0.5 + 0.12 * k, 0.3)
            if bi == 1: put(HO, tb + 14 * STEP, 0.7, -0.3)
        if "hat_roll" in parts and last2:      # Triolen-Wirbel
            for k in range(6): put(H, tb + 12 * STEP + k * (4 * STEP / 6), 0.45 + 0.08 * k, -0.2)
        if "808" in parts or "808_sparse" in parts:
            pat = B808[bi] if "808" in parts else [(0, 14, 0, None)]
            root = ROOTS808[bi]
            for (st, ln, off, slide) in pat:
                sig = bass808(root + off, ln * STEP, None if slide is None else root + slide)
                put(sig, tb + st * STEP, 0.75)
    bar0 += bars

# Intro/Outro: Melodie wie aus dem Nebenraum (Tiefpass), sonst offen
mel_l, mel_r = melody_bus
t_intro_end = int(4 * BAR * SR)
for ch in (0, 1):
    m = melody_bus[ch]
    filtered = lowpass(m, 700)
    out = m.copy()
    out[:t_intro_end] = filtered[:t_intro_end]
    s_pause = int(20 * BAR * SR); e_pause = int(24 * BAR * SR)
    out[s_pause:e_pause] = filtered[s_pause:e_pause]
    s_out = int(40 * BAR * SR)
    out[s_out:] = filtered[s_out:]
    music_bus[ch] += out * 2.6

# leichtes Vinyl-Knistern für den Straßen-Vibe
crackle = (rng.random(N) > 0.9996) * rng.normal(0, 0.25, N)
crackle = highpass(crackle, 2000) * 0.5

L += music_bus[0] * side + crackle
R += music_bus[1] * side + crackle

# Mastering: Sättigung + Normalisieren + Ausblenden am Ende
mix = np.stack([L, R], 1)
mix = np.tanh(1.3 * mix / np.max(np.abs(mix)) * 1.4)
fade = np.ones(N); fl = int(3 * SR); fade[-fl:] = np.linspace(1, 0, fl)
mix *= fade[:, None]
mix = mix / np.max(np.abs(mix)) * 0.93
pcm = (mix * 32767).astype(np.int16)

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
wav = os.path.join(out, "Tresor_88bpm_Am.wav")
with open(wav, "wb") as fh:
    import wave
    w = wave.open(fh, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes()); w.close()
mp3 = wav[:-4] + ".mp3"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "256k", mp3], check=True)
print("fertig:", mp3, f"{N/SR:.0f} s")
```
