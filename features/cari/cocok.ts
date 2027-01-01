// Logika pencarian situs, tanpa React supaya bisa dites langsung.
import { ejaanLain } from "@/lib/ejaan";
import type { Bagian } from "@/lib/site";

/** Baris yang tampil lebih dulu, dan tambahannya tiap tombol Tampilkan Lainnya ditekan. */
export const LANGKAH_HASIL = 30;

/** Satu halaman, tulisan, atau infografik. `kata` ikut dicari tetapi tidak tampil. */
export type IsiSitus = { nama: string; href: string; bagian: string; kata?: string };

/** Semua bagian dan submenunya, sebagai daftar yang bisa dicari. */
export function halamanSitus(bagian: Bagian[]): IsiSitus[] {
  return bagian.flatMap((b) => [
    { nama: b.nama, href: b.href, bagian: b.lede, kata: b.kata },
    ...b.isi.filter((s) => s.href !== b.href).map((s) => ({ nama: s.label, href: s.href, bagian: b.nama, kata: s.kata })),
  ]);
}

const rapikan = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const pecah = (q: string) => rapikan(q).split(" ").filter(Boolean);

/** Teks ditambah pasangan ejaannya, supaya "mie lendir" juga menemukan "mi lendir" dan sebaliknya. */
function denganEjaan(s: string): string {
  const lain = (s.match(/[a-z]+/g) ?? []).flatMap((k) => ejaanLain(k) ?? []);
  return lain.length ? `${s} ${lain.join(" ")}` : s;
}

/**
 * Pemeriksa satu kata yang dicari. Katanya harus mengawali sebuah kata di teks, supaya "nasi" tidak menemukan
 * "Internasional". "mi" yang diikuti kata lain harus kata utuh, supaya "mi ayam" bukan "Ayam Minang".
 */
function pemeriksa(k: string, terakhir: boolean): (teks: string) => boolean {
  const aman = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pola = new RegExp(`(?:^|[^a-z0-9])${aman}${!terakhir && ejaanLain(k) ? "(?:[^a-z]|$)" : ""}`);
  return (teks) => pola.test(teks);
}

/** Teks yang sudah dirapikan, supaya ribuan tempat tidak dirapikan ulang tiap huruf diketik. */
export type Siap<T> = { x: T; nama: string; semua: string }[];

/** Anggota pertama dari `teks` adalah namanya. */
export const siapkan = <T>(daftar: T[], teks: (x: T) => string[]): Siap<T> =>
  daftar.map((x) => {
    const bagian = teks(x).map(rapikan);
    return { x, nama: denganEjaan(bagian[0]), semua: denganEjaan(bagian.join(" ")) };
  });

/**
 * Semua kata harus ada. Nama yang memuat semua kata tampil lebih dulu, lalu yang diawali kata pertama. `varian`
 * berisi kata yang diketik lalu padanannya (lib/kata-dicari.ts); yang cocok dengan padanan tampil sesudahnya.
 */
export function cariSiap<T>(daftar: Siap<T>, varian: string[]): T[] {
  const cara = varian.flatMap((q) => {
    const kata = pecah(q);
    if (!kata.length) return [];
    const periksa = kata.map((k, i) => pemeriksa(k, i === kata.length - 1));
    return [{ awal: kata[0], semuaAda: (t: string) => periksa.every((ada) => ada(t)) }];
  });
  const hasil: { x: T; skor: number }[] = [];
  for (const { x, nama, semua } of daftar) {
    const ke = cara.findIndex((c) => c.semuaAda(semua));
    if (ke < 0) continue;
    const { awal, semuaAda } = cara[ke];
    hasil.push({ x, skor: ke * 4 + (semuaAda(nama) ? 0 : 2) + (nama.startsWith(awal) ? 0 : 1) });
  }
  return hasil.sort((a, b) => a.skor - b.skor).map((h) => h.x);
}

export const cariDi = <T>(daftar: T[], q: string, teks: (x: T) => string[]): T[] => cariSiap(siapkan(daftar, teks), [q]);

/** Menu yang membuat sebuah tempat ikut ditemukan, untuk ditulis di barisnya. Kosong bila namanya sudah menjelaskan. */
export function menuCocok(q: string, nama: string, menu: string[] = []): string | undefined {
  const namanya = denganEjaan(rapikan(nama));
  const sisa = pecah(q)
    .map((k) => pemeriksa(k, true))
    .filter((ada) => !ada(namanya));
  let terbaik: { m: string; n: number } | undefined;
  for (const m of menu) {
    const teks = denganEjaan(rapikan(m));
    const n = sisa.filter((ada) => ada(teks)).length;
    if (n > (terbaik?.n ?? 0)) terbaik = { m, n };
  }
  return terbaik?.m;
}
