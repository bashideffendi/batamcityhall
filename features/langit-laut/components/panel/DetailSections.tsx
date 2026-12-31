"use client";

import { useState } from "react";
import IkonKomik from "@/components/site/IkonKomik";
import type { EchoSummary, PerairanResponse } from "@/features/langit-laut/lib/api-types";
import { ikonHujan } from "@/features/langit-laut/lib/ikon-cuaca";
import type { RainScope } from "@/features/langit-laut/lib/kecamatan";
import { kecTable, perairanDetail } from "@/features/langit-laut/lib/status";
import { KECAMATAN } from "@/lib/data/konstanta";
import { KunciWilayah } from "./Legends";
import UbinAngka, { type Ubin } from "./UbinAngka";

const NAMA_KECAMATAN = [...KECAMATAN].sort((a, b) => a.localeCompare(b, "id"));

/** Nama kecamatan Batam selama data radarnya belum datang. Tingginya sama dengan daftar aslinya. */
export const KecamatanMemuat = () => (
  <section aria-labelledby="cu-kecamatan-judul">
    <h2 id="cu-kecamatan-judul" className="cu-sub">
      Hujan per Kecamatan
    </h2>
    <ul className="cu-kec">
      {NAMA_KECAMATAN.map((n) => (
        <li key={n}>
          <div className="cu-kec-tunggu">
            <IkonKomik nama={ikonHujan(null)} ukuran={34} />
            <span>
              <b>{n}</b>
              Memuat
            </span>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

/** Hujan per Kecamatan: ketuk satu kecamatan, peta terbang ke sana dan pilihannya diingat. */
export function HujanPerKecamatan({
  echo,
  scope,
  pilih,
  onPilih,
}: {
  echo: EchoSummary | null;
  scope: RainScope;
  pilih: string | null;
  onPilih: (kode: string) => void;
}) {
  const [semua, setSemua] = useState(false);
  const rows = kecTable(echo, scope).flatMap((g) => g.rows);
  if (!rows.length) {
    return (
      <section aria-labelledby="cu-kecamatan-judul">
        <h2 id="cu-kecamatan-judul" className="cu-sub">
          Hujan per Kecamatan
        </h2>
        <p className="cu-catatan">Deteksi hujan otomatis sedang gangguan. Lihat warna di peta.</p>
      </section>
    );
  }
  // Batam (12) tampil semua. Kepulauan Riau (52): yang hujan dan yang dipilih dulu.
  const ringkas = rows.length > 12 && !semua;
  const tampil = ringkas ? rows.filter((r) => r.level || r.code === pilih) : rows;
  const sisa = rows.length - tampil.length;
  return (
    <section aria-labelledby="cu-kecamatan-judul">
      <h2 id="cu-kecamatan-judul" className="cu-sub">
        Hujan per Kecamatan
      </h2>
      <ul className="cu-kec">
        {tampil.map((r) => (
          <li key={r.code}>
            <button type="button" aria-pressed={r.code === pilih} data-hujan={r.level ?? undefined} onClick={() => onPilih(r.code)}>
              <IkonKomik nama={ikonHujan(r.level)} ukuran={34} />
              <span>
                <b>{r.name}</b>
                {r.text}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {ringkas && sisa > 0 && (
        <p className="cu-catatan">
          Tidak hujan di {sisa} kecamatan{tampil.length ? " lain" : ""}.{" "}
          <button type="button" className="bch-tautan-tombol" onClick={() => setSemua(true)}>
            Lihat Semua
          </button>
        </p>
      )}
      <KunciWilayah />
    </section>
  );
}

const IKON_PERAIRAN: Record<string, string> = {
  "Tinggi Gelombang": "gelombang",
  "12 Jam ke Depan": "gelombang",
  Angin: "angin",
  Embusan: "angin",
  Arus: "laut",
  Cuaca: "cerah-berawan",
};

/** Prakiraan Perairan Batam sebagai ubin; peringatan dan masa berlaku ditulis di bawahnya. */
export function PerairanInfo({ p, error, now }: { p: PerairanResponse | null; error: boolean; now: number }) {
  const rows = perairanDetail(p, now);
  const ubin: Ubin[] = rows
    .filter((r) => IKON_PERAIRAN[r.k])
    .map((r) => ({ ikon: IKON_PERAIRAN[r.k] === "laut" ? "gelombang" : IKON_PERAIRAN[r.k], label: r.k, nilai: r.v }));
  const lain = rows.filter((r) => !IKON_PERAIRAN[r.k]);
  return (
    <section aria-labelledby="cu-perairan">
      <h2 id="cu-perairan" className="bch-judul-seksi">Prakiraan Perairan Batam</h2>
      {ubin.length ? (
        <>
          <UbinAngka isi={ubin} />
          <dl className="cu-baris-info">
            {lain.map((r) => (
              <div key={r.k}>
                <dt>{r.k}</dt>
                <dd>{r.v}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p>{error || p ? "Prakiraan teks perairan belum tersedia. Warna di peta tetap dari model gelombang." : "Memuat data"}</p>
      )}
    </section>
  );
}
