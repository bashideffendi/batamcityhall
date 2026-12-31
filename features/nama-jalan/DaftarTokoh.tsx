"use client";

import { kaidahJudul } from "@/lib/judul";
import Link from "next/link";
import { useMemo, useState } from "react";
import { IkonCeritaRakyat } from "@/features/kampung-tua/Ikon";
import type { BarisTokoh, GrupStatus } from "./data";

type Props = {
  tokoh: BarisTokoh[];
  kelompok: { id: string; nama: string }[];
  grupStatus: { id: GrupStatus; nama: string }[];
  catatanHikayat: string[];
};

// Kelompok pertama terbuka, sisanya dilipat supaya halamannya tidak puluhan layar di ponsel. Begitu disaring, kelompok
// yang cocok terbuka semua. Tanpa JavaScript pun lipatannya tetap bisa dibuka.
export default function DaftarTokoh({ tokoh, kelompok, grupStatus, catatanHikayat }: Props) {
  const [k, setK] = useState("");
  const [s, setS] = useState("");
  const tampil = useMemo(
    () => tokoh.filter((t) => (!k || t.kelompok === k) && (!s || t.status.grup === s)),
    [tokoh, k, s],
  );

  return (
    <>
      <div className="nj-filter">
        <label className="bch-field">
          <span>Kelompok</span>
          <select className="bch-select" value={k} onChange={(e) => setK(e.target.value)}>
            <option value="">Semua Kelompok</option>
            {kelompok.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="bch-field">
          <span>Status</span>
          <select className="bch-select" value={s} onChange={(e) => setS(e.target.value)}>
            <option value="">Semua Status</option>
            {grupStatus.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nama}
              </option>
            ))}
          </select>
        </label>
        {(k || s) && (
          <button
            type="button"
            className="bch-btn"
            data-variant="ghost"
            onClick={() => {
              setK("");
              setS("");
            }}
          >
            Hapus Saringan
          </button>
        )}
      </div>
      <p className="mt-3" aria-live="polite" data-jumlah-tokoh={tampil.length}>
        {tampil.length} tokoh
      </p>

      <div className="nj-lipatan">
        {kelompok.map((g, n) => {
          const isi = tampil.filter((t) => t.kelompok === g.id);
          if (!isi.length) return null;
          return (
            <details key={`${g.id}-${k}-${s}`} open={n === 0 || !!k || !!s} data-kelompok={g.id}>
              <summary>
                <h3>{kaidahJudul(g.nama)}</h3>
                <span>{isi.length} tokoh</span>
              </summary>
              {g.id === "b" && (
                <div className="kt-cerita" data-catatan-hikayat>
                  <p className="kt-cerita-label">
                    <IkonCeritaRakyat /> Hikayat dan legenda, bukan catatan sejarah
                  </p>
                  <ul className="m-0 pl-5">
                    {catatanHikayat.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              <ul className="bch-grid mt-3">
                {isi.map((t) => (
                  <li key={t.id} data-tokoh={t.id}>
                    <article className="bch-card nj-kartu h-full" data-hikayat={t.status.hikayat}>
                      <h4 className="m-0">
                        <Link href={`/cerita/nama-jalan/${t.id}`} prefetch={false}>
                          {t.nama}
                        </Link>
                      </h4>
                      {t.gelar && <p className="bch-card-loc">{t.gelar}</p>}
                      {t.masaHidup && <p className="bch-card-meta m-0">{t.masaHidup}</p>}
                      <p className="mt-2 mb-2 nj-ringkas">{t.ringkasan}</p>
                      <span className="bch-badge" data-tone={t.status.nada}>
                        {t.status.grup === "hikayat" && <IkonCeritaRakyat ukuran={12} />}
                        {t.status.teks}
                      </span>
                    </article>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
      {tampil.length === 0 && <p>Tidak ada tokoh untuk saringan ini.</p>}
    </>
  );
}
