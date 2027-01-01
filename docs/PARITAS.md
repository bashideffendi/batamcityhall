# PARITAS situs lama

Setiap butir harus ✔ di Batam City Hall sebelum situs lama dialihkan. ◐ = sebagian, ☐ = belum. Daftar berasal dari bagian 4.0 prompt dan kode yang dibaca saat port. `components/panel/*` dan `lib/status.ts` dipindah tanpa perubahan dan belum dibaca baris demi baris, jadi perilaku kecil di sana belum tentu punya butir sendiri.

Bukti: `e2e` = tests/e2e/langit-laut.spec.ts dan makan.spec.ts dengan build produksi; `live` = dicoba manual di browser dengan sumber asli, 4–5 Nov 2026; `kode` = logika lib/hook dipindah tanpa perubahan, belum diuji sendiri.

**Situs lama saat ini mati:** hujandibatam.masbash.id dan batam-bites.vercel.app membalas HTTP 402 (dicek 4 Nov 2026). Perbandingan dilakukan terhadap kode lama yang dijalankan lokal dari commit asal.

Asal kode: hujandibatam `45281a64de5fe068de9d95b9bbc73ba4eb5af4db`, batam-bites `85905410a7a1f1e42e0b43f19e72b144cf384249`.

Sejak rombak menu November 2026: CCTV pindah ke `/cctv`, klaster kamera diganti titik berdiri sendiri, dan tombol bahasa Makan disembunyikan. Terjemahan tetap ada di kode. Alamat lama dialihkan di `next.config.ts`, redirect situs lama di `deploy/situs-lama/` sudah menunjuk alamat baru.

Kartu Radar Hujan dan Tinggi Gelombang memakai satu bingkai dengan geometri Batam yang sama. Ilustrasi hidangan memakai latar transparan, termasuk versi kecil pada daftar tempat.

Peta Hari Ini menampilkan cuplikan terbaru dengan warna intensitas asli MSS dan merangkum hujan menurut kecamatan. Untuk memutar waktu atau mengubah cakupan, buka Radar Hujan dari legenda peta.

Kartu Pos tetap dapat diisi dan dicetak dari peramban. Koleksi cat air menyiapkan dua sisi A6 terpisah. Bagian kaki situs menggunakan pemisah tipis.

## hujandibatam → /cuaca

