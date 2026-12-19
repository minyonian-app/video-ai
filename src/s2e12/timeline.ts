// Episode S2E12: "Pakai toilet yang sama dengan ODHIV, aman nggak?"
// Timing disinkronkan per kalimat/klausa dari mp3 (scripts/retime.mjs) + jeda kontekstual (holds.json). Teks = narasi_final persis.
import { SYNC_SEGS as RAW_SEGS, SYNC_DUR } from './sync';
import type { SyncSeg } from './sync';
import { toSegs, makeCues } from '../shared/cues';
export type { Seg, Cue } from '../shared/cues';

// Koreksi klausa manual (batas klausa dicocokkan dengan jeda nyata di mp3; hasil retime meleset di tiga tempat):
// kalimat 3 "Padahal," pendek, kalimat 5 "Selain itu," berakhir di jeda 16.32 mp3, kalimat 9 klausa "jaringan yang terluka," di antara dua jeda.
const FIX: Record<number, [number, number][]> = {
  3: [[8.06, 8.85], [8.85, 11.5]],
  5: [[15.78, 16.7], [16.85, 18.94], [19.27, 19.93], [20.28, 21.21], [21.49, 21.96], [22.12, 23.12]],
  9: [[34.81, 37.62], [38.0, 39.1], [39.24, 40.17]],
};
export const SYNC_SEGS: SyncSeg[] = RAW_SEGS.map((s) => {
  const f = FIX[s.n];
  if (!f) return s;
  return { ...s, clauses: s.clauses.map((c, i) => ({ ...c, a: f[i][0], b: f[i][1], anchored: true })) };
});
export { SYNC_DUR };
export const EP_DUR = SYNC_DUR; // suara + jeda + ekor diam 8 dtk
export const SEGS = toSegs(SYNC_SEGS);
export const CUES = makeCues(SYNC_SEGS);
export const CLOSE = SEGS[SEGS.length - 1].b + 0.9; // penutup tampil SETELAH narasi dan animasi selesai

export const T = (n: number) => SEGS[n - 1].a;
export const TE = (n: number) => SEGS[n - 1].b;
export const CL = (n: number, k: number) => SYNC_SEGS[n - 1].clauses[k].a; // awal klausa ke-k (0 = klausa pertama)
export const CLE = (n: number, k: number) => SYNC_SEGS[n - 1].clauses[k].b;
// batas adegan (satu panggung bersambung; batas hanya untuk pergeseran warna latar) + penutup
export const SCENE_T = [0, T(5), T(6), T(8), T(9), T(10), T(11), T(13), T(15), CLOSE];
