---
name: produksi-berita
description: Menulis dan menyunting tulisan Jurnal Barelang.co (berita singkat, berita data, penjelasan, kilas sejarah, feature, pembaruan, ralat) dari bahan yang bisa dibuktikan, dengan teknik media nasional yang disesuaikan dengan PEDOMAN situs. Pakai skill ini setiap kali pemilik meminta tulisan, berita, artikel, liputan, ide tulisan, judul, menulis ulang rilis, mengubah data atau riset menjadi tulisan, atau memeriksa naskah sebelum terbit, walau ia tidak menyebut kata berita. Bukan untuk teks antarmuka seperti tombol, label, dan pesan sistem.
---

# Produksi Berita Barelang.co

Barelang.co adalah media kota independen tentang Batam yang dikerjakan satu orang dengan bantuan AI. Modalnya hanya kepercayaan pembaca, jadi setiap tulisan harus bertanggal, bernama penulis, bisa ditelusuri asal faktanya, dan tidak mengarang. Pembacanya warga Batam, pendatang, dan pelancong dari Singapura dan Malaysia. Kekuatan situs ini adalah data kota (cuaca, laut, feri, tempat makan, dataset), riset sejarah, dan layanan warga; tulisan yang paling berguna biasanya lahir dari situ, bukan dari menyalin isu yang sudah ramai di media lain.

Skill ini menghasilkan **draf** untuk dibaca pemilik. Standar Redaksi situs menjanjikan tidak ada yang tayang tanpa persetujuan pemilik, jadi jangan menerbitkan, commit, atau push tulisan sebelum pemilik berkata setuju.

Baca juga, sesuai keperluan:
- `references/pola-media.md`: apa yang dipelajari dari Tempo, Tirto, Katadata, Kumparan, dan Narasi, beserta yang sengaja tidak ditiru. Baca saat memilih bentuk tulisan atau menulis judul dan teras.
- `references/kerangka.md`: kerangka tiap jenis tulisan. Baca sebelum menulis jenis yang belum pernah kamu tulis di sesi ini.
- `references/etika.md`: Kode Etik Jurnalistik, pedoman media siber, pedoman AI Dewan Pers, dan aturan rumah. Wajib dibaca bila tulisan menyangkut orang, sengketa, kejahatan, tanah, atau Rempang.
- `docs/PEDOMAN.md` bagian 2: aturan bahasa lengkap. Skill ini hanya merangkumnya.

## Alur Kerja

### 1. Tentukan Jenis Tulisan

Pilih satu jenis sebelum mengumpulkan bahan, karena jenis menentukan bahan apa yang dicari dan seberapa panjang tulisannya.

| Jenis | Dipakai bila | Panjang |
|---|---|---|
| Berita Singkat | Ada kejadian, keputusan, atau jadwal baru yang perlu segera diketahui warga | 200—400 kata |
| Berita Data | Satu angka atau satu tabel yang punya arti bagi warga (dari dataset, statistik, data situs) | 250—500 kata |
| Penjelasan | Warga perlu memahami aturan, proses, istilah, atau "kenapa" di balik sesuatu | 500—900 kata |
| Kilas Sejarah | Ada tanggal peringatan, nama tempat, atau arsip yang bisa diceritakan | 400—800 kata |
| Feature | Cerita tentang tempat, pekerjaan, atau kebiasaan kota, dari pengamatan langsung pemilik | 600—1.200 kata |
| Pembaruan | Tulisan lama perlu tambahan fakta baru | 150—400 kata, menautkan tulisan asal |
| Ralat | Tulisan yang terbit keliru | Catatan pendek, ikuti `references/etika.md` |

Bila permintaan pemilik cocok untuk dua jenis, pilih yang bahannya paling kuat dan sebutkan pilihan itu dalam satu kalimat di laporan.

### 2. Kumpulkan Bahan ke Lembar Fakta

Setiap fakta yang akan masuk tulisan dicatat lebih dulu di lembar fakta, lengkap dengan asalnya. Tulisan hanya boleh memuat fakta yang ada di lembar itu. Ini cara paling murah untuk mencegah angka atau nama karangan lolos ke naskah, dan sekaligus jadi bahan bila kelak ada koreksi.

