import type { Metadata } from "next";
import PapanCuaca from "@/features/langit-laut/components/PapanCuaca";
import "@/features/langit-laut/papan.css";

export const metadata: Metadata = {
  title: "Cuaca Batam Hari Ini",
  description:
    "Radar hujan, tinggi gelombang, peringatan dini, kualitas udara, dan gempa untuk Batam dan perairan sekitarnya.",
};

export default function Cuaca() {
  return (
    <div className="bch-page">
      <h1 className="sr-only">Cuaca</h1>
      <PapanCuaca />
    </div>
  );
}
