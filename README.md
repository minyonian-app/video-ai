# video-ai

> **Wajib baca juga: [INSIGHT-REVISI.md](INSIGHT-REVISI.md)** = daftar selera/larangan pemilik konten hasil revisi berulang (tokoh, tampilan, singkatan, adegan makan, dst.). Tambahkan aturan baru di sana tiap kali ada revisi yang mengungkap preferensi baru.

Template video edukasi HIV/ARV (9:16, hybrid 3D + flat), dibuat dengan Remotion.

Alur: baris GSheet "Antrean Konten AI (HIV)" -> mp3 dari Drive -> segmentasi jeda -> render lapisan 3D (Plate3D) + lapisan label (Overlay) -> komposit ffmpeg + loudnorm.

## Perintah
- `npm install`
- `npx remotion bundle src/index.ts --out-dir=out/bundle`
- Lapisan 3D: `npx remotion render out/bundle Plate3D out/plN.mp4 --frames=A-B --gl=swangle --muted`
- Lapisan label: `npx remotion render out/bundle Overlay out/overlay.webm --codec=vp8 --pixel-format=yuva420p --image-format=png`
- Gabung: lihat `scripts/hybrid.sh`

Catatan: episode lama (ep2, ep3, ep3arv, ep5) memakai `public/vo.mp3` yang tidak disimpan di repo. Episode baru memakai konvensi kode episode di bawah.

## Konvensi episode baru (kode episode dari kolom `episode`, mis. S1E3)
- **Kode episode** = isi kolom `episode` di sheet, persis (S1E3). Dipakai untuk semua nama berkas.
- **Suara**: `public/vo/<KODE>.mp3` (mis. `public/vo/S1E3.mp3`), di-commit dan di-push oleh Arso ke repo. Kolom `link_dubbing` tidak dipakai lagi. Kalau berkas belum ada di repo, proses episode itu batal dan bilang mp3 mana yang kurang; jangan mengunduh dari Drive.
- **Kode**: folder `src/<kode huruf kecil>/` (mis. `src/s1e3/`), composition `<KODE>Full` (mis. `S1E3Full`), audio dibaca dengan `staticFile('vo/<KODE>.mp3')`. Jangan memakai `vo.mp3`.
- **Render**: `scripts/render_<kode huruf kecil>.sh` (potongan berurutan di `out/<KODE>/`, bisa dilanjut, gabung + loudnorm), hasil akhir `out/<KODE>.mp4`. Pola mengikuti `scripts/render_ep3arv.sh`.
- **Hasil akhir untuk PWA**: setelah render, salin `out/<KODE>.mp4` ke `media/video/<KODE>.mp4` (mis. `media/video/S1E5.mp4`) dan commit. Cover di `media/cover/<KODE>.png`. Nama berkas selalu kode episode persis seperti kolom `episode` di sheet. PWA `app/maknapositif.html` membaca path ini; tidak ada kolom `link_video` di sheet. Jangan push ulang mp4 yang sama kecuali memang direvisi (riwayat git menyimpan semua versi).
- **Data PWA**: `media/episodes.json` = salinan kolom `episode`, `status`, `judul`, `tanggal_tayang`, `deskripsi_youtube`, `deskripsi_tiktok`, `deskripsi_instagram` dari sheet untuk episode yang sudah punya video atau cover. Diperbarui setiap kali episode baru dirender atau caption di sheet berubah (jalankan ulang sinkron dari sheet, jangan edit tangan). Kode di sheet bisa bergeser kalau urutan episode diubah; nama berkas di `media/` harus mengikuti kode TERBARU di sheet (contoh: video CD4 sekarang S3E2, `media/cover/S3E2.png`).
- Folder dan skrip episode lama tidak diubah.

---

## Gaya visual baku (berlaku untuk SEMUA episode baru)

Dipakai sebagai default. Referensi implementasi: `src/ep2/` (episode "Apa bedanya HIV dan AIDS?", composition `Ep2Full` = `Plate2` + `Overlay2` + audio). Judul baru cukup dibuatkan `timeline.ts`, `World*.tsx`, `Overlay*.tsx` baru dengan aturan ini, tanpa tanya ulang soal gaya.

**Format**: 9:16, 1080x1920, 30 fps, Remotion 4, font Plus Jakarta Sans (400/600/800; tidak ada 700).

**Latar**
- Hanya gradien vertikal 3 warna. TIDAK ada bokeh/partikel melayang (2D maupun 3D).
- Warna gradien bergeser halus (±1,4 dtk) tiap pergantian scene, lihat `GRADS` di `World2.tsx`: biru laut (pembuka/sel), indigo (grafik CD4), ungu kebiruan (dua jalur), teal (viral load vs CD4), biru laut (rantai), hijau teal (ARV), biru lembut (penutup). Palet tetap dingin dan tenang, jangan merah/gelap mengancam.
- Di atas gradien ada glow radial lembut di tengah.

**Tidak ada indikator tahap/step pill bernomor.** Alur dibuat mengalir. Legenda hanya dipakai untuk visual abstrak (aturan di bawah).

**Legenda (kontekstual, hanya untuk hal abstrak)**
- Fungsi: menerjemahkan visual yang artinya tidak bisa ditebak dari bentuknya, misalnya DNA, enzim (mis. protease), virus, sel CD4, partikel/titik berwarna, grafik atau bar dengan 2 garis/warna atau lebih, dan analogi yang tidak langsung ketebak. Isinya mengikuti konteks adegan, bukan selalu HIV dan CD4.
- Tidak dipakai untuk objek yang sudah jelas dari bentuknya (orang, rumah, jam, kalender, hati, klinik). Tidak ada legenda "orang" untuk gambar orang. Tidak dobel dengan label pill untuk hal yang sama.
- Tampilan: pill kecil soft filled tanpa garis tepi di atas (y=250), titik warna + label, maksimal 3 item, fade halus.
- Waktu tampil: pertama kali objek abstrak muncul, tampil penuh sekitar 4-5 detik lalu fade. Muncul lagi hanya kalau objeknya kembali setelah jeda panjang (adegan lain tanpa objek itu), atau ada beberapa warna abstrak sekaligus yang rawan tertukar. Untuk grafik/bar, legenda tetap selama grafiknya ada di layar.
- Sumber: ditentukan pembuat video per adegan di kode episode (tidak ada scene-spec lagi). Adegan tanpa kebutuhan = tanpa legenda.
- Episode lama (ep2, ep3arv) masih memakai legenda statis versi lama (`SHOW_LEGEND` / `Legend`); episode baru ikut aturan ini.

**Label (pill)**
- Pill bulat terisi (tanpa garis tepi), bayangan lembut, teks tebal 800. Tidak harus tersambung garis ke objek.
- Palet `PK`: virus koral `#FF9C85`, sel/CD4 biru `#8FBDF7`, reseptor kuning `#F4D77E`, RT/ARV teal `#72E3D3`, buruk/AIDS merah `#FF6B5E`, netral `#EAF2FB`, abu `#B9C3D0`.
- Hemat: hanya istilah kunci. Kalimat yang sudah jelas di narasi/subtitle tidak diulang jadi label.

**Subtitle**
- Kecil, di y=1462, ukuran 42, tengah, bayangan teks; tidak menutupi animasi. Mengikuti kolom `narasi_final` di sheet.
- Kata kunci diberi warna aksen: CD4 biru `#8FBDF7`, HIV/virus/viral/load koral muda `#FFB7A5`, AIDS `#FF8A7A`, ARV teal `#72E3D3`, angka 200 kuning `#F4D77E` (tabel `ACC` di `Overlay2.tsx`).
- Subtitle disembunyikan saat teks penutup tampil.

**Kartu & grafik**: kartu berisi gradasi putih transparan + bayangan lembut, TANPA garis tepi. Grafik: sumbu `#E8F0FA`, CD4 biru `#8FBDF7`, viral load `#FF6B4D`, ambang 200 putus-putus kuning.

**Transisi**: tiap layer datar baru masuk dengan zoom-out halus (1,035 -> 1,0 dalam 1 dtk, fungsi `settle`); layer 3D hanya dipasang pada rentang 3D agar render hemat.

**Penutup**: teks muncul pelan berurutan (fade+naik ±1 dtk) sesuai narasi, gambar orang bergerak sangat halus. Kalimat terakhir selalu menampilkan referensi + logo, lihat bagian "Penutup: referensi jurnal + logo" di bawah.

**Pagar konten (wajib)**: tidak menampilkan nomor stadium (pakai "tahap lanjut"); ARV tidak digambarkan sebagai senjata; HIV tidak digambarkan hilang total (kurva viral load tetap di atas sumbu); tanpa citra pasien/rumah sakit.

**Render**: `scripts/render_ep2.sh` (potongan berurutan, bisa dilanjut, lalu gabung + loudnorm I=-14). Bagian 3D ±4,4 dtk/frame (software GL), bagian datar ±0,5-0,9 dtk/frame; total ±1 jam untuk 82 dtk. Suara `public/vo.mp3` tidak disimpan di repo; ambil dari link_dubbing di sheet.

---

## Desain tokoh baku: CD4, virus HIV, komandan (wajib dipakai ulang di SEMUA episode baru)

Arso suka desain CD4 dan virus HIV dari video "Kenapa HIV menyerang CD4?" dan ingin seri berikutnya tetap memakai bentuk yang sama. Kode acuannya ada di `src/shared/shapes.tsx` (`FlatVirus`, `FlatCell`, `Figure`, `Star`, palet `SHAPE_COL`). Import dari sana, jangan menggambar ulang atau membuat varian baru.

- **Virus HIV (`FlatVirus`)**: bola koral `#FF9C85`, 14 duri pendek radial (batang `#FF8E70`, bulatan pucat `#FFE3DA` di ujung), highlight putih tipis di kiri atas. Tanpa wajah. Boleh diberi `rot` dan `dim`, bentuknya tidak diubah.
- **Sel CD4 (`FlatCell`)**: bola biru muda `#8FBDF7`, inti biru tua `#5B97E0` sedikit bergeser ke kanan bawah, highlight yang sama. Reseptor CD4 = batang kuning `#F4D77E` dengan bulatan kuning pucat `#FFF3C4` di ujung, melingkar di permukaan (`rec` 0..1 mengatur panjangnya, 16 batang). Sel kekebalan lain memakai `FlatCell` yang sama dengan warna netral (abu `#B9C3D0`, sel B `#C9C3E6`) dan tanpa reseptor.
- **Komandan = CD4 dalam analogi tentara (`Figure` dengan `cmd`)**: figur datar bertubuh biru `#8FBDF7`, topi biru tua `#5B97E0`, bintang emas `#F4D77E` di dada. Prajurit = figur yang sama tanpa bintang, warna netral.

### Katalog library objek (`src/shared/library.tsx`)

Selain `shapes.tsx`, semua objek di bawah ini WAJIB diimpor dari `src/shared/library.tsx` (video). Jangan menggambar ulang; kalau butuh objek baru, tambahkan dulu ke library, lalu catat di sini. Semua komponen: `cx, cy` (posisi), `s` (skala, default 1), `rot` (derajat), `op` (opacity). Warna dari `LIB_COL` (+ `SHAPE_COL`). Flat, tanpa outline, tanpa wajah.

