// Naskah halaman Sejarah Batam: delapan babak tentang berdirinya Batam dan yang membangunnya, disetujui pemilik
// 31 Desember 2026. `gambar` adalah keterangan gambarnya; gambarnya sendiri di GambarBabak.tsx.

export type Babak = {
  /** Tanda pagar di /cerita/sejarah. Dipakai beranda dan pilihan Baca Juga, jadi jangan diganti. */
  id: string;
  /** Label di deretan jejak paling atas. */
  jejak: { tahun: string; nama: string };
  waktu: string;
  judul: string;
  teks: string;
  gambar: string;
  /** Dokumen resmi saja, tampil di bagian Rujukan. */
  rujukan: string[];
  /** Slug tulisan yang ditautkan di bawah naskahnya. */
  baca: string[];
};

export const PEMBUKA =
  "Kota Batam menghitung umurnya dari selembar surat tahun 1829. Sesudah itu datang pabrik bata, Pertamina, bandara, waduk, kawasan industri, dan enam jembatan. Halaman ini menceritakannya dalam delapan babak, masing-masing dengan satu gambar.";

export const BABAK: Babak[] = [
  {
    id: "mandat",
    jejak: { tahun: "1829", nama: "Surat Raja Isa" },
    waktu: "18 Desember 1829",
    judul: "Umur Batam Dihitung dari Surat untuk Raja Isa",
    teks: "Pada 18 Desember 1829 Raja Isa menerima surat kuasa untuk memegang perintah atas Nongsa dan rantau sekitarnya. Kampungnya kecil. Catatan tahun 1833 menyebut beberapa orang Melayu dan peranakan Bugis tinggal di hulu Sungai Nongsa. Sejak 2009 tanggal surat itu ditetapkan sebagai Hari Jadi Kota Batam.",
    gambar: "Nongsa di ujung timur laut Pulau Batam, dengan kampung kecil di hulu sungainya.",
    rujukan: ["Perda Kota Batam Nomor 4 Tahun 2009 tentang Hari Jadi Kota Batam"],
    baca: ["nongsa-dan-mandat-1829"],
  },
  {
    id: "pabrik-bata",
    jejak: { tahun: "1896/1901", nama: "Pabrik Bata" },
    waktu: "Sekitar 1896 sampai 1901",
    judul: "Bata dari Batam Dikirim ke Singapura",
    teks: "Jauh sebelum ada kawasan industri, Batam sudah punya pabrik bata. Raja Ali Kelana mengelolanya bersama pengusaha Singapura, Ong Sam Leong. Ada yang menulis pabrik itu berdiri pada 1896, ada yang menulis 1901. Produksinya disebut 30.000 bata per hari, sebagian dikirim ke Singapura. Pada 2021 satu cerobongnya masih berdiri di Tanjung Uncang.",
    gambar: "Batanya dicap BATAM dan dua kali meraih medali perunggu, di Penang dan Hanoi. Ilustrasi: Istimewa",
    rujukan: [
      "Dinas Kebudayaan dan Pariwisata Kota Batam, survei cerobong Batam Brick Works, 12 Maret 2021",
      "Rojak Librarian, penelusuran tentang Batam Brick Works, Februari 2018",
    ],
    baca: [],
  },
  {
    id: "proyek-negara",
    jejak: { tahun: "1969", nama: "Pertamina Datang" },
    waktu: "1969 sampai 1973",
    judul: "Pertamina Datang, Seluruh Pulau Jadi Daerah Industri",
    teks: "Pertamina mulai membangun Batam pada 1969 sebagai pangkalan untuk usaha minyak lepas pantai. Pada 1971 sebagian pulau ditetapkan sebagai daerah industri. Dua tahun kemudian cakupannya menjadi seluruh pulau. Keputusan yang sama membentuk Otorita Batam dan menyerahkan seluruh tanah Pulau Batam kepada ketuanya dengan hak pengelolaan.",
    gambar: "Tiga langkah: Pertamina masuk pada 1969, sebagian pulau pada 1971, seluruh pulau pada 1973.",
    rujukan: ["Keppres Nomor 65 Tahun 1970", "Keppres Nomor 74 Tahun 1971", "Keppres Nomor 41 Tahun 1973"],
    baca: [],
  },
  {
    id: "bandara",
    jejak: { tahun: "1973", nama: "Hang Nadim" },
    waktu: "1973 sampai 1995",
    judul: "Hang Nadim Semula Direncanakan di Tanjung Uncang",
    teks: "Bandara Batam semula akan dibangun di Tanjung Uncang. Rencananya dipindah ke Batu Besar karena bisa mengganggu penerbangan Bandara Paya Lebar di Singapura. Landasan pertamanya pada 1973 sekitar 700 meter. Hang Nadim menjadi bandara internasional pada 1990 dan diresmikan pada 1995. Landasannya kini 4.025 meter, terpanjang di Indonesia.",
    gambar: "Landasan pertama sekitar 700 meter di samping landasan sekarang, 4.025 meter.",
    rujukan: ["BP Batam, sejarah Bandara Hang Nadim, 2022", "Keppres Nomor 78 Tahun 1995"],
    baca: ["landasan-hang-nadim-changi"],
  },
  {
    id: "waduk",
    jejak: { tahun: "1979", nama: "Tiga Waduk" },
    waktu: "1979 sampai 2001",
    judul: "Satu Kampung Terendam untuk Waduk Duriangkang",
    teks: "Pada 1979 tiga waduk memasok Batam sekitar 300 liter air per detik: Baloi 30, Nongsa 60, dan Sei Harapan 210. Baloi berhenti dipakai pada 2012, sedangkan Duriangkang yang jauh lebih besar resmi dipakai sejak 2001. Untuk waduk itu satu kampung tua terendam bersama sekolah dasarnya. Warganya dipindahkan, terutama ke Tanjung Piayu.",
    gambar:
      "Air per detik dari empat waduk: Baloi 30 liter, Nongsa 60, dan Sei Harapan 210 pada 1979, lalu Duriangkang sekitar 2.200.",
    rujukan: [
      "Geoportal BP Batam, sebaran instalasi olah air minum",
      "Portal Satu Data BP Batam, kapasitas produksi instalasi pengolahan air bersih, 2023",
    ],
    baca: [],
  },
  {
    id: "batamindo",
    jejak: { tahun: "1990", nama: "Batamindo" },
    waktu: "1990 sampai 1991",
    judul: "Batamindo Membawa Pabrik ke Muka Kuning",
    teks: "Kawasan industri Batamindo di Muka Kuning dibangun lewat usaha patungan, di lahan sekitar 320 hektare. Peletakan batu pertamanya tercatat pada 28 Februari 1990, dihadiri pejabat Indonesia dan Singapura. Menurut catatan yang sama, Sumitomo Electric menandatangani kontrak pertama dua bulan kemudian. Pabrik yang lebih dulu beroperasi adalah Thomson, pada Januari 1991.",
    gambar: "Kawasan 320 hektare di Muka Kuning, dengan urutan batu pertama, kontrak pertama, dan pabrik pertama.",
    rujukan: ["Profil Batamindo Industrial Park di program kawasan industri UNIDO, untuk tahun 1990"],
    baca: [],
  },
  {
    id: "jembatan",
    jejak: { tahun: "1992", nama: "Enam Jembatan" },
    waktu: "1992 sampai 1998",
    judul: "Enam Jembatan Menyambung Tujuh Pulau",
    teks: "Pada 1992 wilayah kerja Otorita diperluas ke Rempang dan ke Galang, yang waktu itu masih menampung pengungsi. Enam jembatan dibangun sampai 1998, dari Batam lewat Tonton, Nipah, Setokok, Rempang, dan Galang, lalu berakhir di Galang Baru. Tujuh pulau yang tadinya dipisahkan laut kini tersambung satu jalan. Panjang jalan itu sekitar 54 kilometer.",
    gambar: "Tujuh pulau sebelum dan sesudah enam jembatan menyambungkannya.",
    rujukan: ["Keppres Nomor 28 Tahun 1992, ditetapkan 19 Juni 1992"],
    baca: ["beda-jembatan-barelang-golden-gate", "kakak-sulung-anak-galang"],
  },
  {
    id: "bertemu",
    jejak: { tahun: "2019", nama: "Satu Pimpinan" },
    waktu: "1983 sampai 2019",
    judul: "Wali Kota Batam Merangkap Kepala BP Batam",
    teks: "Batam menjadi kotamadya administratif pada 1983, dengan tiga kecamatan, lalu kota otonom pada 1999. Di sampingnya ada Otorita, yang kemudian menjadi BP Batam. Pada 2007 Batam ditetapkan sebagai kawasan perdagangan bebas untuk 70 tahun. Sejak 2019 kedua lembaga itu dipimpin satu orang, karena Wali Kota menjabat Kepala BP Batam.",
    gambar: "Dua jalur, pemerintah kota dan Otorita, yang bertemu pada 2019.",
    rujukan: ["PP Nomor 34 Tahun 1983", "UU Nomor 53 Tahun 1999", "PP Nomor 46 Tahun 2007", "PP Nomor 62 Tahun 2019"],
    baca: [],
  },
];

