import kamus from "@/data/budaya/kamus.json";
import tradisi from "@/data/budaya/tradisi_melayu.json";
import warisan from "@/data/budaya/warisan_takbenda.json";
import type { KataPublik, KelompokKata, RagamKata } from "./label";

// Pintu keluar data budaya. File JSON mentah memuat catatan penyusun (`catatan_laporan`, kolom `tabel`), jadi halaman
// hanya boleh memakai bentuk publik dari sini. Komponen klien hanya mengimpor tipenya.

export const DATA_DIHIMPUN = "Data dihimpun pada November 2026.";

/** Tulisan Jurnal tentang satu tradisi. Tautannya baru tampil di kartu setelah tulisannya tayang. */
export const CERITA_TRADISI: Record<string, string> = {
  "tr-004": "peti-mati-raja-ali-haji",
  "tr-005": "makyong-pulau-panjang",
  "tr-007": "tari-jogi-pulau-panjang",
  "tr-014": "nasi-besar-pengantin-batam",
  "tr-017": "jong-batu-besar-angin-utara",
  "tr-024": "resep-lendot",
  "tr-026": "nama-laut-orang-suku-laut",
};

// ---------- Kamus ----------

type KataMentah = (typeof kamus)[number];

const ANGGOTA_KELOMPOK: Record<KelompokKata, string[]> = {
  kota: ["ruli", "UWTO", "UWT", "kampung tua", "Otorita", "FTZ", "Barelang", "BBK", "dataran", "ruko", "ojol"],
  laut: ["pancung", "pompong", "tekong", "hinterland", "mainland", "pelantar", "kelong", "jong"],
  dialek: [
    "aok",
    "awak",
    "tak",
    "tak nak",
    "menyemak",
    "saye",
    "ape",
    "kite",
    "cakap",
    "nak",
    "macam mane",
    "tengok",
    "dah",
    "budak",
    "bini",
    "laki",
    "mak cik",
    "pak cik",
    "cik",
    "kedai",
    "balik kampong",
    "makan angin",
    "pening",
    "kereta",
  ],
  serapan: [
    "teh obeng",
    "lah",
    "alamak",
    "tapau",
    "tauke",
    "angpau",
    "kamsia",
    "kopitiam",
    "kopi O",
    "teh tarik",
    "boleh tahan",
    "jom",
    "sing dollar",
  ],
  kerja: ["kerja PT", "operator", "mess", "shift"],
  budaya: ["tepuk tepung tawar", "tujuh likur", "makan berhidang", "kenduri", "tanjak"],
};

export function kelompokKata(kata: string): KelompokKata {
  for (const [k, isi] of Object.entries(ANGGOTA_KELOMPOK)) if (isi.includes(kata)) return k as KelompokKata;
  throw new Error(`Kata ${kata} belum punya kelompok`);
}

export const ragamKata = (asal: string): RagamKata => (asal.startsWith("Melayu") ? "Melayu" : "Bahasa Batam");

/** Tanda [P] di data berarti pengamatan yang belum divalidasi: istilahnya, atau artinya saja. */
export const belumDiperiksaPenutur = (catatan: string) => catatan.includes("[P]");

// Konteks untuk kata yang bisa salah terbaca. Kamus saat ini tidak memuat istilah etnis lama yang merendahkan.
// Kalau kelak ada, tes `ISTILAH_ETNIS_LAMA` gagal sampai entrinya diberi konteks di sini.
const KONTEKS_KATA: Record<string, string> = {
  "k-008": "Istilah lama. Sebutan sekarang UWT.",
  "k-030": "Dalam bahasa Indonesia baku kata ini juga berarti hamba sahaya. Di sini artinya anak.",
  "k-031": "Ragam kasual. Di situasi resmi pakai istri.",
  "k-032": "Ragam kasual. Di situasi resmi pakai suami.",
};

export const ISTILAH_ETNIS_LAMA = /\b(keling|cina|cino|apek|amoi|bule|negro|kafir|mamak|jawir)\b/i;

export const adaKonteksKata = (id: string) => id in KONTEKS_KATA;

function kataPublik(k: KataMentah): KataPublik {
  const ragam = ragamKata(k.asal);
  return {
    id: k.id,
    kata: k.kata,
    arti: k.arti,
    contoh: k.contoh || null,
    asal: k.asal,
    ragam,
    labelRagam: k.asal === "Melayu Kepri" ? "Melayu Kepri" : ragam,
    kelompok: kelompokKata(k.kata),
    belumDiperiksa: belumDiperiksaPenutur(k.catatan),
    konteks: KONTEKS_KATA[k.id] ?? null,
  };
}

export function daftarKata(): KataPublik[] {
  return kamus.map(kataPublik).sort((a, b) => a.kata.localeCompare(b.kata, "id", { sensitivity: "base" }));
}

// ---------- Budaya Melayu ----------

/** Kategori halaman Budaya Melayu, urutannya sama dengan tombol dan bagian di halaman. */
export const KATEGORI_BUDAYA = [
  { slug: "adat", nama: "Adat dan Upacara" },
  { slug: "permainan", nama: "Permainan Rakyat" },
  { slug: "tari", nama: "Tari dan Teater" },
  { slug: "musik", nama: "Musik" },
  { slug: "sastra", nama: "Sastra" },
  { slug: "busana", nama: "Busana" },
  { slug: "makanan", nama: "Makanan" },
  { slug: "rumah", nama: "Rumah dan Perahu" },
] as const;

export type KategoriBudaya = (typeof KATEGORI_BUDAYA)[number]["slug"];

const TRADISI_DI_KALENDER: Record<string, string> = {
  "tr-002": "mandi-safar",
  "tr-008": "kenduri-wbtb-kota-batam",
  "tr-009": "festival-lampu-colok",
};

type TradisiMentah = {
  id: string;
  nama: string;
  kategori: string;
  penjelasan: string;
  gambar?: string;
  alt?: string;
  fakta?: string[][];
  langkah?: string[];
  bait?: string[][];
  pantun?: string[];
  sumber_url: string[];
};

export type TradisiPublik = Omit<TradisiMentah, "sumber_url" | "kategori"> & {
  kategori: KategoriBudaya;
  /** Jangkar acaranya di Things to Do. */
  acara: string | null;
};

/** Alamat sumber tinggal di file data: halaman tidak menampilkannya (pedoman), tes memastikan tiap entri punya. */
export function daftarTradisi(): TradisiPublik[] {
  return (tradisi as TradisiMentah[]).map((t) => ({
    id: t.id,
    nama: t.nama,
    kategori: t.kategori as KategoriBudaya,
    penjelasan: t.penjelasan,
    gambar: t.gambar,
    alt: t.alt,
    fakta: t.fakta,
    langkah: t.langkah,
    bait: t.bait,
    pantun: t.pantun,
    acara: TRADISI_DI_KALENDER[t.id] ?? null,
  }));
}

/** Warisan Budaya Takbenda Indonesia dari Kepulauan Riau yang dibahas di halaman ini, menurut tahun penetapan. */
export const daftarWarisan = () =>
  (warisan as { tahun: number; nama: string; wilayah: string; unesco?: number }[]).map(({ tahun, nama, wilayah, unesco }) => ({
    tahun,
    nama,
    wilayah,
    unesco: unesco ?? null,
  }));
