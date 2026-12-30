import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Remah from "@/components/site/Remah";
import DaftarTulisan from "@/features/jurnal/DaftarTulisan";
import NavRubrik from "@/features/jurnal/NavRubrik";
import { RUBRIK } from "@/features/jurnal/rubrik";
import { berinfografik, susunJurnal } from "@/features/jurnal/susunan";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";

export const revalidate = 300;
export const dynamicParams = false;

export const generateStaticParams = () => RUBRIK.map((r) => ({ rubrik: r.id }));

type Props = { params: Promise<{ rubrik: string }> };
const cari = async (params: Props["params"]) => {
  const { rubrik } = await params;
  return RUBRIK.find((r) => r.id === rubrik);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await cari(params);
  return r ? { title: `${r.nama} di Jurnal`, description: `${r.ket}.` } : {};
}

export default async function HalamanRubrik({ params }: Props) {
  const r = await cari(params);
  if (!r) notFound();
  const [semua, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  const tulisan = semua.filter((t) => t.rubrik === r.nama);
  // Rubrik yang masih kosong belum punya halaman.
  if (!tulisan.length) notFound();
  return (
    <div className="bch-page">
      <Remah jejak={[{ nama: "Jurnal", href: "/jurnal" }]} kini={r.nama} tampil={null} />
      <h1 className="mt-2">{r.nama}</h1>
      <p className="bch-lede">{r.ket}</p>
      <NavRubrik rubrik={susunJurnal(semua).baris.map((b) => b.rubrik)} kini={r.id} />
      <DaftarTulisan tulisan={tulisan} berinfografik={berinfografik(infografik, semua)} segera />
    </div>
  );
}
