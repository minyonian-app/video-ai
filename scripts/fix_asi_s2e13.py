# Betulkan ejaan "A-E-S-I" jadi "asi" di kalimat 10 S2E13: huruf "e" dan jeda sebelum "i" dipotong.
import numpy as np, subprocess, sys, shutil
src, dst = sys.argv[1], sys.argv[2]
sr = 44100
x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True,check=True).stdout, dtype=np.float32)
cuts = [(47.748, 47.916), (47.998, 48.078), (50.700, 50.792), (50.874, 50.912)]  # detik yang dibuang
n = int(0.008*sr); out = None; prev = 0
segs = []
for a,b in cuts:
    segs.append(x[int(prev*sr):int(a*sr)]); prev = b
segs.append(x[int(prev*sr):])
out = segs[0].copy()
for s in segs[1:]:
    f = np.linspace(0,1,n,dtype=np.float32)
    out = np.concatenate([out[:-n], out[-n:]*np.cos(f*np.pi/2) + s[:n]*np.sin(f*np.pi/2), s[n:]])
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(sr),'-i','-','-b:a','192k',dst], input=out.astype(np.float32).tobytes(), check=True)
print(len(x)/sr, '->', len(out)/sr)
