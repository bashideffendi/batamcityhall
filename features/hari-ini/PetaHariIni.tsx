"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useMedia } from "@/features/langit-laut/hooks/useBrowser";
import type { EchoSummary } from "@/features/langit-laut/lib/api-types";
import { rainyKec, type RainLevel } from "@/features/langit-laut/lib/kecamatan";
import { LEGEND_LABELS, RADAR_BOUNDS, WARNA_RADAR } from "@/features/langit-laut/lib/radar";
import { joinNames } from "@/features/langit-laut/lib/status";
import { BATAS_PONSEL, GAMBAR_DESKTOP, GAMBAR_PONSEL, GARIS_DESKTOP, GARIS_PONSEL } from "./peta-dasar";
import "./peta-hari.css";

/** Kecamatan yang sedang hujan di Batam menurut radar, atau null bila tidak ada. */
export type Hujan = { nama: string[]; level: RainLevel; jumlah: number; deras: string };
export type RadarPeta = "memuat" | "tersedia" | "lama" | "gagal";
export function hujanBatam(echo: EchoSummary | null): Hujan | null {
  const r = rainyKec(echo?.kec);
  if (!r.length) return null;
  return { nama: r.map((k) => k.name), level: r[0].level, jumlah: r.length, deras: r[0].name };
}

// ---- Peta Hari Ini (PEDOMAN 5.1) ----
type Bingkai = { w: number; h: number; lon: [number, number]; lat: [number, number]; gambar: string; garis: string; skala: number };
const DESKTOP: Bingkai = { w: 760, h: 780, lon: [103.8, 104.26], lat: [0.7703, 1.2424], gambar: GAMBAR_DESKTOP, garis: GARIS_DESKTOP, skala: 9.77 };
const PONSEL: Bingkai = { w: 358, h: 400, lon: [103.84, 104.16], lat: [0.895, 1.2525], gambar: GAMBAR_PONSEL, garis: GARIS_PONSEL, skala: 14.04 };

const proyeksi = (b: Bingkai, lat: number, lon: number) => ({
  x: ((lon - b.lon[0]) / (b.lon[1] - b.lon[0])) * b.w,
  y: ((b.lat[1] - lat) / (b.lat[1] - b.lat[0])) * b.h,
});

