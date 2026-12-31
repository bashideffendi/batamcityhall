import kamus from "@/data/budaya/kamus.json";
import tradisi from "@/data/budaya/tradisi_melayu.json";
import { rapiTeks } from "@/features/sejarah/rapi";
import type { KataPublik, KelompokKata, RagamKata } from "./label";

// Pintu keluar data budaya. File JSON mentah memuat catatan penyusun (`catatan_laporan`, kolom `tabel`), jadi halaman
// hanya boleh memakai bentuk publik dari sini. Komponen klien hanya mengimpor tipenya.

export const DATA_DIHIMPUN = "Data dihimpun pada November 2026.";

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

export const PENGANTAR_BUDAYA = {
  // Dua kalimat pertama diambil dari budaya_melayu.md, tes mencocokkannya. "Rekomendasi konten" di berkas itu
  // adalah instruksi penyusun dan tidak ikut tampil.
  tuanRumah: "Batam memang kota pendatang, tetapi “tuan rumah” budayanya Melayu.",
  panggung: "Pemko menjadikan festival Melayu (KSM, Kenduri WBTb, Mandi Safar) sebagai panggung utama kota.",
};

const panjangkanSingkatan = (teks: string) =>
  teks
    .replace(/\bHJB\b/g, "Hari Jadi Batam")
    .replace(/\bKSM\b/g, "Kenduri Seni Melayu")
    .replace(/\bBWR\b/g, "Batam Wonderfood & Art Ramadhan")
    .replace(/\bTBUM\b/g, "Trans Barelang Ultra Marathon");

export const pengantarPublik = (teks: string) => panjangkanSingkatan(teks);

/** Satu label per kartu. Tari Jogi: keberadaannya tercatat, sejarahnya belum, jadi labelnya yang lebih hati-hati. */
function labelStatusTradisi(status: string): { teks: string; nada: "ok" | "caution" } {
  if (status.startsWith("Tercatat") && !status.includes("sejarahnya")) return { teks: "Tercatat", nada: "ok" };
  return { teks: "Belum Terverifikasi", nada: "caution" };
}

const TRADISI_DI_KALENDER: Record<string, string> = {
  "tr-002": "mandi-safar",
  "tr-008": "kenduri-wbtb-kota-batam",
  "tr-009": "festival-lampu-colok",
};

export type TradisiPublik = {
  id: string;
  nama: string;
  penjelasan: string;
  status: { teks: string; nada: "ok" | "caution" };
  kalender: string | null;
};

export function daftarTradisi(): TradisiPublik[] {
  return tradisi.map((t) => ({
    id: t.id,
    nama: t.nama,
    penjelasan: rapiTeks(panjangkanSingkatan(t.penjelasan)),
    status: labelStatusTradisi(t.status),
    kalender: TRADISI_DI_KALENDER[t.id] ?? null,
  }));
}
