import type { Metadata } from "next";
import PembukaBagian from "@/components/site/PembukaBagian";
import JajarPoster from "@/features/infografik/JajarPoster";
import { tanggalTulisan } from "@/features/jurnal/data";
import { kartuInfografik } from "@/features/jurnal/susunan";
import { semuaInfografik, semuaTulisan } from "@/features/konten/baca";

export const metadata: Metadata = {
  title: "Infografik tentang Batam",
  description: "Infografik tentang Batam: penduduk, sejarah, nama tempat, makanan, dan transportasi, masing-masing dalam satu gambar.",
};

export const revalidate = 300;

export default async function DaftarInfografik() {
  const [infografik, tulisan] = await Promise.all([semuaInfografik(), semuaTulisan()]);
  return (
    <div className="bch-page">
      <PembukaBagian id="infografik" />
      <JajarPoster kartu={kartuInfografik(infografik, tulisan).map((k) => ({ ...k, tanggal: tanggalTulisan(k.tanggal) }))} segera={4} />
    </div>
  );
}
