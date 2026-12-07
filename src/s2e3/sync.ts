// OTOMATIS dari scripts/retime.mjs build S2E3 (jangan diedit tangan; ubah src/s2e3/holds.json lalu jalankan ulang).
// a,b = waktu VIDEO (detik) awal/akhir ucapan tiap kalimat setelah jeda disusun ulang. sa,sb = waktu di mp3 asli.
// clauses = potongan klausa tiap kalimat (waktu video; anchored=true bila waktunya dari jeda nyata), dipakai untuk subtitle.
export type SyncClause = { text: string; a: number; b: number; anchored: boolean };
export type SyncSeg = { n: number; text: string; a: number; b: number; sa: number; sb: number; clauses: SyncClause[] };
export const SYNC_SEGS: SyncSeg[] = [
 {
  "n": 1,
  "text": "Tidak ada perasaan yang salah saat pertama kali mendengar diagnosis HIV.",
  "sa": 0,
  "sb": 4.32,
  "a": 0,
  "b": 4.32,
  "clauses": [
   {
    "text": "Tidak ada perasaan yang salah saat pertama kali mendengar diagnosis HIV.",
    "a": 0,
    "b": 4.32,
    "anchored": true
   }
  ]
 },
 {
  "n": 2,
  "text": "Perasaan itu datang seperti ombak.",
  "sa": 4.95,
  "sb": 7.19,
  "a": 5.12,
  "b": 7.36,
  "clauses": [
   {
    "text": "Perasaan itu datang seperti ombak.",
    "a": 5.12,
    "b": 7.36,
    "anchored": true
   }
  ]
 },
 {
  "n": 3,
  "text": "Ada yang kaget, takut, atau sedih.",
  "sa": 7.5,
  "sb": 10.27,
  "a": 8.26,
  "b": 11.03,
  "clauses": [
   {
    "text": "Ada yang kaget,",
    "a": 8.26,
    "b": 9.29,
    "anchored": true
   },
   {
    "text": "takut,",
    "a": 9.64,
    "b": 10.07,
    "anchored": true
   },
   {
    "text": "atau sedih.",
    "a": 10.35,
    "b": 11.03,
    "anchored": true
   }
  ]
 },
 {
  "n": 4,
  "text": "Itu reaksi manusia yang wajar, dan kamu tidak sendirian.",
  "sa": 10.83,
  "sb": 14.64,
  "a": 11.38,
  "b": 15.19,
  "clauses": [
   {
    "text": "Itu reaksi manusia yang wajar,",
    "a": 11.38,
    "b": 13.19,
    "anchored": true
   },
   {
    "text": "dan kamu tidak sendirian.",
    "a": 13.58,
    "b": 15.19,
    "anchored": true
   }
  ]
 },
 {
  "n": 5,
  "text": "Lalu apa yang membantu?",
  "sa": 15.16,
  "sb": 16.63,
  "a": 15.69,
  "b": 17.16,
  "clauses": [
   {
    "text": "Lalu apa yang membantu?",
    "a": 15.69,
    "b": 17.16,
    "anchored": true
   }
  ]
 },
 {
  "n": 6,
  "text": "Pertama, beri dirimu jeda.",
  "sa": 17.08,
  "sb": 19.13,
  "a": 18.06,
  "b": 20.11,
  "clauses": [
   {
    "text": "Pertama,",
    "a": 18.06,
    "b": 18.66,
    "anchored": true
   },
   {
    "text": "beri dirimu jeda.",
    "a": 18.98,
    "b": 20.11,
    "anchored": true
   }
  ]
 },
 {
  "n": 7,
  "text": "Tidak semua harus diputuskan hari ini.",
  "sa": 19.61,
  "sb": 21.81,
  "a": 20.46,
  "b": 22.66,
  "clauses": [
   {
    "text": "Tidak semua harus diputuskan hari ini.",
    "a": 20.46,
    "b": 22.66,
    "anchored": true
   }
  ]
 },
 {
  "n": 8,
  "text": "Kedua, cari satu orang yang aman untuk bercerita.",
  "sa": 22.31,
  "sb": 25.64,
  "a": 23.76,
  "b": 27.09,
  "clauses": [
   {
    "text": "Kedua,",
    "a": 23.76,
    "b": 24.26,
    "anchored": true
   },
   {
    "text": "cari satu orang yang aman untuk bercerita.",
    "a": 24.68,
    "b": 27.09,
    "anchored": true
   }
  ]
 },
 {
  "n": 9,
  "text": "Ketiga, cari teman sesama orang dengan HIV.",
  "sa": 26.15,
  "sb": 29.31,
  "a": 28.19,
  "b": 31.35,
  "clauses": [
   {
    "text": "Ketiga,",
    "a": 28.19,
    "b": 28.76,
    "anchored": true
   },
   {
    "text": "cari teman sesama orang dengan HIV.",
    "a": 29.15,
    "b": 31.35,
    "anchored": true
   }
  ]
 },
 {
  "n": 10,
  "text": "Penelitian menunjukkan dukungan sesama ODHIV membantu orang bertahan dalam perawatan.",
  "sa": 29.81,
  "sb": 35.44,
  "a": 31.85,
  "b": 37.48,
  "clauses": [
   {
    "text": "Penelitian menunjukkan dukungan sesama ODHIV membantu orang bertahan dalam perawatan.",
    "a": 31.85,
    "b": 37.48,
    "anchored": true
   }
  ]
 },
 {
  "n": 11,
  "text": "Keempat, mulai berobat bersama tenaga kesehatan.",
  "sa": 35.92,
  "sb": 39.1,
  "a": 38.58,
  "b": 41.76,
  "clauses": [
   {
    "text": "Keempat,",
    "a": 38.58,
    "b": 39.04,
    "anchored": true
   },
   {
    "text": "mulai berobat bersama tenaga kesehatan.",
    "a": 39.49,
    "b": 41.76,
    "anchored": true
   }
  ]
 },
 {
  "n": 12,
  "text": "Tapi ombak pertama bukan gambaran seluruh laut.",
  "sa": 39.54,
  "sb": 42.69,
  "a": 42.86,
  "b": 46.01,
  "clauses": [
   {
    "text": "Tapi ombak pertama bukan gambaran seluruh laut.",
    "a": 42.86,
    "b": 46.01,
    "anchored": true
   }
  ]
 },
 {
  "n": 13,
  "text": "Di Indonesia, lebih dari dua ratus lima puluh ribu orang dengan HIV sedang menjalani pengobatan ARV.",
  "sa": 43.13,
  "sb": 49.74,
  "a": 46.71,
  "b": 53.32,
  "clauses": [
   {
    "text": "Di Indonesia,",
    "a": 46.71,
    "b": 47.74,
    "anchored": false
   },
   {
    "text": "lebih dari dua ratus lima puluh ribu orang dengan HIV sedang menjalani pengobatan ARV.",
    "a": 47.74,
    "b": 53.32,
    "anchored": false
   }
  ]
 },
 {
  "n": 14,
  "text": "Perasaan pertama itu nyata, tapi ia bukan satu-satunya bab dalam ceritamu.",
  "sa": 50.3,
  "sb": 55.49,
  "a": 53.67,
  "b": 58.86,
  "clauses": [
   {
    "text": "Perasaan pertama itu nyata,",
    "a": 53.67,
    "b": 55.34,
    "anchored": true
   },
   {
    "text": "tapi ia bukan satu-satunya bab dalam ceritamu.",
    "a": 55.77,
    "b": 58.86,
    "anchored": true
   }
  ]
 }
];
export const AUDIO_END = 58.86; // akhir ucapan terakhir (waktu video)
export const TAIL = 8; // ekor diam setelah ucapan terakhir
export const SYNC_DUR = 66.86;
