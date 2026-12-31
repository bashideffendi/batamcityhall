import {
  adalahTerbuka,
  kunciTampil,
  labelSub,
  lokasiTeks,
  punyaHalaman,
  TEMPAT,
  tempatPerId,
  type Place,
} from "@/features/direktori/data";
import { kartuBagikan, UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";
import { SITE_NAME } from "@/lib/site";

export const alt = "Kartu tempat Barelang.co";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
// Kartu tempat dari data terbuka dibuat saat pertama dibagikan, bukan saat build. Id yang tidak dikenal mendapat
// kartu bernama situs (lihat p?.nama di bawah).
export const dynamicParams = true;

export function generateStaticParams() {
  return TEMPAT.filter((p) => punyaHalaman(p) && !adalahTerbuka(p)).map((p) => ({ id: p.id }));
}

/** Ikon di public/grafis/komik/ hanya untuk tempat yang memang serupa gambarnya; yang lain memakai penanda lokasi.
 *  Jenis tempat diperiksa lebih dulu, karena satu kategori bisa berisi pompong, bus, dan pengisian mobil listrik. */
const IKON_JENIS: [RegExp, string][] = [
  [/^pelantar_pompong/, "pompong"],
  [/^(terminal_feri|pelabuhan)/, "feri"],
  [/^(halte|bus)_/, "bus"],
  [/^pasar/, "belanja"],
  [/^buku/, "kamus"],
  [/^pantai$/, "pantai"],
  [/^museum$/, "museum"],
  [/^taman/, "taman"],
];
const IKON_KATEGORI: Record<string, string> = {
  kesehatan: "darurat",
  pertanahan_hukum: "hukum",
  pemerintahan: "dokumen",
  perpustakaan: "kamus",
  olahraga: "olahraga",
  kuliner: "makan",
  kampung_tua: "kampung",
  budaya: "budaya",
};
const ikonTempat = (p: Place) =>
  IKON_JENIS.find(([pola]) => pola.test(p.subkategori ?? ""))?.[1] ?? IKON_KATEGORI[kunciTampil(p.kategori)] ?? "penanda";

export default async function Gambar({ params }: { params: Promise<{ id: string }> }) {
  const p = tempatPerId.get((await params).id);
  return kartuBagikan({
    kicker: p ? [labelSub(p.subkategori), lokasiTeks(p)].filter(Boolean).join(" · ") : "Direktori Batam",
    judul: p?.nama ?? SITE_NAME,
    gambar: `/grafis/komik/${p ? ikonTempat(p) : "penanda"}.webp`,
    posisi: "ikon",
  });
}
