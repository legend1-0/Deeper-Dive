# Original ambient background music, synthesised from scratch (no samples, no licences).
# usage: compose.py <style> <seconds> <out.wav>
import sys, wave, numpy as np
SR = 44100
style, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
STY = {  # bpm, chords (midi notes, bass first), arpeggio notes per beat, echo amount
 'bio':  (84,  [[48,64,67,71,74],[45,64,67,72,76],[41,64,69,72,76],[43,62,67,71,74]], 1, .35),   # Cmaj9 Am9 Fmaj9 G6/9 : warm
 'math': (100, [[50,66,69,73,76],[47,66,69,74,78],[43,62,66,71,74],[45,64,69,73,76]], 2, .30),  # D Bm G A : bright, moving
 'chem': (72,  [[45,64,67,71,72],[41,64,67,69,71],[48,62,67,71,76],[40,62,67,71,74]], 1, .45),  # Am9 Fmaj7#11 C Em7 : dreamy
}[style]
bpm, chords, sub, echo = STY
n = int(dur * SR); t = np.arange(n) / SR
L = np.zeros(n); R = np.zeros(n)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
beat = 60 / bpm; bar = 4 * beat; span = 2 * bar            # one chord every 2 bars
rng = np.random.default_rng(7)

def tone(f, ts, harm=(1, .35, .12), det=0.0):
    return sum(a * np.sin(2 * np.pi * f * (k + 1) * (1 + det) * ts) for k, a in enumerate(harm))

nch = int(np.ceil(dur / span)) + 1
for c in range(nch):
    ch = chords[c % len(chords)]; s0 = c * span
    a, b = int(max(0, s0 - 1.0) * SR), min(n, int((s0 + span + 1.2) * SR))
    if a >= n: break
    ts = t[a:b]; x = ts - s0
    env = np.clip((x + 1.0) / 1.8, 0, 1) * np.clip((span + 1.2 - x) / 1.6, 0, 1)   # slow crossfade between chords
    env = env ** 1.5
    for m in ch[1:]:                                                                    # pad: two slightly detuned voices
        f = hz(m); trem = 1 + .08 * np.sin(2 * np.pi * .23 * ts + m)
        L[a:b] += .055 * env * trem * tone(f, ts, det=-.0018)
        R[a:b] += .055 * env * trem * tone(f, ts, det=+.0018)
    bass = .16 * env * tone(hz(ch[0]), ts, harm=(1, .25))                               # soft bass
    L[a:b] += bass; R[a:b] += bass
    # arpeggio plucks (start after the 2-bar intro so the video opens calmly)
    notes = ch[1:] + [ch[2] + 12]
    steps = int(round(span / beat)) * sub
    for k in range(steps):
        st = s0 + k * beat / sub
        if st < 2 * bar or st > dur - 3: continue
        if sub == 2 and k % 8 == 7: continue                                            # small breath in the pattern
        m = notes[(k * 3 + c) % len(notes)] + (12 if k % 4 == 0 and style != 'chem' else 0)
        i0 = int(st * SR); i1 = min(n, i0 + int(1.6 * SR))
        pt = t[i0:i1] - st
        pl = .07 * (1 - np.exp(-pt * 300)) * np.exp(-pt * 3.2) * tone(hz(m), pt, harm=(1, .18, .05))
        pan = .5 + .3 * np.sin(k * 1.7)
        L[i0:i1] += pl * (1 - pan) * 1.4; R[i0:i1] += pl * pan * 1.4

# ping-pong echo on everything (soft), then gentle air noise
d = int(beat * .75 * SR)
for rep in range(1, 4):
    g = echo * .55 ** rep
    src_l, src_r = L.copy(), R.copy()
    L[d * rep:] += g * (src_r if rep % 2 else src_l)[:-d * rep]
    R[d * rep:] += g * (src_l if rep % 2 else src_r)[:-d * rep]
air = np.convolve(rng.standard_normal(n), np.ones(40) / 40, 'same') * .006
L += air; R += air[::-1]

fade = np.minimum(1, np.minimum(t / 2.0, (dur - t) / 3.0)).clip(0)
L *= fade; R *= fade
pk = max(abs(L).max(), abs(R).max()); L, R = L / pk * .85, R / pk * .85
st = (np.stack([L, R], 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
print(out, dur)
