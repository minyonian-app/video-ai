# Insight revisi (preferensi tetap pemilik konten)

Dicatat dari revisi berulang. README.md = cara kerja pipeline; berkas ini = SELERA dan larangan yang sudah terbukti diminta berulang. Baca penuh sebelum membuat atau merevisi episode apa pun. Tambah satu baris tiap kali revisi mengungkap aturan baru (sebut episode sumbernya).

Cara memakai: pemilik cukup bilang "ingat insight revisi" atau "terapkan INSIGHT-REVISI.md ke S2Exx". Lalu periksa satu per satu seluruh adegan episode itu terhadap daftar di bawah, perbaiki yang melanggar, dan catat pelanggaran yang ditemukan.

## Tokoh
- Pasangan selalu laki-laki + perempuan (perempuan = `pink`, atau peran lain + rambut). Tidak ada adegan sesama jenis. (README, S2E4)
- "Kamu" = biru, laki-laki. ODHIV/orang dengan HIV yang digambar = perempuan pink bila berpasangan dengan kamu. (S2E5)
- Hanya karakter modular `src/shared/actor.tsx`; jangan membuat tokoh sendiri. (S2E5)
- Gerak tokoh harus wajar: lengan menekuk natural, tangan menggenggam benda di tempat yang benar (sendok digenggam di tengah gagang). Tidak ada benda melayang antar dua orang. (S2E5)
- Bayi dan anak kecil memakai komponen `Baby` (`src/shared/actor.tsx`: kepala besar, badan bulat, anggota badan pendek gemuk, popok, tanpa wajah), BUKAN `Actor` dewasa yang diperkecil. Redesain bayi yang lebih realistis (bermuka, anatomi detail, pose samping) ditolak: tetap gaya `Baby`. (S2E13)
- Bayi tidak boleh melayang masuk/keluar perut. Hamil = perut ibu membesar (`ActorSide` `belly`); setelah lahir bayi ada di boks atau digendong. (S2E13)
- Tokoh tidak boleh berdiri di posisi yang sama sepanjang video: tiap beberapa kalimat pindah tempat dan ganti aksi (jalan, duduk, membungkuk, menggendong, minum, menunjuk). (S2E13)
- Tokoh tidak boleh tiba-tiba hilang, melompat, atau ngibrit: di dunia memanjang pakai satu figur dokter per tempat (sudah menunggu, atau masuk berjalan pelan dari luar layar), jangan memindahkan satu figur antar tempat; baru membungkuk/duduk setelah sampai. (S2E13)

## Tampilan
- Lantai = area gelap dari garis tanah ke bawah layar, tanpa garis tipis; adegan abstrak tanpa lantai. (README)
- Singkatan tidak boleh muncul di visual tanpa kepanjangan: tulis "National Institutes of Health (NIH)", "World Health Organization (WHO)". (S2E5)
- Tidak ada teks karangan di label; pill hanya memakai kata dari narasi. (README)
- Visual biologis (pembuluh darah dst.) memenuhi lebar layar sampai ujung, bukan bentuk kapsul/pil. (S2E5)
- Jangan tambah objek dekoratif yang tidak realistis atau tidak diminta (mis. piring tambahan di dekat tokoh pada "meja ramai"). Kalau ragu, hapus. (S2E5)
- Gambar sederhana lebih baik daripada animasi berlebihan: kalau cukup piring + sendok, jangan tambah keran, busa, dsb. (S2E5)
- Latar thumbnail HANYA dari tema yang sudah ada di `THEMES` (`biru`, `indigo`, `teal`, `biruLembut`, `ungu`), sesuai aturan README; jangan menciptakan warna baru. Kalau video memakai beberapa gradien, pilih yang bukan biru bila episode sebelumnya sudah biru, supaya grid Instagram tidak biru semua. (S2E5)
- Warna biru dipakai hanya untuk "kamu". Samakan gaya visual dengan episode tetangga (mis. S2E4: tetes, jaringan, pembuluh, kotak titik). (README, S2E5)

- Kilat/flash kamera berwarna putih polos menutup layar sekejap, tanpa warna kuning atau sorot berbentuk segitiga. (S2E10)
- Rentang waktu dalam hari (mis. jendela waktu tes) digambar sebagai kalender hari yang terisi satu per satu, bukan batang/garis rentang. (S2E10)