| Kelompok | Komponen (parameter khusus) |
|---|---|
| Biologi | `TCytoCell`, `BCell`, `Antibody(color)`, `RNAStrand(len, phase)`, `DNAHelix(len)`, `Enzyme(kind: rt/integrase/protease)`, `Membrane(w, receptors:[{x, kind: cd4/ccr5/cxcr4}])` |
| Obat | `Capsule(colorA, colorB)`, `Tablet` (ARV/TLD, juga untuk PEP: kapsul oranye muda salem `#FFA27B` rata + coakan pendek, tanpa kilau), `TabletPrEP` (PrEP: tablet biru muda bertulisan "PrEP"; PrEP dan ARV/TLD/PEP selalu beda warna), `Blister(taken)` (6 tablet ARV kapsul oranye), `PillBottle`, `Glass(fill)` (gelas air, untuk adegan minum obat), `Syringe(fill)` |
| Data | `LineChart(points, threshold, progress, smooth)` (smooth = kurva mulus tanpa patahan), `PercentBars(items:[{label,pct}])`, `Clock(frac, hour)`, `Calendar(marks)` |
| Tes | `Magnifier` (kaca pembesar; isi lensa digambar adegan, clipPath lingkaran r=92*s), `BloodDrop`, `BloodTube(level)`, `TestKit(lines: 0/1/2)`, `CheckBadge`, `CrossBadge` |
| Analogi | `Train(wagons, wagonColor)`, `Station(label, state: open/blocked/virus)`, `Dam(level)`, `Battery(level)`, `City(lit)`, `Shield`, `Car(color)`, `Scoreboard(home, away, pending)`, `Gear(rust: 0..1)` |
| Lalu lintas (analogi) | `Road(w, h)` (jalan dengan marka tengah; mobil = `Car`) |
| Olahraga (analogi) | `Goal(net)` (gawang + jaring, net 0..1 = kembung), `Ball` |
| Data (lanjutan) | `CompareBars(labelA, labelB, pa, pb, mark)` (dua bar tanpa angka, B = 2,35x A, penanda 2x) |
| Pose (S2E2) | `PersonPose(color, bow, lift)` (orang berpose: `bow` -1 lega .. 0 netral .. 1 tertunduk, `lift` 0..1 lengan terangkat; Person lama tidak diubah) |
| Hasil tes (S2E3) | `LabReport(result)` (kertas hasil tes HIV: judul HASIL TES, baris data, "HIV" besar, badge POSITIF; nominal 340x450) |
| Pencegahan & bayi (S2E4) | `Condom` (kemasan kondom putih bergerigi dengan cincin; nominal 150x190), `BloodBagStand(level)` (kantong darah di tiang infus beroda; pusat = tengah tiang, tinggi 540, ujung selang di (-40, 20) lokal), `BabyBottle(level)` (botol susu bayi, dot kuning; analogi menyusui) |
| Kalender sobek (S2E2) | `TearCalendar(month, next, tear)` (kalender dengan nama bulan; `tear` 0..1 = halaman atas terkelupas dari sudut kiri atas, jatuh, memudar, memperlihatkan bulan `next`; untuk hitungan bulan) |
| Uang (analogi) | `Coin` (koin polos; dengan `CrossBadge` = gratis) |
| Manusia & tempat | `Person(color, kid)`, `Group(n)`, `Heart`, `Hug`, `MotherBaby`, `Home`, `Clinic`, `Hospital` (rumah sakit; juga `public/svg/rumah-sakit.svg`), `SpeechBubble(text, tail, w)`, `Lock(open)`, `Document(kind: paper/card, stamp)` |
| Peran & pose (S2E1) | `Doctor(color)` (jas putih + stetoskop), `PointHand(flip)` (tangan menuding, menghakimi; menunjuk kiri, `flip` = menunjuk kanan), `Embrace(colorA, colorB, heart)` (dua orang saling merangkul), `BodyLens` (virus di dalam lensa bening di dada), `Tie(len, broken)` (ikatan manik, putus saat broken 0..1), `DiningTable(w)` (meja makan + piring + gelas), `Sun` (matahari pagi) |
| Lengan & ruang (S2E1 alt) | `ArmReach(len, color)` (lengan menjangkau; `rot` = arah dari bahu), `Chair`, `DeskFront(w)` (meja konsultasi, digambar setelah orang agar terlihat duduk), `Vessel(w, h)` (pembuluh darah abstrak) |
| Infeksi lain (S2E6) | `Microbe(color)` (kuman kapsul ungu muda dengan bintik dan bulu getar; untuk infeksi menular seksual lain/mikroba umum, BUKAN varian HIV) |
| Serangga (S2E7) | `Mosquito(belly, wing, prob)` (nyamuk ramping beruas: perut bisa terisi darah 0..1, `wing` = fase kepakan, `prob` = panjang belalai; garis belalai di y=0 menghadap kanan, putar lewat `rot`; direvisi Des 2026 agar terbaca sebagai nyamuk) |
| Nyamuk mendarat (S2E7) | `MosquitoFeed(depth, dmax, belly, wing)` (nyamuk berdiri di permukaan kulit: kaki di garis y=0, tubuh miring kepala ke bawah, belalai miring ~58 derajat menembus kulit; titik (cx,cy) = titik belalai masuk; `depth` 0..1 menembus sedalam `dmax`; menghadap kanan, balik lewat `scale(-1 1)`; ukuran wajar nyamuk kecil, skala 0.5 di tampak lebar) |
| Biji (S2E8) | `Seed(sprout)` (biji analogi virus yang tertidur di tanah; `sprout` 0..1 = tunas hijau; BUKAN varian HIV) |
| Alat pribadi (S2E9) | `Razor(color)` (pisau cukur), `Toothbrush(color)` (sikat gigi); keduanya menghadap atas |
| Kamar mandi (S2E12) | `Toilet` (toilet duduk tampak samping menghadap kanan: tangki di kiri, dudukan putih di y=50, lantai di y=200 dari pusat panggul; pasangan dengan `ActorSide` pose `duduk`, pusat panggul = garis tanah - 200*s) |

### Objek 3D (`src/shared3d/`): alternatif, bukan pengganti

Versi 3D dari sebagian objek katalog di atas, untuk dicampur dengan adegan flat. Versi flat di `src/shared/` TIDAK diubah dan tetap default. Pakai versi 3D hanya kalau Arso memintanya untuk episode itu ("render S2E10 versi 3D").

![Katalog objek 3D](scripts/3d/katalog.webp)

**Cara pakai**
- Episode yang sudah ada, tanpa mengubah kode: `bash scripts/render3d.sh S2E10` -> `out/S2E10-3d.mp4` (hasil flat tidak tertimpa). Di baliknya: `OBJEK=3d npx remotion bundle ...` mengalihkan import `../shared/shapes` dan `../shared/library` ke `src/shared3d/`.
- Episode baru yang memang campuran: impor langsung `from '../shared3d/shapes'` dan `from '../shared3d/library'`. Isinya sama lengkap dengan `src/shared/`; nama, props, ukuran, dan titik pusat sama. Ingin satu objek tetap flat? Impor objek itu dari `../shared/`.
- Objek 3D = gambar transparan hasil Blender di `public/3d/`, jadi tidak butuh WebGL dan tidak memperlambat render.

**Yang 3D** (benda yang bervolume dan jadi pusat perhatian)

| Kelompok | Komponen |
|---|---|
| Biologi | `FlatVirus`, `FlatCell` (CD4 biru, abu), `TCytoCell`, `BCell`, `Antibody`, `DNAHelix`, `Enzyme`, `Microbe`, `BodyLens` (isinya) |
| Obat & tes | `Capsule`, `Tablet`, `TabletPrEP`, `Blister`, `PillBottle`, `Syringe`, `BloodDrop`, `BloodTube` |
| Analogi | `Shield`, `Heart`, `Lock`, `Gear`, `Coin`, `Seed` |

**Yang sengaja tetap flat**: semua tokoh manusia (`Actor`, `Person`, dst.), lantai, latar, teks, pill, subtitle, legenda, grafik, kalender, jam, dokumen, badge, balon ucap, kaca pembesar, gedung, kendaraan, pembuluh darah dan membran. Tokoh dan informasi harus tetap satu gaya di seluruh seri; 3D hanya aksen.

**Aturan**
- Warna, arah cahaya (kiri atas), dan bentuk dasar mengikuti versi flat. Tanpa wajah, tanpa outline, tanpa bayangan jatuh ke latar.
- Warna khusus yang belum punya gambar 3D otomatis memakai versi flat. Kalau itu terjadi di samping objek 3D sejenis, tambahkan varian warnanya di `scripts/3d/build.py`.
- Objek yang digambar langsung di kode episode (bukan dari `src/shared/`) tetap flat.
- `virus`, `kapsul`, `tablet-*` punya gambar per sudut, jadi cahayanya tidak ikut berputar. Objek lain ikut berputar bersama cahayanya; hindari `rot` besar yang terus bergerak untuk objek itu.
- Resolusi gambar 512 px. Jaga objek tidak lebih besar dari sekitar 700 px di layar; kalau perlu lebih besar, render ulang objek itu dengan `--size 1024`.

**Menambah atau mengubah objek 3D**: bentuk ada di `scripts/3d/build.py` (cara pasang di atas file). Tambah fungsi + baris di `SPEC`, jalankan `python scripts/3d/build.py <nama>`, daftarkan komponennya di `src/shared3d/`, `npx tsc --noEmit`, lalu catat di tabel ini.

### Karakter modular (`src/shared/actor.tsx`): untuk episode bercerita, bukan skala mikro

Dipakai untuk adegan yang tokohnya manusia (S2 dan seterusnya: orang, dokter, keluarga, masyarakat). Adegan skala mikro (virus, sel CD4, darah) TETAP memakai `shapes.tsx`/`library.tsx`. File ini terpisah dan tidak mengubah `Person`, `PersonPose`, `Doctor`, dkk di `library.tsx`; episode lama (S2E1, S2E2, dst.) tidak berubah sampai diminta direvisi.

Satu anatomi, empat identitas. Kepala besar (diameter 124), badan berisi, lengan dan kaki kapsul gemuk, tanpa wajah, flat, tanpa outline. Tinggi sekitar 5,8 kepala. Semua tokoh memakai bentuk, proporsi, dan rig yang sama; yang beda hanya warna dan atribut.

| Peran (`role`) | Warna | Dipakai untuk |
|---|---|---|
| `blue` | biru | tokoh utama ("kamu") |
| `purple` | ungu + jas putih + stetoskop (otomatis; matikan dengan `coat={false}`) | dokter |
| `yellow` | kuning | keluarga / orang terdekat |
| `teal` | teal | masyarakat / orang lain |
| `pink` | pink + ikat kuda (default) | tokoh perempuan, mis. pasangan tokoh utama |

**Gender = rambut, bukan warna.** Prop `hair` (`'ponytail'` ikat kuda dengan ikat rambut putih, `'bun'` cepol, `'bob'` pendek, `'none'` tanpa rambut = cowok) bisa dipasang di role warna mana pun, mis. `<Actor role="teal" hair="bob" />` untuk perempuan di masyarakat. Default: `pink` = `ponytail`, role lain = `none`. Warna rambut otomatis versi gelap dari warna role; ganti lewat `hairColor`. Rambut hanya layer di kepala (ikut miring), anatomi tidak berubah. Pasangan cowok-cewek: tokoh cowok `blue`/warna biasa tanpa rambut, tokoh cewek `pink` (atau role lain + `hair`).

Komponen (semua: `cx, cy, s, rot, op`, ditambah `role`, `pose`, `debug`):
- `Actor` = tampak depan. `pose` = `{ head, lean, armL, armR, legL, legR }`; tiap lengan/kaki = `[sendi besar, siku/lutut, pergelangan]` dalam derajat.
- `ActorSide` = tampak samping (menghadap kanan), fleksi nyata: duduk, jalan, membungkuk. `pose` = `{ head, lean, armN, armF, legN, legF }` (N = sisi dekat penonton, F = sisi jauh).
- `Chair` = kursi (objek terpisah). Orang duduk memakai `POSES_SIDE.duduk`; geser orang+kursi bersama `translate(0 136)` supaya telapak kaki menapak.
- Preset pose yang sudah diuji: `POSES_FRONT` (`berdiri`, `tanganDiDada`, `kepalaMiring`, `melangkah`, `lenganNaik`), `POSES_SIDE` (`berdiri`, `duduk`, `jalan`, `menunjukAtas`, `membungkuk`, `tanganDiDagu`). Pose bisa diinterpolasi per frame (angka-angka sendi), jadi gerak tinggal `interpolate` antar pose.
- `PartPreview` = tiap bagian tubuh terpisah beserta pivotnya (untuk lembar anatomi/debug).

