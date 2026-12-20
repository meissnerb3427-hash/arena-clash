# Freestyle-Beat „Tresor“ v3 (Melodie eine Oktave tiefer)

Tags: #musik #beat #skript

Vorgänger: [[2026-12-20 Freestyle-Beat Tresor v2 (Klavier, weniger orientalisch)]] · Ursprung: [[2026-12-20 Freestyle-Beat Tresor (dunkler Straßenrap, viel Bass)]]

## Wunsch
„Mach die hohen Töne tiefer.“

## Was in v3 anders ist
- **Klavier-Melodie eine Oktave tiefer:** A3–A4 (220–440 Hz) statt A4–A5 (440–880 Hz). Gleiche Töne und gleicher Rhythmus, nur tiefer.
- **Glocken eine Oktave tiefer:** A4–E5 statt A5–E6.
- **Zusatz-Oktave unter dem Klavier entfernt.** Sie läge sonst bei 110–220 Hz und würde mit der 808 und der Begleitung zu Matsch verschwimmen.
- **Hall leicht reduziert** (`VERB` 0,3 → 0,22), weil tiefe Töne mit viel Hall schnell dumpf werden.
- **Gedämpftes Klavier in Intro, Pause und Outro:** Der Tiefpass liegt bei 450 statt 700 Hz, damit der „Nebenraum“-Effekt bei der tieferen Melodie erhalten bleibt.
- **Unverändert:** Bass, Drums, Akkorde, Tempo, Aufbau.

## Erkenntnisse
- Eine Melodie nur um **ganze Oktaven** verschieben, sonst passt sie nicht mehr zu den Akkorden.
- Je tiefer die Melodie, desto weniger Zusatz-Oktave und Hall verträgt sie neben einer schweren 808.
- Im Skript steuert die Zahl `TIEFER` die Verschiebung: 0 = Höhe wie in v2, 12 = eine Oktave tiefer (v3), 24 = zwei Oktaven tiefer (wahrscheinlich zu dumpf).

## Messung (30–60 s, Anteil an der Gesamtenergie)
| | v2 | v3 |
|---|---|---|
| 200–450 Hz | −17,0 dB | −12,4 dB |
| 450–950 Hz | −15,8 dB | −21,5 dB |
| 950–2000 Hz | −22,2 dB | −26,4 dB |
| Bass unter 120 Hz (Pegel) | −11,3 dB | −11,6 dB |
| 150–3000 Hz (Pegel) | −20,1 dB | −19,8 dB |

Die Melodie ist also klar nach unten gewandert, bei etwa gleicher Lautstärke. Der Bass ist praktisch gleich geblieben.

## Skript (Python 3 + numpy + ffmpeg)
Aufruf: `python3 beat_v3.py <ausgabeordner>` erzeugt `Tresor_v3_88bpm_Am.wav` und `.mp3`. Das dauert etwa 25 Sekunden.

