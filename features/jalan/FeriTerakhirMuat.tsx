"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type FeriTerakhir from "./FeriTerakhir";
import "./jalan.css";

// Isinya bergantung jam pengguna, jadi hanya dirender di klien.
const Widget = dynamic(() => import("./FeriTerakhir"), {
  ssr: false,
  loading: () => (
    <section className="jl-feri" aria-label="Feri Hari Ini">
      <h2 className="bch-judul-seksi">Feri Hari Ini</h2>
      <p className="jl-feri-muat">Memuat data</p>
    </section>
  ),
});

export default function FeriTerakhirMuat(props: ComponentProps<typeof FeriTerakhir>) {
  // Di halaman tempat makan bagiannya pendek; di halaman Feri dan Transportasi tingginya lebih dari satu layar.
  return props.terminal ? (
    <Widget {...props} />
  ) : (
    <div className="jl-feri-tahan">
      <Widget {...props} />
    </div>
  );
}
