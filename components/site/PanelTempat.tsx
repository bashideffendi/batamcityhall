"use client";

import type { CSSProperties } from "react";
import { formatKoordinat, tautanStreetView } from "@/components/site/lapisanTempat";

/** Bintang rekomendasi sebagai SVG, bukan karakter bintang (cek bahasa melarang emoji di teks). */
export const Bintang = () => (
  <svg className="bch-bintang" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 1.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 12l-4.2 2.2.8-4.7L1.2 6.2l4.7-.7z" />
  </svg>
);

/** Isi panel, sama untuk Tempat untuk Dilihat, penanda tempat, dan batas data kota. */
export type IsiPanel = {
  jenis: string;
  warna: string;
  nama: string;
  /** Ringkasan tulisan sendiri (Tempat untuk Dilihat). */
  ringkasan?: string;
  rekomendasi?: boolean;
  /** Baris rating Google ("4,4 · 5.220 ulasan"), atau keterangan data kota per baris. */
  ulasan?: string | null;
  info?: string[];
  /** Asal teks atau data, teks biasa tanpa tautan (PEDOMAN prinsip 5). */
  asal?: string;
  lat?: number;
  lng?: number;
  /** Nama objek yang menjadi titik di peta bila berbeda dengan nama tempat. */
  titik?: string | null;
  streetView: boolean;
  google: string;
};

const adaKoordinat = (lat?: number, lng?: number) =>
  typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

/**
 * Panel info tempat di Jelajahi Peta: kanan atas di layar lebar, lembar di atas deretan kartu di ponsel. Tombol Street View
 * dan Google Maps membuka URL Google Maps resmi di tab baru, tanpa sematan dan tanpa kunci API.
 */
export default function PanelTempat({ isi, onTutup }: { isi: IsiPanel; onTutup: () => void }) {
  const koordinat = adaKoordinat(isi.lat, isi.lng);
  return (
    // section, bukan aside: complementary di dalam region Sampul ditolak axe (landmark-complementary-is-top-level).
    <section
      className="bch-tempat-panel"
      aria-label="Info tempat"
      aria-live="polite"
      style={{ "--poi-warna": isi.warna } as CSSProperties}
    >
      <p className="bch-tempat-panel-jenis">{isi.jenis}</p>
      <h2 className="bch-tempat-panel-nama">{isi.nama}</h2>
      {isi.rekomendasi && (
        <p className="bch-tempat-panel-rek">
          <Bintang />
          Rekomendasi
        </p>
      )}
      {isi.ringkasan && <p className="bch-tempat-panel-ringkas">{isi.ringkasan}</p>}
      {isi.info?.map((baris) => (
        <p key={baris} className="bch-tempat-panel-ulasan">
          {baris}
        </p>
      ))}
      {isi.ulasan !== undefined && (
        <p className="bch-tempat-panel-ulasan">
          {isi.ulasan ? (
            <>
              <Bintang />
              {isi.ulasan} di Google
            </>
          ) : (
            "Belum ada ulasan di Google"
          )}
        </p>
      )}
      {isi.asal && <p className="bch-tempat-panel-asal">{isi.asal}</p>}
      {koordinat && (
        <dl className="bch-tempat-panel-data">
          <dt>Koordinat</dt>
          <dd>{formatKoordinat(isi.lat as number, isi.lng as number)}</dd>
          {isi.titik && isi.titik !== isi.nama && (
            <>
              <dt>Titik Peta</dt>
              <dd className="bch-tempat-panel-titik">{isi.titik}</dd>
            </>
          )}
        </dl>
      )}
      <div className="bch-tempat-panel-aksi">
        {isi.streetView && koordinat && (
          <a
            className="bch-tempat-tombol bch-tempat-tombol-utama"
            href={tautanStreetView(isi.lat as number, isi.lng as number)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Street View
          </a>
        )}
        <a className="bch-tempat-tombol" href={isi.google} target="_blank" rel="noopener noreferrer">
          Buka di Google Maps
        </a>
      </div>
      <button type="button" className="bch-tempat-panel-tutup" aria-label="Tutup info tempat" onClick={onTutup}>
        ×
      </button>
    </section>
  );
}