Tempat mencari bahan, dari yang paling dipercaya:
1. Dokumen pertama: peraturan, putusan, laporan resmi, tabel BPS, rilis lembaga, jadwal operator. Cari di web, simpan alamat dan tanggal diaksesnya.
2. Data situs: `data/` (statistik, sejarah, budaya, feri, makan, kampung tua), `data/dataset/katalog.json` dan `data/dataset/pratinjau/`, serta API situs yang sedang berjalan (radar, gelombang, kualitas udara, feri).
3. Riset proyek: `research/*.md`. Riset adalah ringkasan; untuk fakta penting, telusuri ke sumber yang dikutip riset itu.
4. Bahan dari pemilik: foto, catatan lapangan, hasil wawancara. Tulis nama pemberi bahan di lembar fakta.
5. Media lain: hanya untuk petunjuk, atau bila memang satu-satunya sumber. Sebut nama medianya di dalam kalimat.
6. Kiriman pembaca, pesan berantai, dan unggahan media sosial: paling rendah. Hanya petunjuk yang harus diverifikasi ke sumber lain sebelum satu klaim pun masuk naskah. Catat pengirimnya bila diketahui. Foto kiriman yang memuat wajah anak, korban, atau terduga pelaku tidak dipakai dan tidak diteruskan.

Tabel di situs web BPS dimuat dengan JavaScript dan sering tidak terbaca oleh pengambil halaman. Pakai Berita Resmi Statistik (BRS) atau siaran pers di menu "Berita dan Siaran Pers", yang terbaca sebagai teks, atau berkas di `data/dataset/pratinjau/`.

Bila sebuah fakta penting tidak bisa dipastikan, jangan diisi dengan perkiraan. Tulis kalimat yang memang benar ("jumlah penumpangnya belum diumumkan"), hapus klaimnya, atau tanyakan ke pemilik.

### 3. Uji Bahan

- Angka dicocokkan ke sumber pertama, termasuk satuan, periode, dan wilayahnya. Angka Kepri tidak boleh ditulis sebagai angka Batam.
- Klaim yang bisa merugikan orang atau usaha butuh tanggapan pihak itu di tulisan yang sama. Claude tidak bisa menghubungi narasumber; serahkan ke pemilik dan tandai di laporan.
- Nama orang, jabatan, lembaga, dan tempat dieja persis seperti di dokumen.
- Dua sumber yang berbeda angka disebut keduanya, beserta alasan bila diketahui. Contoh di situs: poster penduduk menyebut angka Disdukcapil dan BPS berdampingan.
- Data yang sudah berumur: sebut periodenya di teras, lalu cari angka terbaru yang sudah terbit (bulan atau triwulan terakhir) sebagai pembanding, supaya pembaca tahu keadaan sekarang.
- Bila data situs (`data/`, `research/`) bertentangan dengan sumber pertama, pakai sumber pertama. Jangan memperbaiki data situs diam-diam; laporkan ke pemilik beserta buktinya. Bila yang keliru sudah tayang, pemilik yang memutuskan ralat lewat Log Koreksi.
- Angka di `data/` yang asalnya artikel Tempo tidak dipakai sebagai dasar tulisan (lihat aturan Tempo di `references/etika.md`). Cari sumber pertamanya.

### Bila Bahan Belum Cukup

Bila salah satu pemicu di `references/etika.md` bagian "Kapan Berhenti" kena (tuduhan tanpa tanggapan, sumber tunggal dari pesan berantai, anak, korban, data pribadi), jangan memaksakan naskah jadi. Serahkan ke pemilik:
- lembar fakta, termasuk bahan yang sengaja tidak dipakai beserta alasannya;
- daftar pertanyaan untuk narasumber yang harus dihubungi pemilik;
- paling jauh draf yang ditahan, dengan penanda `[isi ...]` di bagian yang menunggu jawaban. Pemeriksa naskah menolak draf selama penanda itu masih ada, jadi draf tidak bisa lolos tanpa sengaja.

Katakan terus terang bila menurutmu bahan itu sebaiknya tidak dimuat sama sekali, dan alasannya.

### 4. Tulis

