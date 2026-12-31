import type { Metadata } from "next";
import MapShell from "@/features/langit-laut/components/MapShell";

export const metadata: Metadata = {
  title: "Radar Hujan Batam Hari Ini",
  description: "Radar hujan Batam dan sekitarnya dalam 2,5 jam terakhir, per kecamatan, diperbarui setiap 5 menit.",
};

export default function RadarHujan() {
  return <MapShell mode="hujan" />;
}
