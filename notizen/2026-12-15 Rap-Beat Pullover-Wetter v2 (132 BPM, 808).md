# Rap-Beat „Pullover-Wetter“ v2 (132 BPM, 808)

Erstellt: 2026-12-15 · Thema: Musik, Beat zum Rappen · Vorgänger: [[2026-12-15 Freestyle-Beat Pullover-Wetter (132 BPM)]]

## Wunsch
„Mehr Bass, und ich will eher rappen.“ Der erste Beat war ein verträumter Indie-Beat zum Freestylen. Version 2 ist ein richtiger Rap-Beat mit derselben Stimmung.

## Was anders ist als in v1
- **Halftime-Groove:** 132 BPM, aber die Snare/Clap kommt nur auf der 3. Es fühlt sich an wie 66 BPM: entspannt rappen oder doppelt so schnell (Double-Time) geht beides.
- **808-Bass** statt kurzer Basstöne: lange, tiefe Töne mit Slides (im 4. Takt jeder Runde rutscht der Bass eine Oktave hoch und zurück), leicht verzerrt, damit man ihn auch am Handy hört.
- **Sidechain:** Die 808 wird bei jedem Kick kurz leiser, damit Kick und Bass sich nicht stapeln.
- **Hi-Hats mit Rolls** (Triolen und 32tel auf der 4), offene Hi-Hat, Crash am Anfang jedes Refrains, Rauschen (Riser) vor den Refrains.
- **Platz für die Stimme:** In der Strophe ist die Gitarre gefiltert, leiser und spielt weniger Töne. Im Refrain ist alles offen, dazu kommen eine Fläche und eine Glocken-Melodie (eigene Melodie aus Akkordtönen).
- **Ablauf wie ein Song** mit Stopps vor jedem Teil.
- **Gitarre sauber gestimmt** (siehe Erkenntnisse).

## Ablauf (3:56)
| Zeit | Teil | Rap-Takte |
|---|---|---|
| 0:00 | Intro: Gitarre, Filter geht langsam auf, Riser | 4 |
| 0:15 | Refrain: alles drin, Glocke, Crash | 8 |
| 0:44 | Strophe 1: Drums, 808, gefilterte Gitarre | 16 |
| 1:42 | Refrain | 8 |
| 2:11 | Strophe 2: mehr Hi-Hats, Snaps, anderer 808-Rhythmus | 16 |
| 3:09 | Refrain | 8 |
| 3:38 | Outro: Gitarre und Fläche, ausblenden | 4 |

Zum Rappen zählt man halb so viele Takte wie im Skript (dort Produzenten-Takte bei 132 BPM). Vor jedem Refrain setzen die Drums 2 Schläge aus, vor jeder Strophe 1 Schlag. In der Mitte der Strophe (nach 8 Rap-Takten) gibt es auch eine kleine Pause.

## Messwerte (v1 gegen v2)
Pegel je Frequenzband in dBFS (RMS), Lautheit nach EBU R128:

| | Lautheit | Sub 20–100 | Bass 100–300 | Mitten 300–2k | Präsenz 2–8k | Höhen 8k+ |
|---|---|---|---|---|---|---|
| v1 Hauptteil | −11,6 LUFS | −17,4 | −25,6 | −25,0 | −30,1 | −47,1 |
| v2 Refrain | −9,9 LUFS | −14,5 | −23,2 | −25,3 | −30,7 | −40,7 |
| v2 Strophe | | −12,6 | −21,4 | −29,1 | −35,9 | −43,3 |

Im Verhältnis zu den Mitten ist der Bass im Refrain etwa 3 dB und in der Strophe etwa 8 dB stärker als in v1. Die 808-Töne wurden nachgemessen (A1 55 Hz, F1 43,7 Hz, C2 65,4 Hz, B1 61,7 Hz, Slide auf B2 123,5 Hz). Spitze der MP3: −1,3 dBFS.

