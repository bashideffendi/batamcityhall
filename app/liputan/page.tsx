import type { Metadata } from "next";
import HalamanRubrik from "@/features/jurnal/HalamanRubrik";
import { semuaInfografik, tulisanKelompok, semuaTulisan } from "@/features/konten/baca";
import { ROBOTS_KOSONG } from "@/lib/site";

export const revalidate = 300;

const KET = "Sejarah, makanan, asal-usul nama, dan cerita lain tentang Batam";

export async function generateMetadata(): Promise<Metadata> {
  const ada = (await tulisanKelompok("liputan")).length > 0;
  return {
    title: "Liputan Batam",
    description: "Liputan Barelang.co tentang Batam: sejarah, asal-usul nama tempat, makanan, budaya, ekonomi, dan teknologi.",
    ...(ada ? {} : { robots: ROBOTS_KOSONG }),
  };
}

export default async function Liputan() {
  const [semua, tulisan, infografik] = await Promise.all([semuaTulisan(), tulisanKelompok("liputan"), semuaInfografik()]);
  return <HalamanRubrik nama="Liputan" ket={KET} tulisan={tulisan} semua={semua} infografik={infografik} />;
}
