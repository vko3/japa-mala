"""Makes the temple bell reminder sound: one ring of a real temple bell in Kothi, Himachal Pradesh, India.
The recording is "Indian Temple Bell" by ganiket, https://freesound.org/s/466652/, given to everyone under CC0 (public domain, no credit needed).
tools/temple-bell.mp3 is its first ring. This takes out the wind, softens the start and fades the end. Writes res/raw/bell.mp3 and app/bell.js. Needs ffmpeg."""
import base64, os, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..'); f = 'android/app/src/main/res/raw/bell.mp3'
# the first hit of the clapper is held back, so the ring is heard more than the clang
AF = ("highpass=f=700,highpass=f=700,afftdn=nr=18:nf=-45,treble=g=-6:f=4000,atrim=0.55:4.9,asetpts=PTS-STARTPTS,volume='0.22+0.78*min(1,t/0.45)':eval=frame,afade=t=in:d=0.03:curve=qsin,"
      'afade=t=out:st=2.5:d=1.8,volume={}dB')
def level(v):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'tools/temple-bell.mp3', '-ac', '1', '-af', AF.format(v) + ',volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(e.split('max_volume: ')[1].split(' dB')[0])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'tools/temple-bell.mp3', '-ac', '1', '-ar', '44100', '-af', AF.format(round(-2 - level(0), 1)), '-b:a', '80k', '-map_metadata', '-1', f], check=True)
b = open(f, 'rb').read(); open('app/bell.js', 'w').write("// The temple bell reminder sound, one ring of a real temple bell, made by tools/bell.py from a CC0 recording. The same file is android/app/src/main/res/raw/bell.mp3.\nwindow.BELL = '" + base64.b64encode(b).decode() + "';\n"); print(len(b))
