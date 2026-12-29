// Gerbang admin. Hanya di server. Tiga keadaan:
// - basisdata: akun email dan kata sandi di PostgreSQL (akun-admin.ts).
// - contoh: kata sandi dari ADMIN_MODE_CONTOH. Kosong = tertutup.
// - mati: selalu tertutup.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ambilBasisData } from "@/lib/basisdata";
import { SESI_ADMIN_DETIK, sesiSah } from "./akun-admin";
import { modeKiriman, type Env } from "./mode";

export type AksesAdmin = "tertutup" | "perlu_masuk" | "masuk";

export const KUKI_CONTOH = "bch_admin_contoh";
export const KUKI_ADMIN = "bch_admin";

const tandaContoh = (sandi: string, isi = "bch-admin-contoh") => createHmac("sha256", sandi).update(isi).digest("hex");

/**
 * Sandi mode contoh yang berlaku, atau null bila tertutup. Di Railway (situs tayang) mode contoh hanya terjadi bila
 * NEXT_PUBLIC_MODE_CONTOH=1 terpasang. Di sana sandi pendek dianggap salah pasang dan admin tetap tertutup.
 */
export function sandiContoh(env: Env = process.env): string | null {
  const sandi = env.ADMIN_MODE_CONTOH;
  if (!sandi) return null;
  if (diRailway(env) && sandi.length < 16) return null;
  return sandi;
}

export const diRailway = (env: Env = process.env) => Boolean(env.RAILWAY_ENVIRONMENT_ID);

function sama(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Dibandingkan lewat HMAC supaya panjangnya sama dan panjang sandi tidak terbaca dari waktu. */
export function sandiContohBenar(masukan: string, env: Env = process.env): boolean {
  const sandi = sandiContoh(env);
  return Boolean(sandi) && sama(tandaContoh(sandi as string), tandaContoh(masukan));
}

/** Nilai kuki: waktu kedaluwarsa (detik) dan tanda HMAC atasnya. Kuki lama tidak berlaku lagi setelah 8 jam. */
export function kukiContohBenar(nilai: string | undefined, env: Env = process.env, sekarang = Date.now()): boolean {
  const sandi = sandiContoh(env);
  const [sampai, tanda] = nilai?.split(".") ?? [];
  if (!sandi || !sampai || !tanda || !/^\d+$/.test(sampai)) return false;
  if (Number(sampai) * 1000 <= sekarang) return false;
  return sama(tanda, tandaContoh(sandi, `bch-admin-contoh:${sampai}`));
}

export function nilaiKukiContoh(env: Env = process.env, sekarang = Date.now()): string {
  const sampai = String(Math.floor(sekarang / 1000) + SESI_ADMIN_DETIK);
  return `${sampai}.${tandaContoh(sandiContoh(env) as string, `bch-admin-contoh:${sampai}`)}`;
}

/** Wajib dipanggil di tiap halaman dan route admin, bukan hanya di layout. */
export async function aksesAdmin(env: Env = process.env): Promise<AksesAdmin> {
  const mode = modeKiriman(env);
  if (mode === "contoh") {
    if (!sandiContoh(env)) return "tertutup";
    const kuki = await cookies();
    return kukiContohBenar(kuki.get(KUKI_CONTOH)?.value, env) ? "masuk" : "perlu_masuk";
  }
  const db = ambilBasisData(env);
  if (!db) return "tertutup";
  const token = (await cookies()).get(KUKI_ADMIN)?.value;
  try {
    return (await sesiSah(db, token)) ? "masuk" : "perlu_masuk";
  } catch (e) {
    console.error("Sesi admin gagal diperiksa:", e instanceof Error ? e.message : "galat tidak dikenal");
    return "tertutup";
  }
}

/** Permintaan tulis admin harus datang dari situs ini sendiri. Kuki sameSite adalah lapis pertama. */
export function asalSama(req: Request): boolean {
  const asal = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!asal || !host) return false;
  try {
    return new URL(asal).host === host;
  } catch {
    return false;
  }
}

const HOST_LOKAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * Kuki admin hanya dikirim lewat HTTPS, kecuali di komputer sendiri. Alamat permintaan tidak dipakai: di balik proxy,
 * server menerima http, kadang dengan host localhost, walau pembaca memakai https.
 */
export const opsiKukiAdmin = (req: Request) => ({
  httpOnly: true,
  sameSite: "strict" as const,
  secure: req.headers.get("origin")?.startsWith("https://") || !HOST_LOKAL.test(req.headers.get("host") ?? ""),
  path: "/",
  maxAge: SESI_ADMIN_DETIK,
});
