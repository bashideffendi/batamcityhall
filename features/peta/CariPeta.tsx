import { cariBertahap, susunKosakata } from "@/lib/kata-dicari";
import type { PinPeta } from "./lapisan";

const MAKS = 6;

const norma = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

const teksPin = (p: PinPeta) => [p.nama, p.lokasi, p.sl, ...p.lain.map((l) => l.nama)].map(norma).join(" | ");

/**
 * Murni supaya bisa dites: cocok di nama, lokasi, jenis, atau tempat lain di titik yang sama. Kata yang tidak berurutan
 * ("barbershop nagoya") dan padanannya ("potong rambut") juga ditemukan.
 */
export function cariPin(pins: PinPeta[], q: string): PinPeta[] {
  const n = norma(q);
  if (n.length < 2) return [];
  const siap = pins.map((p) => ({ p, nama: norma(p.nama), teks: teksPin(p) }));
  const cari = (varian: string[]) => {
    const kata = varian.map((v) => norma(v).split(" "));
    return siap
      .map((s) => ({ ...s, ke: kata.findIndex((k) => k.every((x) => s.teks.includes(x))) }))
      .filter((s) => s.ke >= 0)
      .map((s) => ({ p: s.p, skor: (s.nama.startsWith(n) ? 0 : s.nama.includes(n) ? 1 : 2) + Math.min(s.ke, 1) * 3 }))
      .sort((a, b) => a.skor - b.skor)
      .slice(0, MAKS)
      .map((s) => s.p);
  };
  return cariBertahap(q, cari, (h) => h.length > 0, () => susunKosakata(siap.map((s) => s.teks))).hasil;
}

export type PesanLokasi = { teks: string } | null;