### Fitur
- ✔ Tiga mode: hujan, ombak, CCTV; deep link `?mode=`, `?view=`, `?cam=`; URL mencerminkan state (`replaceState`), param lain dipertahankan — e2e, live
- ✔ Radar 30 frame × 5 menit, animasi, penggeser waktu, tombol "ke sekarang" — animasi dan penggeser live; tombol ke sekarang kode
- ✔ Jawaban echo ±20 km; hujan per kecamatan dari mask piksel, tanpa gumpalan di bawah 10 km² (sejak 31 Des 2026, berbeda dari kode lama; permintaan pemilik); lingkup jawaban per view (`scopeOf`) — live; arsiran dan label kecamatan e2e
- ✔ Prakiraan BMKG 3-jaman (Teluk Tering), strip kondisi NEA: nowcast, hujan terdekat, PSI, UV, angin — route 200 live; tampilan kode
- ✔ Legenda hujan 3 tingkat palet asli MSS (ringan, sedang, lebat), opacity radar — live; penggeser opacity kode
- ✔ Label kota `PLACES` di mode hujan; batas 52 kecamatan; kecamatan hujan: arsiran + label bertulisan, tabrakan label disaring — live; arsiran dan pil e2e; penyaringan tabrakan kode
- ✔ Ombak 25 frame × 3 jam, double-buffer (tanpa kedip), legenda 14 stop hard-stop, kategori BMKG, prakiraan teks, peringatan dini — live, sumber dan jam sama dengan kode lama; double-buffer belum diamati saat jaringan lambat
- ✔ Mask daratan CircleGeo dengan tile sentinel z7; panel jujur bila mask gagal — **diubah:** mask memakai `earth` peta dasar sendiri, CircleGeo terlalu kasar di MapLibre. Tanpa server luar; panel tetap jujur bila peta dasar gagal
- ✔ CCTV pin berkelompok (unit per koordinat, 28 px), pin kembar dikipas 24 px dengan garis rambut, kelompok ≤9 jadi daftar panel, >9 memperbesar peta — live, e2e. Ambang zoom dikurangi 1 karena tile 512 px
- ✔ Direktori kamera, kamera terakhir dibuka (3), status abu untuk kamera gagal, petunjuk pertama kali — live; status abu e2e
- ✔ Preset `VIEWS` (batam, regional, kepri, natuna, kamera) dan batas zoom per mode; fit ulang saat rotasi, bukan tiap resize — live, e2e deep link; fit saat rotasi kode
- ✔ Tema gelap dan terang dengan tombol — **diubah:** tombol tema di kepala situs, dan sejak 29 Des 2026 tema bawaannya ikut preferensi perangkat seperti halaman lain, bukan jam WIB; e2e
- ✔ Panel bottom-sheet ringkas di HP, Detail satu ketuk, sidebar ≥900 px, side-sheet HP landscape; fokus berpindah benar saat dilipat — live desktop dan HP; landscape e2e tanpa overflow; urutan fokus kode
- ✔ Tombol Bagikan (Web Share API, fallback salin), `aria-live` hanya keadaan terbaru — fallback salin e2e; Web Share API belum diuji di HP
- ✔ PWA: manifest, `sw.js` (realtime network-only, static cache-first dipangkas 60 entri), petunjuk pasang iOS, tombol Pasang — manifest dan sw.js e2e; tombol Pasang dan petunjuk iOS belum diuji di HP nyata
- ✔ Preferensi tersimpan, halaman galat, global error, sitemap, robots, kredit sumber — halaman galat ditulis ulang di app/error.tsx, belum dipicu
- ✔ Pemulihan saat tab kembali terlihat atau sinyal balik (`useRevisit`) — kode

