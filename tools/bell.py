"""Makes the temple bell reminder sound from sums of fading tones, so it is our own. Writes res/raw/bell.mp3 and app/bell.js. Needs numpy and ffmpeg."""
import base64, os, subprocess, tempfile, wave
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..'); R = 44100; T = 5.6; t = np.arange(int(R * T)) / R; out = np.zeros_like(t)
# pitch against the main tone, loudness, seconds until it has faded to about a third. Pairs a hair apart give the slow waver of cast brass
TONES = [(.5, .42, 3.2), (1, .80, 2.8), (1.003, .48, 2.5), (1.19, .26, 1.9), (1.51, .13, 1.3), (2, .38, 1.5), (2.006, .18, 1.3), (2.53, .08, .7), (3.01, .08, .5)]
F = 587
def strike(at, loud):
    s = t - at; on = s >= 0; s = np.where(on, s, 0); y = sum(a * np.sin(2 * np.pi * F * r * s + i) * np.exp(-s / d) for i, (r, a, d) in enumerate(TONES)); y = y * np.minimum(1, s / .018)
    return np.where(on, y * loud, 0)
out += strike(.02, 1) # one soft ring that fades by itself: the owner does not want people startled
out *= np.minimum(1, (T - t) / 1.6); out = np.tanh(out / np.abs(out).max() * .8); out = out / np.abs(out).max() * .6
with tempfile.TemporaryDirectory() as d:
    with wave.open(d + '/b.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((out * 32767).astype('<i2').tobytes())
    f = 'android/app/src/main/res/raw/bell.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/b.wav', '-b:a', '64k', '-map_metadata', '-1', f], check=True)
b = open(f, 'rb').read(); open('app/bell.js', 'w').write("// The temple bell reminder sound, made by tools/bell.py from plain tones, so it belongs to the app. The same file is android/app/src/main/res/raw/bell.mp3.\nwindow.BELL = '" + base64.b64encode(b).decode() + "';\n"); print(len(b))
