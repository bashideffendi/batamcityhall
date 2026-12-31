// Tulisan contoh selama tulisan asli belum cukup. Ikut tayang sementara atas izin pemilik (30 Des 2026: "berita dummy
// gapapa sementara push aja dulu"). Semuanya karangan, tanpa nama orang, lembaga, atau kejadian nyata, dan bertanda Contoh
// di mana pun tampil. Tidak masuk sitemap dan RSS, dan halamannya ditutup dari mesin pencari. TULISAN_CONTOH=0 mematikannya,
// juga di Railway; tes e2e dijalankan dengan build itu. Hapus berkas ini bila tulisan asli sudah cukup.
import type { Tulisan } from "./data";

export const PAKAI_CONTOH = process.env.TULISAN_CONTOH === "1";

type Baris = [tanggal: string, rubrik: string, judul: string, sampul: string, ringkasan: string];

const BARIS: Baris[] = [
  ["2026-12-30", "Batam Arus Bawah", "Malam Panjang Penjaga Parkir di Deretan Ruko", "malam", "Dari pukul enam sore sampai toko terakhir menutup pintu, ada yang hafal semua kendaraan yang singgah."],
  ["2026-12-30", "Berita", "Jalur Alternatif Dibuka Selama Perbaikan Jalan", "jalan", "Kendaraan dialihkan selama dua minggu, dan rambu dipasang di tiga persimpangan."],
  ["2026-12-30", "Kuliner", "Semangkuk Mi Kuah yang Selalu Habis Sebelum Siang", "makan", "Warung kecil ini buka pukul enam pagi dan jarang bertahan sampai jam makan siang."],
  ["2026-12-29", "Ekonomi & Bisnis", "Lowongan Banyak, Kenapa Masih Susah Dapat Kerja?", "industri", "Pencari kerja bercerita soal syarat umur, pengalaman, dan antrean lamaran."],
  ["2026-12-29", "Musik & Film", "Band Garasi yang Merekam Lagu di Kamar Kos", "gitar", "Kasur berdiri jadi peredam suara, dan tetangga sudah hafal jadwal rekamannya."],
  ["2026-12-29", "Berita", "Antrean Pelabuhan Memanjang di Hari Pertama Libur", "pelabuhan", "Penumpang diminta datang lebih awal selama masa liburan sekolah."],
  ["2026-12-29", "Otomotif", "Bengkel Kecil yang Menghidupkan Mobil Tua", "bengkel", "Suku cadangnya dicari satu per satu, kadang sampai tiga bulan."],
  ["2026-12-28", "Berita", "Warga Pesisir Menanam Bakau di Tepi Kampung", "kampung", "Bibit ditanam bergiliran setiap air surut di akhir pekan."],
  ["2026-12-28", "Berita", "Genangan Surut Dua Jam Setelah Hujan Deras", "hujan", "Beberapa ruas jalan sempat pelan, lalu kembali normal menjelang malam."],
  ["2026-12-28", "Teknologi", "Pesan Galon Lewat Aplikasi Buatan Anak Sekolah", "gawai", "Berawal dari tugas kelas, sekarang dipakai satu kompleks perumahan."],
  ["2026-12-28", "Olahraga", "Tim Kampung yang Berlatih di Lapangan Sewaan", "bola", "Uang sewanya patungan, dan yang terlambat datang membayar air minum."],
  ["2026-12-28", "Seni & Budaya", "Latihan Tari di Halaman Rumah Panggung", "tari", "Setiap Rabu sore, halaman itu berubah jadi panggung kecil."],
  ["2026-12-27", "Batam Arus Bawah", "Nelayan yang Melaut Sepulang dari Pabrik", "laut", "Sif pagi di kawasan industri, malamnya kembali memegang jaring."],
  ["2026-12-27", "Kuliner", "Dapur Rumahan di Balik Ratusan Nasi Kotak", "dapur", "Pukul dua dini hari, wajan pertama sudah panas."],
  ["2026-12-27", "Otomotif", "Mobil Bekas: Lima Hal yang Dicek Sebelum Membeli", "mobil", "Mulai dari surat, mesin, sampai bekas karat di kolong."],
  ["2026-12-27", "Opini", "Trotoar Juga Milik Pejalan Kaki", "jalan", "Kota yang ramah dimulai dari jalan yang bisa dilalui tanpa turun ke aspal."],
  ["2026-12-26", "Berita", "Kelas Sore Dibuka untuk Pekerja Sif", "industri", "Pelajaran dimulai pukul lima sore dan diulang pada akhir pekan."],
  ["2026-12-26", "Berita", "Kucing Dermaga yang Hafal Jam Kapal Pertama", "pelabuhan", "Setiap pagi ia sudah duduk di tepi dermaga sebelum penumpang datang."],
  ["2026-12-26", "Ekonomi & Bisnis", "Cara Pekerja Pabrik Mengatur Gaji Bulanan", "laut", "Kos, kiriman ke kampung, dan tabungan dibagi pada hari yang sama."],
  ["2026-12-26", "Musik & Film", "Film Pendek yang Dibuat dengan Satu Ponsel", "tari", "Pemainnya teman sekantor, lampunya lampu belajar."],
  ["2026-12-25", "Opini", "Kota Pendatang, Rumah Siapa?", "pelabuhan", "Hampir semua orang di sini pernah ditanya asalnya dari mana."],
  ["2026-12-25", "Olahraga", "Komunitas Lari yang Mulai Pukul Lima Pagi", "bola", "Yang penting bukan catatan waktunya, tetapi sarapan sesudahnya."],
  ["2026-12-25", "Teknologi", "Internet di Pulau Kecil, Menyala Setelah Magrib", "gawai", "Anak-anak mengunduh tugas sekaligus, sebelum genset dimatikan."],
  ["2026-12-24", "Seni & Budaya", "Panggung Kecil untuk Pertunjukan Pertama", "tari", "Kursinya hanya empat puluh, tetapi hampir selalu penuh."],
  ["2026-12-24", "Opini", "Pasar Pagi Tidak Perlu Dibuat Seperti Mal", "makan", "Yang dibutuhkan pembeli adalah lantai kering dan harga yang jelas."],
  ["2026-12-23", "Batam Arus Bawah", "Orang-Orang di Dermaga Sebelum Kapal Pertama", "malam", "Porter, penjual kopi, dan penjemput sudah menunggu sejak gelap."],
  ["2026-12-23", "Kuliner", "Kopi Pagi dan Obrolan Meja Sebelah", "dapur", "Di kedai lama, berita hari itu selalu datang lebih dulu dari korannya."],
  ["2026-12-22", "Opini", "Belajar Sabar dari Antrean Feri", "industri", "Menunggu ternyata bagian dari perjalanan, asal jadwalnya jelas."],
];

const ISI = [
  "Ini tulisan contoh. Isinya karangan, dibuat supaya susunan halaman, ukuran huruf, dan jarak antarbagian bisa dilihat sebelum tulisan yang sebenarnya masuk.",
  "Paragraf biasa di situs ini berisi tiga sampai empat kalimat. Kalimat pertama menyebut hal yang paling penting. Kalimat berikutnya menambah siapa, kapan, dan di mana. Bila ada angka, sumbernya ditulis di kalimat yang sama.",
  "Tulisan yang asli akan dibuat redaksi dari dashboard, lengkap dengan foto atau ilustrasi, keterangan gambar, dan daftar rujukan. Begitu tulisan asli cukup banyak, semua contoh ini dihapus.",
];

export const TULISAN_CONTOH: Tulisan[] = BARIS.map(([tanggal, rubrik, judul, sampul, ringkasan]) => ({
  slug: `contoh-${judul
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`,
  judul,
  penulis: "Penulis Contoh",
  tanggal,
  rubrik,
  ringkasan,
  gambar: `/grafis/sampul-komik/${sampul}.webp`,
  ketGambar: "Gambar contoh.",
  isi: ISI,
  contoh: true,
}));
