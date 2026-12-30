// Menyimpan, menerbitkan, menarik, dan mengembalikan tulisan Jurnal dari dashboard. Aturannya di features/konten/alur-jurnal.ts.
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { jumlahKata } from "@/features/jurnal/dok";
import { GalatAlur, keadaan, simpanIsi, terbitkan, ubahStatus, versiBerikut } from "@/features/konten/alur-jurnal";
import { semuaInfografik } from "@/features/konten/baca";
import { gabungWib, kapanWib, SkemaIsiJurnal, tanggalWib, type BarisJurnal, type JenisVersi, type RingkasVersi } from "@/features/konten/jurnal";
import { ambilKonten, GalatRevisi, GalatSlugGanda } from "@/features/konten/store";
import { aksesAdmin, asalSama } from "@/features/tukang/admin-auth";
import { bacaTeksTerbatas, jawab, tolak } from "@/features/tukang/http";

const MAKS_BYTE = 1_000_000;
const MAKS_VERSI = 100;
const JEDA_SEGARKAN_ULANG_MS = 2500;

const id = z.uuid({ error: "Tulisan tidak dikenal." });
const revisi = z.number().int().positive();
const waktu = z
  .object({
    tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Isi tanggal terbitnya." }),
    jam: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Isi jam terbitnya." }),
  })
  // 31 Februari lolos dari pola di atas tetapi dibaca Date sebagai bulan berikutnya.
  .refine((w) => !Number.isNaN(Date.parse(gabungWib(w.tanggal, w.jam))) && tanggalWib(kapanWib(new Date(gabungWib(w.tanggal, w.jam)))) === w.tanggal, {
    error: "Tanggal itu tidak ada.",
    path: ["tanggal"],
  });

const SkemaAksi = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("simpan"), id: id.nullable(), revisi: revisi.nullable(), isi: SkemaIsiJurnal }),
  z.object({ aksi: z.literal("terbitkan"), id, revisi, waktu: waktu.nullable(), tandai_diperbarui: z.boolean() }),
  z.object({ aksi: z.literal("status"), id, revisi, ke: z.enum(["draf", "tinjau", "ditarik"]) }),
  z.object({ aksi: z.literal("kembalikan"), id, revisi, versi: id }),
  z.object({ aksi: z.literal("hapus"), id }),
]);

const TOLAK_MASUK = "Sesi habis. Masuk lagi di tab lain, lalu simpan ulang.";
const HILANG = "Tulisan ini sudah dihapus.";

/** Semua tempat tulisan tampil, termasuk Baca Juga di tulisan lain, halaman Infografik, dan halaman kecamatan. */
function segarkanHalaman(slug: (string | undefined)[]) {
  const segarkan = () => {
    for (const p of ["/", "/jurnal", "/berita", "/liputan", "/asal-usul", "/opini", "/infografik", "/api/menu", "/rss.xml", "/sitemap.xml"]) revalidatePath(p);
    for (const p of ["/jurnal/[slug]", "/liputan/[rubrik]", "/infografik/[slug]", "/info/kecamatan/[slug]"]) revalidatePath(p, "page");
    for (const s of new Set(slug)) if (s) revalidatePath(`/jurnal/${s}/opengraph-image`);
  };
  segarkan();
  // Halaman yang sedang dirender dengan data lama tersimpan sesudah penyegaran di atas dan bertahan sampai 5 menit.
  after(async () => {
    await new Promise((lanjut) => setTimeout(lanjut, JEDA_SEGARKAN_ULANG_MS));
    segarkan();
  });
}

