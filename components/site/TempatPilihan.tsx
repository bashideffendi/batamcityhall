"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { TempatPilihan } from "@/components/site/lapisanTempat";
import data from "@/data/peta/tempat-pilihan.json";

// Tempat untuk Dilihat di Jelajahi Peta (pola deretan kartu dari miniWorld, 11 Des 2026). Data dibuat
// tools/peta/tempat_pilihan.py: posisi dari objek OpenStreetMap lewat kamera peta, ringkasan ditulis sendiri.
export const TEMPAT_PILIHAN = data.tempat as TempatPilihan[];
export const VERSI_TEMPAT_PILIHAN = data.versi_peta;

/**
 * Deretan kartu di bawah peta. Kartu yang dipilih menerbangkan kamera ke tempatnya dan membuka panel info. Tinggi
 * deretan ditulis ke --bch-tinggi-deret di wadah peta, supaya panel dan tombol +/− tidak tertimpa.
 */
export default function DeretTempat({
  pilihId,
  onPilih,
}: {
  pilihId: string | null;
  onPilih: (t: TempatPilihan) => void;
}) {
  const [lipat, setLipat] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const induk = el?.parentElement;
    if (!el || !induk) return;
    const ukur = () => induk.style.setProperty("--bch-tinggi-deret", `${Math.round(el.offsetHeight)}px`);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => {
      ro.disconnect();
      induk.style.removeProperty("--bch-tinggi-deret");
    };
  }, []);

  return (
    <section ref={ref} className="bch-tempat-deret" aria-label="Tempat untuk Dilihat" data-lipat={lipat ? "" : undefined}>
      <div className="bch-tempat-deret-kepala">
        <p className="bch-tempat-deret-judul">Tempat untuk Dilihat</p>
        <button
          type="button"
          className="bch-tempat-deret-lipat"
          aria-expanded={!lipat}
          aria-controls="bch-tempat-baris"
          onClick={() => setLipat((x) => !x)}
        >
          {lipat ? "Tampilkan" : "Sembunyikan"}
        </button>
      </div>
      <ul id="bch-tempat-baris" className="bch-tempat-baris" hidden={lipat}>
        {TEMPAT_PILIHAN.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className="bch-tempat-kartu"
              aria-pressed={pilihId === t.id}
              onClick={() => onPilih(t)}
            >
              {/* Potongan peta isometrik itu sendiri: WebP kecil yang sudah dibuat tempat_pilihan.py. */}
              <Image src={t.gambar} alt="" width={124} height={80} unoptimized />
              <span className="bch-tempat-kartu-nama">{t.nama}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
