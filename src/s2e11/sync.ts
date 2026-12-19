// OTOMATIS dari scripts/retime.mjs build S2E11 (jangan diedit tangan; ubah src/s2e11/holds.json lalu jalankan ulang).
// a,b = waktu VIDEO (detik) awal/akhir ucapan tiap kalimat setelah jeda disusun ulang. sa,sb = waktu di mp3 asli.
// clauses = potongan klausa tiap kalimat (waktu video; anchored=true bila waktunya dari jeda nyata), dipakai untuk subtitle.
export type SyncClause = { text: string; a: number; b: number; anchored: boolean };
export type SyncSeg = { n: number; text: string; a: number; b: number; sa: number; sb: number; clauses: SyncClause[] };
export const SYNC_SEGS: SyncSeg[] = [
 {
  "n": 1,
  "text": "Bisakah kamu mengenali seseorang dengan HIV dari penampilannya?",
  "sa": 0,
  "sb": 3.92,
  "a": 0,
  "b": 3.92,
  "clauses": [
   {
    "text": "Bisakah kamu mengenali seseorang dengan HIV dari penampilannya?",
    "a": 0,
    "b": 3.92,
    "anchored": true
   }
  ]
 },
 {
  "n": 2,
  "text": "Tidak bisa.",
  "sa": 4.49,
  "sb": 5.19,
  "a": 4.72,
  "b": 5.42,
  "clauses": [
   {
    "text": "Tidak bisa.",
    "a": 4.72,
    "b": 5.42,
    "anchored": true
   }
  ]
 },
 {
  "n": 3,
  "text": "Pada awal infeksi, sebagian orang mengalami demam, ruam, atau nyeri otot seperti sedang flu.",
  "sa": 5.48,
  "sb": 11.61,
  "a": 6.32,
  "b": 12.45,
  "clauses": [
   {
    "text": "Pada awal infeksi,",
    "a": 6.32,
    "b": 7.76,
    "anchored": false
   },
   {
    "text": "sebagian orang mengalami demam,",
    "a": 7.76,
    "b": 9.62,
    "anchored": false
   },
   {
    "text": "ruam,",
    "a": 9.95,
    "b": 10.46,
    "anchored": false
   },
   {
    "text": "atau nyeri otot seperti sedang flu.",
    "a": 10.46,
    "b": 12.45,
    "anchored": false
   }
  ]
 },
 {
  "n": 4,
  "text": "Namun, sebagian lainnya tidak merasakan gejala apa pun.",
  "sa": 11.91,
  "sb": 15.38,
  "a": 12.85,
  "b": 16.32,
  "clauses": [
   {
    "text": "Namun,",
    "a": 12.85,
    "b": 13.56,
    "anchored": false
   },
   {
    "text": "sebagian lainnya tidak merasakan gejala apa pun.",
    "a": 13.56,
    "b": 16.32,
    "anchored": false
   }
  ]
 },
 {
  "n": 5,
  "text": "Setelah fase awal, HIV memasuki fase kronis.",
  "sa": 15.68,
  "sb": 19.29,
  "a": 16.72,
  "b": 20.33,
  "clauses": [
   {
    "text": "Setelah fase awal,",
    "a": 16.72,
    "b": 18.31,
    "anchored": false
   },
   {
    "text": "HIV memasuki fase kronis.",
    "a": 18.31,
    "b": 20.33,
    "anchored": false
   }
  ]
 },
 {
  "n": 6,
  "text": "Virus tetap aktif di dalam tubuh, tetapi seseorang bisa merasa sehat selama bertahun-tahun.",
  "sa": 19.55,
  "sb": 25.52,
  "a": 20.73,
  "b": 26.7,
  "clauses": [
   {
    "text": "Virus tetap aktif di dalam tubuh,",
    "a": 20.73,
    "b": 22.78,
    "anchored": true
   },
   {
    "text": "tetapi seseorang bisa merasa sehat selama bertahun-tahun.",
    "a": 23,
    "b": 26.7,
    "anchored": true
   }
  ]
 },
 {
  "n": 7,
  "text": "Tanpa pengobatan, fase ini dapat berlangsung sepuluh tahun atau lebih.",
  "sa": 25.81,
  "sb": 30.49,
  "a": 27.1,
  "b": 31.78,
  "clauses": [
   {
    "text": "Tanpa pengobatan,",
    "a": 27.1,
    "b": 28.17,
    "anchored": false
   },
   {
    "text": "fase ini dapat berlangsung sepuluh tahun atau lebih.",
    "a": 28.17,
    "b": 31.78,
    "anchored": false
   }
  ]
 },
 {
  "n": 8,
  "text": "Dengan ARV yang diminum teratur, perkembangan HIV dapat ditekan sehingga seseorang bisa tetap sehat dan mencegah HIV berkembang menjadi AIDS.",
  "sa": 30.78,
  "sb": 39.94,
  "a": 32.18,
  "b": 41.34,
  "clauses": [
   {
    "text": "Dengan ARV yang diminum teratur,",
    "a": 32.18,
    "b": 34.27,
    "anchored": false
   },
   {
    "text": "perkembangan HIV dapat ditekan sehingga seseorang bisa tetap sehat dan mencegah HIV berkembang menjadi AIDS.",
    "a": 34.27,
    "b": 41.34,
    "anchored": false
   }
  ]
 },
 {
  "n": 9,
  "text": "Lalu, bagaimana dengan AIDS?",
  "sa": 40.48,
  "sb": 42.14,
  "a": 42.14,
  "b": 43.8,
  "clauses": [
   {
    "text": "Lalu,",
    "a": 42.14,
    "b": 42.68,
    "anchored": false
   },
   {
    "text": "bagaimana dengan AIDS?",
    "a": 42.68,
    "b": 43.8,
    "anchored": false
   }
  ]
 },
 {
  "n": 10,
  "text": "AIDS adalah tahap lanjut infeksi HIV, ketika sistem kekebalan tubuh sudah sangat lemah.",
  "sa": 42.69,
  "sb": 48.27,
  "a": 44.3,
  "b": 49.88,
  "clauses": [
   {
    "text": "AIDS adalah tahap lanjut infeksi HIV,",
    "a": 44.3,
    "b": 46.8,
    "anchored": true
   },
   {
    "text": "ketika sistem kekebalan tubuh sudah sangat lemah.",
    "a": 47.01,
    "b": 49.88,
    "anchored": true
   }
  ]
 },
 {
  "n": 11,
  "text": "Pada tahap ini, seseorang dapat mengalami penyakit tertentu, seperti infeksi oportunistik, atau memiliki jumlah CD4 di bawah 200.",
  "sa": 48.55,
  "sb": 57.58,
  "a": 50.28,
  "b": 59.31,
  "clauses": [
   {
    "text": "Pada tahap ini,",
    "a": 50.28,
    "b": 51.88,
    "anchored": false
   },
   {
    "text": "seseorang dapat mengalami penyakit tertentu,",
    "a": 51.88,
    "b": 53.8,
    "anchored": false
   },
   {
    "text": "seperti infeksi oportunistik,",
    "a": 53.97,
    "b": 56.86,
    "anchored": false
   },
   {
    "text": "atau memiliki jumlah CD4 di bawah 200.",
    "a": 56.86,
    "b": 59.31,
    "anchored": false
   }
  ]
 },
 {
  "n": 12,
  "text": "Jadi, HIV tidak selalu terlihat dari penampilan.",
  "sa": 57.93,
  "sb": 61.28,
  "a": 60.11,
  "b": 63.46,
  "clauses": [
   {
    "text": "Jadi,",
    "a": 60.11,
    "b": 61.81,
    "anchored": false
   },
   {
    "text": "HIV tidak selalu terlihat dari penampilan.",
    "a": 61.81,
    "b": 63.46,
    "anchored": false
   }
  ]
 },
 {
  "n": 13,
  "text": "Bahkan, seseorang bisa hidup dengan HIV tanpa gejala selama bertahun-tahun.",
  "sa": 61.47,
  "sb": 66.97,
  "a": 63.81,
  "b": 69.31,
  "clauses": [
   {
    "text": "Bahkan,",
    "a": 63.81,
    "b": 65.38,
    "anchored": false
   },
   {
    "text": "seseorang bisa hidup dengan HIV tanpa gejala selama bertahun-tahun.",
    "a": 65.38,
    "b": 69.31,
    "anchored": false
   }
  ]
 },
 {
  "n": 14,
  "text": "Hanya tes HIV yang bisa mengetahui status seseorang.",
  "sa": 67.17,
  "sb": 71.08,
  "a": 69.81,
  "b": 73.72,
  "clauses": [
   {
    "text": "Hanya tes HIV yang bisa mengetahui status seseorang.",
    "a": 69.81,
    "b": 73.72,
    "anchored": true
   }
  ]
 }
];
export const AUDIO_END = 73.72; // akhir ucapan terakhir (waktu video)
export const TAIL = 8; // ekor diam setelah ucapan terakhir
export const SYNC_DUR = 81.72;
