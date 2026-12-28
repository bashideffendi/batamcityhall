// Daftar topik dan pengelompokannya, dipakai halaman. Penentuan topiknya di tentukan-topik.ts, hanya di server.

/** Urutannya dipakai di halaman Dari Media Lain. */
export const TOPIK = [
  { id: "kota", nama: "Kota dan Pemerintahan" },
  { id: "transportasi", nama: "Transportasi dan Feri" },
  { id: "ekonomi", nama: "Ekonomi dan Investasi" },
  { id: "lingkungan", nama: "Lingkungan dan Laut" },
  { id: "peristiwa", nama: "Peristiwa" },
  { id: "budaya", nama: "Budaya" },
  { id: "lain", nama: "Topik Lain" },
] as const;
export type IdTopik = (typeof TOPIK)[number]["id"];

const ID_TOPIK = new Set<string>(TOPIK.map((t) => t.id));
export const topikDikenal = (x: unknown): x is IdTopik => typeof x === "string" && ID_TOPIK.has(x);

/** Berita dikelompokkan menurut topik. Di dalam topik urutannya tidak diubah; topik kosong tidak ikut. */
export function kelompokTopik<T extends { topik?: unknown }>(item: T[], urut: "tetap" | "terbaru" = "tetap") {
  const isi = new Map<IdTopik, T[]>();
  for (const i of item) {
    // Respons lama belum membawa topik.
    const id = topikDikenal(i.topik) ? i.topik : "lain";
    isi.set(id, [...(isi.get(id) ?? []), i]);
  }
  const semua = TOPIK.filter((t) => isi.has(t.id)).map((t) => ({ ...t, item: isi.get(t.id)! }));
  if (urut === "tetap") return semua;
  const ke = [...isi.keys()];
  return semua.sort((a, b) => ke.indexOf(a.id) - ke.indexOf(b.id));
}
