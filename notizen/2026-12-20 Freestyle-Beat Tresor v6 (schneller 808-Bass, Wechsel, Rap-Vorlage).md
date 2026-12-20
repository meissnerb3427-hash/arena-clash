# Freestyle-Beat „Tresor“ v6 (schneller 808-Bass, Wechsel, Rap-Vorlage)

Tags: #musik #beat #skript #freestyle #trap #drill

Vorgänger: [[2026-12-20 Freestyle-Beat Tresor v5 (130 BPM, Trap Half-Time)]] · Ursprung: [[2026-12-20 Freestyle-Beat Tresor (dunkler Straßenrap, viel Bass)]]

## Wunsch
„Ich will mehr schnellen Bass, mehr schnelle Wechsel und eine bessere Rap-Vorlage.“

## Was neu ist

**1. Schneller Bass (Drill-artige 808)**
- Die 808 ist jetzt eine **durchgehende, einstimmige Basslinie** wie bei einem echten Bass-Synth: Jeder neue Ton beendet den vorigen.
- Es gibt viele **Gleiter (Slides)**: Die Tonhöhe rutscht vom vorigen Ton zum neuen, zum Beispiel eine Oktave hoch und wieder runter.
- In jedem 4. Takt läuft ein **schneller 16tel-Lauf** abwärts (E‑D‑C‑H‑A), direkt nach der Snare.
- Neu angeschlagene Töne bekommen einen kurzen, knackfreien Einschnitt. So hört man schnelle Töne einzeln.

**2. Schnelle Wechsel**
- **Muster:** Bass- und Hi-Hat-Muster wechseln alle 4 Takte (zwei Sätze im Wechsel).
- **Fill in jedem 4. Takt:** ein Basslauf mit Snares bzw. einem Snare-Wirbel. Das ist eine Markierung zum Mitzählen.
- **Hi-Hats:** Achtel, Triolen, 16tel mit Lücken (Drill) und 32tel-Wirbel.
- **Vor jedem Hook:** Das Klavier wird 3 Takte lang gedämpft, dann kommen ein Stopp und ein Rauschen.
- **Bass-Strophe (8 Takte):** nur Drums und 808, kein Klavier, Hi-Hats in Triolen.

**3. Bessere Rap-Vorlage**
- **Einzähler:** Im Intro kommen 4 Klatscher (1‑2‑3‑4), danach setzt der Beat ein.
- **Feste Orientierung:** Der Kick kommt immer auf der 1, Snare und Clap immer auf der 3 (Half-Time).
- **Becken** am Anfang jedes Teils und nach 8 Takten in den Strophen.
- **Klavier** in den Strophen etwa 2 dB leiser, damit die Stimme mehr Platz hat.

## Ablauf (zum Freestylen)
| Zeit | Teil |
|---|---|
| 0:00 | Intro (gedämpftes Klavier), ab 0:03,7 Hi-Hats |
| 0:05,5 | **Einzähler** 1‑2‑3‑4 |
| 0:07,4 | **Strophe 1** (16 Takte), Becken bei 0:22,2, Klavier gedämpft ab 0:29,5 |
| 0:36,0 | Stopp (Snare, dann Stille) |
| 0:36,9 | **Hook 1** (8 Takte) |
| 0:51,7 | **Strophe 2**: erst reduziert (lange 808-Töne), ab 0:59,1 voller Beat, Klavier gedämpft ab 1:13,8 |
| 1:20,3 | Stopp |
| 1:21,2 | **Hook 2** |
| 1:36,0 | **Bass-Strophe** (8 Takte, nur Drums und 808) |
| 1:49,8 | Stopp |
| 1:50,8 | **Hook 3** |
| 2:05,5 | Outro, Ende etwa 2:16 |

