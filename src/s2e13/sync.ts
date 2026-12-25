// OTOMATIS dari scripts/retime.mjs build S2E13 (jangan diedit tangan; ubah src/s2e13/holds.json lalu jalankan ulang).
// a,b = waktu VIDEO (detik) awal/akhir ucapan tiap kalimat setelah jeda disusun ulang. sa,sb = waktu di mp3 asli.
// clauses = potongan klausa tiap kalimat (waktu video; anchored=true bila waktunya dari jeda nyata), dipakai untuk subtitle.
export type SyncClause = { text: string; a: number; b: number; anchored: boolean };
export type SyncSeg = { n: number; text: string; a: number; b: number; sa: number; sb: number; clauses: SyncClause[] };
export const SYNC_SEGS: SyncSeg[] = [
 {
  "n": 1,
  "text": "Orang dengan HIV bisa dan boleh punya anak?",
  "sa": 0,
  "sb": 3.05,
  "a": 0,
  "b": 3.05,
  "clauses": [
   {
    "text": "Orang dengan HIV bisa dan boleh punya anak?",
    "a": 0,
    "b": 3.05,
    "anchored": true
   }
  ]
 },
 {
  "n": 2,
  "text": "Bisa.",
  "sa": 3.51,
  "sb": 4.01,
  "a": 3.4,
  "b": 3.9,
  "clauses": [
   {
    "text": "Bisa.",
    "a": 3.4,
    "b": 3.9,
    "anchored": true
   }
  ]
 },
 {
  "n": 3,
  "text": "Dengan penanganan yang tepat, risiko penularan HIV dari ibu ke bayi bisa ditekan hingga sangat rendah.",
  "sa": 4.27,
  "sb": 10.65,
  "a": 4.7,
  "b": 11.08,
  "clauses": [
   {
    "text": "Dengan penanganan yang tepat,",
    "a": 4.7,
    "b": 6.15,
    "anchored": false
   },
   {
    "text": "risiko penularan HIV dari ibu ke bayi bisa ditekan hingga sangat rendah.",
    "a": 6.15,
    "b": 11.08,
    "anchored": false
   }
  ]
 },
 {
  "n": 4,
  "text": "Tujuannya sederhana, mencegah virus sampai ke bayi.",
  "sa": 10.93,
  "sb": 14.39,
  "a": 11.48,
  "b": 14.94,
  "clauses": [
   {
    "text": "Tujuannya sederhana,",
    "a": 11.48,
    "b": 12.72,
    "anchored": true
   },
   {
    "text": "mencegah virus sampai ke bayi.",
    "a": 12.94,
    "b": 14.94,
    "anchored": true
   }
  ]
 },
 {
  "n": 5,
  "text": "Persiapannya dimulai sebelum kehamilan, dengan menjalani terapi ARV sedini mungkin dan meneruskannya selama kehamilan hingga menyusui.",
  "sa": 14.72,
  "sb": 23.74,
  "a": 15.54,
  "b": 24.56,
  "clauses": [
   {
    "text": "Persiapannya dimulai sebelum kehamilan,",
    "a": 15.54,
    "b": 18.11,
    "anchored": true
   },
   {
    "text": "dengan menjalani terapi ARV sedini mungkin dan meneruskannya selama kehamilan hingga menyusui.",
    "a": 18.27,
    "b": 24.56,
    "anchored": true
   }
  ]
 },
 {
  "n": 6,
  "text": "Saat persalinan, ketika hasil pengecekan viral load rendah, persalinan normal umumnya aman.",
  "sa": 24.04,
  "sb": 29.89,
  "a": 25.46,
  "b": 31.31,
  "clauses": [
   {
    "text": "Saat persalinan,",
    "a": 25.46,
    "b": 26.02,
    "anchored": false
   },
   {
    "text": "ketika hasil pengecekan viral load rendah,",
    "a": 26.02,
    "b": 29.06,
    "anchored": false
   },
   {
    "text": "persalinan normal umumnya aman.",
    "a": 29.23,
    "b": 31.31,
    "anchored": true
   }
  ]
 },
 {
  "n": 7,
  "text": "Namun, operasi caesar terencana sekitar minggu ke-38 dianjurkan jika viral load tidak diketahui.",
  "sa": 30.12,
  "sb": 37.16,
  "a": 31.71,
  "b": 38.75,
  "clauses": [
   {
    "text": "Namun,",
    "a": 31.71,
    "b": 31.72,
    "anchored": false
   },
   {
    "text": "operasi caesar terencana sekitar minggu ke-38 dianjurkan jika viral load tidak diketahui.",
    "a": 31.72,
    "b": 38.75,
    "anchored": false
   }
  ]
 },
 {
  "n": 8,
  "text": "Setelah lahir, bayi yang terpapar HIV perlu mendapat obat, idealnya dalam enam jam pertama.",
  "sa": 37.47,
  "sb": 43.8,
  "a": 39.25,
  "b": 45.58,
  "clauses": [
   {
    "text": "Setelah lahir,",
    "a": 39.25,
    "b": 39.55,
    "anchored": false
   },
   {
    "text": "bayi yang terpapar HIV perlu mendapat obat,",
    "a": 39.55,
    "b": 43,
    "anchored": false
   },
   {
    "text": "idealnya dalam enam jam pertama.",
    "a": 43.24,
    "b": 45.58,
    "anchored": true
   }
  ]
 },
 {
  "n": 9,
  "text": "Lalu, bagaimana dengan menyusui?",
  "sa": 44.08,
  "sb": 46.22,
  "a": 46.38,
  "b": 48.52,
  "clauses": [
   {
    "text": "Lalu,",
    "a": 46.38,
    "b": 45.51,
    "anchored": false
   },
   {
    "text": "bagaimana dengan menyusui?",
    "a": 45.51,
    "b": 48.52,
    "anchored": false
   }
  ]
 },
 {
  "n": 10,
  "text": "Penggunaan pengganti ASI menghilangkan risiko penularan melalui ASI.",
  "sa": 46.49,
  "sb": 50.65,
  "a": 48.92,
  "b": 53.08,
  "clauses": [
   {
    "text": "Penggunaan pengganti ASI menghilangkan risiko penularan melalui ASI.",
    "a": 48.92,
    "b": 53.08,
    "anchored": true
   }
  ]
 },
 {
  "n": 11,
  "text": "Pilihan ini perlu dibahas bersama dokter.",
  "sa": 50.91,
  "sb": 53.46,
  "a": 53.53,
  "b": 56.08,
  "clauses": [
   {
    "text": "Pilihan ini perlu dibahas bersama dokter.",
    "a": 53.53,
    "b": 56.08,
    "anchored": true
   }
  ]
 },
 {
  "n": 12,
  "text": "Langkah tersebut membutuhkan kepatuhan minum obat dan pemantauan rutin.",
  "sa": 53.71,
  "sb": 57.76,
  "a": 56.43,
  "b": 60.48,
  "clauses": [
   {
    "text": "Langkah tersebut membutuhkan kepatuhan minum obat dan pemantauan rutin.",
    "a": 56.43,
    "b": 60.48,
    "anchored": true
   }
  ]
 },
 {
  "n": 13,
  "text": "Dengan ARV, risiko penularan dari ibu ke bayi dapat turun hingga kurang dari satu persen.",
  "sa": 58.07,
  "sb": 64.03,
  "a": 60.88,
  "b": 66.84,
  "clauses": [
   {
    "text": "Dengan ARV,",
    "a": 60.88,
    "b": 61.66,
    "anchored": false
   },
   {
    "text": "risiko penularan dari ibu ke bayi dapat turun hingga kurang dari satu persen.",
    "a": 61.66,
    "b": 66.84,
    "anchored": false
   }
  ]
 },
 {
  "n": 14,
  "text": "Karena itu, konsultasikan rencana kehamilan dengan dokter sejak awal.",
  "sa": 64.26,
  "sb": 68.67,
  "a": 67.54,
  "b": 71.95,
  "clauses": [
   {
    "text": "Karena itu,",
    "a": 67.54,
    "b": 68.08,
    "anchored": false
   },
   {
    "text": "konsultasikan rencana kehamilan dengan dokter sejak awal.",
    "a": 68.08,
    "b": 71.95,
    "anchored": false
   }
  ]
 }
];
export const AUDIO_END = 71.95; // akhir ucapan terakhir (waktu video)
export const TAIL = 8; // ekor diam setelah ucapan terakhir
export const SYNC_DUR = 79.95;
