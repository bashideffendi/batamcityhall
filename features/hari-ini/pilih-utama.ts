import type { Tulisan } from "@/features/jurnal/data";

/** Tulisan yang bergantian di kartu besar beranda. */
export const JUMLAH_UTAMA = 5;
/** Berita yang sudah lewat seminggu tidak lagi dipajang besar. Cerita tidak basi, jadi tidak dibatasi. */
const UMUR_BERITA_HARI = 7;

const mundur = (tanggal: string, hari: number) => new Date(Date.parse(`${tanggal}T00:00:00Z`) - hari * 86_400_000).toISOString().slice(0, 10);

/** Yang terbaru dari tiap rubrik, supaya temanya berselang-seling. `tulisan` sudah urut terbaru di depan. */
export function pilihUtama(tulisan: Tulisan[], hariIni: string, jumlah = JUMLAH_UTAMA): Tulisan[] {
  const batas = mundur(hariIni, UMUR_BERITA_HARI);
  const rubrik = new Set<string>();
  const hasil = tulisan.filter((t) => {
    if (rubrik.size === jumlah || rubrik.has(t.rubrik)) return false;
    if (t.rubrik === "Berita" && t.tanggal < batas) return false;
    rubrik.add(t.rubrik);
    return true;
  });
  return hasil.length ? hasil : tulisan.slice(0, 1);
}
