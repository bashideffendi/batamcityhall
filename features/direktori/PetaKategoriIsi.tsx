"use client";

import PetaKerja from "@/features/peta/PetaKerja";
import LapisanTempat, { type FiturPin } from "@/features/peta/LapisanTempat";
import { MAP_BOUNDS } from "@/features/peta/style";
import { ZOOM_TEMPAT } from "@/features/peta/zoom";
import "@/features/peta/peta.css";

/** Tampilan awal: Pulau Batam. Pin di Rempang dan Galang terlihat setelah peta digeser. */
const TAMPILAN: [[number, number], [number, number]] = [
  [103.86, 0.97],
  [104.17, 1.21],
];

export default function PetaKategoriIsi({
  fitur,
  theme,
  pusat,
  onPilih,
}: {
  fitur: FiturPin[];
  theme: "light" | "dark";
  pusat?: [number, number];
  onPilih: (id: string | null) => void;
}) {
  // Titik pasti dibuka sedekat jalan di sekitarnya. Titik perkiraan dibuka lebih lebar, karena letaknya bisa meleset.
  const jarak = fitur.some((f) => f.perkiraan) ? 0.035 : 0.006;
  const bounds: [[number, number], [number, number]] = pusat
    ? [
        [pusat[0] - jarak, pusat[1] - jarak * 0.7],
        [pusat[0] + jarak, pusat[1] + jarak * 0.7],
      ]
    : TAMPILAN;
  return (
    <div className="bch-kategori-peta">
      <PetaKerja theme={theme} opsi={{ bounds, maxBounds: MAP_BOUNDS, koperatif: true, selubung: true, zoomMaks: ZOOM_TEMPAT }}>
        <LapisanTempat fitur={fitur} onPilih={onPilih} zoomNama={15} latarGelap={theme === "dark"} />
      </PetaKerja>
    </div>
  );
}
