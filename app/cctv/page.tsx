import type { Metadata } from "next";
import MapShell from "@/features/langit-laut/components/MapShell";
import { MAPPED_CAMS } from "@/features/langit-laut/lib/cctv";

export const metadata: Metadata = {
  title: `CCTV Batam: ${MAPPED_CAMS.length} Kamera Lalu Lintas`,
  description: `Siaran ${MAPPED_CAMS.length} kamera lalu lintas di Batam, antara lain Bundaran Madani, Simpang Kuda, Nagoya Plaza, dan Simpang Sei Ladi.`,
};

export default function Cctv() {
  return <MapShell mode="cctv" />;
}