## Messung
- **808-Töne pro Takt:** Strophe 6,6 statt 3,5 (v5), Hook 9,0 statt 3,5.
- **Basslinie gesamt:** 455 Töne, davon 221 mit Gleiter, 378 Tonwechsel.
- **Musterwechsel:** In Strophe 1 wechselt das Bassmuster 15-mal in 16 Takten.
- **Bass unter 120 Hz:** Strophe −8,7 dB (v5 −9,0), Hook −8,7 dB (v5 −8,6). Der Bass ist also gleich stark geblieben.
- **Knackfrei:** Der größte Sprung zwischen zwei Samples der 808 liegt bei 0,035, es gibt keine Knackser.
- **Half-Time bestätigt:** Die Snare wiederholt sich nach einem Takt (0,74), nicht nach zwei Schlägen (−0,02).
- **Klavier gedämpft vor dem Hook:** −4,9 dB im Bereich 600–2000 Hz.
- **Einzähler** deutlich hörbar: etwa 3–10 dB über dem Hintergrund.

## Erkenntnisse
- **Einstimmig statt überlagert:** Schneller 808-Bass braucht eine einstimmige 808. Überlagern sich viele kurze Töne, verschmiert der Bass. Bei der ersten Fassung war die 808 dadurch 0,5–0,9 dB leiser als v5. Die Lautstärke wurde angehoben (`BASS_GAIN` 0,75 → 0,9).
- **Hörbare Anschläge:** Bleibt die Lautstärke an der Notengrenze einfach gleich, gehen schnelle Töne ineinander über. Ein Einschnitt von wenigen Millisekunden macht jeden Ton hörbar, ohne zu knacksen.
- **Messmethode:** Ein Zähler für Lautstärke-Anschläge erfasst Gleiter nicht. Für „schnelle Wechsel“ ist die Zählung aus den Noten aussagekräftiger.
- **Rap-Vorlage:** Feste Anker (Kick auf 1, Snare auf 3), Fills alle 4 Takte, ein Einzähler und eine leisere Melodie in den Strophen helfen beim Mitzählen und lassen Platz für die Stimme.

## Selbst ändern
- **Bassmuster:** `B808` mit der Schreibweise `"12@6/4~"`. Das heißt: 12 Halbtöne über dem Grundton, ab 16tel 6, 4 Sechzehntel lang, `~` = gleiten.
- **Reihenfolge der Muster:** `VERSE_808_SEQ`, `HOOK_808_SEQ`, `BASS_808_SEQ`.
- **Hi-Hats:** `HATS` und `VERSE_HATS` usw.
- **Lautstärken:** `BASS_GAIN` (808) und `VERSE_PIANO` (Klavier in den Strophen).

## Skript (Python 3 + numpy + ffmpeg)
Aufruf: `python3 beat_v6.py <ausgabeordner>` erzeugt `Tresor_v6_130bpm_Am.wav` und `.mp3` und gibt Zeitplan und Bass-Statistik aus. Das dauert etwa 25 Sekunden.

