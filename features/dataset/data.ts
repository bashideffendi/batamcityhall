// Katalog menu Dataset, disusun scripts/dataset/terbitkan.mjs dari arsip lokal. Hanya di server.
// Keputusan pemilik 9 Nov 2026: penyedia disebut sebagai teks biasa tanpa tautan; berkas mentah tidak ditawarkan
// untuk diunduh sampai penyedia menyatakan izin pakai ulang.
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { bulanDekatAngka, tulisTanggal } from "@/lib/rapi-teks";
import katalog from "@/data/dataset/katalog.json";
import { diagramDari } from "./diagram";
import { tahunDari, type BarisDataset } from "./indeks";

export type Dataset = {
  slug: string;
  judul: string;
  tema: string;
  penyedia: string;
  produsen: string | null;
  jenis: "tabel" | "peta";
  periode: string | null;
  satuan?: string;
  rilis?: string;
  jumlah: number;
  kolom: number;
  geometri?: string[];
  diambil: string | null;
  catatan: string[];
};

export type Tema = { id: string; nama: string };
export type Pratinjau = { kolom: string[]; baris: string[][] };

const K = katalog as { tema: Tema[]; dataset: Dataset[] };

const tahunAkhir = (d: Dataset) => tahunDari(d.periode ?? "").at(-1) ?? 0;
/** Yang terbaru lebih dulu, yang tidak menyebut tahun paling akhir. */
export const DATASET: Dataset[] = [...K.dataset].sort(
  (a, b) => tahunAkhir(b) - tahunAkhir(a) || a.judul.localeCompare(b.judul, "id", { numeric: true }),
);
/** Tema yang punya isi, urut menurut jumlah dataset. */
export const TEMA: (Tema & { jumlah: number })[] = K.tema
  .map((t) => ({ ...t, jumlah: K.dataset.filter((d) => d.tema === t.id).length }))
  .filter((t) => t.jumlah > 0)
  .sort((a, b) => b.jumlah - a.jumlah);
export const PENYEDIA: { nama: string; jumlah: number }[] = [...new Set(K.dataset.map((d) => d.penyedia))]
  .map((nama) => ({ nama, jumlah: K.dataset.filter((d) => d.penyedia === nama).length }))
  .sort((a, b) => b.jumlah - a.jumlah);

export const cariDataset = (slug: string) => DATASET.find((d) => d.slug === slug);
export const temaDari = (id: string) => TEMA.find((t) => t.id === id);
export const datasetDiTema = (id: string) => DATASET.filter((d) => d.tema === id);

/** Gambar tiap tema (components/site/IkonKomik.tsx). */
export const IKON_TEMA: Record<string, string> = {
  ekonomi: "belanja",
  pemerintahan: "museum",
  kependudukan: "komunitas",
  pendidikan: "kamus",
  kesehatan: "darurat",
  "tenaga-kerja": "loker",
  perumahan: "rumah",
  transportasi: "feri",
  wilayah: "peta",
  lingkungan: "udara",
  sosial: "hukum",
  pariwisata: "pantai",
};

/** Pratinjau dibaca dari berkas saat halaman dibangun; tidak dikirim ke peramban sebagai JSON. */
export function pratinjau(slug: string): Pratinjau | null {
  const f = join(process.cwd(), "data", "dataset", "pratinjau", `${slug}.json`);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Pratinjau) : null;
}

const GEOMETRI: Record<string, string> = {
  Point: "titik",
  MultiPoint: "titik",
  LineString: "garis",
  MultiLineString: "garis",
  Polygon: "area",
  MultiPolygon: "area",
};

const bentukPeta = (d: Dataset) =>
  [...new Set((d.geometri ?? []).map((x) => GEOMETRI[x]).filter(Boolean))].join(" dan ") || null;

/** Sebutan satu baris isinya: "baris" untuk tabel, "titik", "garis", atau "area" untuk peta. */
export const sebutanBaris = (d: Dataset) => (d.jenis === "tabel" ? "baris" : (bentukPeta(d) ?? "data"));

/** "12 baris" atau "728 area". */
export const isiRingkas = (d: Dataset) => `${d.jumlah.toLocaleString("id-ID")} ${sebutanBaris(d)}`;

/** "Tabel, 12 baris" atau "Peta, 728 area". */
export const ringkasJenis = (d: Dataset) => `${d.jenis === "tabel" ? "Tabel" : "Peta"}, ${isiRingkas(d)}`;

