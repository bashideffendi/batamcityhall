import { INFOGRAFIK_REPO } from "@/features/infografik/data";
import { semuaInfografik, sumberGambar } from "@/features/konten/baca";
import { kartuBagikan, UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Judul dan gambar infografik";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
export const revalidate = 3600;

export const generateStaticParams = () => INFOGRAFIK_REPO.map((i) => ({ slug: i.slug }));

export default async function Gambar({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = (await semuaInfografik()).find((x) => x.slug === slug);
  if (!i) return new Response("Tidak ditemukan", { status: 404 });
  return kartuBagikan({
    kicker: `Infografik · ${i.topik}`,
    judul: i.judul,
    gambar: await sumberGambar(i.gambar.sampul ?? i.gambar.src),
    posisi: "utuh",
  });
}