Aturan:
- **Pasangan = selalu cowok dan cewek (default WAJIB, konteks Indonesia).** Setiap adegan atau episode yang memuat pasangan (suami-istri, pacar, pasangan seksual, pasangan yang diperiksa/ditest bersama, dst.) memakai satu tokoh cowok (tanpa rambut) dan satu tokoh cewek (`pink`, atau role lain + `hair`). Jangan pernah menggambar pasangan sesama jenis kecuali narasi_final secara eksplisit menyebutnya. Tokoh "kamu" default cowok (`blue`, tanpa rambut), jadi pasangannya `pink`; kalau narasi menandai "kamu" perempuan (istri, ibu, dll.), "kamu" = `pink` dan pasangannya `blue`. Peran keluarga ikut kata di narasi: ayah/suami/anak laki-laki = tanpa rambut, ibu/istri/anak perempuan = `hair` (`ponytail`/`bun`/`bob`), warna tetap warna peran (keluarga = kuning). Kalau narasi tidak menyebut jenis kelamin dan tokohnya cuma satu, pakai tanpa rambut.
- **Lantai = area gelap, BUKAN garis.** Adegan yang punya tanah memakai satu garis tanah yang sama (`GROUND`, S2E1 alt: y = 1440) dan lantainya digambar sebagai persegi panjang gelap (`#030E26`, opacity sekitar 0,34) dari garis tanah sampai tepi bawah layar, tanpa garis tipis. Letakkan di DALAM grup adegan (supaya ikut zoom kamera) dan gambar sebelum tokoh. Kaki semua tokoh berdiri di garis tanah yang sama di tiap adegan supaya transisi antaradegan tidak melompat. Adegan abstrak (grafik, pembuluh darah) tidak perlu lantai.
- **Kerumunan atau orang di kejauhan = setengah badan (dipotong di pinggang) di dalam gelembung, hilang dengan fade satu per satu.** Jangan memakai siklus jalan untuk menandai orang menjauh.
- **Latar gambar tempat (kamar, kantor, dst.) hanya dipakai kalau diminta.** Default: gradasi polos + lantai gelap.
- Jangan mengubah bentuk dasar (kepala, torso, lengan, kaki, palet). Revisi pose cukup lewat sudut sendi.
- Sudut sendi dibatasi otomatis supaya pose tetap terbaca (siku maks 135 derajat, lutut maks 125 derajat, dst.). Jangan memaksa pose ekstrem.
- Tampak depan tidak bisa menoleh atau membungkuk ke depan; pakai `ActorSide` untuk itu. Kepala tanpa wajah hanya bisa miring, bukan menengok.
- Warna "kamu" (biru) tidak dipakai untuk benda lain (aturan "Satu warna, satu peran" tetap berlaku).
- Atribut baru (mis. perawat, seragam sekolah) = layer pakaian tambahan seperti jas dokter, bukan anatomi baru.

### Alur pembuatan video (tanpa storyboard)

Video dibuat langsung dari `narasi_final` + `public/vo/<KODE>.mp3`. Kolom `storyboard` di sheet TIDAK dibaca dan tidak ada scene-spec JSON. Pembuat video merancang adegan sendiri lalu menuliskannya sebagai kode per episode di `src/<kode huruf kecil>/`.

1. **Bongkar mp3 dulu: sinkron per kalimat + jeda sesuai cerita.** ElevenLabs membaca narasi tanpa putus, jadi timing tidak boleh diambil dari proporsi karakter. Jalankan:
   - `node scripts/retime.mjs analyze <KODE> <narasi.txt>` (narasi.txt = `narasi_final` apa adanya, satu paragraf per baris). Skrip memotong narasi jadi kalimat dan klausa (batas koma/titik dua), mendeteksi jeda nyata di mp3 (`silencedetect`), lalu mencocokkan klausa ke jeda secara monoton. Hasil: `src/<kode>/segments.json` + laporan konsol. **Baca bagian "perlu dicek"**: kalimat yang jedanya terlalu pendek atau selisih waktunya besar harus dicek manual (dengar atau lihat spektrum), bukan diterima begitu saja. Kalau masih ragu, boleh transkripsi mp3 dengan `creative_transcribe_audio` (ElevenLabs, memakai kredit) hanya untuk episode yang ditandai.
   - Tulis `src/<kode>/holds.json`: `{ "default": 0.45, "tail": 6, "after": { "<no. kalimat>": detik } }`. `after` = jeda SETELAH kalimat itu. Atur menurut cerita: default 0,45 dtk; 0,9 sampai 1,4 dtk setelah hook, setelah kalimat yang memicu aksi visual penting (benda bergerak, berubah, terhalang), dan sebelum kalimat penutup; 1,5 sampai 2 dtk kalau aksinya panjang dan harus terlihat dulu. Jeda pendek (0,3 sampai 0,45) untuk kalimat lanjutan yang saling nyambung. Jangan menaruh jeda panjang di semua kalimat (jadi lamban); pilih titik yang memang butuh dilihat. Batas total: lihat "Aturan kualitas" di bawah (maks sekitar 10% durasi suara).
   - `node scripts/retime.mjs build <KODE>`: menyusun ulang audio per kalimat dengan jeda baru -> `out/<KODE>/vo_synced.wav` dan menulis `src/<kode>/sync.ts` (waktu VIDEO tiap kalimat dan klausa; jangan diedit tangan). Isi suara tidak diubah, hanya jedanya.
   - Di `timeline.ts`: `SEGS = toSegs(SYNC_SEGS)`, `CUES = makeCues(SYNC_SEGS)` (impor dari `src/shared/cues.ts`; subtitle per frasa menempel ke klausa, bukan dibagi proporsional satu kalimat penuh), `EP_DUR = SYNC_DUR`, `CLOSE = SEGS[terakhir].a`. `T(n)` = awal kalimat ke-n seperti biasa.
   - **Aturan animasi dan jeda**: aksi untuk kalimat n dimulai di `T(n)` dan harus tuntas paling lambat `SEGS[n-1].b + jeda setelahnya`; jeda dipakai untuk menahan hasil aksi supaya terlihat. Jangan memulai aksi kalimat berikutnya sebelum `T(n+1)`.
   - **Render**: script render memakai `out/<KODE>/vo_synced.wav` (bukan mp3 mentah) pada langkah mux: `ffmpeg -i video_tanpa_suara.mp4 -i out/<KODE>/vo_synced.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7,apad" ...`. Jalankan `node scripts/retime.mjs build <KODE>` di awal script render. `<Audio>` di komposisi tidak dipakai di mode chunk, jadi tidak perlu diubah. Durasi total komposisi = `SYNC_DUR`.
2. **Cek library dulu, baru menggambar.** Untuk tiap objek yang dibutuhkan, cocokkan dengan katalog di atas dan export di `src/shared/shapes.tsx` / `src/shared/library.tsx` (termasuk variasi lewat props). Kalau ADA: impor dan pakai, jangan menggambar ulang SVG-nya. Kalau TIDAK ADA: buat komponen baru di `src/shared/library.tsx` (flat, tanpa outline, tanpa wajah, parameter `cx, cy, s, rot, op`, warna dari `LIB_COL`/`SHAPE_COL`, gaya mengikuti komponen sejenis), tambahkan barisnya ke tabel katalog di atas, jalankan `npx tsc --noEmit`, commit terpisah (`library: tambah <Nama>`), `git pull --rebase origin main`, lalu push, supaya bisa dipakai episode lain. Jangan membuat varian baru dari virus HIV, sel CD4, atau komandan, dan jangan mengubah komponen lain.
   **TOKOH MANUSIA (WAJIB, berlaku untuk episode baru): pakai karakter modular `src/shared/actor.tsx` (bagian "Karakter modular" di atas), BUKAN `Person`, `PersonPose`, `Doctor`, `Embrace`, dkk, dan jangan menggambar tokoh manusia sendiri di adegan.** Peran: `blue` = tokoh utama, `purple` = dokter (jas + stetoskop otomatis), `yellow` = keluarga, `teal` = masyarakat. **Adegan berpasangan = cowok + cewek (cewek `pink`/`hair`), lihat aturan "Pasangan" di bagian Karakter modular.** Gerak lewat sudut sendi dan `interpolate` antar pose (`POSES_FRONT`/`POSES_SIDE`). Kalau butuh pose atau atribut yang belum ada, tambahkan ke `actor.tsx` (preset pose baru atau layer pakaian), jangan mengubah bentuk dasar karakter, catat di README, commit terpisah, push SEGERA.
3. **Animasi harus bercerita.** Tiap kalimat/ide di narasi punya aksi visual yang menjelaskan isi kalimat itu (benda bergerak ke tujuan, menempel, terhalang, berubah, bertambah atau berkurang, menyatu, terbelah), disinkronkan ke saat kalimat diucapkan dan diprogram per objek dengan `interpolate`/`spring` (posisi, skala, rotasi, opacity). Gerak hias saja (goyang, melayang, fade masuk) bukan penjelasan dan tidak dihitung. Pola tiap adegan: setup (objek masuk), aksi inti (proses yang diceritakan), hasil (keadaan akhir yang jelas). Contoh untuk "obat menghalangi virus masuk sel": virus mendekat ke sel, perisai/kapsul bergeser menutup titik masuk, virus terpental lalu berhenti. Satu objek memegang satu peran yang sama sepanjang episode. Pagar konten tetap: tanpa perang/ledakan/kehancuran, orang dengan HIV tidak digambarkan sakit atau berbeda, klaim medis selaras dengan `narasi_final`, tanpa karakter berhak cipta.
4. **Legenda.** Ikuti aturan "Legenda" di atas. Pembuat video memutuskan sendiri adegan mana yang butuh (hanya visual abstrak) dan menuliskannya di kode adegan.
5. **Cek sebelum push.** Render still frame minimal tiga per adegan (awal, tengah, akhir) plus penutup. Ketiganya harus menunjukkan perubahan keadaan yang berarti, bukan objek yang hanya bergeser sedikit, dan tiap kalimat narasi harus punya aksi yang bisa ditunjuk di frame. Perbaiki dulu kalau belum.
6. **Struktur kode.** Folder `src/<kode huruf kecil>/` dengan `timeline.ts` dan komponen adegan yang ditulis per episode (acuan struktur: `src/ep3/` dan `src/ep5/`). Jangan memakai renderer generik yang memetakan daftar objek statis seperti `src/ep3arv/` (hasilnya objek diam dengan fade). Penutup (logo, referensi, Dukung dan follow kami) mengikuti bagian "Penutup" di bawah; komponen penutupnya boleh disalin dari `src/ep3arv/Ep3Arv.tsx`.

### Aturan kualitas (WAJIB; ditambah setelah revisi S2E1, yang jedanya terlalu panjang dan visualnya generik)

