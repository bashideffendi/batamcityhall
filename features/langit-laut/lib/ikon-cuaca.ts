// Dari data cuaca ke ikon komik (public/grafis/komik) dan warna panelnya. Fungsi murni supaya bisa dites.
import type { ForecastSlot } from "./api-types";
import type { RainLevel } from "./kecamatan";
import { titleCase } from "./status";

export type Latar = "cerah" | "malam" | "berawan" | "hujan" | "sedang" | "lebat" | "kabur" | "laut" | "kamera" | "netral";

const JAM_MS = 3600 * 1000;
/** Prakiraan BMKG berjarak 3 jam: slot yang lebih jauh dari ini tidak mewakili keadaan sekarang. */
const JAUH_MS = 3 * JAM_MS;

/** Malam menurut jam WIB: pukul 18.00 sampai 06.00. Hanya untuk memilih gambar matahari atau bulan. */
export function malamWib(ms: number): boolean {
  const jam = new Date(ms + 7 * JAM_MS).getUTCHours();
  return jam < 6 || jam >= 18;
}

/** Uraian BMKG ("Hujan Ringan", "Udara Kabur") menjadi nama ikon. Uraian yang belum dikenal memakai awan. */
export function ikonCuaca(uraian: string, malam = false): string {
  const u = uraian.toLowerCase();
  if (/petir|guntur|badai/.test(u)) return /hujan|badai/.test(u) ? "hujan-petir" : "petir";
  if (/hujan|gerimis/.test(u)) return /lebat|ekstrem/.test(u) ? "hujan-lebat" : /sedang/.test(u) ? "hujan-sedang" : "hujan-ringan";
  if (/asap/.test(u)) return "asap";
  if (/kabut|kabur/.test(u)) return "kabut";
  if (/angin/.test(u)) return "angin";
  if (/mendung|tebal/.test(u)) return "mendung";
  if (/cerah/.test(u)) return `${/berawan/.test(u) ? "cerah-berawan" : "cerah"}${malam ? "-malam" : ""}`;
  return "berawan";
}

/** Ikon hujan menurut radar. null = tidak hujan. */
export const ikonHujan = (level: RainLevel | null) => (level ? `hujan-${level}` : "berawan");

const LATAR: Record<string, Latar> = {
  "hujan-ringan": "hujan",
  "hujan-sedang": "sedang",
  "hujan-lebat": "lebat",
  "hujan-petir": "lebat",
  petir: "lebat",
  kabut: "kabur",
  asap: "kabur",
  mendung: "berawan",
  berawan: "berawan",
  angin: "berawan",
};
export function latarCuaca(ikon: string): Latar {
  if (ikon.endsWith("-malam")) return "malam";
  return LATAR[ikon] ?? "cerah";
}

export type Kondisi = { ikon: string; label: string; latar: Latar };

/** Slot prakiraan yang paling dekat dengan jam sekarang, atau null bila semuanya terlalu jauh. */
export function slotKini(slots: ForecastSlot[] | undefined, now: number): ForecastSlot | null {
  let terbaik: ForecastSlot | null = null;
  let jarak = JAUH_MS;
  for (const s of slots ?? []) {
    const d = Math.abs(Date.parse(s.utc) - now);
    if (d < jarak) {
      jarak = d;
      terbaik = s;
    }
  }
  return terbaik;
}

/**
 * Keadaan sekarang untuk panel besar. Hujan selalu menurut radar, bukan prakiraan. `level` undefined berarti radar belum
 * diketahui: tidak ada tebakan. Bila radar tidak melihat hujan padahal prakiraan menyebut hujan, yang ditulis hasil radar.
 */
export function kondisiKini(level: RainLevel | null | undefined, slot: ForecastSlot | null, now: number): Kondisi | null {
  if (level === undefined) return null;
  if (level) {
    const ikon = ikonHujan(level);
    return { ikon, label: `Hujan ${level}`, latar: latarCuaca(ikon) };
  }
  if (slot && !/hujan|petir|gerimis/i.test(slot.desc)) {
    const ikon = ikonCuaca(slot.desc, malamWib(now));
    return { ikon, label: titleCase(slot.desc), latar: latarCuaca(ikon) };
  }
  return { ikon: "berawan", label: "Tidak hujan", latar: "berawan" };
}
