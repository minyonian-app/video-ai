# Ganti ejaan "A-E-S-I" (kalimat 10 S2E13, dua kali) jadi "asi": bagian "A-E-S" diganti "as" dari kata "operASi" (kalimat 7,
# rekaman yang sama), lalu disambung ke "i" asli. ("asi" utuh dari "operasi" tidak dipakai: ekornya kena huruf s "sesar".)
# usage: python3 scripts/fix_asi_s2e13.py <mp3 asli> public/vo/S2E13.mp3 [klip_cek.mp3]
import numpy as np, subprocess, sys
src, dst = sys.argv[1], sys.argv[2]
sr = 44100

def ff(args, data=None):
    return subprocess.run(['ffmpeg', '-v', 'error', '-y'] + args, input=data, capture_output=True, check=True).stdout

RAW = ['-f', 'f32le', '-ac', '1', '-ar', str(sr)]
x = np.frombuffer(ff(['-i', src] + RAW + ['-']), dtype=np.float32)
cut = lambda a, b: x[int(a * sr):int(b * sr)]
rms = lambda v: float(np.sqrt(np.mean(v ** 2)))
DONOR = cut(31.098, 31.268)  # "as" dari "operASi"
# (awal, akhir) bagian "A-E-S" yang dibuang (akhir = awal huruf "i" asli), dan tempo potongan pengganti (<1 = lebih panjang)
SPOTS = [(47.660, 48.085, 0.85), (50.556, 50.920, 0.80)]
n = int(0.012 * sr)

def join(a, b):
    f = np.linspace(0, 1, n, dtype=np.float32)
    return np.concatenate([a[:-n], a[-n:] * np.cos(f * np.pi / 2) + b[:n] * np.sin(f * np.pi / 2), b[n:]])

out, prev = None, 0.0
for a, b, tempo in SPOTS:
    w = np.frombuffer(ff(RAW + ['-i', '-', '-af', f'atempo={tempo}'] + RAW + ['-'], DONOR.tobytes()), dtype=np.float32).copy()
    w *= min(1.4, rms(cut(a, b)) / rms(w))
    head = cut(prev, a)
    out = head if out is None else join(out, head)
    out = join(out, w)
    prev = b
out = join(out, x[int(prev * sr):]).astype(np.float32)
ff(RAW + ['-i', '-', '-b:a', '192k', dst], out.tobytes())
if len(sys.argv) > 3:  # klip kalimat 10 untuk didengar
    ff(RAW + ['-i', '-', '-b:a', '192k', sys.argv[3]], out[int(46.3 * sr):int(50.9 * sr)].tobytes())
print(len(x) / sr, '->', len(out) / sr)