1. **Anggaran jeda.** Total jeda yang disisipkan `holds.json` maksimal sekitar 10% durasi suara (mis. suara 67 dtk, jeda total <= 7 dtk). Default 0,45 dtk; jeda >= 1,0 dtk hanya di 3 sampai 4 titik (setelah hook, setelah kalimat inti yang memicu aksi besar, sebelum penutup). Dua kalimat yang saling menyambung (mis. dua pertanyaan beruntun) jedanya 0,3 sampai 0,45 dtk. Setelah `build`, hitung total jeda dan laju kalimat (suku kata per dtk); kalau ada kalimat di luar 4,5 sampai 7 suku kata/dtk, batasnya diragukan: cek ulang (spektrum atau `creative_transcribe_audio`) sebelum lanjut. Subtitle tidak boleh hilang lama: selama jeda, subtitle terakhir ditahan sampai kalimat berikutnya.
2. **Bikin objek baru kalau perlu, jangan memaksa ikon lama.** Tokoh yang berperan beda harus TERBACA beda dari bentuknya: dokter = `Actor role="purple"` (jas putih + stetoskop) dari `src/shared/actor.tsx`, bukan sekadar beda warna. Aksi seperti menoleh/berbalik, menjauh, menutup mulut, menuding harus digambar sebagai pose/komponen, bukan diganti teks atau fade. Objek baru ditambah ke `src/shared/library.tsx`, dicatat di katalog, di-commit terpisah dan di-push SEGERA (langkah 2 di atas), bukan ditunda. Jangan mengubah komponen lama; buat komponen/varian baru.
3. **Tidak ada teks karangan di gambar.** Teks di gelembung, pill, dan label hanya boleh kata yang ADA di narasi_final atau istilah kunci resmi (ARV, CD4, dst). Gelembung ucap boleh berisi kata dari narasi (mis. "positif HIV" diucapkan dokter) atau titik-titik/tanda tanya; dilarang gelembung berisi kata kerja karangan seperti "jauh", "salah!". Ide "menjauh/menghakimi/menolak" digambar lewat gerak dan pose.
4. **Satu warna, satu peran.** Warna tokoh "kamu" tidak dipakai untuk benda lain (mobil, meja, ikon). Benda memakai `LIB_COL`/netral.
5. **Benda harus lengkap dan terbaca**: meja makan = meja + piring/gelas; virus di dalam tubuh = virus di dalam siluet/lingkaran jelas, bukan bintik di atas badan; hindari citra orang sakit.
6. **Cek visual sebelum push (kritis, bukan sekadar "ada yang berubah")**: untuk tiap adegan tanya: apakah penonton yang tidak membaca subtitle bisa menebak maknanya dari gambar? apakah ada benda yang cuma hiasan? apakah ada teks karangan? Perbaiki dulu. Putar juga satu potongan hasil render (mis. `ffmpeg` ambil frame tiap 1 dtk di sekitar jeda terpanjang) untuk memastikan tidak ada layar kosong tanpa gerak/teks lebih dari ~1,5 dtk.
7. **Jangan menyatakan "lolos" tanpa bukti**: laporan akhir menyebut laju kalimat yang janggal dan total jeda (dtk dan persen).

### Revisi karakter: "pakai karakter modular" (untuk video yang sudah jadi)

Perintah singkat, misalnya "S2E3 pakai karakter modular". Artinya: ganti SEMUA tokoh manusia di episode itu dengan `Actor`/`ActorSide` dari `src/shared/actor.tsx`, tanpa mengubah narasi, jeda, subtitle, atau adegan non-manusia. Prosedur:

1. `git pull origin main`; pastikan `src/shared/actor.tsx` ada. Kalau tidak ada, berhenti dan lapor.
2. Default = buat VERSI ALTERNATIF, bukan menimpa: salin `src/<kode>/` jadi `src/<kode>alt/` (composition `<KODE>AltFull`, script `scripts/render_<kode>alt.sh`, didaftarkan di `src/Root.tsx`). Komposisi lama tetap utuh sampai Arso bilang "ganti permanen"; baru saat itu komposisi lama diganti.
3. Di salinan itu, tiap `Person`, `PersonPose`, `Doctor`, `Embrace`, `ArmReach`, dan tokoh manusia gambaran sendiri diganti `Actor`/`ActorSide` sesuai peran warna lama (kamu = `blue`, dokter = `purple`, keluarga/orang dekat = `yellow`, orang lain = `teal`; PASANGAN = cewek `pink` dengan `hair` jika "kamu" cowok, atau sebaliknya, tidak pernah sesama jenis, lihat aturan "Pasangan"). Pose dibuat dari sudut sendi, interpolasi per frame. Timeline (`sync.ts`, `holds.json`, `segments.json`), subtitle, dan objek non-manusia tidak diubah.
4. Jangan membuat karakter manusia versi baru di dalam episode. Kalau pose tidak bisa dibuat dengan `Actor`, tambahkan pose/atribut ke `actor.tsx` (lihat aturan di bawah "Karakter modular").
5. `npx tsc --noEmit`; `grep -rn "Person\|Doctor\|Embrace\|ArmReach" src/<kode>alt/` harus kosong untuk tokoh manusia; render still awal/tengah/akhir tiap adegan bertokoh dan cek terbaca (tidak menumpuk, tidak ada sendi putus).
6. Catat di README di bagian episode itu ("Versi lain dari <KODE> dengan karakter modular ...", seperti S2E2Alt), commit terpisah, `git pull --rebase origin main`, push ke main.

### Revisi episode yang sudah jadi (tanpa bikin ulang)

Untuk video lama (S1E3, S1E5, S1E7, S1E8, dst.) yang suaranya terasa nyerocos, animasinya kecepatan, atau dubbing telat dari teks, jangan mulai dari nol. Cukup perintah singkat, misalnya "tolong sesuaikan S1E5" atau "sesuaikan S1E8, jeda lebih panjang di kalimat 4 dan 9". Prosedurnya (selisih minimal, adegan dan animasi dipertahankan):

1. `node scripts/retime.mjs analyze <KODE> narasi.txt` (narasi dari kolom `narasi_final` di sheet, atau gabungkan teks `SEGS` lama). Cek kalimat yang ditandai.
2. Tulis/ubah `src/<kode>/holds.json` sesuai konteks cerita (lihat aturan jeda di atas). Kalau user menyebut kalimat tertentu, patuhi itu.
3. `node scripts/retime.mjs build <KODE>`.
4. Di `src/<kode>/timeline.ts`: ganti hanya `SEGS`, `EP_DUR`, `CLOSE`, dan `CUES` supaya turunan dari `SYNC_SEGS` (tambah `import { SYNC_SEGS, SYNC_DUR } from './sync'` dan helper di `src/shared/cues.ts`). Biarkan `T(n)`, `SCENE_T`, dan semua animasi di komponen episode: semuanya menempel ke `T(n)`, jadi otomatis ikut waktu baru. Pastikan `SCENE_T` masih menunjuk kalimat yang benar (kalau jumlah kalimat berbeda dari timeline lama, sesuaikan indeksnya).
5. Aksi yang dipatok ke detik mutlak, mis. `T(14)+3.3`, perlu dicek ulang: durasi kalimat di audio sekarang apa adanya dari mp3, jadi pastikan aksi tuntas sebelum `T(n+1)`.
6. Ubah `scripts/render_<kode>.sh`: panggil `build` di awal dan mux `out/<KODE>/vo_synced.wav` menggantikan mp3 mentah.
7. `npx tsc --noEmit`, render still frame di awal, tengah, dan akhir tiap kalimat yang jedanya diubah (dan di sekitar `CLOSE`), commit (`sync: <KODE> jeda per kalimat`), `git pull --rebase origin main`, push. Render ulang dilakukan di MODE CHAT/MAC seperti biasa; file lama di `out/` tidak dipakai lagi.
8. Isi `narasi_final` dan sheet tidak diubah. Laporkan ke user: kalimat mana yang dijeda berapa detik dan kenapa, serta kalimat yang masih ditandai ragu.

Tema latar video (semuanya gelap, bergradasi, berganti halus antar adegan): biru laut `#0A1F3D→#123A60→#17506F`, indigo/ungu `#14183F→#2A2A6B→#3B4A8A`, teal-hijau `#08283A→#0F4A5C→#167A80`, biru tua `#0D1B45→#1E2F6B→#2B4A85`.

- Catatan: `src/ep3/shapes.tsx` dan `src/ep5/shapes5.tsx` punya versi lama (bergradasi). Episode baru memakai `src/shared/shapes.tsx`; episode lama boleh diselaraskan kalau dirender ulang.

## Penutup: referensi jurnal + logo (wajib, berlaku untuk SEMUA episode baru)

**Sumber data per baris sheet "Antrean"**: kolom `status` (task video hanya mengerjakan baris `siap`), `episode`, `judul`, `narasi_final` (teks + subtitle, sinkron dengan audio), `referensi` (daftar referensi ilmiah), `link_dubbing` (tidak dipakai untuk episode baru; suara dari `public/vo/<episode>.mp3`), `storyboard` (tidak dibaca; alur tanpa storyboard). Tidak ada kolom lain yang dibaca. Kolom dicari berdasarkan NAMA header di baris 1, bukan huruf kolom, jadi aman kalau kolom bergeser. Kolom `narasi` (header panjang berisi pola Hook → ... → callback) sudah tidak dipakai; jangan dibaca. Kolom `crosscheck` dan `narasi_revisi` sudah dihapus; jangan dicari. Narasi dibaca langsung dari `narasi_final`, sudah final dari Arso, jangan diubah.

**Setelah seluruh narasi dan animasinya selesai** (kalimat terakhir selesai diucapkan, `CLOSE` = akhir kalimat terakhir + ±0,9 dtk; berlaku untuk S1E10 dan seterusnya, ekor diam ±8 dtk supaya panel terbaca), tampilkan tiga hal bersamaan, bertahan sampai video selesai:
1. **Referensi jurnal**: isi kolom `referensi` apa adanya (judul sesuai baris pertama kolom, saat ini "Referensi"; entri bernomor, DOI/URL sebagai teks kecil). Jangan dipotong, diringkas, atau diganti. Kalau kolom kosong, panel referensi tidak ditampilkan, logo tetap muncul.
2. **Logo Makna Positif**: pakai file asli `public/logo-makna-positif.png` (1254x1254, PNG putih berlatar transparan, area isi sekitar x105-1172, y328-929). Jangan digenerate ulang atau digambar ulang.
3. **Kotak "Dukung dan follow kami"**: di bawah kotak referensi, isi dan gaya baku di bagian "Kotak Dukung dan follow kami" di bawah.

**Aturan tampilan**
- Fade-in pelan seperti elemen penutup lain; subtitle disembunyikan (sudah aturan penutup di atas).
- **Susunan baku (seragam di semua episode), dari atas ke bawah: logo Makna Positif, kotak referensi, kotak Dukung dan follow kami.** Logo: file 560x560 px, tengah horizontal, sisi atas file di y=60 (area isi logo sekitar 476 px lebar, pusat sekitar y=340). Kotak referensi mulai y=500. Kotak Dukung dan follow kami tepat di bawah kotak referensi dengan jarak 50 px (tinggi kotak referensi bisa berubah sesuai panjang referensi, jadi posisinya mengikuti, bukan angka tetap). Jangan dibalik atau diubah urutannya. Latar penutup: gradien #0A2540 → #0F3B66 (55%) → #0B4F63 + glow radial lembut di atas.
- Panel referensi: kartu soft filled tanpa garis tepi, Plus Jakarta Sans, teks kecil tapi terbaca di layar HP (target tinggi huruf ≥ 24 px di 1080x1920). Logo dan panel di area terpisah, tidak bertumpuk dengan teks. Kalau daftar referensi panjang, kecilkan ukuran teks (tidak di bawah 24 px) atau naikkan sedikit posisi logo, tapi urutan tetap logo di atas, panel di bawah.
- Logo berwarna putih, jadi latar scene penutup harus cukup gelap agar kontras terjaga. Tetap gradien polos dingin seperti aturan latar, tinggal pilih nada yang lebih dalam di scene ini.
- Kalau kalimat penutup terlalu pendek untuk membaca referensi, tambahkan ekor diam beberapa detik di akhir video; suara tidak diubah.

### Kotak Dukung dan follow kami (wajib, di bawah kotak referensi)

