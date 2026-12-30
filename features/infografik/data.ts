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
  penulis: string;
  /** `deskripsi` adalah isi infografik dalam teks, untuk pembaca layar. */
  gambar: {
    src: string;
    w: number;
    h: number;
    deskripsi: string;
    /** Gambar persegi yang mewakilinya di kartu dan menu. Tanpa ini posternya diperkecil utuh, tidak dipotong. */
    sampul?: string;
  };
  /** Asal data. */
  sumber?: string;
  /** Halaman tempat datanya lengkap. */
  terkait?: { href: string; teks: string };
};

const REDAKSI = "Redaksi Barelang.co";

export const INFOGRAFIK_REPO: Infografik[] = [
  {
    slug: "satu-nama-jodoh-tiga-cerita",
    judul: "Satu Nama Jodoh, Tiga Cerita",
    ringkasan: "Dari mana nama Jodoh di Batam? Ada cerita adu tanding, dongeng ular, dan cerita orang sampan. Kami belum menemukan catatan sejarah yang memastikan salah satunya.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/nama-jodoh.webp",
      w: 1080,
      h: 3166,
      sampul: "/grafis/infografik/nama-jodoh-sampul.webp",
      deskripsi: `Djodoe
Ejaan nama Jodoh pada peta Kepulauan Riau terbitan 1947. Kampungnya sederet dengan Batu Ampar, Sengkuang, dan Bengkong.

Adu tanding
Menurut Yulia Marza, panglima Ladi dan pangeran Bugis beradu tanding, dan pemenangnya dijodohkan dengan Mayang, putri raja. Dalam versi Natsir Tahar, Mayang semula kekasih panglima Ladi. Ia lalu dinikahi Panglima Sampit dari Sulawesi.

Dongeng ular
Mah Bongsu merawat ular yang terluka. Di sungai, ular itu berubah menjadi pemuda dan kemudian menikahinya. Sungainya disebut Sungai Jodoh. Dongeng ini dimuat Good News From Indonesia.

Pantai orang sampan
Menurut satu versi yang diceritakan Machmur Ismail, tokoh Melayu Tanjung Uma, orang sampan menikahkan anak yang sudah dewasa di dekat pantai Jodoh. Yang perempuan dilepas, yang laki-laki mengejar. Kami belum menemukan penuturan Suku Laut sendiri.

Dua arti kata jodoh
pasangan hidup: dalam cerita orang sampan.
pasangan yang diadu kekuatannya: dalam cerita adu tanding.
Menurut penelitian tentang Pasar Jodoh di jurnal Historia, 2024.`,
    },
    sumber: "YLGI, tulisan Yulia Marza (2016), blog Muhammad Natsir Tahar (2013), Good News From Indonesia (2024), Ulasan.co (2024), dan jurnal Historia Universitas Riau Kepulauan (2024)",
  },
  {
    slug: "asal-nama-nagoya-di-batam",
    judul: "Asal Nama Nagoya di Batam",
    ringkasan: "Dua orang mengingat asal nama Nagoya di Batam. Keduanya menunjuk orang Jepang, tetapi waktunya berbeda.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/nama-nagoya.webp",
      w: 1080,
      h: 4405,
      sampul: "/grafis/infografik/nama-nagoya-sampul.webp",
      deskripsi: `Dua ingatan
Maaz Ismail, pejabat Pemerintah Kota Batam pada 2007: Kira-kira 1960-an. Orang Jepang ikut survei dan berkemah. Orang yang hendak ke sana menyebutnya Nagoya.
Machmur Ismail, pernah bekerja di Taisei: Sekitar 1978. Pekerja Jepang menyebut tempat mereka makan dan minum di Lubuk Baja dengan nama Nagoya.

Yang tercatat di sekitarnya
1970-an: Taisei membangun Pelabuhan Batu Ampar dan Bendungan Nongsa.
1976: Machmur mulai bekerja di Taisei.
Akhir 2017: kru televisi dari Nagoya, Jepang, datang mencari asal nama itu.

Nagoya di Batam sekarang
Letaknya: di Kecamatan Lubuk Baja.
Kawasannya: dari Jalan Raden Patah di depan Polsek Lubuk Baja ke arah Jodoh.
Batas kawasannya menurut Tjahjo Prionggo, insinyur Otorita Batam.

Yang belum diketahui
Dokumen yang mencatat lahirnya nama itu belum kami temukan. Kenapa Nagoya yang dipilih belum jelas.`,
    },
    sumber: "Teras Batam, 2 Januari 2021; The Jakarta Post, 18 Desember 2019; detikNews, 19 Desember 2007",
  },
  {
    slug: "zoo-dari-batam-perfect-10-dari-singapura",
    judul: "Zoo dari Batam, Perfect 10 dari Singapura",
    ringkasan: "Pada 1989 dua radio ini bersaing merebut pendengar di Singapura. Zoo bersiaran dari sebuah bukit di Tanjung Pinggir, Batam.",
    topik: "Budaya",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/radio-zoo.webp",
      w: 1080,
      h: 3821,
      sampul: "/grafis/infografik/radio-zoo-sampul.webp",
      deskripsi: `Jam siaran
Zoo, September 1988: pukul enam pagi sampai tengah malam.
Perfect 10, sejak 1 Januari 1989: 24 jam.
Jam siaran Zoo dikutip GoWest dari The Straits Times, menurut waktu Singapura.

Pendengar radio berbahasa Inggris di Singapura per hari
Zoo: 284.000.
Radio 1, milik SBC: ±241.000.
Perfect 10, milik SBC: 213.000.
Panjang batang sebanding dengan jumlah pendengar. Hasil survei SRS yang dimuat The Straits Times, 16 November 1989. Survei SBC, lembaga penyiaran Singapura, menyebut Perfect 10 menguasai 40 persen pendengar. Menurut agen Zoo di Singapura, survei SRS tidak mendukung angka itu.

Perjalanan Zoo
11 Maret 1987: Siaran percobaan dari hotel Wisma Bukit Nagoya.
September 1988: Studio pindah ke bukit di Tanjung Pinggir. Dayanya naik menjadi 3,5 kilowatt.
1 Januari 1989: Perfect 10 mulai mengudara di Singapura.
11 Maret 1989: Wakil Presiden Sudharmono meresmikan Zoo.
10 November 1989: Perusahaan di balik Zoo membuka stasiun kedua, Coast 100.
Sekitar 1993: Iklan dari Singapura berkurang. Bahasa Indonesia makin banyak dipakai.
1995: Coast 100 berganti nama menjadi Batam FM.`,
    },
    sumber: "tulisan Bintoro Suryo di GoWest, yang menelusuri kliping koran Singapura, serta Business Times dan The Straits Times (Desember 1988) lewat Wikipedia",
  },
  {
    slug: "25-saluran-di-satu-antena",
    judul: "25 Saluran di Satu Antena",
    ringkasan: "Pada Juni 2009 seorang bloger mendaftar saluran yang tertangkap antena biasa di rumahnya di Batam. Ia menyebut setidaknya 24. Daftarnya sendiri memuat 25.",
    topik: "Budaya",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/tiga-negara-antena.webp",
      w: 1080,
      h: 3572,
      sampul: "/grafis/infografik/tiga-negara-antena-sampul.webp",
      deskripsi: `12 Indonesia: TVRI, RCTI, SCTV, TPI, Indosiar, Trans TV, ANTV, Metro TV, tvOne, Batam TV, Semenanjung TV, Barelang TV.
7 Singapura: Channel 5, Channel 8, Channel U, Channel NewsAsia, Suria, Okto, Vasantham.
6 Malaysia: RTM TV1, RTM TV2, TV3, ntv7, 8TV, TV9.
Tidak semuanya terang. Beberapa saluran baru jelas setelah antenanya diputar sedikit.

Siaran analog berhenti satu per satu
Singapura: 2 Januari 2019.
Johor, Melaka, Negeri Sembilan, dan Selangor: 30 September 2019.
Batam: 2 Desember 2022.
Dari Oktober 2019 sampai awal Desember 2022, televisi lama di Batam tinggal menangkap siaran Indonesia. Ini hitungan kami dari tanggal-tanggal itu, dan hanya berlaku untuk televisi tanpa penerima digital.

Singapura menundanya setahun
Akhir 2017: rencana semula.
Awal Januari 2019: siaran analog benar-benar berhenti.
Sejak November 2017, siaran analognya diberi tulisan Analogue di sudut kanan atas layar.`,
    },
    sumber: "blog Jalan Kemana Gitu (2009), IMDA (2017), DVB (2019), Digital News Asia (2019), dan detikInet (2022)",
  },
  {
    slug: "isi-semangkuk-mi-lendir",
    judul: "Isi Semangkuk Mi Lendir",
    ringkasan: "Mi lendir biasa dimakan pagi-pagi di Tanjungpinang dan Batam. Begini isinya, dan begini orang menceritakan asalnya.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/mi-lendir.webp",
      w: 1080,
      h: 3558,
      sampul: "/grafis/infografik/mi-lendir-sampul.webp",
      deskripsi: `mi kuning.
taoge.
telur rebus.

Isi kuah kentalnya
Ubi: dilumatkan.
Kacang tanah: disangrai, lalu dihaluskan.
Gula merah: disisir halus.
Kadang ditambah ebi kering.

Dari mana asalnya, tergantung siapa yang bercerita
Cerita Rida K. Liamsi: Pak Sailun, pedagang Jawa, menjualnya keliling Tanjungpinang sekitar 1960-an. Usahanya diteruskan Lek Man di Jalan Bintan.
Seorang narasumber di Batam: Dari Tanjungpinang, awalnya disebarkan Lek Man.
Seorang pedagang di Batam, berjualan sejak 1989: Belajar dari orang tuanya, yang ia sebut asli Melayu Balai.
Narasumber lain di Batam: Makanan turun-temurun orang Melayu, sebenarnya mi rebus.
Tiga peneliti pariwisata: Mulai diperjualbelikan di Kepulauan Riau pada 1960, awalnya dengan gerobak dorong. Ada pengaruh Melayu dan Peranakan Tionghoa.
Sumber yang kami baca tidak memastikan siapa pembuat pertamanya.`,
    },
    sumber: "Afriani dkk., Tourism Scientific Journal (2022); blog Kazka Corner (2017), yang mengutip situs Persada; blog Yopie Franz (2019)",
  },
  {
    slug: "membelah-nama-luti-gendang",
    judul: "Membelah Nama Luti Gendang",
    ringkasan: "Roti goreng berisi abon ikan ini berasal dari Tarempa, Kepulauan Anambas. Arti luti sudah jelas, arti gendang masih beragam.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/luti-gendang.webp",
      w: 1080,
      h: 3793,
      sampul: "/grafis/infografik/luti-gendang-sampul.webp",
      deskripsi: `Apa isinya
Kulit: garing, cokelat keemasan.
Dalamnya: lembut.
Isi: abon ikan. Sekarang ada juga ayam dan cokelat.

Arti namanya
Luti: roti.
Gendang: punya tiga tafsir.

Tiga tafsir kata gendang
Gendang: bentuknya lonjong seperti gendang yang dipukul.
Renyah: kulitnya renyah. Tulisan yang memuatnya tidak menyebut asal keterangan itu.
Rendang: di Tarempa berarti digoreng. Kamus Dewan mencatat arti yang sama, contohnya pisang rendang.
Baru tafsir rendang yang kami temukan dasarnya di kamus. Itu belum memastikan asal namanya.`,
    },
    sumber: "Batambanget, 2021; Indotren, 2025; Harian Lingga, 2024; Kamus Dewan Edisi Keempat",
  },
  {
    slug: "mengenal-bimbar-dari-nama-dan-warnanya",
    judul: "Mengenal Bimbar dari Nama dan Warnanya",
    ringkasan: "Bimbar singkatan dari Bintang Kembar, nama perusahaan angkutan. Sebagian warga Batam tetap menyebut angkot minibus itu Bimbar meski direksinya sudah berganti-ganti.",
    topik: "Transportasi",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/nama-bimbar.webp",
      w: 1080,
      h: 5243,
      sampul: "/grafis/infografik/nama-bimbar-sampul.webp",
      deskripsi: `Asal namanya
Nama perusahaan: Bintang Kembar.
Singkatannya: Bimbar.
Menurut SuaraBatam, perusahaannya berasal dari Sumatera Utara.

Warna menandai trayek, keadaan 2021
Merah marun: Jodoh, Sukajadi, Batu Aji, Dapur 12.
Biru tua: Jodoh, Batam Centre, Batu Aji, Tanjung Uncang.
Putih merah muda: Jodoh, Nongsa. Julukannya Jono.
Garisnya menunjukkan urutan tempat, tidak menurut jarak.

Berapa penumpang yang muat
Bimbar: sampai 16.
Carry: 8 sampai 10.
Carry adalah angkot yang lebih kecil. Namanya diambil dari merek mobilnya, Suzuki Carry.

Dari ramai menjadi sepi
Akhir 1990-an sampai 2000-an: Bintang Kembar mengangkut cukup banyak penumpang di Batam.
Pertengahan 2021: mulai sepi.
Desember 2022: catatan tertulis terakhir yang kami temukan.`,
    },
    sumber: "SuaraBatam, 24 Juni 2021; JOM Fakultas Hukum Universitas Riau, 2022; Lubis, Rifai, dan Handayani, IJOMS, Desember 2022; EnjoyBatam, diperbarui Januari 2019",
  },
  {
    slug: "beda-jembatan-barelang-dan-golden-gate",
    judul: "Beda Jembatan Barelang dan Golden Gate",
    ringkasan: "Dua jembatan ini sering disamakan. Kabel keduanya menahan badan jalan dengan cara yang berbeda.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/jembatan-barelang.webp",
      w: 1080,
      h: 5010,
      sampul: "/grafis/infografik/jembatan-barelang-sampul.webp",
      deskripsi: `Cara kabelnya bekerja
Golden Gate, jembatan gantung: Dua kabel utama melengkung di antara menara. Badan jalannya digantung pada 250 pasang tali tegak.
Jembatan Barelang, kabel pancang: Kabelnya lurus dan miring, dari menara langsung ke badan jalan.

Jarak antarmenara, dalam meter
Golden Gate: 1.280.
Jembatan Barelang: 350.
Panjang garis sebanding dengan jaraknya.

Apa yang menahan tarikan kabel
Golden Gate: blok beton raksasa di kedua ujung kabel utama.
Jembatan Barelang: kabel di kedua sisi menara saling mengimbangi.
Yang dibandingkan jembatan pertama Barelang, dari Pulau Batam ke Pulau Tonton.`,
    },
    sumber: "Golden Gate Bridge, Highway and Transportation District, dibuka Desember 2026; Practical Engineering, 14 Februari 2025; VSL Indonesia; Wikipedia Inggris dan batam.co.id untuk bentang Jembatan Barelang",
  },
  {
    slug: "batam-yang-mana-yang-lebih-luas-dari-singapura",
    judul: "Batam yang Mana yang Lebih Luas dari Singapura?",
    ringkasan: "Jawabannya bergantung pada pulau mana saja yang dihitung. Semua angka adalah luas daratan, dalam kilometer persegi.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/luas-batam.webp",
      w: 1080,
      h: 4184,
      sampul: "/grafis/infografik/luas-batam-sampul.webp",
      deskripsi: `Dari yang paling kecil
Pulau Batam: 415.
Barelang: 715.
Singapura, Juni 2026: 745,1.
Kota Batam: 1.033,74.
Luas kotak sebanding dengan luas daratannya. Barelang mencakup Pulau Batam, Rempang, Galang, dan pulau sekitarnya. Kota Batam mencakup juga Belakang Padang, Bulang, dan pulau lain.

Daratan Singapura melampaui Barelang
1960: 581,5.
1984: 620,2.
1992: 641.
2011: 714,3.
2012: 715,8.
2025: 744,3.
Garis mendatar menunjukkan luas Barelang menurut BP Batam, 715. BP Batam tidak menyebut kapan luas itu diukur.

Tambahan daratan Singapura dan Pulau Rempang
Tambahan daratan Singapura, 1960–2025: 162,8.
Pulau Rempang: 165,83.
Luas kotak sebanding dengan luas daratannya. Skalanya berbeda dari empat kotak di atas.`,
    },
    sumber: "BP Batam; Peraturan Daerah Kota Batam Nomor 3 Tahun 2021; Singapore Land Authority, “Total Land Area of Singapore”, diperbarui Juni 2026; SingStat, 2026",
  },
  {
    slug: "jam-batam-dan-jam-singapura",
    judul: "Jam Batam dan Jam Singapura",
    ringkasan: "Selisih jam Batam dan Singapura sekarang satu jam. Sampai malam 31 Desember 1981, selisihnya setengah jam.",
    topik: "Kota",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/selisih-jam.webp",
      w: 1080,
      h: 4343,
      sampul: "/grafis/infografik/selisih-jam-sampul.webp",
      deskripsi: `Malam 31 Desember 1981
Batam: 23.00.
Singapura, sebelum dimajukan: 23.30.
Singapura, sesudah dimajukan: 00.00.
Ketiganya menunjukkan saat yang sama. Jam Batam menurut hitungan kami.

Berapa jam Singapura lebih cepat dari waktu Greenwich
1905: 7 jam.
1933: 7 jam 20 menit.
September 1941: 7 jam 30 menit.
Februari 1942: 9 jam, mengikuti Tokyo.
September 1945: 7 jam 30 menit.
1 Januari 1982: 8 jam.
Waktu Indonesia Barat yang dipakai Batam sekarang 7 jam lebih cepat dari waktu Greenwich.

Kenapa berubah pada akhir 1981
Malaysia: Ingin menyamakan jam Semenanjung dengan Sabah dan Sarawak.
Singapura: Mengikuti karena hubungannya erat dengan Malaysia, juga supaya pelancong dan pengusaha tidak bingung.`,
    },
    sumber: "National Archives of Singapore, “Press Release on Time Zone Adjustment, 1981”; Kenneth Tay, “Daylight Robbery”, BiblioAsia, Oktober–Desember 2025; Keputusan Presiden Nomor 41 Tahun 1987",
  },
  {
    slug: "seberapa-panjang-landasan-hang-nadim",
    judul: "Seberapa Panjang Landasan Hang Nadim?",
    ringkasan: "Landasan Bandara Hang Nadim di Batam panjangnya 4.025 meter, 25 meter lebih panjang daripada landasan komersial Changi.",
    topik: "Transportasi",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/landasan-hang-nadim.webp",
      w: 1080,
      h: 6120,
      sampul: "/grafis/infografik/landasan-hang-nadim-sampul.webp",
      deskripsi: `Hang Nadim dan Changi, dalam meter
Hang Nadim, Batam: 4.025.
Changi, Singapura: 4.000.
Panjang gambar sebanding dengan panjang landasannya.

Dipanjangkan sedikit demi sedikit, dalam meter
1970-an: 700.
1983: 1.850.
1984: 2.500.
1988: 3.600.
1995: 4.025.
Tahun dan ukurannya menurut Suwarso, pemimpin badan usaha bandara itu pada 2020.

Landasan terpanjang di beberapa bandara Indonesia, dalam meter
Hang Nadim: 4.025.
Kualanamu: 3.750.
Soekarno-Hatta: 3.660.
Frans Kaisiepo, Biak: 3.570.
Lombok: 3.300.
Yogyakarta: 3.250.
Sultan Hasanuddin: 3.202.
Tujuh teratas dari 67 bandara yang datanya kami periksa.

Pesawat tujuan Singapura mendarat di Batam
Oktober 2022: Dari London. Cuaca Batam ikut memburuk, dan tiga kali pendaratan dibatalkan.
5 Mei 2026: Dari Guangzhou, 301 penumpang. Tiba di Changi hampir empat jam terlambat.
Jumlah semua pengalihan dari Changi ke Batam belum kami temukan.`,
    },
    sumber: "Kementerian Perhubungan, dibuka Desember 2026; Changi Airport Group, 31 Maret 2026; Batam Pos, 17 Juli 2020; FlightGlobal, 3 Oktober 2023; The Straits Times, lewat The Star, 7 Mei 2026",
  },
  {
    slug: "teh-teh-peng-teh-o-peng",
    judul: "Teh, Teh Peng, atau Teh-O-Peng?",
    ringkasan:
      "Tiga sebutan yang mirip di kedai kopi Singapura, tiga isi gelas yang berbeda. Yang terakhir di Batam dikenal sebagai teh obeng.",
    topik: "Makanan",
    tanggal: "2026-12-30",
    penulis: REDAKSI,
    gambar: {
      src: "/grafis/infografik/teh-o-peng.webp",
      w: 1080,
      h: 3574,
      sampul: "/grafis/infografik/teh-o-peng-sampul.webp",
      deskripsi: `Tiga gelas di kedai kopi Singapura
Teh: pakai susu, tanpa es.
Teh peng: pakai susu, pakai es.
Teh-o-peng: tanpa susu, pakai es.

Dari mana nama teh obeng
Teh, o (hitam), dan peng (es) menjadi teh obeng. Menurut Suara Batam, sebutan Hokkien itu dibawa penjaja minuman Tionghoa dari Singapura. Di lidah orang Melayu, o-peng lama-kelamaan menjadi obeng.

Cerita yang lain
Konon, dulu penjual memasukkan es yang berlubang di tengah ke gelas dengan obeng sungguhan. Suara Batam mencatatnya sambil mengakui bahwa kedengarannya aneh.

Kami belum menemukan kajian bahasa yang memastikan asal nama ini.`,
    },
    sumber: "Remember Singapore (2011) dan Suara Batam (2021)",
  },
];
