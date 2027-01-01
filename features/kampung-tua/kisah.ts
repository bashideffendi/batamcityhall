// Kampung yang punya kisah dan gambar sendiri. Faktanya dari kartu kampung masing-masing (data/kampung_tua).
/** `tulisan` adalah slug tulisan Jurnal tentang tempat itu. Tautannya baru tampil setelah tulisannya tayang. */
export type KisahKampung = { nama: string; teks: string; gambar: string; alt: string; tulisan?: string };

export const KISAH_KAMPUNG: Record<string, KisahKampung> = {
  "kt-nongsa-pantai": {
    nama: "Nongsa Pantai",
    teks: "Pada 18 Desember 1829 Raja Isa menerima mandat memerintah Nongsa dan sekitarnya. Tanggal itu kini menjadi Hari Jadi Kota Batam, dan nama Nongsa berasal dari panggilannya, Nong Isa.",
    gambar: "/grafis/cerita-nongsa.webp",
    alt: "Laki-laki Melayu di perahu memegang gulungan surat, menghadap kampung di tepi pantai",
    tulisan: "nongsa-dan-mandat-1829",
  },
  "kt-kampung-melayu-batu-besar": {
    nama: "Kampung Melayu",
    teks: "Rumah Limas Potong di kampung ini berdiri sejak 1959 dan kini menjadi cagar budaya.",
    gambar: "/grafis/budaya/rumah-limas-potong.webp",
    alt: "Rumah Limas Potong, rumah kayu Melayu beratap limas",
  },
  "kt-batu-besar": {
    nama: "Batu Besar",
    teks: "Namanya dari batu besar di dekat bibir pantai. Dulu kampung ini menjual kopra, daging kelapa kering, ke Singapura.",
    gambar: "/grafis/kampung-batu-besar.webp",
    alt: "Laki-laki bersarung menjemur belahan kelapa di depan batu besar di pantai",
  },
  "kt-tanjung-bemban": {
    nama: "Tanjung Bemban",
    teks: "Menurut hikayat Sejarah Melayu, Sang Nila Utama berburu pelanduk di sini. Nama kampungnya dari pohon bemban.",
    gambar: "/grafis/kampung-tanjung-bemban.webp",
    alt: "Pemburu Melayu berlutut di depan seekor pelanduk di samping rumpun bemban",
  },
  "kt-tanjung-uma": {
    nama: "Tanjung Uma",
    teks: "Salah satu penjelasan namanya: uma berarti rumah, merujuk rumah panggung di pesisirnya. Di Bukit Kubur warga menggelar jejak tanah, tradisi untuk bayi.",
    gambar: "/grafis/kampung-tanjung-uma.webp",
    alt: "Perempuan membawa baskom ikan di jembatan kayu antara rumah-rumah panggung",
  },
  "kt-tanjung-riau": {
    nama: "Tanjung Riau",
    teks: "Kampung nelayan di atas air. Sekarang ada pelantar lingkar, jalan di atas laut yang mengelilingi kampung, dan taman untuk melihat matahari terbenam.",
    gambar: "/grafis/kampung-tanjung-riau.webp",
    alt: "Kakek bersarung dan seekor kucing duduk memandang laut dari pelantar",
  },
  "kt-bagan": {
    nama: "Bagan",
    teks: "Pada 2016 tim peneliti masih mencatat pohon kelapa berumur lebih dari 80 tahun dan makam keluarga tetua adat. Masjid tuanya bernama At Taubah.",
    gambar: "/grafis/kampung-bagan.webp",
    alt: "Laki-laki berpeci menengadah ke pohon kelapa tinggi di samping masjid kecil",
  },
  "hl-bulang-lintang": {
    nama: "Pulau Bulang Lintang",
    teks: "Sejak 1722 pulau ini menjadi pusat keluarga Temenggung, pejabat tinggi Kesultanan Johor-Riau. Tun Abdul Jamal memerintah dari sini sejak 1757, dan namanya kini dipakai sebuah stadion di Batam.",
    gambar: "/grafis/kampung-bulang-lintang.webp",
    alt: "Bangsawan Melayu berdiri di dermaga menyambut dua pendayung, dengan rumah panggung besar di belakangnya",
  },
  "hl-pulau-buluh": {
    nama: "Pulau Buluh",
    teks: "Di pulau ini ada perigi batu, sumur tua peninggalan Raja Ali Kelana, bangsawan yang mengelola pabrik bata di Batu Aji pada akhir abad ke-19.",
    gambar: "/grafis/kampung-pulau-buluh.webp",
    alt: "Anak perempuan menimba air dari perigi batu, anak laki-laki menunggu dengan dua ember",
  },
  "hl-belakang-padang": {
    nama: "Belakang Padang",
    teks: "Sampai Desember 1983 kantor camat untuk seluruh Pulau Batam ada di sini, di puncak bukit pulau kecil di sebelah barat Batam.",
    gambar: "/grafis/cerita-camat-belakang-padang.webp",
    alt: "Rumah putih beratap merah di puncak bukit, dengan tangga panjang ke bawah",
    tulisan: "belakang-padang-pusat-batam",
  },
};
