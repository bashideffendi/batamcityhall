import { Resolver } from "node:dns/promises";

/**
 * Robot yang mengambil halaman untuk melatih AI, menurut dokumentasi pemiliknya (dibaca 31 Des 2026). Bytespider milik
 * ByteDance tidak berdokumentasi. Robot pencari dan pratinjau tautan sengaja tidak ada di sini: Googlebot, Bingbot,
 * OAI-SearchBot, Claude-SearchBot, Applebot, facebookexternalhit. Google-Extended dan Applebot-Extended hanya tanda
 * izin, tidak memengaruhi hasil pencarian.
 */
export const ROBOT_LATIH_AI = ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Applebot-Extended", "meta-externalagent", "Bytespider"];

// Akhiran nama komputer robot Google menurut petunjuk verifikasinya. googleusercontent.com tidak diterima karena
// server sewaan siapa pun di Google Cloud juga memakainya.
const RUMAH_GOOGLE = /\.(googlebot|google)\.com$/;
const SEJAM = 3_600_000;
const MAKS_INGAT = 500;
const ingat = new Map<string, { asli: boolean; sampai: number }>();

type Dns = Pick<Resolver, "reverse" | "resolve4" | "resolve6">;

const kode = (e: unknown) => (e as NodeJS.ErrnoException).code ?? "";
/** Jawaban pasti bahwa catatannya tidak ada, atau alamatnya tidak sah. Galat lain berarti DNS-nya yang bermasalah. */
const TIDAK_ADA = ["ENOTFOUND", "ENODATA", "EINVAL"];
const kosongBilaTidakAda = (e: unknown): string[] => {
  if (TIDAK_ADA.includes(kode(e))) return [];
  throw e;
};
const bakuIp = (ip: string) => (ip.includes(":") ? new URL(`http://[${ip}]`).hostname : ip);

/**
 * Benar bila pengirimnya memang robot Google. Nama di User-Agent bisa dipalsukan, jadi alamatnya dicocokkan lewat DNS
 * dua arah. Bila DNS-nya sendiri sedang gagal, robotnya dibiarkan lewat supaya perayapan Google tidak terhambat.
 */
export async function robotGoogle(ip: string, userAgent: string, dns: Dns = new Resolver({ timeout: 1500, tries: 1 })): Promise<boolean> {
  if (!/google/i.test(userAgent)) return false;
  const lama = ingat.get(ip);
  if (lama && lama.sampai > Date.now()) return lama.asli;
  let asli = false;
  try {
    for (const nama of (await dns.reverse(ip).catch(kosongBilaTidakAda)).filter((n) => RUMAH_GOOGLE.test(n))) {
      const alamat = await (ip.includes(":") ? dns.resolve6(nama) : dns.resolve4(nama)).catch(kosongBilaTidakAda);
      asli ||= alamat.some((a) => bakuIp(a) === bakuIp(ip));
    }
  } catch {
    return true;
  }
  if (ingat.size >= MAKS_INGAT) ingat.clear();
  ingat.set(ip, { asli, sampai: Date.now() + SEJAM });
  return asli;
}
