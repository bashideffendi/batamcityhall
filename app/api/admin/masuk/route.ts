import { cookies } from "next/headers";
import {
  asalSama,
  diRailway,
  KUKI_ADMIN,
  KUKI_CONTOH,
  nilaiKukiContoh,
  opsiKukiAdmin,
  sandiContoh,
  sandiContohBenar,
} from "@/features/tukang/admin-auth";
import { keluarAkun, masukAkun } from "@/features/tukang/akun-admin";
import { buatBatasLaju, ipDari } from "@/features/tukang/batas-laju";
import { bacaJsonTerbatas, jawab, tolak } from "@/features/tukang/http";
import { modeKiriman } from "@/features/tukang/mode";
import { SkemaMasuk } from "@/features/tukang/skema";
import { ambilBasisData } from "@/lib/basisdata";

const batas = buatBatasLaju(10, 10 * 60 * 1000);
// Longgar hanya untuk dev dan e2e. Di Railway mode contoh tetap memakai batas ketat.
const batasContoh = buatBatasLaju(5000, 10 * 60 * 1000);
const GAGAL = "Gagal masuk. Periksa isian Anda.";

export async function POST(req: Request) {
  const mode = modeKiriman();
  if (mode === "mati" || !asalSama(req)) return tolak(403, "Admin tertutup.");
  if (!(mode === "contoh" && !diRailway() ? batasContoh : batas)(ipDari(req))) return tolak(429, "Terlalu banyak percobaan.");

  const hasil = SkemaMasuk.safeParse(await bacaJsonTerbatas(req, 4096));
  if (!hasil.success) return tolak(400, GAGAL);
  const { email, kata_sandi } = hasil.data;

  const db = ambilBasisData();
  if (!db) {
    if (!sandiContoh()) return tolak(403, "Admin tertutup.");
    if (!sandiContohBenar(kata_sandi)) return tolak(401, GAGAL);
    (await cookies()).set(KUKI_CONTOH, nilaiKukiContoh(), opsiKukiAdmin(req));
    return jawab(200, { ok: true });
  }

  if (!email) return tolak(400, GAGAL);
  try {
    const token = await masukAkun(db, email, kata_sandi);
    if (!token) return tolak(401, GAGAL);
    (await cookies()).set(KUKI_ADMIN, token, opsiKukiAdmin(req));
  } catch (e) {
    console.error("Masuk admin gagal:", e instanceof Error ? e.message : "galat tidak dikenal");
    return tolak(503, "Basis data sedang tidak tersambung. Coba lagi nanti.");
  }
  return jawab(200, { ok: true });
}

export async function DELETE(req: Request) {
  if (!asalSama(req)) return tolak(403, "Ditolak.");
  const kuki = await cookies();
  const token = kuki.get(KUKI_ADMIN)?.value;
  kuki.delete(KUKI_CONTOH);
  kuki.delete(KUKI_ADMIN);
  const db = ambilBasisData();
  // Kukinya tetap terhapus walau basis data mati. Sesinya sendiri berakhir paling lama 8 jam kemudian.
  if (db) await keluarAkun(db, token).catch((e) => console.error("Sesi admin gagal dihapus:", e instanceof Error ? e.message : "galat tidak dikenal"));
  // Salinan halaman admin di cache HTTP peramban ikut dihapus.
  return Response.json({ ok: true }, { headers: { "Clear-Site-Data": '"cache"' } });
}
