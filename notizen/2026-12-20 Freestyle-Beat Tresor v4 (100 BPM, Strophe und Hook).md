# Freestyle-Beat „Tresor“ v4 (100 BPM, Strophe und Hook)

Tags: #musik #beat #skript #freestyle

Vorgänger: [[2026-12-20 Freestyle-Beat Tresor v3 (Melodie eine Oktave tiefer)]] · Ursprung: [[2026-12-20 Freestyle-Beat Tresor (dunkler Straßenrap, viel Bass)]]

## Wunsch
„Bau ihn auf mehr BPM um und gib ihm eine bessere Melodie mit mehr Struktur.“

## Eckdaten
- **Tempo:** 100 BPM (vorher 88). Der Groove ist gleich geblieben: Snare auf 2 und 4.
- **Tonart:** A-Moll. Die Melodie nutzt nur A H C D E F G (kein Gis, nicht orientalisch).
- **Klang wie v3:** dunkles Klavier in tiefer Lage, höchster Klavierton A4.
- **Länge:** etwa 2:17.

## Ablauf (zum Freestylen)
| Zeit | Teil | Was passiert |
|---|---|---|
| 0:00 | Intro (4 Takte) | Gedämpftes Klavier, am Ende steigt ein Rauschen an |
| 0:09,6 | Strophe 1 (16 Takte) | Becken, der Beat setzt ein. Ab Takt 9 kommen leise 16tel-Hi-Hats dazu |
| 0:46,8 | **Stopp** | Der Beat bricht in der Taktmitte ab und ein Rauschen steigt an. Platz für eine Punchline |
| 0:48 | Hook 1 (8 Takte) | Becken. Eigene Akkorde, Klavier zweistimmig, Glocken, Klatschen, schnellere Hi-Hats, 808 mit Gleitern |
| 1:07,2 | Strophe 2 (16 Takte) | Takt 1–4 reduziert (nur lange 808-Töne, kein Kick). Ab 1:16,8 voller Beat mit Becken |
| 1:44,4 | **Stopp** | wie oben |
| 1:45,6 | Hook 2 (8 Takte) | wie Hook 1 |
| 2:04,8 | Outro (4 Takte) | Letzter 808-Schlag, gedämpftes Klavier, endet ruhig auf A-Moll |

## So ist die Melodie aufgebaut
- **Akkorde:** In der Strophe Am – F – Dm – E, im Hook F – G – Am – E. Durch den Wechsel hört man sofort, dass der Hook beginnt.
- **Strophe:** Ein kurzes Motiv (E‑E‑D‑C) wird zwei Takte später einen Ton höher wiederholt (F‑F‑E‑D), das nennt man Sequenz. Takt 4 endet steigend (H‑D‑E) und klingt wie eine **Frage**, Takt 8 endet fallend (E‑D‑C‑H) und klingt wie die **Antwort**. Dazwischen bleiben viele Pausen als Platz für den Text.
- **Hook:** Er hat denselben Rhythmus wie die Strophe (3+3+2+4), deshalb klingt alles zusammengehörig. Die Melodie steigt aber über die Akkordtöne, der Höhepunkt liegt in Takt 3 und 7 (A4). Darunter spielt eine zweite Klavierstimme (Akkordtöne, nie Gis). Die Glocken spielen eine Gegenmelodie, die ansteigt (C5 → D5 → E5).

## Messung
| | v3 Teil A | v4 Strophe 1 | v4 Hook 1 |
|---|---|---|---|
| Bass unter 120 Hz | −10,3 dB | −10,7 dB | −10,6 dB |
| Melodiebereich 300–1200 Hz | −26,0 dB | −26,6 dB | −23,8 dB |

- **Tempo:** Eine Taktlänge von 2,4 s entspricht 100 BPM.
- **Stopp vor dem Hook:** Der Bass fällt um etwa 10 dB.
- **Reduzierter Anfang von Strophe 2:** Die Einsätze sind 4,6 dB schwächer als im vollen Beat.
- **Pegel:** Die Spitze liegt bei −0,6 dBFS, nichts übersteuert.