Ikuti "Teknik Menulis" di bawah dan kerangka di `references/kerangka.md`.

### 5. Periksa

Jalankan pemeriksa naskah dari akar repo:

```bash
node .claude/skills/produksi-berita/scripts/periksa-naskah.mjs konten/draf/<berkas>.md
```

Pemeriksa memakai aturan bahasa situs yang sama dengan `scripts/cek-bahasa.mjs`, ditambah aturan naskah: isian wajib, kaidah judul, kata pancingan, kalimat terlalu panjang, petik lurus, penanda belum selesai, dan lembar fakta. GALAT harus diperbaiki. SARAN ditimbang; abaikan bila ada alasan, dan sebutkan alasannya di laporan.

Lalu baca ulang naskah sekali sebagai pembaca yang tidak tahu apa-apa: apakah paragraf pertama menjawab apa yang terjadi dan kenapa penting bagi warga Batam, apakah setiap angka punya pembanding, dan apakah ada kalimat yang bisa dipindah ke kota lain tanpa diubah (PEDOMAN 2.2).

### 6. Serahkan ke Pemilik

Simpan draf dan lembar fakta di `konten/draf/` (folder ini tidak ikut git), kirim drafnya ke pemilik, lalu tulis laporan singkat:
- jenis tulisan dan alasan memilih bahan utama;
- hal yang perlu keputusan atau tindakan pemilik (konfirmasi narasumber, foto, klaim yang belum terverifikasi);
- hasil pemeriksa naskah.

Pemilik sering membaca dari ponsel, jadi laporan cukup beberapa kalimat dan draf dikirim sebagai berkas.

### 7. Terbitkan, Hanya Setelah Pemilik Setuju

Tambahkan tulisan ke `data/jurnal/tulisan.json` (bentuknya mengikuti tipe `Tulisan` di `features/jurnal/data.ts`; paragraf menjadi larik `isi`), jalankan pemeriksaan bagian 7 PEDOMAN dan `npm run build`, lalu commit. Push hanya bila pemilik memintanya. Tulisan yang dibuat pemilik lewat `/admin` tidak perlu disalin ke JSON.

## Bentuk Draf

Satu berkas Markdown per tulisan, `konten/draf/YYYY-MM-DD-<slug>.md`:

```markdown
---
judul: Judul dengan Kaidah Judul EYD
ringkasan: Satu atau dua kalimat lengkap, paling banyak 300 karakter.
jenis: Kilas Sejarah
rubrik: Sejarah
penulis: Redaksi Barelang.co
tanggal: 2026-12-10
slug: judul-pendek-tanpa-kata-sambung
gambar: /grafis/bagian/sejarah.webp
tautan_label: Nama Halaman Situs yang Relevan
tautan_href: /cerita/sejarah
---

Paragraf pertama.

Paragraf berikutnya, dipisah satu baris kosong.
```

- **Isian** mengikuti `SkemaJurnal` di `features/konten/skema.ts`: judul paling banyak 160 karakter, rubrik 40, ringkasan 300. `jenis` hanya untuk draf (pemeriksa memakainya untuk mengukur panjang) dan tidak ikut terbit. `tanggal` adalah rencana tanggal terbit; ganti bila terbitnya mundur.
- **Rubrik** satu kata atau frasa pendek tentang topiknya. Pakai nama yang sudah dipakai Jurnal dan Infografik (Sejarah, Penduduk, Geografi, Wisata) atau nama bagian situs (Cuaca, Transportasi, Makanan, Layanan Warga, Budaya, Kota), supaya satu topik tidak punya dua nama.
- **Gambar** wajib, karena halaman Jurnal menampilkannya di atas isi. Bawaannya ilustrasi bagian yang sesuai di `public/grafis/bagian/`. Ilustrasi khusus dibuat dengan Codex (`tools/grafis/codex/`) dalam gaya cat air yang sama, hanya bila pemilik meminta. Foto dari media lain, Google Maps, atau media sosial tidak dipakai.
- **Isi** hanya paragraf. Halaman Jurnal belum menampilkan subjudul, daftar berbutir, tabel, atau tautan di dalam teks, jadi tulisan panjang dipandu dengan kalimat pertama tiap paragraf, bukan subjudul.
- **Tautan** satu saja, ke halaman situs yang paling berguna untuk pembaca sesudah membaca (radar, jadwal feri, bab sejarah, direktori). Untuk Berita Data, pilih halaman yang angkanya sama persis (poster Infografik atau dataset), supaya pembaca bisa mencocokkan.

