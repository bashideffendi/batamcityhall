import type { Metadata } from "next";
import HalamanRubrik from "@/features/jurnal/HalamanRubrik";
import { semuaInfografik, semuaTulisan, tulisanKelompok } from "@/features/konten/baca";
import { ROBOTS_KOSONG } from "@/lib/site";

export const revalidate = 300;

const KET = "Asal nama tempat, makanan, dan benda di Batam.";

export async function generateMetadata(): Promise<Metadata> {
  const ada = (await tulisanKelompok("asal-usul")).length > 0;
  return { title: "Asal-Usul", description: KET, ...(ada ? {} : { robots: ROBOTS_KOSONG }) };
}

/** Rubrik Asal-Usul. Halaman yang isinya tetap (sejarah, kampung tua, nama jalan) ada di Tentang Batam, /cerita. */
export default async function AsalUsul() {
  const [semua, tulisan, infografik] = await Promise.all([
    semuaTulisan(),
    tulisanKelompok("asal-usul"),
    semuaInfografik(),
  ]);
  return <HalamanRubrik nama="Asal-Usul" ket={KET} tulisan={tulisan} semua={semua} infografik={infografik} />;
}
