import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HalamanRubrik from "@/features/jurnal/HalamanRubrik";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";
import { LIPUTAN } from "@/lib/rubrik";
import { ROBOTS_KOSONG } from "@/lib/site";

export const revalidate = 300;
export const dynamicParams = false;

export const generateStaticParams = () => LIPUTAN.map((r) => ({ rubrik: r.id }));

type Props = { params: Promise<{ rubrik: string }> };

async function muat(params: Props["params"]) {
  const { rubrik } = await params;
  const r = LIPUTAN.find((x) => x.id === rubrik);
  if (!r) notFound();
  const semua = await semuaTulisan();
  return { r, semua, tulisan: semua.filter((t) => t.rubrik === r.nama) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { r, tulisan } = await muat(params);
  return { title: `${r.nama} · Liputan Batam`, description: `${r.ket}. Semua tulisan rubrik ${r.nama} di Barelang.co.`, ...(tulisan.length ? {} : { robots: ROBOTS_KOSONG }) };
}

export default async function RubrikLiputan({ params }: Props) {
  const [{ r, semua, tulisan }, infografik] = await Promise.all([muat(params), semuaInfografik()]);
  return (
    <HalamanRubrik
      nama={r.nama}
      ket={r.ket}
      jejak={[{ nama: "Liputan", href: "/liputan" }]}
      tulisan={tulisan}
      semua={semua}
      infografik={infografik}
    />
  );
}