export async function POST(req: Request) {
  const akses = await aksesAdmin();
  if (!asalSama(req) || akses === "perlu_masuk") return tolak(403, TOLAK_MASUK);
  const store = akses === "masuk" ? await ambilKonten() : null;
  // Bukan 403: layar sunting mencoba menyimpan lagi sendiri sampai basis datanya kembali.
  if (!store) return tolak(503, "Basis data sedang tidak tersambung. Jangan tutup tab ini, lalu coba lagi.");

  let badan: unknown;
  try {
    const teks = await bacaTeksTerbatas(req, MAKS_BYTE);
    if (teks === null) return tolak(413, "Tulisannya terlalu panjang.");
    badan = JSON.parse(teks);
  } catch {
    return tolak(400, "Isian tidak terbaca.");
  }
  const hasil = SkemaAksi.safeParse(badan);
  if (!hasil.success) {
    const galat: Record<string, string> = {};
    for (const g of hasil.error.issues) galat[String(g.path.findLast((p) => typeof p === "string") ?? "_")] ??= g.message;
    return tolak(400, Object.values(galat)[0] ?? "Ada isian yang perlu diperbaiki.", galat);
  }
  const a = hasil.data;
  const kini = new Date();

  try {
    const lama = a.id ? await store.satuJurnal(a.id) : null;
    if (a.id && !lama) return tolak(404, HILANG);

    if (a.aksi === "hapus") {
      await store.hapusJurnal(a.id);
      segarkanHalaman([lama?.tayang?.slug]);
      return jawab(200, { ok: true });
    }

    const [terakhir] = lama ? await store.versiJurnal(lama.id, 1) : [];
    const simpan = async (b: BarisJurnal, jenis: JenisVersi | null) =>
      store.simpanJurnal(b, lama ? a.revisi : null, jenis && versiBerikut(terakhir, b, jenis, kini));

    if (a.aksi === "simpan") {
      const b = simpanIsi(lama, a.isi, kini);
      await simpan(b, "otomatis");
      return jawab(200, { ok: true, keadaan: keadaan(b, kini) });
    }
    if (!lama) return tolak(404, HILANG);

    if (a.aksi === "kembalikan") {
      const versi = await store.satuVersi(lama.id, a.versi);
      if (!versi) return tolak(404, "Versi ini sudah tidak ada.");
      const b = simpanIsi(lama, versi.isi, kini);
      await simpan(b, "kembali");
      return jawab(200, { ok: true, keadaan: keadaan(b, kini), isi: b.kerja });
    }

    if (a.aksi === "terbitkan") {
      const infografikTerbit = (await semuaInfografik()).map((i) => i.slug);
      const waktuTerbit = a.waktu && gabungWib(a.waktu.tanggal, a.waktu.jam);
      const b = terbitkan(lama, { waktu: waktuTerbit, tandaiDiperbarui: a.tandai_diperbarui, infografikTerbit }, kini);
      await simpan(b, b.status === "terjadwal" ? "jadwal" : "terbit");
      segarkanHalaman([lama.tayang?.slug, b.tayang?.slug]);
      return jawab(200, { ok: true, keadaan: keadaan(b, kini) });
    }

    const b = ubahStatus(lama, a.ke, kini);
    await simpan(b, null);
    if (lama.tayang) segarkanHalaman([lama.tayang.slug]);
    return jawab(200, { ok: true, keadaan: keadaan(b, kini) });
  } catch (e) {
    if (e instanceof GalatAlur) return tolak(409, e.message, e.galat);
    if (e instanceof GalatSlugGanda) return tolak(409, e.message, { slug: e.message });
    if (e instanceof GalatRevisi) return jawab(409, { ok: false, pesan: e.message, bentrok: e.revisi });
    console.error("Tulisan gagal disimpan:", e instanceof Error ? e.message : "galat tidak dikenal");
    return tolak(500, "Gagal disimpan. Coba lagi.");
  }
}

/** Riwayat versi satu tulisan, terbaru lebih dulu, tanpa isinya. */
export async function GET(req: Request) {
  const akses = await aksesAdmin();
  if (akses === "perlu_masuk") return tolak(403, TOLAK_MASUK);
  const store = akses === "masuk" ? await ambilKonten() : null;
  if (!store) return tolak(503, "Basis data sedang tidak tersambung.");
  const hasil = id.safeParse(new URL(req.url).searchParams.get("id"));
  if (!hasil.success) return tolak(400, "Tulisan tidak dikenal.");
  try {
    const versi = (await store.versiJurnal(hasil.data, MAKS_VERSI)).map(
      (v): RingkasVersi => ({ id: v.id, jenis: v.jenis, pada: v.pada, judul: v.isi.judul, kata: jumlahKata(v.isi.dok) }),
    );
    return Response.json({ ok: true, versi }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Riwayat gagal dibaca:", e instanceof Error ? e.message : "galat tidak dikenal");
    return tolak(500, "Riwayat gagal dimuat. Coba lagi.");
  }
}