## Erkenntnisse
- **Stimmungsfehler in v1:** Der Karplus-Strong-Zupfklang nutzt eine ganzzahlige Periode, und der Mittelwert-Filter verkürzt sie um ein halbes Sample. Dadurch war der höchste Gitarrenton (E5) in v1 etwa +50 Cent zu hoch, also fast ein Viertelton. In v2 wird jeder Ton nach dem Erzeugen auf die exakte Frequenz umgerechnet. Ergebnis: Abweichung nur noch etwa ±5 Cent.
- **Mehr Bass heißt nicht einfach „808 lauter“:** Im ersten Versuch war die Kick in den Spitzen viel lauter als die 808. Weil der Mix auf die höchste Spitze normalisiert wird, war am Ende alles leiser und der Bass sogar schwächer als in v1. Die Lösung war eine leisere, kürzere Kick, Sidechain und mehr Obertöne in der 808.
- **Limiter:** Bei so viel Bass muss er weich regeln (20 ms Vorlauf, sanfte Rampen), sonst flattert der Bass. Er senkt im Mittel um etwa 4 dB ab.
- **Prüfen ohne Hören:** Lautheit (ffmpeg ebur128), Pegel je Frequenzband, Wellenbild und Tonhöhenmessung der 808 per Autokorrelation.

## Ändern
- Lautstärken: Tabelle `MIX` oben im Skript (Werte in dB). Mehr Bass: `"808"` erhöhen.
- Lauter oder dynamischer: `LIMIT_DB` (mehr = lauter, aber platter) und `DRIVE`
- Ablauf: Liste `SONG`. Rhythmus: `bass_pattern` (808 + Kick) und `hats_for_bar`
- Akkorde `CHORDS`, Basstöne `ROOTS`, Glocken-Melodie `BELL`

Starten: `python beat_rap.py beat_rap.wav` (braucht numpy und scipy), dann `ffmpeg -i beat_rap.wav -b:a 256k beat_rap.mp3`.

## Ideen für später
- Version ohne Glocke im Refrain, falls die Hook gesungen wird
- Tonart an die eigene Stimme anpassen (alle Töne um ein paar Halbtöne verschieben)
- Längere Version mit 3 Strophen, oder eine 8-Takt-Schleife zum Üben

