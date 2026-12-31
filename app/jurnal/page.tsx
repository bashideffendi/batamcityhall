import type { Metadata } from "next";
import DaftarTulisan from "@/features/jurnal/DaftarTulisan";
import { berinfografik } from "@/features/jurnal/susunan";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";

export const metadata: Metadata = {
  title: "Tulisan Terbaru tentang Batam",
  description: "Semua tulisan Barelang.co tentang Batam: berita, liputan, dan opini.",
};

export const revalidate = 300;

export default async function TulisanTerbaru() {
  const [tulisan, infografik] = await Promise.all([semuaTulisan(), semuaInfografik()]);
  return (
    <div className="bch-page">
      <h1 className="m-0">Tulisan Terbaru</h1>
      <DaftarTulisan tulisan={tulisan} berinfografik={berinfografik(infografik, tulisan)} />
    </div>
  );
}
