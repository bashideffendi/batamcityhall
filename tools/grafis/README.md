# Skrip Grafis Riso

Skrip lama ini membuat grafis bergaya cetak Riso untuk Batam City Hall (pedoman 4.7). `node scripts/build-peta-hari-ini.mjs` membuat peta dasar dan lapisan garis pantai dari geometri BIG untuk Peta Hari Ini. Citra radar dimuat saat halaman dibuka.

## Kebutuhan

- Python 3.10 atau lebih baru dengan `numpy`, `Pillow` (dukungan WebP), dan `shapely`.
- `rsvg-convert` (paket `librsvg2-bin`).
- Batas kecamatan: `data/wilayah/kecamatan-kepri.geojson` dari repo.

## Menjalankan

```bash
# peta beranda desktop dan ponsel beserta lapisan garis di atas radar
node scripts/build-peta-hari-ini.mjs

# pratinjau grafis Riso lama di folder terpisah
python3 tools/grafis/riso.py grafis-riso-contoh data/wilayah/kecamatan-kepri.geojson all

# ilustrasi submenu cuaca, ilustrasi kepiting, contoh peta radar, peta detail
python3 tools/grafis/riso2.py public/grafis data/wilayah/kecamatan-kepri.geojson
```

`markers.py` hanya dipakai untuk contoh tampilan (posisi penanda dan klaster). Di situs, penanda dibuat MapLibre.

## Ilustrasi Makan

`hidangan.mjs` membuat 17 ilustrasi hidangan (`public/grafis/hidangan/`) dan 6 ilustrasi panduan (`public/grafis/panduan/`). Algoritmanya sama dengan `riso.py`, tetapi hanya perlu Node dan `sharp` dari `node_modules`, tanpa Python dan `rsvg-convert`. Hasilnya sama tiap dijalankan. Batas ukuran 200 KB per gambar.

```bash
# semua gambar
node tools/grafis/hidangan.mjs

# sebagian gambar, menurut id
node tools/grafis/hidangan.mjs bakso cafe

# lembar kontak dan versi 72 px per gambar
node tools/grafis/hidangan.mjs --kontak <folder>
```

## Cara Kerja

1. Setiap tinta digambar sebagai lapisan SVG hitam di atas transparan.
2. Lapisan dirender menjadi topeng alfa dengan `rsvg-convert` pada dua kali ukuran.
3. Setiap topeng digeser 1—1,5 px (salah register), diberi butiran halus dan ketidakrataan tinta.
4. Lapisan ditimpakan dengan *multiply* di atas kertas putih, lalu disimpan sebagai WebP.

## Aturan

- Tinta: biru `#0078BF`, merah `#F15060`, kuning `#FFB511`, hitam `#222226`. Paling banyak tiga tinta warna per gambar.
- Bentuk sederhana. Tidak menggambar orang, logo, lambang, atau bangunan yang dikenali sebagai lambang resmi.
- Grafis baru ditunjukkan ke pemilik sebelum dipakai.
- Ukuran berkas paling besar 450 KB.

## Ikon

`ikon.json` memuat glyph ikon garis (24 × 24), kelompok dan warna penanda peta, emoji untuk gaya B, dan kategori direktori. Ubah menjadi komponen di `components/map/icons.tsx`.

## Ilustrasi Komik Buatan Codex (30 Des 2026, yang dipakai sekarang)

Semua ikon, hidangan, dan ilustrasi tulisan bergaya komik editorial (PEDOMAN blok "Tampilan media dan rubrik" butir 17 dan 18). Uraian gayanya `codex/gaya-komik.txt` (ilustrasi tulisan), `codex/gaya-ikon.txt` (ikon), dan `codex/gaya-makanan.txt` (hidangan). Isi gambarnya di `codex/manifes-*.json`.

1. Buat gambarnya: `GAYA_FILE=tools/grafis/codex/gaya-ikon.txt node tools/grafis/codex/gambar-codex.mjs tools/grafis/codex/manifes-ikon.json <folder hasil> 4`. Ikon dan hidangan dibuat beberapa sekaligus dalam satu lembar supaya senada dan hemat kuota.
2. Potong lembarnya: `python tools/grafis/potong-ikon.py ikon <folder hasil>` atau `... hidangan <folder hasil>`. Hasilnya di `public/grafis/komik/`, `public/grafis/hidangan/`, dan `public/grafis/panduan/`.
3. Buat salinan kecil: `node scripts/buat-varian-gambar.mjs`. Skrip ini juga menulis ulang `public/kartu-pos/layar/`; kembalikan bila tidak sengaja berubah.
4. Naikkan `VERSI_ILUSTRASI` di `lib/ilustrasi.ts` supaya peramban tidak memakai gambar lama.

Ganti satu set sekaligus, jangan mencampur gaya lama dan baru.

## Gambar Kartu dan Ikon Buatan Codex (16 Nov 2026, sudah diganti)

Bagian ini catatan lama. Gambar cat airnya sudah dihapus dari `public/grafis/`, kecuali Kartu Pos.

Pemilik meminta gambar kartu dan ikon dirancang ulang dengan Codex, bergaya sketsa tinta dengan cat air, dan padu bila dilihat bersamaan (PEDOMAN blok "Peta cuaca, menu ponsel, dan gambar kartu, 16 Nov 2026" butir 8).

- `codex/manifes.json`: 61 gambar (nama, rasio, isi gambar). Nama berawalan folder tujuannya: `loket-*`, `sub-*`, `bagian-*`, `hidangan-*`, `panduan-*`, `cerita-nongsa`.
- `codex/gaya-sketsa.txt`: satu uraian gaya untuk semua gambar, supaya hasilnya satu keluarga.
- `codex/gambar-codex.mjs`: menjalankan Codex CLI per gambar. Gambar yang sudah ada dilewati, jadi aman diulang.

```bash
GAYA_FILE=tools/grafis/codex/gaya-sketsa.txt node tools/grafis/codex/gambar-codex.mjs tools/grafis/codex/manifes.json tools/grafis/codex/hasil 4
```

Hasil mentah PNG disimpan di luar repo. Set 61 grafis di `public/grafis/` diganti pada 2 Desember 2026. Simpan ilustrasi hidangan tanpa bingkai dan pertahankan latar transparan pada varian kecilnya. Pastikan kartu Radar Hujan dan Tinggi Gelombang memakai ukuran, bingkai, dan geometri Batam yang sama. Ambil bentuk pulau dari geometri proyek. Gunakan contoh citra asli untuk lapisan hujan. Kredit ilustrasi AI dan citra radar ada di Kolofon.

`ubin.py` (tidak dipakai lagi) memotong lembar ikon Codex (`codex/manifes-ubin.json`, gaya `codex/gaya-ubin.txt`) menjadi ubin berwarna untuk beranda (`public/grafis/ubin/`).
