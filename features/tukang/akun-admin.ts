// Akun dan sesi admin di PostgreSQL. Hanya di server. Akun dibuat lewat `npm run admin`, tidak ada pendaftaran di situs.
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { BasisData } from "@/lib/basisdata";

/** Sesi admin berakhir 8 jam setelah masuk. */
export const SESI_ADMIN_DETIK = 8 * 3600;
export const MIN_SANDI = 12;

// Saran OWASP untuk scrypt: N=2^15, r=8, p=3, sekitar 32 MB per percobaan masuk.
const BIAYA = { N: 2 ** 15, r: 8, p: 3 };
const PANJANG = 32;

const turunkan = (sandi: string, garam: Buffer, biaya: ScryptOptions) =>
  new Promise<Buffer>((beres, gagal) =>
    scrypt(sandi.normalize("NFKC"), garam, PANJANG, { ...biaya, maxmem: 64 * 1024 * 1024 }, (e, kunci) =>
      e ? gagal(e) : beres(kunci),
    ),
  );

export async function hashSandi(sandi: string): Promise<string> {
  const garam = randomBytes(16);
  const kunci = await turunkan(sandi, garam, BIAYA);
  return ["scrypt", BIAYA.N, BIAYA.r, BIAYA.p, garam.toString("base64url"), kunci.toString("base64url")].join("$");
}

export async function sandiCocok(sandi: string, tersimpan: string): Promise<boolean> {
  const [jenis, N, r, p, garam, kunci] = tersimpan.split("$");
  if (jenis !== "scrypt" || !kunci) return false;
  const benar = Buffer.from(kunci, "base64url");
  const coba = await turunkan(sandi, Buffer.from(garam, "base64url"), { N: Number(N), r: Number(r), p: Number(p) });
  return benar.length === coba.length && timingSafeEqual(benar, coba);
}

const tandaDari = (token: string) => createHash("sha256").update(token).digest("hex");
const rapikanEmail = (email: string) => email.trim().toLowerCase();

let hashPalsu: Promise<string> | undefined;

/** Isi kuki sesi baru, atau null bila email atau kata sandinya salah. */
export async function masukAkun(db: BasisData, email: string, sandi: string): Promise<string | null> {
  const [akun] = await db.q<{ email: string; sandi: string }>("select email, sandi from admin_akun where email = $1", [
    rapikanEmail(email),
  ]);
  // Email yang tidak terdaftar tetap menghitung kata sandi, supaya lamanya jawaban tidak membocorkan email mana yang ada.
  const cocok = await sandiCocok(
    sandi,
    akun?.sandi ?? (await (hashPalsu ??= hashSandi(randomBytes(16).toString("hex")))),
  );
  if (!akun || !cocok) return null;
  const token = randomBytes(32).toString("base64url");
  await db.q("delete from admin_sesi where kedaluwarsa <= now()");
  await db.q("insert into admin_sesi (tanda, email, kedaluwarsa) values ($1, $2, now() + make_interval(secs => $3))", [
    tandaDari(token),
    akun.email,
    SESI_ADMIN_DETIK,
  ]);
  return token;
}

export async function sesiSah(db: BasisData, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  return (
    (await db.q("select 1 as ada from admin_sesi where tanda = $1 and kedaluwarsa > now()", [tandaDari(token)]))
      .length > 0
  );
}

export async function keluarAkun(db: BasisData, token: string | undefined): Promise<void> {
  if (token) await db.q("delete from admin_sesi where tanda = $1", [tandaDari(token)]);
}

/** Akun baru, atau kata sandi baru untuk akun yang ada. Semua sesi lamanya berakhir. */
export async function simpanAkun(db: BasisData, email: string, sandi: string): Promise<"baru" | "diubah"> {
  const alamat = rapikanEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alamat)) throw new Error("Tulis alamat email yang benar.");
  if (sandi.length < MIN_SANDI) throw new Error(`Kata sandi paling sedikit ${MIN_SANDI} karakter.`);
  const hash = await hashSandi(sandi);
  return db.transaksi(async (q) => {
    const ada = await q("update admin_akun set sandi = $2 where email = $1 returning email", [alamat, hash]);
    if (!ada.length) await q("insert into admin_akun (email, sandi) values ($1, $2)", [alamat, hash]);
    await q("delete from admin_sesi where email = $1", [alamat]);
    return ada.length ? "diubah" : "baru";
  });
}

export const hapusAkun = async (db: BasisData, email: string): Promise<boolean> =>
  (await db.q("delete from admin_akun where email = $1 returning email", [rapikanEmail(email)])).length > 0;

export const daftarAkun = async (db: BasisData): Promise<string[]> =>
  (await db.q<{ email: string }>("select email from admin_akun order by email")).map((a) => a.email);
