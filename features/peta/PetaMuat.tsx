"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import ItikBerbaris from "./ItikBerbaris";

const Penampung = () => (
  <div className="br-peta-muat">
    <ItikBerbaris />
  </div>
);

// MapLibre butuh WebGL dan cukup besar, jadi hanya dimuat di klien dan terpisah dari bundel halaman.
const PetaTempat = dynamic(() => import("./PetaTempat"), { ssr: false, loading: Penampung });

const tanpaLangganan = () => () => {};
// Tautan ?tempat= langsung membuka kartu di peta, jadi petanya tidak menunggu tombol.
const adaTempatDiUrl = () => new URLSearchParams(window.location.search).has("tempat");

/**
 * MapLibre, arsip peta, dan pin tempat (lebih dari 1 MB) baru diunduh setelah tombolnya ditekan, supaya pembaca yang
 * tidak mencari tempat tidak ikut membayar (brief rancang ulang 28 Des 2026). Tautan ?tempat= langsung membukanya.
 */
export default function PetaMuat({ jumlahTanpaTitik }: { jumlahTanpaTitik: Record<string, number> }) {
  const langsung = useSyncExternalStore(tanpaLangganan, adaTempatDiUrl, () => false);
  const [buka, setBuka] = useState(false);

  if (langsung || buka) return <PetaTempat jumlahTanpaTitik={jumlahTanpaTitik} />;
  return (
    <div className="br-peta-tutup">
      <p>Hotel, rumah sakit, tempat ibadah, sekolah, dan layanan lain dalam satu peta.</p>
      <button type="button" className="bch-btn" onClick={() => setBuka(true)}>
        Tampilkan Peta Tempat
      </button>
    </div>
  );
}