```python
# Freestyle-Beat "Tresor" v3 – dunkler Straßenrap-Beat mit viel 808-Bass
# v2: Melodie auf dunklem Klavier statt Saz-Zupfklang, Töne aus natürlichem
#     A-Moll (kein Gis, keine orientalischen Verzierungen), dazu etwas Hall.
# v3: Melodie und Glocken eine Oktave tiefer (siehe TIEFER), ohne Zusatz-Oktave.
#     Bass, Drums, Akkorde und Aufbau sind wie in v1.
# Erzeugt alles selbst per Synthese (keine Samples). Nur numpy + ffmpeg nötig.
# Aufruf: python3 beat_v3.py <ausgabeordner>
import sys, os, subprocess, wave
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

PIANO_CACHE = {}
def piano(m, dur):
    """Dunkles Klavier: leicht unharmonische Obertöne, je zwei minimal verstimmte
    Saiten (Schwebung), Hammer-Geräusch und Dämpfer am Notenende."""
    key = (m, round(dur, 3))
    if key in PIANO_CACHE: return PIANO_CACHE[key]
    f0 = hz(m); rel = 0.35
    t = t_(dur + rel)
    x = np.zeros(len(t))
    for n in range(1, 16):
        fn = n * f0 * np.sqrt(1 + 0.0003 * n * n)   # Klaviersaiten sind leicht unharmonisch
        if fn > 8000: break
        k = (1.6 + 0.7 * n) * (f0 / 440) ** 0.4     # hohe Obertöne klingen schneller ab
        env = 0.6 * np.exp(-t * k * 2.2) + 0.4 * np.exp(-t * k * 0.35)
        for d in (-0.0007, 0.0007):
            x += np.sin(2 * np.pi * fn * (1 + d) * t + rng.random() * 2 * np.pi) * env * 0.5 / n ** 1.35
    x += lowpass(rng.standard_normal(len(t)), 1800) * np.exp(-t * 90) * 0.06   # Hammer
    x *= np.minimum(1, t / 0.003)
    x *= np.clip((dur + rel - t) / rel, 0, 1) ** 2                              # Dämpfer
    x = lowpass(x, 3200) * 0.25
    PIANO_CACHE[key] = x
    return x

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

def reverb(xl, xr, seconds=2.0, decay=3.0, pre=0.02):
    """Hall per Faltung mit abklingendem, gefiltertem Rauschen (links/rechts verschieden)."""
    t = t_(seconds); outs = []
    for x in (xl, xr):
        ir = np.concatenate([np.zeros(int(pre * SR)),
                             lowpass(rng.standard_normal(len(t)), 4000) * np.exp(-t * decay)])
        ir /= np.sqrt(np.sum(ir ** 2))
        nfft = 1 << (len(x) + len(ir) - 2).bit_length()
        outs.append(np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[:len(x)])
    return outs

# ---------- Musik ----------
# Akkorde pro Takt: Am | F | Dm | E  (Begleitung wie in v1)
CHORDS = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]
ROOTS808 = [33, 29, 26, 28]            # A1, F1, D1, E1
# Melodie (Takt, 16tel, MIDI-Note, Länge in 16teln)
# Nur Töne aus natürlichem A-Moll (A H C D E F G): kein Gis, kein Sprung F->Gis,
# keine schnellen Halbton-Verzierungen. Rhythmus 3+3+2 wie bei Rap-Klavier-Riffs.
MELODY = [
    (0, 0, 76, 3), (0, 3, 72, 3), (0, 6, 76, 2), (0, 8, 81, 3), (0, 11, 79, 3), (0, 14, 76, 2),
    (1, 0, 72, 3), (1, 3, 69, 3), (1, 6, 72, 2), (1, 8, 77, 6), (1, 14, 76, 2),
    (2, 0, 74, 3), (2, 3, 69, 3), (2, 6, 74, 2), (2, 8, 77, 3), (2, 11, 76, 3), (2, 14, 74, 2),
    (3, 0, 71, 3), (3, 3, 76, 3), (3, 6, 71, 2), (3, 8, 74, 6), (3, 14, 71, 2),
]
# Glocken (nur in Teil B, im 1. und 3. Takt jeder Viererschleife)
BELLS = [(0, 0, 88), (0, 10, 84), (2, 0, 86), (2, 10, 81)]
# v3: Melodie und Glocken klingen so viele Halbtöne tiefer (12 = eine Oktave).
# Nur ganze Oktaven (0, 12, 24) passen weiter zu den Akkorden.
TIEFER = 12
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
MEL_GAIN = 1.7      # Lautstärke der Melodie im Mix
VERB = 0.22         # Hall-Anteil für Klavier und Glocken

total_bars = sum(s[1] for s in SECTIONS)
N = int((total_bars * BAR + 3) * SR)
L = np.zeros(N); R = np.zeros(N)
side = np.ones(N)                       # Ducking-Kurve (Pumpen durch die Kick)

def put(sig, start, gain=1.0, pan=0.0, bus=None):
    bl, br = bus if bus is not None else (L, R)
    i = int(start * SR); e = min(N, i + len(sig)); s = sig[:e - i] * gain
    bl[i:e] += s * np.sqrt((1 - pan) / 2) * 1.414
    br[i:e] += s * np.sqrt((1 + pan) / 2) * 1.414

melody_bus = [np.zeros(N), np.zeros(N)]
music_bus = [np.zeros(N), np.zeros(N)]   # Pad + Melodie + Hall (wird gedrückt)
bell_bus = [np.zeros(N), np.zeros(N)]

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
                dur = ln * STEP + 0.25                         # klingt etwas nach, wie mit Pedal
                vel = 1.0 if st in (0, 8) else 0.8            # Betonung auf 1 und 3
                sig = piano(m - TIEFER, dur) * vel
                start = tb + st * STEP + rng.normal(0, 0.004)            # minimal menschliches Timing
                i = max(0, int(start * SR)); e = min(N, i + len(sig))
                melody_bus[0][i:e] += sig[:e - i] * 0.95
                melody_bus[1][i:e] += sig[:e - i] * 1.05
                # Echo (punktierte Achtel), leiser als in v1
                d = int(3 * STEP * SR); i2 = i + d; e2 = min(N, i2 + len(sig))
                if i2 < N:
                    melody_bus[1][i2:e2] += sig[:e2 - i2] * 0.16
                    melody_bus[0][i2:e2] += sig[:e2 - i2] * 0.07
        if "bell" in parts and b % 2 == 0:
            for (mb, st, m) in BELLS:
                if mb == bi: put(bell(m - TIEFER), tb + st * STEP, 1.0, 0.4, bell_bus)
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

# Intro, Pause und Outro: Klavier wie aus dem Nebenraum (Tiefpass), sonst offen
verb_in = [np.zeros(N), np.zeros(N)]
t_intro_end = int(4 * BAR * SR)
for ch in (0, 1):
    m = melody_bus[ch]
    filtered = lowpass(m, 450)    # v3: tiefer, weil auch die Melodie tiefer liegt
    out = m.copy()
    out[:t_intro_end] = filtered[:t_intro_end]
    s_pause = int(20 * BAR * SR); e_pause = int(24 * BAR * SR)
    out[s_pause:e_pause] = filtered[s_pause:e_pause]
    s_out = int(40 * BAR * SR)
    out[s_out:] = filtered[s_out:]
    music_bus[ch] += out * MEL_GAIN
    verb_in[ch] += out * MEL_GAIN + bell_bus[ch] * 0.6
del melody_bus, filtered, out
wl, wr = reverb(verb_in[0], verb_in[1])
music_bus[0] += wl * VERB; music_bus[1] += wr * VERB
del verb_in, wl, wr

# leichtes Vinyl-Knistern für den Straßen-Vibe
crackle = (rng.random(N) > 0.9996) * rng.normal(0, 0.25, N)
crackle = highpass(crackle, 2000) * 0.5

L += music_bus[0] * side + bell_bus[0] + crackle
R += music_bus[1] * side + bell_bus[1] + crackle

# Mastering: Sättigung + Normalisieren + Ausblenden am Ende
mix = np.stack([L, R], 1)
mix = np.tanh(1.3 * mix / np.max(np.abs(mix)) * 1.4)
fade = np.ones(N); fl = int(3 * SR); fade[-fl:] = np.linspace(1, 0, fl)
mix *= fade[:, None]
mix = mix / np.max(np.abs(mix)) * 0.93
pcm = (mix * 32767).astype(np.int16)

outdir = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(outdir, exist_ok=True)
wav = os.path.join(outdir, "Tresor_v3_88bpm_Am.wav")
w = wave.open(wav, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(pcm.tobytes()); w.close()
mp3 = wav[:-4] + ".mp3"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "256k", mp3], check=True)
print("fertig:", mp3, f"{N/SR:.0f} s")
```
