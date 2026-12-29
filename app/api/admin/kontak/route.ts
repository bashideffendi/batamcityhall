import { aksesAdmin, asalSama } from "@/features/tukang/admin-auth";
import { GalatTidakAda } from "@/features/tukang/galat";
import { bacaJsonTerbatas, jawab, tolak } from "@/features/tukang/http";
import { SkemaKontak } from "@/features/tukang/skema";
import { ambilStore } from "@/features/tukang/store";

/** Kontak lengkap satu pengirim koreksi atau foto lama, dibuka moderator untuk menghubunginya. */
export async function POST(req: Request) {
  if (!asalSama(req) || (await aksesAdmin()) !== "masuk") return tolak(403, "Harus masuk sebagai moderator.");
  const store = ambilStore();
  if (!store) return tolak(503, "Basis data belum tersambung.");

  const hasil = SkemaKontak.safeParse(await bacaJsonTerbatas(req, 1024));
  if (!hasil.success) return tolak(400, "Permintaan tidak dikenal.");

  try {
    return jawab(200, { ok: true, kontak: await store.bacaKontak(hasil.data.jenis, hasil.data.id) });
  } catch (e) {
    if (e instanceof GalatTidakAda) return tolak(404, "Kontaknya sudah dihapus.");
    console.error("Kontak gagal dibaca:", e instanceof Error ? e.message : "galat tidak dikenal");
    return tolak(500, "Kontak gagal dibaca. Coba lagi.");
  }
}