Kartu seragam dengan kotak referensi: x=60, lebar 960, radius 40, isi gradien putih transparan (0.14 → 0.08), bayangan lembut, tanpa garis tepi, padding 34/46 px. Judul "Dukung dan follow kami" (800, 38 px, putih). Isi: daftar horizontal 4 baris (tinggi baris 82 px), tiap baris dari kiri ke kanan: **ikon** (kotak membulat 58 px, radius 16, warna khas platform), **nama platform** (600, 30 px, lebar kolom tetap 190 px), **handle/alamat** (800, 28 px, putih, rata kiri tepat setelah kolom nama), dan **tombol aksi** (pill 196x52 px, teks 800 25 px putih, tanpa garis tepi) rata kanan sehingga tepi kanan semua tombol lurus. Handle Instagram, YouTube, dan Threads: `@maknapositif`. Saweria bukan sistem @, jadi ditulis `saweria.co/maknapositif`.

| Baris | Ikon | Tombol |
|---|---|---|
| Instagram | gradien khas (#FEDA75 → #FA7E1E → #D62976 → #962FBF → #4F5BD5), glyph kamera putih | "+ Follow", biru #2F80ED |
| YouTube | merah #FF0000, glyph play putih | "+ Subscribe", biru #2F80ED |
| Threads | hitam #0B0B0F, glyph "@" putih | "+ Follow", biru #2F80ED |
| Saweria | oranye #F97316, glyph hati putih | "Donate" dengan ikon hati, oranye #F97316 |

Aturan: TikTok TIDAK ditampilkan lagi (sejak 14 Nov 2026 posting pindah ke Threads). Ikon digambar sendiri sebagai glyph sederhana berwarna khas (bukan logo resmi platform). Urutan baris tetap: Instagram, YouTube, Threads, Saweria. Tidak ada outline/border di elemen mana pun.

Animasi (mengikuti gaya fade-in penutup lain): logo fade-in, lalu kotak referensi, lalu kotak Dukung dan follow kami; baris-baris masuk bergantian dari bawah sambil fade (jeda ±0,15 dtk antar baris). Setelah semua baris tampil: tombol Follow dan Subscribe "ditekan" (mengecil sebentar lalu kembali), lalu teksnya berubah jadi **"Following"** dan **"Subscribed"** dalam warna teal #14B8A6 dengan centang (bukan "Mengikuti"/"Berlangganan"). Tombol Donate berdenyut pelan dan ikon hatinya berdetak, tanpa berubah teks.

**Implementasi 2D flat penuh (acuan episode baru)**: `src/ep3/` (composition `Ep3Full`; `timeline.ts` = segmen suara hasil deteksi jeda, `shapes.tsx` = bentuk flat sel/virus/DNA/kapsul, `Ep3.tsx` = adegan + subtitle + penutup referensi/logo). Render: `scripts/render_ep3.sh` (8 potongan, bisa dilanjut; set `BROWSER=` ke path Chromium bila perlu). Di mesin 2 CPU sekitar 6 menit per potongan, total ±50 menit untuk 3.591 frame. Durasi = suara + ekor diam 4 dtk.

---

## Thumbnail YouTube: template baku (9:16, 1080x1920, seukuran video)

Dipilih Arso (Nov 2026) dan berlaku untuk SEMUA episode. Kalau Arso bilang "buatkan thumbnail dengan judul ...", langsung bikin dengan template ini, tanpa tanya gaya lagi.

![Contoh: Apa bedanya HIV dan AIDS?](media/cover/S1E1.png)

**Susunan (atas ke bawah, tetap)**
1. **Logo Makna Positif** di tengah atas (x=390, y=90, lebar 300), file asli `public/logo-makna-positif.png`, jangan digambar ulang.
2. **Teks = hanya judul episode**, persis seperti kolom `judul` di sheet. Tidak ada tagline, subjudul, atau kalimat tambahan karangan. Plus Jakarta Sans 800, ukuran 116, tengah, putih; kata kunci boleh diberi warna aksen seperti subtitle video (HIV koral muda `#FFB7A5`, AIDS `#FF8A7A`, CD4 biru `#8FBDF7`, ARV teal `#72E3D3`).
3. **Ilustrasi di bawahnya** sesuai isi judul, memakai tokoh baku dari `src/shared/shapes.tsx` (virus, sel CD4, komandan), bersih dan lega. Boleh ada pill label kunci (terisi, tanpa garis tepi) yang kata-katanya diambil dari judul. Tanpa teks lain.

**Zona aman profil (3:4)**: grid profil IG dan YouTube memotong thumbnail 9:16 menjadi 3:4 di tengah (1080x1440, yaitu y 240 sampai 1680 dari kanvas 1080x1920). Semua isi thumbnail (logo, judul, ilustrasi, pill) harus berada di dalam zona itu. `ThumbFrame` sudah mengecilkan seluruh isi (skala `SAFE_S` 0,76) ke y 300 sampai 1640, jadi koordinat di komposisi tetap ditulis dalam kanvas penuh seperti sebelumnya (logo x=390 y=90 lebar 300, judul ukuran 116, dst.) dan hasilnya otomatis masuk zona aman. Susunan, urutan, dan gaya tidak berubah. Cek hasil dengan memotong gambar ke `crop=1080:1440:0:240`; tidak boleh ada yang terpotong. Latar gradien tetap penuh 9:16.

**Latar berganti per episode**: gradien vertikal 3 warna, dipilih sesuai warna tema video episode itu (`THEMES` di `src/thumb/Thumb.tsx`: `biru`, `indigo`, `teal`, `biruLembut`; tambah tema baru kalau videonya memakai gradien lain). Tanpa bokeh, tanpa garis tepi, ada glow radial lembut.

**Cara membuat thumbnail episode baru**: di `src/thumb/Thumb.tsx` buat komponen baru yang membungkus `<ThumbFrame theme="..." title={...}>` dengan ilustrasi di dalamnya (contoh: `ThumbHivAids`), daftarkan di `src/Root.tsx` (`<Composition id="Thumb..." width={THUMB_W} height={THUMB_H} durationInFrames={1} />`), lalu render: `npx remotion still src/index.ts <IdKomposisi> media/cover/<KODE>.png`. Simpan hasil final per episode di `media/cover/` dengan nama kode episode (kolom `episode`, mis. `S1E5.png`) dan tambahkan ke daftar di bawah. Jangan menyimpan alternatif yang tidak terpilih.

**Daftar thumbnail jadi**
- "Apa bedanya HIV dan AIDS?": tema `indigo`, `media/cover/S1E1.png` (komposisi `ThumbHivAids`).
- "Kenapa HIV menyerang CD4?": tema `biru`, `media/cover/S1E2.png` (komposisi `ThumbCd4`).
- "Bagaimana HIV memperbanyak diri?": tema `ungu` (baru, gradien adegan dalam sel), `media/cover/S1E4.png` (komposisi `ThumbReplikasi`). Judul dipecah 3 baris (Bagaimana HIV / memperbanyak / diri?) supaya ukuran 116 tetap terpakai.
- "Apa itu viral load? Bagaimana diukurnya?": tema `teal`, `media/cover/S1E6.png` (komposisi `ThumbViralLoad`).
- "Apa yang terjadi kalau ARV dihentikan?": tema `indigo`, `media/cover/S1E7.png` (komposisi `ThumbS1E7`). Judul 3 baris; virus beranak + kapsul ARV disilang.
- "Kalau hasil tes HIV positif, apa yang terjadi selanjutnya?": tema `biru`, `media/cover/S2E2.png` (komposisi `ThumbS2E2`). Judul 4 baris; orang memegang hasil tes -> klinik + tablet ARV, pill "HIV positif".
- "Baru didiagnosis HIV? Merasa kaget itu wajar.": tema `biru`, `media/cover/S2E3.png` (komposisi `ThumbS2E3`). Judul 4 baris; orang (lavender) dengan hati hijau di tengah ombak, pill "kaget itu wajar".
- "Cuma lima cairan tubuh yang bisa menularkan HIV. Sisanya aman.": tema `biru`, `media/cover/S2E4.png` (komposisi `ThumbS2E4`). Judul 5 baris; lima tetes cairan berwarna, masing-masing membawa virus, formasi 3 di atas + 2 di bawah (rapi, tanpa pill).
- "Makan sepiring dengan ODHIV, tertular nggak ya?": tema `ungu` (sama dengan gradien indigo video S2E5), `media/cover/S2E5.png` (komposisi `ThumbS2E5`). Judul 4 baris; ODHIV = `ActorSide` pink (perempuan, virus kecil di dada) dan kamu = biru duduk berhadapan di meja lebar, masing-masing piring dan sendok sendiri (digenggam di tengah gagang, mengaduk di piring, tidak ke mulut); lantai area gelap; pill "makan bersama".
- "Tidak terdeteksi maka tidak menularkan. Ini Buktinya.": tema `teal`, `media/cover/S2E6.png` (komposisi `ThumbS2E6`). Judul 4 baris (kata "Tidak terdeteksi" aksen teal); karakter modular tampak depan: kamu = `blue` (laki-laki) berpelukan dengan ODHIV = `pink` (perempuan) yang virus kecil di dadanya dibuat samar (tidak terdeteksi), hati di atas; di kiri tabung darah (`BloodTube`) dengan kaca pembesar (`Magnifier`, diputar 90 derajat) yang lensanya hanya berisi sel darah, tanpa virus; lantai area gelap, pill "tidak menular".
- "Nyamuk gigit ODHIV, lalu gigit kamu. Bisa ketularan?": tema `indigo`, `media/cover/S2E7.png` (komposisi `ThumbS2E7`). Judul 4 baris (ODHIV aksen koral); karakter modular: ODHIV = `yellow` (virus di dada) dan kamu = `blue` berdiri di lantai gelap, nyamuk berperut darah di antaranya dengan silang, pill "bisa ketularan".
- "Kenapa HIV belum bisa benar-benar disembuhkan?": tema `biru`, `media/cover/S2E8.png` (komposisi `ThumbS2E8`). Judul 4 baris (HIV aksen koral); tanah berisi tiga biji + kapsul ARV di atasnya, pill "belum bisa".
- "Hidup serumah dengan ODHIV, perlu takut tertular?": tema `biru`, `media/cover/S2E9.png` (komposisi `ThumbS2E9`). Judul 4 baris (ODHIV aksen koral); rumah dengan tiga orang di depannya (hijau berlensa virus = ODHIV, lavender = kamu, biru kecil = anak), pill "serumah".
- "Kenapa hasil tes HIV bisa salah?": tema `biru`, `media/cover/S2E10.png` (komposisi `ThumbS2E10`). Judul 3 baris (HIV aksen koral); orang lavender berlensa virus + alat tes satu garis (negatif padahal virus ada), pill "bisa salah".
- "Bisa lihat HIV dari wajah seseorang?": tema `indigo`, `media/cover/S2E11.png` (komposisi `ThumbS2E11`). Judul 3 baris (HIV aksen koral); satu orang kuning besar berlensa virus di tengah, kaca pembesar di kiri dan silang di kanan (tidak menutupi tubuh); tanpa pill.
- "Apakah ODHIV bisa dan boleh punya anak?": tema `teal`, `media/cover/S2E13.png` (komposisi `ThumbS2E13`). Judul 3 baris (ODHIV aksen koral); ibu = `Actor` pink berlensa virus di dada, `Baby` kuning di sampingnya, hati di atas anak; tanpa pill.
- "Pakai toilet yang sama dengan ODHIV, aman nggak?": tema `teal`, `media/cover/S2E12.png` (komposisi `ThumbS2E12`). Judul 4 baris (ODHIV aksen koral); toilet duduk (`Toilet`) dengan kamu (`ActorSide` biru) duduk tenang, virus kecil di dudukan memudar, centang hijau di kiri (tidak menutupi tokoh); tanpa pill.

---

## Episode ARV (sheet episode 3): "Bagaimana ARV menghentikan replikasi HIV?"

Dibuat otomatis dari scene-spec storyboard (artifact di kolom `storyboard`). Kode: `src/ep3arv/` (`timeline.ts` = segmen suara hasil deteksi jeda + batas adegan, `spec.ts` = scene-spec disalin dari storyboard, `Ep3Arv.tsx` = renderer generik spec -> komponen `src/shared/library.tsx` + subtitle `narasi_final` + penutup logo/referensi/Dukung dan follow kami). Composition `Ep3ArvFull` (3.339 frame, 30 fps). Render: `bash scripts/render_ep3arv.sh` (butuh `public/vo.mp3` dari `link_dubbing`; tidak di-commit). Tidak ada objek library baru. Catatan: waktu adegan di storyboard hanyalah estimasi (±87 dtk); timeline memakai durasi suara asli (105,25 dtk) + ekor diam 6 dtk. `FlatVirus`/`Clock`/`Calendar` yang cy-nya jatuh di zona subtitle (>1380) digeser naik (1340/1360/1340) lewat `NUDGE`.
- "HIV bisa ada tanpa gejala. kok bisa?": tema `biru`, `media/cover/S1E10.png` (komposisi `ThumbS1E10`). Judul 3 baris; orang berhati hijau dengan virus kecil di dalam + centang "sehat".
- "Bagaimana ARV menghentikan replikasi HIV?": tema `teal`, `media/cover/S1E3.png` (komposisi `ThumbArv`). Judul 3 baris (Bagaimana ARV / menghentikan / replikasi HIV?); kapsul ARV -> satu virus, dua salinan pucat (replikasi terhenti, virus tidak hilang).
- "Kenapa ARV harus diminum rutin?": tema `teal`, `media/cover/S1E5.png` (komposisi `ThumbS1E5`). Jam + kapsul ARV (rutin, sekali sehari); judul 3 baris.
- "Apa itu window period HIV?": tema `biru`, `media/cover/S1E8.png` (komposisi `ThumbS1E8`). Judul 3 baris; virus (hari 0) -> bar tiga warna (merah, kuning, hijau memudar) + jam + pill "masa jendela".
- "Kapan waktu terbaik untuk tes HIV?": tema `biru`, `media/cover/S1E11.png` (komposisi `ThumbS1E11`). Kalender (tanggal bertanda) + alat tes, pill "tes HIV".
- "Yang paling menyakitkan kadang bukan virusnya, tapi stigma.": tema `biru`, `media/cover/S2E1.png` (komposisi `ThumbS2E1`). Judul 5 baris; karakter modular: tokoh biru dengan virus kecil di dada + tiga orang (kuning, teal, pink) di seberang yang membelakangi, pill "stigma".
- "Apa itu CD4 dan kenapa penting?" (kode S2E9 sejak penomoran ulang): tema `indigo`, `media/cover/S3E2.png` (komposisi `ThumbApaCd4`). Sel CD4 + indikator baterai (analogi video).

---

## Episode S1E5: "Kenapa ARV harus diminum rutin?"

Tanpa storyboard. Kode: `src/s1e5/` (`timeline.ts` = kalimat narasi_final + batas adegan dari jeda suara, 14/14 batas ter-snap; `S1E5.tsx` = 6 adegan animasi + subtitle + penutup). Composition `S1E5Full` (2373 frame, 30 fps; suara 73,09 dtk + ekor 6 dtk). Render: `bash scripts/render_s1e5.sh` -> `out/S1E5.mp4`. Tidak ada objek library baru. Legenda: adegan 1 dan 2 (virus), 3 dan 6 (grafik), 4 (grafik + virus).

---

## Episode S1E7: "Apa yang terjadi kalau ARV dihentikan?"

Tanpa storyboard. Kode: `src/s1e7/` (`timeline.ts` = kalimat narasi_final + batas adegan dari jeda suara, 14/15 batas ter-snap; `S1E7.tsx` = 8 adegan animasi + subtitle + penutup). Composition `S1E7Full` (2331 frame, 30 fps; suara 71,71 dtk + ekor 6 dtk). Render: `bash scripts/render_s1e7.sh` -> `out/S1E7.mp4`. Objek library baru: `CompareBars`. Legenda: adegan 3 (virus), 4 (sel laten + virus), 5 dan 6 (grafik/CD4).

---

## Episode S1E8: "Apa itu window period HIV?"

Tanpa storyboard. Kode: `src/s1e8/` (`timeline.ts` = kalimat narasi_final + batas adegan dari jeda suara, 17/17 batas di jeda (6 digeser manual ke jeda yang cocok); `S1E8.tsx` = 10 adegan animasi + subtitle + penutup). Composition `S1E8Full` (2475 frame, 30 fps; suara 76,51 dtk + ekor 6 dtk). Render: `bash scripts/render_s1e8.sh` -> `out/S1E8.mp4`. Objek library baru: `Goal`, `Ball`. Legenda: adegan 3, 7, 10 (virus). Kolom `referensi` tanpa nomor: nomor tidak ditampilkan.

---

## Episode S1E9: "Apa arti viral load tidak terdeteksi?"

Tanpa storyboard. Kode: `src/s1e9/` (`timeline.ts` = kalimat narasi_final + batas adegan dari jeda suara, 19 kalimat; `S1E9.tsx` = 12 adegan animasi + subtitle + penutup). Composition `S1E9Full` (2648 frame, 30 fps; suara 72,83 dtk + jeda, total 88,25 dtk termasuk ekor 6 dtk). Render: `bash scripts/render_s1e9.sh` -> `out/S1E9.mp4`. Objek library baru: `Road`, `Magnifier`. Sinkron memakai `scripts/align_syl.py` (suku kata, bukan proporsi karakter; hasil retime lama bergeser satu kalimat di kalimat 8 sampai 16; batas 16-18 dikoreksi manual lewat jeda: "Inilah" dan "Jadi," sempat terbawa ke kalimat sebelumnya). Arus mobil mengalir kanan ke kiri (tidak parkir); sepi = satu mobil lewat. Legenda: adegan 1, 2, 3, 4 (mobil = virus, grafik), 6, 7, 8, 9, 10, 12. Cover: `media/cover/S1E9.png` (`ThumbS1E9`).

---

## Episode S1E10: "HIV bisa ada tanpa gejala. kok bisa?"

Tanpa storyboard. Revisi Nov 2026: gejala di bawah kalender, grafik CD4 turun + virus naik dengan ikon di ujung garis, penutup muncul setelah narasi selesai, medsos Threads menggantikan TikTok. Thumbnail: `media/cover/S1E10.png` (komposisi `ThumbS1E10`, tema `biru`). Kode: `src/s1e10/` (`timeline.ts` = kalimat narasi_final + batas adegan dari jeda suara, 19 kalimat; `S1E10.tsx` = 8 adegan animasi + subtitle + penutup). Composition `S1E10Full` (2825 frame, 30 fps; suara 74,03 dtk + jeda, total 94,14 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s1e10.sh` -> `out/S1E10.mp4`. Tidak ada objek library baru. Legenda: adegan 1 (virus), 2 (karat = virus, mesin = tubuh), 3 (virus), 4 (sel CD4, virus, grafik CD4), 5 (grafik CD4 + batas), 6 (virus, tabung darah). Kalimat 15 ditandai ragu oleh retime (jeda 0,24 dtk), batas diterima.

---

## Episode S1E11: "Kapan waktu terbaik untuk tes HIV?"

Tanpa storyboard. Kode: `src/s1e11/` (`timeline.ts` = kalimat narasi_final + batas adegan dari jeda suara, 19 kalimat; `S1E11.tsx` = 12 adegan animasi + subtitle + penutup). Composition `S1E11Full` (2980 frame, 30 fps; suara 82,76 dtk + jeda, total 99,33 dtk termasuk ekor 6 dtk). Render: `bash scripts/render_s1e11.sh` -> `out/S1E11.mp4`. Tidak ada objek library baru (PEP/PrEP/ARV memakai `Tablet` oranye). Legenda: adegan 3 (virus), 4 (grafik kadar virus + batas deteksi), 5 (virus), 8 (titik tahu/belum tahu status), 9 (virus belum terbaca tes). Adegan 7 memuat kartu penjelas CDC (Centers for Disease Control and Prevention). Kalimat 11 ditandai ragu oleh retime (jeda 0,16 dtk), batas diterima. Subtitle dan aksi visual dipatok ke waktu per kata: `python3 scripts/wordsync_acoustic.py S1E11` -> `src/s1e11/words.ts` (suku kata disejajarkan ke puncak energi suara + jeda nyata; versi kasar: `node scripts/wordsync.mjs`), dipakai lewat `WA(n,'kata')`/`WB(n,'kata')` di `timeline.ts`.

---

## Episode S1E4: "Bagaimana HIV memperbanyak diri?"

Tanpa storyboard. Sebelumnya episode ini bernama "ep3" (`src/ep3/`, tidak diubah) dan bergeser jadi S1E4 di sheet; video CD4 yang dulu S1E4 sekarang S2E9 (`src/s2e9/`, `S2E9Full`, `public/vo/S2E9.mp3`, `scripts/render_s2e9.sh`, `media/cover/S3E2.png`). Kode: `src/s1e4/` (`S1E4.tsx` = adegan 2D flat dari ep3 + subtitle + penutup baku, `shapes.tsx` = salinan bentuk ep3, `timeline.ts` = kalimat hasil `retime.mjs` + fungsi `WARP`, `holds.json`, `sync.ts`, `segments.json`, `narasi.txt`). Composition `S1E4Full` (3945 frame, 30 fps; suara 115,64 dtk + jeda, total 131,5 dtk termasuk ekor 6 dtk). Render: `bash scripts/render_s1e4.sh` -> `out/S1E4.mp4`. Tidak ada objek library baru. Animasi adegan ditulis dalam waktu mp3 asli dan dipetakan ke waktu video lewat `WARP` (jeda menahan hasil aksi). Batas kalimat 1-6 ikut hasil `retime` (jeda 9,11 dan 12,04 dst.), jadi adegan A dan B (pembuka, HIV masuk sel CD4) disesuaikan ke batas itu. Penutup dimulai di kalimat 23 ("HIV memang licik dan cepat berubah."), pasangan dua kalimat penutup. Legenda: adegan 1 (virus), 2 (sel CD4, lalu virus), 3 (RNA virus dan DNA sel), 4 (DNA sel dan DNA virus), 5 (bahan virus), 8 (kesalahan salin), 9 (virus cacat, lalu virus tahan obat), 10 (perisai = obat ARV). Pill hanya untuk enzim (reverse transcriptase, integrase, protease) dan "seleksi alam". `public/vo/S1E4.mp3` = dubbing episode ini (belum di-commit ke repo).


---

## Episode S2E1: "Yang paling menyakitkan kadang bukan virusnya, tapi stigma."

Tanpa storyboard. Kode: `src/s2e1/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `align_syl.py`; `S2E1.tsx` = 11 adegan animasi + subtitle + penutup). Composition `S2E1Full` (2302 frame, 30 fps; suara 67 dtk + jeda, total 76,72 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e1.sh` -> `out/S2E1.mp4`. Tidak ada objek library baru. Tokoh "kamu" = `Person` lavender sepanjang episode. Legenda: adegan 4 (virus), 6 (virus + ARV), 7 dan 8 (grafik jumlah virus + batas deteksi), 8b dan 11 (virus). Cover: `media/cover/S2E1.png` (`ThumbS2E1`). Direvisi: batas kalimat 4 sampai 7 sebelumnya salah dari `align_syl` (dikoreksi dengan jeda nyata mp3), jeda total 7,2 dtk (10,7%), subtitle ditahan selama jeda, objek baru Doctor/PointHand/Embrace/BodyLens/Tie/DiningTable/Sun.

> **PERINGATAN (temuan S2E1):** `align_syl.py` bisa memotong kalimat di tempat yang salah (S2E1: batas kalimat 4 sampai 7 meleset sampai satu kalimat penuh, lalu jeda panjang masuk di tengah kalimat). Jangan percaya satu skrip. Setelah `analyze`/`align_syl`, WAJIB cocokkan batas kalimat dengan jeda nyata di mp3: `ffmpeg -i public/vo/<KODE>.mp3 -af silencedetect=n=-38dB:d=0.25 -f null -` (atau hitung energi per 10 ms). Batas kalimat harus jatuh di jeda >= 0,3 dtk dan akhir kalimat dengan "jeda sesudah" < 0,25 dtk dianggap SALAH. Kalau `retime.mjs analyze` melapor "Semua batas kalimat meyakinkan" dan batasnya cocok dengan jeda nyata, pakai hasil itu; kalau dua skrip beda, pilih yang batasnya cocok dengan jeda nyata dan teks (punctuation).

---

## Episode S2E2: "Kalau hasil tes HIV positif, apa yang terjadi selanjutnya?"

Tanpa storyboard. Kode: `src/s2e2/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `align_syl.py`; `S2E2.tsx` = 13 adegan animasi + subtitle + penutup). Composition `S2E2Full` (2220 frame, 30 fps; suara 58,67 dtk + jeda (revisi: jeda lebih lega, total 73,99 dtk) termasuk ekor 8 dtk). Render: `bash scripts/render_s2e2.sh` -> `out/S2E2.mp4`. Objek library baru: `Coin`, `PersonPose`. Revisi visual: adegan 7 (tabung darah + pasangan berperisai), 9 (gembok jatuh menutup dokumen), 12 (matahari terbit, lengan terangkat), pose tertunduk/lega di adegan 1 dan 13, rangkulan memakai `Embrace`, kamera mendorong pelan per adegan. Tokoh "kamu" = `Person` lavender, pasangan = hijau. Legenda: adegan 2 (ARV), 3 (virus + sampel darah), 4 (virus + ARV), 5 (grafik), 6 klausa 2 (virus). Cover: `media/cover/S2E2.png` (`ThumbS2E2`). Desain terbaru: karakter modular (`src/shared/actor.tsx`; kamu `blue`, dokter `purple`, pasangan `pink` berkuncir, keluarga `yellow`, masyarakat `teal`), lantai area gelap (`Floor`, GROUND 1440), kalender sobek `TearCalendar` (library) untuk 'berkala' dan '1-6 bulan', botol ARV `PillBottle` (bukan strip aluminium), adegan minum sekali di meja, replikasi virus berhenti saat ARV muncul, U = U dengan teks penjelasan. Logo Kemenkes belum dipasang (butuh file resmi di `public/`).

### Penyelaras suku kata (`scripts/align_syl.py`)

`retime.mjs analyze` mencocokkan kalimat ke jeda dengan proporsi karakter, dan bisa meleset satu kalimat penuh kalau ada jeda di tengah kalimat (kasus S1E9). Untuk episode baru, jalankan dulu `python3 scripts/align_syl.py <KODE> narasi.txt` (menulis `src/<kode>/segments.json` dengan format yang sama), cek laju tiap kalimat (harus sekitar 4 sampai 7 suku kata/dtk; yang jauh di luar itu = batas salah), baru `node scripts/retime.mjs build <KODE>`. Skrip menghitung puncak energi suku kata di mp3 dan memilih jeda batas kalimat yang jumlah puncaknya paling cocok dengan suku kata teks. Butuh numpy dan scipy.

---

## Episode S2E3: "Baru didiagnosis HIV? Merasa kaget itu wajar."

Tanpa storyboard, karakter modular resmi (`src/shared/actor.tsx`; versi lama Person/alt sudah dihapus, 30 Nov 2026). Kode: `src/s2e3/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json`; `S2E3.tsx` = 14 adegan + subtitle + penutup). Composition `S2E3Full` (2006 frame; 66,87 dtk). Render: `bash scripts/render_s2e3.sh` -> `out/S2E3.mp4`. Tokoh: kamu = `blue`, dokter = `purple`, orang aman = `yellow`, teman sesama ODHIV = `teal` (tinggi sama dengan tokoh utama). Objek baru: `LabReport` (kertas hasil tes HIV POSITIF).
- Adegan 1: kamu memegang kertas hasil tes kecil lalu close-up; adegan 3 ikon sedih hanya air mata.
- Adegan 5-12: kartu langkah 1-4 berupa carousel yang bergeser (ukuran sama; aktif jelas, lainnya transparan; di y 430-620 dekat objek), permintaan Arso (mengecualikan aturan "tanpa indikator tahap").
- Adegan 6: jarum jam panjang ikut berputar (`Clock` prop `minute`) lalu berhenti saat ikon jeda. Adegan 7 "tidak semua diputuskan hari ini" = kamu duduk di tepi kasur kamar (badan diturunkan 100 px saat pose duduk supaya tidak melayang; pose `duduk` tidak menurunkan panggul sendiri), jendela dengan matahari terbit menandai "hari ini". Adegan 11 dokter menyodorkan botol obat. Adegan 12 foto berbingkai berisi ombak mengecil di depan laut tenang.
- Adegan 14: buku; halaman kiri awal bertuliskan "HIV POSITIF"; halaman yang dibalik berwarna abu dengan bayangan supaya terlihat beda dari halaman diam.
- Jeda antar tahap ditambah di `holds.json` (total hold ≈9,75 dtk ≈17% suara, melebihi budget ±10% atas permintaan). Lantai gelap (GROUND 1440) hanya di adegan orang berdiri (`FLOOR_SCENES`).
- Cover: `media/cover/S2E3.png` (`ThumbS2E3`, karakter modular).

