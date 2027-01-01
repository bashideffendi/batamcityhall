"use client";

import { useEffect, useRef } from "react";
import PetaKerja, { usePeta } from "@/features/peta/PetaKerja";
import LapisanTempat, { type FiturPin } from "@/features/peta/LapisanTempat";
import { MAP_BOUNDS } from "@/features/peta/style";
import { ZOOM_TEMPAT } from "@/features/peta/zoom";
import "@/features/peta/peta.css";

/** Tampilan awal: Pulau Batam. Pin di Rempang dan Galang terlihat setelah peta digeser. */
const TAMPILAN: [[number, number], [number, number]] = [
  [103.86, 0.97],
  [104.17, 1.21],
];

/** Setelah disaring, peta bergeser ke pin yang tersisa. Saringan dihapus: kembali ke seluruh Pulau Batam. */
function IkutiPin({ fitur, aktif }: { fitur: FiturPin[]; aktif: boolean }) {
  const map = usePeta();
  const pernah = useRef(false);
  useEffect(() => {
    if (!aktif && !pernah.current) return;
    pernah.current = aktif;
    if (aktif && !fitur.length) return;
    const lng = fitur.map((f) => f.lng);
    const lat = fitur.map((f) => f.lat);
    const batas: [[number, number], [number, number]] = aktif
      ? [
          [Math.min(...lng), Math.min(...lat)],
          [Math.max(...lng), Math.max(...lat)],
        ]
      : TAMPILAN;
    map.fitBounds(batas, { padding: 48, maxZoom: 15, duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500 });
  }, [map, fitur, aktif]);
  return null;
}

export default function PetaKategoriIsi({
  fitur,
  theme,
  pusat,
  ikuti = false,
  onPilih,
}: {
  fitur: FiturPin[];
  theme: "light" | "dark";
  pusat?: [number, number];
  ikuti?: boolean;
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
        {!pusat && <IkutiPin fitur={fitur} aktif={ikuti} />}
        <LapisanTempat fitur={fitur} onPilih={onPilih} zoomNama={15} latarGelap={theme === "dark"} />
      </PetaKerja>
    </div>
  );
}