## Erkenntnisse
- **Struktur entsteht durch Kontrast:** eigene Akkorde im Hook, mehr Instrumente, ein Stopp davor, ein Becken am Anfang.
- **Kick weglassen reicht nicht:** Ein Kick, der gleichzeitig mit einer lauten 808 kommt, fällt kaum auf. Ohne ihn war der Unterschied nur 0,6 dB. Erst weniger 808-Töne brachten einen hörbaren Unterschied (4,6 dB).
- **Richtig messen:** Den Unterschied zwischen Strophe und Hook zeigt eine Messung im Tonbereich der Melodie (300–1200 Hz) besser als die Gesamtlautstärke, weil der Bass die Gesamtlautstärke bestimmt.

## Selbst ändern
- **Tempo:** `BPM = 100`, zum Beispiel 95 oder 105. Für 140 BPM (Trap) bräuchte es eigene Half-Time-Drums.
- **Melodie:** Zeilen wie `"E4@0/3 E4@3/3 D4@6/2 C4@8/4"` bedeuten Ton@16tel/Länge in Sechzehnteln, mit deutschen Notennamen (H statt B).
- **Aufbau:** Die Liste `SECTIONS` legt Reihenfolge und Länge der Teile fest.

## Skript (Python 3 + numpy + ffmpeg)
Aufruf: `python3 beat_v4.py <ausgabeordner>` erzeugt `Tresor_v4_100bpm_Am.wav` und `.mp3` und gibt die Startzeiten der Teile aus. Das dauert etwa 20 Sekunden.

