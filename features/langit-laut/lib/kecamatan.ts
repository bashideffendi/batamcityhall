// ---------------------------------------------------------------------------
// Aturan hujan per kecamatan Kepulauan Riau — fungsi murni, dipakai BERSAMA server
// (lib/echo.ts, pencarian "terakhir hujan") dan klien (lib/status.ts) supaya keduanya tak
// pernah beda.
//
// Dasar hitungan: piksel radar MSS (1 px ≈ 1 km²) yang jatuh di DARATAN tiap kecamatan
// (batas Badan Informasi Geospasial edisi Juni 2026, lib/kecamatan-mask.ts), sesudah gumpalan di
// bawah 10 km² dibuang (lib/gumpalan.ts). Hujan di laut tidak dihitung. Hanya kecamatan yang ≥90% daratannya terjangkau radar yang ikut (Natuna,
// Anambas, Tambelan di luar jangkauan).
// ---------------------------------------------------------------------------

export type RainLevel = "ringan" | "sedang" | "lebat";

/** Kab/kota dalam jangkauan radar, urut tampil (Batam dulu). */
export const KAB_ORDER = ["Batam", "Tanjungpinang", "Bintan", "Karimun", "Lingga"] as const;
export const KOTA_UTAMA = "Batam";

/** Luas (km², 1 desimal) di daratan satu kecamatan pada citra radar terbaru. */
export type KecEcho = {
  /** kode wilayah Kemendagri, mis. "21.71.03" */
  code: string;
  name: string;
  /** kab/kota singkat: "Batam", "Tanjungpinang", "Bintan", "Karimun", "Lingga" */
  kab: string;
  /** luas daratan kecamatan yang terpetakan ke piksel radar */
  land: number;
  /** luas daratan yang terkena hujan (semua kelas), tanpa gumpalan kecil */
  rain: number;
  ringan: number;
  sedang: number;
  lebat: number;
};

/** Kecamatan disebut hujan kalau daratannya yang kena ≥ ini. Bintik lepas sudah dibuang di lib/gumpalan.ts. */
export const KEC_RAIN_MIN_KM2 = 2;

export const kecRainy = (k: KecEcho) => k.rain >= KEC_RAIN_MIN_KM2;

/**
 * Bagian daratan yang harus kena supaya hujannya disebut di seluruh kecamatan dan bidangnya diwarnai (pemilik 31 Des
 * 2026). Di bawah ini ditulis "di sebagian": di petak uji Singapura yang kena 10 sampai 25%, hanya 16% penakarnya basah;
 * yang kena 75% ke atas, 80%.
 */
export const KEC_MENYELURUH = 0.5;
export const kecSebagian = (k: KecEcho) => k.rain < KEC_MENYELURUH * k.land;

/**
 * Kelas hujan kecamatan: kelas tertinggi yang luasnya (dijumlah dari kelas itu ke atas)
 * ≥ ambang. Ambang = 25% daratan kecamatan, dibatasi 2–10 km² — jadi Lubuk Baja (11 km²)
 * cukup ±3 km², Galang atau Lingga yang ratusan km² perlu 10 km². Kalau tak ada, turun kelas.
 */
export function kecLevel(k: KecEcho): RainLevel | null {
  if (!kecRainy(k)) return null;
  const t = Math.min(10, Math.max(2, 0.25 * k.land));
  if (k.lebat >= t) return "lebat";
  if (k.lebat + k.sedang >= t) return "sedang";
  return "ringan";
}

const RANK: Record<RainLevel, number> = { ringan: 1, sedang: 2, lebat: 3 };
export const levelRank = (l: RainLevel | null) => (l ? RANK[l] : 0);

/** Hujan di satu kecamatan: kelasnya, dan apakah hanya mengenai sebagian daratannya. */
export type HujanKec = { level: RainLevel; sebagian: boolean };

/** Kecamatan yang sedang hujan, terderas & terluas dulu. */
export function rainyKec(list: KecEcho[] | undefined): (KecEcho & HujanKec)[] {
  return (list ?? [])
    .map((k) => ({ ...k, level: kecLevel(k), sebagian: kecSebagian(k) }))
    .filter((k): k is KecEcho & HujanKec => k.level !== null)
    .sort((a, b) => levelRank(b.level) - levelRank(a.level) || b.rain - a.rain);
}

/** Cakupan jawaban: Kota Batam saja, atau semua kab/kota Kepri dalam jangkauan radar. */
export type RainScope = "batam" | "kepri";
export const inScope = (k: { kab: string }, scope: RainScope) => scope === "kepri" || k.kab === KOTA_UTAMA;
export const kabRank = (kab: string) => {
  const i = (KAB_ORDER as readonly string[]).indexOf(kab);
  return i < 0 ? 99 : i;
};

// Kecamatan yang sedang hujan: seluruh wilayahnya menjadi merah, seperti di hujandibatam (pemilik 16 Nov 2026:
// "ikutin aja hujandibatam, kecamatan yang hujan areanya jadi merah"). Keputusan akhirnya, kata pemilik sendiri:
// "kecamatan yang hujan areanya jadi merah muda", "merah pastel", "merahnya tipis aja, radar yang harus berada di
// atas, kalau areanya ketutup ya sudah biarkan ketutup warna radarnya". Jadi bidangnya tipis dan di BAWAH citra
// radar, seperti kode hujandibatam. Yang ditolak: bidang merah pekat di atas radar ("makin parah"), dan merah 0,36
// di bawah radar (terlalu tua untuk disebut merah muda). Sesudah tayang dengan 0,22 terang dan 0,28 gelap (angka
// hujandibatam 0,2 dan 0,26), pemilik 17 Nov 2026: "pinknya lebih soft lagi", jadi sekarang lebih tipis daripada
// kode lama. Jangan dinaikkan lagi.
// Satu warna untuk semua kelas hujan; kelasnya ada di label kecamatan dan di panel.
// Sejak 31 Des 2026 hanya kecamatan yang setengah daratannya atau lebih kena hujan yang diwarnai (KEC_MENYELURUH).
//
// Tema gelap memakai merah tua, bukan merah muda (pemilik 17 Nov 2026, sesudah melihat potret tema gelap: "kalau di
// mode gelap masa pakai pink"). Merah yang sama dengan kepekatan tipis di atas darat gelap menjadi ungu kusam, jadi
// warnanya sendiri yang diganti dan kepekatannya lebih tinggi supaya terbaca merah.
export const MERAH_HUJAN = "#E5202B";
export const WARNA_HUJAN: Record<"light" | "dark", string> = { light: MERAH_HUJAN, dark: "#A81C26" };
export const PEKAT_HUJAN: Record<"light" | "dark", number> = { light: 0.13, dark: 0.5 };

/** Saringan dan kepekatan bidang merah muda untuk kecamatan yang hujannya menyeluruh. Fungsi murni supaya bisa dites tanpa peta. */
export function arsiranHujan(hujan: ReadonlyMap<string, HujanKec>, tema: "light" | "dark") {
  const kode = [...hujan].filter(([, k]) => !k.sebagian).map(([code]) => code);
  return {
    saring: ["in", ["get", "code"], ["literal", kode]],
    warna: WARNA_HUJAN[tema === "dark" ? "dark" : "light"],
    kepekatan: kode.length ? PEKAT_HUJAN[tema === "dark" ? "dark" : "light"] : 0,
  };
}
