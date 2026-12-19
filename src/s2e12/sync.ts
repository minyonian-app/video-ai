// OTOMATIS dari scripts/retime.mjs build S2E12 (jangan diedit tangan; ubah src/s2e12/holds.json lalu jalankan ulang).
// a,b = waktu VIDEO (detik) awal/akhir ucapan tiap kalimat setelah jeda disusun ulang. sa,sb = waktu di mp3 asli.
// clauses = potongan klausa tiap kalimat (waktu video; anchored=true bila waktunya dari jeda nyata), dipakai untuk subtitle.
export type SyncClause = { text: string; a: number; b: number; anchored: boolean };
export type SyncSeg = { n: number; text: string; a: number; b: number; sa: number; sb: number; clauses: SyncClause[] };
export const SYNC_SEGS: SyncSeg[] = [
 {
  "n": 1,
  "text": "Bisakah tertular HIV dari berbagi toilet?",
  "sa": 0,
  "sb": 2.62,
  "a": 0,
  "b": 2.62,
  "clauses": [
   {
    "text": "Bisakah tertular HIV dari berbagi toilet?",
    "a": 0,
    "b": 2.62,
    "anchored": true
   }
  ]
 },
 {
  "n": 2,
  "text": "Banyak yang khawatir tertular lewat dudukan toilet atau cipratan air seni.",
  "sa": 3.14,
  "sb": 7.43,
  "a": 3.42,
  "b": 7.71,
  "clauses": [
   {
    "text": "Banyak yang khawatir tertular lewat dudukan toilet atau cipratan air seni.",
    "a": 3.42,
    "b": 7.71,
    "anchored": true
   }
  ]
 },
 {
  "n": 3,
  "text": "Padahal, dudukan toilet hanya menyentuh kulit kita.",
  "sa": 7.75,
  "sb": 11.19,
  "a": 8.06,
  "b": 11.5,
  "clauses": [
   {
    "text": "Padahal,",
    "a": 8.06,
    "b": 9.21,
    "anchored": false
   },
   {
    "text": "dudukan toilet hanya menyentuh kulit kita.",
    "a": 9.21,
    "b": 11.5,
    "anchored": false
   }
  ]
 },
 {
  "n": 4,
  "text": "HIV tidak bisa masuk ke tubuh melalui kontak tersebut.",
  "sa": 11.67,
  "sb": 15,
  "a": 11.85,
  "b": 15.18,
  "clauses": [
   {
    "text": "HIV tidak bisa masuk ke tubuh melalui kontak tersebut.",
    "a": 11.85,
    "b": 15.18,
    "anchored": true
   }
  ]
 },
 {
  "n": 5,
  "text": "Selain itu, HIV menular melalui darah, air mani, cairan vagina, cairan rektal, dan ASI.",
  "sa": 15.4,
  "sb": 22.74,
  "a": 15.78,
  "b": 23.12,
  "clauses": [
   {
    "text": "Selain itu,",
    "a": 15.78,
    "b": 17.03,
    "anchored": false
   },
   {
    "text": "HIV menular melalui darah,",
    "a": 17.03,
    "b": 18.94,
    "anchored": false
   },
   {
    "text": "air mani,",
    "a": 19.27,
    "b": 19.93,
    "anchored": true
   },
   {
    "text": "cairan vagina,",
    "a": 20.28,
    "b": 21.21,
    "anchored": true
   },
   {
    "text": "cairan rektal,",
    "a": 21.49,
    "b": 21.96,
    "anchored": true
   },
   {
    "text": "dan ASI.",
    "a": 22.12,
    "b": 23.12,
    "anchored": true
   }
  ]
 },
 {
  "n": 6,
  "text": "Air seni bukan cairan penular HIV.",
  "sa": 23.07,
  "sb": 25.78,
  "a": 23.47,
  "b": 26.18,
  "clauses": [
   {
    "text": "Air seni bukan cairan penular HIV.",
    "a": 23.47,
    "b": 26.18,
    "anchored": true
   }
  ]
 },
 {
  "n": 7,
  "text": "Lalu, kenapa berbagi toilet tidak menyebabkan penularan?",
  "sa": 26.23,
  "sb": 29.74,
  "a": 26.88,
  "b": 30.39,
  "clauses": [
   {
    "text": "Lalu,",
    "a": 26.88,
    "b": 27.52,
    "anchored": true
   },
   {
    "text": "kenapa berbagi toilet tidak menyebabkan penularan?",
    "a": 27.75,
    "b": 30.39,
    "anchored": true
   }
  ]
 },
 {
  "n": 8,
  "text": "HIV membutuhkan sel target manusia untuk berkembang biak.",
  "sa": 30.24,
  "sb": 33.91,
  "a": 30.79,
  "b": 34.46,
  "clauses": [
   {
    "text": "HIV membutuhkan sel target manusia untuk berkembang biak.",
    "a": 30.79,
    "b": 34.46,
    "anchored": true
   }
  ]
 },
 {
  "n": 9,
  "text": "Virus juga harus masuk melalui selaput lendir, jaringan yang terluka, atau suntikan.",
  "sa": 34.28,
  "sb": 39.64,
  "a": 34.81,
  "b": 40.17,
  "clauses": [
   {
    "text": "Virus juga harus masuk melalui selaput lendir,",
    "a": 34.81,
    "b": 37.62,
    "anchored": true
   },
   {
    "text": "jaringan yang terluka,",
    "a": 37.81,
    "b": 37.84,
    "anchored": true
   },
   {
    "text": "atau suntikan.",
    "a": 38,
    "b": 40.17,
    "anchored": true
   }
  ]
 },
 {
  "n": 10,
  "text": "Duduk di toilet tidak memenuhi kondisi tersebut.",
  "sa": 39.99,
  "sb": 42.76,
  "a": 40.52,
  "b": 43.29,
  "clauses": [
   {
    "text": "Duduk di toilet tidak memenuhi kondisi tersebut.",
    "a": 40.52,
    "b": 43.29,
    "anchored": true
   }
  ]
 },
 {
  "n": 11,
  "text": "Memang, HIV bisa bertahan lebih lama dalam kondisi laboratorium dengan konsentrasi virus tinggi.",
  "sa": 43.16,
  "sb": 49.16,
  "a": 44.09,
  "b": 50.09,
  "clauses": [
   {
    "text": "Memang,",
    "a": 44.09,
    "b": 44.79,
    "anchored": false
   },
   {
    "text": "HIV bisa bertahan lebih lama dalam kondisi laboratorium dengan konsentrasi virus tinggi.",
    "a": 44.79,
    "b": 50.09,
    "anchored": false
   }
  ]
 },
 {
  "n": 12,
  "text": "Namun, kondisi itu berbeda dari lingkungan sehari-hari.",
  "sa": 49.57,
  "sb": 52.91,
  "a": 50.44,
  "b": 53.78,
  "clauses": [
   {
    "text": "Namun,",
    "a": 50.44,
    "b": 51.18,
    "anchored": false
   },
   {
    "text": "kondisi itu berbeda dari lingkungan sehari-hari.",
    "a": 51.18,
    "b": 53.78,
    "anchored": false
   }
  ]
 },
 {
  "n": 13,
  "text": "HIV tidak menular melalui permukaan benda.",
  "sa": 53.24,
  "sb": 56.27,
  "a": 54.13,
  "b": 57.16,
  "clauses": [
   {
    "text": "HIV tidak menular melalui permukaan benda.",
    "a": 54.13,
    "b": 57.16,
    "anchored": true
   }
  ]
 },
 {
  "n": 14,
  "text": "Jadi, dudukan toilet dan cipratan air seni bukan jalur penularan HIV.",
  "sa": 56.71,
  "sb": 61.47,
  "a": 57.66,
  "b": 62.42,
  "clauses": [
   {
    "text": "Jadi,",
    "a": 57.66,
    "b": 58.13,
    "anchored": false
   },
   {
    "text": "dudukan toilet dan cipratan air seni bukan jalur penularan HIV.",
    "a": 58.13,
    "b": 62.42,
    "anchored": false
   }
  ]
 },
 {
  "n": 15,
  "text": "Jalur penularan utamanya adalah hubungan seksual, penggunaan jarum suntik bergantian, dan dari ibu ke bayi.",
  "sa": 61.79,
  "sb": 68.76,
  "a": 63.12,
  "b": 70.09,
  "clauses": [
   {
    "text": "Jalur penularan utamanya adalah hubungan seksual,",
    "a": 63.12,
    "b": 66.27,
    "anchored": true
   },
   {
    "text": "penggunaan jarum suntik bergantian,",
    "a": 66.45,
    "b": 68.4,
    "anchored": true
   },
   {
    "text": "dan dari ibu ke bayi.",
    "a": 68.68,
    "b": 70.09,
    "anchored": true
   }
  ]
 }
];
export const AUDIO_END = 70.09; // akhir ucapan terakhir (waktu video)
export const TAIL = 8; // ekor diam setelah ucapan terakhir
export const SYNC_DUR = 78.09;
