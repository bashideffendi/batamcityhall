// Susunan halaman Jurnal dan halaman Infografik dari tulisan dan infografik yang sudah terbit.
import type { Infografik } from "@/features/infografik/data";
import type { Tulisan } from "./data";
import { infografikDok } from "./dok";
import { labelTulisan, RUBRIK, type Rubrik } from "./rubrik";

/** Banyaknya tulisan sebelum satu rubrik punya baris sendiri, supaya barisnya selalu penuh. */
export const MIN_BARIS = 3;

export type BarisRubrik = { rubrik: Rubrik; tulisan: Tulisan[] };

/**
 * Susunan halaman Jurnal: tulisan terbaru, baris per rubrik, lalu tulisan dari rubrik yang belum punya baris. Selebihnya
 * ada di halaman rubriknya, jadi tidak ada tulisan yang tidak terjangkau. Tulisan terbaru tidak diulang di baris
 * rubriknya, kecuali bila barisnya jadi tidak penuh.
 */
export function susunJurnal(tulisan: Tulisan[]): { terbaru: Tulisan[]; baris: BarisRubrik[]; lain: Tulisan[] } {
  const terbaru = tulisan.slice(0, 1);
  const baris = RUBRIK.flatMap((rubrik): BarisRubrik[] => {
    const isi = tulisan.filter((t) => t.rubrik === rubrik.nama);
    const sisa = isi.filter((t) => t.slug !== terbaru[0].slug);
    return isi.length < MIN_BARIS
      ? []
      : [{ rubrik, tulisan: (sisa.length < MIN_BARIS ? isi : sisa).slice(0, MIN_BARIS) }];
  });
  if (!baris.length) return { terbaru: tulisan, baris, lain: [] };
  const berbaris = new Set<string>(baris.map((b) => b.rubrik.nama));
  return { terbaru, baris, lain: tulisan.slice(1).filter((t) => !berbaris.has(t.rubrik)) };
}

/** Infografik terbit yang dimuat satu tulisan, menurut urutannya. */
const isiInfografik = (t: Tulisan, menurutSlug: ReadonlyMap<string, Infografik>) =>
  (t.dok ? infografikDok(t.dok) : []).flatMap((s) => menurutSlug.get(s) ?? []);
const petaSlug = (infografik: Infografik[]) => new Map(infografik.map((i) => [i.slug, i]));

/** Alamat tulisan yang memuat infografik. */
export const berinfografik = (infografik: Infografik[], tulisan: Tulisan[]): ReadonlySet<string> => {
  const peta = petaSlug(infografik);
  return new Set(tulisan.filter((t) => isiInfografik(t, peta).length).map((t) => t.slug));
};

/** Tulisan yang memuat satu infografik, terbaru lebih dulu. */
export const tulisanPemuat = (slug: string, tulisan: Tulisan[]) =>
  tulisan.filter((t) => t.dok && infografikDok(t.dok).includes(slug));

export type KartuInfografik = {
  i: Infografik;
  href: string;
  judul: string;
  ringkasan: string;
  label: string;
  tanggal: string;
};

/**
 * Isi halaman Infografik. Infografik di dalam tulisan membuka tulisannya, satu kartu per tulisan dengan infografik
 * pertamanya sebagai gambar. Infografik yang tidak dipakai tulisan mana pun membuka halamannya sendiri.
 */
export function kartuInfografik(infografik: Infografik[], tulisan: Tulisan[]): KartuInfografik[] {
  const peta = petaSlug(infografik);
  const terpakai = new Set<string>();
  const dariTulisan = tulisan.flatMap((t): { urut: string; kartu: KartuInfografik }[] => {
    const isi = isiInfografik(t, peta);
    for (const i of isi) terpakai.add(i.slug);
    if (!isi.length) return [];
    const kartu = {
      i: isi[0],
      href: `/jurnal/${t.slug}`,
      judul: t.judul,
      ringkasan: t.ringkasan,
      label: labelTulisan(t),
      tanggal: t.tanggal,
    };
    return [{ urut: t.waktu ?? t.tanggal, kartu }];
  });
  const sendiri = infografik
    .filter((i) => !terpakai.has(i.slug))
    .map((i) => ({
      urut: i.tanggal,
      kartu: {
        i,
        href: `/infografik/${i.slug}`,
        judul: i.judul,
        ringkasan: i.ringkasan,
        label: i.topik,
        tanggal: i.tanggal,
      },
    }));
  return [...dariTulisan, ...sendiri].sort((a, b) => b.urut.localeCompare(a.urut)).map((x) => x.kartu);
}
