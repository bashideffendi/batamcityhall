import tulisanRaw from "@/data/jurnal/tulisan.json";
import type { Blok, Dok, GambarTulisan } from "./dok";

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
  /** Isi lengkap dengan subjudul, kutipan, tautan, gambar, dan infografik. Tulisan dari dashboard, atau tulisan di repo yang berinfografik. */
  dok?: Dok;
  /** Waktu terbit lengkap dengan zona. Di repo hanya untuk tulisan yang dijadwalkan, lihat lib/jadwal-repo.ts. */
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

/** `gambar` diisi bacaJuga untuk tulisan dan infografik. Halaman lain memakai gambar di ./sampul-bacaan. */
export type BacaJuga = { judul: string; href: string; jenis: string; gambar?: string };

/**
 * Tulisan di repo: paragraf biasa, subjudul, daftar (bahan atau langkah resep), gambar, dan infografik menurut alamatnya.
 * `judul` untuk daftar yang terbagi, misalnya Bumbu Halus di dalam Bahan.
 */
type BlokRepo =
  | string
  | { infografik: string }
  | { gambar: GambarTulisan }
  | { subjudul: string }
  | { daftar: string[]; urut?: boolean; judul?: string };
type TulisanRepo = Omit<Tulisan, "isi" | "dok"> & { isi: BlokRepo[] };

const paragrafDok = (text: string) => ({ type: "paragraph" as const, content: [{ type: "text" as const, text }] });

function dariRepo({ isi, ...t }: TulisanRepo): Tulisan {
  const paragraf = isi.filter((b) => typeof b === "string");
  if (paragraf.length === isi.length) return { ...t, isi: paragraf };
  const content = isi.flatMap((b): Blok | Blok[] => {
    if (typeof b === "string") return paragrafDok(b);
    if ("gambar" in b) return { type: "gambar", attrs: b.gambar };
    if ("infografik" in b) return { type: "infografik", attrs: { slug: b.infografik } };
    if ("subjudul" in b) return { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: b.subjudul }] };
    const daftar: Blok = { type: "daftar", attrs: { urut: b.urut ?? false }, content: b.daftar.map(paragrafDok) };
    return b.judul ? [{ type: "paragraph", content: [{ type: "text", text: b.judul, marks: [{ type: "bold" }] }] }, daftar] : daftar;
  });
  return { ...t, isi: paragraf, dok: { type: "doc", content } };
}

/** Semua tulisan di repo, termasuk yang belum waktunya tayang. Halaman memakai features/konten/baca.ts. Terbaru lebih dulu. */
export const TULISAN: Tulisan[] = (tulisanRaw as TulisanRepo[]).map(dariRepo).sort((a, b) => b.tanggal.localeCompare(a.tanggal));

export const cariTulisan = (slug: string) => TULISAN.find((t) => t.slug === slug);

export const KET_ILUSTRASI = "Ilustrasi dibuat dengan AI.";

/** Sampai tiga bacaan lain: pilihan redaksi dulu, lalu tulisan serubrik, tulisan lain, dan infografik. */
export function bacaJuga(
  t: Tulisan,
  semua: Tulisan[],
  infografik: { slug: string; judul: string; gambar?: { src: string } }[],
  jumlah = 3,
): BacaJuga[] {
  const lain = semua.filter((x) => x.slug !== t.slug);
  // Infografik yang sudah tampil di dalam tulisannya tidak ditawarkan lagi.
  const diTulisan = new Set(t.dok?.content.flatMap((b) => (b.type === "infografik" ? [b.attrs.slug] : [])));
  const otomatis: BacaJuga[] = [
    ...[...lain.filter((x) => x.rubrik === t.rubrik), ...lain.filter((x) => x.rubrik !== t.rubrik)].map((x) => ({
      judul: x.judul,
      href: `/jurnal/${x.slug}`,
      jenis: x.contoh ? `Contoh · ${x.rubrik}` : x.rubrik,
      gambar: x.gambar,
    })),
    ...infografik
      .filter((i) => !diTulisan.has(i.slug))
      .map((i) => ({ judul: i.judul, href: `/infografik/${i.slug}`, jenis: "Infografik", gambar: i.gambar?.src })),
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
