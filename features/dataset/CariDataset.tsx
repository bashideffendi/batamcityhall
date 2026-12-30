"use client";

import { useEffect, useMemo, useState } from "react";
import { useParamUrl } from "@/features/budaya/useParamUrl";
import DaftarDataset, { LANGKAH } from "./DaftarDataset";
import KotakCari from "./KotakCari";
import { cariBaris, type BarisDataset } from "./indeks";

const CONTOH = ["Penduduk", "Sekolah", "Puskesmas", "Air Bersih", "Ekspor", "Wisatawan"];

let simpan: Promise<BarisDataset[]> | null = null;
/** Diambil sekali, saat kotak cari pertama kali disentuh. Berkasnya dibuat scripts/data-direktori.ts sebelum build. */
const ambilIndeks = () =>
  (simpan ??= fetch("/dataset/indeks.json")
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<BarisDataset[]>;
    })
    .catch((e) => {
      simpan = null;
      throw e;
    }));

/** Kepala halaman Dataset: kotak cari dan asal data. Selama ada kata yang dicari, hasilnya menggantikan `children`. */
export default function CariDataset({
  jumlah,
  asal,
  children,
}: {
  jumlah: string;
  asal: React.ReactNode;
  children: React.ReactNode;
}) {
  const { param, tulis } = useParamUrl();
  const q = param.get("q") ?? "";
  const aktif = q.trim() !== "";
  const tampil = Math.max(LANGKAH, Number(param.get("tampil")) || 0);
  const [indeks, setIndeks] = useState<BarisDataset[] | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    if (!aktif || indeks || gagal) return;
    let batal = false;
    ambilIndeks().then(
      (d) => !batal && setIndeks(d),
      () => !batal && setGagal(true),
    );
    return () => {
      batal = true;
    };
  }, [aktif, indeks, gagal]);

  const hasil = useMemo(() => (indeks && aktif ? cariBaris(indeks, q) : null), [indeks, aktif, q]);
  const cari = (v: string) => tulis({ q: v || null, tampil: null });

  return (
    <div className="ds-utama" data-mencari={aktif ? "" : undefined}>
      <div className="ds-atas">
        <div className="ds-atas-cari">
          <p className="ds-besar">
            <b>{jumlah}</b> dataset tentang Batam
          </p>
          <KotakCari
            label="Cari dataset"
            contoh="Cari data, misalnya sekolah"
            nilai={q}
            ubah={cari}
            fokus={() => void ambilIndeks().catch(() => {})}
            tombol
          />
          <ul className="ds-kata" aria-label="Contoh pencarian">
            {CONTOH.map((k) => {
              const dipilih = q.trim().toLowerCase() === k.toLowerCase();
              return (
                <li key={k}>
                  <button type="button" aria-pressed={dipilih} onClick={() => cari(dipilih ? "" : k)}>
                    {k}
                  </button>
                </li>
              );
            })}
          </ul>
          <noscript>
            <p className="bch-note">Pencarian memerlukan JavaScript. Semua dataset bisa dibuka lewat tema di bawah.</p>
          </noscript>
        </div>
        {asal}
      </div>
      {aktif ? (
        <section className="ds-hasil" aria-labelledby="ds-hasil-judul">
          <h2 id="ds-hasil-judul" className="bch-judul-seksi" aria-live="polite">
            {hasil ? `${hasil.length.toLocaleString("id-ID")} Dataset` : gagal ? "Daftar Gagal Dimuat" : "Mencari"}
          </h2>
          {gagal && (
            <p>
              Periksa sambungan internet, lalu{" "}
              <button type="button" className="ds-coba" onClick={() => setGagal(false)}>
                coba lagi
              </button>
              .
            </p>
          )}
          {hasil?.length === 0 && (
            <p>Tidak ada dataset yang cocok. Coba kata yang lebih umum, misalnya sekolah atau penduduk.</p>
          )}
          {hasil && hasil.length > 0 && (
            <DaftarDataset
              baris={hasil}
              kedua="tema"
              tampil={tampil}
              ubahTampil={(n) => tulis({ tampil: String(n) })}
            />
          )}
        </section>
      ) : (
        children
      )}
    </div>
  );
}
