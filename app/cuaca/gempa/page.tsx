import type { Metadata } from "next";
import DaftarGempa from "@/features/langit-laut/components/DaftarGempa";
import "@/features/langit-laut/papan.css";

export const metadata: Metadata = {
  title: "Gempa Terkini dan Jaraknya dari Batam",
  description: "Gempa terkini di seluruh Indonesia, dengan jarak dari Batam.",
};

export default function GempaHalaman() {
  return (
    <div className="bch-page">
      <h1 className="sr-only">Gempa Terkini</h1>
      <DaftarGempa />
    </div>
  );
}
