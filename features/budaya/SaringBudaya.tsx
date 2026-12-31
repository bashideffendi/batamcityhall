"use client";

import type { ReactNode } from "react";
import { useParamUrl } from "./useParamUrl";

export type BagianBudaya = { slug: string; nama: string; isi: ReactNode };

/** Tombol kategori di atas bagian-bagian halaman. Isinya dirender server; tanpa JavaScript tombolnya tidak ada dan semua bagian tampil. */
export default function SaringBudaya({ bagian, penutup }: { bagian: BagianBudaya[]; penutup: ReactNode }) {
  const { siap, param, tulis } = useParamUrl();
  const minta = param.get("kategori");
  const pilih = bagian.some((b) => b.slug === minta) ? minta : null;
  return (
    <>
      <div className="bm-pil" role="group" aria-label="Kategori" hidden={!siap}>
        <button type="button" aria-pressed={!pilih} onClick={() => tulis({ kategori: null })}>
          Semua
        </button>
        {bagian.map((b) => (
          <button key={b.slug} type="button" aria-pressed={pilih === b.slug} onClick={() => tulis({ kategori: b.slug })}>
            {b.nama}
          </button>
        ))}
      </div>
      {bagian.map((b) => (
        <section key={b.slug} data-kategori={b.slug} aria-labelledby={`bm-${b.slug}`} hidden={!!pilih && pilih !== b.slug}>
          <h2 id={`bm-${b.slug}`} className="bch-judul-seksi">
            {b.nama}
          </h2>
          {b.isi}
        </section>
      ))}
      <div hidden={!!pilih}>{penutup}</div>
    </>
  );
}