```python
# Freestyle-Beat "Tresor" v4 – dunkler Straßenrap-Beat mit viel 808-Bass
# v4: schneller (100 statt 88 BPM) und mit Songaufbau:
#     Intro – Strophe 1 – Hook – Strophe 2 – Hook – Outro.
#     Strophe und Hook haben eigene Akkorde und eigene Melodien (Motiv,
#     Wiederholung, Frage und Antwort). Übergänge: Stopp vor dem Hook,
#     Rauschen nach oben, Becken, Snare-Wirbel. Strophe 2 beginnt reduziert
#     (nur lange 808-Töne, kein Kick), im Hook spielt das Klavier zweistimmig.
# Klang wie v3: dunkles Klavier in tiefer Lage (höchster Ton A4), Glocken nur
# im Hook, Melodie nur aus natürlichem A-Moll (A H C D E F G), kein Gis.
# Erzeugt alles selbst per Synthese (keine Samples). Nur numpy + ffmpeg nötig.
# Aufruf: python3 beat_v4.py <ausgabeordner>
import sys, os, re, subprocess, wave
import numpy as np

SR = 44100
BPM = 100                    # Tempo: hier ändern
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
    clap = np.zeros(len(t))
    for d in (0, 0.011, 0.022):
        i = int(d * SR); seg = len(t) - i
        clap[i:] += bandpass(rng.standard_normal(seg), 900, 5000) * np.exp(-t[:seg] * 60)
    return np.tanh(1.5 * (0.6 * noise + 0.45 * tone + 0.35 * clap)) * 0.75

def clap():
    """Klatschen (vier kurze Rausch-Stöße), im Hook zusätzlich zur Snare."""
    t = t_(0.3); x = np.zeros(len(t))
    for d, k in ((0, 90), (0.009, 90), (0.019, 90), (0.03, 18)):
        i = int(d * SR); seg = len(t) - i
        x[i:] += bandpass(rng.standard_normal(seg), 1000, 6000) * np.exp(-t[:seg] * k)
    return np.tanh(0.8 * x) * 0.5

def hat(open_=False):
    t = t_(0.32 if open_ else 0.06)
    x = highpass(rng.standard_normal(len(t)), 7500)
    return x * np.exp(-t * (9 if open_ else 70)) * (0.22 if open_ else 0.2)

def crash(dur=2.2):
    """Becken am Anfang eines neuen Teils."""
    t = t_(dur)
    x = highpass(rng.standard_normal(len(t)), 4500) * np.exp(-t * 2.0)
    for f in (3150, 4230, 5370, 6910, 8240):          # metallische Teiltöne
        x += np.sin(2 * np.pi * f * t + rng.random() * 2 * np.pi) * np.exp(-t * 3.0) * 0.08
    return x * np.minimum(1, t / 0.002) * 0.12

def riser(dur):
    """Rauschen, das lauter und heller wird: baut Spannung vor einem neuen Teil auf."""
    n = int(dur * SR); win = 2048; hop = win // 2
    w = np.hanning(win + 1)[:-1]
    x = np.concatenate([rng.standard_normal(n), np.zeros(win)])
    out = np.zeros(n + win); f = np.fft.rfftfreq(win, 1 / SR)
    for s in range(0, n, hop):
        cut = 300 * (8000 / 300) ** (s / n)            # Filter öffnet sich von 300 Hz bis 8 kHz
        X = np.fft.rfft(x[s:s + win] * w) / np.sqrt(1 + (f / cut) ** 4)
        out[s:s + win] += np.fft.irfft(X, win)
    return out[:n] * (np.arange(n) / n) ** 2 * 0.2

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

def pad(ms, dur, cutoff=900, gain=0.06):
    """Düsterer Streicher-Teppich (verstimmte Sägezähne, gefiltert), Stereo."""
    t = t_(dur)
    L = np.zeros(len(t)); R = np.zeros(len(t))
    for m in ms:
        for det, side in ((-0.12, 0), (0.12, 1), (0.0, 2)):
            f = hz(m) * 2 ** (det / 12)
            saw = 2 * ((t * f + rng.random()) % 1) - 1
            if side in (0, 2): L += saw
            if side in (1, 2): R += saw
    env = np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.4)
    return lowpass(L, cutoff) * env * gain, lowpass(R, cutoff) * env * gain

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

# ---------- Noten ----------
# Schreibweise: "E4@0/3" = Ton E4, beginnt bei 16tel 0 des Takts, dauert 3 Sechzehntel.
# Deutsche Notennamen (H statt B), Kreuz-Töne mit -is (z. B. Gis3). A4 = 440 Hz.
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'H': 11}
def note(s):
    base, acc, octave = re.fullmatch(r'([CDEFGAH])(is)?(\d)', s).groups()
    return 12 * (int(octave) + 1) + NAMES[base] + (1 if acc else 0)

def bar_notes(s):
    out = []
    for tok in s.split():
        name, pos = tok.split('@'); st, ln = map(int, pos.split('/'))
        assert 0 <= st and st + ln <= 16, tok
        out.append((st, note(name), ln))
    return out

# Akkorde (Begleitung) und Grundton der 808
CHORD = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'Dm': [50, 53, 57], 'E': [52, 56, 59], 'G': [55, 59, 62]}
ROOT = {'Am': 33, 'F': 29, 'Dm': 26, 'E': 28, 'G': 31}     # A1, F1, D1, E1, G1

# Strophe: 8 Takte, zweimal pro Strophe. Kurzes Motiv mit Pausen (Platz für den Text).
# Takt 1 = Motiv, Takt 3 = dasselbe Motiv einen Ton höher,
# Takt 4 endet steigend (Frage), Takt 8 endet fallend (Antwort).
VERSE_CHORDS = ['Am', 'F', 'Dm', 'E']
VERSE_MEL = [
    "E4@0/3 E4@3/3 D4@6/2 C4@8/4",
    "A3@0/6 C4@12/2 D4@14/2",
    "F4@0/3 F4@3/3 E4@6/2 D4@8/4",
    "H3@0/3 D4@3/3 E4@6/6",
    "E4@0/3 E4@3/3 D4@6/2 C4@8/4",
    "A3@0/6 C4@12/2 D4@14/2",
    "F4@0/3 F4@3/3 E4@6/2 D4@8/4",
    "E4@0/3 D4@3/3 C4@6/2 H3@8/8",
]
# Hook: 8 Takte mit eigenen Akkorden. Gleicher Rhythmus wie das Strophen-Motiv,
# aber die Melodie steigt über die Akkordtöne; Höhepunkt auf A4 in Takt 3 und 7.
HOOK_CHORDS = ['F', 'G', 'Am', 'E']
HOOK_MEL = [
    "C4@0/3 F4@3/3 A4@6/2 G4@8/4 F4@12/4",
    "D4@0/3 G4@3/3 A4@6/2 G4@8/4 D4@12/4",
    "E4@0/3 A4@3/9 G4@12/2 E4@14/2",
    "H3@0/6 D4@6/2 E4@8/8",
    "C4@0/3 F4@3/3 A4@6/2 G4@8/4 F4@12/4",
    "D4@0/3 G4@3/3 A4@6/2 G4@8/4 D4@12/4",
    "A4@0/3 A4@3/3 G4@6/2 E4@8/3 D4@11/3 C4@14/2",
    "H3@0/4 D4@4/2 C4@6/2 H3@8/8",
]
# Glocken-Gegenmelodie im Hook: lange Töne, steigt C5 -> D5 -> E5
HOOK_BELLS = [
    "C5@0/8", "D5@0/8", "E5@0/8", "H4@0/8 E5@8/8",
    "C5@0/8 A4@8/8", "D5@0/8 H4@8/8", "E5@0/8 C5@8/8", "H4@0/16",
]
# Outro: Strophen-Motiv, endet ruhig auf A-Moll
OUTRO_CHORDS = ['Am', 'F', 'Dm', 'Am']
OUTRO_MEL = VERSE_MEL[:3] + ["A3@0/16 E4@0/16"]

# 808-Muster je Takt der Viererschleife: (16tel, Länge, Halbtöne über dem Grundton, Gleiten von)
VERSE_808 = [
    [(0, 6, 0, None), (6, 4, 0, None), (10, 6, 0, None)],
    [(0, 6, 0, None), (7, 3, 0, None), (10, 3, 12, None), (13, 3, 0, 12)],
    [(0, 6, 0, None), (6, 4, 0, None), (10, 6, 0, None)],
    [(0, 8, 0, None), (8, 4, 0, None), (12, 2, 5, None), (14, 2, 7, 5)],
]
HOOK_808 = [
    [(0, 6, 0, None), (6, 2, 0, None), (8, 4, 12, 0), (12, 4, 0, 12)],
    [(0, 6, 0, None), (6, 4, 0, None), (10, 6, 0, None)],
    [(0, 6, 0, None), (6, 4, 0, None), (10, 3, 7, None), (13, 3, 0, 7)],
    [(0, 8, 0, None), (8, 4, 0, None), (12, 4, 12, 0)],
]
STOP_808 = [(0, 6, 0, None), (6, 2, 0, None)]   # letzter Strophen-Takt: ab Taktmitte Stille

# Aufbau: (Name, Art, Takte)
SECTIONS = [
    ("Intro", "intro", 4), ("Strophe 1", "verse", 16), ("Hook 1", "hook", 8),
    ("Strophe 2", "verse", 16), ("Hook 2", "hook", 8), ("Outro", "outro", 4),
]
MEL_GAIN = 1.7      # Lautstärke des Klaviers im Mix
VERB = 0.22         # Hall-Anteil für Klavier und Glocken

VM = [bar_notes(s) for s in VERSE_MEL]; HM = [bar_notes(s) for s in HOOK_MEL]
HB = [bar_notes(s) for s in HOOK_BELLS]; OM = [bar_notes(s) for s in OUTRO_MEL]
# Prüfung: nur natürliches A-Moll (kein Gis), Klavier höchstens A4, Glocken höchstens E5
for bars_, top in ((VM, 69), (HM, 69), (OM, 69), (HB, 76)):
    for bar in bars_:
        for st, m, ln in bar:
            assert m % 12 in (9, 11, 0, 2, 4, 5, 7) and m <= top, (m, bar)

total_bars = sum(s[2] for s in SECTIONS)
N = int((total_bars * BAR + 3) * SR)
L = np.zeros(N); R = np.zeros(N)
side = np.ones(N)                        # Ducking-Kurve (Pumpen durch die Kick)
music_bus = [np.zeros(N), np.zeros(N)]   # Begleitung + Klavier + Hall (wird gedrückt)
mel_open = [np.zeros(N), np.zeros(N)]    # Klavier offen (Strophe, Hook)
mel_muff = [np.zeros(N), np.zeros(N)]    # Klavier gedämpft (Intro, Outro)
bell_bus = [np.zeros(N), np.zeros(N)]

def put(sig, start, gain=1.0, pan=0.0, bus=None):
    bl, br = bus if bus is not None else (L, R)
    i = int(start * SR); e = min(N, i + len(sig)); s = sig[:e - i] * gain
    bl[i:e] += s * np.sqrt((1 - pan) / 2) * 1.414
    br[i:e] += s * np.sqrt((1 + pan) / 2) * 1.414

K, S, CL1, CL2, H, HO, CR = kick(), snare(), clap(), clap(), hat(), hat(True), crash()

def kick_at(t0):
    put(K, t0, 1.0)
    i = int(t0 * SR); d = t_(0.35); e = min(N, i + len(d))
    side[i:e] = np.minimum(side[i:e], 1 - 0.55 * np.exp(-d[:e - i] * 9))

def play_piano(bus, tb, st, m, ln, gain=1.0):
    dur = ln * STEP + 0.25                          # klingt etwas nach, wie mit Pedal
    vel = 1.0 if st in (0, 8) else 0.8             # Betonung auf 1 und 3
    sig = piano(m, dur) * vel * gain
    start = tb + st * STEP + rng.normal(0, 0.004)  # minimal menschliches Timing
    i = max(0, int(start * SR)); e = min(N, i + len(sig))
    bus[0][i:e] += sig[:e - i] * 0.95
    bus[1][i:e] += sig[:e - i] * 1.05
    d = int(3 * STEP * SR); i2 = i + d; e2 = min(N, i2 + len(sig))   # Echo (punktierte Achtel)
    if i2 < N:
        bus[1][i2:e2] += sig[:e2 - i2] * 0.16
        bus[0][i2:e2] += sig[:e2 - i2] * 0.07

def harmony(m, chord):
    """Zweite Stimme im Hook: nächster Akkordton mindestens 3 Halbtöne unter der Melodie (nie Gis)."""
    allowed = {n % 12 for n in CHORD[chord]} - {8}
    if chord == 'E': allowed |= {2}                  # D (Septime) statt Gis
    h = m - 3
    while h % 12 not in allowed: h -= 1
    return h

def hats(tb, kind, b, q, stop):
    if kind == "verse":
        for st in range(0, 16, 2):
            if stop and st >= 8: break
            put(H, tb + st * STEP + rng.normal(0, 0.003), 0.8 + 0.3 * (st % 4 == 0), 0.3)
        if b >= 8 and not stop:            # zweite Strophenhälfte: leise 16tel dazwischen
            for st in range(1, 16, 2): put(H, tb + st * STEP + rng.normal(0, 0.003), 0.35, 0.3)
        if b < 8 and b % 2 == 1:           # 16tel-Wirbel am Ende jedes 2. Takts
            for k in range(4): put(H, tb + (12 + k) * STEP, 0.5 + 0.12 * k, 0.3)
        if q == 1: put(HO, tb + 14 * STEP, 0.7, -0.3)
    else:                                  # Hook: durchgehend 16tel, dazu Wirbel
        for st in range(16):
            if q == 3 and st >= 12: break
            g = 0.95 if st % 4 == 0 else (0.7 if st % 2 == 0 else 0.45)
            put(H, tb + st * STEP + rng.normal(0, 0.002), g, 0.3)
        if q == 3:                          # Triolen-Wirbel (Takt 4), 32tel-Wirbel (Takt 8)
            n = 6 if b < 4 else 8
            for k in range(n): put(H, tb + 12 * STEP + k * (4 * STEP / n), 0.45 + 0.5 * k / n, -0.2)
        if q == 1: put(HO, tb + 14 * STEP, 0.7, -0.3)

bar0 = 0; verse_no = 0
for si, (name, kind, bars) in enumerate(SECTIONS):
    nxt = SECTIONS[si + 1][1] if si + 1 < len(SECTIONS) else None
    if kind == "verse": verse_no += 1
    for b in range(bars):
        tb = (bar0 + b) * BAR
        q = b % 4
        last = (b == bars - 1)
        if kind in ("intro", "verse"): chord, mel = VERSE_CHORDS[q], VM[b % 8]
        elif kind == "hook": chord, mel = HOOK_CHORDS[q], HM[b % 8]
        else: chord, mel = OUTRO_CHORDS[q], OM[b]
        # Begleitung (im Hook heller und etwas lauter)
        pl, pr = pad(CHORD[chord], BAR + 0.3, *((1600, 0.085) if kind == "hook" else (900, 0.06)))
        i = int(tb * SR); e = min(N, i + len(pl))
        music_bus[0][i:e] += pl[:e - i]; music_bus[1][i:e] += pr[:e - i]
        # Klavier
        for st, m, ln in mel:
            play_piano(mel_open if kind in ("verse", "hook") else mel_muff, tb, st, m, ln)
            if kind == "hook":                                  # zweite Stimme darunter
                play_piano(mel_open, tb, st, harmony(m, chord), ln, 0.5)
        # Glocken nur im Hook
        if kind == "hook":
            for st, m, ln in HB[b % 8]: put(bell(m), tb + st * STEP, 1.0, 0.4, bell_bus)
        # Übergänge: Rauschen vor Strophe 1 und vor jedem Hook, Becken am Anfang
        if last and kind in ("intro", "verse"): put(riser(BAR), tb, 1.0)
        if (b == 0 and ((kind == "verse" and verse_no == 1) or kind in ("hook", "outro"))) \
                or (kind == "verse" and verse_no == 2 and b == 4):   # Beat kommt in Strophe 2 zurück
            put(CR, tb, 1.0, 0.2)
        # Drums und 808
        if kind in ("verse", "hook"):
            stop = (kind == "verse" and last)                 # Stopp vor dem Hook
            breakdown = (kind == "verse" and verse_no == 2 and b < 4)   # Strophe 2 beginnt reduziert
            if stop: pat = STOP_808
            elif breakdown: pat = [(0, 14, 0, None)]                    # nur ein langer 808-Ton pro Takt
            else: pat = (VERSE_808 if kind == "verse" else HOOK_808)[q]
            root = ROOT[chord]
            for st, ln, off, sl in pat:
                put(bass808(root + off, ln * STEP, None if sl is None else root + sl), tb + st * STEP, 0.75)
                if not breakdown: kick_at(tb + st * STEP)
            for st in (4, 12):
                if stop and st >= 8: continue
                put(S, tb + st * STEP, 1.0, -0.05)
                if kind == "hook":
                    put(CL1, tb + st * STEP + 0.004, 0.7, 0.45); put(CL2, tb + st * STEP + 0.004, 0.7, -0.45)
            if kind == "verse" and q == 3 and not stop: put(S, tb + 15 * STEP, 0.35, 0.1)   # Ghost-Snare
            if kind == "hook" and last and nxt == "verse":      # Snare-Wirbel in Strophe 2
                for k, st in enumerate((13, 14, 15)): put(S, tb + st * STEP, 0.4 + 0.15 * k, 0.1)
            hats(tb, kind, b, q, stop)
        if kind == "outro" and b == 0:                          # letzter 808-Schlag
            put(bass808(ROOT['Am'], 14 * STEP), tb, 0.75); kick_at(tb)
    bar0 += bars

# Klavier: Intro und Outro wie aus dem Nebenraum (Tiefpass), dazu Hall
verb_in = []
for ch in (0, 1):
    mel = (mel_open[ch] + lowpass(mel_muff[ch], 450)) * MEL_GAIN
    music_bus[ch] += mel
    verb_in.append(mel + bell_bus[ch] * 0.6)
del mel_open, mel_muff, mel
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
wav = os.path.join(outdir, f"Tresor_v4_{BPM}bpm_Am.wav")
w = wave.open(wav, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(pcm.tobytes()); w.close()
mp3 = wav[:-4] + ".mp3"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "256k", mp3], check=True)

# Zeitplan ausgeben (wann welcher Teil beginnt)
pos = 0
for name, kind, bars in SECTIONS:
    s = pos * BAR
    print(f"{int(s // 60)}:{s % 60:04.1f}  {name} ({bars} Takte)")
    pos += bars
print("fertig:", mp3, f"{N / SR:.0f} s")
```
