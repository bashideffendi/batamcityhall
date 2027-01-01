// Rubrik Barelang.co (pilihan pemilik, 30 Des 2026): Berita, sebelas rubrik di dalam Liputan (Tokoh sejak 2 Jan 2027), dan Opini. Yang belum punya
// tulisan tidak tampil di menu dan pencarian (pemilik menyerahkan pilihannya, 1 Jan 2027), lihat RUBRIK_TAMPIL.
// Infografik punya data sendiri. Sejarah Batam, Kampung Tua, Nama Jalan, dan Budaya Melayu di baris info kota isinya tetap dan bukan rubrik.
// Tanpa impor lain, supaya menu dan dashboard bisa memakainya.

export type Kelompok = "berita" | "liputan" | "opini";
export type Rubrik = {
  id: string;
  nama: string;
  /** Satu baris di halaman rubriknya. */
  ket: string;
  kelompok: Kelompok;
  /** Halaman yang memuat tulisan rubrik ini. */
  href: string;
};

const liputan = (id: string, nama: string, ket: string): Rubrik => ({
  id,
  nama,
  ket,
  kelompok: "liputan",
  href: `/liputan/${id}`,
});

export const LIPUTAN: Rubrik[] = [
  liputan("batam-arus-bawah", "Batam Arus Bawah", "Orang, tempat, dan kebiasaan yang jarang diberitakan"),
  liputan("sejarah", "Sejarah", "Kejadian dan tempat masa lalu di Batam"),
  liputan("tokoh", "Tokoh", "Satu orang, satu cerita, dari raja sampai warga Batam sekarang"),
  liputan("asal-usul", "Asal-Usul", "Asal nama tempat, makanan, dan benda di Batam"),
  liputan("ekonomi-bisnis", "Ekonomi & Bisnis", "Industri, dagang, investasi, dan harga di Batam"),
  liputan("teknologi", "Teknologi", "Perangkat, layanan digital, dan orang yang membuatnya"),
  liputan("otomotif", "Otomotif", "Mobil, motor, bengkel, dan jalanan Batam"),
  liputan("olahraga", "Olahraga", "Pertandingan, klub, dan warga yang berolahraga"),
  liputan("kuliner", "Kuliner", "Masakan Batam, warungnya, dan orang di dapurnya"),
  liputan("seni-budaya", "Seni & Budaya", "Pameran, panggung, tradisi, dan senimannya"),
  liputan("musik-film", "Musik & Film", "Band, konser, film, dan pembuatnya"),
];

export const RUBRIK: Rubrik[] = [
  {
    id: "berita",
    nama: "Berita",
    ket: "Kejadian, keputusan, dan jadwal baru di Batam",
    kelompok: "berita",
    href: "/berita",
  },
  ...LIPUTAN,
  { id: "opini", nama: "Opini", ket: "Pendapat dan esai, atas nama penulisnya", kelompok: "opini", href: "/opini" },
];

/**
 * Nama rubrik yang sudah punya tulisan, dihitung next.config.ts saat build. Kosong berarti semua dianggap punya (tes, dan
 * laptop dengan tulisan contoh). Rubrik yang tulisan pertamanya terbit lewat dashboard masuk menu di build berikutnya;
 * halamannya sendiri langsung berisi.
 */
const TERISI = process.env.NEXT_PUBLIC_RUBRIK_TERISI?.split("|");
export const punyaTulisan = (r: Rubrik) => !TERISI || TERISI.includes(r.nama);
export const RUBRIK_TAMPIL = RUBRIK.filter(punyaTulisan);

export const NAMA_RUBRIK = RUBRIK.map((r) => r.nama);

export const cariRubrik = (nama: string): Rubrik | undefined => RUBRIK.find((r) => r.nama === nama);
export const diKelompok = (nama: string, kelompok: Kelompok) => cariRubrik(nama)?.kelompok === kelompok;
