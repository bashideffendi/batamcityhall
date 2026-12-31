import { categoryMap } from "@/features/makan/lib/data";
import { grafisHidangan, kategoriDariSlug } from "@/features/makan/lib/hidangan";
import { kartuBagikan, UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Nama hidangan dan gambarnya";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
// Dibuat saat tautannya pertama kali dibagikan, bukan saat build.
export const generateStaticParams = () => [];

export default async function Gambar({ params }: { params: Promise<{ slug: string }> }) {
  const kategori = kategoriDariSlug((await params).slug);
  if (!kategori) return new Response("Tidak ditemukan", { status: 404 });
  return kartuBagikan({ kicker: "Tempat Makan Batam", judul: categoryMap[kategori].name_id, gambar: grafisHidangan(kategori), posisi: "ikon" });
}