## Skript `beat_rap.py`
```python
# Rap-Beat "Pullover-Wetter" v2 – Halftime-Trap mit viel 808-Bass
# 132 BPM, die Snare kommt nur auf der 3 (fühlt sich an wie 66 BPM), a-Moll
# Ablauf wie ein Song: Intro, Refrain, Strophe, Refrain, Strophe, Refrain, Outro
# Braucht numpy und scipy.  Start: python beat_rap.py beat_rap.wav
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 44100
BPM = 132
BEAT = 60 / BPM
BAR = 4 * BEAT
S16 = BEAT / 4            # ein Sechzehntel
PRE = 0.5                 # Vorlauf in Sekunden
rng = np.random.default_rng(11)

# ---------- Lautstärken (dB) – hier wird gemischt ----------
MIX = {
    "808":     -9.5,  # RMS im ersten Refrain
    "gitarre": -22.0, # RMS im ersten Refrain (in der Strophe automatisch leiser)
    "flaeche": -30.0, # RMS
    "glocke":  -27.0, # RMS
    "kick":    -8.0,  # Spitze
    "clap":    -8.0,  # Spitze
    "hats":   -18.0,  # Spitze
    "perc":   -17.0,  # Spitze
    "fx":     -13.0,  # Spitze (Crash, Riser)
    "hall":    -2.0,  # Hallanteil relativ
}
DRIVE = 1.3           # wie stark der Master in den Soft-Clipper gefahren wird
LIMIT_DB = 5.5        # Verstärkung in den Limiter (mehr = lauter, aber platter)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def db(x): return 10 ** (x / 20)
def _sos(kind, f, o): return butter(o, f, kind, fs=SR, output="sos")
def lp(x, f, o=2): return sosfilt(_sos("lowpass", f, o), x)
def hp(x, f, o=2): return sosfilt(_sos("highpass", f, o), x)
def bp(x, f1, f2, o=2): return sosfilt(_sos("bandpass", [f1, f2], o), x)
def lp0(x, f, o=2): return sosfiltfilt(_sos("lowpass", f, o), x)   # ohne Phasenversatz
def norm(x): return x / (np.abs(x).max() + 1e-12)
def rms(x): return np.sqrt(np.mean(x ** 2)) + 1e-12

# ---------- Musik ----------
CHORDS = [[57, 64, 69, 72, 76],   # Am
          [53, 60, 64, 69, 72],   # Fmaj7
          [48, 55, 64, 67, 72],   # C
          [47, 55, 62, 67, 71]]   # G/B
ROOTS = [33, 29, 36, 35]          # 808-Töne: A1, F1, C2, B1
HOOK_PAT = [0, 2, 3, 4, 2, 3, 1, 3]           # Gitarre im Refrain (Achtel)
VERSE_PAT = [0, 2, 3, None, 4, 3, None, 2]    # Strophe: mehr Lücken für die Stimme
BELL = [[(0, 76, 6), (6, 74, 2), (8, 72, 8)],  # Glocken-Melodie im Refrain (Schritt, Ton, Länge)
        [(0, 69, 6), (6, 72, 2), (8, 76, 8)],
        [(0, 79, 6), (6, 76, 2), (8, 72, 8)],
        [(0, 74, 6), (6, 71, 2), (8, 67, 4), (12, 71, 4)]]

# Takte hier = Produzenten-Takte bei 132 BPM. Zum Rappen zählt man halb so viele:
# Intro 4, Refrain 8, Strophe 16 Rap-Takte.
SONG = [("intro", 8), ("hook", 16), ("verse", 32), ("hook", 16),
        ("verse", 32), ("hook", 16), ("outro", 8)]

# ---------- Instrumente ----------
_pl = {}
def pluck(m, dur=2.4):
    """Gezupfte Gitarre (Karplus-Strong), per Nachstimmen exakt gestimmt."""
    if m in _pl: return _pl[m]
    f = hz(m)
    p = int(round(SR / f + 0.5))          # wirksame Periode ist p - 0.5
    f_gen = SR / (p - 0.5)
    n = int(dur * SR)
    n_gen = int(n * f / f_gen) + 2
    buf = np.convolve(rng.uniform(-1, 1, p), [0.5, 0.5], "same")
    buf -= buf.mean()
    out = np.zeros(n_gen + p)
    k = 0
    while k < n_gen:
        out[k:k + p] = buf
        buf = 0.996 * 0.5 * (buf + np.roll(buf, -1))
        k += p
    y = np.interp(np.arange(n) * (f / f_gen), np.arange(len(out)), out)
    y *= np.exp(-np.arange(n) / SR * 1.2)
    _pl[m] = y
    return y

def bell(m, dur=1.8):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    mod = 1.3 * np.exp(-t * 5) * np.sin(2 * np.pi * 2 * f * t)
    s = np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 2.0)
    s += 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 7)
    return s * np.minimum(1, t / 0.004)

def pad(notes, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in notes:
        for det in (-0.1, 0.1):
            s += 2 * ((hz(m) * (1 + det / 100) * t + rng.uniform()) % 1) - 1
    s = lp(s, 1800)
    a = 0.25
    return s * np.minimum(1, t / a) * np.minimum(1, np.maximum(0, dur - t) / a)

def make_kick():
    n = int(0.3 * SR); t = np.arange(n) / SR
    f = 55 + 170 * np.exp(-t * 40)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18)
    click = hp(rng.uniform(-1, 1, n), 2500) * np.exp(-t * 350)
    return norm(np.tanh(2.5 * (body + 0.5 * click)))

def make_clap():
    n = int(0.5 * SR); t = np.arange(n) / SR
    noise = bp(rng.uniform(-1, 1, n), 900, 4000)
    env = np.zeros(n)
    for d in (0.0, 0.009, 0.018):
        env = np.maximum(env, (t >= d) * np.exp(-np.maximum(t - d, 0) * 160))
    env = np.maximum(env, (t >= 0.027) * np.exp(-np.maximum(t - 0.027, 0) * 14) * 0.8)
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28) * 0.6
    wires = hp(rng.uniform(-1, 1, n), 5000) * np.exp(-t * 25) * 0.3
    return norm(noise * env + body + wires)

HATF = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]   # metallische Frequenzen wie bei der 808
def make_hat(dur, dec):
    n = int(dur * SR); t = np.arange(n) / SR
    sq = sum(np.sign(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))) for f in HATF)
    x = hp(sq / 6 + 0.6 * rng.uniform(-1, 1, n), 7000, 4) * np.exp(-t * dec)
    return norm(x * np.minimum(1, t / 0.0005))

def make_snap():
    n = int(0.12 * SR); t = np.arange(n) / SR
    return norm(bp(rng.uniform(-1, 1, n), 1800, 3200) * np.exp(-t * 60))

def make_crash():
    n = int(2.5 * SR); t = np.arange(n) / SR
    sq = sum(np.sign(np.sin(2 * np.pi * f * 1.7 * t)) for f in HATF)
    x = hp(0.7 * rng.uniform(-1, 1, n) + 0.3 * sq / 6, 4500) * np.exp(-t * 1.8)
    return norm(x * np.minimum(1, t / 0.002))

def make_riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    a = t / dur
    return norm((lp(noise, 900) * (1 - a) + hp(noise, 2500) * a) * a ** 2)

KICK, CLAP, SNAP, CRASH = make_kick(), make_clap(), make_snap(), make_crash()
HAT, OHAT = make_hat(0.08, 60), make_hat(0.4, 9)

def render_808(events, N):
    """events: (zeit, midi, dauer, glide). Einstimmig: ein neuer Ton schneidet den alten ab."""
    freq = np.zeros(N); amp = np.zeros(N)
    prev_f = None
    for t, m, dur, glide in sorted(events):
        i0 = int(round(t * SR))
        n_on, n_rel = int(dur * SR), int(0.03 * SR)
        n = min(n_on + n_rel, N - i0)
        tt = np.arange(n) / SR
        ft = hz(m)
        a0 = amp[i0 - 1] if i0 > 0 else 0.0
        if glide and prev_f:
            f = prev_f * (ft / prev_f) ** np.minimum(1, tt / 0.07)   # Slide
            env = a0 * np.exp(-tt * 0.8)
        else:
            f = ft * (1 + 0.35 * np.exp(-tt * 45))                   # kurzer "Knack"
            env = (a0 + (1 - a0) * np.minimum(1, tt / 0.003)) * np.exp(-tt * 0.8)
        env = env * np.clip((n_on + n_rel - np.arange(n)) / n_rel, 0, 1)
        freq[i0:i0 + n] = f
        amp[i0:i0 + n] = env
        prev_f = ft
    s = np.sin(2 * np.pi * np.cumsum(freq) / SR) * amp
    sat = np.tanh(4.5 * s) / np.tanh(4.5)   # Obertöne, damit man den Bass auch am Handy hört
    return lp(hp(0.35 * s + 0.65 * sat, 28), 3000)

def bass_pattern(p, r, sec, occ):
    """808 + Kick pro Takt: (Schritt, Ton, Länge, Slide, Kick)."""
    if p == 0:
        return [(0, r, 10, 0, 1), (10, r, 6, 0, 1)]
    if p == 1:
        if sec == "verse" and occ == 2:
            return [(0, r, 3, 0, 1), (3, r, 7, 0, 1), (10, r, 6, 0, 1)]
        return [(0, r, 7, 0, 1), (7, r, 3, 0, 1), (10, r, 6, 0, 1)]
    if p == 2:
        return [(0, r, 11, 0, 1), (11, r, 5, 0, 1)]
    return [(0, r, 6, 0, 1), (6, r, 4, 0, 1), (10, r + 12, 3, 1, 0), (13, r, 3, 1, 0)]

def hats_for_bar(sec, b, occ):
    """Hi-Hats pro Takt: (Schritt, Lautstärke, offen)."""
    hits = []
    if sec == "hook":
        for s in range(16):
            hits.append((s, [1.0, 0.45, 0.7, 0.45][s % 4], False))
        if b % 2 == 1:   # Roll auf der 4
            hits = [h for h in hits if h[0] < 12]
            if b % 4 == 1:
                hits += [(12 + k * 4 / 6, 0.5 + 0.08 * k, False) for k in range(6)]   # Triolen
            else:
                hits += [(12 + k * 0.5, 0.35 + 0.08 * k, False) for k in range(8)]    # 32tel
        if b % 4 == 2:
            hits = [h for h in hits if h[0] != 14] + [(14, 0.6, True)]
    else:
        for s in range(0, 16, 2):
            hits.append((s, 1.0 if s % 4 == 0 else 0.6, False))
        if b % 2 == 1:
            hits += [(7, 0.35, False), (15, 0.35, False)]
        if occ == 2 and b % 4 == 2:   # zweite Strophe: mehr Sechzehntel
            hits += [(s, 0.3, False) for s in (1, 3, 5, 9, 11, 13)]
        if b % 4 == 3:   # Triolen-Roll auf der 4
            hits = [h for h in hits if h[0] < 12]
            hits += [(12 + k * 4 / 6, 0.4 + 0.1 * k, False) for k in range(6)]
    return hits

# ---------- Ablauf ----------
total_bars = sum(n for _, n in SONG)
N = int((PRE + total_bars * BAR + 4) * SR)
def z(): return np.zeros(N)
gtL, gtR, pdL, pdR = z(), z(), z(), z()
bel, kick, clap, hats, perc, fx = z(), z(), z(), z(), z(), z()
ev808, kick_t = [], []
bright_pts, gain_pts = [], []        # Gitarren-Automation: 0 dumpf, 1 gefiltert, 2 offen
sections = []

def put(buf, sig, t, g=1.0):
    i = int(round(t * SR))
    if 0 <= i < len(buf):
        s = sig[: len(buf) - i]
        buf[i:i + len(s)] += s * g

def put2(L, R, sig, t, g=1.0, pan=0.0):
    put(L, sig, t, g * np.sqrt(1 - pan))
    put(R, sig, t, g * np.sqrt(1 + pan))

bar, count = 0, {}
for si, (sec, nb) in enumerate(SONG):
    count[sec] = count.get(sec, 0) + 1
    occ = count[sec]
    nxt = SONG[si + 1][0] if si + 1 < len(SONG) else None
    ts, te = PRE + bar * BAR, PRE + (bar + nb) * BAR
    sections.append((sec, ts, te))
    if sec == "intro":
        bright_pts += [(ts, 0.0), (te - 0.05, 1.7)]; gain_pts += [(ts, 0.9), (te - 0.05, 0.9)]
        put(fx, make_riser(2 * BAR), te - 2 * BAR, 0.8)
    elif sec == "hook":
        bright_pts += [(ts, 2.0), (te - 0.05, 2.0)]; gain_pts += [(ts, 1.0), (te - 0.05, 1.0)]
        put(fx, CRASH, ts, 1.0); put(fx, CRASH, ts + 8 * BAR, 0.5)
    elif sec == "verse":
        bright_pts += [(ts, 1.0), (te - BAR, 1.0), (te - 0.05, 1.8)]
        gain_pts += [(ts, 0.8), (te - BAR, 0.8), (te - 0.05, 0.92)]
        put(fx, make_riser(BAR), te - BAR, 0.7)
    elif sec == "outro":
        bright_pts += [(ts, 2.0), (te, 0.2)]; gain_pts += [(ts, 1.0), (te, 0.8)]
        put(fx, CRASH, ts, 0.8)

    for b in range(nb):
        t0 = PRE + bar * BAR
        ci = p = b % 4
        ch, root = CHORDS[ci], ROOTS[ci]
        last = b == nb - 1
        # Gitarre
        pat = VERSE_PAT if sec == "verse" else HOOK_PAT
        for e, idx in enumerate(pat):
            if idx is None: continue
            if sec == "outro" and last and e > 0: break
            tt = t0 + e * 2 * S16 + rng.normal(0, 0.004)
            put2(gtL, gtR, pluck(ch[idx]), tt, 0.32 if e % 2 == 0 else 0.24, -0.5 + idx / 4)
        # Fläche und Glocke
        if sec in ("hook", "outro") or (sec == "intro" and b >= 4):
            put2(pdL, pdR, pad(ch[1:4], BAR + 0.5), t0, 1.0 if sec != "intro" else 0.6)
        if sec == "hook":
            for st, m, ln in BELL[ci]:
                put(bel, bell(m), t0 + st * S16, 0.8 if ln >= 6 else 0.6)
        # Drums und 808 nur in Refrain und Strophe
        if sec in ("hook", "verse"):
            cut = 16
            if last and nxt == "hook": cut = 8              # Stopp vor dem Refrain
            elif last and nxt == "verse": cut = 12          # kurzer Stopp vor der Strophe
            elif sec == "verse" and b % 16 == 15: cut = 12  # kleine Pause nach 8 Rap-Takten
            for st, m, ln, gl, kk in bass_pattern(p, root, sec, occ):
                if st >= cut: continue
                ev808.append((t0 + st * S16, m, min(ln, cut - st) * S16, bool(gl)))
                if kk:
                    put(kick, KICK, t0 + st * S16, 1.0); kick_t.append(t0 + st * S16)
            if 8 < cut:
                put(clap, CLAP, t0 + 8 * S16, 1.0)
            if sec == "hook" and p == 3 and 15 < cut:
                put(clap, CLAP, t0 + 15 * S16, 0.3)
            for st, g, op in hats_for_bar(sec, b, occ):
                if st < cut:
                    put(hats, OHAT if op else HAT, t0 + st * S16 + rng.normal(0, 0.002),
                        g * rng.uniform(0.85, 1.0) * (1.4 if sec == "verse" else 1.0))
            if sec == "verse" and occ == 2 and b % 2 == 1 and cut == 16:
                put(perc, SNAP, t0 + 6 * S16, 0.8); put(perc, SNAP, t0 + 14 * S16, 0.5)
        bar += 1

# ---------- Effekte und Mischung ----------
def chorus(x, rate, depth_ms, base_ms):
    n = np.arange(len(x))
    d = (base_ms + depth_ms * np.sin(2 * np.pi * rate * n / SR)) * SR / 1000
    return 0.6 * x + 0.5 * np.interp(n - d, n, x)

def conv(x, ir, block=1 << 16):
    """Hall per FFT-Faltung in Blöcken."""
    m = len(ir); F = 1 << int(np.ceil(np.log2(block + m - 1)))
    IR = np.fft.rfft(ir, F); y = np.zeros(len(x) + m)
    for s in range(0, len(x), block):
        seg = x[s:s + block]
        if not seg.any(): continue
        yb = np.fft.irfft(np.fft.rfft(seg, F) * IR, F)[: len(seg) + m - 1]
        y[s:s + len(yb)] += yb
    return y[: len(x)]

def make_ir(secs, seed):
    r = np.random.default_rng(seed)
    n = int(secs * SR); t = np.arange(n) / SR
    ir = lp(r.uniform(-1, 1, n), 5000) * np.exp(-t * 3.0)
    ir[: int(0.02 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2))

def shift(x, secs):
    k = int(secs * SR); return np.concatenate([np.zeros(k), x[:-k]])

tsec = np.arange(N) / SR
br = np.interp(tsec, *zip(*bright_pts))
ga = np.interp(tsec, *zip(*gain_pts))
def brightness(x):
    d, m = lp0(x, 450), lp0(x, 3500)
    return (d * np.clip(1 - br, 0, 1) + m * (1 - np.clip(np.abs(br - 1), 0, 1))
            + x * np.clip(br - 1, 0, 1))

gtL = brightness(chorus(gtL, 0.8, 2.5, 8)) * ga
gtR = brightness(chorus(gtR, 0.9, 2.5, 10)) * ga
belL = bel + 0.35 * shift(bel, 3 * S16)   # Echo links und rechts versetzt
belR = bel + 0.35 * shift(bel, 6 * S16)
bas = render_808(ev808, N)
# Sidechain: die 808 weicht bei jedem Kick kurz aus, damit sich beide nicht stapeln
duck = np.ones(N)
kern = 1 - 0.55 * np.exp(-np.arange(int(0.2 * SR)) / SR / 0.035)
for tk in kick_t:
    i = int(round(tk * SR)); n = min(len(kern), N - i)
    duck[i:i + n] = np.minimum(duck[i:i + n], kern[:n])
bas *= duck

# Pegel nach Messung im ersten Refrain setzen
h0, h1 = [(int(a * SR), int(b * SR)) for s, a, b in sections if s == "hook"][0]
def lvl_rms(*x): return np.sqrt(np.mean([rms(v[h0:h1]) ** 2 for v in x]))
def lvl_pk(x): return np.abs(x).max() + 1e-12
g = db(MIX["808"]) / lvl_rms(bas); bas *= g
g = db(MIX["gitarre"]) / lvl_rms(gtL, gtR); gtL *= g; gtR *= g
g = db(MIX["flaeche"]) / lvl_rms(pdL, pdR); pdL *= g; pdR *= g
g = db(MIX["glocke"]) / lvl_rms(belL, belR); belL *= g; belR *= g
for name, x in (("kick", kick), ("clap", clap), ("hats", hats), ("perc", perc), ("fx", fx)):
    x *= db(MIX[name]) / lvl_pk(x)

# Gemeinsamer Hall
sendL = 0.55 * gtL + 0.5 * pdL + 0.8 * belL + 0.15 * clap
sendR = 0.55 * gtR + 0.5 * pdR + 0.8 * belR + 0.15 * clap
hw = db(MIX["hall"])
rvL, rvR = conv(sendL, make_ir(2.6, 1)) * hw, conv(sendR, make_ir(2.6, 2)) * hw

mono = kick + clap + hats + perc + fx + bas
L = mono + gtL + pdL + belL + rvL
R = mono + gtR + pdR + belR + rvR

# Master: Tiefen-Schutz, Soft-Clipper, auf -1 dB
def softclip(x, thr=0.8):
    a = np.abs(x); y = x.copy(); o = a > thr
    y[o] = np.sign(x[o]) * (thr + (1 - thr) * np.tanh((a[o] - thr) / (1 - thr)))
    return y
def limiter(L, R, gain_db, ceil_db=-2.0, la_ms=20, hold_ms=60):
    """Lookahead-Limiter: keine Spitze über ceil_db."""
    L, R = L * db(gain_db), R * db(gain_db)
    g = np.minimum(1.0, db(ceil_db) / (np.maximum(np.abs(L), np.abs(R)) + 1e-12))
    la, hold = int(la_ms * SR / 1000), int(hold_ms * SR / 1000)
    g = minimum_filter1d(g, size=la + hold + 1, origin=(hold - la) // 2)  # Fenster [n-hold, n+la]
    g = uniform_filter1d(uniform_filter1d(g, size=la), size=la)   # weiche Rampen, Spitzen bleiben sicher
    act = g < 0.999
    print(f"  Limiter: wirkt bei {100 * act.mean():.0f} % der Zeit, im Mittel {-20 * np.log10(g[act]).mean():.1f} dB, max {-20 * np.log10(g.min()):.1f} dB")
    return L * g, R * g
L, R = hp(L, 25), hp(R, 25)
pk = max(np.abs(L).max(), np.abs(R).max())
L, R = softclip(L / pk * DRIVE), softclip(R / pk * DRIVE)
L, R = limiter(L, R, LIMIT_DB)

end = int((PRE + total_bars * BAR + 3.0) * SR)
L, R = L[:end], R[:end]
fade = int(3.5 * SR)
L[-fade:] *= np.linspace(1, 0, fade) ** 2; R[-fade:] *= np.linspace(1, 0, fade) ** 2
pk = max(np.abs(L).max(), np.abs(R).max())
out = np.stack([L, R], 1) / pk * db(-2.0)
pcm = np.round(out * 32767).astype(np.int16)
fn = sys.argv[1] if len(sys.argv) > 1 else "beat_rap.wav"
with wave.open(fn, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"{fn}: {len(pcm) / SR:.1f} s, {total_bars} Takte, {BPM} BPM")
for s, a, b in sections:
    print(f"  {s:6s} ab {int(a // 60)}:{int(a % 60):02d}")
```

