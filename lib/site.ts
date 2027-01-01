// Identitas situs, menu, dan teks wajib. Struktur menu: koreksi pemilik 5 November 2026. Nama Barelang.co: keputusan pemilik 11 November 2026 (sebelumnya Batam City Hall).

import { cariRubrik, LIPUTAN, punyaTulisan } from "@/lib/rubrik";

export const SITE_NAME = "Barelang.co";
/** Tulisan di logo: BARELANG huruf besar tanpa .co, Plus Jakarta Sans (pemilik, 11 Nov 2026). Simbolnya di components/site/Logo.tsx. */
export const SITE_LOGO = "Barelang";
/** Akun resmi, sekaligus cara menghubungi redaksi (1 Jan 2027). Surel pemilik tidak ditampilkan. */
export const AKUN = {
  nama: "@barelang.co",
  instagram: "https://www.instagram.com/barelang.co/",
  threads: "https://www.threads.com/@barelang.co",
  /** Langsung membuka kotak pesan Instagram. */
  pesan: "https://ig.me/m/barelang.co",
};
export const SITE_TAGLINE = "Informasi Kota Batam";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Halaman yang disembunyikan sampai siap (docs/PEDOMAN.md bagian 6). Tetap ada di kode dengan noindex,
 * tidak muncul di menu, beranda, peta, dan sitemap. tests/e2e/situs.spec.ts menjaganya.
 */
export const HALAMAN_TERSEMBUNYI = [
  "/mural",
  "/mural/cara-dibuat",
  "/mural/gcp",
  "/cerita/dulu",
  "/info/warga-baru",
  "/admin",
  "/cerita/rempang",
  "/cerita/kampung-tua/legalitas",
] as const;
export const ROBOTS_TERSEMBUNYI = { index: false, follow: false } as const;
/** Rubrik yang belum punya tulisan tetap bisa dibuka dari menu, tetapi belum perlu masuk mesin pencari. */
export const ROBOTS_KOSONG = { index: false, follow: true } as const;

/** SITE_PRATINJAU=1 saat build: situs pratinjau (mis. Railway) tidak diindeks mesin pencari. */
export const SITE_PRATINJAU = process.env.SITE_PRATINJAU === "1";

/** Formulir warga butuh basis data. Selama belum tersambung, tautan ke formulirnya tidak tampil (PEDOMAN 1.7). */
export const KIRIMAN_AKTIF =
  process.env.NEXT_PUBLIC_BASIS_DATA === "1" || process.env.NEXT_PUBLIC_MODE_CONTOH === "1" || process.env.NODE_ENV !== "production";

export type Bagian = {
  id: string;
  nama: string;
  href: string;
  /** Keterangan singkat di menu ponsel dan halaman pembuka. */
  lede: string;
  /** Awalan alamat yang menandai bagian ini aktif di menu. */
  aktifDi: string[];
  /** Ikon di public/grafis/komik. */
  ikon: string;
  /** Nama halaman depannya di submenu, supaya tidak mengulang nama bagian yang sudah menyala di atasnya. */
  depan?: string;
  /** Kata pencarian tambahan untuk halaman depannya. */
  kata?: string;
  /** Submenu. Kosong bila bagian hanya satu halaman. */
  isi: { label: string; href: string; /** Kata pencarian tambahan. */ kata?: string }[];
};

/** Isinya dari dashboard, jadi menunya baru tampil setelah basis data tersambung. */
const BAGIAN_LOKER: Bagian = {
  id: "loker",
  nama: "Info Loker",
  href: "/loker",
  lede: "Lowongan kerja di Batam",
  aktifDi: ["/loker"],
  ikon: "loker",
  isi: [],
};