### Aturan kejujuran
- ✔ Data asal Singapura ditandai sebagai proksi — live: "Radar MSS Singapura", dan kotak Hari Ini menulis proksi
- ✔ Label Langsung/Tertunda/Terputus dihitung di klien dari umur citra — kode
- ✔ Frame 404 dilewati, tidak pernah tampil sebagai "tidak hujan" — e2e
- ✔ Run OFS basi/kedaluwarsa ditandai (`source`, `ageH`, `expired`) — kode, ikut `source` dari route
- ✔ Perapian arsitektur 16 Nov 2026 tidak mengubah satu pun teks tampil (3.083 halaman dibandingkan sebelum dan sesudah)
- ✔ Kecamatan yang sedang hujan diberi warna bidang tipis di bawah citra radar, letaknya seperti kode lama; bedanya satu warna merah muda untuk semua kelas (kode lama: toska, jingga, merah menurut kelas) lebih tipis di tema terang (0,13; kode lama 0,2), dan merah tua di tema gelap, atas permintaan pemilik 16 dan 17 Nov 2026. Sejak 31 Des 2026 hanya bila setengah daratannya atau lebih kena hujan — unit dan e2e
- ✔ Radar hujan memakai warna asli citranya dan ketebalannya bisa diatur pembaca (seperti hujandibatam; permintaan pemilik 16 Nov 2026) — e2e
- ✔ Peta Radar Hujan dan Tinggi Gelombang bisa dibuka layar penuh, termasuk di iPhone — e2e
- ✔ Menu ponsel dua baris saja (menu dan submenu), tidak lagi tiga — e2e
- ✔ Tautan Selengkapnya bermakna bila dibaca terpisah oleh pembaca layar, tanpa mengubah teks yang tampil — e2e
- ✔ Teks tampil bebas singkatan dll., dsb., mis., est., yg (kecuali teks penyedia di Dataset dan Berita) — cek-keluaran
- ✔ Menu bagian di ponsel selalu tampil tanpa tombol burger: tujuh bagian dua baris dan Lainnya untuk sisanya, di kepala halaman dan pita sampul (permintaan pemilik 12 Nov 2026) — e2e
- ✔ Satu jenis tempat berwarna sama di Jelajahi dan Peta Tempat (warna kelompok PEDOMAN 5.4)
- ✔ Ubin OFS BMKG gagal dimuat (12 Nov 2026: jalur `api21` BMKG 404 sejak situs maritim baru) → peta beralih ke Copernicus Marine dan panel menulis "Peta gelombang BMKG sedang tidak tersedia, jadi peta memakai prakiraan Copernicus." Pilihan Data Peta (BMKG atau Copernicus) diingat per perangkat — e2e
- ✔ CCTV: playlist dicek dulu (`#EXT-X-ENDLIST` = mati, `Last-Modified` tua = beku), nol byte video sebelum dipilih — live: 0 permintaan ke server kamera sebelum pin dipilih, e2e juga
- ✔ Satu stream saja, tanpa grid dan autoplay massal, berhenti saat tab disembunyikan, perkiraan konsumsi data tampil — live: tampil "Sekitar 20 MB per Menit"; berhenti saat tab disembunyikan kode
- ✔ hls.js build penuh, bukan `light` (ada kamera H.265) — `lib/cctv.ts`
- ✔ Sejak 8 Nov 2026 iPhone juga memakai hls.js (ManagedMediaSource) dengan pemutar bawaan sebagai cadangan, status kamera diperiksa server tiap 5 menit, dan pemakaian data ditulis per kamera — unit dan e2e, belum diuji di iPhone asli, tayang 8 Nov 2026
- ✔ Route realtime `force-dynamic` + `s-maxage` 30–60 detik, tanpa ISR/prerender — tambahan `/api/radar-citra/[ts]` cache panjang karena PNG per timestamp tidak berubah
- ✔ Function region `sin1`, header keamanan, semua URL eksternal di `lib/sources.ts`, tanpa pelacak — e2e beranda: nol permintaan ke luar situs
- ✔ Kalimat "ditarik langsung ke perangkat pengguna" disesuaikan bila radar lewat route sendiri — kalimat itu tidak ada di kode yang dipindah

### Uji visual
- ✔ Radar: waktu dan zoom sama, situs lama vs baru, garis pantai sejajar — frame dan jawaban sama; jarak Singapura–Lingga dan Lingga–echo berskala sama (1,9×). Garis pantai CARTO tidak bisa dibandingkan: situs lama mati dan kunci CARTO tidak ada
- ✔ Ombak: idem — run, jam, dan set tile sama (7/98–102/62–66), pola pita sama, pantai dibandingkan dengan mask CircleGeo kode lama secara visual. Skala kedua tangkapan berbeda karena Leaflet membulatkan zoom

## batam-bites → /makan