## Prüfskript `analyse.py`
```python
import numpy as np, wave, sys, subprocess, re
def load(fn):
    w = wave.open(fn); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
    return x, w.getframerate()
def lufs(fn):
    o = subprocess.run(["ffmpeg", "-nostats", "-i", fn, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    o = o[o.rfind("Summary"):]
    return re.search(r"I:\s+(-?[\d.]+)", o).group(1), re.search(r"Peak:\s+(-?[\d.]+)", o).group(1)
B = [(20,100,"Sub"),(100,300,"Bass"),(300,2000,"Mitten"),(2000,8000,"Praesenz"),(8000,20000,"Hoehen")]
def band_levels(x, sr, a, b):
    seg = x[int(a*sr):int(b*sr)].mean(1)
    S = np.abs(np.fft.rfft(seg))**2 / len(seg)**2 * 2; f = np.fft.rfftfreq(len(seg), 1/sr)
    return [10*np.log10(S[(f>=lo)&(f<hi)].sum()/2 + 1e-12) for lo, hi, _ in B]
print("Pegel je Band in dBFS (RMS):", " | ".join(n for _,_,n in B))
for fn, parts in [("beat.wav", [("Hauptteil", 30, 40)]),
                  ("beat_rap.wav", [("Refrain", 20, 40), ("Strophe", 50, 80), ("Strophe2", 140, 170), ("Intro", 2, 13)])]:
    x, sr = load(fn)
    I, P = lufs(fn)
    print(f"{fn}: {I} LUFS, Spitze {P} dBTP")
    for name, a, b in parts:
        print(f"   {name:9s}", "  ".join(f"{v:6.1f}" for v in band_levels(x, sr, a, b)))
x, sr = load("beat_rap.wav")
print("Samples am Anschlag (>= -0.1 dBFS):", int((np.abs(x) >= 10**(-0.1/20)).sum()))
```