export const SELINGAN_PENDUDUK = {
  judul: "Penduduk Batam Dua Kali Lipat dalam 20 Tahun",
  teks: "Pada 2005 Kota Batam dihuni 616.088 orang. Untuk 2025, BPS memperkirakan 1.296.960 orang, lebih dari dua kali lipat.",
  gambar: "Penduduk Kota Batam pada 2005, 2010, 2015, 2020, dan perkiraan 2025.",
};

/** Tanpa nomor babak dan tanpa gambar, karena ceritanya belum selesai. Tidak menyebut luas lahan. */
export const REMPANG = {
  id: "rempang-2023",
  waktu: "Keadaan sampai Oktober 2026",
  judul: "Yang Masih Berjalan di Rempang",
  teks: "Pada 7 September 2023 warga dan petugas bentrok di Rempang terkait rencana Rempang Eco City. BP Batam menawarkan rumah tipe 45 di tanah 500 meter persegi bersertifikat hak milik di Tanjung Banun. Warga yang menolak ingin tetap tinggal di kampung tua mereka dan menilai tawaran itu tidak sebanding. Sampai Oktober 2026 pemindahan masih berjalan, dan sebagian warga masih bertahan.",
};

/** Kartu di bagian Baca Juga. Enam, supaya kedua barisnya penuh. */
export const BACA_JUGA: { kelompok: string; slug: string[] }[] = [
  {
    kelompok: "Rempang sesudah Perang",
    slug: ["kecap-kamp-tahanan-rempang", "klub-haiku-rempang", "larangan-memetik-mangga-rempang"],
  },
  { kelompok: "Pengungsi di Galang", slug: ["kakak-sulung-anak-galang"] },
  { kelompok: "Nama Tempat", slug: ["asal-nama-nagoya-batam", "asal-nama-jodoh-batam"] },
];

export const TOKOH_JALAN = ["nong_isa", "raja_ali_kelana", "ibnu_sutowo", "bj_habibie"];
