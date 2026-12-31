import type { Metadata } from "next";
import HalamanRubrik from "@/features/jurnal/HalamanRubrik";
import { semuaInfografik, tulisanKelompok, semuaTulisan } from "@/features/konten/baca";
import { ROBOTS_KOSONG } from "@/lib/site";

export const revalidate = 300;

const KET = "Cerita Batam dari sepuluh rubrik";

export async function generateMetadata(): Promise<Metadata> {
  const ada = (await tulisanKelompok("liputan")).length > 0;
  return {
    title: "Liputan Batam",
    description: "Liputan Barelang.co: Batam Arus Bawah, sejarah, ekonomi, teknologi, otomotif, olahraga, kuliner, seni, musik, dan film.",
    ...(ada ? {} : { robots: ROBOTS_KOSONG }),
  };
}

export default async function Liputan() {
  const [semua, tulisan, infografik] = await Promise.all([semuaTulisan(), tulisanKelompok("liputan"), semuaInfografik()]);
  return <HalamanRubrik nama="Liputan" ket={KET} tulisan={tulisan} semua={semua} infografik={infografik} />;
}