```python
# Freestyle-Beat "Tresor" v6 – dunkler Straßenrap-Beat, 130 BPM, schneller 808-Bass
# v6: Drill-artige 808: einstimmig mit vielen Tonwechseln, Gleitern (Slides) und
#     schnellen 16tel-Läufen. Bass- und Hi-Hat-Muster wechseln alle 4 Takte,
#     jeder 4. Takt hat einen Fill (Markierung zum Mitzählen).
#     Rap-Vorlage: Einzähler (4 Klatscher) im Intro, Klavier in den Strophen leiser
#     und vor dem Hook gedämpft, Kick immer auf der 1, Snare immer auf der 3,
#     Becken alle 8 Takte, eine "Bass-Strophe" nur mit Drums und 808.
#     Aufbau: Intro 4 – Strophe 1 16 – Hook 8 – Strophe 2 16 – Hook 8 –
#     Bass-Strophe 8 – Hook 8 – Outro 4 (Takte).
# Melodien, Akkorde und Klang wie v4/v5 (dunkles Klavier, kein Gis).
# Erzeugt alles selbst per Synthese (keine Samples). Nur numpy + ffmpeg nötig.
# Aufruf: python3 beat_v6.py <ausgabeordner>
import sys, os, re, subprocess, wave
import numpy as np

SR = 44100
BPM = 130                    # Tempo: hier ändern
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
    """Klatschen (vier kurze Rausch-Stöße), liegt auf der Snare."""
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

def render_808(events, n, rel=0.06, glide_t=0.045):
    """Einstimmige 808 (wie ein echter Bass-Synth): jeder neue Ton beendet den vorigen.
    Töne mit ~ gleiten in der Tonhöhe vom vorigen Ton zum neuen; schließen sie direkt
    an, gibt es keinen neuen Anschlag (Drill-Slide). Sonst: Anschlag mit kurzem Punch."""
    events = sorted(events)
    freq = np.zeros(n); amp = np.zeros(n)
    prev_m = None; prev_off = -1.0; prev_i1 = -1; prev_a = 0.0; env0 = 0
    for k, (s, ln, m, glide, g) in enumerate(events):
        nxt = events[k + 1][0] if k + 1 < len(events) else None
        end = s + ln + rel if nxt is None else min(nxt, s + ln + rel)
        i0, i1 = int(s * SR), min(n, int(end * SR))
        if i1 <= i0: continue
        t = np.arange(i1 - i0) / SR
        if glide and prev_m is not None:
            f = hz(m) + (hz(prev_m) - hz(m)) * np.exp(-t / glide_t)   # gleiten
        else:
            f = hz(m) * (1 + 0.5 * np.exp(-t * 60))                    # Punch
        legato = glide and prev_off >= s - 1e-4
        a_start = prev_a if i0 == prev_i1 else 0.0       # ohne Knacksen an den Ton anschließen
        if not legato:
            env0 = i0
        te = (np.arange(i0, i1) - env0) / SR             # Zeit seit dem letzten Anschlag
        if legato:
            a = np.exp(-te * 0.9) * g
        else:
            # neuer Anschlag: alter Ton blendet in 3 ms aus, neuer in 6 ms ein -> hörbarer,
            # aber knackfreier Einschnitt (schnelle Töne klingen einzeln)
            a = np.maximum(a_start * np.clip(1 - te / 0.003, 0, None),
                           np.minimum(1, te / 0.006) * np.exp(-te * 0.9) * g)
        a *= np.clip(1 - (t - ln) / rel, 0, 1)            # Loslassen am Notenende
        freq[i0:i1] = f; amp[i0:i1] = a
        prev_m, prev_off, prev_i1, prev_a = m, s + ln, i1, a[-1]
    ph = 2 * np.pi * np.cumsum(freq) / SR
    return np.tanh(2.6 * np.sin(ph) * amp) * 0.85          # Sättigung: hörbar auch am Handy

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

MOLL = {9, 11, 0, 2, 4, 5, 7}        # natürliches A-Moll: A H C D E F G (kein Gis)

# Akkorde (Begleitung) und Grundton der 808
CHORD = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'Dm': [50, 53, 57], 'E': [52, 56, 59], 'G': [55, 59, 62]}
ROOT = {'Am': 33, 'F': 29, 'Dm': 26, 'E': 28, 'G': 31}     # A1, F1, D1, E1, G1

# Strophe: 8 Takte, zweimal pro Strophe. Kurzes Motiv mit Pausen (Platz für den Text).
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
# Hook: 8 Takte, eigene Akkorde; Melodie steigt, Höhepunkt A4 in Takt 3 und 7.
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
HOOK_BELLS = [
    "C5@0/8", "D5@0/8", "E5@0/8", "H4@0/8 E5@8/8",
    "C5@0/8 A4@8/8", "D5@0/8 H4@8/8", "E5@0/8 C5@8/8", "H4@0/16",
]
OUTRO_CHORDS = ['Am', 'F', 'Dm', 'Am']
OUTRO_MEL = VERSE_MEL[:3] + ["A3@0/16 E4@0/16"]

# ---------- 808-Muster ----------
# Schreibweise je Takt: "Halbtöne über dem Grundton@16tel/Länge", ~ = gleitet vom vorigen Ton.
# 0 = Grundton, 12 = Oktave höher, 7 = Quinte. Auf 16tel 8 (Snare) beginnt kein Ton.
B808 = {
    'A':    "0@0/3 0@3/3 12@6/4~ 0@10/2~ 7@12/2 5@14/2~",
    'B':    "0@0/4~ 0@4/2 7@6/4 12@10/3~ 0@13/3~",
    'A2':   "0@0/2 0@2/2 0@4/2 12@6/4~ 0@10/2~ 3@12/2 7@14/2~",
    'B2':   "0@0/3~ 12@3/3~ 7@6/4~ 0@10/2 0@12/2 12@14/2~",
    'F1':   "0@0/2~ 0@2/2 12@4/2~ 7@6/2~ 12@9/1 10@10/1 8@11/1 7@12/1 5@13/1 0@14/2~",    # Lauf
    'F2':   "0@0/2~ 12@2/2~ 0@4/2~ 12@6/2~ 12@9/1 10@10/1 8@11/1 7@12/1 5@13/1 7@14/1 12@15/1~",
    'H':    "0@0/2 12@2/2~ 0@4/2~ 0@6/3 7@9/1 12@10/2~ 0@12/2~ 7@14/2",
    'H2':   "0@0/2 0@2/1 0@3/1 12@4/2~ 7@6/2~ 0@9/2 12@11/1~ 7@12/2~ 0@14/2~",
    'STOP': "0@0/8",            # letzter Strophen-Takt: nach der Snare Stille
    'LONG': "0@0/14",           # reduziert: ein langer Ton
}
KICKS = {'A': [0, 6, 10], 'B': [0, 6, 10], 'A2': [0, 2, 4, 10], 'B2': [0, 3, 6, 10],
         'F1': [0, 4], 'F2': [0, 4], 'H': [0, 6, 10], 'H2': [0, 3, 9], 'STOP': [0], 'LONG': []}
# Reihenfolge je 4 Takte; die zweite Zeile kommt in den nächsten 4 Takten (Wechsel alle 4 Takte)
VERSE_808_SEQ = [['A', 'B', 'A', 'F1'], ['A2', 'B2', 'A2', 'F2']]
HOOK_808_SEQ = [['H', 'H2', 'H', 'F1'], ['H2', 'H', 'H2', 'F2']]
BASS_808_SEQ = [['A2', 'B2', 'A2', 'F2'], ['A2', 'B2', 'A2', 'F2']]

# ---------- Hi-Hat-Muster (Position in 16teln, Lautstärke) ----------
def _acc(s): return 0.9 if s % 4 == 0 else (0.65 if s % 2 == 0 else 0.4)
HATS = {
    'A': [(s, _acc(s)) for s in range(0, 16, 2)],                                           # Achtel
    'B': [(s, _acc(s)) for s in range(0, 12, 2)] + [(12 + k * 2 / 3, 0.4 + 0.08 * k) for k in range(6)],  # + Triolen
    'C': [(s, _acc(s)) for s in (0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15)],                 # 16tel mit Lücken
    'D': [(s, _acc(s)) for s in range(12)] + [(12 + k / 2, 0.35 + 0.07 * k) for k in range(8)],      # + 32tel-Wirbel
    'T': [(k * 4 / 3, 0.85 if k % 3 == 0 else 0.5) for k in range(12)],                      # Achtel-Triolen
}
VERSE_HATS = [['A', 'B', 'A', 'D'], ['C', 'B', 'C', 'D']]
HOOK_HATS = [['C', 'C', 'C', 'D'], ['C', 'C', 'C', 'D']]
BASS_HATS = [['T', 'T', 'T', 'D'], ['T', 'T', 'T', 'D']]

# Aufbau: (Name, Art, Takte)
SECTIONS = [
    ("Intro", "intro", 4), ("Strophe 1", "verse", 16), ("Hook 1", "hook", 8),
    ("Strophe 2", "verse", 16), ("Hook 2", "hook", 8), ("Bass-Strophe", "bassverse", 8),
    ("Hook 3", "hook", 8), ("Outro", "outro", 4),
]
MEL_GAIN = 1.7      # Lautstärke des Klaviers im Mix
VERSE_PIANO = 0.8   # Klavier in den Strophen leiser (mehr Platz für die Stimme)
BASS_GAIN = 0.9     # Lautstärke der 808
VERB = 0.22         # Hall-Anteil für Klavier und Glocken

VM = [bar_notes(s) for s in VERSE_MEL]; HM = [bar_notes(s) for s in HOOK_MEL]
HB = [bar_notes(s) for s in HOOK_BELLS]; OM = [bar_notes(s) for s in OUTRO_MEL]
for bars_, top in ((VM, 69), (HM, 69), (OM, 69), (HB, 76)):      # Prüfung: kein Gis, nicht zu hoch
    for bar in bars_:
        for st, m, ln in bar:
            assert m % 12 in MOLL and m <= top, (m, bar)

total_bars = sum(s[2] for s in SECTIONS)
N = int((total_bars * BAR + 3) * SR)
L = np.zeros(N); R = np.zeros(N)
side = np.ones(N)                        # Ducking-Kurve (Pumpen durch die Kick)
music_bus = [np.zeros(N), np.zeros(N)]   # Begleitung + Klavier + Hall (wird gedrückt)
mel_open = [np.zeros(N), np.zeros(N)]    # Klavier offen
mel_muff = [np.zeros(N), np.zeros(N)]    # Klavier gedämpft
bell_bus = [np.zeros(N), np.zeros(N)]
EV808 = []                               # 808-Töne: (Start, Länge, MIDI, gleiten?, Lautstärke)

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

def add_808(tb, name, root):
    for tok in B808[name].split():
        glide = tok.endswith('~'); off, pos = tok.rstrip('~').split('@'); st, ln = map(int, pos.split('/'))
        assert st + ln <= 16 and (root + int(off)) % 12 in MOLL, (name, tok)
        EV808.append((tb + st * STEP, ln * STEP, root + int(off), glide, 1.0))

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

def play_hats(tb, name, gain=1.0, stop=False, open14=False):
    for pos, g in HATS[name]:
        if stop and pos > 8: break
        if open14 and pos == 14:
            put(HO, tb + pos * STEP, 0.6 * gain, -0.3); continue       # offene Hi-Hat
        put(H, tb + pos * STEP + rng.normal(0, 0.002), g * gain, 0.3 if pos == int(pos) else -0.2)

bar0 = 0; verse_no = 0; stats = []
for si, (name, kind, bars) in enumerate(SECTIONS):
    if kind in ("verse", "bassverse"): verse_no += 1
    ev_before = len(EV808); used808 = []; usedhat = []
    for b in range(bars):
        tb = (bar0 + b) * BAR
        q = b % 4; last = (b == bars - 1)
        p = (b // 4) % 2
        if kind == "verse" and verse_no == 2: p = (b // 4 + 1) % 2     # Strophe 2: Muster um 4 Takte versetzt
        if kind == "hook": chord, mel = HOOK_CHORDS[q], HM[b % 8]
        elif kind == "outro": chord, mel = OUTRO_CHORDS[q], OM[q]
        else: chord, mel = VERSE_CHORDS[q], VM[b % 8]
        # Begleitung: im Hook heller, in der Bass-Strophe dunkler und leiser
        cut, pg = {"hook": (1600, 0.085), "bassverse": (700, 0.045)}.get(kind, (900, 0.06))
        pl, pr = pad(CHORD[chord], BAR + 0.3, cut, pg)
        i = int(tb * SR); e = min(N, i + len(pl))
        music_bus[0][i:e] += pl[:e - i]; music_bus[1][i:e] += pr[:e - i]
        # Klavier
        if kind in ("intro", "outro"):
            for st, m, ln in mel: play_piano(mel_muff, tb, st, m, ln)
        elif kind == "verse":
            muffled = 12 <= b <= 14                     # vor dem Hook gedämpft (Spannung, Platz)
            for st, m, ln in mel: play_piano(mel_muff if muffled else mel_open, tb, st, m, ln, VERSE_PIANO)
        elif kind == "hook":
            for st, m, ln in mel:
                play_piano(mel_open, tb, st, m, ln)
                play_piano(mel_open, tb, st, harmony(m, chord), ln, 0.5)   # zweite Stimme
            for st, m, ln in HB[b % 8]: put(bell(m), tb + st * STEP, 1.0, 0.4, bell_bus)
        # Intro: Hi-Hats ab Takt 3, im letzten Takt Einzähler (4 Klatscher)
        if kind == "intro" and b >= 2: play_hats(tb, 'A', 0.6)
        if kind == "intro" and last:
            for k, st in enumerate((0, 4, 8, 12)):
                put(CL1, tb + st * STEP, 0.45 + 0.15 * k, 0.3); put(CL2, tb + st * STEP, 0.45 + 0.15 * k, -0.3)
        # Übergänge: Rauschen vor jedem neuen Teil, Becken am Anfang und alle 8 Takte
        if last and kind in ("intro", "verse", "bassverse"): put(riser(BAR), tb, 1.0)
        if (b == 0 and kind != "intro" and not (kind == "verse" and verse_no == 2)) \
                or (kind == "verse" and verse_no == 2 and b == 4):
            put(CR, tb, 1.0, 0.2)
        elif kind in ("verse", "bassverse") and b == 8:
            put(CR, tb, 0.6, -0.2)
        # Drums und 808
        if kind in ("verse", "hook", "bassverse"):
            stop = kind != "hook" and last                              # Stopp vor dem Hook
            reduced = kind == "verse" and verse_no == 2 and b < 4        # Strophe 2 beginnt reduziert
            seq808 = {"verse": VERSE_808_SEQ, "hook": HOOK_808_SEQ, "bassverse": BASS_808_SEQ}[kind]
            seqhat = {"verse": VERSE_HATS, "hook": HOOK_HATS, "bassverse": BASS_HATS}[kind]
            pname = 'STOP' if stop else ('LONG' if reduced else seq808[p][q])
            hname = seqhat[p][q]
            used808.append(pname); usedhat.append(hname)
            add_808(tb, pname, ROOT[chord])
            for st in KICKS[pname]: kick_at(tb + st * STEP)
            put(S, tb + 8 * STEP, 1.0, -0.05)                            # Snare + Clap auf der 3
            cg = 0.75 if kind == "hook" else 0.5
            put(CL1, tb + 8 * STEP + 0.004, cg, 0.45); put(CL2, tb + 8 * STEP + 0.004, cg, -0.45)
            if pname == 'F1':                                            # Fill: zwei Snares am Ende
                put(S, tb + 14 * STEP, 0.4, 0.1); put(S, tb + 15 * STEP, 0.55, 0.1)
            if pname == 'F2':                                            # Fill: Snare-Wirbel
                for k, st in enumerate((12, 13, 14, 15)): put(S, tb + st * STEP, 0.25 + 0.15 * k, 0.1)
            play_hats(tb, hname, 1.0, stop, kind == "hook" and q == 1)
        if kind == "outro":
            if b == 0: add_808(tb, 'LONG', ROOT[chord]); kick_at(tb)      # letzter 808-Schlag
            if b < 2: play_hats(tb, 'A', 0.5)
    stats.append((name, bars, len(EV808) - ev_before, used808, usedhat))
    bar0 += bars

# 808 als eine durchgehende, einstimmige Basslinie
x808 = render_808(EV808, N) * BASS_GAIN
L += x808; R += x808
del x808

# Klavier: gedämpfte Teile wie aus dem Nebenraum (Tiefpass), dazu Hall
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
wav = os.path.join(outdir, f"Tresor_v6_{BPM}bpm_Am.wav")
w = wave.open(wav, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(pcm.tobytes()); w.close()
mp3 = wav[:-4] + ".mp3"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "256k", mp3], check=True)

# Zeitplan und Bass-Statistik ausgeben
pos = 0
for name, bars, n808, u808, uhat in stats:
    s = pos * BAR
    wechsel = sum(1 for a, b in zip(u808, u808[1:]) if a != b)
    print(f"{int(s // 60)}:{s % 60:04.1f}  {name:12s} {bars:2d} Takte | 808-Töne {n808:3d} "
          f"({n808 / bars:4.1f}/Takt) | Musterwechsel {wechsel:2d} | 808: {' '.join(u808)}")
    pos += bars
print("fertig:", mp3, f"{N / SR:.0f} s")
```