## Episode S2E4: "Cuma lima cairan tubuh yang bisa menularkan HIV. Sisanya aman."

Tanpa storyboard. Kode: `src/s2e4/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (batas kalimat cocok dengan jeda nyata mp3); `S2E4.tsx` = 11 adegan animasi (satu per kalimat) + subtitle + penutup). Composition `S2E4Full` (suara 70,53 dtk + jeda, total 80,89 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e4.sh` -> `out/S2E4.mp4` (jumlah potongan dihitung dari `SYNC_DUR`). Revisi 30 Nov 2026 (menimpa versi lama, tanpa alt): tokoh memakai `Actor` modular (kamu = `blue`, perempuan = `pink`, ibu = `yellow` rambut `bun`, orang lain = `teal`) dengan lantai gelap `Floor` (GROUND=1440) hanya di adegan bertokoh; adegan 5 tetes menggelincir di kulit utuh (tanpa gembok); adegan 6 jalur diberi lingkaran angka 1-4, jalan = `Road`, seks tanpa pelindung = kamu + perempuan, ibu ke bayi = ibu hamil, menyusui = `BabyBottle`, transfusi = `BloodBagStand`; adegan 8 ada kartu penjelas CDC; adegan 10 panah datang dari barat daya ke pusat target dan perisai diganti `Condom` (pill "kondom"). Durasi dan suara tidak berubah. Objek library baru: `Condom`, `BloodBagStand`, `BabyBottle`. (Sebelumnya: tidak ada objek library baru; tetes cairan, selaput lendir/luka/pembuluh, grafik titik, ikon udara/air/nyamuk/jabat tangan ditulis di adegan). Tetes cairan: darah merah, air mani putih, cairan vagina merah muda, cairan dubur oranye muda, ASI krem, semua membawa `FlatVirus`; tetes bening = cairan lain tanpa virus. Pill di dalam adegan SVG memakai `SvgPill` (bukan `PillBox`, karena div tidak tampil di dalam SVG). Legenda: adegan 1 (virus), 8 (grafik titik: kontak seksual vs lainnya), 10 klausa 6 (obat ARV + virus). Cover: `media/cover/S2E4.png` (`ThumbS2E4`).