## Lembar Fakta

Berkas pendamping `konten/draf/YYYY-MM-DD-<slug>.fakta.md`, tidak pernah tampil di situs:

```markdown
| No | Klaim di naskah | Sumber | Diakses | Status |
|---|---|---|---|---|
| 1 | Hari jadi Batam 18 Desember 1829 | Perda Kota Batam No. 4 Tahun 2009, via research/15-sejarah-arsip.md | 2026-12-10 | terverifikasi |
| 2 | ... | ... | ... | belum: menunggu jawaban pemilik |
```

Status yang dipakai: `terverifikasi`, `hitungan redaksi: <rumus>` (persentase, selisih, rata-rata yang dihitung sendiri), `dua sumber berbeda` (tulis keduanya di naskah), `dari media lain` (nama media disebut di naskah), dan `belum: <alasan>`. Bahan yang sengaja dibuang dicatat di tabel kedua bernomor D1, D2, ... dengan status `tidak dipakai: <alasan>`, supaya ada jejaknya bila kelak ditanyakan.

Klaim berstatus belum tidak masuk naskah final. Pemilik boleh memutuskan memuat klaim yang belum terverifikasi hanya bila klaim itu tidak menuduh atau merugikan siapa pun, dan naskah menyebutnya terang sebagai belum terverifikasi. Klaim yang menuduh orang atau usaha selalu butuh konfirmasi sumber; persetujuan pemilik saja tidak cukup.

## Teknik Menulis

Bagian ini menyaring kebiasaan lima media nasional yang dipelajari (rinciannya di `references/pola-media.md`) dan menyesuaikannya dengan PEDOMAN situs.

### Judul

Judul dibaca lebih dulu daripada apa pun, sering tanpa konteks: di kartu beranda, di hasil pencarian, di pesan berantai. Jadi judul harus berdiri sendiri dan jujur tentang isinya.

- Panjang 50—65 karakter, kira-kira 6—10 kata. Media yang dipelajari hampir semuanya berada di rentang ini, dan judul sepanjang itu muat di kartu beranda tanpa terpotong.
- Isinya pelaku atau hal, ditambah apa yang terjadi atau temuannya. Angka masuk judul bila angka itulah beritanya.
- Dua bagian yang dipisah koma boleh: peristiwa, lalu dampak ("Banjir Rob di ⟨kelurahan⟩, ⟨jumlah⟩ Rumah Terendam").
- Judul tanya hanya untuk Penjelasan, dan jawabannya ada di teras.
- Kaidah judul PEDOMAN 2.3: kapital di awal setiap kata kecuali kata tugas.
- Tidak memakai kata pancingan (ternyata, begini, inilah, viral, heboh), tanda seru, atau janji yang tidak dipenuhi isi.

### Ringkasan

Ringkasan tampil di kartu dan menjadi deskripsi di mesin pencari. Tulis satu atau dua kalimat lengkap, paling banyak 300 karakter (lebih baik di bawah 160), yang menambah sesuatu di luar judul: dampak, angka kedua, atau alasan peduli. Jangan mengulang judul dan jangan diakhiri ajakan ("Simak ...").

### Teras

Teras menentukan apakah pembaca lanjut. Pembaca yang berhenti di paragraf pertama tetap harus mendapat inti beritanya.

- **Berita Singkat dan Berita Data:** satu atau dua kalimat, paling banyak sekitar 40 kata. Kalimat pertama berisi apa, siapa, kapan, di mana; kalimat kedua berisi angka atau dampak bagi warga.
- **Penjelasan:** jawaban singkat atas pertanyaannya.
- **Kilas Sejarah dan Feature:** boleh dibuka dengan adegan, orang, atau hal yang dikenal pembaca hari ini, asal inti tulisan muncul paling lambat di paragraf ketiga.
- Waktu ditulis hari dan tanggal ("Rabu, 9 Desember 2026"), bukan "kemarin" atau "hari ini", karena tulisan dibaca berhari-hari kemudian.
- Tidak perlu baris tempat seperti "BATAM —", karena semua tulisan memang tentang Batam.
- Jangan membuka dengan kutipan, pertanyaan retoris, nama lembaga yang panjang, atau "Pada hari ...".

