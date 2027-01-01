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
  };
  /** Asal data. */
  sumber?: string;
  /** Halaman tempat datanya lengkap. */
  terkait?: { href: string; teks: string };
};

const REDAKSI = "Redaksi Barelang.co";
/** Semua infografik di repo berukuran sama, 9:16, supaya deretannya rapi dan pas di Story (pemilik, 30 Des 2026). */
const SERAGAM = { w: 1080, h: 1920 };

export const INFOGRAFIK_REPO: Infografik[] = [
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
