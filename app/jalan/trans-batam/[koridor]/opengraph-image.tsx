import { koridorDariSlug, nomorKoridor, slugKoridor } from "@/features/jalan/trans-data";
import { kartuHalaman } from "@/lib/bagikan-halaman";
import { GAMBAR_HALAMAN } from "@/lib/gambar-halaman";
import { UKURAN_BAGIKAN } from "@/lib/kartu-bagikan";

export const alt = "Nomor dan nama koridor Trans Batam";
export const size = UKURAN_BAGIKAN;
export const contentType = "image/jpeg";
// Dibuat saat tautannya pertama kali dibagikan, bukan saat build.
export const generateStaticParams = () => [];

export default async function Gambar({ params }: { params: Promise<{ koridor: string }> }) {
  const k = koridorDariSlug((await params).koridor);
  if (!k) return new Response("Tidak ditemukan", { status: 404 });
  const href = `/jalan/trans-batam/${slugKoridor(k.id)}`;
  return kartuHalaman(href in GAMBAR_HALAMAN ? href : "/jalan/trans-batam/koridor", "Trans Batam", `Koridor ${nomorKoridor(k)}: ${k.nama}`);
}
