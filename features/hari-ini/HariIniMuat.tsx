"use client";

import dynamic from "next/dynamic";
import TautanSelengkapnya from "@/components/site/TautanSelengkapnya";

const BARIS = ["Hujan", "Gelombang", "Kualitas Udara", "Feri Terakhir"];

// Isinya bergantung jam dan jaringan pengguna, jadi hanya dirender di klien. Sebelum itu tampil kerangka setinggi isinya
// (judul dan nama keempat baris), supaya tulisan di bawahnya tidak terdorong.
const HariIni = dynamic(() => import("./HariIni"), {
  ssr: false,
  loading: () => (
    <section className="br-pertama br-ringkas" aria-labelledby="br-judul">
      <div className="br-hari">
        <h2 id="br-judul" className="mx-label">
          <span>Hari Ini di Batam</span>
        </h2>
      </div>
      <div className="br-angka">
        <dl>
          {BARIS.map((nama) => (
            <div key={nama} data-keadaan="memuat">
              <dt>{nama}</dt>
              <dd className="nilai">Memuat</dd>
              <dd className="ket">Memuat data</dd>
            </div>
          ))}
        </dl>
        <p className="m-0">
          <TautanSelengkapnya href="/cuaca" tentang="Cuaca dan Laut" />
        </p>
      </div>
    </section>
  ),
});

export default function HariIniMuat({ ringkas = false }: { ringkas?: boolean }) {
  return <HariIni ringkas={ringkas} />;
}
