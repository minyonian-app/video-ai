// OTOMATIS dari scripts/retime.mjs build S2E2 (jangan diedit tangan; ubah src/s2e2/holds.json lalu jalankan ulang).
// a,b = waktu VIDEO (detik) awal/akhir ucapan tiap kalimat setelah jeda disusun ulang. sa,sb = waktu di mp3 asli.
// clauses = potongan klausa tiap kalimat (waktu video; anchored=true bila waktunya dari jeda nyata), dipakai untuk subtitle.
export type SyncClause = { text: string; a: number; b: number; anchored: boolean };
export type SyncSeg = { n: number; text: string; a: number; b: number; sa: number; sb: number; clauses: SyncClause[] };
export const SYNC_SEGS: SyncSeg[] = [
 {
  "n": 1,
  "text": "Hasil tes HIV-mu positif?",
  "sa": 0,
  "sb": 1.82,
  "a": 0,
  "b": 1.82,
  "clauses": [
   {
    "text": "Hasil tes HIV-mu positif?",
    "a": 0,
    "b": 1.82,
    "anchored": true
   }
  ]
 },
 {
  "n": 2,
  "text": "Harus gimana?",
  "sa": 2.2,
  "sb": 3.02,
  "a": 2.52,
  "b": 3.34,
  "clauses": [
   {
    "text": "Harus gimana?",
    "a": 2.52,
    "b": 3.34,
    "anchored": true
   }
  ]
 },
 {
  "n": 3,
  "text": "Ini yang biasanya terjadi.",
  "sa": 3.49,
  "sb": 5.02,
  "a": 4.04,
  "b": 5.57,
  "clauses": [
   {
    "text": "Ini yang biasanya terjadi.",
    "a": 4.04,
    "b": 5.57,
    "anchored": true
   }
  ]
 },
 {
  "n": 4,
  "text": "Kamu akan diminta untuk minum ARV setiap hari.",
  "sa": 5.4,
  "sb": 8.37,
  "a": 6.77,
  "b": 9.74,
  "clauses": [
   {
    "text": "Kamu akan diminta untuk minum ARV setiap hari.",
    "a": 6.77,
    "b": 9.74,
    "anchored": true
   }
  ]
 },
 {
  "n": 5,
  "text": "Jumlah virus di darahmu akan dipantau secara berkala.",
  "sa": 8.68,
  "sb": 11.73,
  "a": 11.14,
  "b": 14.19,
  "clauses": [
   {
    "text": "Jumlah virus di darahmu akan dipantau secara berkala.",
    "a": 11.14,
    "b": 14.19,
    "anchored": true
   }
  ]
 },
 {
  "n": 6,
  "text": "ARV akan menekan replikasi virus, bukan menghapusnya.",
  "sa": 12.06,
  "sb": 15.82,
  "a": 14.89,
  "b": 18.65,
  "clauses": [
   {
    "text": "ARV akan menekan replikasi virus,",
    "a": 14.89,
    "b": 17.39,
    "anchored": true
   },
   {
    "text": "bukan menghapusnya.",
    "a": 17.53,
    "b": 18.65,
    "anchored": true
   }
  ]
 },
 {
  "n": 7,
  "text": "Umumnya dalam satu sampai enam bulan, virus turun sampai tidak terdeteksi.",
  "sa": 16.14,
  "sb": 21.15,
  "a": 19.35,
  "b": 24.36,
  "clauses": [
   {
    "text": "Umumnya dalam satu sampai enam bulan,",
    "a": 19.35,
    "b": 21.7,
    "anchored": true
   },
   {
    "text": "virus turun sampai tidak terdeteksi.",
    "a": 22.04,
    "b": 24.36,
    "anchored": true
   }
  ]
 },
 {
  "n": 8,
  "text": "Setelah sekitar enam bulan minum ARV rutin dan hasil tes viral load tidak terdeteksi, kamu tidak menularkan virus ke pasanganmu, selama ARV tetap rutin diminum.",
  "sa": 21.55,
  "sb": 32.12,
  "a": 25.56,
  "b": 36.13,
  "clauses": [
   {
    "text": "Setelah sekitar enam bulan minum ARV rutin dan hasil tes viral load tidak terdeteksi,",
    "a": 25.56,
    "b": 30.75,
    "anchored": true
   },
   {
    "text": "kamu tidak menularkan virus ke pasanganmu,",
    "a": 31.17,
    "b": 33.43,
    "anchored": true
   },
   {
    "text": "selama ARV tetap rutin diminum.",
    "a": 33.76,
    "b": 36.13,
    "anchored": true
   }
  ]
 },
 {
  "n": 9,
  "text": "Istilahnya U sama dengan U.",
  "sa": 32.44,
  "sb": 34.62,
  "a": 37.33,
  "b": 39.51,
  "clauses": [
   {
    "text": "Istilahnya U sama dengan U.",
    "a": 37.33,
    "b": 39.51,
    "anchored": true
   }
  ]
 },
 {
  "n": 10,
  "text": "Di fasilitas pemerintah, ARV gratis lewat jalur program Kemenkes.",
  "sa": 34.91,
  "sb": 39.29,
  "a": 40.61,
  "b": 44.99,
  "clauses": [
   {
    "text": "Di fasilitas pemerintah,",
    "a": 40.61,
    "b": 42,
    "anchored": true
   },
   {
    "text": "ARV gratis lewat jalur program Kemenkes.",
    "a": 42.17,
    "b": 44.99,
    "anchored": true
   }
  ]
 },
 {
  "n": 11,
  "text": "Statusmu dirahasiakan, itu prinsip layanan tes HIV.",
  "sa": 39.56,
  "sb": 43.39,
  "a": 45.59,
  "b": 49.42,
  "clauses": [
   {
    "text": "Statusmu dirahasiakan,",
    "a": 45.59,
    "b": 47.62,
    "anchored": true
   },
   {
    "text": "itu prinsip layanan tes HIV.",
    "a": 47.75,
    "b": 49.42,
    "anchored": true
   }
  ]
 },
 {
  "n": 12,
  "text": "Aturan Kemenkes juga menargetkan penghapusan stigma dan diskriminasi.",
  "sa": 43.65,
  "sb": 47.84,
  "a": 50.12,
  "b": 54.31,
  "clauses": [
   {
    "text": "Aturan Kemenkes juga menargetkan penghapusan stigma dan diskriminasi.",
    "a": 50.12,
    "b": 54.31,
    "anchored": true
   }
  ]
 },
 {
  "n": 13,
  "text": "Kalau minum ARV secara rutin, kamu masih bisa hidup normal.",
  "sa": 48.19,
  "sb": 51.88,
  "a": 55.11,
  "b": 58.8,
  "clauses": [
   {
    "text": "Kalau minum ARV secara rutin,",
    "a": 55.11,
    "b": 56.98,
    "anchored": true
   },
   {
    "text": "kamu masih bisa hidup normal.",
    "a": 57.13,
    "b": 58.8,
    "anchored": true
   }
  ]
 },
 {
  "n": 14,
  "text": "Jadi hasil positif bukan akhir.",
  "sa": 52.17,
  "sb": 54.55,
  "a": 59.6,
  "b": 61.98,
  "clauses": [
   {
    "text": "Jadi hasil positif bukan akhir.",
    "a": 59.6,
    "b": 61.98,
    "anchored": true
   }
  ]
 },
 {
  "n": 15,
  "text": "Itu awal perawatan, dan kamu tidak sendirian.",
  "sa": 54.88,
  "sb": 58.49,
  "a": 63.08,
  "b": 66.69,
  "clauses": [
   {
    "text": "Itu awal perawatan,",
    "a": 63.08,
    "b": 64.56,
    "anchored": true
   },
   {
    "text": "dan kamu tidak sendirian.",
    "a": 64.87,
    "b": 66.69,
    "anchored": true
   }
  ]
 }
];
export const AUDIO_END = 66.69; // akhir ucapan terakhir (waktu video)
export const TAIL = 8; // ekor diam setelah ucapan terakhir
export const SYNC_DUR = 74.69;