// Urutan mengikuti yang paling sering dicari setiap hari, lalu yang dibuka sesekali.
export const BAGIAN: Bagian[] = [
  {
    id: "cuaca",
    nama: "Cuaca",
    href: "/cuaca",
    lede: "Radar hujan, gelombang, peringatan dini, kualitas udara, dan gempa",
    aktifDi: ["/cuaca"],
    ikon: "cerah-berawan",
    depan: "Sekarang",
    isi: [
      { label: "Radar Hujan", href: "/cuaca/hujan", kata: "cuaca mendung" },
      { label: "Tinggi Gelombang", href: "/cuaca/gelombang", kata: "ombak laut" },
      { label: "Peringatan Dini", href: "/cuaca/peringatan", kata: "BMKG badai petir hujan lebat" },
      { label: "Kualitas Udara", href: "/cuaca/udara", kata: "AQI polusi asap kabut PM2.5" },
      { label: "Gempa Terkini", href: "/cuaca/gempa" },
    ],
  },
  {
    id: "cctv",
    nama: "CCTV",
    href: "/cctv",
    lede: "Kamera lalu lintas di jalan utama Batam",
    kata: "macet kamera jalan simpang",
    aktifDi: ["/cctv"],
    ikon: "cctv",
    isi: [],
  },
  {
    id: "transportasi",
    nama: "Transportasi",
    href: "/jalan",
    lede: "Trans Batam, feri, dan pompong",
    aktifDi: ["/jalan"],
    ikon: "bus",
    depan: "Hari Ini",
    isi: [
      { label: "Trans Batam", href: "/jalan/trans-batam", kata: "bus halte koridor rute jadwal tarif" },
      { label: "Feri", href: "/jalan/feri", kata: "jadwal kapal ferry pelabuhan tiket Singapura Johor HarbourFront Tanah Merah" },
      { label: "Pompong", href: "/jalan/pompong", kata: "perahu pulau penyeberangan" },
      { label: "Panduan Menyeberang", href: "/jalan/feri/panduan", kata: "paspor imigrasi visa feri Singapura Johor" },
      { label: "Peta Transportasi", href: "/jalan/peta" },
    ],
  },
  {
    id: "layanan",
    nama: "Layanan Warga",
    href: "/info",
    lede: "Nomor darurat, direktori, dan panduan urusan",
    aktifDi: ["/info"],
    ikon: "dokumen",
    depan: "Semua Layanan",
    isi: [
      { label: "Nomor Darurat", href: "/info/darurat", kata: "polisi ambulans pemadam kebakaran telepon" },
      { label: "Direktori", href: "/info/direktori", kata: "alamat telepon kantor rumah sakit sekolah" },
      { label: "Urusan Tanah dan Rumah", href: "/info/urusan-tanah", kata: "UWTO sertifikat notaris" },
      { label: "Bantuan Hukum", href: "/info/bantuan-hukum", kata: "pengacara advokat" },
      { label: "Jasa Dokumen dan Usaha", href: "/info/jasa-dokumen" },
    ],
  },
  {
    id: "makanan",
    nama: "Tempat Makan",
    href: "/makan",
    lede: "117 tempat makan, dari kopitiam sampai gonggong",
    aktifDi: ["/makan"],
    ikon: "makan",
    depan: "Pilihan",
    isi: [
      { label: "Hidangan", href: "/makan/hidangan" },
      { label: "Kawasan", href: "/makan/kawasan" },
      { label: "Food Court", href: "/makan/food-court", kata: "pujasera hawker kuliner malam" },
      { label: "Panduan", href: "/makan/panduan" },
      { label: "Dekat Feri", href: "/makan/dekat-feri" },
      { label: "Peta", href: "/makan/peta" },
      { label: "Simpanan", href: "/makan/simpanan" },
    ],
  },
  {
    id: "kegiatan",
    nama: "Things to Do",
    href: "/things-to-do",
    lede: "Acara sepanjang tahun dan tempat untuk dikunjungi",
    kata: "wisata liburan pantai konser festival event agenda",
    aktifDi: ["/things-to-do", "/kartu-pos"],
    ikon: "acara",
    depan: "Acara dan Tempat",
    isi: [{ label: "Kartu Pos", href: "/kartu-pos" }],
  },
  {
    id: "berita",
    nama: "Berita",
    href: "/berita",
    lede: "Berita Batam dan judul terbaru dari media lokal",
    aktifDi: ["/berita"],
    ikon: "berita",
    isi: [],
  },
  {
    id: "tulisan",
    nama: "Tulisan Terbaru",
    href: "/jurnal",
    lede: "Semua tulisan Barelang.co",
    aktifDi: ["/jurnal"],
    ikon: "tulisan",
    isi: [],
  },
  {
    id: "infografik",
    nama: "Infografik",
    href: "/infografik",
    lede: "Data Batam dalam satu gambar",
    aktifDi: ["/infografik"],
    ikon: "infografik",
    depan: "Semua Infografik",
    isi: [],
  },
  {
    id: "dataset",
    nama: "Dataset",
    href: "/dataset",
    lede: "Data tentang Kota Batam dari lima portal data, dalam satu tempat",
    aktifDi: ["/dataset"],
    ikon: "dataset",
    isi: [],
  },
  {
    id: "sejarah",
    nama: "Tentang Batam",
    href: "/cerita",
    lede: "Sejarah, kampung tua, nama jalan, dan budaya Melayu",
    aktifDi: ["/cerita"],
    ikon: "sejarah",
    depan: "Semua Topik",
    isi: [
      { label: "Sejarah Batam", href: "/cerita/sejarah" },
      { label: "Kampung Tua", href: "/cerita/kampung-tua" },
      { label: "Nama Jalan", href: "/cerita/nama-jalan" },
      { label: "Budaya Melayu", href: "/cerita/budaya" },
      { label: "Kamus", href: "/cerita/kamus" },
      { label: "Batam dalam Angka", href: "/cerita/angka" },
    ],
  },
  {
    id: "komunitas",
    nama: "Komunitas",
    href: "/komunitas",
    lede: "Komunitas kreatif, olahraga, dan budaya di Batam",
    aktifDi: ["/komunitas"],
    ikon: "komunitas",
    isi: [],
  },
  {
    id: "tukang",
    nama: "Tukang Langganan",
    href: "/tukang",
    lede: "Jasa yang direkomendasikan warga",
    aktifDi: ["/tukang"],
    ikon: "tukang",
    isi: [
      { label: "Daftar Tukang", href: "/tukang" },
      ...(KIRIMAN_AKTIF ? [{ label: "Kirim Rekomendasi", href: "/tukang/rekomendasi" }] : []),
    ],
  },
  ...(KIRIMAN_AKTIF ? [BAGIAN_LOKER] : []),
];

