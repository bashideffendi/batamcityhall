import type { Metadata } from "next";
import Cari from "@/features/cari/Cari";
import { ROBOTS_KOSONG } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cari",
  robots: ROBOTS_KOSONG,
  description: "Cari tulisan, halaman, tempat, dan makanan di Batam.",
};

export default function HalamanCari() {
  return (
    <div className="bch-page">
      <h1 className="m-0">Cari</h1>
      <Cari />
    </div>
  );
}
