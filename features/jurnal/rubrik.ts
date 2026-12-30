// Topik dan label tulisan. Daftar rubriknya di lib/rubrik.ts karena dipakai menu juga. Topik dari daftar tetap, supaya
// satu hal tidak punya dua nama.
import { diKelompok } from "@/lib/rubrik";
import type { Tulisan } from "./data";

export const TOPIK = [
  "Kota",
  "Ekonomi",
  "Transportasi",
  "Lingkungan",
  "Layanan Warga",
  "Makanan",
  "Wisata",
  "Budaya",
] as const;
export type Topik = (typeof TOPIK)[number];

/** Topik hanya menambah keterangan di Berita dan Opini. Nama rubrik lain sudah menyebut topiknya sendiri. */
export const labelTulisan = (t: Pick<Tulisan, "rubrik" | "topik">) =>
  t.topik && (diKelompok(t.rubrik, "berita") || diKelompok(t.rubrik, "opini")) ? `${t.rubrik} · ${t.topik}` : t.rubrik;

/** Penulis atas nama redaksi, bukan orang. */
export const atasNamaRedaksi = (penulis: string) => /^\s*redaksi\b/i.test(penulis);
