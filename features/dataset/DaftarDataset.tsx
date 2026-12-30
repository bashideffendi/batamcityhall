"use client";

import Link from "next/link";
import { useRef } from "react";
import type { BarisDataset } from "./indeks";

export const LANGKAH = 25;

/**
 * Daftar dataset, 25 baris sekali tampil. Semua barisnya tetap tercetak di HTML dan hanya disembunyikan, supaya mesin
 * pencari dan peramban tanpa JavaScript mendapat daftar penuh.
 */
export default function DaftarDataset({
  baris,
  kedua,
  tampil,
  ubahTampil,
}: {
  baris: BarisDataset[];
  /** Isi kolom kedua: penyedia di halaman tema, tema di hasil pencarian. */
  kedua: "penyedia" | "tema";
  tampil: number;
  ubahTampil: (n: number) => void;
}) {
  const ul = useRef<HTMLUListElement>(null);
  const sisa = baris.length - tampil;
  const lagi = () => {
    ubahTampil(tampil + LANGKAH);
    // Papan ketik lanjut dari baris baru yang pertama, bukan dari tombol yang mungkin sudah hilang.
    requestAnimationFrame(() => ul.current?.children[tampil]?.querySelector("a")?.focus({ preventScroll: true }));
  };
  return (
    <>
      <div className="ds-daftar-kepala" aria-hidden="true">
        <span>Dataset</span>
        <span>{kedua === "tema" ? "Tema" : "Penyedia"}</span>
        <span>Tahun</span>
        <span>Isi</span>
      </div>
      <ul className="ds-daftar" ref={ul}>
        {baris.map((b, i) => (
          <li key={b.s} hidden={i >= tampil}>
            <Link href={`/dataset/${b.s}`} prefetch={false}>
              {b.j}
            </Link>
            <span>{kedua === "tema" ? b.t : b.p}</span>
            <span className={b.h ? undefined : "ds-tanpa-tahun"}>{b.h || "Tidak disebut"}</span>
            <span>{b.i}</span>
          </li>
        ))}
      </ul>
      {sisa > 0 && (
        <p className="ds-lagi">
          <button type="button" className="bch-btn" data-variant="ghost" onClick={lagi}>
            Tampilkan {Math.min(LANGKAH, sisa)} Lagi
          </button>
        </p>
      )}
    </>
  );
}