### Tubuh

- Paragraf satu sampai tiga kalimat dan satu gagasan. Paragraf pendek nyaman dibaca di ponsel, tempat sebagian besar pembaca membuka situs.
- Berita disusun piramida terbalik: yang paling penting di atas, latar di bawah, sehingga tulisan tetap utuh bila dipotong dari bawah.
- Paragraf kedua atau ketiga menjawab kenapa ini penting bagi warga Batam. Tanpa paragraf itu, berita hanya pengumuman. Untuk statistik besar, artinya ditunjukkan dengan angka lain yang dekat dengan warga (penumpang feri, hunian hotel, harga), bukan dengan tebakan dampak.
- Karena Jurnal belum punya subjudul, tulisan di atas 500 kata memakai kalimat penanda di awal paragraf setiap kali bahasannya berpindah ("Soal biaya, ...", "Bagi penumpang feri, ...").
- Latar cukup satu paragraf. Bila Barelang.co sudah punya halaman atau tulisan tentang latar itu, arahkan tautan tulisan ke sana.
- Kata sambung seperti *adapun*, *sementara itu*, dan *di sisi lain* dipakai bila memang ada perpindahan, bukan untuk membuka setiap paragraf.

### Atribusi dan Kutipan

Pembaca berhak tahu dari mana setiap klaim datang, dan atribusi yang jelas melindungi situs bila klaim itu keliru.

- Parafrase dulu, lalu kutipan langsung di paragraf sendiri bila kalimat aslinya lebih kuat. Tulisan pendek cukup satu atau dua kutipan.
- Penyebutan pertama lengkap (nama, jabatan, lembaga), berikutnya nama pendek atau jabatan.
- Kata kerja atribusi bawaannya *kata*. *Menurut*, *ujar*, dan *jelas* untuk variasi. Kata yang menilai (mengeklaim, berdalih, mengaku) hanya bila memang tepat, karena kata itu ikut menghakimi.
- Di Jurnal, lembaga boleh disebut sebagai sumber keterangan atau pelaku ("kata Kepala Polsek ...", "menurut BPS ..."), seperti pengecualian PEDOMAN 2.9 untuk sejarah dan Rempang. Yang tetap dilarang: tautan ke situs pemerintah dan baris "Sumber:".
- Bedakan asalnya: "kata X kepada Barelang.co" hanya bila pemilik benar-benar mewawancarai; "dalam keterangan tertulis", "dalam rilis", "dalam unggahan di akun Instagram resminya"; "seperti dilaporkan Batam Pos".
- Klaim yang belum teruji diberi penjarak: "menurut X", "X menyebut", dan untuk dugaan pelanggaran, "diduga".
- Pihak yang disebut merugikan atau dirugikan dimintai tanggapan lewat pemilik. Bila belum menjawab, tulis terus terang: "⟨Pihak⟩ sudah dihubungi pada ⟨hari, tanggal⟩ dan belum menjawab sampai tulisan ini terbit." Kalimat ini hanya boleh ditulis bila pemilik memang sudah menghubunginya.
- Peraturan disebut jenis, nomor, tahun, dan pasalnya bila relevan.
- Sumber tanpa nama hanya dengan persetujuan pemilik, dan alasannya ditulis ("meminta namanya tidak ditulis karena ...").
- Tanpa baris "Sumber:" dan tanpa tautan ke situs pemerintah (PEDOMAN 2.9). Kredit data tetap ada di kalimat.

### Angka

Angka tanpa pembanding tidak berarti apa-apa bagi pembaca.

