import type { Metadata } from "next";
import HalamanRubrik from "@/features/jurnal/HalamanRubrik";
import { semuaInfografik, semuaTulisan, tulisanKelompok } from "@/features/konten/baca";
import { ROBOTS_KOSONG } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const ada = (await tulisanKelompok("opini")).length > 0;
  return {
    title: "Opini",
    description: "Pendapat dan esai tentang Batam, atas nama penulisnya.",
    ...(ada ? {} : { robots: ROBOTS_KOSONG }),
  };
}

export default async function Opini() {
  const [semua, tulisan, infografik] = await Promise.all([semuaTulisan(), tulisanKelompok("opini"), semuaInfografik()]);
  return (
    <HalamanRubrik
      nama="Opini"
      ket="Pendapat dan esai, atas nama penulisnya. Isinya bukan sikap redaksi."
      tulisan={tulisan}
      semua={semua}
      infografik={infografik}
    />
  );
}