- ✔ Peta ⟷ daftar dengan filter tersinkron; pencarian — e2e
- ✔ Filter halal, 17 kategori, 15 area, harga, terminal feri, label, buka sekarang; shortcut "Dekat Terminal Ferry" — e2e
- ✔ Detail: menu andalan, jam + buka sekarang, harga IDR + kurs SGD/MYR/USD, pembayaran, mini-map, tombol Navigasi (kueri `gmaps`) — e2e; opsi USD dan kursnya kode
- ✔ 5 jalur kuliner dengan peta jalur — e2e, live
- ✔ Favorit localStorage + ekspor/impor atau tautan daftar slug — e2e simpan, muat ulang, tautan `?simpan=`, impor
- ✔ ID/EN (+ 中文 bila ada isinya) — e2e. Menyimpang dari prompt: tombol bahasa hanya di Makan, karena hanya loket ini yang punya terjemahan; tombol di header akan menjanjikan bahasa yang tidak ada (DATA_DECISIONS). Teks 中文 untuk UI baru belum dibaca penutur
- ✔ About: prinsip tanpa listing berbayar, penafian halal "kurasi best-effort, verifikasi langsung bila ragu" — e2e
- ✔ PWA — manifest dan sw.js situs yang sama; pemasangan belum diuji di HP nyata
- ✔ Label kurasi bergaya label museum; emoji kategori diganti ikon garis — e2e
- ✔ `rating`/`reviews` tidak ditampilkan, data disimpan — e2e; tidak dipakai mengurutkan, data tetap ada di JSON
- ✔ 117 koordinat `coord_approx` tampil "perkiraan area" dan masuk CSV koordinat — e2e, live; CSV +117 baris. Koordinat yang nanti diisi pemilik belum mengalir ke `data/makan/` (PLAN)
- ✔ `ferries.json` diganti data feri situs; alias `batam-centre`, `sekupang`, `nongsapura` ditambahkan ke indeks (`harbour-bay` sudah ada) — alias lewat `tools/merge_aliases.json`. Nongsapura bergeser ±6,8 km, jadi hasil "dekat terminal" berubah dari situs lama
- ✔ Route (sejak 5 Nov 2026, alamat lama dialihkan 308): `/makan`, `/makan/peta`, `/makan/hidangan`, `/makan/kawasan`, `/makan/dekat-feri`, `/makan/tempat/[slug]`, `/makan/panduan`, `/makan/panduan/[slug]`, `/makan/tersimpan`, `/makan/tentang` — e2e, termasuk 404 slug

## Pengalihan (hanya setelah semua ✔ dan izin pemilik)

- ✔ Peta redirect 301 per path untuk kedua situs: siap di `deploy/situs-lama/`, dites `tests/unit/redirect-lama.test.ts`, **belum dijalankan**
- ✔ `sw.js` pengganti: bersihkan cache, arahkan ke situs baru: siap, **belum dijalankan dan belum pernah dicoba di browser dengan service worker lama**. Favorit batam-bites pindah lewat `saved.html`
- ☐ Eksekusi pengalihan: menunggu izin eksplisit pemilik. Situs lama tidak disentuh

## Tambahan fase 3 (tidak ada di situs lama)

- ✔ Koordinat dari `tools/import_koordinat.py` sampai ke `/makan` — tes unit
- ✔ "Lagi hujan di {kecamatan}" di detail Makan, "Buat berteduh" di detail hujan dihapus atas permintaan pemilik 31 Des 2026 — e2e
- ✔ Rating tetap tidak tampil, termasuk di direktori — tes unit dan e2e
- ✔ Feri terakhir di detail Makan — fase 4, e2e

## Baru, tidak ada di situs lama

Bukan syarat pengalihan, dicatat supaya perbandingan tidak salah baca.

- Peringatan dini cuaca BMKG di panel Hujan (label, bagian Detail, poligon di peta) dan `/cuaca/peringatan` — e2e, live 5 Nov 2026
- Gempa BMKG di `/cuaca/gempa` dan baris bila relevan di kotak Hari Ini — e2e, live 5 Nov 2026

## Tambahan Rombak November 2026

Bukan syarat pengalihan situs lama, dicatat supaya perbandingan tidak salah baca.

