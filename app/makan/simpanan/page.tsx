import type { Metadata } from "next";
import { Suspense } from "react";
import TersimpanMakan from "@/features/makan/components/TersimpanMakan";
import { ROBOTS_KOSONG } from "@/lib/site";

export const metadata: Metadata = {
  title: "Simpanan",
  robots: ROBOTS_KOSONG,
  description: "Tempat makan di Batam yang kamu simpan di perangkat ini, tanpa perlu membuat akun.",
};

// useSearchParams di halaman statis harus berada di dalam Suspense.
export default function Halaman() {
  return (
    <Suspense>
      <TersimpanMakan />
    </Suspense>
  );
}