## Makan dan benda sehari-hari
- Adegan makan berdua: masing-masing punya piring sendiri, meja cukup lebar, sendok mengaduk/memotong makanan di piring, TIDAK disuapkan ke mulut. (S2E5)
- "Satu piring, satu sendok" = alat makan rumah yang dicuci lalu dipakai orang lain, bukan dua orang makan sepiring. (S2E5)
- "Berbagi makanan" = satu orang menyodorkan piring ke orang lain. (S2E5)
- Minum obat cukup SEKALI per adegan (berkali-kali terbaca seperti 3 obat); rutinitas diwakili kalender yang tercentang. (S2E13)
- Obat ARV digambar sebagai botol (`PillBottle`), bukan strip blister atau tablet lepas. (S2E13)

## Narasi dan suara
- Jangan mengubah `narasi_final`. Bila mp3 diganti pemilik (mis. singkatan diucapkan penuh), subtitle dan label mengikuti ucapan, lalu sinkron ulang dan koreksi klausa manual. (S2E5)
- Cairan tubuh yang tidak menular (air liur dst.) digambar statis dan disilang, jangan dianimasikan berpindah dari orang ke orang. (S2E5)
- Singkatan yang dibaca sebagai kata (mis. ASI) harus terdengar "asi", bukan dieja "A-E-S-I": periksa audionya; saat memasukkan teks ke ElevenLabs tulis "asi". Kalau sudah terlanjur dieja, memotong vokal ejaan saja TIDAK cukup (masih terdengar "A-E-S-I"): ganti dengan bunyi asli dari kata lain di rekaman yang sama (contoh: `scripts/fix_asi_s2e13.py`, "as" dari "operasi"). (S2E13)

## Proses
- Revisi menimpa versi lama; jangan membuat versi alternatif berdampingan. (S2E4, S2E5)
- Setelah revisi: render ulang penuh dan kirim mp4 + thumbnail; lapor singkat dalam bahasa Indonesia santai.

## Alur visual dan transisi (dari kritik revisi S2E11)
- Satu episode = satu panggung yang bersambung, BUKAN 13 adegan yang saling fade. Tokoh utama dan benda penting dipertahankan lintas kalimat (bergeser, membesar, berganti pose lewat keyframe `kf`), bukan dihapus lalu digambar ulang di adegan baru. Benda baru masuk dengan slide atau pop, benda lama keluar dengan slide; hindari `SceneWrap` yang menyilang-pudarkan seluruh layar dan jangan pakai zoom `settle` per adegan. (S2E11)
- "Timeline" harus terbaca sebagai garis waktu: satu bar bersambung (fase awal, kronis, AIDS) + sumbu waktu berpanah + tanda tahun + penunjuk "sekarang" yang bergerak mengikuti kalimat dan bertahan sampai akhir bagian itu. Tiga pill/kotak terpisah dengan penanda yang melompat BUKAN timeline. (S2E11)
- Penanda posisi, virus, dan tokoh tetap satu objek yang sama sepanjang bagian itu; yang berubah hanya posisi, ukuran, dan pose. (S2E11)
- Tutup lensa (veil) dipakai untuk "tidak terlihat dari luar" vs "terlihat di dalam", jangan memunculkan tokoh baru hanya untuk menunjukkan perbedaan itu. (S2E11)
- Jangan menaruh pill atau label di atas objek yang sedang bergerak (hati, penunjuk waktu, perisai); cek dengan still di momen puncak aksi. (S2E11)
- Panggung bersambung boleh berupa satu dunia memanjang: kamera menggeser antar tempat sementara tokoh berjalan ke sana; jangan cuma satu latar diam dengan benda keluar masuk. (S2E13)

## Thumbnail (dari revisi S2E11)
- Thumbnail TIDAK memakai pill/tulisan di bawah ilustrasi; teks hanya judul episode. Berlaku untuk semua thumbnail berikutnya (aturan "boleh satu pill label" di README tidak dipakai lagi). (S2E11)
- Badge silang/centang tidak boleh menutupi tokoh atau bagian tubuhnya; taruh di ruang kosong di samping atau di atas. Kaca pembesar juga tidak boleh menimpa tokoh lain. (S2E11)
- Kalender jendela tes: hari setelah jendela tetap menyala (tidak kembali kosong), dengan legenda 3 tingkat: belum terbaca, mulai terbaca, bisa diandalkan. (S2E10)
