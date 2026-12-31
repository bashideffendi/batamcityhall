import type { Metadata } from "next";
import KartuPos from "@/features/kartu-pos/KartuPos";
import "@/features/kartu-pos/kartu-pos.css";

export const metadata: Metadata = {
  title: "Kartu Pos Batam",
  description: "Pilih desain kartu pos Batam, tulis pesan, lalu cetak ukuran A6.",
};

export default function HalamanKartuPos() {
  return (
    <div className="bch-page kp-halaman">
      <header className="kp-kepala">
        <h1 className="sr-only">Kartu Pos</h1>
        <p className="bch-lede">Enam ilustrasi dari Batam. Pilih gambarnya, tulis pesan, lalu cetak kartu dua sisi ukuran A6.</p>
      </header>
      <KartuPos />
    </div>
  );
}
