// Hujan per kecamatan untuk overlay. Sumbernya /api/frames (radar MSS, dihitung per poligon di server).
import type { FramesResponse } from "@/features/langit-laut/lib/api-types";
import { rainyKec, type RainLevel } from "@/features/langit-laut/lib/kecamatan";
import { ageMinutesOf } from "@/features/langit-laut/lib/radar";
import { labelHujan, LIVE_MAX_AGE_MIN } from "@/features/langit-laut/lib/status";

export type KeadaanHujan =
  | { status: "tidak-tersedia"; alasan: string }
  | { status: "tersedia"; umurMenit: number; perKecamatan: Record<string, RainLevel>; /** kecamatan yang hujannya hanya di sebagian daratan */ sebagian: string[] };

const TAK_ADA = "Data radar sedang tidak tersedia. Hujan tidak digambar, bukan berarti cerah.";

/** Jujur: data kosong, basi, atau gagal diurai tidak pernah dibaca sebagai "tidak hujan". */
export function keadaanHujan(frames: FramesResponse | null, gagal: boolean, sekarang: number): KeadaanHujan {
  if (gagal || !frames?.frames?.length) return { status: "tidak-tersedia", alasan: TAK_ADA };
  const umur = ageMinutesOf(frames.frames[frames.frames.length - 1].ts, sekarang);
  if (umur === null || umur > LIVE_MAX_AGE_MIN) {
    return { status: "tidak-tersedia", alasan: "Citra radar terakhir sudah lama. Hujan tidak digambar." };
  }
  if (!frames.echo || !Array.isArray(frames.echo.kec)) return { status: "tidak-tersedia", alasan: TAK_ADA };
  const hujan = rainyKec(frames.echo.kec);
  const perKecamatan = Object.fromEntries(hujan.map((h) => [h.name, h.level]));
  return { status: "tersedia", umurMenit: umur, perKecamatan, sebagian: hujan.filter((h) => h.sebagian).map((h) => h.name) };
}

export function teksHujan(k: KeadaanHujan, namaDiMural: string[]): string {
  if (k.status === "tidak-tersedia") return k.alasan;
  const kena = namaDiMural.filter((n) => k.perKecamatan[n]);
  const sumber = `Perkiraan radar MSS, ${k.umurMenit} menit lalu.`;
  if (!kena.length) return `Radar tidak melihat hujan di kecamatan bagian ini. ${sumber}`;
  return `${kena.map((n) => `${n}: ${labelHujan({ level: k.perKecamatan[n], sebagian: k.sebagian.includes(n) })}`).join(". ")}. ${sumber}`;
}

const KEPADATAN: Record<RainLevel, number> = { ringan: 0.0004, sedang: 0.0008, lebat: 0.0014 };
export const BATAS_PARTIKEL_HP = 600;
export const BATAS_PARTIKEL_LEBAR = 1400;

/** Jumlah garis hujan: luas poligon di layar x intensitas, dengan batas keras. */
export function jumlahPartikel(luasLayarPx: number, level: RainLevel, batas: number): number {
  return Math.min(batas, Math.round(luasLayarPx * KEPADATAN[level]));
}