---

## Episode S2E5: "Makan sepiring dengan ODHIV, tertular nggak ya?"

Tanpa storyboard. Kode: `src/s2e5/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze`; `S2E5.tsx` = 12 adegan animasi + subtitle + penutup). Composition `S2E5Full` (suara 71,24 dtk + jeda 7 dtk, total 80,96 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e5.sh` -> `out/S2E5.mp4`. Revisi Des 2026: mp3 diganti (kalimat 3-4 disambung ulang dari `revisi_asi.mp3`, "ASI" diucapkan "air susu ibu", subtitle dan label ikut "air susu ibu"; klausa kalimat 4 dan 8 di `timeline.ts` dikoreksi manual lagi); kalimat 1 = piring dan sendok dicuci di keran (tanpa tokoh, maksudnya alat rumah yang dicuci lalu dipakai orang lain); panggung makan mulai kalimat 2 dengan DUA piring dan meja lebar, sendok hanya mengaduk/memotong makanan (tidak ke mulut), genggaman di tengah gagang (`gripOf`, `anchorOf`); air liur digambar statis (tetes bening + virus disilang), tidak ada tetes melayang antar orang; pembuluh darah penuh dari tepi ke tepi layar; "berbagi makanan" = perempuan menyodorkan piring ke laki-laki; di kalimat 15 dua piring menyatu jadi satu. Revisi menimpa versi lama (tanpa versi alternatif). Tokoh: karakter modular `src/shared/actor.tsx`; ODHIV = `pink` (perempuan, rambut kuncir), kamu = `blue`, tamu meja ramai `yellow`/`teal`; pasangan di adegan WHO = pink + biru. Lantai = area gelap dari GROUND=1440 ke bawah (`Floor`), tanpa garis, di adegan yang ada tokohnya. Makan: tiap orang pakai sendok SENDIRI (siklus `loopSpoon`: menyendok, ke mulut, mengunyah, kembali; napas dan kepala bergoyang halus). Makna "satu sendok": sendok dipakai ODHIV, diletakkan, DICUCI di inset keran (busa lalu bersih), lalu dipakai lagi oleh kamu (`chainSpoon`, `WashInset`), tidak pernah sendok melayang antar orang. Visual jaringan, pembuluh (`L.Vessel`), tetes cairan, dan kotak titik disamakan dengan S2E4. Klausa kalimat 4 dan 8 dikoreksi manual di `timeline.ts`. Legenda: adegan 1 dan 2 (virus HIV). Cover: `media/cover/S2E5.png` (`ThumbS2E5`).

---

## Episode S2E6: "Tidak terdeteksi maka tidak menularkan. Ini Buktinya."

Tanpa storyboard. Kode: `src/s2e6/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (10 kalimat, semua batas cocok dengan jeda nyata mp3); `S2E6.tsx` = 10 adegan animasi (satu per kalimat) + subtitle + penutup). Composition `S2E6Full` (suara 70,26 dtk + jeda 5,6 dtk, total 78,26 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e6.sh` -> `out/S2E6.mp4`. Objek library baru: `Microbe` (infeksi menular seksual lain). Tokoh: "kamu" = `Person` lavender, orang dengan HIV = hijau dengan lensa berisi virus kecil di dada (mengecil saat ARV bekerja, tidak pernah hilang). Legenda: adegan 1 (virus), 2 (grafik: jumlah virus + batas deteksi tes), 4 klausa 2 (virus dicoret), 7 (batas deteksi tes), 8 klausa 2 (infeksi lain). Referensi 5 entri dipakai apa adanya. Cover: `media/cover/S2E6.png` (`ThumbS2E6`).

---

## Episode S2E7: "Nyamuk gigit ODHIV, lalu gigit kamu. Bisa ketularan?"

Tanpa storyboard. Kode: `src/s2e7/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (14 kalimat, semua batas cocok dengan jeda nyata mp3); `S2E7.tsx` = 12 adegan animasi + subtitle + penutup). Composition `S2E7Full` (suara 65,96 dtk + jeda, total 76,13 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e7.sh` -> `out/S2E7.mp4`. Objek library baru: `Mosquito`. Klausa kalimat 7 dikoreksi manual di `timeline.ts` (retime menghasilkan klausa terbalik). Tokoh: ODHIV = `Person` hijau dengan lensa berisi virus, "kamu" = lavender. Legenda: adegan 1 dan 2 (virus), 3 (virus dalam tetes darah), 6 (virus dalam nyamuk), 9 (virus dalam tetes cairan). Pill: "air liur", "CDC", "selaput lendir", "luka terbuka", "aliran darah". Cover: `media/cover/S2E7.png` (`ThumbS2E7`).

---

## Episode S2E8: "Kenapa HIV belum bisa benar-benar disembuhkan?"

Tanpa storyboard. Kode: `src/s2e8/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (13 kalimat, semua batas meyakinkan); `S2E8.tsx` = 13 adegan animasi + subtitle + penutup). Composition `S2E8Full` (suara 70,11 dtk + jeda 7,2 dtk (10%), total 80,55 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e8.sh` -> `out/S2E8.mp4`. Objek library baru: `Seed`. Analogi: taman = tubuh, biji tertidur = sel CD4 memori berisi DNA virus yang diam; sel istirahat ditandai bulan sabit. Legenda: adegan 1 (grafik), 2 (biji), 3 (virus + sel CD4 memori; DNA sel + materi genetik virus), 5 (virus + sel CD4), 6 dan 7 (grafik jumlah biji; studi vs perkiraan). Pill: "44 bulan", "70 tahun", "2023", "7 tahun". Cover: `media/cover/S2E8.png` (`ThumbS2E8`).

---

## Episode S2E9: "Hidup serumah dengan ODHIV, perlu takut tertular?"

Tanpa storyboard. Kode CD4 lama yang sempat memakai nama S2E9 dipindah ke `src/s3e2/` (`S3E2Full`, `scripts/render_s3e2.sh`, mp3 lamanya disalin ke `public/vo/S3E2.mp3`); kode S2E9 sekarang = episode serumah ini. Kode: `src/s2e9/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (14 kalimat, semua batas meyakinkan); `S2E9.tsx` = 13 adegan animasi + subtitle + penutup). Composition `S2E9Full` (suara 65,72 dtk + jeda 6,6 dtk (10%), total 75,02 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e9.sh` -> `out/S2E9.mp4`. Objek library baru: `Razor`, `Toothbrush`. Tokoh: ODHIV = `Person` hijau dengan lensa berisi virus kecil, "kamu"/anggota keluarga = lavender, anak = biru. Legenda: adegan 1, 3, 5 (virus), 10 dan 12 (titik warna anggota keluarga/anak dengan HIV). Cover: `media/cover/S2E9.png` (`ThumbS2E9`).

---

## Episode S2E10: "Kenapa hasil tes HIV bisa salah?"

Tanpa storyboard. Kode: `src/s2e10/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (12 kalimat, semua batas meyakinkan); `S2E10.tsx` = 11 adegan animasi + subtitle + penutup). Composition `S2E10Full` (suara 69,25 dtk + jeda 6,1 dtk, total 79,35 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e10.sh` -> `out/S2E10.mp4`. Tidak ada objek library baru (kamera, foto, bagian virus/duri, panah ulang, batang jendela waktu ditulis di adegan). Tokoh manusia = karakter modular `src/shared/actor.tsx` (kamu = `blue` dengan lensa virus di dada, dokter = `purple`; direvisi dari `Person` lama). Analogi: tes = kamera yang hanya memotret yang sudah muncul; tiga tes dibaca kaca pembesar (antibodi Y pucat, bagian virus = satu duri, materi genetik = RNA koral). Legenda: adegan 1, 3, 4, 5 dan 6. Pill: nama tes, "paparan", "jendela waktu", "CDC", angka hari (10–33, 18–45, 23–90), "reaktif", "tes lanjutan", "diagnosis", "ulangi tes", "PEP", "PrEP", "tenaga kesehatan", "jadwal tes". Cover: `media/cover/S2E10.png` (`ThumbS2E10`).

Revisi Des 2026 (menimpa versi lama, tanpa alt): S2E6 memakai karakter modular `actor.tsx` (`S2E6Full`; versi `s2e6alt` dihapus). Kalimat 4 diganti: "Studi PARTNER mencatat sekitar lima puluh delapan ribu hubungan seks tanpa kondom antarpasangan, dan tidak ada satu pun penularan dari pasangannya." (PARTNER 1, JAMA 2016; referensi nomor 1 jadi Rodger 2016; butuh `S2E6.mp3` baru lalu `retime build`). Pasangan = cowok `blue` + cewek `pink`, peneliti = `purple`; lantai gelap `GROUND` 1440 di adegan bertokoh. Adegan 3: peneliti memantau pasangan (kaca pembesar menyorot cowok lalu cewek berlensa virus) dan enam bulan = lembar kalender JAN sampai JUN dirobek satu per satu. Adegan 4: judul panjang "Partners of People on ART—A New Evaluation of the Risks" + penghitung 58.000. Adegan 5: dua studi lain hanya nama (HPTN 052, Opposites Attract). Adegan 9: logo WHO asli (`public/who-logo.png`). Tidak ada adegan sesama jenis.

---

## Episode S2E11: "Bisa lihat HIV dari wajah seseorang?"

Tanpa storyboard. Kode: `src/s2e11/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (14 kalimat; kalimat 12 dan 13 jedanya pendek, 0,18 dan 0,2 dtk, batas cocok tanda baca); `S2E11.tsx` = satu panggung bersambung (komponen `Stage`; tokoh utama, garis waktu fase awal/kronis/AIDS dengan penunjuk waktu, dan benda lain berpindah lewat keyframe tanpa pergantian adegan) + subtitle + penutup). Composition `S2E11Full` (suara 71,08 dtk + jeda 6,95 dtk (9,8%), total 81,72 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e11.sh` -> `out/S2E11.mp4`. Tidak ada objek library baru (termometer, bintik ruam, tanda nyeri, bar fase awal/kronis/AIDS ditulis di adegan). Tokoh karakter modular: kamu = `blue`, orang dengan HIV = `yellow` (lensa virus di dada), orang lain `teal`/`pink`. Direvisi Des 2026 (menimpa versi lama, tanpa alt): transisi tidak lagi putus-putus dan garis waktu sungguhan. Legenda: virus (kalimat 3 dan 5), sel CD4 (kalimat 10), sel CD4 + batas 200 (kalimat 11). Cover: `media/cover/S2E11.png` (`ThumbS2E11`, tema `indigo`).

## Episode S2E12: "Pakai toilet yang sama dengan ODHIV, aman nggak?"

Tanpa storyboard. Kode: `src/s2e12/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (15 kalimat, semua batas meyakinkan; klausa kalimat 3, 5, dan 9 dikoreksi manual di `timeline.ts` lewat `FIX` karena batasnya meleset dari jeda nyata); `S2E12.tsx` = satu panggung bersambung (komponen `Stage`; kelompok toilet + kamu bergeser keluar/masuk, tidak ada pergantian adegan) + subtitle + penutup). Composition `S2E12Full` (suara 70,09 dtk + jeda 7,0 dtk (10%), total 78,09 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e12.sh` -> `out/S2E12.mp4`. Objek library baru: `Toilet`. Tokoh: kamu = `ActorSide` biru (duduk di toilet, tampak samping); pasangan di kalimat 15 = `blue` + `pink`, ibu = `yellow` rambut `bun`, bayi = `yellow` kecil. ODHIV tidak digambar sebagai tokoh (narasi tidak menyebutnya). Alur: virus di dudukan (kalimat 1-2, cairan air seni digambar statis tanpa virus), lensa kulit: virus menekan kulit lalu terpental (kalimat 4), lima cairan penular lalu air seni disilang (kalimat 5-6), sel target + virus berkembang biak (kalimat 8), tiga jalur masuk selebar layar: selaput lendir, luka, suntikan (kalimat 9), tabung lab penuh virus + jam lalu tanda tidak sama dengan (kalimat 11-12), virus di permukaan memudar (kalimat 13), tiga jalur utama bernomor (kalimat 15). Legenda: kalimat 1 (virus), 8 (virus + sel CD4), 11 (virus). Tema video dominan teal. Cover: `media/cover/S2E12.png` (`ThumbS2E12`, tema `teal`).

---

Revisi Des 2026 (menimpa versi lama, tanpa alt): S2E7 memakai karakter modular `actor.tsx` (`S2E7Full`; versi `s2e7alt` dihapus). Orang dengan HIV = `yellow` (lensa virus di dada), kamu = `blue`, kerumunan = `teal` setengah badan dalam gelembung. Orang selalu berdiri dengan lengan di samping badan, nyamuk menggigit sisi lengan (tidak ada tangan menjulur); lantai gelap `GROUND` 1440. Adegan 3 (kalimat 4-5) = zoom kamera makro dari tampak lebar ke irisan kulit selebar layar: belalai nyamuk menembus kulit sampai pembuluh dan menyuntikkan tetes air liur bening; tetes darah berisi virus disilang. Adegan 6 (kalimat 8): nyamuk melayang naik turun dengan sayap berkepak. Adegan 8: "Centers for Disease Control and Prevention (CDC)" ditulis lengkap di visual. Adegan 9: tiga lapisan selebar layar (selaput lendir, luka terbuka, aliran darah). Adegan 10: jarum menusuk sisi lengan, membalik lewat lipatan sumbu. `Mosquito` di library dirombak (ikon S2E4 ikut berubah bentuk, ukuran sama). Revisi lanjutan: nyamuk digambar kecil (skala terbang 0.5, hanya adegan 6 yang lebih besar karena menjelaskan isi perut) dan menggigit dengan pose mendarat (`MosquitoFeed`: kaki di kulit, belalai miring masuk, bukan vertikal), di puncak bahu, di kulit pada adegan makro, dan di daun. Thumbnail tema `indigo`, karakter modular. Narasi, suara, jeda, dan subtitle tidak berubah.

---

## Episode S2E13: "Apakah ODHIV bisa dan boleh punya anak?"

Tanpa storyboard. Kode: `src/s2e13/` (`timeline.ts`, `holds.json`, `sync.ts`, `segments.json` dari `retime.mjs analyze` (14 kalimat, semua batas cocok dengan jeda nyata mp3); `S2E13.tsx` = satu panggung bersambung (ibu, bayi, dokter tetap ada; benda lain masuk dan keluar lewat keyframe) + subtitle + penutup). Composition `S2E13Full` (suara 69,25 dtk + jeda 7,05 dtk (10,2%), total 80,39 dtk termasuk ekor 8 dtk). Render: `bash scripts/render_s2e13.sh` -> `out/S2E13.mp4`. Tidak ada objek library baru. Klausa kalimat 9 ("Lalu," / "bagaimana dengan menyusui?") dikoreksi manual di `timeline.ts` (retime menghasilkan klausa terbalik). Tokoh karakter modular: ODHIV (ibu) = `pink` berlensa virus di dada (mengecil saat ARV bekerja, tidak pernah hilang), dokter = `purple`, anak/bayi = `Baby` kuning (komponen baru di `actor.tsx`, proporsi bayi sendiri). Bayi satu objek yang sama: berdiri di samping ibu, masuk ke lensa kehamilan di perut saat "kehamilan", lahir keluar lagi saat "setelah lahir". Garis tahap persiapan (sebelum kehamilan, kehamilan, menyusui) satu bar bersambung dengan pita "terapi ARV" yang memanjang dan sumbu berpanah. Tablet ARV dan obat bayi muncul di samping penerima lalu diserap (tidak melayang antar orang); botol susu berdiri di lantai; air susu ibu digambar statis (tetes + virus disilang). Legenda: kalimat 1 (virus). Pill: kata dari narasi, "air susu ibu (ASI)" ditulis lengkap. Cover: `media/cover/S2E13.png` (`ThumbS2E13`, tema `teal`).
