import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import type { Tulisan } from "@/features/jurnal/data";
import { salinanKecil } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import { diKelompok, LIPUTAN } from "@/lib/rubrik";

// Isi panel menu: empat tulisan terbaru per rubrik. Baru diambil saat menunya ditunjuk, supaya halaman tetap ringan.
export const revalidate = 300;

const JUMLAH = 4;
const SAMPUL_POSTER = { penduduk: "kampung", laut: "laut", wisman: "pelabuhan", darurat: "jalan", makan: "makan" };
export type KartuMenu = { href: string; judul: string; gambar: string; contoh?: true };

const kartu = (t: Tulisan): KartuMenu => ({
  href: `/jurnal/${t.slug}`,
  judul: t.judul,
  gambar: salinanKecil(t.gambar) ?? versiIlustrasi(t.gambar),
  ...(t.contoh ? { contoh: true as const } : {}),
});

export async function GET() {
  const [semua, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  const isi: Record<string, KartuMenu[]> = {
    berita: semua.filter((t) => diKelompok(t.rubrik, "berita")).slice(0, JUMLAH).map(kartu),
    opini: semua.filter((t) => diKelompok(t.rubrik, "opini")).slice(0, JUMLAH).map(kartu),
    infografik: infografik.slice(0, JUMLAH).map((i) => ({
      href: `/infografik/${i.slug}`,
      judul: i.judul,
      // Infografik bawaan digambar dari data, jadi di menu diwakili gambar yang temanya paling dekat.
      gambar: i.gambar?.src ?? `/grafis/sampul-komik/kecil/${SAMPUL_POSTER[i.poster ?? "penduduk"]}.webp`,
    })),
    ...Object.fromEntries(LIPUTAN.map((r) => [r.id, semua.filter((t) => t.rubrik === r.nama).slice(0, JUMLAH).map(kartu)])),
  };
  return Response.json(isi);
}
