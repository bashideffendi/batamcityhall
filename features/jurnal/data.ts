import tulisanRaw from "@/data/jurnal/tulisan.json";
import type { Dok } from "./dok";

export type Tulisan = {
  slug: string;
  judul: string;
  penulis: string;
  /** YYYY-MM-DD */
  tanggal: string;
  /** Jenis tulisan, salah satu RUBRIK di ./rubrik. */
  rubrik: string;
  /** Salah satu TOPIK di ./rubrik. */
  topik?: string;
  /** Kecamatan yang dibahas. Kosong bila tulisannya tentang seluruh Batam. */
  wilayah?: string;
  ringkasan: string;
  gambar: string;
  /** Keterangan di bawah gambar: kredit, dan disebut terang bila dibuat dengan AI. */
  ketGambar?: string;
  /** Isi gambar dalam teks. Kosong untuk ilustrasi yang hanya menghias. */
  altGambar?: string;
  /** Ukuran gambar unggahan. Gambar di repo semuanya 1200 x 800. */
  ukuranGambar?: { w: number; h: number };
  isi: string[];
  /** Isi lengkap dengan subjudul, kutipan, tautan, dan gambar. Hanya tulisan dari dashboard. */
  dok?: Dok;
  /** Waktu terbit lengkap dengan zona. Hanya tulisan dari dashboard. */
  waktu?: string;
  /** Tanggal perubahan isi yang berarti (YYYY-MM-DD). Kosong bila belum pernah berubah. */
  diperbarui?: string;
  /** Dokumen dan tulisan yang dipakai, sebagai teks tanpa tautan. Wajib untuk tulisan di repo. */
  rujukan?: string[];
  /** Halaman lain di situs ini yang dipilih redaksi untuk Baca Juga. */
  terkait?: BacaJuga[];
  /** Tulisan karangan dari ./contoh, hanya di laptop. */
  contoh?: true;
};

export type BacaJuga = { judul: string; href: string; jenis: string };

/** Terbaru lebih dulu. */
export const TULISAN: Tulisan[] = [...(tulisanRaw as Tulisan[])].sort((a, b) => b.tanggal.localeCompare(a.tanggal));

export const cariTulisan = (slug: string) => TULISAN.find((t) => t.slug === slug);

export const KET_ILUSTRASI = "Ilustrasi dibuat dengan AI.";

/** Sampai tiga bacaan lain: pilihan redaksi dulu, lalu tulisan serubrik, tulisan lain, dan infografik. */
export function bacaJuga(
  t: Tulisan,
  semua: Tulisan[],
  infografik: { slug: string; judul: string }[],
  jumlah = 3,
): BacaJuga[] {
  const lain = semua.filter((x) => x.slug !== t.slug);
  const otomatis: BacaJuga[] = [
    ...[...lain.filter((x) => x.rubrik === t.rubrik), ...lain.filter((x) => x.rubrik !== t.rubrik)].map((x) => ({
      judul: x.judul,
      href: `/jurnal/${x.slug}`,
      jenis: x.contoh ? `Contoh · ${x.rubrik}` : x.rubrik,
    })),
    ...infografik.map((i) => ({ judul: i.judul, href: `/infografik/${i.slug}`, jenis: "Infografik" })),
  ];
  // Tulisan dan infografik pilihan bisa ditarik atau berganti judul sesudah dipilih, jadi dicocokkan dengan yang tayang.
  const tayang = new Map(otomatis.map((b) => [b.href, b]));
  const pilihan = (t.terkait ?? []).flatMap((b) => (/^\/(jurnal|infografik)\//.test(b.href) ? (tayang.get(b.href) ?? []) : b));
  return [...new Map([...pilihan, ...otomatis].map((b) => [b.href, b])).values()].slice(0, jumlah);
}

/** Tanggal pendek untuk kartu: 29 Des 2026. */
export const tanggalKartu = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

export const tanggalTulisan = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
