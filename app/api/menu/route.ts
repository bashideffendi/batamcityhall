import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import type { Tulisan } from "@/features/jurnal/data";
import { salinanKecil } from "@/lib/gambar-kecil";
import { versiIlustrasi } from "@/lib/ilustrasi";
import { diKelompok, LIPUTAN } from "@/lib/rubrik";

// Isi panel menu: empat tulisan terbaru per rubrik. Baru diambil saat menunya ditunjuk, supaya halaman tetap ringan.
export const revalidate = 300;

const JUMLAH = 4;
/** `utuh`: infografik. Posternya panjang, jadi diperkecil dan tidak dipotong. */
export type KartuMenu = { href: string; judul: string; gambar: string; contoh?: true; utuh?: true };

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
    "asal-usul": semua.filter((t) => diKelompok(t.rubrik, "asal-usul")).slice(0, JUMLAH).map(kartu),
    opini: semua.filter((t) => diKelompok(t.rubrik, "opini")).slice(0, JUMLAH).map(kartu),
    infografik: infografik.slice(0, JUMLAH).map((i) => ({
      href: `/infografik/${i.slug}`,
      judul: i.judul,
      gambar: salinanKecil(i.gambar.src) ?? i.gambar.src,
      utuh: true as const,
    })),
    ...Object.fromEntries(LIPUTAN.map((r) => [r.id, semua.filter((t) => t.rubrik === r.nama).slice(0, JUMLAH).map(kartu)])),
  };
  return Response.json(isi);
}
