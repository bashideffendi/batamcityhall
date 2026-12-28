// Angka tiap poster bawaan: angka utama untuk kartu bagikan, dan tabel lengkap untuk halaman infografik. Diambil dari
// data yang sama dengan posternya, jadi tidak bisa berbeda.
import nasional from "@/data/darurat/nomor_darurat_09.json";
import { categories, categoryCounts, places } from "@/features/makan/lib/data";
import { faktaInfografik } from "@/features/sejarah/angka";
import { kaidahJudul } from "@/lib/judul";
import type { IdPoster } from "./data";

export const angkaKe = (s: string) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));

/** Bagian laut dari luas wilayah Kota Batam, dalam persen bulat. */
export function persenLaut(): number {
  const f = faktaInfografik();
  const laut = angkaKe(f.perairan);
  return Math.round((laut / (laut + angkaKe(f.daratan))) * 100);
}

/** Nomor tiga angka yang berlaku nasional. */
export const nomorDarurat = () =>
  (nasional as { nama: string; kontak: string }[]).filter((n) => /^\d{3}$/.test(n.kontak));

/** Kategori Makanan yang punya tempat, terbanyak lebih dulu. */
export const kategoriTerisi = () =>
  [...categories]
    .map((c) => ({ nama: kaidahJudul(c.name_id), nilai: categoryCounts[c.id] ?? 0 }))
    .filter((c) => c.nilai > 0)
    .sort((a, b) => b.nilai - a.nilai || a.nama.localeCompare(b.nama, "id"));

const persen = (n: number, total: number) => `${Math.round((n / total) * 100)}%`;

export type TabelPoster = { kepala: string[]; baris: string[][] };

/** Isi poster dalam tabel. Kolom pertama menjadi kepala baris. */
export function tabelPoster(id: IdPoster): TabelPoster {
  const f = faktaInfografik();
  switch (id) {
    case "penduduk":
      return {
        kepala: ["Tahun", "Penduduk", "Penghitung"],
        baris: [
          ["1965", "Sekitar 6.000", "BP Batam"],
          ["2025", f.dukcapil, "Disdukcapil, semester II"],
          ["2025", f.bps, "BPS, dikutip Wikipedia"],
          ["2025", "1,79 juta", "Databoks, tidak kami pakai"],
        ],
      };
    case "laut":
      return {
        kepala: ["Bagian", "Luas", "Persen"],
        baris: [
          ["Perairan", f.perairan, `±${persenLaut()}%`],
          ["Daratan", f.daratan, `±${100 - persenLaut()}%`],
        ],
      };
    case "wisman": {
      const total = angkaKe(f.wisman);
      const lain = total - angkaKe(f.singapura) - angkaKe(f.malaysia);
      return {
        kepala: ["Asal", "Kunjungan 2025", "Persen"],
        baris: [
          ["Singapura", f.singapura, persen(angkaKe(f.singapura), total)],
          ["Malaysia", f.malaysia, persen(angkaKe(f.malaysia), total)],
          ["Negara lain", lain.toLocaleString("id-ID"), persen(lain, total)],
          ["Semua negara", f.wisman, "100%"],
        ],
      };
    }
    case "darurat":
      return { kepala: ["Nomor", "Layanan"], baris: nomorDarurat().map((n) => [n.kontak, kaidahJudul(n.nama)]) };
    case "makan":
      return { kepala: ["Kategori", "Tempat"], baris: kategoriTerisi().map((k) => [k.nama, String(k.nilai)]) };
  }
}

export function sorotanPoster(id: IdPoster): { angka: string; ket: string } {
  const f = faktaInfografik();
  switch (id) {
    case "penduduk":
      return { angka: f.dukcapil, ket: "penduduk Batam, semester II 2025" };
    case "laut":
      return { angka: `±${persenLaut()}%`, ket: "wilayah Kota Batam adalah laut" };
    case "wisman":
      return { angka: f.wisman, ket: "kunjungan wisman ke Batam, 2025" };
    case "darurat":
      return { angka: nomorDarurat()[0]?.kontak ?? "", ket: "dan nomor darurat lain untuk disimpan" };
    case "makan":
      return { angka: String(places.length), ket: "tempat makan di Batam" };
  }
}
