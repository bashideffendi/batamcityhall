"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { WARNA_RADAR } from "@/features/langit-laut/lib/radar";
import { DESKTOP, useCitraRadar, type Hujan, type RadarPeta } from "./PetaHariIni";
import "./peta-hari.css";

// Letak nama kecamatan dalam persen bingkai peta: titik label BIG, digeser seperlunya supaya tidak menimpa garis atau
// keluar dari potongan peta. Kecamatan kecil dan yang di tepi peta (`diam`) baru diberi nama saat hujan.
const NAMA: { nama: string; x: number; y: number; diam?: boolean }[] = [
  { nama: "Batu Ampar", x: 45.5, y: 14, diam: true },
  { nama: "Bengkong", x: 51.5, y: 18, diam: true },
  { nama: "Lubuk Baja", x: 44, y: 22.6, diam: true },
  { nama: "Batam Kota", x: 52, y: 26.2 },
  { nama: "Nongsa", x: 66.5, y: 17.8 },
  { nama: "Sekupang", x: 34, y: 27.6 },
  { nama: "Batu Aji", x: 40.6, y: 39.2 },
  { nama: "Sagulung", x: 35.4, y: 45.6 },
  { nama: "Sei Beduk", x: 57.3, y: 38.5 },
  { nama: "Bulang", x: 29, y: 56 },
  { nama: "Belakang Padang", x: 24.5, y: 18.5, diam: true },
  { nama: "Galang", x: 69.5, y: 70, diam: true },
];
const berkas = (nama: string) => `/grafis/kecamatan/${nama.toLowerCase().replaceAll(" ", "-")}.svg`;

/**
 * Peta radar di kolom Hari Ini beranda: mengisi sisa tinggi kolom, kecamatan yang hujan di setengah daratannya atau
 * lebih merah muda tipis di bawah citra radarnya seperti di Radar Hujan, dan nama kecamatan tertulis. Kalimat hujannya ada di atas peta (HariIni.tsx).
 */
export default function PetaBeranda({ hujan, radar, citra }: { hujan: Hujan | null; radar: RadarPeta; citra: string | null }) {
  const b = DESKTOP;
  const { gambar, siap, gagal } = useCitraRadar(b, citra);
  const kec = siap ? (hujan?.kec ?? []) : [];
  const basah = kec.map((k) => k.name);
  const status = gagal ? "Citra radar belum dapat dimuat" : siap || radar === "lama" || radar === "gagal" ? null : "Memuat radar";

  return (
    <figure className="br-peta-beranda" data-peta-hari-ini data-hujan={hujan?.jumlah ?? 0}>
      <div className="br-isi-peta" style={{ aspectRatio: `${b.w} / ${b.h}` }}>
        <Image src={b.gambar} alt="" width={b.w} height={b.h} loading="eager" fetchPriority="high" unoptimized className="bch-grafis" />
        {kec.filter((k) => !k.sebagian).map(({ name: nama }) => (
          <Image key={nama} src={berkas(nama)} alt="" width={b.w} height={b.h} unoptimized className="br-garis-peta" data-kecamatan-hujan={nama} />
        ))}
        {gambar}
        {siap && <Image src={b.garis} alt="" width={b.w} height={b.h} unoptimized className="br-garis-peta" />}
        <div aria-hidden="true">
          {NAMA.filter((n) => !n.diam || basah.includes(n.nama)).map((n) => (
            <span
              key={n.nama}
              className="br-kecamatan"
              data-hujan={basah.includes(n.nama) || undefined}
              style={{ "--x": `${n.x}%`, top: `${n.y}%` } as CSSProperties}
            >
              {n.nama}
            </span>
          ))}
        </div>
      </div>
      {(siap || status) && (
        <figcaption>
          {status ?? (
            <>
              <span className="sr-only">Skala hujan: </span>Ringan
              <span className="br-batang-radar" aria-hidden="true">
                {WARNA_RADAR.map((warna) => <i key={warna} style={{ backgroundColor: warna }} />)}
              </span>
              <span className="sr-only">sampai </span>Lebat
            </>
          )}
        </figcaption>
      )}
    </figure>
  );
}
