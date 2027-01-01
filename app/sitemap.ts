import type { MetadataRoute } from "next";
import koridorData from "@/data/trans_batam/koridor.json";
import { DATASET, TEMA as TEMA_DATASET } from "@/features/dataset/data";
import {
  DAFTAR_KATEGORI,
  layakDicari,
  MIN_SUB_DICARI,
  slugKategori,
  slugKecamatan,
  slugSub,
  jenisDiKategori,
  TEMPAT,
} from "@/features/direktori/data";
import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { KAMPUNG } from "@/features/kampung-tua/data";
import { tulisanTerbit } from "@/features/konten/baca";
import { categoryCounts, kawasanBerisi, places } from "@/features/makan/lib/data";
import { semuaSlugHidangan } from "@/features/makan/lib/hidangan";
import { panduan } from "@/features/makan/lib/panduan";
import { TOKOH } from "@/features/nama-jalan/data";
import { KECAMATAN } from "@/lib/data/schema";
import { diKelompok, RUBRIK } from "@/lib/rubrik";
import { BAGIAN, KIRIMAN_AKTIF, SITE_URL } from "@/lib/site";

type Ubah = "hourly" | "weekly" | "monthly";

// Tulisan dari dashboard masuk begitu waktunya terbit, sama dengan halaman Jurnal dan RSS.
export const revalidate = 300;

/** Menu dan submenu sumber utamanya, jadi alamat baru tidak perlu ditulis dua kali. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tulisan = await tulisanTerbit();
  const baris = (daftar: string[], changeFrequency: Ubah, priority: number) =>
    daftar.map((alamat) => ({ url: `${SITE_URL}${alamat}`, changeFrequency, priority }));

  const semua = [
    ...baris(["/"], "hourly", 1),
    ...baris(BAGIAN.map((b) => b.href), "hourly", 0.8),
    ...baris(BAGIAN.flatMap((b) => b.isi.map((s) => s.href)).filter((h) => h !== "/makan/simpanan"), "weekly", 0.7),
    ...baris(["/makan/cara-memilih", "/jalan/feri/panduan"], "weekly", 0.6),
    // Kategori yang belum punya tempat belum perlu diindeks.
    ...baris(semuaSlugHidangan.filter((s) => categoryCounts[s]).map((s) => `/makan/hidangan/${s}`), "monthly", 0.5),
    ...baris(kawasanBerisi.map((a) => `/makan/kawasan/${a.id}`), "monthly", 0.5),
    ...baris(places.map((p) => `/makan/tempat/${p.id}`), "monthly", 0.5),
    ...baris(panduan.map((t) => `/makan/panduan/${t.id}`), "monthly", 0.5),
    ...baris(DAFTAR_KATEGORI.map((k) => `/info/direktori/${slugKategori(k.kategori)}`), "weekly", 0.5),
    ...baris(KECAMATAN.map((k) => `/info/kecamatan/${slugKecamatan(k)}`), "monthly", 0.5),
    ...baris(
      DAFTAR_KATEGORI.flatMap((k) =>
        jenisDiKategori(k.kategori)
          .filter((s) => s.jumlah >= MIN_SUB_DICARI && s.id !== "lainnya")
          .map((s) => `/info/direktori/${slugKategori(k.kategori)}/${slugSub(s.id)}`),
      ),
      "monthly",
      0.5,
    ),
    ...baris(TEMPAT.filter(layakDicari).map((p) => `/info/tempat/${p.id}`), "monthly", 0.4),
    ...baris(KAMPUNG.map((k) => `/cerita/kampung-tua/${k.id}`), "monthly", 0.5),
    ...baris(TOKOH.map((t) => `/cerita/nama-jalan/${t.id}`), "monthly", 0.5),
    ...baris(koridorData.koridor.map((k) => `/jalan/trans-batam/${k.id.toLowerCase()}`), "weekly", 0.5),
    ...tulisan.map((t) => ({ ...baris([`/jurnal/${t.slug}`], "monthly", 0.6)[0], lastModified: t.diperbarui ?? t.tanggal })),
    // Rubrik yang belum punya tulisan tidak didaftarkan.
    ...baris(tulisan.some((t) => diKelompok(t.rubrik, "liputan")) ? ["/liputan"] : [], "weekly", 0.7),
    ...baris(RUBRIK.filter((r) => tulisan.some((t) => t.rubrik === r.nama)).map((r) => r.href), "weekly", 0.6),
    ...INFOGRAFIK_REPO.map((i) => ({ ...baris([`/infografik/${i.slug}`], "monthly", 0.6)[0], lastModified: i.tanggal })),
    ...baris(TEMA_DATASET.map((t) => `/dataset/tema/${t.id}`), "monthly", 0.5),
    ...baris(DATASET.map((d) => `/dataset/${d.slug}`), "monthly", 0.4),
    ...baris(["/tentang", "/kolofon", "/privasi", "/syarat", "/standar-redaksi", "/aksesibilitas"], "monthly", 0.3),
    ...baris(["/log-koreksi"], "weekly", 0.3),
    ...baris(["/kirim-tulisan"], "monthly", 0.5),
    // Formulir warga hanya didaftarkan bila sudah aktif.
    ...baris(KIRIMAN_AKTIF ? ["/kontribusi", "/koreksi", "/tukang/rekomendasi"] : [], "monthly", 0.3),
  ];
  // Alamat ganda, misalnya submenu yang sama dengan bagiannya, cukup sekali.
  return [...new Map(semua.map((b) => [b.url, b])).values()];
}