- Setiap angka penting ditemani pembanding: periode lalu, total, rata-rata, per penduduk, atau hal yang dikenal pembaca.
- Paling banyak tiga angka dalam satu paragraf; tahun dan tanggal tidak dihitung. Teras boleh membulatkan ("1,6 juta"), tubuh memakai angka persis ("1.613.202").
- Periode, wilayah, dan lembaga yang menghitung selalu disebut. Angka Kepri bukan angka Batam.
- Hitungan redaksi (persentase, selisih, rata-rata) disebut sebagai hitungan redaksi dan rumusnya dicatat di lembar fakta. Hitung ulang setiap angka turunan sebelum menyerahkan draf; media besar pun keliru di sini.
- Selisih dua persentase ditulis dalam poin persentase (dari 7,87% ke 7,25% berarti turun 0,62 poin persentase, bukan 0,62%). Kelipatan ditulis tepat (naik 459% berarti 5,6 kali, bukan lima kali). Periode yang dibandingkan harus setara.
- Angka cuaca dan lingkungan dibandingkan dengan ambang resmi yang dikenal: kategori hujan BMKG, kategori ISPU atau AQI, pedoman WHO.
- Satuan teknis ditulis lengkap pada penyebutan pertama, singkatannya dalam kurung. Bila membantu, ubah ke ukuran sehari-hari (liter per detik menjadi liter per hari).
- Dua sumber yang berbeda angka ditulis keduanya.
- Format mengikuti PEDOMAN 2.6: 1.613.202; 1,6 juta; 49%; Rp5.000; 6 km.

### Penutup

- Berita: status terakhir, langkah berikutnya beserta waktunya, atau hal penting yang belum diketahui.
- Penjelasan: ke mana bertanya atau apa yang bisa dilakukan pembaca.
- Kilas Sejarah dan Feature: kembali ke masa kini, atau ke adegan dan orang di pembuka.
- Jangan menutup dengan pesan moral, ajakan, pertanyaan retoris, ringkasan ulang, atau "Pada akhirnya ...".

## Bahasa

Ringkasan PEDOMAN bagian 2 yang paling sering dilanggar di tulisan panjang:
- Nada santai tetapi profesional. Kalimat tanpa sapaan lebih rapi; *kamu* dipakai sesekali, *Anda* tidak pernah.
- Satu gagasan per kalimat, sekitar 25 kata paling panjang. Kalimat aktif bila pelakunya jelas.
- Angka: titik untuk ribuan, koma untuk desimal; Rp5.000 tanpa spasi; pukul 09.40 WIB; 5 November 2026; 73%; 6 km. Angka satu atau dua kata ditulis dengan huruf kecuali ukuran, uang, waktu, dan rincian. Kalimat tidak diawali angka.
- Kata baku KBBI dan padanan Indonesia (PEDOMAN 2.8). Halaman Jurnal belum bisa menampilkan huruf miring, jadi utamakan padanan; kata daerah tanpa padanan (gonggong, pompong) ditulis tanpa tanda Markdown.
- Tidak ada tanda seru, emoji, huruf kapital untuk penekanan, bahasa gaul, kata promosi (*hidden gem*, *hits*, *wajib coba*), atau pola "bukan X, melainkan Y".
- Tidak ada baris "Sumber:" dan tidak ada tautan ke situs pemerintah. Atribusi ditulis di dalam kalimat.
- Petik ganda tipografis “…” untuk kutipan.
- Singkatan dan istilah teknis dijabarkan pada penyebutan pertama ("Badan Meteorologi, Klimatologi, dan Geofisika (BMKG)"), kecuali yang sudah sangat dikenal pembaca Batam (BP Batam, WIB).
- Angka dan nama ditulis sama di judul, ringkasan, dan isi. Media yang dipelajari sering menulis "11 Ribu" di judul dan 11.111 di isi, atau jumlah korban yang berbeda antarparagraf.

## Yang Tidak Dilakukan

- Mengarang fakta, kutipan, nama, angka, atau suasana yang tidak dilihat siapa pun. Deskripsi suasana di feature hanya dari pengamatan pemilik atau dokumen.
- Menulis ulang artikel media lain menjadi tulisan Barelang.co.
- Judul pancingan, judul tanya yang jawabannya disembunyikan, atau judul yang menjanjikan lebih dari isinya.
- Menerbitkan, commit, atau push tanpa persetujuan pemilik.
