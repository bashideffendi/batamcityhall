// Dibaca lewat objek env saat jalan, bukan process.env.NEXT_PUBLIC_X langsung, supaya tidak dibekukan saat
// build dan bisa diuji. Modul ini hanya dipakai di server.
import { alamatBasisData } from "@/lib/basisdata-alamat";

export type ModeKiriman = "basisdata" | "contoh" | "mati";

export type Env = Record<string, string | undefined>;

/**
 * - basisdata: DATABASE_URL berisi alamat PostgreSQL.
 * - contoh: DATABASE_URL kosong, dan bukan produksi, atau NEXT_PUBLIC_MODE_CONTOH=1.
 * - mati: selain itu. Termasuk DATABASE_URL yang salah tulis: lebih baik jujur tertutup daripada diam-diam
 *   menampilkan data fiktif di situs yang pemiliknya mengira sudah tersambung.
 */
export function modeKiriman(env: Env = process.env): ModeKiriman {
  if (env.DATABASE_URL) return alamatBasisData(env) ? "basisdata" : "mati";
  if (env.NEXT_PUBLIC_MODE_CONTOH === "1") return "contoh";
  return env.NODE_ENV === "production" ? "mati" : "contoh";
}

export const PESAN_MATI = "Formulir ini belum aktif.";
export const PESAN_MATI_REKOMENDASI = `${PESAN_MATI} Rekomendasi belum dapat dikirim.`;
