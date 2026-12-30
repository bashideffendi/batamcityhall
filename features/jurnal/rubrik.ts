// Pembagian Jurnal (keputusan pemilik 30 Des 2026): rubrik menurut jenis tulisan, topik sebagai label, dan wilayah
// menurut kecamatan. Ketiganya dari daftar tetap, supaya satu hal tidak punya dua nama.
import type { Tulisan } from "./data";

export const RUBRIK = [
  { id: "berita", nama: "Berita", ket: "Kejadian, keputusan, dan jadwal baru di Batam" },
  { id: "telaah", nama: "Telaah", ket: "Arti sebuah aturan, angka, atau kebijakan bagi warga Batam" },
  { id: "sejarah", nama: "Sejarah", ket: "Peristiwa, tempat, dan arsip lama Batam" },
  { id: "cerita-kota", nama: "Cerita Kota", ket: "Orang, tempat, dan kebiasaan di Batam" },
  { id: "kuliner", nama: "Kuliner", ket: "Masakan Batam, warungnya, dan orang di dapurnya" },
  { id: "opini", nama: "Opini", ket: "Pendapat penulis, bukan sikap redaksi" },
] as const;
export type Rubrik = (typeof RUBRIK)[number];
export const NAMA_RUBRIK = RUBRIK.map((r) => r.nama);
export const OPINI = "Opini" satisfies Rubrik["nama"];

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

/** Topik yang sudah tersirat dari nama rubriknya, jadi tidak ditulis lagi. */
const TERSIRAT: Record<string, Topik> = { Kuliner: "Makanan", "Cerita Kota": "Kota" };

export const labelTulisan = (t: Pick<Tulisan, "rubrik" | "topik">) =>
  t.topik && TERSIRAT[t.rubrik] !== t.topik ? `${t.rubrik} · ${t.topik}` : t.rubrik;

/** Penulis atas nama redaksi, bukan orang. */
export const atasNamaRedaksi = (penulis: string) => /^\s*redaksi\b/i.test(penulis);
