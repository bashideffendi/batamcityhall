import { kampungPerId, lapisanDari } from "@/features/kampung-tua/data";
import { kartuHalaman } from "@/lib/bagikan-halaman";
import { UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Nama kampung";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
// Dibuat saat tautannya pertama kali dibagikan, bukan saat build.
export const generateStaticParams = () => [];

export default async function Gambar({ params }: { params: Promise<{ id: string }> }) {
  const k = kampungPerId.get((await params).id);
  if (!k) return new Response("Tidak ditemukan", { status: 404 });
  return kartuHalaman("/cerita/kampung-tua", lapisanDari(k.id).nama, k.nama);
}
