// Tokoh yang punya kisah singkat dan gambar di halaman Nama Jalan. Faktanya dari kartu tokoh masing-masing (data/tokoh).
/** `tulisan` adalah slug tulisan Jurnal yang berkaitan. Tautannya baru tampil setelah tulisannya tayang. */
export type KisahTokoh = { nama: string; pakai: string; teks: string; gambar: string; alt: string; tulisan?: string };

export const KISAH_TOKOH: Record<string, KisahTokoh> = {
  raja_haji_fisabilillah: {
    nama: "Raja Haji Fisabilillah",
    pakai: "Jembatan Barelang I, Jalan Raja H. Fisabilillah",
    teks: "Panglima yang mengalahkan Belanda di Pulau Penyengat pada Januari 1784. Lima bulan kemudian ia gugur di Teluk Ketapang, Melaka.",
    gambar: "/grafis/tokoh-raja-haji.webp",
    alt: "Panglima Melayu berdiri di haluan perahu perang, menghadap kapal layar besar Belanda",
    tulisan: "raja-haji-pendayung-1784",
  },
  engku_putri: {
    nama: "Engku Putri Raja Hamidah",
    pakai: "Jalan dan Dataran Engku Putri",
    teks: "Permaisuri yang menyimpan regalia, pusaka tanda sahnya seorang sultan. Inggris dan Belanda memintanya, ia menolak.",
    gambar: "/grafis/tokoh-engku-putri.webp",
    alt: "Bangsawan perempuan Melayu duduk di atas peti besar di depan dua pejabat Eropa",
    tulisan: "engku-putri-regalia-penyengat",
  },
  raja_ali_haji: {
    nama: "Raja Ali Haji",
    pakai: "Jembatan Barelang III, Jalan Raja Ali Haji",
    teks: "Cucu Raja Haji, pujangga yang menulis Gurindam Dua Belas.",
    gambar: "/grafis/budaya/gurindam.webp",
    alt: "Kitab terbuka di atas rehal di samping pena dan lampu minyak",
    tulisan: "peti-mati-raja-ali-haji",
  },
  nong_isa: {
    nama: "Nong Isa",
    pakai: "Kecamatan Nongsa, Jalan Raja Isa",
    teks: "Menerima mandat memerintah Nongsa pada 18 Desember 1829, tanggal yang kini menjadi Hari Jadi Kota Batam.",
    gambar: "/grafis/cerita-nongsa.webp",
    alt: "Laki-laki Melayu di perahu memegang gulungan surat, menghadap kampung di tepi pantai",
    tulisan: "nongsa-dan-mandat-1829",
  },
  hang_tuah: {
    nama: "Hang Tuah dan Empat Sahabatnya",
    pakai: "Lima nama jalan",
    teks: "Mereka tokoh Hikayat Hang Tuah dan Sejarah Melayu, kisah tentang Kesultanan Malaka abad ke-15. Apakah mereka benar-benar pernah hidup masih diperdebatkan.",
    gambar: "/grafis/tokoh-hang-tuah.webp",
    alt: "Juru cerita membaca naskah tua, kapal dan seorang pendekar Melayu muncul dari halamannya",
  },
  sultan_mahmud_riayat_syah: {
    nama: "Sultan Mahmud Riayat Syah",
    pakai: "Masjid Sultan Mahmud Riayat Syah",
    teks: "Naik takhta ketika masih kanak-kanak, lalu melawan Belanda dengan perang gerilya di laut.",
    gambar: "/grafis/tokoh-sultan-mahmud.webp",
    alt: "Perahu-perahu Melayu bersembunyi di antara bakau saat kapal Eropa lewat",
    tulisan: "sultan-mahmud-pindah-lingga-1787",
  },
  embung_fatimah: {
    nama: "Tengku Embung Fatimah",
    pakai: "RSUD Embung Fatimah",
    teks: "Perempuan yang memimpin Kesultanan Riau-Lingga pada 1883 sampai 1885, sebelum takhtanya diserahkan kepada putranya.",
    gambar: "/grafis/tokoh-embung-fatimah.webp",
    alt: "Ratu Melayu di singgasana menunjuk putranya untuk duduk di sebelahnya",
  },
  raja_ali_kelana: {
    nama: "Raja Ali Kelana",
    pakai: "Jalan Raja Ali Kelana",
    teks: "Bangsawan Riau-Lingga yang mengelola pabrik bata di Batu Aji sekitar 1896. Batanya dicap BATAM.",
    gambar: "/grafis/cerita-bata-batam.webp",
    alt: "Bata merah bercap BATAM di atas rumput",
    tulisan: "raja-ali-kelana-turki-1904",
  },
  hang_nadim: {
    nama: "Hang Nadim",
    pakai: "Bandara Hang Nadim",
    teks: "Laksamana yang memimpin perlawanan terhadap Portugis setelah Malaka jatuh pada 1511.",
    gambar: "/grafis/cerita-landasan-hang-nadim.webp",
    alt: "Landasan Bandara Hang Nadim dengan seekor kambing di tepinya",
    tulisan: "landasan-hang-nadim-changi",
  },
  ibnu_sutowo: {
    nama: "Ibnu Sutowo",
    pakai: "Jalan Ibnu Sutowo",
    teks: "Direktur Utama Pertamina yang ditugasi mengembangkan Batam pada 1970, lalu memimpin Otorita Batam sampai 1976.",
    gambar: "/grafis/cerita-pertamina-1969.webp",
    alt: "Tiga drum minyak merah dan seekor biawak di pantai",
  },
  bj_habibie: {
    nama: "B.J. Habibie",
    pakai: "Sebutan Jembatan Habibie",
    teks: "Memimpin Otorita Batam sejak 1978 dan menggagas Jembatan Barelang. Nama resmi keenam jembatannya tetap nama tokoh Melayu.",
    gambar: "/grafis/cerita-jembatan-barelang.webp",
    alt: "Jembatan Barelang",
    tulisan: "beda-jembatan-barelang-golden-gate",
  },
};

/** Nama pendek untuk cip. Yang tidak ada di sini memakai nama lengkapnya. */
export const NAMA_PENDEK: Record<string, string> = {
  nong_isa: "Nong Isa",
  temenggung_abdul_jamal: "Temenggung Abdul Jamal",
  engku_putri: "Engku Putri",
  engku_haji_tua: "Engku Haji Tua",
  sultan_mahmud_riayat_syah: "Sultan Mahmud Riayat Syah",
  sultan_abdul_rahman_1: "Sultan Abdul Rahman",
  embung_fatimah: "Embung Fatimah",
  raja_ali_kelana: "Raja Ali Kelana",
  sultan_zainal_abidin_rokan: "Sultan Zainal Abidin",
  raja_kecik: "Raja Kecik",
  laksamana_bintan: "Laksamana Bintan",
  dang_merdu: "Dang Merdu",
  tuanku_tambusai: "Tuanku Tambusai",
  batin_limat: "Batin Limat",
};
