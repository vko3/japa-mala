"""Makes the conch (shankh) reminder sound from scratch, so it is free of any copyright. Needs: pip install numpy soundfile
Writes the Android sound and the copy the app plays for "Hear the conch". Run from the project folder."""
import base64, os
import numpy as np, soundfile as sf
R = 44100; L = 4.0; t = np.arange(int(R * L)) / R; rng = np.random.default_rng(108)
ease = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
# breath: swells in, holds, opens a little, then fades away
level = ease(t / .55) * (1 - ease((t - 2.5) / 1.4)) * (.86 + .14 * np.sin(np.pi * np.clip(t / 2.6, 0, 1)))
wob = np.convolve(rng.standard_normal(len(t)), np.hanning(9000) / 4500, 'same'); wob /= abs(wob).max()
f = 349 * (1 - .11 * np.exp(-t / .16)) * (1 + .012 * ease((t - .6) / 1.2) - .03 * ease((t - 2.8) / 1.1)) * (1 + .0035 * np.sin(2 * np.pi * 4.8 * t) * ease((t - .7) / .8) + .003 * wob)
ph = 2 * np.pi * np.cumsum(f) / R; x = np.zeros_like(t)
for n, a in enumerate([1, .62, .40, .20, .13, .075, .045, .028], 1): x += a * level ** (1 + .38 * (n - 1)) * np.sin(n * ph + n * .7)  # louder breath, brighter tone
S = np.fft.rfft(rng.standard_normal(len(t))); q = np.fft.rfftfreq(len(t), 1 / R); air = np.fft.irfft(S * np.exp(-((q - 1100) / 700) ** 2), len(t)); air /= abs(air).max()
x += .10 * air * level * (1 + 1.2 * np.exp(-t / .2))
# a quiet stone temple around it
m = int(R * 1.5); ir = rng.standard_normal(m) * np.exp(-np.arange(m) / R / .32); I = np.fft.rfft(ir); w = np.fft.rfftfreq(m, 1 / R); ir = np.fft.irfft(I * np.exp(-w / 1800), m); ir /= np.sqrt((ir ** 2).sum())
N = len(x) + m; wet = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N); y = np.concatenate([x, np.zeros(m)]) + .13 * wet
y = y[:int(R * 4.8)]; y *= 1 - ease((np.arange(len(y)) / R - 4.1) / .7); y *= .55 / abs(y).max()
os.makedirs('android/app/src/main/res/raw', exist_ok=True); p = 'android/app/src/main/res/raw/conch.mp3'
sf.write(p, y, R, format='MP3', subtype='MPEG_LAYER_III', compression_level=.75)
open('app/conch.js', 'w').write("// The conch reminder sound, made by store/make-conch.py. The same file is in the Android app.\nwindow.CONCH = '" + base64.b64encode(open(p, 'rb').read()).decode() + "';\n")
print(os.path.getsize(p), 'bytes, peak', abs(y).max(), 'rms', (y ** 2).mean() ** .5)
