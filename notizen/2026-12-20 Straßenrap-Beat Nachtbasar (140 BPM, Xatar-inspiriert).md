# Straßenrap-Beat „Nachtbasar“ (140 BPM, Xatar-inspiriert)

Erstellt: 2026-12-20 · Thema: Musik, Beat zum Freestylen · Vorgänger: [[2026-12-15 Rap-Beat Pullover-Wetter v2 (132 BPM, 808)]], [[2026-12-15 Freestyle-Beat Pullover-Wetter (132 BPM)]]

## Wunsch
„Ein Xatar-inspirierter Beat mit genug Bass, der sich geil anhört, damit man darauf freestylen kann.“

## Was hier „Xatar-inspiriert“ heißt
Typische Zutaten aus deutschem Straßenrap mit orientalischem Einschlag. Nichts davon ist aus einem echten Song kopiert, alle Melodien und Klänge sind selbst gebaut, keine Samples.
- **Tonart e-Moll harmonisch** (E F# G A B C D#): Der Schritt C → D# klingt nach Basar und Orient. Akkorde Em – C – Am – H-Dur.
- **Ney-Flöte** als Hauptmelodie: mit Vorschlägen (kurzer Nachbarton vor der Note), Gleiten zwischen den Tönen, Vibrato und Atemgeräusch.
- **Saz (Bağlama):** zwei leicht verstimmte Saiten, Tremolo auf langen Tönen. Im A-Teil spielt sie die Flötenmelodie mit, im B-Teil ein eigenes kurzes Motiv.
- **Darbuka** (Doum, Tek, Ka) und **Riq** (Schellentrommel) für den orientalischen Groove.
- **Dunkler Männerchor** („oh“), **Streicher** und ein **Orchester-Stoß** alle 4 Takte für die düstere, epische Stimmung.
- **Harte Trap-Drums:** Kick, Snare mit Clap auf der 3, Hi-Hat-Rolls. Dazu die **808** mit Slides: Im 4. Takt rutscht sie hoch auf H2 und dann tief hinunter auf E1.
- **Effekte:** Impact mit Sub-Boom auf jedem Drop, rückwärts laufendes Becken davor, **Tape-Stop** vor der Pause.

## Ablauf (3:23)
| Zeit | Teil | Rap-Takte |
|---|---|---|
| 0:00 | Intro: Flöte, Streicher, Chor, Filter öffnet sich, Darbuka kommt dazu | 4 |
| 0:14 | A: voller Beat mit Flöte + Saz, Riq, Orchester-Stoß | 8 |
| 0:41 | B: Flöte raus, Saz-Motiv nur in der ersten Takthälfte, volle Darbuka, Hi-Hats in Sechzehnteln | 8 |
| 1:09 | A | 8 |
| 1:36 | B, am Ende Tape-Stop | 8 |
| 2:03 | Pause: kein Bass, keine Drums, Streicher und Chor schwellen an, dann die Flöte | 2 |
| 2:10 | A, die Flöte bekommt eine dunkle Rohrblatt-Stimme eine Oktave tiefer dazu | 8 |
| 2:38 | B | 8 |
| 3:05 | Outro: letzter 808-Schlag, Flöte endet auf dem Grundton E | 4 |

140 BPM im Halftime-Groove: Die Snare kommt nur auf der 3, es fühlt sich an wie 70 BPM. Zum Rappen zählt man halb so viele Takte wie im Skript. Vor jedem A-Teil setzen die Drums einen Schlag aus, vom A- in den B-Teil gibt es einen Snare-Wirbel.

## Messwerte
Pegel je Frequenzband in dBFS (RMS), Lautheit nach EBU R128:

| | Lautheit | Sub 20–100 | Bass 100–300 | Mitten 300–2k | Präsenz 2–8k | Höhen 8k+ |
|---|---|---|---|---|---|---|
| Rap-Beat v2 Refrain | −9,9 LUFS | −14,5 | −23,2 | −25,3 | −30,7 | −40,7 |
| Nachtbasar A-Teil | −10,1 LUFS | −14,8 | −23,0 | −22,3 | −32,2 | −37,1 |
| Nachtbasar B-Teil | | −13,3 | −23,0 | −26,5 | −29,9 | −35,6 |

- Bass auf dem Niveau des Rap-Beats v2 (die Version, bei der „mehr Bass“ gewünscht war)
- Echte Spitze −1,0 dBTP (MP3: −0,5 dBFS, keine Übersteuerung)
- Flöte: alle Töne gemessen, Abweichung höchstens 8 Cent (gewolltes Schwanken). Saz exakt gestimmt.
- Mono (Handy-Lautsprecher): A- und B-Teil verlieren nur 0,1–0,3 dB
- Keine Knackser in Intro, Pause und Outro (Suche nach kurzen Spitzen über 9 kHz)

## Erkenntnisse
- **Ruhige Teile müssen leiser gemischt werden.** Der Limiter drückt die vollen Teile um etwa 5 dB, die ruhigen nicht. Ohne Ausgleich war das Intro lauter als der Drop. Lösung: Intro, Pause und Outro auf etwa die Hälfte der Lautstärke.
- **Eine reine Flöte bringt kaum Glanz.** Der A-Teil war im Präsenzbereich 8 dB zu dunkel. Die Saz, die die Melodie mitspielt, und der Riq haben das behoben, und das klingt dabei auch noch orientalischer.
- **Spitzen zwischen den Samples:** Auf die Sample-Spitze normiert lagen die echten Spitzen bis zu 2 dB höher. Lösung: Der Limiter misst 4-fach überabgetastet (True Peak).
- **Doum nicht auf den Kick legen:** Tiefe Darbuka, Kick und 808 gleichzeitig ergeben Spitzen, und der Limiter muss bis zu 10 dB arbeiten. Die Doum-Schläge liegen jetzt auf freien Stellen.
- **Tape-Stop:** Nach dem Stopp lief im Originalsignal der Hall weiter und setzte mit einem Knackser ein. Lösung: Danach 1,2 s sanft einblenden.
- **Prüfen ohne Hören:** Lautheit, Frequenzbänder, Wellenbild, Spektrum, Tonhöhenmessung (Autokorrelation), Knackser-Suche und Mono-Test.

## Ändern
- Lautstärken: Tabelle `MIX` (dB). Mehr Bass: `"808"` erhöhen. Lauter: `LIMIT_DB`.
- Melodie: `MEL` (Schritt, Ton, Länge, Vorschlag). Saz-Motiv: `SAZ`. Darbuka: `DARB_LIGHT`, `DARB_FULL`.
- Ablauf: `SONG`. Rhythmus von 808 und Kick: `bass_pattern`, Hi-Hats: `hats_for_bar`.
- Tonart verschieben: alle Zahlen in `CHORDS`, `CHOIR`, `ROOTS`, `BRASS`, `MEL`, `SAZ` um gleich viele Halbtöne ändern.

Starten: `python beat_nachtbasar.py nachtbasar.wav` (braucht numpy und scipy, dauert etwa 45 s), danach `ffmpeg -i nachtbasar.wav -b:a 256k nachtbasar.mp3`.

## Ideen für später
- Eine Version nur mit dem B-Teil als Endlosschleife zum Üben
- Härtere Variante mit verzerrter Zurna statt Ney
- Tonart an die eigene Stimme anpassen

## Skript `beat_nachtbasar.py`
```python
# Beat "Nachtbasar" – düsterer Straßenrap-Beat mit orientalischer Flöte, Saz, Darbuka und schwerer 808
# Inspiriert vom Sound deutscher Straßenrap-Beats (Richtung Xatar). Alle Melodien und Klänge sind eigen,
# keine Samples. 140 BPM im Halftime-Groove (fühlt sich an wie 70 BPM), e-Moll harmonisch.
# Braucht numpy und scipy.  Start: python beat_nachtbasar.py nachtbasar.wav
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 44100
BPM = 140
BEAT = 60 / BPM
BAR = 4 * BEAT
S16 = BEAT / 4            # ein Sechzehntel
PRE = 0.5                 # Vorlauf in Sekunden
rng = np.random.default_rng(23)

# ---------- Lautstärken (dB) – hier wird gemischt ----------
MIX = {
    "808":       -9.5,  # RMS im ersten A-Teil
    "floete":   -21.0,  # RMS im ersten A-Teil
    "saz":      -20.0,  # RMS im ersten B-Teil
    "streicher": -28.0, # RMS im ersten A-Teil
    "chor":     -29.0,  # RMS im ersten A-Teil
    "blech":    -12.0,  # Spitze (Orchester-Stoß)
    "kick":      -8.0,  # Spitze
    "snare":     -7.0,  # Spitze
    "clap":     -11.0,  # Spitze
    "hats":     -16.0,  # Spitze
    "darbuka":  -12.0,  # Spitze
    "fx":       -12.0,  # Spitze (Impact, Crash, Riser)
    "hall":      -2.0,  # Hallanteil relativ
}
DRIVE = 1.3           # wie stark der Master in den Soft-Clipper gefahren wird
LIMIT_DB = 6.0        # Verstärkung in den Limiter (mehr = lauter, aber platter)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def db(x): return 10 ** (x / 20)
def _sos(kind, f, o): return butter(o, f, kind, fs=SR, output="sos")
def lp(x, f, o=2): return sosfilt(_sos("lowpass", f, o), x)
def hp(x, f, o=2): return sosfilt(_sos("highpass", f, o), x)
def bp(x, f1, f2, o=2): return sosfilt(_sos("bandpass", [f1, f2], o), x)
def lp0(x, f, o=2): return sosfiltfilt(_sos("lowpass", f, o), x)   # ohne Phasenversatz
def norm(x): return x / (np.abs(x).max() + 1e-12)
def rms(x): return np.sqrt(np.mean(x ** 2)) + 1e-12

# ---------- Musik: e-Moll harmonisch (E F# G A B C D#) ----------
CHORDS = [[52, 55, 59, 64],   # Em  (Streicher)
          [48, 52, 55, 60],   # C
          [45, 52, 57, 60],   # Am
          [47, 51, 54, 59]]   # H-Dur (B) mit D#: der orientalische Moment
CHOIR = [[52, 55, 59], [52, 55, 60], [52, 57, 60], [51, 54, 59]]   # Männerchor "oh"
ROOTS = [28, 36, 33, 35]      # 808: E1, C2, A1, B1
BRASS = [40, 47, 52, 55]      # Orchester-Stoß auf Em: E2 B2 E3 G3

# Flöten-Melodie, 8 Takte: (Schritt, Ton, Länge in Sechzehnteln, Vorschlag-Ton)
MEL = [
    [(0, 71, 6, 72), (6, 72, 2, 0), (8, 71, 2, 0), (10, 69, 2, 0), (12, 67, 4, 0)],
    [(0, 67, 2, 0), (2, 66, 2, 0), (4, 67, 4, 0), (8, 64, 7, 0)],
    [(0, 72, 4, 71), (4, 75, 2, 0), (6, 76, 2, 0), (8, 75, 2, 0), (10, 72, 2, 0), (12, 71, 4, 0)],
    [(0, 72, 2, 0), (2, 71, 2, 0), (4, 72, 2, 0), (6, 75, 2, 0), (8, 71, 7, 72)],
    [(0, 71, 6, 72), (6, 72, 2, 0), (8, 71, 2, 0), (10, 69, 2, 0), (12, 67, 4, 0)],
    [(0, 67, 2, 0), (2, 66, 2, 0), (4, 67, 4, 0), (8, 64, 7, 0)],
    [(0, 76, 4, 75), (4, 75, 2, 0), (6, 76, 2, 0), (8, 79, 4, 0), (12, 78, 2, 0), (14, 76, 2, 0)],
    [(0, 75, 6, 0), (6, 72, 2, 0), (8, 71, 7, 72)],
]
OUTRO_END = [[(0, 76, 4, 75), (4, 75, 2, 0), (6, 72, 2, 0), (8, 71, 8, 0)],
             [(0, 64, 14, 66)]]   # Schluss auf dem Grundton E
# Saz-Motiv in den B-Teilen, nur in der ersten Takthälfte (Platz für die Stimme):
# (Schritt, Ton, Länge, Tremolo)
SAZ = [[(0, 64, 2, 0), (2, 63, 1, 0), (3, 64, 1, 0), (4, 67, 2, 0), (6, 66, 2, 0)],
       [(0, 64, 2, 0), (2, 63, 1, 0), (3, 64, 1, 0), (4, 60, 4, 1)],
       [(0, 72, 2, 0), (2, 71, 1, 0), (3, 72, 1, 0), (4, 69, 4, 1)],
       [(0, 71, 2, 0), (2, 72, 1, 0), (3, 71, 1, 0), (4, 75, 2, 0), (6, 71, 2, 0)]]
# Darbuka: D = Doum (tief), T = Tek (hell), K = Ka (leiser, dunkler)
DARB_LIGHT = [(3, "T", 0.5), (6, "K", 0.35), (7, "T", 0.5), (11, "K", 0.35), (14, "T", 0.5), (15, "K", 0.3)]
DARB_FULL = [(2, "T", 0.6), (4, "D", 0.55), (6, "T", 0.7), (9, "K", 0.35), (11, "T", 0.5),
             (12, "D", 0.45), (14, "T", 0.6), (15, "K", 0.35)]   # Doum nie auf einem Kick

# Takte = Produzenten-Takte bei 140 BPM. Zum Rappen zählt man halb so viele:
# Intro 4, A 8, B 8, Pause 2, Outro 4 Rap-Takte.
SONG = [("intro", 8), ("A", 16), ("B", 16), ("A", 16), ("B", 16), ("break", 4),
        ("A", 16), ("B", 16), ("outro", 8)]

# ---------- Instrumente ----------
def render_lead(notes, N, reed=False):
    """Ney-Flöte mit Vorschlägen, Gleiten und Vibrato. reed=True: dunkles Rohrblatt eine Oktave tiefer.
    notes: (start_s, dauer_s, midi, vorschlag_midi oder 0)."""
    f0 = np.zeros(N); amp = np.zeros(N)
    groups = []
    for nt in sorted(notes):
        if groups and abs(nt[0] - (groups[-1][-1][0] + groups[-1][-1][1])) < 0.005:
            groups[-1].append(nt)          # gebunden (legato)
        else:
            groups.append([nt])
    REL = 0.08
    starts = []
    for g in groups:
        prev = None
        for j, (st, du, m, gr) in enumerate(g):
            i0 = int(round(st * SR))
            n = min(int(round((du + (REL if j == len(g) - 1 else 0)) * SR)), N - i0)
            tt = np.arange(n) / SR
            ft = hz(m)
            if gr:
                fg = hz(gr)
                f = fg * (ft / fg) ** np.clip((tt - 0.05) / 0.03, 0, 1)    # Vorschlag
            elif prev is not None:
                f = prev * (ft / prev) ** np.clip(tt / 0.035, 0, 1)        # Gleiten
            else:
                f = np.full(n, ft)
            if du >= 0.35:
                depth = 25 * np.clip((tt - 0.15) / 0.3, 0, 1)              # Vibrato in Cent
                f = f * 2 ** (depth * np.sin(2 * np.pi * 5.3 * tt + rng.uniform(0, 6.28)) / 1200)
            f0[i0:i0 + n] = f
            prev = ft
        g0, g1 = g[0][0], g[-1][0] + g[-1][1]
        i0 = int(round(g0 * SR)); n = min(int(round((g1 - g0 + REL) * SR)), N - i0)
        tt = np.arange(n) / SR
        env = np.minimum(1, tt / 0.07) * np.clip((g1 - g0 + REL - tt) / REL, 0, 1)
        env *= 0.85 + 0.15 * np.minimum(1, tt / 0.6)
        for j in range(1, len(g)):                                        # Artikulation
            depth = 0.6 if g[j][2] == g[j - 1][2] else 0.2
            env *= 1 - depth * np.exp(-(((tt - (g[j][0] - g0)) / 0.015) ** 2))
        amp[i0:i0 + n] = np.maximum(amp[i0:i0 + n], env)
        starts.append(g0)
    kk = np.arange(0, N + SR, SR // 4)
    drift = np.interp(np.arange(N), kk, rng.normal(0, 3, len(kk)))      # leichtes Schwanken
    ph = 2 * np.pi * np.cumsum(f0 * 2 ** (drift / 1200) * (0.5 if reed else 1.0)) / SR
    if reed:
        return lp(sum(np.sin(h * ph) / h for h in range(1, 9)) * amp, 1400)
    noise = rng.uniform(-1, 1, N)
    tone = (np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph)
            + 0.015 * np.sin(5 * ph))
    breath = bp(noise, 1500, 7000) * 0.13 + lp(noise, 3000) * (0.5 + 0.5 * np.sin(ph)) * 0.12
    out = (tone + breath) * amp
    nc = int(0.05 * SR)
    chiff = hp(rng.uniform(-1, 1, nc), 2000) * np.exp(-np.arange(nc) / SR * 60)
    for s in starts:
        put(out, chiff, s, 0.25)
    return lp(out, 7000)

_sz = {}
def saz(m, dur=1.6, b=0.72):
    """Saz/Bağlama: zwei leicht verstimmte Saiten (Karplus-Strong, heller), exakt gestimmt."""
    if m in _sz: return _sz[m]
    n = int(dur * SR); out = np.zeros(n)
    for det in (-3, 3):
        f = hz(m) * 2 ** (det / 1200)
        p = int(round(SR / f + (1 - b)))
        f_gen = SR / (p - (1 - b))                 # wirksame Periode ist p - (1-b)
        n_gen = int(n * f / f_gen) + 2
        buf = rng.uniform(-1, 1, p); buf -= buf.mean()
        o = np.zeros(n_gen + p); k = 0
        while k < n_gen:
            o[k:k + p] = buf
            buf = 0.997 * (b * buf + (1 - b) * np.roll(buf, -1))
            k += p
        out += np.interp(np.arange(n) * (f / f_gen), np.arange(len(o)), o)
    t = np.arange(n) / SR
    pick = hp(rng.uniform(-1, 1, n), 3000) * np.exp(-t * 300) * 0.3
    _sz[m] = norm(hp(out * np.exp(-t * 2.2) + pick, 150))
    return _sz[m]

def strings(notes, dur, seed, cutoff=2200):
    r = np.random.default_rng(seed)
    n = int((dur + 0.6) * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in notes:
        for v in range(5):
            f = hz(m) * 2 ** (r.uniform(-12, 12) / 1200)
            vib = 1 + 0.004 * np.sin(2 * np.pi * r.uniform(4.5, 5.5) * t + r.uniform(0, 6.28))
            s += 2 * ((np.cumsum(f * vib) / SR + r.uniform()) % 1) - 1
    s = lp(s, cutoff)
    env = np.minimum(1, t / 0.35) * np.clip((dur + 0.5 - t) / 0.5, 0, 1)
    return s * env / (5 * len(notes))

def choir(notes, dur, seed):
    """Dunkler Männerchor auf "oh": Sägezahn-Stimmen durch drei Formant-Filter."""
    r = np.random.default_rng(seed)
    n = int((dur + 0.8) * SR); t = np.arange(n) / SR
    src = np.zeros(n)
    for m in notes:
        for v in range(3):
            f = hz(m) * 2 ** (r.uniform(-8, 8) / 1200)
            vib = 1 + 0.006 * np.sin(2 * np.pi * r.uniform(4.8, 5.6) * t + r.uniform(0, 6.28))
            src += 2 * ((np.cumsum(f * vib) / SR + r.uniform()) % 1) - 1
    y = bp(src, 380, 620) + 0.55 * bp(src, 750, 1050) + 0.25 * bp(src, 2300, 2800)
    y += lp(r.uniform(-1, 1, n), 4000) * 0.02
    env = np.minimum(1, t / 0.5) * np.clip((dur + 0.7 - t) / 0.7, 0, 1)
    return y * env

def brass_stab(notes, dur=0.9):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in notes:
        for det in (-7, 0, 7):
            s += 2 * ((hz(m) * 2 ** (det / 1200) * t + rng.uniform()) % 1) - 1
    a = np.exp(-t * 6)                                   # Filter schließt sich
    y = (lp(s, 2800) * a + lp(s, 600) * (1 - a)) * np.exp(-t * 3.5) * np.minimum(1, t / 0.006)
    return norm(np.tanh(1.5 * y))

def make_kick():
    n = int(0.3 * SR); t = np.arange(n) / SR
    f = 55 + 170 * np.exp(-t * 40)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18)
    click = hp(rng.uniform(-1, 1, n), 2500) * np.exp(-t * 350)
    return norm(np.tanh(2.5 * (body + 0.5 * click)))

def make_snare():
    n = int(0.35 * SR); t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * 185 * t) + 0.5 * np.sin(2 * np.pi * 330 * t)) * np.exp(-t * 25)
    noise = bp(rng.uniform(-1, 1, n), 1500, 9000) * np.exp(-t * 18)
    snap = hp(rng.uniform(-1, 1, n), 3000) * np.exp(-t * 120)
    return norm(np.tanh(1.8 * (0.7 * tone + 0.8 * noise + 0.5 * snap)))

def make_clap():
    n = int(0.5 * SR); t = np.arange(n) / SR
    noise = bp(rng.uniform(-1, 1, n), 900, 4000)
    env = np.zeros(n)
    for d in (0.0, 0.009, 0.018):
        env = np.maximum(env, (t >= d) * np.exp(-np.maximum(t - d, 0) * 160))
    env = np.maximum(env, (t >= 0.027) * np.exp(-np.maximum(t - 0.027, 0) * 14) * 0.8)
    return norm(noise * env + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28) * 0.6)

HATF = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]   # metallische Frequenzen wie bei der 808
def make_hat(dur, dec):
    n = int(dur * SR); t = np.arange(n) / SR
    sq = sum(np.sign(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))) for f in HATF)
    x = hp(sq / 6 + 0.6 * rng.uniform(-1, 1, n), 7000, 4) * np.exp(-t * dec)
    return norm(x * np.minimum(1, t / 0.0005))

def make_crash():
    n = int(2.5 * SR); t = np.arange(n) / SR
    sq = sum(np.sign(np.sin(2 * np.pi * f * 1.7 * t)) for f in HATF)
    x = hp(0.7 * rng.uniform(-1, 1, n) + 0.3 * sq / 6, 4500) * np.exp(-t * 1.8)
    return norm(x * np.minimum(1, t / 0.002))

def make_riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n); a = t / dur
    return norm((lp(noise, 900) * (1 - a) + hp(noise, 2500) * a) * a ** 2)

def make_impact():
    n = int(2.5 * SR); t = np.arange(n) / SR
    f = 32 + 48 * np.exp(-t * 3)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    dirt = lp(rng.uniform(-1, 1, n), 1500) * np.exp(-t * 8) * 0.5
    return norm(np.tanh(1.5 * (boom + dirt)))

def make_doum():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 92 + 55 * np.exp(-t * 30)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)
    return norm(body + bp(rng.uniform(-1, 1, n), 200, 1200) * np.exp(-t * 50) * 0.35)

def make_tek(f1=1050, f2=1730, crack=(2500, 9000)):
    n = int(0.15 * SR); t = np.arange(n) / SR
    ring = 0.5 * np.sin(2 * np.pi * f1 * t) * np.exp(-t * 45) + 0.3 * np.sin(2 * np.pi * f2 * t) * np.exp(-t * 60)
    return norm(ring + bp(rng.uniform(-1, 1, n), *crack) * np.exp(-t * 90))

def make_riq():
    n = int(0.12 * SR); t = np.arange(n) / SR
    jing = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t * r)
               for f, r in ((5200, 40), (6800, 45), (8300, 55), (9900, 60), (11800, 70)))
    return norm(0.4 * jing + bp(rng.uniform(-1, 1, n), 4000, 12000) * np.exp(-t * 35))

KICK, SNARE, CLAP, RIQ = make_kick(), make_snare(), make_clap(), make_riq()
HAT, OHAT, CRASH, IMPACT = make_hat(0.08, 60), make_hat(0.4, 9), make_crash(), make_impact()
REVCRASH = CRASH[::-1][len(CRASH) - int(BAR * SR):]
DARB = {"D": make_doum(), "T": make_tek(), "K": make_tek(820, 1340, (1800, 6000))}
STAB = brass_stab(BRASS)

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

def bass_pattern(sec, p, r, nr):
    """808 + Kick pro Takt: (Schritt, Ton, Länge, Slide, Kick). nr = Grundton des nächsten Takts."""
    if sec == "A":
        return [[(0, r, 6, 0, 1), (6, r, 4, 0, 1), (10, r, 6, 0, 1)],
                [(0, r, 10, 0, 1), (10, r, 6, 0, 1)],
                [(0, r, 3, 0, 1), (3, r, 7, 0, 1), (10, r, 6, 0, 1)],
                [(0, r, 6, 0, 1), (6, r, 4, 0, 1), (10, r + 12, 3, 1, 0), (13, nr, 3, 1, 0)]][p]
    return [[(0, r, 7, 0, 1), (7, r, 3, 0, 1), (10, r, 6, 0, 1)],
            [(0, r, 6, 0, 1), (6, r, 4, 0, 1), (10, r, 3, 0, 1), (13, r, 3, 0, 0)],
            [(0, r, 10, 0, 1), (10, r, 6, 0, 1)],
            [(0, r, 4, 0, 1), (4, r + 12, 2, 1, 0), (6, r, 4, 1, 0), (10, r, 6, 0, 1)]][p]

def hats_for_bar(sec, b):
    """Hi-Hats pro Takt: (Schritt, Lautstärke, offen)."""
    hits = []
    if sec == "A":      # Achtel, weil die Flöte viel spielt
        hits = [(s, 1.0 if s % 4 == 0 else 0.65, False) for s in range(0, 16, 2)]
        if b % 2 == 0:
            hits += [(5, 0.35, False), (13, 0.35, False)]
        if b % 4 == 1:
            hits = [h for h in hits if h[0] < 12] + [(12 + k * 4 / 6, 0.45 + 0.08 * k, False) for k in range(6)]
        if b % 4 == 3:
            hits = [h for h in hits if h[0] < 12] + [(12 + k * 0.5, 0.35 + 0.08 * k, False) for k in range(8)]
    else:               # B: durchgehend Sechzehntel
        hits = [(s, [1.0, 0.45, 0.7, 0.45][s % 4], False) for s in range(16)]
        if b % 2 == 1:
            hits = [h for h in hits if h[0] < 12] + [(12 + k * 4 / 6, 0.5 + 0.08 * k, False) for k in range(6)]
        if b % 4 == 2:
            hits = [h for h in hits if h[0] != 6] + [(6, 0.6, True)]
    return hits

# ---------- Ablauf ----------
total_bars = sum(n for _, n in SONG)
N = int((PRE + total_bars * BAR + 5) * SR)
def z(): return np.zeros(N)
kick, snare, clap, hats, fx, brass = z(), z(), z(), z(), z(), z()
daL, daR, sazL, sazR, strL, strR, choL, choR = (z() for _ in range(8))
ev808, kick_t, lead_notes, reed_notes = [], [], [], []
bright_pts, gain_pts, sections = [], [], []   # Automation der Melodie-Instrumente: 0 dumpf … 2 offen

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
    sections.append((sec, ts, te, occ))
    if sec == "intro":
        bright_pts += [(ts, 0.0), (te - 0.05, 1.8)]
        put(fx, make_riser(2 * BAR), te - 2 * BAR, 0.7)
    elif sec in ("A", "B"):
        bright_pts += [(ts, 2.0), (te - 0.05, 2.0)]
    elif sec == "break":
        bright_pts += [(ts, 0.8), (te - 0.05, 2.0)]
        put(fx, make_riser(2 * BAR), te - 2 * BAR, 0.6)
    elif sec == "outro":
        bright_pts += [(ts, 2.0), (te, 0.3)]
    # ruhige Teile leiser, weil der Limiter die vollen Teile herunterdrückt
    g_a, g_b = {"intro": (0.5, 0.6), "break": (0.5, 0.6), "outro": (0.6, 0.45)}.get(sec, (1.0, 1.0))
    gain_pts += [(ts, g_a), (te - 0.05, g_b)]
    if sec in ("A", "outro"):
        put(fx, IMPACT, ts, 1.0)
    if sec == "A":
        put(fx, CRASH, ts, 1.0); put(fx, CRASH, ts + 8 * BAR, 0.4)
    if sec == "B":
        put(fx, CRASH, ts, 0.6)
    if nxt in ("A", "outro"):
        put(fx, REVCRASH, te - BAR, 0.8)

    for b in range(nb):
        t0 = PRE + bar * BAR
        last = b == nb - 1
        p = b % 4
        ci = 0 if (sec == "outro" and last) else p
        # Flöte
        mel = None
        if sec in ("intro", "A"): mel = MEL[b % 8]
        elif sec == "break": mel = MEL[b] if b >= 1 else None   # Flöte erst ab Takt 2 der Pause
        elif sec == "outro": mel = MEL[b] if b < 6 else OUTRO_END[b - 6]
        if mel:
            for st, m, ln, gr in mel:
                lead_notes.append((t0 + st * S16, ln * S16, m, gr))
                if sec == "A":                           # Saz spielt die Melodie mit
                    if ln >= 4:
                        for k in range(ln * 2):
                            put2(sazL, sazR, saz(m), t0 + (st + k * 0.5) * S16,
                                 0.5 * (0.85 if k % 2 == 0 else 0.6) * (1 - 0.03 * k), -0.25)
                    else:
                        put2(sazL, sazR, saz(m), t0 + st * S16 + rng.normal(0, 0.003), 0.5, -0.25)
                if sec == "A" and occ == 3:
                    reed_notes.append((t0 + st * S16, ln * S16, m, gr))
        # Streicher und Chor
        sg = {"intro": 0.9, "A": 1.0, "B": 0.55, "break": 1.0, "outro": 1.0}[sec]
        cut = 1200 if sec == "B" else 3500
        put(strL, strings(CHORDS[ci], BAR, 2 * bar, cut), t0, sg)
        put(strR, strings(CHORDS[ci], BAR, 2 * bar + 1, cut), t0, sg)
        if sec in ("A", "break", "outro") or (sec == "intro" and b >= 4):
            put(choL, choir(CHOIR[ci], BAR, 5000 + 2 * bar), t0)
            put(choR, choir(CHOIR[ci], BAR, 5001 + 2 * bar), t0)
        # Saz in den B-Teilen
        if sec == "B":
            for st, m, ln, trem in SAZ[ci]:
                if trem:
                    for k in range(ln * 2):
                        put2(sazL, sazR, saz(m), t0 + (st + k * 0.5) * S16, (0.85 if k % 2 == 0 else 0.6) * (1 - 0.05 * k), -0.25)
                else:
                    put2(sazL, sazR, saz(m), t0 + st * S16 + rng.normal(0, 0.003), 0.9, -0.25)
        # Darbuka
        if sec == "B" or sec == "A" or (sec == "intro" and b >= 4):
            pat = DARB_FULL if sec == "B" else DARB_LIGHT
            for st, kind, g in pat:
                put2(daL, daR, DARB[kind], t0 + st * S16 + rng.normal(0, 0.003), g * rng.uniform(0.85, 1.0), 0.3)
            if sec == "A":                               # Riq auf den Offbeats
                for st, g in ((2, 0.45), (3, 0.2), (6, 0.45), (10, 0.45), (11, 0.2), (14, 0.45)):
                    put2(daL, daR, RIQ, t0 + st * S16 + rng.normal(0, 0.003), g * rng.uniform(0.8, 1.0), 0.45)
            if sec == "B" and p == 3:
                for k in range(4):
                    put2(daL, daR, DARB["T"], t0 + (14 + k * 0.5) * S16, 0.3 + 0.1 * k, 0.3)
        # Orchester-Stoß
        if sec == "A" and p == 0:
            put(brass, STAB, t0, 1.0)
        # Drums und 808
        if sec in ("A", "B"):
            cut16 = 16
            if last and nxt == "A": cut16 = 12          # 1 Schlag Pause vor dem A-Teil
            elif last and nxt == "outro": cut16 = 8
            nr = ROOTS[(ci + 1) % 4]
            for st, m, ln, gl, kk in bass_pattern(sec, p, ROOTS[ci], nr):
                if st >= cut16: continue
                ev808.append((t0 + st * S16, m, min(ln, cut16 - st) * S16, bool(gl)))
                if kk:
                    put(kick, KICK, t0 + st * S16); kick_t.append(t0 + st * S16)
            if 8 < cut16:
                put(snare, SNARE, t0 + 8 * S16); put(clap, CLAP, t0 + 8 * S16 + 0.008)
            if sec == "A" and p == 3 and not last:
                put(snare, SNARE, t0 + 15 * S16, 0.3)
            if sec == "A" and last and nxt == "B":       # Snare-Wirbel in den B-Teil
                for k in range(6):
                    put(snare, SNARE, t0 + (12 + k * 4 / 6) * S16, 0.3 + 0.1 * k)
            for st, g, op in hats_for_bar(sec, b):
                if st < cut16:
                    put(hats, OHAT if op else HAT, t0 + st * S16 + rng.normal(0, 0.002), g * rng.uniform(0.85, 1.0))
        if sec == "outro" and b == 0:                    # ein letzter langer 808-Ton
            ev808.append((t0, ROOTS[0], 2 * BAR, False))
            put(kick, KICK, t0); kick_t.append(t0)
        bar += 1

# ---------- Effekte und Mischung ----------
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
    ir = lp(r.uniform(-1, 1, n), 5000) * np.exp(-t * 2.6)
    ir[: int(0.02 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2))

def shift(x, secs):
    k = int(secs * SR); return np.concatenate([np.zeros(k), x[:-k]])

tsec = np.arange(N) / SR
br = np.interp(tsec, *zip(*bright_pts))
ga = np.interp(tsec, *zip(*gain_pts))
def brightness(x):
    """Filter-Automation, nur dort gerechnet, wo sie nicht ganz offen ist."""
    y = x * ga
    closed = br < 1.999
    if not closed.any(): return y
    edges = np.flatnonzero(np.diff(np.concatenate([[0], closed.astype(int), [0]])))
    for a, b in zip(edges[::2], edges[1::2]):
        a0, b0 = max(0, a - SR // 2), min(N, b + SR // 2)
        seg, w = y[a0:b0], br[a0:b0]
        d, m = lp0(seg, 450), lp0(seg, 2600)
        y[a0:b0] = (d * np.clip(1 - w, 0, 1) + m * (1 - np.clip(np.abs(w - 1), 0, 1))
                    + seg * np.clip(w - 1, 0, 1))
    return y

lead = render_lead(lead_notes, N)
if reed_notes:
    lead = lead + 0.35 * norm(render_lead(reed_notes, N, reed=True)) * np.abs(lead).max()
leadL = brightness(lead + 0.28 * shift(lead, 3 * S16))   # Echo links und rechts versetzt
leadR = brightness(lead + 0.28 * shift(lead, 6 * S16))
sazL, sazR = brightness(sazL), brightness(sazR)
strL, strR = brightness(strL), brightness(strR)
choL, choR = brightness(choL), brightness(choR)

bas = render_808(ev808, N)
duck = np.ones(N)                                         # Sidechain: 808 weicht dem Kick aus
kern = 1 - 0.55 * np.exp(-np.arange(int(0.2 * SR)) / SR / 0.035)
for tk in kick_t:
    i = int(round(tk * SR)); n = min(len(kern), N - i)
    duck[i:i + n] = np.minimum(duck[i:i + n], kern[:n])
bas *= duck

# Pegel nach Messung setzen
def win(name, occ=1):
    a, b = [(a, b) for s, a, b, o in sections if s == name and o == occ][0]
    return slice(int(a * SR), int(b * SR))
A1, B1 = win("A"), win("B")
def lvl_rms(w, *x): return np.sqrt(np.mean([rms(v[w]) ** 2 for v in x]))
def setr(name, w, *x):
    g = db(MIX[name]) / lvl_rms(w, *x)
    for v in x: v *= g
def setp(name, *x):
    g = db(MIX[name]) / max(np.abs(v).max() for v in x)
    for v in x: v *= g
setr("808", A1, bas); setr("floete", A1, leadL, leadR); setr("saz", B1, sazL, sazR)
setr("streicher", A1, strL, strR); setr("chor", A1, choL, choR)
for name, x in (("kick", kick), ("snare", snare), ("clap", clap), ("hats", hats), ("fx", fx), ("blech", brass)):
    setp(name, x)
setp("darbuka", daL, daR)

# Gemeinsamer Hall
sendL = 0.6 * leadL + 0.45 * sazL + 0.35 * strL + 0.5 * choL + 0.12 * (snare + clap) + 0.15 * daL + 0.2 * brass
sendR = 0.6 * leadR + 0.45 * sazR + 0.35 * strR + 0.5 * choR + 0.12 * (snare + clap) + 0.15 * daR + 0.2 * brass
hw = db(MIX["hall"])
rvL, rvR = conv(sendL, make_ir(3.0, 1)) * hw, conv(sendR, make_ir(3.0, 2)) * hw

mono = kick + snare + clap + hats + fx + bas + brass
L = mono + leadL + sazL + strL + choL + daL + rvL
R = mono + leadR + sazR + strR + choR + daR + rvR

# Tape-Stop vor der Pause: alles wird langsamer und tiefer, bis es steht
def tape_stop(x, ta, tb):
    ia, ib = int(ta * SR), int(tb * SR); T = tb - ta
    tau = np.arange(ib - ia) / SR
    pos = (ta + tau - tau ** 2 / (2 * T)) * SR
    y = x.copy()
    y[ia:ib] = np.interp(pos, np.arange(len(x)), x) * np.clip((T - tau) / (0.25 * T), 0, 1)
    nf = int(1.2 * SR)                       # danach sanft einblenden: alter Hall verschwindet, kein Knackser
    y[ib:ib + nf] *= (np.arange(nf) / nf) ** 2
    return y
for s, a, b, o in sections:
    if s == "break":
        L, R = tape_stop(L, a - 2 * BEAT, a), tape_stop(R, a - 2 * BEAT, a)

# Master: Tiefen-Schutz, Soft-Clipper, Limiter
def softclip(x, thr=0.8):
    a = np.abs(x); y = x.copy(); o = a > thr
    y[o] = np.sign(x[o]) * (thr + (1 - thr) * np.tanh((a[o] - thr) / (1 - thr)))
    return y
def tp_env(x):
    """Spitzenwert je Sample inklusive der Werte zwischen den Samples (4-fach überabgetastet)."""
    return np.abs(resample_poly(x, 4, 1))[: 4 * len(x)].reshape(-1, 4).max(1)
def limiter(L, R, gain_db, ceil_db=-1.5, la_ms=20, hold_ms=60):
    """Lookahead-Limiter: keine (echte) Spitze über ceil_db, weiche Regelung."""
    L, R = L * db(gain_db), R * db(gain_db)
    g = np.minimum(1.0, db(ceil_db) / (np.maximum(tp_env(L), tp_env(R)) + 1e-12))
    la, hold = int(la_ms * SR / 1000), int(hold_ms * SR / 1000)
    g = minimum_filter1d(g, size=la + hold + 1, origin=(hold - la) // 2)   # Fenster [n-hold, n+la]
    g = uniform_filter1d(uniform_filter1d(g, size=la), size=la)
    act = g < 0.999
    tm = np.argmin(g) / SR
    print(f"  Limiter: wirkt bei {100 * act.mean():.0f} % der Zeit, im Mittel {-20 * np.log10(g[act]).mean():.1f} dB, "
          f"max {-20 * np.log10(g.min()):.1f} dB bei {int(tm // 60)}:{tm % 60:04.1f}")
    return L * g, R * g
L, R = hp(L, 25), hp(R, 25)
pk = max(np.abs(L).max(), np.abs(R).max())
L, R = softclip(L / pk * DRIVE), softclip(R / pk * DRIVE)
L, R = limiter(L, R, LIMIT_DB)

end = int((PRE + total_bars * BAR + 3.5) * SR)
L, R = L[:end], R[:end]
fade = int(3.0 * SR)
L[-fade:] *= np.linspace(1, 0, fade) ** 2; R[-fade:] *= np.linspace(1, 0, fade) ** 2
# auf echte Spitze (auch zwischen den Samples, 4-fach überabgetastet) -1,2 dB normieren
tp = max(np.abs(resample_poly(L, 4, 1)).max(), np.abs(resample_poly(R, 4, 1)).max())
out = np.stack([L, R], 1) / tp * db(-1.2)
pcm = np.round(out * 32767).astype(np.int16)
fn = sys.argv[1] if len(sys.argv) > 1 else "nachtbasar.wav"
with wave.open(fn, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"{fn}: {len(pcm) / SR:.1f} s, {total_bars} Takte, {BPM} BPM")
for s, a, b, o in sections:
    print(f"  {s:6s} ab {int(a // 60)}:{int(a % 60):02d}")
```

## Prüfskript `analyse_nb.py`
```python
# Prüfskript: Lautheit (EBU R128) und Pegel je Frequenzband pro Abschnitt
import numpy as np, wave, subprocess, re, sys
def load(fn):
    w = wave.open(fn); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
    return x, w.getframerate()
def lufs(fn):
    o = subprocess.run(["ffmpeg", "-nostats", "-i", fn, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    o = o[o.rfind("Summary"):]
    return re.search(r"I:\s+(-?[\d.]+)", o).group(1), re.search(r"Peak:\s+(-?[\d.]+)", o).group(1)
B = [(20, 100, "Sub"), (100, 300, "Bass"), (300, 2000, "Mitten"), (2000, 8000, "Praesenz"), (8000, 20000, "Hoehen")]
def band_levels(x, sr, a, b):
    seg = x[int(a * sr):int(b * sr)].mean(1)
    S = np.abs(np.fft.rfft(seg)) ** 2 / len(seg) ** 2 * 2; f = np.fft.rfftfreq(len(seg), 1 / sr)
    return [10 * np.log10(S[(f >= lo) & (f < hi)].sum() / 2 + 1e-12) for lo, hi, _ in B]
print("Pegel je Band in dBFS (RMS):", " | ".join(n for _, _, n in B))
jobs = [("beat_rap.wav", [("v2 Refrain", 20, 40), ("v2 Strophe", 50, 80)]),
        ("nachtbasar.wav", [("Intro", 2, 13), ("A-Teil", 16, 40), ("B-Teil", 43, 68), ("Pause", 124, 130), ("A-Teil 3", 131, 155)])]
for fn, parts in jobs:
    x, sr = load(fn); I, P = lufs(fn)
    print(f"{fn}: {I} LUFS, Spitze {P} dBTP")
    for name, a, b in parts:
        print(f"   {name:10s}", "  ".join(f"{v:6.1f}" for v in band_levels(x, sr, a, b)))
```
