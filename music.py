"""Original upbeat track synced to the video: one 4/4 bar per scene (2.6 s -> 92.3 BPM). Writes music.wav.
Usage: python3 music.py [seconds] [out.wav]"""
import sys, wave
import numpy as np

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 27.0
OUT = sys.argv[2] if len(sys.argv) > 2 else "music.wav"
BAR = 2.6
BEAT = BAR / 4
N = int(DUR * SR)
mix = np.zeros(N)
rng = np.random.default_rng(7)


def add(sig, t, gain=1.0):
    i = int(t * SR)
    if i >= N:
        return
    j = min(N, i + len(sig))
    mix[i:j] += sig[: j - i] * gain


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def kick():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 1.1


def clap():
    n = int(0.25 * SR)
    noise = rng.standard_normal(n)
    noise = np.convolve(noise, [1, -1], "same")  # brighten
    e = env(n, 0.001, 0.06)
    for k in (0.008, 0.016):  # clap flams
        e[int(k * SR):] += env(n - int(k * SR), 0.001, 0.05)
    return noise * e * 0.35


def hat(open_=False):
    n = int((0.18 if open_ else 0.05) * SR)
    x = np.convolve(rng.standard_normal(n), [1, -2, 1], "same")
    return x * env(n, 0.0005, 0.06 if open_ else 0.012) * 0.07


def note(freq, length, shape="saw", d=0.25, detune=0.006):
    n = int(length * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for dt in (-detune, 0, detune):
        ph = (t * freq * (1 + dt)) % 1
        out += (2 * ph - 1) if shape == "saw" else np.sign(np.sin(2 * np.pi * freq * (1 + dt) * t)) * 0.6
    # simple one-pole lowpass with closing cutoff for a pluck
    y = np.zeros(n)
    cut = 0.05 + 0.5 * np.exp(-t / (d * 0.6))
    acc = 0.0
    for i in range(n):
        acc += cut[i] * (out[i] - acc)
        y[i] = acc
    return y * env(n, 0.003, d) / 3


def sub(freq, length):
    n = int(length * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)) * env(n, 0.005, length * 0.7)


def whoosh(length):
    n = int(length * SR)
    x = rng.standard_normal(n)
    y = np.zeros(n)
    acc = 0.0
    for i in range(n):
        c = 0.02 + 0.5 * (i / n) ** 2
        acc += c * (x[i] - acc)
        y[i] = acc
    return y * np.linspace(0, 1, n) ** 2 * 0.5


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# F - C - Dm - Bb (bright pop loop)
PROG = [(53, [65, 69, 72]), (48, [64, 67, 72]), (50, [62, 65, 69]), (46, [62, 65, 70])]
ARP = [0, 1, 2, 1, 2, 0, 1, 2]
bars = int(np.ceil(DUR / BAR))
for b in range(bars):
    t0 = b * BAR
    root, chord = PROG[b % 4]
    last = b == bars - 1
    intro = b == 0
    # drums
    if not last:
        for beat in range(4):
            tb = t0 + beat * BEAT
            if beat in (0, 2) or (beat == 1 and not intro):
                add(kick(), tb if beat != 1 else tb + BEAT * 0.75, 0.9 if beat != 1 else 0.6)
            if beat in (1, 3) and not intro:
                add(clap(), tb)
            for s in range(4):
                add(hat(open_=(s == 2 and beat == 3)), tb + s * BEAT / 4, 1.0 if s % 2 else 0.55)
    # bass: syncopated 8ths
    pattern = [0, 0.75, 1.5, 2, 2.75, 3.5] if not intro else [0, 2]
    for p in pattern:
        add(sub(hz(root - 12), BEAT * 0.7), t0 + p * BEAT, 0.55)
    # chord stabs on the offbeats
    for p in ([0.5, 1.5, 2.5, 3.5] if not last else [0]):
        for m in chord:
            add(note(hz(m), BEAT * (0.6 if not last else 6), d=0.18 if not last else 1.6), t0 + p * BEAT, 0.42)
    # arpeggio sparkle from bar 3 on
    if b >= 2 and not last:
        for k in range(8):
            add(note(hz(chord[ARP[k]] + 12), BEAT / 2, shape="square", d=0.09, detune=0.002), t0 + k * BEAT / 2, 0.16)
    # transition: whoosh into the next bar, impact on the downbeat
    if b < bars - 1:
        add(whoosh(BEAT), t0 + BAR - BEAT, 0.16)
    if b > 0:
        add(np.convolve(rng.standard_normal(int(0.9 * SR)), np.ones(3) / 3, "same") * env(int(0.9 * SR), 0.001, 0.35) * 0.045, t0)

# master: fade out the tail, soft clip, normalize
fade = int(1.2 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
mix = np.tanh(mix * 1.4)
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.84
stereo = np.stack([mix, np.roll(mix, 12)], axis=1)  # tiny width
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((stereo * 32767).astype(np.int16).tobytes())
print("wrote", OUT)
