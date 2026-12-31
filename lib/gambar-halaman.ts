// Gambar untuk halaman yang bukan tulisan: kartu Baca Juga dan gambar bagikan (WhatsApp, Instagram, X).

export type GambarHalaman = {
  /** Berkas di public/. */
  src: string;
  /** Ikon berlatar tembus, digambar utuh di tengah. Selebihnya ilustrasi yang mengisi kotaknya. */
  ikon?: true;
  /** Tepi kiri potongan tegaknya di kartu bagikan, 0 sampai 1 dari lebar gambar, supaya tokohnya tidak terpotong. */
  mulai?: number;
};

const komik = (nama: string, mulai?: number): GambarHalaman => ({ src: `/grafis/sampul-komik/${nama}.webp`, mulai });
const ikon = (nama: string): GambarHalaman => ({ src: `/grafis/komik/${nama}.webp`, ikon: true });

/** Awal alamat halaman dan gambarnya. Yang lebih panjang menang. */
export const GAMBAR_HALAMAN: Record<string, GambarHalaman> = {
  "/cuaca": komik("hujan", 0.02),
  "/cuaca/gelombang": komik("laut", 0.08),
  "/cuaca/udara": ikon("udara"),
  "/cuaca/gempa": ikon("gempa"),
  "/cctv": ikon("cctv"),
  "/jalan": komik("jalan", 0.15),
  "/jalan/feri": komik("pelabuhan", 0.12),
  "/jalan/trans-batam": { src: "/grafis/cerita-koridor-7.webp", mulai: 0 },
  // Peta di gambar umumnya peta Koridor 7, jadi koridor lain memakai gambar bus saja.
  "/jalan/trans-batam/k4": { src: "/grafis/cerita-koridor-4.webp", mulai: 0 },
  "/jalan/trans-batam/k7": { src: "/grafis/cerita-koridor-7.webp", mulai: 0 },
  "/jalan/trans-batam/koridor": ikon("bus"),
  "/jalan/pompong": ikon("pompong"),
  "/makan": komik("makan", 0.03),
  "/things-to-do": ikon("acara"),
  "/komunitas": ikon("komunitas"),
  "/info": ikon("direktori"),
  "/info/darurat": ikon("darurat"),
  "/info/urusan-tanah": ikon("rumah"),
  "/info/bantuan-hukum": ikon("hukum"),
  "/cerita": ikon("sejarah"),
  "/cerita/sejarah": { src: "/grafis/cerita-nongsa.webp", mulai: 0.1 },
  "/cerita/budaya": { src: "/grafis/budaya/zapin.webp" },
  "/cerita/kampung-tua": { src: "/grafis/budaya/rumah-limas-potong.webp" },
  "/cerita/nama-jalan": ikon("penanda"),
  "/cerita/kamus": ikon("kamus"),
  "/cerita/angka": ikon("angka"),
  "/berita": ikon("berita"),
  "/liputan": komik("tulisan"),
  "/jurnal": komik("tulisan"),
  "/opini": ikon("opini"),
  "/tukang": ikon("tukang"),
  "/dataset": ikon("dataset"),
  "/infografik": ikon("infografik"),
  "/kartu-pos": ikon("kartu-pos"),
};

export function gambarHalaman(href: string): GambarHalaman | undefined {
  const path = href.split(/[?#]/)[0];
  const awal = Object.keys(GAMBAR_HALAMAN)
    .filter((a) => path === a || path.startsWith(`${a}/`))
    .sort((a, b) => b.length - a.length)[0];
  return awal ? GAMBAR_HALAMAN[awal] : undefined;
}
