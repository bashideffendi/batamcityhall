// Infografik di repo: poster jadi di public/grafis/infografik, dibuat dari tulisan yang sudah diperiksa. Infografik
// unggahan dashboard digabung lewat features/konten/baca.ts.

import type { Topik } from "@/features/jurnal/rubrik";

export type Infografik = {
  slug: string;
  judul: string;
  ringkasan: string;
  /** Salah satu TOPIK di features/jurnal/rubrik.ts. */
  topik: Topik;
  /** YYYY-MM-DD */
  tanggal: string;
  /** Waktu tayang lengkap dengan zona, hanya untuk yang dijadwalkan. Lihat lib/jadwal-repo.ts. */
  waktu?: string;
  penulis: string;
  /** `deskripsi` adalah isi infografik dalam teks, untuk pembaca layar. */
  gambar: {
    src: string;
    w: number;
    h: number;
    deskripsi: string;
  };
  /** Asal data. */
  sumber?: string;
  /** Halaman tempat datanya lengkap. */
  terkait?: { href: string; teks: string };
};

const REDAKSI = "Redaksi Barelang.co";
/** Semua infografik di repo berukuran sama, 9:16, supaya deretannya rapi dan pas di Story (pemilik, 30 Des 2026). */
const SERAGAM = { w: 1080, h: 1920 };

