"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import ItikBerbaris from "./ItikBerbaris";

const Penampung = () => (
  <div className="br-peta-muat">
    <ItikBerbaris />
  </div>
);

// MapLibre butuh WebGL dan cukup besar, jadi hanya dimuat di klien dan terpisah dari bundel halaman.
const PetaTempat = dynamic(() => import("./PetaTempat"), { ssr: false, loading: Penampung });

const tanpaLangganan = () => () => {};
const hematData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
// Tautan ?tempat= langsung membuka kartu di peta, jadi petanya tidak menunggu tombol.
const adaTempatDiUrl = () => new URLSearchParams(window.location.search).has("tempat");

/** Sejauh ini sebelum masuk layar, petanya mulai diunduh, supaya sudah jadi saat pembaca sampai. */
const JARAK_MUAT = "600px";

/**
 * Peta terbuka sendiri (pemilik, 30 Des 2026: "kenapa peta ngga dari awal aja kebuka"). MapLibre, arsip peta, dan pin
 * tempat lebih dari 1 MB, jadi baru diunduh saat pembaca menggulir mendekatinya; puncak beranda tetap ringan. Peramban
 * yang meminta hemat data tetap mendapat tombol. Tautan ?tempat= langsung membukanya.
 */
export default function PetaMuat({ jumlahTanpaTitik }: { jumlahTanpaTitik: Record<string, number> }) {
  const langsung = useSyncExternalStore(tanpaLangganan, adaTempatDiUrl, () => false);
  const [buka, setBuka] = useState(false);
  const hemat = useSyncExternalStore(tanpaLangganan, hematData, () => false);
  const wadah = useRef<HTMLDivElement>(null);
  const tunggu = !langsung && !buka && !hemat;
  useEffect(() => {
    if (!tunggu || !wadah.current) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setBuka(true), { rootMargin: JARAK_MUAT });
    io.observe(wadah.current);
    return () => io.disconnect();
  }, [tunggu]);

  if (langsung || buka) return <PetaTempat jumlahTanpaTitik={jumlahTanpaTitik} />;
  if (!hemat)
    return (
      <div ref={wadah}>
        <Penampung />
      </div>
    );
  return (
    <div className="br-peta-tutup">
      <p>Hotel, rumah sakit, tempat ibadah, sekolah, dan layanan lain dalam satu peta.</p>
      <button type="button" className="bch-btn" onClick={() => setBuka(true)}>
        Tampilkan Peta Tempat
      </button>
    </div>
  );
}
