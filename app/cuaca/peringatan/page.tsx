import type { Metadata } from "next";
import DaftarPeringatan from "@/features/langit-laut/components/DaftarPeringatan";
import "@/features/langit-laut/papan.css";

export const metadata: Metadata = {
  title: "Peringatan Dini Cuaca Batam",
  description: "Peringatan dini cuaca yang berlaku di Kepulauan Riau, dengan kecamatan di Batam yang disebut.",
};

export default function PeringatanCuacaHalaman() {
  return (
    <div className="bch-page">
      <h1 className="sr-only">Peringatan Dini Cuaca</h1>
      <DaftarPeringatan />
    </div>
  );
}
