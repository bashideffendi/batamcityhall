import type { Metadata } from "next";
import HidanganIndeks from "@/features/makan/components/HidanganIndeks";
import { categoryCounts, places } from "@/features/makan/lib/data";

export const metadata: Metadata = {
  title: "Hidangan",
  description: `${Object.keys(categoryCounts).length} jenis hidangan di Batam, dari gonggong, sup ikan, dan mi tarempa sampai nasi ayam Hainan, dengan ${places.length} tempat makannya.`,
};

export default function Halaman() {
  // Dihitung di server: halaman ini hanya butuh angkanya, bukan seluruh daftar tempat.
  return <HidanganIndeks jumlah={categoryCounts} total={places.length} />;
}
