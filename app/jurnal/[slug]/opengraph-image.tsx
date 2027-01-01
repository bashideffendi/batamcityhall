import { TULISAN } from "@/features/jurnal/data";
import { semuaTulisan, sumberGambar } from "@/features/konten/baca";
import { repoTayang } from "@/lib/jadwal-repo";
import { kartuBagikan, UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Judul dan ilustrasi tulisan";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
export const revalidate = 3600;

export const generateStaticParams = () => repoTayang(TULISAN, new Date()).map((t) => ({ slug: t.slug }));

export default async function Gambar({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = (await semuaTulisan()).find((x) => x.slug === slug);
  if (!t) return new Response("Tidak ditemukan", { status: 404 });
  return kartuBagikan({ kicker: t.contoh ? "Tulisan Contoh" : t.rubrik, judul: t.judul, gambar: await sumberGambar(t.gambar) });
}