export const bagianDari = (id: string): Bagian => {
  const b = [...BAGIAN, BAGIAN_LOKER].find((x) => x.id === id);
  if (!b) throw new Error(`bagian tidak dikenal: ${id}`);
  return b;
};

/** Bagian yang memuat alamat ini. */
export const bagianDiAlamat = (path: string): Bagian | undefined =>
  BAGIAN.find((b) => b.aktifDi.some((p) => path === p || path.startsWith(`${p}/`)));

/** `induk`: butir yang hanya tampil di submenu saat bagian itu sedang dibuka. Di panel menu semua butir tampil. */
export type ButirMenu = { label: string; href: string; induk?: string };
export type Menu = { id: string; nama: string; href: string; isi: ButirMenu[] };

const tautan = (id: string): ButirMenu => {
  const b = bagianDari(id);
  return { label: b.nama, href: b.href };
};
const isiBagian = (id: string): ButirMenu[] => bagianDari(id).isi.map(({ label, href }) => ({ label, href, induk: id }));
const ALAMAT_ANGKA = "/cerita/angka";
/**
 * Halaman tentang Batam yang berdiri sebagai menu sendiri, tanpa submenu (pemilik, 31 Des 2026). Kamus tidak masuk menu;
 * jalannya dari Budaya Melayu dan Kata Hari Ini di beranda.
 */
const TOPIK = ["/cerita/sejarah", "/cerita/kampung-tua", "/cerita/nama-jalan", "/cerita/budaya"];

const menuBagian = (id: string, isi: ButirMenu[] = isiBagian(id)): Menu => {
  const b = bagianDari(id);
  return { id, nama: b.nama, href: b.href, isi: [{ label: b.depan ?? b.nama, href: b.href }, ...isi] };
};

const menuTopik = (href: string): Menu => {
  const s = bagianDari("sejarah").isi.find((x) => x.href === href);
  if (!s) throw new Error(`halaman tidak dikenal: ${href}`);
  return { id: href.slice("/cerita/".length), nama: s.label, href, isi: [{ label: s.label, href }] };
};

/** Baris hitam di puncak halaman: info kota, tanpa dropdown (pemilik, 30 Des 2026). */
export const MENU_INFO: Menu[] = [
  menuBagian("cuaca"),
  menuBagian("cctv"),
  menuBagian("transportasi"),
  menuBagian("makanan"),
  menuBagian("kegiatan"),
  menuBagian("komunitas"),
  menuBagian("layanan", [
    ...isiBagian("layanan"),
    tautan("tukang"),
    ...isiBagian("tukang").slice(1),
    ...(KIRIMAN_AKTIF ? [tautan("loker")] : []),
  ]),
  ...TOPIK.map(menuTopik),
];

/** Menu utama di sebelah logo: rubrik. Hanya Liputan yang punya dropdown (pemilik, 30 Des 2026). */
export const MENU_RUBRIK: Menu[] = [
  menuBagian("berita"),
  {
    id: "liputan",
    nama: "Liputan",
    href: "/liputan",
    isi: [{ label: "Semua Liputan", href: "/liputan" }, ...LIPUTAN.filter(punyaTulisan).map((r) => ({ label: r.nama, href: r.href }))],
  },
  ...(punyaTulisan(cariRubrik("Opini")!) ? [{ id: "opini", nama: "Opini", href: "/opini", isi: [{ label: "Opini", href: "/opini" }] }] : []),
  menuBagian("infografik", [{ label: "Batam dalam Angka", href: ALAMAT_ANGKA }]),
  menuBagian("dataset"),
];

export const MENU: Menu[] = [...MENU_INFO, ...MENU_RUBRIK];

const cocokAlamat = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** Menu dan butir yang memuat alamat ini. Yang menang alamat terpanjang, jadi /cerita/angka masuk Infografik. */
export function menuDiAlamat(path: string): { menu: Menu; href: string } | undefined {
  return MENU.flatMap((menu) => menu.isi.map((s) => ({ menu, href: s.href })))
    .filter((x) => cocokAlamat(path, x.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/**
 * Isi submenu di halaman ini: butir utama menunya, ditambah halaman di dalam bagian yang sedang dibuka saja, supaya
 * Layanan Warga muat satu baris. Menu yang hanya punya satu halaman tidak punya submenu.
 */
export function submenuDi(path: string): { menu: Menu; href: string; isi: ButirMenu[] } | undefined {
  const kini = menuDiAlamat(path);
  if (!kini || kini.menu.isi.length < 2) return undefined;
  const bagian = bagianDiAlamat(path)?.id;
  return { ...kini, isi: kini.menu.isi.filter((s) => !s.induk || s.induk === bagian) };
}
