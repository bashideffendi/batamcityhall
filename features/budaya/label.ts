// Label dan tipe yang dipakai bersama server dan browser. Berkas ini tidak mengimpor data apa pun,
// jadi aman diimpor komponen klien tanpa membawa file JSON mentah ke browser.

export const KELOMPOK_KATA = [
  { slug: "kota", nama: "Istilah Kota dan Administrasi" },
  { slug: "laut", nama: "Laut dan Pesisir" },
  { slug: "dialek", nama: "Dialek Melayu" },
  { slug: "serapan", nama: "Serapan Singapura, Malaysia, dan Hokkien" },
  { slug: "kerja", nama: "Dunia Kerja Industri" },
  { slug: "budaya", nama: "Budaya dan Acara" },
] as const;
export type KelompokKata = (typeof KELOMPOK_KATA)[number]["slug"];

export const RAGAM_KATA = ["Melayu", "Bahasa Batam"] as const;
export type RagamKata = (typeof RAGAM_KATA)[number];

export type KataPublik = {
  id: string;
  kata: string;
  arti: string;
  contoh: string | null;
  asal: string;
  ragam: RagamKata;
  /** Label ragam di kartu: "Melayu Kepri" hanya bila data memang menulis begitu. */
  labelRagam: string;
  kelompok: KelompokKata;
  /** Entri yang belum diperiksa penutur, diberi tanda bintang (pedoman 3.7). */
  belumDiperiksa: boolean;
  konteks: string | null;
};
