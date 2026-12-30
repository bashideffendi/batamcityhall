"use client";

import { useRef } from "react";

/** Kotak cari dataset. Hasilnya berubah selagi mengetik; tombol Cari hanya menutup papan ketik ponsel. */
export default function KotakCari({
  label,
  contoh,
  nilai,
  ubah,
  fokus,
  tombol = false,
}: {
  label: string;
  contoh: string;
  nilai: string;
  ubah: (q: string) => void;
  fokus?: () => void;
  tombol?: boolean;
}) {
  const isian = useRef<HTMLInputElement>(null);
  return (
    <form
      role="search"
      className={tombol ? "ds-cari ds-cari-besar" : "ds-cari"}
      onSubmit={(e) => {
        e.preventDefault();
        isian.current?.blur();
      }}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4" />
      </svg>
      <input
        ref={isian}
        type="search"
        aria-label={label}
        placeholder={contoh}
        value={nilai}
        onChange={(e) => ubah(e.target.value)}
        onFocus={fokus}
        autoComplete="off"
        enterKeyHint="search"
      />
      {tombol && <button type="submit">Cari</button>}
    </form>
  );
}
