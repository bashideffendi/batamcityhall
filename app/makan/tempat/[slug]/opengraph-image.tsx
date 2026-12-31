import { categoryMap, getPlace } from "@/features/makan/lib/data";
import { grafisHidangan } from "@/features/makan/lib/hidangan";
import { kartuBagikan, UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Nama tempat makan dan gambar hidangannya";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
// Dibuat saat tautannya pertama kali dibagikan, bukan saat build.
export const generateStaticParams = () => [];

export default async function Gambar({ params }: { params: Promise<{ slug: string }> }) {
  const p = getPlace((await params).slug);
  if (!p) return new Response("Tidak ditemukan", { status: 404 });
  return kartuBagikan({ kicker: `${categoryMap[p.category]?.name_id ?? "Tempat Makan"} di Batam`, judul: p.name, gambar: grafisHidangan(p.category), posisi: "ikon" });
}