// Letak label dibalik dari persen di contoh tampilan (bingkai desktop), supaya bisa dipakai di kedua bingkai.
const dariPersen = (x: number, y: number) => ({
  lon: DESKTOP.lon[0] + (x / 100) * (DESKTOP.lon[1] - DESKTOP.lon[0]),
  lat: DESKTOP.lat[1] - (y / 100) * (DESKTOP.lat[1] - DESKTOP.lat[0]),
});
const LABEL = [
  { nama: "Batam Centre", ...dariPersen(55.48, 23.62) },
  { nama: "Harbour Bay", ...dariPersen(42.85, 18.75) },
  { nama: "Sekupang", ...dariPersen(27.24, 23.51) },
  { nama: "Nongsapura", ...dariPersen(64.11, 11.44) },
  { nama: "Bandara Hang Nadim", lat: 1.12083, lon: 104.11861 },
];
const GEO = [
  { nama: "Pulau Batam", kelas: "geo", ...dariPersen(50, 35.46) },
  { nama: "Rempang", kelas: "geo", ...dariPersen(69.57, 71.47) },
  { nama: "Selat Singapura", kelas: "laut", ...dariPersen(43.48, 1.57) },
];
/** Peta radar hujan Batam: dipakai di beranda dan halaman Cuaca. */
export default function PetaHariIni({ hujan, radar, adaRingkasan, citra, jam, jamFeri, sempit = false }: {
  hujan: Hujan | null;
  radar: RadarPeta;
  adaRingkasan: boolean;
  citra: string | null;
  jam: string;
  jamFeri: string | null;
  /** Di kolom kanan beranda peta selebar ponsel: label bandara terpotong di tepi, jadi disembunyikan seperti di ponsel. */
  sempit?: boolean;
}) {
  const ponsel = useMedia(BATAS_PONSEL);
  const b = ponsel ? PONSEL : DESKTOP;
  const [citraDimuat, setCitraDimuat] = useState<string | null>(null);
  const [citraGagal, setCitraGagal] = useState<string | null>(null);
  const [[selatan, barat], [utara, timur]] = RADAR_BOUNDS;
  const kiriAtas = proyeksi(b, utara, barat);
  const kananBawah = proyeksi(b, selatan, timur);
  const gagal = citra !== null && citra === citraGagal;
  const siap = !gagal && citra !== null && citra === citraDimuat;
  const persen = (v: number, total: number) => `${(v / total) * 100}%`;
  let ringkasRadar = "Memuat radar";
  if (gagal) ringkasRadar = "Citra radar belum dapat dimuat";
  else if (radar === "lama") ringkasRadar = `Data radar belum diperbarui sejak pukul ${jam} WIB`;
  else if (radar === "gagal") ringkasRadar = "Data radar belum tersedia";
  else if (siap) {
    if (!adaRingkasan) ringkasRadar = "Ringkasan hujan per kecamatan belum tersedia";
    else if (!hujan) ringkasRadar = "Belum ada hujan yang terpantau di Batam";
    else {
      const lokasi = hujan.jumlah <= 3 ? joinNames(hujan.nama) : `${hujan.jumlah} kecamatan`;
      ringkasRadar = `Hujan terpantau di ${lokasi}`;
    }
  }

  return (
    <figure className="br-peta-hari" data-peta-hari-ini data-hujan={hujan?.jumlah ?? 0}>
      <div className="br-kepala-peta">
        <b>Peta Hari Ini</b>
        {siap && <span>Radar · {jam} WIB</span>}
      </div>
      <div className="br-bingkai" style={{ aspectRatio: `${b.w} / ${b.h}` }}>
        <Image src={b.gambar} alt="" width={b.w} height={b.h} loading="eager" fetchPriority="high" unoptimized className="bch-grafis" />
        {citra && !gagal && (
          <Image
            key={citra}
            src={citra}
            alt=""
            width={480}
            height={480}
            unoptimized
            className="br-citra-radar"
            style={{
              left: persen(kiriAtas.x, b.w),
              top: persen(kiriAtas.y, b.h),
              width: persen(kananBawah.x - kiriAtas.x, b.w),
              height: persen(kananBawah.y - kiriAtas.y, b.h),
              opacity: siap ? 0.9 : 0,
            }}
            onLoad={() => setCitraDimuat(citra)}
            onError={() => setCitraGagal(citra)}
          />
        )}
        {siap && (
          <Image src={b.garis} alt="" width={b.w} height={b.h} unoptimized className="br-garis-peta" />
        )}
        {LABEL.filter((l) => !((ponsel || sempit) && l.nama.startsWith("Bandara"))).map((l) => {
          const p = proyeksi(b, l.lat, l.lon);
          if (p.x < 0 || p.x > b.w || p.y < 0 || p.y > b.h) return null;
          return (
            // Dekat tepi kanan, namanya ditulis di kiri titiknya supaya tidak terpotong bingkai.
            <span key={l.nama} className="br-lbl" data-kiri={p.x > b.w * 0.75 || undefined} style={{ left: persen(p.x, b.w), top: persen(p.y, b.h) }}>
              {l.nama}
            </span>
          );
        })}
        {GEO.map((g) => {
          const p = proyeksi(b, g.lat, g.lon);
          if (p.x < 0 || p.x > b.w || p.y < 0 || p.y > b.h) return null;
          return (
            <span key={g.nama} className={`br-${g.kelas}`} style={{ left: persen(p.x, b.w), top: persen(p.y, b.h) }}>
              {g.nama}
            </span>
          );
        })}
        {jamFeri && (
          <div className="br-catatan-peta" data-feri style={sempit ? { right: "3%", top: "3%" } : { left: ponsel ? "52%" : "57%", top: "3%" }}>
            <span>Feri ke Singapura</span>
            <br />
            terakhir pukul {jamFeri} WIB
          </div>
        )}
        <div className="br-skala" style={{ width: `${b.skala}%` }}>
          <i />
          <span>5 km</span>
        </div>
      </div>
      <figcaption className="br-legenda-peta">
        <span className="br-status-radar">{ringkasRadar}</span>
        {siap && (
          <div className="br-skala-radar" role="group" aria-label="Intensitas hujan">
            <div className="br-batang-radar" aria-hidden="true">
              {WARNA_RADAR.map((warna) => <i key={warna} style={{ backgroundColor: warna }} />)}
            </div>
            <div className="br-kelas-radar">{LEGEND_LABELS.map((kelas) => <span key={kelas}>{kelas}</span>)}</div>
          </div>
        )}
        <span className="br-kunci-peta">
          <i className="br-sampel-feri" aria-hidden="true" />
          Rute feri ke Singapura (skematis)
        </span>
        <Link href="/cuaca/hujan" prefetch={false}>Lihat Radar Hujan →</Link>
      </figcaption>
    </figure>
  );
}
