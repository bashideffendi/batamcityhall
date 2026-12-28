import type { Metadata } from "next";
import PembukaBagian from "@/components/site/PembukaBagian";
import DaftarBerita from "@/features/berita/DaftarBerita";
import "@/features/berita/berita.css";

export const metadata: Metadata = {
  title: "Dari Media Lain",
  description: "Judul berita terbaru tentang Batam dari media lokal, dikelompokkan per topik.",
};

export default function HalamanBerita() {
  return (
    <div className="bch-page">
      <PembukaBagian id="berita" lede="Tautan ke media lain. Barelang.co tidak menulis berita ini." />
      <DaftarBerita />
    </div>
  );
}