- Kategori Makanan: 32 kategori pemilik menggantikan 17 hidangan. Alamat kategori lama dialihkan ke alamat barunya — e2e, tayang 6 Nov 2026
- Food Court di `/makan/food-court` dan tautan dua arah dengan tempat makan — e2e, tayang 6 Nov 2026
- Peta Bus Trans Batam di `/jalan/trans-batam` dan halaman koridor: geser, perbesar, layar penuh, sorot koridor — e2e dan unit, tayang 8 Nov 2026
- Info Loker di `/loker`: menu tampil setelah basis data tersambung — e2e mode contoh, halaman tayang 6 Nov 2026 tanpa menu
- Dashboard Makanan, Jurnal, agenda, dan Info Loker di `/admin` — e2e mode contoh dan PostgreSQL di komputer pengembang
- Dashboard redaksi Jurnal (29 Des 2026): status, jadwal, editor, riwayat versi, pratinjau, dan pemeriksaan sebelum terbit. Tambahan, tidak ada di situs lama — unit dan e2e mode contoh dan PostgreSQL, tayang 30 Des 2026
- Tambah dan ubah food court di `/admin/makanan` — e2e mode contoh, tayang 7 Nov 2026
- Infografik di `/infografik` dan kaki situs dengan newsletter — e2e, tayang 7 Nov 2026
- Rubrik Jurnal, topik, wilayah, dan infografik di dalam tulisan (30 Des 2026). Tambahan, tidak ada alamat yang berubah — unit dan e2e mode contoh, tayang 30 Des 2026
- Lima infografik bawaan dihapus atas permintaan pemilik (30 Des 2026). Alamatnya dialihkan ke Sejarah Batam, tulisan Luas Batam, Nomor Darurat, dan Hidangan, jadi datanya tetap bisa dibaca — unit dan e2e, tayang 30 Des 2026
- Halaman Batam dalam Angka dihapus atas permintaan pemilik (1 Jan 2027). Halaman ini tambahan, tidak ada di situs lama. Alamatnya dialihkan ke Dataset — e2e, tayang 1 Jan 2027
- Tulisan utama beranda berganti-ganti (1 Jan 2027): tambahan, tidak ada alamat yang berubah — unit dan e2e, tayang 1 Jan 2027
- Perbaikan audit 8 Nov 2026 (keamanan route, service worker, peta beranda dimuat lambat, versi kecil gambar): tidak mengubah fitur yang dibandingkan dengan situs lama — unit dan e2e, tayang 8 Nov 2026
- Standar Redaksi, Log Koreksi, Aksesibilitas, JSON-LD, dan RSS (8 Nov 2026): tambahan, tidak ada di situs lama — unit dan e2e, tayang 8 Nov 2026
- Menu Dataset di `/dataset` (9 Nov 2026, disusun ulang 31 Des 2026): 791 dataset dari 5 portal data, tambahan, tidak ada di situs lama — unit dan e2e, tayang 9 Nov 2026
- Menu Beranda (9 Nov 2026): tautan ke beranda di depan menu, tambahan — e2e, tayang 9 Nov 2026
- Modul beranda Feri ke Singapura, Batam dalam Angka, Kata Hari Ini (9 Nov 2026): tambahan; feri terakhir sudah ada di situs lama, keberangkatan berikutnya belum — unit dan e2e, tayang 9 Nov 2026
- Kualitas Udara di `/cuaca/udara` dan baris Hari Ini (9 Nov 2026): tambahan, tidak ada di situs lama — unit dan e2e, tayang 9 Nov 2026
- Direktori diperbesar dengan 3.423 tempat dari data terbuka Overture (9 Nov 2026): tambahan — unit dan e2e, tayang 10 Nov 2026; diganti 11 Nov 2026 dengan 11.447 tempat dari data Google Maps pemilik (`data/tempat-google.json`), 682 bertanda Rekomendasi — unit dan e2e
- Halaman kategori direktori: jenis digabung paling banyak 16, kotak cari, kecamatan, dan peta yang mengikuti saringan (1 Jan 2027): tambahan — unit dan e2e, tayang 1 Jan 2027
- Jadwal tayang untuk tulisan dan infografik di repo (1 Jan 2027): isian `waktu`, 21 tulisan dari 7 Januari sampai 4 Februari 2027. Tambahan, tidak ada alamat yang berubah — unit, dan uji dengan jam server dimajukan
- Kirim Tulisan (1 Jan 2027): halaman /kirim-tulisan dan tombolnya di kepala situs: tambahan — unit dan e2e, tayang 1 Jan 2027
- Tampilan ponsel (1 Jan 2027): menu rubrik di dasar layar, konser di beranda, dan jenis tempat di peta sebagai daftar; tidak ada alamat atau fitur yang hilang — unit dan e2e, tayang 1 Jan 2027
- Pencarian (1 Jan 2027): kata sehari-hari dikenali; hasil untuk kata yang sama seperti nama aslinya tidak berubah — unit dan e2e, tayang 1 Jan 2027
- Sampul beranda peta isometrik interaktif dengan menu di pita bawah (9 Nov 2026): tambahan, purwarupa — e2e, tayang 10 Nov 2026
- Beranda bergaya media di bawah sampul (9 Des 2026): susunan baru, bukan fitur baru; feri terakhir tetap di kotak Hari Ini, jadwal lengkap di /jalan/feri — e2e
- Tempat untuk Dilihat di Jelajahi Peta (11 Des 2026): tambahan, tidak ada di situs lama; kartu tempat kecil diganti panel info yang sama untuk semua penanda — unit dan e2e
- Garis rute Trans Batam di Jelajahi Peta (11 Des 2026): tambahan di peta isometrik; Peta Bus di /jalan tidak berubah; Koridor 2—9 masih draf — unit dan e2e
- Rute baru Koridor 4 Trans Batam dan beritanya di `/jurnal/koridor-4-trans-batam-tanjung-uncang` — unit dan e2e, tayang 31 Des 2026
- Rancang ulang "Editorial Clean" (29 Des 2026): susunan beranda dan menu berubah, tidak ada halaman atau alamat yang hilang; Makan Sekarang tambahan — unit dan e2e, tayang 29 Des 2026
- Rancang ulang F6 sampai F10 (29 Des 2026): topik di Dari Media Lain, Rujukan dan Baca Juga di tulisan, tabel angka infografik, gambar bagikan; semuanya tambahan, tidak ada alamat atau fitur yang hilang — unit dan e2e, tayang 29 Des 2026
- Audit situs (1 Jan 2027): daftar tempat makan tampil 24 per 24 dengan tombol Tampilkan, saringan dan peta tetap memuat semuanya; tidak ada alamat atau fitur lama yang hilang.
- Ubin berwarna di beranda (29 Des 2026): hanya tampilan, tidak ada alamat atau fitur yang berubah — unit dan e2e
- Tahap 1 perbaikan tampilan (29 Des 2026): kotak cari di beranda, kepala satu baris, acara mulai dari hari ini, tema peta ikut situs; tidak ada alamat yang berubah — unit dan e2e, tayang 29 Des 2026
- Tampilan media (30 Des 2026): susunan, menu, dan gambar berubah di semua halaman; alamat dan fitur tetap. Tabel feri, teks lengkap peringatan, dan rincian rute dilipat, tidak dihapus. Judul media lain pindah dari beranda ke /berita — unit dan e2e, sudah tayang
- Halaman depan Tempat Makan (31 Des 2026): susunan baru; semua alamat, saringan, dan tempat tetap ada. Hidangan yang belum ada tempatnya kini hanya tampil di /makan/hidangan — unit dan e2e, tayang 31 Des 2026
- Things to Do (31 Des 2026): susunan baru dengan konser dan kartu tanggal; ke-34 acara sepanjang tahun tetap ada, saringan status dan tampilan Per Bulan dihapus — unit dan e2e, tayang 31 Des 2026
- Nama Jalan (31 Des 2026): Peta Jalan ditambahkan di atas daftar tokoh; tokoh, tabel, silsilah, dan bacaan tetap — unit dan e2e, tayang 31 Des 2026
- Kampung Tua (31 Des 2026): titik dipindah ke tempat bernama; daftar dan kartunya tetap — unit dan e2e, tayang 31 Des 2026
- Mesin pencari (31 Des 2026): judul halaman, sitemap, dan data terstruktur; tidak ada alamat atau tampilan yang berubah — unit dan e2e, tayang 31 Des 2026
- Budaya Melayu (31 Des 2026): dipecah delapan kategori; jangkar `#tr-001` sampai `#tr-014` tetap, `#tr-015` (kuliner tradisi) dan label status dihapus — unit dan e2e, tayang 31 Des 2026
- Sejarah Batam (31 Des 2026): delapan babak bergambar menggantikan esai gulir; garis waktu 49 entri, asal nama, perubahan fisik, penduduk, wisman, dan bacaan tetap ada di bagian lipat, semua jangkar lama tetap — unit dan e2e, tayang 31 Des 2026
