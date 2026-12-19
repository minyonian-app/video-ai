// Episode S2E13: "Apakah ODHIV bisa dan boleh punya anak?"
// Timing disinkronkan per kalimat/klausa dari mp3 (scripts/retime.mjs) + jeda kontekstual (holds.json). Teks = narasi_final persis.
import { SYNC_SEGS as RAW, SYNC_DUR } from './sync';
import type { SyncSeg } from './sync';
import { toSegs, makeCues } from '../shared/cues';
export type { Seg, Cue } from '../shared/cues';

// koreksi manual: klausa kalimat 9 ("Lalu," / "bagaimana dengan menyusui?") dari retime terbalik waktunya
export const SYNC_SEGS: SyncSeg[] = RAW.map((s) =>
  s.n === 9
    ? { ...s, clauses: [{ ...s.clauses[0], a: s.a, b: s.a + 0.4 }, { ...s.clauses[1], a: s.a + 0.4, b: s.b }] }
    : s,
);
export const EP_DUR = SYNC_DUR; // suara + jeda + ekor diam 8 dtk
export const SEGS = toSegs(SYNC_SEGS);
export const CUES = makeCues(SYNC_SEGS);
export const CLOSE = SEGS[SEGS.length - 1].b + 0.9; // penutup tampil SETELAH narasi dan animasi selesai

export const T = (n: number) => SEGS[n - 1].a;
export const TE = (n: number) => SEGS[n - 1].b;
export const CL = (n: number, k: number) => SYNC_SEGS[n - 1].clauses[k].a;
// batas adegan (13 adegan) + penutup: adegan 1 = kalimat 1-2, lalu satu adegan per kalimat
export const SCENE_T = [0, T(3), T(4), T(5), T(6), T(7), T(8), T(9), T(10), T(11), T(12), T(13), T(14), CLOSE];
