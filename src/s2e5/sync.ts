// OTOMATIS dari scripts/retime.mjs build S2E5 (jangan diedit tangan; ubah src/s2e5/holds.json lalu jalankan ulang).
// a,b = waktu VIDEO (detik) awal/akhir ucapan tiap kalimat setelah jeda disusun ulang. sa,sb = waktu di mp3 asli.
// clauses = potongan klausa tiap kalimat (waktu video; anchored=true bila waktunya dari jeda nyata), dipakai untuk subtitle.
export type SyncClause = { text: string; a: number; b: number; anchored: boolean };
export type SyncSeg = { n: number; text: string; a: number; b: number; sa: number; sb: number; clauses: SyncClause[] };
export const SYNC_SEGS: SyncSeg[] = [
 {
  "n": 1,
  "text": "Satu piring, satu sendok.",
  "sa": 0,
  "sb": 1.97,
  "a": 0,
  "b": 1.97,
  "clauses": [
   {
    "text": "Satu piring,",
    "a": 0,
    "b": 0.94,
    "anchored": true
   },
   {
    "text": "satu sendok.",
    "a": 1.14,
    "b": 1.97,
    "anchored": true
   }
  ]
 },
 {
  "n": 2,
  "text": "Apakah HIV bisa ikut berpindah?",
  "sa": 2.39,
  "sb": 4.48,
  "a": 2.77,
  "b": 4.86,
  "clauses": [
   {
    "text": "Apakah HIV bisa ikut berpindah?",
    "a": 2.77,
    "b": 4.86,
    "anchored": true
   }
  ]
 },
 {
  "n": 3,
  "text": "Tidak.",
  "sa": 4.94,
  "sb": 5.25,
  "a": 5.16,
  "b": 5.47,
  "clauses": [
   {
    "text": "Tidak.",
    "a": 5.16,
    "b": 5.47,
    "anchored": true
   }
  ]
 },
 {
  "n": 4,
  "text": "HIV hanya menular lewat lima cairan: darah, air mani, cairan vagina, cairan dubur, dan air susu ibu.",
  "sa": 5.82,
  "sb": 14.14,
  "a": 6.47,
  "b": 14.79,
  "clauses": [
   {
    "text": "HIV hanya menular lewat lima cairan:",
    "a": 6.47,
    "b": 9.02,
    "anchored": true
   },
   {
    "text": "darah,",
    "a": 9.48,
    "b": 9.5,
    "anchored": false
   },
   {
    "text": "air mani,",
    "a": 9.5,
    "b": 10.07,
    "anchored": false
   },
   {
    "text": "cairan vagina,",
    "a": 10.3,
    "b": 11,
    "anchored": true
   },
   {
    "text": "cairan dubur,",
    "a": 11.25,
    "b": 12.23,
    "anchored": true
   },
   {
    "text": "dan air susu ibu.",
    "a": 12.55,
    "b": 14.79,
    "anchored": true
   }
  ]
 },
 {
  "n": 5,
  "text": "Makanan dan minuman bukan salah satunya, jadi sendok dan piring hanya membawa sisa makanan.",
  "sa": 14.47,
  "sb": 20.14,
  "a": 15.49,
  "b": 21.16,
  "clauses": [
   {
    "text": "Makanan dan minuman bukan salah satunya,",
    "a": 15.49,
    "b": 17.72,
    "anchored": true
   },
   {
    "text": "jadi sendok dan piring hanya membawa sisa makanan.",
    "a": 17.97,
    "b": 21.16,
    "anchored": true
   }
  ]
 },
 {
  "n": 6,
  "text": "Air liur juga bukan cairan penular.",
  "sa": 20.52,
  "sb": 22.53,
  "a": 21.46,
  "b": 23.47,
  "clauses": [
   {
    "text": "Air liur juga bukan cairan penular.",
    "a": 21.46,
    "b": 23.47,
    "anchored": true
   }
  ]
 },
 {
  "n": 7,
  "text": "Menurut NIH, HIV tidak menyebar lewat air liur, jadi sendok yang menyentuh mulut tidak membawa HIV ke orang berikutnya.",
  "sa": 22.94,
  "sb": 30.83,
  "a": 23.97,
  "b": 31.86,
  "clauses": [
   {
    "text": "Menurut NIH,",
    "a": 23.97,
    "b": 25.05,
    "anchored": true
   },
   {
    "text": "HIV tidak menyebar lewat air liur,",
    "a": 25.36,
    "b": 27.56,
    "anchored": true
   },
   {
    "text": "jadi sendok yang menyentuh mulut tidak membawa HIV ke orang berikutnya.",
    "a": 27.81,
    "b": 31.86,
    "anchored": true
   }
  ]
 },
 {
  "n": 8,
  "text": "Keringat, air mata, dan urine pun bukan.",
  "sa": 31.2,
  "sb": 33.77,
  "a": 32.16,
  "b": 34.73,
  "clauses": [
   {
    "text": "Keringat,",
    "a": 32.16,
    "b": 32.63,
    "anchored": true
   },
   {
    "text": "air mata,",
    "a": 32.92,
    "b": 33.4,
    "anchored": false
   },
   {
    "text": "dan urine pun bukan.",
    "a": 33.4,
    "b": 34.73,
    "anchored": false
   }
  ]
 },
 {
  "n": 9,
  "text": "Lalu, penularan butuh jalan masuk: cairan penular harus bertemu selaput lendir atau aliran darah.",
  "sa": 34.16,
  "sb": 40.56,
  "a": 35.03,
  "b": 41.43,
  "clauses": [
   {
    "text": "Lalu,",
    "a": 35.03,
    "b": 35.54,
    "anchored": true
   },
   {
    "text": "penularan butuh jalan masuk:",
    "a": 35.76,
    "b": 37.3,
    "anchored": true
   },
   {
    "text": "cairan penular harus bertemu selaput lendir atau aliran darah.",
    "a": 37.53,
    "b": 41.43,
    "anchored": true
   }
  ]
 },
 {
  "n": 10,
  "text": "Makan bersama tidak membuka jalan itu.",
  "sa": 40.92,
  "sb": 43.3,
  "a": 41.73,
  "b": 44.11,
  "clauses": [
   {
    "text": "Makan bersama tidak membuka jalan itu.",
    "a": 41.73,
    "b": 44.11,
    "anchored": true
   }
  ]
 },
 {
  "n": 11,
  "text": "Memang, dalam kondisi yang sangat tidak biasa, darah dalam jumlah cukup besar yang bercampur air liur bisa menimbulkan risiko jika masuk melalui luka.",
  "sa": 43.67,
  "sb": 52.98,
  "a": 44.71,
  "b": 54.02,
  "clauses": [
   {
    "text": "Memang,",
    "a": 44.71,
    "b": 45.31,
    "anchored": false
   },
   {
    "text": "dalam kondisi yang sangat tidak biasa,",
    "a": 45.31,
    "b": 47.74,
    "anchored": false
   },
   {
    "text": "darah dalam jumlah cukup besar yang bercampur air liur bisa menimbulkan risiko jika masuk melalui luka.",
    "a": 47.74,
    "b": 54.02,
    "anchored": false
   }
  ]
 },
 {
  "n": 12,
  "text": "Namun, hal ini tidak menjadikan berbagi peralatan makan sebagai aktivitas berisiko menularkan HIV.",
  "sa": 53.38,
  "sb": 59.71,
  "a": 54.32,
  "b": 60.65,
  "clauses": [
   {
    "text": "Namun,",
    "a": 54.32,
    "b": 55.03,
    "anchored": false
   },
   {
    "text": "hal ini tidak menjadikan berbagi peralatan makan sebagai aktivitas berisiko menularkan HIV.",
    "a": 55.03,
    "b": 60.65,
    "anchored": false
   }
  ]
 },
 {
  "n": 13,
  "text": "Menurut WHO, HIV tidak menyebar lewat ciuman, pelukan, atau berbagi makanan.",
  "sa": 60.07,
  "sb": 65.7,
  "a": 60.95,
  "b": 66.58,
  "clauses": [
   {
    "text": "Menurut WHO,",
    "a": 60.95,
    "b": 62.01,
    "anchored": true
   },
   {
    "text": "HIV tidak menyebar lewat ciuman,",
    "a": 62.28,
    "b": 64.24,
    "anchored": false
   },
   {
    "text": "pelukan,",
    "a": 64.24,
    "b": 64.55,
    "anchored": false
   },
   {
    "text": "atau berbagi makanan.",
    "a": 64.74,
    "b": 66.58,
    "anchored": true
   }
  ]
 },
 {
  "n": 14,
  "text": "Tidak perlu memisahkan peralatan makan.",
  "sa": 65.99,
  "sb": 68.19,
  "a": 67.08,
  "b": 69.28,
  "clauses": [
   {
    "text": "Tidak perlu memisahkan peralatan makan.",
    "a": 67.08,
    "b": 69.28,
    "anchored": true
   }
  ]
 },
 {
  "n": 15,
  "text": "Piring boleh sama, meja makan boleh ramai.",
  "sa": 68.61,
  "sb": 71.5,
  "a": 70.28,
  "b": 73.17,
  "clauses": [
   {
    "text": "Piring boleh sama,",
    "a": 70.28,
    "b": 71.3,
    "anchored": true
   },
   {
    "text": "meja makan boleh ramai.",
    "a": 71.55,
    "b": 73.17,
    "anchored": true
   }
  ]
 }
];
export const AUDIO_END = 73.17; // akhir ucapan terakhir (waktu video)
export const TAIL = 8; // ekor diam setelah ucapan terakhir
export const SYNC_DUR = 81.17;
