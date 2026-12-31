import { tokohPerId } from "@/features/nama-jalan/data";
import { kartuHalaman } from "@/lib/bagikan-halaman";
import { UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Nama tokoh yang menjadi nama jalan";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
// Dibuat saat tautannya pertama kali dibagikan, bukan saat build.
export const generateStaticParams = () => [];

export default async function Gambar({ params }: { params: Promise<{ id: string }> }) {
  const t = tokohPerId.get((await params).id);
  if (!t) return new Response("Tidak ditemukan", { status: 404 });
  return kartuHalaman("/cerita/nama-jalan", "Nama Jalan di Batam", t.nama);
}
