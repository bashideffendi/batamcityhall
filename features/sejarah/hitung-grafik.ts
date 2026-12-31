// Hitungan grafik murni. Dua metode penduduk tidak pernah disambung jadi satu garis (brief 15).
import type { MetodePenduduk, TitikPenduduk } from "./data";

export const skalaLinear = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

/** Metode yang boleh punya garis. Titik lepas (BP Batam 1965, survei antarsensus, skripsi 2012) berdiri sendiri. */
export const METODE_BERGARIS: MetodePenduduk[] = ["sensus_bps", "registrasi_disdukcapil", "proyeksi_bps"];

/** Sensus sebelum 1999 menghitung kotamadya, belum termasuk Rempang dan Galang, jadi titiknya tidak ikut garis kota. */
const bergaris = (t: TitikPenduduk) =>
  METODE_BERGARIS.includes(t.metode) && !(t.metode === "sensus_bps" && t.tahun < 1999);

export function seriPenduduk(titik: TitikPenduduk[]) {
  return METODE_BERGARIS.map((metode) => ({
    metode,
    titik: titik.filter((t) => t.metode === metode && bergaris(t)).sort((a, b) => a.tahun - b.tahun),
  }));
}

export const titikLepas = (titik: TitikPenduduk[]) => titik.filter((t) => !bergaris(t));

/** Batang dengan ujung data membulat 4 px dan pangkal persegi. */
export function jalurBatang(x: number, y: number, w: number, h: number, r = 4) {
  if (w <= r) return `M${x} ${y}h${w}v${h}h${-w}z`;
  return `M${x} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r * 2}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r)}z`;
}
