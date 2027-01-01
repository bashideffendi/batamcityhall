import type { IsiSitus } from "@/features/cari/cocok";
import { daftarTradisi } from "@/features/budaya/data";
import { DAFTAR_KATEGORI, jenisDiKategori, slugKategori, slugSub } from "@/features/direktori/data";
import { KORIDOR, nomorKoridor, slugKoridor } from "@/features/jalan/trans-data";
import { labelTulisan } from "@/features/jurnal/rubrik";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { kawasanBerisi } from "@/features/makan/lib/data";
import { categoryMap } from "@/features/makan/lib/acuan";
import { semuaSlugHidangan } from "@/features/makan/lib/hidangan";
import { panduan } from "@/features/makan/lib/panduan";
import { TOKOH } from "@/features/nama-jalan/data";
import { BABAK } from "@/features/sejarah/babak";

// Judul semua tulisan, infografik, dan halaman di dalam bagian, untuk kotak cari. Diperbarui bersama tulisannya.
export const revalidate = 300;

export async function GET() {
  const [tulisan, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  const isi: { tulisan: IsiSitus[]; halaman: IsiSitus[] } = {
    tulisan: [
      ...tulisan.map((t) => ({
        nama: t.judul,
        href: `/jurnal/${t.slug}`,
        bagian: labelTulisan(t),
        kata: [t.ringkasan, t.topik, t.wilayah].filter(Boolean).join(" "),
      })),
      ...infografik.map((i) => ({ nama: i.judul, href: `/infografik/${i.slug}`, bagian: "Infografik", kata: `${i.ringkasan} ${i.topik}` })),
    ],
    halaman: [
      ...KORIDOR.map((k) => ({
        nama: `Koridor ${nomorKoridor(k)} Trans Batam`,
        href: `/jalan/trans-batam/${slugKoridor(k.id)}`,
        bagian: k.nama,
        kata: `${k.id} bus halte rute jadwal`,
      })),
      ...semuaSlugHidangan.map((s) => ({ nama: categoryMap[s].name_id, href: `/makan/hidangan/${s}`, bagian: "Hidangan" })),
      ...kawasanBerisi.map((a) => ({ nama: `Tempat Makan di ${a.name}`, href: `/makan/kawasan/${a.id}`, bagian: "Kawasan" })),
      ...panduan.map((p) => ({ nama: p.judul("id"), href: `/makan/panduan/${p.id}`, bagian: "Panduan Makan", kata: p.dek("id") })),
      ...DAFTAR_KATEGORI.flatMap((k) =>
        jenisDiKategori(k.kategori)
          .filter((j) => j.id !== "lainnya")
          .map((j) => ({
            nama: j.nama,
            href: `/info/direktori/${slugKategori(k.kategori)}/${slugSub(j.id)}`,
            bagian: `Direktori ${k.nama}, ${j.jumlah.toLocaleString("id-ID")} tempat`,
          })),
      ),
      ...BABAK.map((b) => ({ nama: b.judul, href: `/cerita/sejarah#${b.id}`, bagian: "Sejarah Batam", kata: b.waktu })),
      ...daftarTradisi().map((t) => ({ nama: t.nama, href: `/cerita/budaya#${t.id}`, bagian: "Budaya Melayu" })),
      ...TOKOH.map((t) => ({ nama: t.nama, href: `/cerita/nama-jalan/${t.id}`, bagian: "Nama Jalan" })),
    ],
  };
  return Response.json(isi);
}