/** Semua infografik di repo, termasuk yang belum waktunya tayang. Halaman memakai features/konten/baca.ts. */
export const INFOGRAFIK_REPO: Infografik[] = [
  {
    slug: "urutan-memasak-asam-pedas-ikan",
    judul: "Urutan Memasak Asam Pedas Ikan",
    ringkasan: "Kuah merah tanpa santan ini memakai 600 gram ikan laut, cukup untuk empat porsi.",
    topik: "Makanan",
    tanggal: "2027-01-02",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/asam-pedas.webp",
      ...SERAGAM,
      deskripsi: `Cabai kering: rendam 10 menit, lalu haluskan bersama bumbu.
Bumbu: tumis sampai baunya tidak lagi menyengat.
Air dan asam: didihkan, lalu cicipi kuahnya.
Ikan: masak 8–10 menit tanpa diaduk.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "SMarisa, Cookpad, 2024; Erika Susilawaty, 2023; umi anfara, 2020",
  },
  {
    slug: "tahanan-jepang-kembali-ke-rempang",
    judul: "Tahanan Jepang yang Kembali ke Rempang",
    ringkasan: "Tentara Jepang yang kelaparan di Rempang, pulau di selatan Batam, pada 1945 datang lagi puluhan tahun kemudian sebagai tamu.",
    topik: "Kota",
    tanggal: "2027-02-04",
    waktu: "2027-02-04T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/rindu-nasi.webp",
      ...SERAGAM,
      deskripsi: `Oktober 1945: Tentara Jepang yang kalah perang mulai mendarat.
Desember 1945: Ransum kaleng Inggris mulai dibagikan.
April sampai Juli 1946: Mereka dipulangkan dengan kapal.
1981: Bekas tahanan mendirikan tugu di Sembulang, kampung di Rempang.
Pertengahan 1990-an: Kunjungan berhenti karena para tamu semakin tua.

Lebih dari 150 orang meninggal dalam tahanan di Rempang dan Pulau Galang di sebelahnya.`,
    },
    sumber: "Ogihara-Schuck dan Gaspar, majalah Perpustakaan Nasional Singapura, 2026",
  },
  {
    slug: "sumpah-orang-sabimba",
    judul: "Sumpah Orang Sabimba di Hutan Batam",
    ringkasan: "Menurut cerita mereka, tiga pantangan ini lahir setelah perompak tujuh kali menghancurkan kampungnya.",
    topik: "Budaya",
    tanggal: "2027-02-02",
    waktu: "2027-02-02T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/orang-sabimba.webp",
      ...SERAGAM,
      deskripsi: `Leluhurnya: orang Bugis yang kapalnya karam di pantai Batam.
Pantangan pertama: berladang.
Pantangan kedua: tinggal menetap.
Pantangan ketiga: makan ayam, karena kokoknya membuka tempat mereka.
Awal abad ke-20: sisanya di Teluk Senimba, Batam barat, sudah berladang lagi.

Cerita turun-temurun ini dicatat J.R. Logan pada 1847.`,
    },
    sumber: "J.R. Logan, 1847; C. Boden Kloss, 1908",
  },
  {
    slug: "ketika-batam-masih-satu-kecamatan",
    judul: "Ketika Batam Masih Satu Kecamatan",
    ringkasan: "Kantor camatnya berdiri di sebuah bukit di Belakang Padang, pulau kecil di sebelah barat Batam.",
    topik: "Kota",
    tanggal: "2027-01-31",
    waktu: "2027-01-31T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/camat-belakang-padang.webp",
      ...SERAGAM,
      deskripsi: `Akhir 1950-an sampai 1983: satu Kecamatan Batam, berpusat di Belakang Padang.
7 Desember 1983: kecamatan itu dihapus, Kotamadya Batam dibentuk.
Batam Barat: kecamatan baru, berpusat di Sekupang.
Batam Timur: kecamatan baru, berpusat di Lubuk Baja.
Belakang Padang: tetap pusat kecamatan, dengan satu kelurahan dan empat desa.

Rempang dan Galang, dua pulau di selatan Batam, tidak termasuk.`,
    },
    sumber: "Peraturan Pemerintah Nomor 34 Tahun 1983; Disbudpar Batam, 2020",
  },
  {
    slug: "dari-perahu-ke-rumah-di-tanjung-gundap",
    judul: "Dari Perahu ke Rumah di Tanjung Gundap",
    ringkasan: "Sejumlah keluarga Suku Laut pindah ke pesisir Sagulung, Batam, untuk mengurus dapur arang.",
    topik: "Budaya",
    tanggal: "2027-01-29",
    waktu: "2027-01-29T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/tanjung-gundap.webp",
      ...SERAGAM,
      deskripsi: `Sebelum 1982: Tinggal di Pulau Tumba, tidur di kajang.
1982: Toke, atau juragan, di Pulau Buluh meminta mereka pindah.
Sebulan sekali: Toke mengambil arang, membawa beras, kopi, dan gula.
1998: Sudah ada anak yang tamat sekolah dasar.
2012: Rata-rata melaut sehari atau semalam.

Kajang adalah perahu beratap tempat tinggal satu keluarga.`,
    },
    sumber: "Desma Yulia, jurnal Historia Universitas Riau Kepulauan, 2016",
  },
  {
    slug: "satu-peleton-mengurus-jamban-rempang",
    judul: "Satu Peleton Mengurus Jamban Rempang, 1946",
    ringkasan: "Di Rempang, pulau di selatan Batam, tentara Jepang yang kalah perang menggali dan menimbun lubangnya sambil menunggu kapal pulang.",
    topik: "Kota",
    tanggal: "2027-01-27",
    waktu: "2027-01-27T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/jamban-rempang.webp",
      ...SERAGAM,
      deskripsi: `Sedalam dada: kira-kira dalam lubangnya.
5–6 meter: kira-kira panjangnya.
Papan peti ransum: penutupnya, lengkap dengan tutup geser.
Setelah penuh: ditimbun, lalu lubang baru digali.

Ukurannya taksiran pemimpin peleton itu, yang diwawancarai 13 kali lewat telepon.`,
    },
    sumber: "Yusuke Watanabe, Japan Oral History Review 12, 2016",
  },
  {
    slug: "kartu-pos-batam-singgah-di-singapura",
    judul: "Kartu Pos Batam Singgah Dulu di Singapura",
    ringkasan: "Pada Juli 1901 Nyonya Meijer menanyakan paketnya ke Batavia, sekarang Jakarta.",
    topik: "Kota",
    tanggal: "2027-01-25",
    waktu: "2027-01-25T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/kartu-pos-1901.webp",
      ...SERAGAM,
      deskripsi: `20 Juli 1901: Kartunya dicap BATAM.
Hari yang sama: Dicap agen pos di Singapura.
25 Juli 1901: Tampaknya dicap di Batavia.
2007: Perkumpulan filateli menulis tentang cap BATAM itu.

Tanggal cap Batavia agak samar. Nasib paketnya tidak diketahui.`,
    },
    sumber: "Studiegroep Zuid-West Pacific, Januari 2007",
  },
  {
    slug: "dari-tongkol-kukus-menjadi-luti-gendang",
    judul: "Dari Tongkol Kukus Menjadi Luti Gendang",
    ringkasan: "Roti goreng isi abon tongkol ini selesai dalam sekitar 2 jam 40 menit, untuk 18 buah.",
    topik: "Makanan",
    tanggal: "2027-01-24",
    waktu: "2027-01-24T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/resep-luti-gendang.webp",
      ...SERAGAM,
      deskripsi: `10–15 menit: kukus tongkol, lalu tumbuk kasar.
20 menit: masak dengan bumbu dan santan sampai kering.
10 menit: uleni adonan tepung, telur, dan santan.
45–60 menit: diamkan sampai mengembang.
20–30 menit: isi, bentuk lonjong, diamkan lagi.
5 menit: goreng di api kecil.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "Siti Umi Hani, situs Palmia; Diah Didi's Kitchen, 2017",
  },
  {
    slug: "beras-90-kati-ditulis-100-kati",
    judul: "Beras 90 Kati Ditulis 100 Kati",
    ringkasan: "Pekebun gambir dan lada berutang beras kepada pemodal, menurut laporan kontrolir Belanda yang terbit pada 1882.",
    topik: "Ekonomi",
    tanggal: "2027-01-23",
    waktu: "2027-01-23T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/utang-gambir.webp",
      ...SERAGAM,
      deskripsi: `90 kati: yang diterima pekebun.
100 kati: yang ditulis di buku utang.
2,5 dolar: harga beras sepikul.
3 sampai 4 dolar: harga yang ditulis di buku utang.

Sepikul sama dengan 100 kati, sekitar 60 kilogram. Gambir tanaman penghasil bahan penyamak kulit.`,
    },
    sumber: "J.G. Schot, De Indische Gids, 1882, terjemahan Bintoro Suryo",
  },
  {
    slug: "urutan-memasak-kuah-lakse",
    judul: "Urutan Memasak Kuah Lakse",
    ringkasan: "Kuah kari ikan ini disiramkan ke 500 gram mi sagu basah, cukup untuk empat porsi.",
    topik: "Makanan",
    tanggal: "2027-01-21",
    waktu: "2027-01-21T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/lakse-kuah.webp",
      ...SERAGAM,
      deskripsi: `Bumbu halus: tumis dengan daun salam dan daun jeruk.
Santan encer: 300 ml, masuk bersama ikan, lalu didihkan.
Santan kental: 300 ml, api kecil, diaduk terus.
Mi sagu: direbus 3–5 menit, digulung segenggam.
Pelengkap: irisan timun dan sambal.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "SMarisa, Cookpad, 2020; Rindi Antika, 2023; Melani Lusiana, 2026",
  },
  {
    slug: "umur-pendek-uang-kr",
    judul: "Umur Pendek Uang KR di Kepulauan Riau",
    ringkasan: "Uang khusus ini dibuat senilai dolar supaya warga Kepulauan Riau berhenti memakai dolar.",
    topik: "Ekonomi",
    tanggal: "2027-01-20",
    waktu: "2027-01-20T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/uang-kr.webp",
      ...SERAGAM,
      deskripsi: `21 September 1963: Presiden Sukarno memerintahkan pemakaian dolar dihentikan.
15 Oktober 1963: Uang KR mulai berlaku, satu KR senilai satu dolar.
1 Juli 1964: Uang KR mulai diganti rupiah biasa.
Delapan setengah bulan: umur uang KR sampai mulai diganti.
Awal 1990-an: Dolar Singapura masih beredar di pulau-pulau jauh.`,
    },
    sumber: "Peraturan Presiden 21/1963; Penetapan Presiden 3/1964; kenangan warga",
  },
  {
    slug: "pabrik-bata-batam-raja-ali-kelana",
    judul: "Pabrik Bata BATAM Dibesarkan Raja Ali Kelana",
    ringkasan: "Ong Sam Leong, pengusaha Singapura, lama disebut pemilik pabriknya. Yang membesarkannya Raja Ali Kelana, bangsawan Melayu.",
    topik: "Kota",
    tanggal: "2027-01-18",
    waktu: "2027-01-18T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/bata-batam.webp",
      ...SERAGAM,
      deskripsi: `1896: Pendirinya gagal, Raja Ali Kelana membeli pabriknya.
1898–1901: Menurut penelusuran, Ong Sam Leong menjadi mitranya.
1910: Pabrik beralih ke Sam Bee Brick Works.
1912: Ong menjadi salah satu agen penjual batanya.
2018: Cap BATAM dicatat di bata makam Ong, Singapura.
2021: Di Tanjung Uncang, Batam, tersisa satu cerobong.

Kapan pabriknya tutup belum diketahui.`,
    },
    sumber: "Rojak Librarian, 2018; Aswandi Syahri, 2021; dinas kebudayaan Batam, 2021",
  },
  {
    slug: "urutan-masuk-panci-untuk-lendot",
    judul: "Urutan Masuk Panci untuk Semangkuk Lendot",
    ringkasan: "Kuah siput dan udang ini dikentalkan dengan larutan sagu, yang dituang paling akhir.",
    topik: "Makanan",
    tanggal: "2027-01-17",
    waktu: "2027-01-17T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/lendot.webp",
      ...SERAGAM,
      deskripsi: `Bumbu halus: direbus sekitar 5 menit dalam 1 liter air.
Siput: sekitar 10 menit, sampai matang ke dalam.
Kangkung dan pakis: sampai mulai layu.
Udang: sekitar 3 menit.
Larutan sagu: sambil diaduk, sampai kentalnya pas.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "“Lendot Kudapan Khas Melayu Kepri”, 2024; Ruzi Wiranata, 2024",
  },
  {
    slug: "pulau-nipa-yang-nyaris-hilang",
    judul: "Pulau Nipa yang Nyaris Hilang",
    ringkasan: "Pulau kecil Batam di perbatasan dengan Singapura ini digerus ombak, dan pengerukan pasir diduga ikut mempercepatnya.",
    topik: "Lingkungan",
    tanggal: "2027-01-16",
    waktu: "2027-01-16T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/pulau-nipa.webp",
      ...SERAGAM,
      deskripsi: `Saat surut: luasnya 60 hektare, sebelum ditimbun.
Saat pasang: tinggal 0,62 hektare.
Februari 2003: Ekspor pasir laut dihentikan sementara.
Oktober 2004: Penimbunan dimulai.
Mei 2005: Baru tiga dari 42 hektare yang jadi.
2008: Penimbunan selesai.
2012: Luasnya tercatat 49,97 hektare.

Catatan 2012 tidak menyebut keadaan pasang atau surut.`,
    },
    sumber: "laporan pemerintah, dikutip 2009; catatan Hendra Jailani; Kementerian Pertahanan, 2012",
  },
  {
    slug: "arisan-pekerja-sambu-ke-singapura",
    judul: "Pekerja Sambu Arisan demi Pelesir ke Singapura",
    ringkasan: "Pada 1929 pekerja pribumi di pulau minyak di sebelah barat Batam ini mengumpulkan uang bersama untuk pergi bersenang-senang.",
    topik: "Kota",
    tanggal: "2027-01-14",
    waktu: "2027-01-14T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/arisan-sambu.webp",
      ...SERAGAM,
      deskripsi: `5–6 orang: membentuk satu kelompok.
±1 dolar: disetor tiap orang setiap minggu.
Sebulan sekali: mengundi siapa yang berangkat.
1 jam: naik kapal uap kecil ke Singapura.
Sesudah berangkat: tetap menyetor sampai semua kebagian.`,
    },
    sumber: "Ons Zeewezen, Maret 1929, terjemahan Bintoro Suryo",
  },
  {
    slug: "kontrolir-batam-tinggal-di-pulau-bojan",
    judul: "Kontrolir Batam Dulu Tinggal di Pulau Bojan",
    ringkasan: "Dari pulau kecil di barat daya Batam ini kontrolir, pejabat Belanda, mengawasi Kepulauan Batam pada awal abad ke-20.",
    topik: "Kota",
    tanggal: "2027-01-13",
    waktu: "2027-01-13T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/kontrolir-bojan.webp",
      ...SERAGAM,
      deskripsi: `12½ menit: waktu untuk mengelilingi pulaunya.
±200 pulau: wilayah yang diawasinya.
12 prajurit: bawahannya di sana.
Setiap hari: air minum didatangkan dengan perahu.
Setiap bulan: mendatangi kebun gambir untuk menagih pajak.
1 jam: naik kapal uap ke Singapura.

Pulau Bojan sekarang ditulis Pulau Boyan.`,
    },
    sumber: "kenangan L.M.F. Plate, 1919, terjemahan Bintoro Suryo",
  },
  {
    slug: "cara-membungkus-otak-otak-tanjungpinang",
    judul: "Cara Membungkus Otak-Otak Tanjungpinang",
    ringkasan: "Otak-otak itu adonan ikan yang dibakar dalam daun kelapa. Dari 300 gram ikan dan 150 gram cumi, jadinya sekitar 28 bungkus.",
    topik: "Makanan",
    tanggal: "2027-01-12",
    waktu: "2027-01-12T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/otak-otak.webp",
      ...SERAGAM,
      deskripsi: `Ratakan: 1 sdm adonan di potongan daun kelapa 20 cm.
Tutup: dengan potongan daun lain.
Semat: kedua ujungnya dengan lidi.
Bakar: 8–12 menit di api sedang, sambil dibalik.
Periksa: belah satu, tengahnya harus sudah padat.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "Endang Indriani, Just Try dan Taste, 2011; SMarisa, Cookpad, 2023",
  },
  {
    slug: "pasar-jodoh-dari-warung-rawa-ke-toko",
    judul: "Pasar Jodoh, dari Warung Rawa ke Toko",
    ringkasan: "Pasar di pantai utara Batam ini baru pindah ke darat sesudah dua kali terbakar.",
    topik: "Kota",
    tanggal: "2027-01-11",
    waktu: "2027-01-11T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/pasar-jodoh.webp",
      ...SERAGAM,
      deskripsi: `1971: warung kopi dan warung makan dibuka di atas rawa.
1978: Batu Ampar dikembangkan, warga dibujuk pindah, sebagian menolak.
Sekitar 1981: terbakar, lalu pasar baru dibangun di sampingnya.
Sekitar 1983: terbakar lagi, kegiatan pasar beralih ke Nagoya di dekatnya.
Sesudah itu: deretan toko Tanjung Pantun dibangun di darat.

Tahun kebakarannya berbeda-beda di sumber yang kami baca.`,
    },
    sumber: "Loka, Hutagaol, dan Arnesih, jurnal Historia, 2024",
  },
  {
    slug: "cara-muara-asin-menjadi-waduk-duriangkang",
    judul: "Cara Muara Asin Menjadi Waduk Duriangkang",
    ringkasan: "Air laut di muara di tenggara Batam ini dikeluarkan sedikit demi sedikit.",
    topik: "Lingkungan",
    tanggal: "2027-01-10",
    waktu: "2027-01-10T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/waduk-duriangkang.webp",
      ...SERAGAM,
      deskripsi: `1. Ditutup: tanggul memisahkan muara dari laut.
2. Dibuang: saat surut, air payau mengalir keluar lewat saluran bawah.
3. Ditahan: saat pasang, tekanan air laut menutup katupnya.
4. Diisi: hujan menambah air tawar.
Sekitar tiga tahun: lama mengisi waduk dan menurunkan kadar garamnya.

Warga kampung di sana dipindahkan, dan sekitar 785 hektare hutan bakau tergenang.`,
    },
    sumber: "Hariyadi dan Mawardi, Jurnal Teknologi Lingkungan, 2006",
  },
  {
    slug: "lima-bahan-bingka-ubi-kayu",
    judul: "Lima Bahan Bingka Ubi Kayu",
    ringkasan: "Bingka itu kue panggang dari ubi kayu parut dan santan. Panggang sekitar satu jam pada suhu 200°C, lalu dinginkan paling sedikit tiga jam sebelum dipotong.",
    topik: "Makanan",
    tanggal: "2027-01-09",
    waktu: "2027-01-09T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/bingka-ubi-kayu.webp",
      ...SERAGAM,
      deskripsi: `Ubi kayu manis: 1 kg, diparut dan diperas.
Santan pekat: 450 ml.
Gula pasir: 200 g.
Garam: ½ sdt.
Margarin cair: 1 sdm, boleh tidak dipakai.

Jangan memakai ubi kayu pahit. Resep ini belum kami coba di dapur.`,
    },
    sumber: "Huda Ahsin, 2012, mengutip buku Rohani Jelani; resep Kak Ann, 2015",
  },
  {
    slug: "sehari-ika-di-batamindo",
    judul: "Sehari Ika di Batamindo, 2009",
    ringkasan: "Batamindo kawasan industri di Batam. Seorang buruhnya, disebut Ika, menceritakan sif paginya.",
    topik: "Kota",
    tanggal: "2027-01-08",
    waktu: "2027-01-08T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/ika-batamindo.webp",
      ...SERAGAM,
      deskripsi: `06.30: bangun, berbagi empat kamar mandi dengan 15 perempuan lain.
07.30: paling lambat sudah di gerbang pabrik.
08.30: mulai merakit.
12.00: istirahat makan 45 menit.
17.30: selesai bekerja.
20.30: selesai, kalau ada lembur.`,
    },
    sumber: "Siti Nuraidah bt. Abdul Rahman, tesis National University of Singapore, 2009",
  },
  {
    slug: "satu-mi-tarempa-tiga-cara-menyajikannya",
    judul: "Satu Mi Tarempa, Tiga Cara Menyajikannya",
    ringkasan: "Mi dari Tarempa, Kepulauan Anambas, ini bahannya sama untuk dua porsi. Yang berubah hanya jumlah kaldu tongkolnya.",
    topik: "Makanan",
    tanggal: "2027-01-07",
    waktu: "2027-01-07T09:00:00+07:00",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/mi-tarempa.webp",
      ...SERAGAM,
      deskripsi: `Bahan utama: 150 g mi pipih, 200 g tongkol, dan 2 telur.
Basah: 500 ml kaldu, angkat selagi kuahnya banyak.
Lembap: 300 ml kaldu, masak sampai kuahnya tinggal sedikit.
Kering: tanpa kaldu, mi matang diaduk dengan sausnya.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "Izam Lisa, 2025; Febi Anindya Kirana, 2021; Andri77, 2017",
  },
  {
    slug: "dari-adonan-encer-menjadi-roti-kirai",
    judul: "Dari Adonan Encer Menjadi Roti Kirai",
    ringkasan: "Roti berbentuk jaring ini dibuat dari 150 gram tepung terigu, 2 telur, dan 300 ml santan.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/roti-kirai.webp",
      ...SERAGAM,
      deskripsi: `Aduk: sampai licin, lalu saring.
Diamkan: 30 menit.
Panaskan wajan: siap bila tetesan adonan langsung memadat.
Kucurkan: melingkar sampai membentuk jaring.
Lipat: setelah permukaannya kering dan agak kekuningan.

Takaran lengkapnya di artikel. Resep ini belum kami coba di dapur.`,
    },
    sumber: "Raja Widiyaningsih, 29 September 2026; blog Namakucella, 2017",
  },
  {
    slug: "siapa-yang-tinggal-di-rempang-sebelum-kamp-tahanan",
    judul: "Jejak Orang di Rempang yang Disebut Kosong",
    ringkasan: "Tentara Jepang yang ditahan di sana pada 1945–1946 mencatat tanda bahwa pulau itu pernah ditinggali.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/mangga-rempang.webp",
      ...SERAGAM,
      deskripsi: `Gubuk: berdiri di bekas kebun karet tempat Nagasaki tidur.
Rumah telantar: menurut Nagasaki, bekas kediaman orang Tionghoa.
Kelapa dan mangga: kalau dipetik, semua batal dipulangkan.
Tempat sembahyang: dicatat Tatsuo Yamamoto, perwira staf.
Hiasan Imlek: masih menempel di gubuk.

Menurut BiblioAsia, warganya dipindahkan. Tiga warga Sembulang mengingat kampung mereka dulu kosong.`,
    },
    sumber: "kenangan Nagasaki, 2008; BiblioAsia, 2026; jurnal Dimensi, 2023",
  },
  {
    slug: "gonggong-lumpur-dan-gonggong-pasir",
    judul: "Empat Gonggong Batam yang Dites DNA",
    ringkasan: "Nelayan membedakan gonggong lumpur dan gonggong pasir, lalu peneliti memeriksa apakah spesiesnya juga berbeda.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/gonggong.webp",
      ...SERAGAM,
      deskripsi: `Lumpur: dua ekor, dari perairan Pulau Temoyong dan Jaloh.
Pasir: dua ekor, dari perairan Pulau Sembur dan Panjang.
Bogor: DNA-nya diolah di laboratorium.
Malaysia: DNA-nya dibaca.
2023, hasilnya terbit: keempatnya disimpulkan satu spesies.

Yang dibaca satu gen dari empat ekor, belum mewakili semua gonggong.`,
    },
    sumber: "Ramses dan kawan-kawan, AACL Bioflux, 2023",
  },
  {
    slug: "dua-hewan-batam-di-katalog-museum-washington",
    judul: "Dua Hewan Senimba yang Sampai ke Washington",
    ringkasan: "C. Boden Kloss mendapat keduanya di Batam, lalu Marcus Ward Lyon di Washington memberi mereka nama.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/tikus-senimba.webp",
      ...SERAGAM,
      deskripsi: `15 September 1905: Kloss mendapat sepasang tupai tanah.
27 Maret 1906: Sebutir kelapa menembus atap dan mendarat di bantalnya.
30 Maret 1906: Kloss mendapat seekor tikus berduri.
Januari 1907: Lyon menamai tikusnya Mus batamanus.
Sekarang: Tikus itu masuk jenis Crunomys whiteheadi.

Nama sekarang menurut Mammal Diversity Database.`,
    },
    sumber: "Kloss, 1908; Lyon, 1907; Mammal Diversity Database",
  },
  {
    slug: "barang-buatan-tahanan-jepang-di-rempang",
    judul: "Enam Puluh Kilogram Kecap dari Rempang",
    ringkasan: "Tentara Jepang yang ditahan di Rempang pada 1945–1946 membuat kecap dari bahan ini.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/kecap-rempang.webp",
      ...SERAGAM,
      deskripsi: `9 kg: garam, hasil merebus air laut.
3 kg: labu.
3 kg: jagung.
3 kg: kedelai, bisa diganti tapioka atau labu.
0,5 kg: isi perut ikan.

Takaran airnya tidak disebut. Ampasnya dimakan sebagai miso.`,
    },
    sumber: "buku Aratsuchi (1977), diringkas Toy Film Museum, Kyoto; kenangan Yoshiharu Mori, 1996",
  },
  {
    slug: "tiga-kano-ke-pelabuhan-singapura-1943",
    judul: "Tiga Kano ke Pelabuhan Singapura, 1943",
    ringkasan: "Enam penyusup Sekutu menyerang kapal Jepang sesudah mengintai dari pulau di dekat Sekupang.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/tiga-kano.webp",
      ...SERAGAM,
      deskripsi: `18 September: Turun dari kapal Krait di Pulau Panjang.
22 September: Tiba di Pulau Dongas dan mengintai pelabuhan.
24 September: Serangan pertama batal karena arus.
25 September: Pindah ke Pulau Subar.
26 September: Menempelkan ranjau pada tujuh kapal.
27 September: Ranjau mulai meledak pukul 05.15.

Jepang menuduh tahanan sipil Changi; 57 orang disiksa, 15 di antaranya meninggal.`,
    },
    sumber: "BiblioAsia, 2022; Museum Maritim Nasional Australia; Peter Cundall, 2012",
  },
  {
    slug: "takukon-buku-haiku-dari-kamp-rempang",
    judul: "Buku Haiku Bersampul Kotak Ransum",
    ringkasan: "Pada 1946 para perwira Jepang yang ditahan di Rempang belajar menulis haiku, sajak pendek Jepang.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/klub-haiku.webp",
      ...SERAGAM,
      deskripsi: `361: haiku dari sepuluh pertemuan.
13 × 17 cm: ukurannya, setebal setengah sentimeter.
Sampul: kotak bekas ransum Amerika.
Halaman: balik kertas surat tentara.
Judul: Takukon, artinya jiwa pembuka lahan.
Penyalin: Matsumoto, juru tulis kompi.`,
    },
    sumber: "kenangan Tetchan (nama samaran), forum Mellow Club, 2004",
  },
  {
    slug: "setahun-lebih-di-kamp-galang",
    judul: "Setahun Lebih di Kamp Galang",
    ringkasan: "Sambil menunggu pindah ke Amerika Serikat, pengungsi Vietnam Nguyen Duy-An mengasuh anak-anak yang tiba tanpa keluarga.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/kakak-galang.webp",
      ...SERAGAM,
      deskripsi: `Juni 1983: Tiba bersama lebih dari 300 pengungsi lain.
Juli 1983: Pindah ke pusat penampungan hampir 200 anak.
September 1983: Mengajar bahasa Inggris untuk lebih dari 30 murid.
November 1983: Menerima surat pertama dari ibunya.
Jelang Imlek 1984: Diterima delegasi Amerika Serikat.
28 Juli 1984: Jadwal berangkat ke Pennsylvania.`,
    },
    sumber: "kenangan Nguyen Duy-An, situs monumen orang perahu Vietnam, Adelaide, 2020",
  },
  {
    slug: "sehari-makan-di-kamp-tahanan-rempang",
    judul: "Sehari Makan di Kamp Tahanan Rempang",
    ringkasan: "Sebelum ransum kaleng datang pada Desember 1945, satu orang di pasukan Tetchan mendapat beras sebanyak ini.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/pelabuhan-harta.webp",
      ...SERAGAM,
      deskripsi: `280 g: jatah sehari.
±220 g: yang sampai.
70 g: pagi, menjadi bubur.
60 g: siang, hanya air tajinnya.
90 g: malam, menjadi nasi.
Campuran nasi: pakis, pucuk daun, kadal, kalajengking, lipan.

Tetchan nama samaran seorang perwira Jepang yang ditahan di sana.`,
    },
    sumber: "kenangan Tetchan, forum Mellow Club, 2004",
  },
  {
    slug: "riwayat-karel-dari-pulau-sambu-ke-belanda",
    judul: "Riwayat Karel, dari Sambu ke Belanda",
    ringkasan: "Karel Beukema toe Water, insinyur minyak yang pernah ditempatkan di Pulau Sambu, menjadi agen rahasia Inggris.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/insinyur-sambu.webp",
      ...SERAGAM,
      deskripsi: `1909: Lahir di Tegal.
1937: Dipindahkan ke Pulau Sambu.
Mei 1941: Berlayar dari Batavia ke Los Angeles.
Juni 1942: Menjadi agen SOE, dinas rahasia Inggris.
25 September 1942: Ditangkap begitu mendarat di Belanda.
7 September 1944: Ditembak mati di kamp Mauthausen, Austria.

Sumber kami hanya memuat satu kalimat tentang masanya di Sambu.`,
    },
    sumber: "Becker dan Becker, Geheime Oorlog, 2022, diperbarui 2024",
  },
  {
    slug: "dua-kabar-dari-tokyo",
    judul: "Dua Kabar dari Tokyo",
    ringkasan: "Kartu pos ibunya sampai kepada Hirotsu, prajurit Jepang di Andaman, sesudah tujuh bulan.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/kartu-pos-oktober.webp",
      ...SERAGAM,
      deskripsi: `5 Maret 1945. Ibunya menulis: sehat-sehat saja.
10 Maret 1945: Ibu dan ketiga adiknya meninggal dalam serangan udara.
Akhir Agustus 1945: Pasukannya mengembalikan sawah yang diambil dari penduduk.
Oktober 1945: Kartu pos tiba.
Menjelang akhir 1945: Dipindahkan ke Rempang.
13 Mei 1946: Berangkat pulang.
Setiba di Tokyo: Baru mendengar kabar kematian mereka.`,
    },
    sumber: "kenangan Hirotsu, arsip pengalaman perang Kota Yamato, Jepang",
  },
  {
    slug: "satu-nama-jodoh-tiga-cerita",
    judul: "Satu Nama Jodoh, Tiga Cerita",
    ringkasan: "Asal nama Jodoh di Batam diceritakan dengan cara yang berbeda-beda.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/nama-jodoh.webp",
      ...SERAGAM,
      deskripsi: `Peta 1947: namanya tercetak Djodoe.
Dongeng ular: ular berubah menjadi pemuda dan menikahi Mah Bongsu.
Adu tanding: pemenangnya dijodohkan dengan putri raja.
Orang sampan: menikahkan anak mereka di dekat pantai Jodoh.

Catatan sejarah yang memastikan salah satunya belum kami temukan.`,
    },
    sumber: "Yulia Marza, 2016; Machmur Ismail, tokoh Melayu Tanjung Uma; YLGI",
  },
  {
    slug: "asal-nama-nagoya-di-batam",
    judul: "Dua Ingatan tentang Nama Nagoya",
    ringkasan: "Keduanya menunjuk orang Jepang di Batam, tetapi mengingat waktu yang berbeda.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/nama-nagoya.webp",
      ...SERAGAM,
      deskripsi: `Kira-kira 1960-an: Menurut Maaz Ismail, lahir saat orang Jepang ikut survei.
1976: Machmur Ismail mulai bekerja di Taisei, perusahaan Jepang.
Sekitar 1978: Machmur mendengar pekerja Jepang memakai nama Nagoya.
Akhir 2017: Kru televisi dari Nagoya, Jepang, mencari asalnya.

Dokumen yang mencatat lahirnya nama itu belum kami temukan.`,
    },
    sumber: "Keterangan Machmur Ismail, Tjahjo Prionggo, dan Maaz Ismail; Fadli, 2019",
  },
  {
    slug: "zoo-dari-batam-perfect-10-dari-singapura",
    judul: "Zoo dari Batam, Perfect 10 dari Singapura",
    ringkasan: "Radio Batam yang penyiarnya memakai nama binatang ini pernah bersaing merebut pendengar di Singapura.",
    topik: "Budaya",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/radio-zoo.webp",
      ...SERAGAM,
      deskripsi: `11 Maret 1987: Siaran percobaan dari hotel Wisma Bukit Nagoya.
September 1988: Studio pindah ke bukit di Tanjung Pinggir.
1 Januari 1989: Perfect 10 mulai mengudara di Singapura.
11 Maret 1989: Zoo diresmikan Wakil Presiden Sudharmono.
November 1989: Survei mencatat 284.000 pendengar Zoo sehari di Singapura.
Sekitar 1993: Iklan dari Singapura berkurang.

Survei lembaga penyiaran Singapura sendiri memberi hasil lain.`,
    },
    sumber: "Bintoro Suryo, 2025",
  },
  {
    slug: "25-saluran-di-satu-antena",
    judul: "25 Saluran di Satu Antena Batam",
    ringkasan: "Pada Juni 2009 seorang bloger mendaftar siaran tiga negara yang tertangkap di rumahnya, tanpa parabola.",
    topik: "Budaya",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/tiga-negara-antena.webp",
      ...SERAGAM,
      deskripsi: `9 saluran: stasiun nasional Indonesia.
3 saluran, stasiun Batam: Batam TV, Semenanjung TV, Barelang TV.
7 saluran: dari Singapura, antara lain Channel 5 dan Suria.
6 saluran: dari Malaysia, antara lain TV3 dan 8TV.

Tidak semuanya terang. Beberapa baru jelas setelah antenanya diputar sedikit.`,
    },
    sumber: "blog Jalan Kemana Gitu, 14 Juni 2009",
  },
  {
    slug: "isi-semangkuk-mi-lendir",
    judul: "Isi Semangkuk Mi Lendir",
    ringkasan: "Mi berkuah kental ini biasa dimakan pagi-pagi di Tanjungpinang dan Batam.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/mi-lendir.webp",
      ...SERAGAM,
      deskripsi: `Isi mangkuk: mi kuning, taoge, dan telur rebus.
Ubi: dilumatkan untuk kuahnya.
Kacang tanah: disangrai, lalu dihaluskan.
Gula merah: disisir halus.
Ebi kering: kadang ditambahkan ke kuah.

Siapa pembuat pertamanya belum bisa dipastikan.`,
    },
    sumber: "Afriani dan kawan-kawan, Tourism Scientific Journal, 2022; blog Yopie Franz, 2019",
  },
  {
    slug: "membelah-nama-luti-gendang",
    judul: "Tiga Tafsir Nama Luti Gendang",
    ringkasan: "Roti goreng berisi abon ikan ini berasal dari Tarempa, Kepulauan Anambas.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/luti-gendang.webp",
      ...SERAGAM,
      deskripsi: `Luti: berarti roti.
Gendang: bentuknya lonjong seperti alat musik itu.
Renyah: kulitnya garing.
Rendang: di Tarempa berarti digoreng.

Kamus Dewan mencatat rendang berarti goreng, tetapi asal nama rotinya belum pasti.`,
    },
    sumber: "Vero, 2021; Ruzi Wiranata, 2024; Asni Ovier DP, 2025; Kamus Dewan",
  },
  {
    slug: "mengenal-bimbar-dari-nama-dan-warnanya",
    judul: "Warna Bimbar dan Trayeknya pada 2021",
    ringkasan: "Penumpang mengenali jurusan angkot ini dari warna mobilnya.",
    topik: "Transportasi",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/nama-bimbar.webp",
      ...SERAGAM,
      deskripsi: `Merah marun: Jodoh, Sukajadi, Batu Aji, Dapur 12.
Biru tua: Jodoh, Batam Centre, Batu Aji, Tanjung Uncang.
Putih merah muda: Jodoh dan Nongsa, julukannya Jono.
Semua warna: dipanggil Bimbar, singkatan dari Bintang Kembar.

Keadaan armadanya sekarang belum kami ketahui. Catatan terakhir berasal dari Desember 2022.`,
    },
    sumber: "M. Nurhadi, 24 Juni 2021; IJOMS, Desember 2022",
  },
  {
    slug: "beda-jembatan-barelang-dan-golden-gate",
    judul: "Beda Jembatan Barelang dan Golden Gate",
    ringkasan: "Keduanya sering disamakan, tetapi kabelnya menahan badan jalan dengan cara yang berbeda.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/jembatan-barelang.webp",
      ...SERAGAM,
      deskripsi: `Kabel Golden Gate: dua kabel utama, melengkung di antara menara.
Jalan Golden Gate: digantung pada 250 pasang tali tegak.
Kabel Barelang: lurus dan miring, dari menara langsung ke jalan.
Antarmenara Golden Gate: 1.280 meter.
Antarmenara Barelang: 350 meter.

Yang dibandingkan jembatan pertama, Batam–Tonton. Bentang 350 meter menurut Wikipedia dan batam.co.id.`,
    },
    sumber: "Golden Gate Bridge District, 2026; Practical Engineering, 2025; VSL Indonesia",
  },
  {
    slug: "batam-yang-mana-yang-lebih-luas-dari-singapura",
    judul: "Kota Batam Lebih Luas daripada Singapura",
    ringkasan: "Pulau Batam sendiri hanya sedikit lebih dari separuh Singapura, jadi hasilnya bergantung pada pulau yang dihitung.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/luas-batam.webp",
      ...SERAGAM,
      deskripsi: `Pulau Batam: 415 kilometer persegi.
Barelang, 715 kilometer persegi: Batam, Rempang, Galang, dan pulau sekitarnya.
Singapura: 745,1 kilometer persegi pada Juni 2026.
Kota Batam: 1.033,74 kilometer persegi, termasuk Belakang Padang dan Bulang.

Semuanya luas daratan. BP Batam tidak menyebut kapan 415 dan 715 diukur.`,
    },
    sumber: "BP Batam; Perda Kota Batam 3/2021; Department of Statistics Singapore, 2026",
  },
  {
    slug: "jam-batam-dan-jam-singapura",
    judul: "Malam Ketika Jam Singapura Melompat",
    ringkasan: "Pada malam 31 Desember 1981 Singapura memajukan jamnya setengah jam, sedangkan jam Batam tetap.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/selisih-jam.webp",
      ...SERAGAM,
      deskripsi: `23.00: di Batam, menurut hitungan kami.
23.30: di Singapura, sebelum dimajukan.
00.00: di Singapura, sesudah dimajukan.
30 menit: selisih kedua kota sebelum malam itu.
1 jam: selisihnya sejak malam itu.

Tiga jam pertama menunjukkan saat yang sama.`,
    },
    sumber: "Arsip Nasional Singapura; BiblioAsia, 2025",
  },
  {
    slug: "seberapa-panjang-landasan-hang-nadim",
    judul: "Landasan Hang Nadim, 700 sampai 4.025 Meter",
    ringkasan: "Landasan Hang Nadim di Batam dipanjangkan sampai sedikit melampaui landasan komersial Changi, 4.000 meter.",
    topik: "Transportasi",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/landasan-hang-nadim.webp",
      ...SERAGAM,
      deskripsi: `1970-an: 700 meter.
1983: 1.850 meter.
1984: 2.500 meter.
1988: 3.600 meter.
1995: 4.025 meter, sampai sekarang.

Tahun perpanjangannya menurut Suwarso, pemimpin badan usaha bandara itu pada 2020.`,
    },
    sumber: "Kementerian Perhubungan; Changi Airport Group, 2026; keterangan Suwarso, 2020",
  },
  {
    slug: "teh-teh-peng-teh-o-peng",
    judul: "Empat Sebutan Teh, Tiga Isi Gelas",
    ringkasan: "Di kedai kopi Singapura, sebutan teh yang mirip bisa menghasilkan minuman yang berbeda.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/teh-o-peng.webp",
      ...SERAGAM,
      deskripsi: `Teh: pakai susu, tanpa es.
Teh peng: pakai susu dan es.
Teh-o-peng: tanpa susu, pakai es.
Teh obeng: sebutan di Batam untuk es teh manis tanpa susu.

O berarti hitam, peng berarti es. Belum ada kajian bahasa yang memastikan asal namanya.`,
    },
    sumber: "Remember Singapore, 2011; catatan tentang teh obeng, Agustus 2021",
  },
];
