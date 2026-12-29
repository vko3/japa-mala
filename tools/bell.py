"""Makes the temple bell reminder sound from sums of fading tones, so it is our own. Writes res/raw/bell.mp3 and app/bell.js. Needs numpy and ffmpeg."""
import base64, os, subprocess, tempfile, wave
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..'); R = 44100; T = 5.6; t = np.arange(int(R * T)) / R; out = np.zeros_like(t)
# pitch against the main tone, loudness, seconds until it has faded to about a third. Pairs a hair apart give the slow waver of cast brass
TONES = [(.5, .30, 2.6), (1, .75, 2.1), (1.003, .45, 1.9), (1.19, .38, 1.5), (1.51, .22, 1.1), (2, .62, 1.25), (2.006, .30, 1.1), (2.53, .22, .7), (3.01, .24, .55), (4.17, .16, .32), (5.43, .10, .2), (6.8, .06, .12)]
F = 587
def strike(at, loud):
    s = t - at; on = s >= 0; s = np.where(on, s, 0); y = sum(a * np.sin(2 * np.pi * F * r * s + i) * np.exp(-s / d) for i, (r, a, d) in enumerate(TONES)); y = y * np.minimum(1, s / .004)
    return np.where(on, y * loud, 0)
for at, loud in ((.02, .85), (1.25, 1), (2.5, .8)): out += strike(at, loud)
out *= np.minimum(1, (T - t) / .8); out = np.tanh(out / np.abs(out).max() * 1.5); out = out / np.abs(out).max() * .89
with tempfile.TemporaryDirectory() as d:
    with wave.open(d + '/b.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((out * 32767).astype('<i2').tobytes())
    f = 'android/app/src/main/res/raw/bell.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/b.wav', '-b:a', '64k', '-map_metadata', '-1', f], check=True)
b = open(f, 'rb').read(); open('app/bell.js', 'w').write("// The temple bell reminder sound, made by tools/bell.py from plain tones, so it belongs to the app. The same file is android/app/src/main/res/raw/bell.mp3.\nwindow.BELL = '" + base64.b64encode(b).decode() + "';\n"); print(len(b))