export const barisDataset = (d: Dataset): BarisDataset => ({
  s: d.slug,
  j: d.judul,
  t: temaDari(d.tema)?.nama ?? "",
  p: d.penyedia,
  d: d.produsen ?? "",
  h: d.periode ?? "",
  i: isiRingkas(d),
});
export const INDEKS: BarisDataset[] = DATASET.map(barisDataset);

/** Kata pembeda sebuah judul, tanpa tahun dan kata yang ada di hampir semua judul. */
const kataJudul = (j: string) =>
  new Set(
    j
      .toLowerCase()
      .replace(/semester\s*\d/g, " ")
      .match(/[a-z]{2,}/g)
      ?.filter(
        (k) =>
          !/^(statistik|statistk|jumlah|data|di|dan|yang|menurut|berdasarkan|berdsarkan|kota|batam|tahun|per|tiap|dari|untuk|semester|bagian)$/.test(
            k,
          ),
      ),
  );
const KATA = new Map(DATASET.map((d) => [d.slug, kataJudul(d.judul)]));

/** Sampai empat dataset setema yang judulnya paling mirip; yang terbaru lebih dulu bila sama miripnya. */
export function serupa(d: Dataset): Dataset[] {
  const a = KATA.get(d.slug)!;
  const terpakai = new Set([`${d.judul}|${d.periode}`]);
  return datasetDiTema(d.tema)
    .filter((x) => x.slug !== d.slug)
    .map((x) => {
      const b = KATA.get(x.slug)!;
      const sama = [...a].filter((k) => b.has(k)).length;
      return { x, skor: sama / (a.size + b.size - sama || 1) };
    })
    .filter((h) => h.skor >= 0.3)
    .sort((p, q) => q.skor - p.skor)
    .map((h) => h.x)
    .filter((x) => !terpakai.has(`${x.judul}|${x.periode}`) && terpakai.add(`${x.judul}|${x.periode}`))
    .slice(0, 4);
}

/** Tiga dataset yang digambar di halaman depan Dataset. Angkanya dibaca dari datasetnya, bukan ditulis di sini. */
const PILIHAN = [
  {
    slug: "statistik-jumlah-penduduk-menurut-jenis-kelamin-dan-kecamatan-di-kot-2",
    judul: "Penduduk per Kecamatan",
    satuan: "Kecamatan",
    warna: 1,
  },
  {
    slug: "luas-tanam-tanaman-buah-buahan-tahun-2024-semester-1",
    judul: "Luas Tanam Buah",
    satuan: "Jenis Buah",
    warna: 2,
  },
  {
    slug: "statistik-jumlah-pencari-kerja-yang-dilatih-dan-bersertifikat-kompet-5",
    judul: "Pencari Kerja yang Dilatih",
    satuan: null,
    warna: 3,
  },
] as const;

export function dataPilihan() {
  return PILIHAN.map((c) => {
    const d = cariDataset(c.slug);
    const p = pratinjau(c.slug);
    const diagram = d && p && diagramDari(d, p);
    if (!diagram) throw new Error(`Data Pilihan tidak bisa digambar: ${c.slug}`);
    return { ...c, diagram };
  });
}

/** Kolom yang kosong di semua baris pratinjau dilepas dari tabel; namanya disebut di bawah judul tabel. */
export function lepasKolomKosong(p: Pratinjau): Pratinjau & { kosong: string[] } {
  const isi = p.kolom.map((_, i) => p.baris.some((b) => b[i].trim() !== ""));
  return {
    kolom: p.kolom.filter((_, i) => isi[i]),
    baris: p.baris.map((b) => b.filter((_, i) => isi[i])),
    kosong: p.kolom.filter((_, i) => !isi[i]),
  };
}

export const tanggalPanjang = (iso: string | null) => {
  if (!iso) return null;
  const [th, bl, tg] = iso.split("-").map(Number);
  return tulisTanggal(th, bl, tg);
};
const BULAN_INGGRIS: Record<string, string> = { May: "Mei", Aug: "Agu", Oct: "Okt", Dec: "Des" };
/** "05 Aug 2024" dari penyedia menjadi "5 Agustus 2024". */
export const tanggalRilis = (s?: string) =>
  s ? bulanDekatAngka(s.replace(/May|Aug|Oct|Dec/, (b) => BULAN_INGGRIS[b])).replace(/^0/, "") : null;
