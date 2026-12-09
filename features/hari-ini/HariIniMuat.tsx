"use client";

import dynamic from "next/dynamic";

// Isinya bergantung jam dan jaringan pengguna, jadi hanya dirender di klien. Judul bagian tetap ada sebelum data tiba.
const HariIni = dynamic(() => import("./HariIni"), {
  ssr: false,
  loading: () => (
    <section className="br-pertama br-ringkas" aria-labelledby="br-judul">
      <div className="br-hari">
        <h2 id="br-judul" className="mx-label">
          <span>Hari Ini di Batam</span>
        </h2>
        <p className="br-memuat">Memuat data</p>
      </div>
    </section>
  ),
});

export default function HariIniMuat({ ringkas = false }: { ringkas?: boolean }) {
  return <HariIni ringkas={ringkas} />;
}
